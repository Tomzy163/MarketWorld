import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
let trackedFiles;
try {
  trackedFiles = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' })
    .split(/\r?\n/).filter(Boolean);
} catch {
  trackedFiles = walk(root);
}
trackedFiles = trackedFiles.filter((file) => !file.includes('node_modules/') && existsSync(resolve(root, file)));

const patterns = [
  { name: 'unfinished marker', regex: new RegExp(`\\b(T${'ODO'}|FIX${'ME'})\\b`, 'i') },
  { name: 'unsafe socket room join', regex: /socket\.join\s*\(\s*(room|data\.room|payload\.room)/ },
  { name: 'client trusted payment marker', regex: /client[-_\s]?provided payment status/i },
];

const findings = [];

for (const file of trackedFiles) {
  if (/\.(png|jpg|jpeg|gif|ico|lock)$/i.test(file) || /^(docs?)\//i.test(file) || /(^|\/)(ARCHITECTURE[^/]*\.md)$/i.test(file)) {
    continue;
  }
  if (!/\.(js|jsx|ts|tsx|vue|sql)$/i.test(file)) {
    continue;
  }

  const text = readFileSync(resolve(root, file), 'utf8');
  for (const pattern of patterns) {
    if (pattern.regex.test(text)) {
      findings.push(`${file}: ${pattern.name}`);
    }
  }
}

if (findings.length > 0) {
  console.error(`Static audit found issues:\n${findings.map((item) => `- ${item}`).join('\n')}`);
  process.exit(1);
}

process.stdout.write('Static audit checks passed.\n');

function walk(directory, relative = '') {
  return readdirSync(directory).flatMap((entry) => {
    if (['.git', 'node_modules', 'dist', 'coverage'].includes(entry)) return [];
    const absolute = resolve(directory, entry);
    const path = relative ? `${relative}/${entry}` : entry;
    return statSync(absolute).isDirectory() ? walk(absolute, path) : [path];
  });
}
