import { AppError } from '../utils/AppError.js';

const MAX_TITLE_LENGTH = 200;
const MAX_CONTENT_LENGTH = 100_000;
const DEFAULT_MAX_NOTES = 200;

function resolveMaxNotes(rawValue) {
  if (rawValue === undefined || rawValue === null || rawValue === '') {
    return DEFAULT_MAX_NOTES;
  }
  const parsed = Number(rawValue);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return DEFAULT_MAX_NOTES;
  }
  return Math.floor(parsed);
}

function mapRow(row) {
  return {
    id: Number(row.id),
    title: row.title,
    content: row.content,
    isPinned: Boolean(row.is_pinned),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function parseNoteId(rawId) {
  if (typeof rawId !== 'string' && typeof rawId !== 'number') {
    throw new AppError(400, 'INVALID_ID', 'Note ID must be a positive integer.');
  }

  const normalized = String(rawId).trim();
  if (!/^\d+$/.test(normalized)) {
    throw new AppError(400, 'INVALID_ID', 'Note ID must be a positive integer.');
  }

  const id = Number(normalized);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new AppError(400, 'INVALID_ID', 'Note ID must be a positive integer.');
  }

  return id;
}

function validateNotePayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Request body must be a JSON object.');
  }

  const details = [];
  const { title, content, isPinned } = payload;

  let normalizedTitle = '';
  if (typeof title !== 'string') {
    details.push({ field: 'title', message: 'Title is required and must be a string.' });
  } else {
    normalizedTitle = title.trim();
    if (normalizedTitle.length === 0) {
      details.push({ field: 'title', message: 'Title cannot be empty.' });
    } else if (normalizedTitle.length > MAX_TITLE_LENGTH) {
      details.push({
        field: 'title',
        message: `Title must be at most ${MAX_TITLE_LENGTH} characters.`,
      });
    }
  }

  let normalizedContent = '';
  if (content === undefined) {
    normalizedContent = '';
  } else if (typeof content !== 'string') {
    details.push({ field: 'content', message: 'Content must be a string.' });
  } else if (content.length > MAX_CONTENT_LENGTH) {
    details.push({
      field: 'content',
      message: `Content must be at most ${MAX_CONTENT_LENGTH.toLocaleString()} characters.`,
    });
  } else {
    normalizedContent = content;
  }

  let normalizedPinned = undefined;
  if (isPinned !== undefined) {
    if (typeof isPinned !== 'boolean') {
      details.push({ field: 'isPinned', message: 'isPinned must be a boolean.' });
    } else {
      normalizedPinned = isPinned;
    }
  }

  if (details.length > 0) {
    throw new AppError(400, 'VALIDATION_ERROR', details[0].message, details);
  }

  return {
    title: normalizedTitle,
    content: normalizedContent,
    isPinned: normalizedPinned,
  };
}

function validatePinPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Request body must be a JSON object.');
  }

  if (typeof payload.isPinned !== 'boolean') {
    throw new AppError(400, 'VALIDATION_ERROR', 'isPinned must be a boolean.', [
      { field: 'isPinned', message: 'isPinned must be a boolean.' },
    ]);
  }

  return payload.isPinned;
}

function buildDuplicateTitle(originalTitle) {
  const suffix = ' (Copy)';
  const trimmed = originalTitle.trim();
  const maxBaseLength = MAX_TITLE_LENGTH - suffix.length;
  const base = trimmed.length > maxBaseLength ? trimmed.slice(0, maxBaseLength).trimEnd() : trimmed;
  return `${base}${suffix}`;
}

export function createNotesService(db, options = {}) {
  const maxNotes = resolveMaxNotes(options.maxNotes ?? process.env.MAX_NOTES);

  const countStmt = db.prepare('SELECT COUNT(*) AS total FROM notes');

  function ensureNoteCapacity() {
    if (maxNotes <= 0) return;
    const { total } = countStmt.get();
    if (Number(total) >= maxNotes) {
      throw new AppError(
        403,
        'NOTE_LIMIT_REACHED',
        `Workspace note limit reached (maximum ${maxNotes} notes). Please delete an existing note before creating a new one.`
      );
    }
  }

  const selectAllStmt = db.prepare(`
    SELECT id, title, content, is_pinned, created_at, updated_at
    FROM notes
    ORDER BY is_pinned DESC, updated_at DESC, id DESC
  `);

  const selectByIdStmt = db.prepare(`
    SELECT id, title, content, is_pinned, created_at, updated_at
    FROM notes
    WHERE id = ?
  `);

  const insertStmt = db.prepare(`
    INSERT INTO notes (title, content, is_pinned, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?)
  `);

  const updateStmt = db.prepare(`
    UPDATE notes
    SET title = ?, content = ?, is_pinned = ?, updated_at = ?
    WHERE id = ?
  `);

  const updatePinStmt = db.prepare(`
    UPDATE notes
    SET is_pinned = ?
    WHERE id = ?
  `);

  const deleteStmt = db.prepare(`
    DELETE FROM notes
    WHERE id = ?
  `);

  return {
    async listNotes() {
      const rows = selectAllStmt.all();
      return rows.map(mapRow);
    },

    async getNoteById(rawId) {
      const id = parseNoteId(rawId);
      const row = selectByIdStmt.get(id);

      if (!row) {
        throw new AppError(404, 'NOTE_NOT_FOUND', `Note with ID ${id} was not found.`);
      }

      return mapRow(row);
    },

    async createNote(payload) {
      const { title, content, isPinned } = validateNotePayload(payload);
      ensureNoteCapacity();
      const now = new Date().toISOString();
      const pinnedValue = isPinned ? 1 : 0;

      const result = insertStmt.run(title, content, pinnedValue, now, now);
      const createdId = Number(result.lastInsertRowid);
      const created = selectByIdStmt.get(createdId);

      return mapRow(created);
    },

    async updateNote(rawId, payload) {
      const id = parseNoteId(rawId);
      const { title, content, isPinned } = validateNotePayload(payload);

      const existing = selectByIdStmt.get(id);
      if (!existing) {
        throw new AppError(404, 'NOTE_NOT_FOUND', `Note with ID ${id} was not found.`);
      }

      const pinnedValue = isPinned === undefined ? existing.is_pinned : isPinned ? 1 : 0;
      const now = new Date().toISOString();
      updateStmt.run(title, content, pinnedValue, now, id);
      const updated = selectByIdStmt.get(id);

      return mapRow(updated);
    },

    async setNotePinned(rawId, payload) {
      const id = parseNoteId(rawId);
      const isPinned = validatePinPayload(payload);

      const existing = selectByIdStmt.get(id);
      if (!existing) {
        throw new AppError(404, 'NOTE_NOT_FOUND', `Note with ID ${id} was not found.`);
      }

      updatePinStmt.run(isPinned ? 1 : 0, id);
      const updated = selectByIdStmt.get(id);

      return mapRow(updated);
    },

    async duplicateNote(rawId) {
      const id = parseNoteId(rawId);
      const source = selectByIdStmt.get(id);

      if (!source) {
        throw new AppError(404, 'NOTE_NOT_FOUND', `Note with ID ${id} was not found.`);
      }

      ensureNoteCapacity();

      const duplicateTitle = buildDuplicateTitle(source.title);
      const now = new Date().toISOString();
      const result = insertStmt.run(duplicateTitle, source.content, 0, now, now);
      const createdId = Number(result.lastInsertRowid);
      const duplicated = selectByIdStmt.get(createdId);

      return mapRow(duplicated);
    },

    async deleteNote(rawId) {
      const id = parseNoteId(rawId);
      const result = deleteStmt.run(id);

      if (result.changes === 0) {
        throw new AppError(404, 'NOTE_NOT_FOUND', `Note with ID ${id} was not found.`);
      }

      return { id };
    },
  };
}
