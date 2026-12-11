import { createApp } from './app.js';

const HOST = process.env.HOST || '0.0.0.0';
const PORT = Number(process.env.PORT) || 3001;
const { app, dbPath, close } = createApp();

const server = app.listen(PORT, HOST, () => {
  console.log(`NoteSpace listening on http://${HOST}:${PORT}`);
  console.log(`SQLite database: ${dbPath}`);
});

// Production-safe HTTP timeouts (headersTimeout must exceed keepAliveTimeout)
server.keepAliveTimeout = 65_000;
server.headersTimeout = 66_000;
server.requestTimeout = 30_000;

let isShuttingDown = false;

function shutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`Received ${signal}. Shutting down gracefully...`);

  const forceExitTimer = setTimeout(() => {
    console.error('Graceful shutdown timed out; forcing exit.');
    close();
    process.exit(1);
  }, 10_000);
  forceExitTimer.unref();

  server.close(() => {
    clearTimeout(forceExitTimer);
    close();
    process.exit(0);
  });

  server.closeIdleConnections?.();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
