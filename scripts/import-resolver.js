import { readdirSync, statSync } from 'node:fs';
import { resolve, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const roots = ['backend/src', 'backend/tests'].map((path) => resolve(root, path));
const files = roots.flatMap(collectJavaScript);
const missing = [];

for (const file of files) {
  const source = await import('node:fs/promises').then(({ readFile }) => readFile(file, 'utf8'));
  const references = source.matchAll(/(?:\bfrom\s*|\bimport\s*\(|\brequire\s*\()(['"])(\.[^'"]+)\1/g);
  for (const [, , reference] of references) {
    const base = resolve(dirname(file), reference);
    const candidates = extname(base)
      ? [base]
      : [base, `${base}.js`, `${base}.mjs`, `${base}.cjs`, resolve(base, 'index.js')];
    if (!candidates.some((candidate) => {
      try { return statSync(candidate).isFile(); } catch { return false; }
    })) missing.push(`${file}: ${reference}`);
  }
}

if (missing.length) {
  process.stderr.write(`Unresolved relative imports:\n${missing.map((item) => `- ${item}`).join('\n')}\n`);
  process.exitCode = 1;
} else {
  process.stdout.write(`Relative import check passed for ${files.length} JavaScript files.\n`);
}

function collectJavaScript(path) {
  return readdirSync(path).flatMap((entry) => {
    if (['node_modules', 'dist', 'coverage'].includes(entry)) return [];
    const child = resolve(path, entry);
    const stat = statSync(child);
    if (stat.isDirectory()) return collectJavaScript(child);
    return child.endsWith('.js') ? [child] : [];
  });
}
