#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { extname } from 'node:path';

const NO_EOF_FIX_EXTENSIONS = new Set([
  '.eot',
  '.gif',
  '.ico',
  '.jpeg',
  '.jpg',
  '.pdf',
  '.png',
  '.ttf',
  '.webp',
  '.woff',
  '.woff2',
]);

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

function shouldProcess(filePath) {
  return !NO_EOF_FIX_EXTENSIONS.has(extname(filePath).toLowerCase());
}

function isProbablyBinary(buffer) {
  const sample = buffer.subarray(0, Math.min(buffer.length, 8192));
  return sample.includes(0);
}

function needsFinalNewline(buffer) {
  if (buffer.length === 0) {
    return true;
  }
  return buffer[buffer.length - 1] !== 0x0a;
}

const stagedFiles = getStagedFiles();
const fixedFiles = [];

for (const filePath of stagedFiles) {
  if (!shouldProcess(filePath)) {
    continue;
  }
  let buffer;
  try {
    buffer = readFileSync(filePath);
  } catch {
    continue;
  }
  if (isProbablyBinary(buffer)) {
    continue;
  }
  if (!needsFinalNewline(buffer)) {
    continue;
  }
  if (buffer.length === 0) {
    writeFileSync(filePath, '\n');
  } else {
    writeFileSync(filePath, Buffer.concat([buffer, Buffer.from('\n')]));
  }
  fixedFiles.push(filePath);
}

if (fixedFiles.length > 0) {
  execFileSync('git', ['add', '--', ...fixedFiles], { stdio: 'inherit' });
  console.log(`ensure-staged-eof-newline: appended final newline to ${fixedFiles.length} file(s).`);
}
