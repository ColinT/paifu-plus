import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const STRING_LITERAL_UNION = /(?:(?:'[^'\\]*'|"[^"\\]*")(?:\s*\|\s*(?:'[^'\\]*'|"[^"\\]*"))+)/;

const DEFAULT_ROOTS = ['packages', 'services', 'apps/mahjong-web'];

const roots = process.argv.length > 2 ? process.argv.slice(2) : DEFAULT_ROOTS;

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

function isCommentOnlyLine(trimmed) {
  return (
    trimmed.startsWith('//') ||
    trimmed.startsWith('*') ||
    trimmed.startsWith('/*') ||
    trimmed.endsWith('*/')
  );
}

const violations = [];

for (const root of roots) {
  const absoluteRoot = path.resolve(root);
  let files;
  try {
    files = await collectTypeScriptFiles(absoluteRoot);
  } catch {
    console.error(`check:no-string-unions: could not read ${root}`);
    process.exitCode = 1;
    continue;
  }
  for (const file of files) {
    const content = await readFile(file, 'utf8');
    const lines = content.split(/\r?\n/);
    for (let index = 0; index < lines.length; index += 1) {
      const trimmed = lines[index].trim();
      if (isCommentOnlyLine(trimmed)) continue;
      if (STRING_LITERAL_UNION.test(lines[index])) {
        violations.push({
          file: path.relative(process.cwd(), file),
          line: index + 1,
          text: trimmed,
        });
      }
    }
  }
}

if (violations.length > 0) {
  console.error('String literal unions are banned. Use string enums or object discriminants.\n');
  for (const violation of violations) {
    console.error(`${violation.file}:${violation.line}: ${violation.text}`);
  }
  process.exit(1);
}

console.log(`check:no-string-unions: ok (${roots.join(', ')})`);
