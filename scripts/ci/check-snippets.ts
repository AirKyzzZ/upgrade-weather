import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { scanSnippet } from './blocklist';
import { loadChangedReports, writeSummary } from './changed-reports';

const workdir = mkdtempSync(join(tmpdir(), 'snippets-'));
const flags: string[] = [];
const lintErrors: string[] = [];
const rows: string[] = [];

for (const { file, report } of loadChangedReports()) {
  for (const gotcha of report.gotchas ?? []) {
    if (!gotcha.fix) continue;
    const where = `${file} (${gotcha.id})`;

    const hits = scanSnippet(gotcha.fix);
    for (const hit of hits) {
      const message = `${where}: blocked command "${hit.rule}" in \`${hit.line}\``;
      flags.push(message);
      console.error(`error   ${message}`);
    }

    const script = join(workdir, `${rows.length}.sh`);
    writeFileSync(script, `#!/usr/bin/env bash\n${gotcha.fix}`);
    const lint = spawnSync('shellcheck', ['--shell=bash', '--severity=warning', '--format=gcc', script], {
      encoding: 'utf8',
    });
    if (lint.error || (lint.status !== 0 && lint.status !== 1)) {
      throw new Error(`shellcheck failed on ${where}: ${lint.error?.message ?? lint.stderr}`);
    }
    const findings = lint.stdout
      .split('\n')
      .filter(Boolean)
      .map((line) => line.replace(`${script}:`, 'line '));
    for (const finding of findings) {
      lintErrors.push(`${where}: ${finding}`);
      console.error(`error   ${where}: shellcheck ${finding}`);
    }

    const status = hits.length > 0 ? 'blocked' : findings.length > 0 ? 'shellcheck' : 'ok';
    rows.push(`| \`${file}\` | ${gotcha.id} | ${status} |`);
  }
}

if (process.env.FLAGS_FILE) {
  writeFileSync(process.env.FLAGS_FILE, `${JSON.stringify({ pr: Number(process.env.PR_NUMBER), flags }, null, 2)}\n`);
}

writeSummary(
  [
    '### Fix snippets',
    '',
    rows.length === 0
      ? 'No `fix` snippet in the changed reports.'
      : ['| File | Gotcha | Result |', '| --- | --- | --- |', ...rows].join('\n'),
    ...(flags.length > 0 ? ['', '**Needs a human:**', '', ...flags.map((flag) => `- ${flag}`)] : []),
  ].join('\n'),
);

console.log(`${rows.length} snippet(s) checked, ${flags.length} blocked, ${lintErrors.length} shellcheck finding(s)`);
if (flags.length > 0 || lintErrors.length > 0) process.exit(1);
