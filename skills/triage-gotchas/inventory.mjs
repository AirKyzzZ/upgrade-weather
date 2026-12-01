import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';

const REPORTS_DIR = join('src', 'content', 'reports');
const GOTCHAS_DIR = join('src', 'content', 'gotchas');
const onlyProduct = process.argv[2];

const listYaml = (dir) =>
  existsSync(dir)
    ? readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((file) => /\.ya?ml$/.test(file))
    : [];

const entries = new Map();
for (const file of listYaml(REPORTS_DIR)) {
  const report = parse(readFileSync(join(REPORTS_DIR, file), 'utf8'));
  if (onlyProduct && report.product !== onlyProduct) continue;
  for (const gotcha of report.gotchas ?? []) {
    const key = `${report.product}/${gotcha.id}`;
    const entry = entries.get(key) ?? { titles: new Set(), authors: new Set(), paths: new Set(), reports: [] };
    entry.titles.add(gotcha.title);
    entry.authors.add(report.author);
    entry.paths.add(`${report.from}-to-${report.to}`);
    entry.reports.push(join(REPORTS_DIR, file));
    entries.set(key, entry);
  }
}

const rows = [...entries.entries()].sort(
  ([a, x], [b, y]) => y.authors.size - x.authors.size || a.localeCompare(b),
);

for (const [key, entry] of rows) {
  const promoted = existsSync(join(GOTCHAS_DIR, `${key}.yaml`)) ? 'promoted' : 'new';
  console.log(`${key}  authors=${entry.authors.size}  reports=${entry.reports.length}  ${promoted}  paths=${[...entry.paths].join(',')}`);
  for (const title of entry.titles) console.log(`  title: ${title}`);
  for (const report of entry.reports) console.log(`  report: ${report}`);
}
