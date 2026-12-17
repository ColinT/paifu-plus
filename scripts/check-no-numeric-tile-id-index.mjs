import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const DEFAULT_ROOTS = ['packages', 'services', 'apps/mahjong-web'];

const roots = process.argv.length > 2 ? process.argv.slice(2) : DEFAULT_ROOTS;

const BANNED_PATTERNS = [
  {
    pattern: /\bgetAgariTileIndex\b/,
    message: 'use getAgariCanonicalTileId and TileId-keyed counts',
  },
  {
    pattern: /\bget\w*TileIndex\s*\(/,
    message: 'do not map TileId to numeric indices in match stack code',
  },
  { pattern: /\btileIdTo34\b/, message: '34-index tile codec is legacy paifu-plus only' },
  { pattern: /\bto34Index\b/, message: '34-index tile codec is legacy paifu-plus only' },
  {
    pattern: /34-type agari bucket/,
    message: 'describe agari buckets with canonical TileId lists',
  },
];

async function collectTypeScriptFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist') continue;
      files.push(...(await collectTypeScriptFiles(fullPath)));
      continue;
    }
    if (entry.isFile() && entry.name.endsWith('.ts') && !entry.name.endsWith('.d.ts')) {
      files.push(fullPath);
    }
  }
  return files;
}

async function main() {
  const violations = [];
  for (const root of roots) {
    const files = await collectTypeScriptFiles(root);
    for (const file of files) {
      const text = await readFile(file, 'utf8');
      for (const { pattern, message } of BANNED_PATTERNS) {
        if (pattern.test(text)) {
          violations.push(`${file}: ${message} (matched ${pattern})`);
        }
      }
    }
  }
  if (violations.length > 0) {
    console.error('check:no-numeric-tile-id-index failed:\n');
    for (const line of violations) {
      console.error(`  ${line}`);
    }
    process.exit(1);
  }
  console.log('check:no-numeric-tile-id-index: ok');
}

main();
