import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { productSchema, reportSchema } from '../../src/lib/schemas';

const REPORT_PATH = /^src\/content\/reports\/.+\.ya?ml$/;

export type ChangedReport = {
  file: string;
  report: ReturnType<typeof reportSchema.parse>;
};

export function changedReportFiles(): string[] {
  const base = process.env.DIFF_BASE || 'origin/main';
  const output = execFileSync('git', ['diff', '--name-only', '--diff-filter=AM', `${base}...HEAD`], {
    encoding: 'utf8',
  });
  return output.split('\n').filter((file) => REPORT_PATH.test(file));
}

export function loadChangedReports(): ChangedReport[] {
  return changedReportFiles().map((file) => ({
    file,
    report: reportSchema.parse(parse(readFileSync(file, 'utf8'))),
  }));
}

export function productEolId(product: string): string | undefined {
  const file = `src/content/products/${product}.yaml`;
  if (!existsSync(file)) return undefined;
  return productSchema.parse(parse(readFileSync(file, 'utf8'))).eol;
}

export function writeSummary(markdown: string): void {
  const target = process.env.GITHUB_STEP_SUMMARY;
  if (target) appendFileSync(target, `${markdown}\n`);
}
