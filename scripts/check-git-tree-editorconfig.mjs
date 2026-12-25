#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import {
  gitCheckRepoRoot as repoRoot,
  isEditorconfigCheckPath,
} from './git-check-tracked-path-filters.mjs';
import { runEditorconfigCheckerOrThrow } from './run-editorconfig-checker.mjs';
const revision = process.argv[2] ?? 'HEAD';
const stagingRoot = join(repoRoot, '.paifu-ci-staging', 'editorconfig');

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
  if (!isEditorconfigCheckPath(relativePath)) {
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
  runEditorconfigCheckerOrThrow([stagingRoot]);
  console.log(`check-git-tree-editorconfig: ok (${mirroredCount} file(s) at ${revision}).`);
} finally {
  rmSync(stagingRoot, { recursive: true, force: true });
}
