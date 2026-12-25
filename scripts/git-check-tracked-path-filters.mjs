import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

const skipExtensionPattern =
  /\.(png|jpe?g|gif|webp|ico|pdf|woff2?|ttf|eot|mp4|webm|zip|gz|br|avif|sqlite|bin)$/i;

function normalizeRelativePath(relativePath) {
  return relativePath.replace(/\\/g, '/');
}

function loadPrettierIgnorePrefixes() {
  const content = readFileSync(join(repoRoot, '.prettierignore'), 'utf8');
  const entries = [];
  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (trimmed.length === 0 || trimmed.startsWith('#')) {
      continue;
    }
    entries.push(trimmed);
  }
  return entries;
}

const prettierIgnoreEntries = loadPrettierIgnorePrefixes();

export function isBinaryOrSkippedExtension(relativePath) {
  return skipExtensionPattern.test(relativePath);
}

export function isPrettierIgnored(relativePath) {
  const normalized = normalizeRelativePath(relativePath);
  for (const entry of prettierIgnoreEntries) {
    if (entry === '**/dist/') {
      if (normalized.includes('/dist/') || normalized.startsWith('dist/')) {
        return true;
      }
      continue;
    }
    if (entry.endsWith('/')) {
      if (normalized.startsWith(entry)) {
        return true;
      }
      continue;
    }
    if (normalized === entry) {
      return true;
    }
  }
  return false;
}

export function isEditorconfigExcluded(relativePath) {
  const normalized = normalizeRelativePath(relativePath);
  if (normalized.startsWith('apps/paifu-plus/')) {
    return true;
  }
  if (normalized.startsWith('tools/video-transcribe/')) {
    return true;
  }
  if (normalized.startsWith('.claude/')) {
    return true;
  }
  if (normalized.includes('/dist/') || normalized.startsWith('dist/')) {
    return true;
  }
  if (normalized.includes('/.angular/') || normalized.startsWith('.angular/')) {
    return true;
  }
  return false;
}

export function isPrettierCheckPath(relativePath) {
  if (isBinaryOrSkippedExtension(relativePath)) {
    return false;
  }
  return !isPrettierIgnored(relativePath);
}

export function isEditorconfigCheckPath(relativePath) {
  if (isBinaryOrSkippedExtension(relativePath)) {
    return false;
  }
  return !isEditorconfigExcluded(relativePath);
}

export { repoRoot as gitCheckRepoRoot };
