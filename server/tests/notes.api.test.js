import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, it } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { createApp } from '../src/app.js';

const tempDirs = [];

async function startTestServer(dbPath, appOptions = {}) {
  const instance = createApp({ dbPath, ...appOptions });
  const server = await new Promise((resolve) => {
    const s = instance.app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const { port } = server.address();
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    async stop() {
      await new Promise((resolve) => server.close(resolve));
      instance.close();
    },
  };
}

function createTempDbPath(filename = 'test.sqlite') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'notespace-api-test-'));
  tempDirs.push(dir);
  return path.join(dir, filename);
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('NoteSpace REST API & SQLite Persistence', () => {
  it('returns health status and sets security headers without x-powered-by', async () => {
    const srv = await startTestServer(':memory:');
    try {
      const res = await fetch(`${srv.baseUrl}/api/health`);
      assert.equal(res.status, 200);
      assert.equal(res.headers.get('x-powered-by'), null);
      assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(res.headers.get('x-frame-options'), 'DENY');
      assert.equal(res.headers.get('cross-origin-opener-policy'), 'same-origin');
      assert.ok(res.headers.get('content-security-policy')?.includes("script-src 'self'"));
      const body = await res.json();
      assert.equal(body.status, 'ok');
      assert.equal(body.database, 'connected');
    } finally {
      await srv.stop();
    }
  });

  it('supports full note CRUD lifecycle with whitespace preservation', async () => {
    const srv = await startTestServer(':memory:');
    try {
      // Initial empty list
      let res = await fetch(`${srv.baseUrl}/api/notes`);
      assert.equal(res.status, 200);
      assert.deepEqual((await res.json()).data, []);

      // Create
      res = await fetch(`${srv.baseUrl}/api/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: '  Release Checklist  ',
          content: 'Step 1\n  Indented step 2',
        }),
      });
      assert.equal(res.status, 201);
      const created = (await res.json()).data;
      assert.equal(created.title, 'Release Checklist');
      assert.equal(created.content, 'Step 1\n  Indented step 2');
      assert.equal(created.isPinned, false);
      assert.equal(res.headers.get('location'), `/api/notes/${created.id}`);

      // Read by ID
      res = await fetch(`${srv.baseUrl}/api/notes/${created.id}`);
      assert.equal(res.status, 200);
      assert.equal((await res.json()).data.id, created.id);

      // Update
      await new Promise((r) => setTimeout(r, 15));
      res = await fetch(`${srv.baseUrl}/api/notes/${created.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Release Checklist v2',
          content: 'Updated body',
        }),
      });
      assert.equal(res.status, 200);
      const updated = (await res.json()).data;
      assert.equal(updated.title, 'Release Checklist v2');
      assert.equal(updated.content, 'Updated body');
      assert.equal(updated.createdAt, created.createdAt);
      assert.notEqual(updated.updatedAt, created.updatedAt);

      // Delete
      res = await fetch(`${srv.baseUrl}/api/notes/${created.id}`, { method: 'DELETE' });
      assert.equal(res.status, 200);

      // Verify deleted
      res = await fetch(`${srv.baseUrl}/api/notes/${created.id}`);
      assert.equal(res.status, 404);
    } finally {
      await srv.stop();
    }
  });

  it('rejects invalid inputs, malformed JSON, invalid IDs, and missing resources', async () => {
    const srv = await startTestServer(':memory:');
    try {
      // Empty title
      let res = await fetch(`${srv.baseUrl}/api/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: '   ', content: 'abc' }),
      });
      assert.equal(res.status, 400);
      assert.equal((await res.json()).error.code, 'VALIDATION_ERROR');

      // Title > 200 chars
      res = await fetch(`${srv.baseUrl}/api/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'x'.repeat(201), content: '' }),
      });
      assert.equal(res.status, 400);
      assert.equal((await res.json()).error.code, 'VALIDATION_ERROR');

      // Non-string content
      res = await fetch(`${srv.baseUrl}/api/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Valid', content: 42 }),
      });
      assert.equal(res.status, 400);
      assert.equal((await res.json()).error.code, 'VALIDATION_ERROR');

      // Malformed JSON
      res = await fetch(`${srv.baseUrl}/api/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{"title":"broken',
      });
      assert.equal(res.status, 400);
      assert.equal((await res.json()).error.code, 'INVALID_JSON');

      // Invalid ID
      res = await fetch(`${srv.baseUrl}/api/notes/abc`);
      assert.equal(res.status, 400);
      assert.equal((await res.json()).error.code, 'INVALID_ID');

      // Missing ID
      res = await fetch(`${srv.baseUrl}/api/notes/9999`);
      assert.equal(res.status, 404);
      assert.equal((await res.json()).error.code, 'NOTE_NOT_FOUND');

      // Unknown route
      res = await fetch(`${srv.baseUrl}/api/unknown`);
      assert.equal(res.status, 404);
      assert.equal((await res.json()).error.code, 'NOT_FOUND');
    } finally {
      await srv.stop();
    }
  });

  it('persists notes and pin state across server restarts using an isolated SQLite file', async () => {
    const dbPath = createTempDbPath('persist.sqlite');

    let srv = await startTestServer(dbPath);
    let createdId;
    try {
      const createRes = await fetch(`${srv.baseUrl}/api/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Persistent Note', content: 'Survives restart' }),
      });
      createdId = (await createRes.json()).data.id;

      await fetch(`${srv.baseUrl}/api/notes/${createdId}/pin`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPinned: true }),
      });
    } finally {
      await srv.stop();
    }

    // Reopen fresh app on the same SQLite file
    srv = await startTestServer(dbPath);
    try {
      const listRes = await fetch(`${srv.baseUrl}/api/notes`);
      const notes = (await listRes.json()).data;
      assert.equal(notes.length, 1);
      assert.equal(notes[0].id, createdId);
      assert.equal(notes[0].title, 'Persistent Note');
      assert.equal(notes[0].isPinned, true);
    } finally {
      await srv.stop();
    }
  });

  it('safely migrates legacy databases without is_pinned while keeping existing notes intact', async () => {
    const dbPath = createTempDbPath('legacy.sqlite');
    {
      const legacyDb = new DatabaseSync(dbPath);
      legacyDb.exec(`
        CREATE TABLE notes (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL CHECK(length(trim(title)) > 0),
          content TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
      `);
      legacyDb
        .prepare('INSERT INTO notes (title, content, created_at, updated_at) VALUES (?, ?, ?, ?)')
        .run('Old Note', 'Kept safe', '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z');
      legacyDb.close();
    }

    const srv = await startTestServer(dbPath);
    try {
      const res = await fetch(`${srv.baseUrl}/api/notes`);
      const notes = (await res.json()).data;
      assert.equal(notes.length, 1);
      assert.equal(notes[0].title, 'Old Note');
      assert.equal(notes[0].content, 'Kept safe');
      assert.equal(notes[0].isPinned, false);
    } finally {
      await srv.stop();
    }
  });

  it('pins notes without altering updatedAt and duplicates notes cleanly', async () => {
    const srv = await startTestServer(':memory:');
    try {
      const n1 = (
        await (
          await fetch(`${srv.baseUrl}/api/notes`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title: 'First Note', content: 'Body 1' }),
          })
        ).json()
      ).data;

      await new Promise((r) => setTimeout(r, 10));
      const n2 = (
        await (
          await fetch(`${srv.baseUrl}/api/notes`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title: 'A'.repeat(200), content: 'Long title body' }),
          })
        ).json()
      ).data;

      // Pin n1 -> updatedAt must remain unchanged, and n1 must sort before n2
      const pinRes = await fetch(`${srv.baseUrl}/api/notes/${n1.id}/pin`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPinned: true }),
      });
      assert.equal(pinRes.status, 200);
      const pinned = (await pinRes.json()).data;
      assert.equal(pinned.isPinned, true);
      assert.equal(pinned.updatedAt, n1.updatedAt);

      // Invalid pin payload rejected
      const badPin = await fetch(`${srv.baseUrl}/api/notes/${n1.id}/pin`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPinned: 'true' }),
      });
      assert.equal(badPin.status, 400);

      // Duplicate pinned note -> starts unpinned
      const dup1Res = await fetch(`${srv.baseUrl}/api/notes/${n1.id}/duplicate`, {
        method: 'POST',
      });
      assert.equal(dup1Res.status, 201);
      const dup1 = (await dup1Res.json()).data;
      assert.equal(dup1.title, 'First Note (Copy)');
      assert.equal(dup1.content, 'Body 1');
      assert.equal(dup1.isPinned, false);

      // Duplicate 200-char title -> safely capped at 200 chars with " (Copy)"
      const dup2Res = await fetch(`${srv.baseUrl}/api/notes/${n2.id}/duplicate`, {
        method: 'POST',
      });
      assert.equal(dup2Res.status, 201);
      const dup2 = (await dup2Res.json()).data;
      assert.equal(dup2.title.length, 200);
      assert.ok(dup2.title.endsWith(' (Copy)'));

      // Pinned note stays first in API list
      const list = (await (await fetch(`${srv.baseUrl}/api/notes`)).json()).data;
      assert.equal(list[0].id, n1.id);
    } finally {
      await srv.stop();
    }
  });

  it('enforces maximum workspace note limit on create and duplicate, recovering after delete', async () => {
    const srv = await startTestServer(':memory:', { maxNotes: 2 });
    try {
      const n1 = (
        await (
          await fetch(`${srv.baseUrl}/api/notes`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title: 'Note 1', content: 'A' }),
          })
        ).json()
      ).data;

      const r2 = await fetch(`${srv.baseUrl}/api/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Note 2', content: 'B' }),
      });
      assert.equal(r2.status, 201);

      // 3rd create blocked
      const r3 = await fetch(`${srv.baseUrl}/api/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Note 3', content: 'C' }),
      });
      assert.equal(r3.status, 403);
      assert.equal((await r3.json()).error.code, 'NOTE_LIMIT_REACHED');

      // Duplicate also blocked at cap
      const dupRes = await fetch(`${srv.baseUrl}/api/notes/${n1.id}/duplicate`, {
        method: 'POST',
      });
      assert.equal(dupRes.status, 403);
      assert.equal((await dupRes.json()).error.code, 'NOTE_LIMIT_REACHED');

      // Deleting frees capacity
      const delRes = await fetch(`${srv.baseUrl}/api/notes/${n1.id}`, { method: 'DELETE' });
      assert.equal(delRes.status, 200);

      const r4 = await fetch(`${srv.baseUrl}/api/notes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Note After Delete', content: 'D' }),
      });
      assert.equal(r4.status, 201);
    } finally {
      await srv.stop();
    }
  });

  it('enforces per-IP rate limiting on writes while exempting /api/health and respecting trust proxy', async () => {
    const srv = await startTestServer(':memory:', {
      trustProxy: 1,
      rateLimit: { windowMs: 60_000, max: 10, writeMax: 2 },
    });
    try {
      const headersA = {
        'Content-Type': 'application/json',
        'X-Forwarded-For': '203.0.113.10',
      };
      const headersB = {
        'Content-Type': 'application/json',
        'X-Forwarded-For': '203.0.113.20',
      };

      const w1 = await fetch(`${srv.baseUrl}/api/notes`, {
        method: 'POST',
        headers: headersA,
        body: JSON.stringify({ title: 'Write 1', content: '' }),
      });
      assert.equal(w1.status, 201);
      assert.equal(w1.headers.get('x-ratelimit-limit'), '2');
      assert.equal(w1.headers.get('x-ratelimit-remaining'), '1');

      const w2 = await fetch(`${srv.baseUrl}/api/notes`, {
        method: 'POST',
        headers: headersA,
        body: JSON.stringify({ title: 'Write 2', content: '' }),
      });
      assert.equal(w2.status, 201);

      // 3rd write from same client IP hits 429
      const w3 = await fetch(`${srv.baseUrl}/api/notes`, {
        method: 'POST',
        headers: headersA,
        body: JSON.stringify({ title: 'Write 3', content: '' }),
      });
      assert.equal(w3.status, 429);
      assert.ok(Number(w3.headers.get('retry-after')) >= 1);
      assert.equal((await w3.json()).error.code, 'RATE_LIMIT_EXCEEDED');

      // Different proxied client IP has its own bucket
      const otherClient = await fetch(`${srv.baseUrl}/api/notes`, {
        method: 'POST',
        headers: headersB,
        body: JSON.stringify({ title: 'Other IP Write', content: '' }),
      });
      assert.equal(otherClient.status, 201);

      // Health endpoint remains unaffected by rate limiting
      const health = await fetch(`${srv.baseUrl}/api/health`, {
        headers: { 'X-Forwarded-For': '203.0.113.10' },
      });
      assert.equal(health.status, 200);
    } finally {
      await srv.stop();
    }
  });

  it('serves production SPA index.html and static assets safely even from dot-prefixed paths', async () => {
    const distDir = fs.mkdtempSync(path.join(os.tmpdir(), '.notespace-dist-'));
    tempDirs.push(distDir);
    fs.writeFileSync(
      path.join(distDir, 'index.html'),
      '<!doctype html><html><head><script src="/theme-init.js"></script></head><body>NoteSpace</body></html>'
    );
    fs.writeFileSync(path.join(distDir, 'theme-init.js'), 'console.log("theme");');

    const srv = await startTestServer(':memory:', {
      nodeEnv: 'production',
      clientDistDir: distDir,
    });
    try {
      const rootRes = await fetch(`${srv.baseUrl}/`);
      assert.equal(rootRes.status, 200);
      assert.equal(rootRes.headers.get('cache-control'), 'no-cache');
      assert.ok((await rootRes.text()).includes('/theme-init.js'));

      const spaFallbackRes = await fetch(`${srv.baseUrl}/notes/view`);
      assert.equal(spaFallbackRes.status, 200);
      assert.equal(spaFallbackRes.headers.get('cache-control'), 'no-cache');

      const scriptRes = await fetch(`${srv.baseUrl}/theme-init.js`);
      assert.equal(scriptRes.status, 200);
      assert.ok((await scriptRes.text()).includes('theme'));
    } finally {
      await srv.stop();
    }
  });
});
