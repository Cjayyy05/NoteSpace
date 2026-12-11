import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { createDatabase } from './db/database.js';
import { createNotesService } from './services/notes.service.js';
import { createNotesController } from './controllers/notes.controller.js';
import { createNotesRouter } from './routes/notes.routes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createRateLimiter } from './middleware/rateLimit.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_CLIENT_DIST_DIR = path.resolve(__dirname, '../../client/dist');

const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
  "form-action 'self'",
].join('; ');

function parsePositiveInt(rawValue, fallback) {
  if (rawValue === undefined || rawValue === null || rawValue === '') {
    return fallback;
  }
  const parsed = Number(rawValue);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }
  return Math.floor(parsed);
}

function parseTrustProxy(rawValue) {
  if (rawValue === undefined || rawValue === null || rawValue === '') {
    return false;
  }
  if (typeof rawValue === 'boolean' || typeof rawValue === 'number') {
    return rawValue;
  }
  const normalized = String(rawValue).trim().toLowerCase();
  if (normalized === 'true') return true;
  if (normalized === 'false' || normalized === '0') return false;
  if (/^\d+$/.test(normalized)) return Number(normalized);
  return String(rawValue).trim();
}

function parseCorsOrigins(rawOrigin, isProduction) {
  const source = rawOrigin !== undefined ? rawOrigin : process.env.CORS_ORIGIN;

  if (source === false) {
    return false;
  }

  if (source === undefined || source === null || String(source).trim() === '') {
    return isProduction ? false : 'http://localhost:5173';
  }

  const normalized = String(source).trim().toLowerCase();
  if (normalized === 'false' || normalized === 'none') {
    return false;
  }

  const origins = String(source)
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  if (origins.length === 0) return false;
  return origins.length === 1 ? origins[0] : origins;
}

export function createApp(options = {}) {
  const isProduction = (options.nodeEnv ?? process.env.NODE_ENV) === 'production';
  const clientDistDir =
    options.clientDistDir || process.env.CLIENT_DIST_DIR || DEFAULT_CLIENT_DIST_DIR;

  const { db, dbPath, ping, close: closeDb } = createDatabase(options.dbPath);
  const notesService = createNotesService(db, { maxNotes: options.maxNotes });
  const notesController = createNotesController(notesService);
  const notesRouter = createNotesRouter(notesController);

  const app = express();
  app.disable('x-powered-by');

  const trustProxy = parseTrustProxy(
    options.trustProxy !== undefined ? options.trustProxy : process.env.TRUST_PROXY
  );
  if (trustProxy !== false) {
    app.set('trust proxy', trustProxy);
  }

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    res.setHeader('Content-Security-Policy', CONTENT_SECURITY_POLICY);

    if (req.secure) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }

    next();
  });

  const corsOrigin = parseCorsOrigins(options.corsOrigin, isProduction);
  if (corsOrigin !== false) {
    app.use(
      cors({
        origin: corsOrigin,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      })
    );
  }

  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (req, res) => {
    try {
      if (!ping()) {
        throw new Error('Database ping failed');
      }
      res.status(200).json({
        status: 'ok',
        service: 'notespace-api',
        database: 'connected',
        timestamp: new Date().toISOString(),
      });
    } catch {
      res.status(503).json({
        status: 'error',
        service: 'notespace-api',
        database: 'unavailable',
        timestamp: new Date().toISOString(),
      });
    }
  });

  const rateLimitEnabled =
    options.rateLimit !== false && process.env.RATE_LIMIT_ENABLED !== 'false';
  const limiters = [];

  if (rateLimitEnabled) {
    const rateLimitOpts = typeof options.rateLimit === 'object' ? options.rateLimit : {};
    const windowMs = parsePositiveInt(
      rateLimitOpts.windowMs ?? process.env.RATE_LIMIT_WINDOW_MS,
      60_000
    );
    const maxRequests = parsePositiveInt(
      rateLimitOpts.max ?? process.env.RATE_LIMIT_MAX,
      120
    );
    const maxWrites = parsePositiveInt(
      rateLimitOpts.writeMax ?? process.env.WRITE_RATE_LIMIT_MAX,
      30
    );

    const apiLimiter = createRateLimiter({
      windowMs,
      max: maxRequests,
      message: 'Too many requests. Please wait a moment before trying again.',
    });

    const writeLimiter = createRateLimiter({
      windowMs,
      max: maxWrites,
      skip: (req) => req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS',
      message: 'Too many write requests. Please slow down and try again shortly.',
    });

    limiters.push(apiLimiter, writeLimiter);
    app.use('/api/notes', apiLimiter, writeLimiter);
  }

  app.use('/api/notes', notesRouter);

  if (isProduction && fs.existsSync(clientDistDir)) {
    const assetsDir = path.join(clientDistDir, 'assets');
    app.use(
      express.static(clientDistDir, {
        index: false,
        setHeaders(res, filePath) {
          if (filePath.startsWith(assetsDir)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else if (path.basename(filePath) === 'index.html') {
            res.setHeader('Cache-Control', 'no-cache');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=3600');
          }
        },
      })
    );
    app.get(/^(?!\/api(?:\/|$)).*/, (req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile('index.html', { root: clientDistDir });
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    for (const limiter of limiters) {
      limiter.destroy();
    }
    closeDb();
  }

  return { app, db, dbPath, close };
}
