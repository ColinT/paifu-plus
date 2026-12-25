#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const checkerCli = join(repoRoot, 'node_modules', 'editorconfig-checker', 'dist', 'index.js');

const MAX_ATTEMPTS = 4;

function sleepMs(milliseconds) {
  const deadline = Date.now() + milliseconds;
  while (Date.now() < deadline) {
    // Busy-wait: short backoff between download retries (CI/GitHub 504 flakes).
  }
}

export function runEditorconfigCheckerOrThrow(checkerArgs) {
  if (!existsSync(checkerCli)) {
    throw new Error('editorconfig-checker is not installed. Run npm install.');
  }
  let lastError;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    try {
      execFileSync(process.execPath, [checkerCli, ...checkerArgs], {
        stdio: 'inherit',
        cwd: repoRoot,
        env: process.env,
      });
      return;
    } catch (error) {
      lastError = error;
      if (attempt < MAX_ATTEMPTS) {
        const delayMs = attempt * 5000;
        console.error(
          `run-editorconfig-checker: attempt ${attempt}/${MAX_ATTEMPTS} failed; retrying in ${delayMs}ms...`,
        );
        sleepMs(delayMs);
      }
    }
  }
  throw lastError;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runEditorconfigCheckerOrThrow(process.argv.slice(2));
}
