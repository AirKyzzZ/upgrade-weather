import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parse } from 'yaml';
import { reportSchema } from '../../src/lib/schemas';
import { productEolId, writeSummary } from './changed-reports';
import { fetchReleases, findRelease } from '../../src/lib/endoflife';

const REPORTS_DIR = 'src/content/reports';
const SITE = 'https://airkyzzz.github.io/upgrade-weather';
const REPO = 'https://github.com/AirKyzzZ/upgrade-weather/blob/main';

const files = readdirSync(REPORTS_DIR, { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.ya?ml$/.test(file))
  .sort()
  .map((file) => `${REPORTS_DIR}/${file}`);

const byPath = new Map<string, { product: string; to: string; from: string; files: string[] }>();
for (const file of files) {
  const report = reportSchema.parse(parse(readFileSync(file, 'utf8')));
  const key = `${report.product}/${report.from}-to-${report.to}`;
  const entry = byPath.get(key) ?? { product: report.product, from: report.from, to: report.to, files: [] };
  entry.files.push(file);
  byPath.set(key, entry);
}

const lines: string[] = [];
const skipped: string[] = [];
for (const [key, entry] of byPath) {
  const eolId = productEolId(entry.product);
  if (!eolId) continue;
  const releases = await fetchReleases(eolId).catch((error: unknown) => {
    skipped.push(`${key} (${error instanceof Error ? error.message : String(error)})`);
    return undefined;
  });
  const release = releases && findRelease(releases, entry.to);
  if (!release?.isEol) continue;
  lines.push(
    `- [${entry.product} ${entry.from} -> ${entry.to}](${SITE}/products/${key}/): ${entry.to} is end of life since ${release.eolFrom ?? 'an unknown date'}`,
    ...entry.files.map((file) => `  - [\`${file}\`](${REPO}/${file})`),
  );
}

const count = lines.filter((line) => line.startsWith('- ')).length;
const body = [
  'Upgrade paths whose target version is end of life according to [endoflife.date](https://endoflife.date). Their reports stay online and the site flags these paths as end of life.',
  '',
  count === 0 ? 'No upgrade path targets an end-of-life version.' : lines.join('\n'),
  ...(skipped.length > 0 ? ['', 'Not checked, endoflife.date unreachable:', '', ...skipped.map((path) => `- ${path}`)] : []),
  '',
  `_Updated by the weekly EOL workflow on ${new Date().toISOString().slice(0, 10)}._`,
].join('\n');

writeFileSync(process.env.EOL_BODY_FILE ?? 'eol-reports.md', `${body}\n`);
writeSummary(`### End-of-life upgrade paths\n\n${body}`);
console.log(`${count} upgrade path(s) target an end-of-life version`);
