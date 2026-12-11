import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const serverDir = path.join(rootDir, 'server');
const clientDir = path.join(rootDir, 'client');
const viteBin = path.join(clientDir, 'node_modules', 'vite', 'bin', 'vite.js');

const processes = [
  {
    name: 'server',
    cwd: serverDir,
    args: ['--watch', 'src/index.js'],
  },
  {
    name: 'client',
    cwd: clientDir,
    args: [viteBin],
  },
];

const children = processes.map(({ name, cwd, args }) => {
  const child = spawn(process.execPath, args, {
    cwd,
    stdio: 'inherit',
  });

  child.on('exit', (code, signal) => {
    if (signal !== 'SIGTERM' && signal !== 'SIGINT') {
      console.log(`[${name}] exited with code ${code ?? 0}`);
    }
  });

  return child;
});

function shutdown() {
  for (const child of children) {
    if (!child.killed) {
      child.kill('SIGTERM');
    }
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
