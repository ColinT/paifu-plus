#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const prettierCli = join(repoRoot, 'node_modules', 'prettier', 'bin', 'prettier.cjs');

function getStagedFiles() {
  const output = execFileSync(
    'git',
    ['diff', '--cached', '--name-only', '--diff-filter=ACM', '-z'],
    {
      encoding: 'utf8',
    },
  );
  return output.split('\0').filter(Boolean);
}

const stagedFiles = getStagedFiles();
if (stagedFiles.length === 0) {
  process.exit(0);
}

execFileSync(
  process.execPath,
  [prettierCli, '--write', '--ignore-unknown', '--log-level', 'warn', ...stagedFiles],
  { stdio: 'inherit', cwd: repoRoot },
);

execFileSync('git', ['add', '--', ...stagedFiles], { stdio: 'inherit', cwd: repoRoot });
console.log(`format-staged-prettier: formatted ${stagedFiles.length} staged file(s).`);
