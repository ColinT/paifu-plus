#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const checkerCli = join(repoRoot, 'node_modules', 'editorconfig-checker', 'dist', 'index.js');

const skipExtensionPattern =
  /\.(png|jpe?g|gif|webp|ico|pdf|woff2?|ttf|eot|mp4|webm|zip|gz|br|avif|sqlite|bin)$/i;

function getStagedFiles() {
  const output = execFileSync(
    'git',
    ['diff', '--cached', '--name-only', '--diff-filter=ACM', '-z'],
    {
      encoding: 'utf8',
      cwd: repoRoot,
    },
  );
  return output.split('\0').filter(Boolean);
}

function getStagedContent(relativePath) {
  return execFileSync('git', ['show', `:${relativePath}`], {
    encoding: 'utf8',
    cwd: repoRoot,
    maxBuffer: 64 * 1024 * 1024,
  });
}

const stagedFiles = getStagedFiles().filter(
  (relativePath) => !skipExtensionPattern.test(relativePath),
);
if (stagedFiles.length === 0) {
  process.exit(0);
}

if (!existsSync(checkerCli)) {
  console.error(
    'check-staged-editorconfig: editorconfig-checker is not installed. Run npm install.',
  );
  process.exit(1);
}

const stagingRoot = join(tmpdir(), `paifu-editorconfig-staged-${process.pid}`);
rmSync(stagingRoot, { recursive: true, force: true });

const checkerPaths = [];
for (const relativePath of stagedFiles) {
  let content;
  try {
    content = getStagedContent(relativePath);
  } catch {
    continue;
  }
  const absoluteMirrorPath = join(stagingRoot, relativePath);
  mkdirSync(dirname(absoluteMirrorPath), { recursive: true });
  writeFileSync(absoluteMirrorPath, content, 'utf8');
  checkerPaths.push(absoluteMirrorPath);
}

if (checkerPaths.length === 0) {
  rmSync(stagingRoot, { recursive: true, force: true });
  process.exit(0);
}

try {
  execFileSync(process.execPath, [checkerCli, ...checkerPaths], {
    stdio: 'inherit',
    cwd: repoRoot,
  });
} finally {
  rmSync(stagingRoot, { recursive: true, force: true });
}
