import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';

const extensions = new Set([
  '.cjs',
  '.css',
  '.html',
  '.js',
  '.json',
  '.md',
  '.mjs',
  '.scss',
  '.ts',
  '.tsx',
  '.yaml',
  '.yml',
]);

const fix = process.argv.includes('--fix');
const root = process.cwd();

const files = execSync('git ls-files', { encoding: 'utf8' })
  .trim()
  .split(/\r?\n/)
  .filter((relativePath) => extensions.has(extname(relativePath)));

const missing = [];

for (const relativePath of files) {
  const absolutePath = join(root, relativePath);
  const contents = readFileSync(absolutePath);
  if (contents.length === 0) {
    continue;
  }
  if (contents[contents.length - 1] !== 0x0a) {
    missing.push(relativePath);
    if (fix) {
      writeFileSync(absolutePath, Buffer.concat([contents, Buffer.from('\n')]));
    }
  }
}

if (missing.length === 0) {
  process.exit(0);
}

if (fix) {
  console.log(`Fixed final newline on ${missing.length} file(s):`);
  for (const file of missing) {
    console.log(`  ${file}`);
  }
  process.exit(0);
}

console.error(`Expected a single LF at end of file (${missing.length}):`);
for (const file of missing) {
  console.error(`  ${file}`);
}
process.exit(1);
