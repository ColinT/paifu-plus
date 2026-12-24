import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const DEFAULT_ROOTS = ['packages', 'services', 'apps/mahjong-web'];

const roots = process.argv.length > 2 ? process.argv.slice(2) : DEFAULT_ROOTS;

const EXPORT_BANNED_NAME = /export (async )?function (read|fetch|resolve)[A-Z]/;
const EXPORT_MISSING_GET =
  /export (async )?function ([a-z][a-zA-Z0-9]*)For(Request|ExpressRequest)\b/;
const EXPORT_LEGACY_QUERY =
  /export (async )?function (player|firebaseUser)[A-Z]|export (async )?function (lobbyRoom|leaveLobby)(Ok|Fail)\b/;
const LOCAL_READ_FETCH = /^\s*function (read|fetch)[A-Z]/;
/** Pure query helpers must use get* / is*, not check/select/enumerate/sum/count/calculate/append (see naming.mdc). */
const EXPORT_PURE_QUERY_BANNED_PREFIX =
  /export (async )?function (check|select|enumerate|sum|count|calculate|append)[A-Z]/;
/** One property/field declaration per line, e.g. `readonly riichi: boolean;` or `tsumogiri?: boolean;`. */
const BOOLEAN_FIELD_DECLARATION =
  /^\s*(?:readonly\s+)?([a-zA-Z_$][a-zA-Z0-9_$]*)\??:\s*boolean;\s*$/;
/** Discriminated-union tag fields (see discriminated-unions-over-null.mdc) are not boolean flags. */
const BOOLEAN_FIELD_NAME_ALLOWLIST = new Set(['occupied', 'ok']);
const BOOLEAN_BAD_PREFIX = '(?:any|has|should|show|can)';
const BOOLEAN_FUNCTION_DECLARATION = new RegExp(
  `\\bfunction ${BOOLEAN_BAD_PREFIX}[A-Z][a-zA-Z0-9]*\\([^)]*\\)\\s*:\\s*boolean\\b`,
);
const BOOLEAN_METHOD_DECLARATION = new RegExp(
  `^\\s*(?:(?:public|protected|private)\\s+)?${BOOLEAN_BAD_PREFIX}[A-Z][a-zA-Z0-9]*\\([^)]*\\)\\s*:\\s*boolean\\b`,
);
const BOOLEAN_LOCAL_BINDING = new RegExp(
  `\\b(?:const|let) ${BOOLEAN_BAD_PREFIX}[A-Z][a-zA-Z0-9]*\\s*=`,
);
const BOOLEAN_READONLY_COMPUTED = new RegExp(
  `\\breadonly ${BOOLEAN_BAD_PREFIX}[A-Z][a-zA-Z0-9]*\\s*=\\s*computed\\b`,
);
const BOOLEAN_PARAMETER = new RegExp(
  `\\b${BOOLEAN_BAD_PREFIX}[A-Z][a-zA-Z0-9]*\\s*:\\s*boolean\\b`,
);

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

function isCommentLine(trimmed) {
  return (
    trimmed.startsWith('//') ||
    trimmed.startsWith('*') ||
    trimmed.startsWith('/*') ||
    trimmed.endsWith('*/')
  );
}

function checkLine(line, file, lineNumber, violations) {
  const trimmed = line.trim();
  if (isCommentLine(trimmed)) return;

  if (EXPORT_BANNED_NAME.test(line)) {
    violations.push({
      file,
      line: lineNumber,
      reason: 'use get* instead of read/fetch/resolve',
      text: trimmed,
    });
  }
  const missingGet = line.match(EXPORT_MISSING_GET);
  if (missingGet && !missingGet[2].startsWith('get') && !missingGet[2].startsWith('set')) {
    violations.push({
      file,
      line: lineNumber,
      reason: 'query functions need get prefix',
      text: trimmed,
    });
  }
  if (EXPORT_LEGACY_QUERY.test(line)) {
    violations.push({ file, line: lineNumber, reason: 'rename to get* or create*', text: trimmed });
  }
  if (LOCAL_READ_FETCH.test(line)) {
    violations.push({
      file,
      line: lineNumber,
      reason: 'use get* instead of read/fetch',
      text: trimmed,
    });
  }
  if (EXPORT_PURE_QUERY_BANNED_PREFIX.test(line)) {
    violations.push({
      file,
      line: lineNumber,
      reason:
        'pure exported functions use get* (is* for boolean), not check/select/enumerate/sum/count/calculate/append',
      text: trimmed,
    });
  }
  const booleanField = line.match(BOOLEAN_FIELD_DECLARATION);
  if (
    booleanField &&
    !booleanField[1].startsWith('is') &&
    !BOOLEAN_FIELD_NAME_ALLOWLIST.has(booleanField[1])
  ) {
    violations.push({
      file,
      line: lineNumber,
      reason: 'boolean fields need is prefix',
      text: trimmed,
    });
  }
  if (BOOLEAN_FUNCTION_DECLARATION.test(line)) {
    violations.push({
      file,
      line: lineNumber,
      reason: 'boolean functions need is* prefix (not has/can/should/show/any)',
      text: trimmed,
    });
  }
  if (BOOLEAN_METHOD_DECLARATION.test(line)) {
    violations.push({
      file,
      line: lineNumber,
      reason: 'boolean methods need is* prefix (not has/can/should/show/any)',
      text: trimmed,
    });
  }
  if (BOOLEAN_LOCAL_BINDING.test(line)) {
    violations.push({
      file,
      line: lineNumber,
      reason: 'boolean locals need is* prefix (not has/can/should/show/any)',
      text: trimmed,
    });
  }
  if (BOOLEAN_READONLY_COMPUTED.test(line)) {
    violations.push({
      file,
      line: lineNumber,
      reason: 'boolean computed signals need is* prefix (not has/can/should/show/any)',
      text: trimmed,
    });
  }
  if (BOOLEAN_PARAMETER.test(line)) {
    violations.push({
      file,
      line: lineNumber,
      reason: 'boolean parameters need is* prefix (not has/can/should/show/any)',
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
    console.error(`check:naming: could not read ${root}`);
    process.exitCode = 1;
    continue;
  }
  for (const file of files) {
    const content = await readFile(file, 'utf8');
    const lines = content.split(/\r?\n/);
    for (let index = 0; index < lines.length; index += 1) {
      checkLine(lines[index], path.relative(process.cwd(), file), index + 1, violations);
    }
  }
}

if (violations.length > 0) {
  console.error('Naming convention violations (see .cursor/rules/naming.mdc):\n');
  for (const violation of violations) {
    console.error(
      `${violation.file}:${violation.line}: ${violation.reason}\n  ${violation.text}\n`,
    );
  }
  process.exit(1);
}

console.log(`check:naming: ok (${roots.join(', ')})`);
