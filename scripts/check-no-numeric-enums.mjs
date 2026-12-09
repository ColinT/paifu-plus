import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const DEFAULT_ROOTS = ['packages', 'services', 'apps/mahjong-web'];

const roots = process.argv.length > 2 ? process.argv.slice(2) : DEFAULT_ROOTS;

const ENUM_DECLARATION = /^\s*(?:export\s+)?(?:const\s+)?enum\s+(\w+)\s*\{/;
const STRING_MEMBER = /^\s*\w+\s*=\s*(?:'[^']*'|"[^"]*")\s*,?\s*$/;
const BARE_MEMBER = /^\s*\w+\s*,?\s*$/;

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

function checkEnumBody(lines, startIndex, enumName, file, violations) {
  for (let index = startIndex; index < lines.length; index += 1) {
    const line = lines[index];
    const trimmed = line.trim();
    if (trimmed === '}' || trimmed.startsWith('}')) return;
    if (
      trimmed === '' ||
      trimmed.startsWith('//') ||
      trimmed.startsWith('/*') ||
      trimmed.startsWith('*')
    ) {
      continue;
    }
    if (STRING_MEMBER.test(line)) continue;
    if (BARE_MEMBER.test(line)) continue;
    violations.push({
      file,
      line: index + 1,
      reason: `enum ${enumName} member must have a string value, not numeric or auto-incremented`,
      text: trimmed,
    });
  }
}

const violations = [];

for (const root of roots) {
  const absoluteRoot = path.resolve(root);
  let files;
  try {
    files = await collectTypeScriptFiles(absoluteRoot);
  } catch {
    console.error(`check:no-numeric-enums: could not read ${root}`);
    process.exitCode = 1;
    continue;
  }
  for (const file of files) {
    const content = await readFile(file, 'utf8');
    const lines = content.split(/\r?\n/);
    const relativeFile = path.relative(process.cwd(), file);
    for (let index = 0; index < lines.length; index += 1) {
      const match = lines[index].match(ENUM_DECLARATION);
      if (match) {
        checkEnumBody(lines, index + 1, match[1], relativeFile, violations);
      }
    }
  }
}

if (violations.length > 0) {
  console.error('Numeric enums are banned (see .cursor/rules/no-numeric-enums.mdc):\n');
  for (const violation of violations) {
    console.error(
      `${violation.file}:${violation.line}: ${violation.reason}\n  ${violation.text}\n`,
    );
  }
  process.exit(1);
}

console.log(`check:no-numeric-enums: ok (${roots.join(', ')})`);
