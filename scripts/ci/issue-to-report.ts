import { appendFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { Document, parse } from 'yaml';
import { reportSchema } from '../../src/lib/schemas';
import { parseIssueForm, stripCodeFence } from './issue-form';

function fail(errors: string[]): never {
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

const body = process.env.ISSUE_BODY ?? '';
const author = (process.env.ISSUE_AUTHOR ?? '').toLowerCase();
const form = parseIssueForm(body);
const field = (label: string): string | undefined => form.get(label) || undefined;

let gotchas: unknown;
try {
  const raw = field('Gotchas');
  gotchas = raw ? parse(stripCodeFence(raw)) : undefined;
} catch (error) {
  fail([`Gotchas is not valid YAML: ${error instanceof Error ? error.message : String(error)}`]);
}

const minutes = field('Time spent (minutes)');
const sources = field('Sources')
  ?.split('\n')
  .map((line) => line.replace(/^[-*]\s*/, '').trim())
  .filter(Boolean);

const candidate = {
  product: field('Product'),
  from: field('From version'),
  to: field('To version'),
  date: field('Date of the upgrade'),
  author,
  environment: {
    kind: field('Environment kind'),
    platform: field('Platform'),
    scale: field('Scale'),
  },
  outcome: field('Outcome'),
  time_spent_minutes: minutes && /^\d+$/.test(minutes) ? Number(minutes) : minutes,
  summary: field('Summary'),
  gotchas: gotchas ?? undefined,
  details: field('Details'),
  sources,
};

const date = candidate.date ?? '';
const result = reportSchema.safeParse(candidate);
const errors = result.success
  ? []
  : result.error.issues
      .filter((issue) => issue.path[0] !== 'date')
      .map((issue) => `\`${issue.path.join('.') || 'form'}\`: ${issue.message}`);
if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) {
  errors.push(`\`date\`: must be a valid YYYY-MM-DD date, got "${date}"`);
}
if (candidate.product && !existsSync(`src/content/products/${candidate.product}.yaml`)) {
  errors.push(`\`product\`: "${candidate.product}" does not exist in src/content/products/`);
}
if (!result.success || errors.length > 0) fail(errors);
const report = result.data;

const doc = new Document({ ...candidate, date, time_spent_minutes: report.time_spent_minutes });
for (const key of ['from', 'to']) {
  const node = doc.get(key, true);
  if (node && typeof node === 'object' && 'type' in node) node.type = 'QUOTE_DOUBLE';
}

const file = `src/content/reports/${report.product}/${report.from}-to-${report.to}/${date}-${author}.yaml`;
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, doc.toString({ lineWidth: 0 }));
console.log(`Wrote ${file}`);

const output = process.env.GITHUB_OUTPUT;
if (output) {
  appendFileSync(output, `file=${file}\nproduct=${report.product}\nfrom=${report.from}\nto=${report.to}\n`);
}
