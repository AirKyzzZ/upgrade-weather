import { loadChangedReports, productEolId, writeSummary } from './changed-reports';
import { compareVersions, fetchReleases, findRelease, type Release } from '../../src/lib/endoflife';

const rows: string[] = [];
let failed = false;

function record(file: string, path: string, status: 'ok' | 'warning' | 'error', message: string): void {
  const line = `${status.padEnd(8)}${file}: ${message}`;
  if (status === 'error') {
    failed = true;
    console.error(line);
  } else {
    console.log(line);
  }
  rows.push(`| \`${file}\` | ${path} | ${status} | ${message} |`);
}

const reports = loadChangedReports();
const cache = new Map<string, Release[] | Error>();

for (const { file, report } of reports) {
  const path = `${report.product} ${report.from} -> ${report.to}`;
  if (compareVersions(report.to, report.from) < 0) {
    record(file, path, 'error', `downgrade, "to" (${report.to}) is older than "from" (${report.from})`);
    continue;
  }
  const eolId = productEolId(report.product);
  if (!eolId) {
    record(file, path, 'warning', 'product has no `eol` id, versions not checked');
    continue;
  }
  if (!cache.has(eolId)) {
    cache.set(eolId, await fetchReleases(eolId).catch((error: unknown) => (error instanceof Error ? error : new Error(String(error)))));
  }
  const releases = cache.get(eolId);
  if (!releases || releases instanceof Error) {
    record(file, path, 'warning', `endoflife.date unreachable (${releases?.message}), versions not checked`);
    continue;
  }
  const unknown = [report.from, report.to].filter((version) => !findRelease(releases, version));
  if (unknown.length > 0) {
    record(file, path, 'error', `unknown version(s) for ${eolId} on endoflife.date: ${unknown.join(', ')}`);
    continue;
  }
  record(file, path, 'ok', `both versions exist on endoflife.date (${eolId})`);
}

if (reports.length === 0) console.log('No changed report, nothing to check.');

writeSummary(
  [
    '### Version check',
    '',
    reports.length === 0
      ? 'No report changed in this pull request.'
      : ['| File | Upgrade path | Status | Details |', '| --- | --- | --- | --- |', ...rows].join('\n'),
  ].join('\n'),
);

if (failed) process.exit(1);
