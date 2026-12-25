#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import {
  gitCheckRepoRoot as repoRoot,
  isPrettierCheckPath,
} from './git-check-tracked-path-filters.mjs';

const prettierCli = join(repoRoot, 'node_modules', 'prettier', 'bin', 'prettier.cjs');
const revision = process.argv[2] ?? 'HEAD';
const stagingRoot = join(repoRoot, '.paifu-ci-staging', 'prettier');

function getTrackedFiles() {
  const output = execFileSync('git', ['ls-files', '-z'], {
    encoding: 'utf8',
    cwd: repoRoot,
  });
  return output.split('\0').filter(Boolean);
}

function getGitBlobContent(relativePath) {
  return execFileSync('git', ['show', `${revision}:${relativePath}`], {
    encoding: 'utf8',
    cwd: repoRoot,
    maxBuffer: 64 * 1024 * 1024,
  });
}

rmSync(stagingRoot, { recursive: true, force: true });

let mirroredCount = 0;
for (const relativePath of getTrackedFiles()) {
  if (!isPrettierCheckPath(relativePath)) {
    continue;
  }
  let content;
  try {
    content = getGitBlobContent(relativePath);
  } catch {
    continue;
  }
  const absoluteMirrorPath = join(stagingRoot, relativePath);
  mkdirSync(dirname(absoluteMirrorPath), { recursive: true });
  writeFileSync(absoluteMirrorPath, content, 'utf8');
  mirroredCount += 1;
}

if (mirroredCount === 0) {
  rmSync(stagingRoot, { recursive: true, force: true });
  process.exit(0);
}

try {
  execFileSync(
    process.execPath,
    [prettierCli, '--check', '--ignore-unknown', '--log-level', 'warn', stagingRoot],
    {
      stdio: 'inherit',
      cwd: repoRoot,
    },
  );
  console.log(`check-git-tree-prettier: ok (${mirroredCount} file(s) at ${revision}).`);
} catch {
  console.error(
    `check-git-tree-prettier: formatting does not match Prettier at ${revision} (run prettier on changed paths).`,
  );
  process.exit(1);
} finally {
  rmSync(stagingRoot, { recursive: true, force: true });
}
