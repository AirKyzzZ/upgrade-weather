import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { parse } from 'yaml';
import type { z } from 'astro/zod';
import { gotchaSchema, productSchema, reportSchema } from '../src/lib/schemas';

const CONTENT_DIR = join(process.cwd(), 'src', 'content');
const YAML_FILE = /\.ya?ml$/;

const errors: string[] = [];
const notices: string[] = [];

function listYaml(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((file) => YAML_FILE.test(file))
    .map((file) => file.split(sep).join('/'))
    .sort();
}

function load<S extends z.ZodType>(schema: S, file: string): z.infer<S> | undefined {
  const label = relative(process.cwd(), file);
  let raw: unknown;
  try {
    raw = parse(readFileSync(file, 'utf8'));
  } catch (error) {
    errors.push(`${label}: invalid YAML (${error instanceof Error ? error.message : String(error)})`);
    return undefined;
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    for (const issue of result.error.issues) {
      errors.push(`${label}: ${issue.path.join('.') || '(root)'}: ${issue.message}`);
    }
    return undefined;
  }
  return result.data;
}

function isoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

const productsDir = join(CONTENT_DIR, 'products');
const products = new Set<string>();
for (const file of listYaml(productsDir)) {
  const id = file.replace(YAML_FILE, '');
  if (file.includes('/')) {
    errors.push(`src/content/products/${file}: products must live directly in src/content/products/`);
    continue;
  }
  if (load(productSchema, join(productsDir, file))) products.add(id);
}

const gotchasDir = join(CONTENT_DIR, 'gotchas');
const gotchas = new Set<string>();
for (const file of listYaml(gotchasDir)) {
  const label = `src/content/gotchas/${file}`;
  const gotcha = load(gotchaSchema, join(gotchasDir, file));
  if (!gotcha) continue;
  const expected = `${gotcha.product}/${gotcha.id}.yaml`;
  if (file.replace(YAML_FILE, '.yaml') !== expected) {
    errors.push(`${label}: path does not match content, expected src/content/gotchas/${expected}`);
  }
  if (!products.has(gotcha.product)) {
    errors.push(`${label}: product "${gotcha.product}" does not exist in src/content/products/`);
  }
  gotchas.add(`${gotcha.product}/${gotcha.id}`);
}

const reportsDir = join(CONTENT_DIR, 'reports');
const seen = new Map<string, string>();
let reportCount = 0;
for (const file of listYaml(reportsDir)) {
  const label = `src/content/reports/${file}`;
  const report = load(reportSchema, join(reportsDir, file));
  if (!report) continue;
  reportCount += 1;
  const date = isoDay(report.date);
  const expected = `${report.product}/${report.from}-to-${report.to}/${date}-${report.author}.yaml`;
  if (file.replace(YAML_FILE, '.yaml') !== expected) {
    errors.push(`${label}: path does not match content, expected src/content/reports/${expected}`);
  }
  if (!products.has(report.product)) {
    errors.push(`${label}: product "${report.product}" does not exist in src/content/products/`);
  }
  if (report.from === report.to) {
    errors.push(`${label}: "from" and "to" are the same version (${report.from})`);
  }
  const key = [report.author, report.product, report.from, report.to, date].join('|');
  const previous = seen.get(key);
  if (previous) {
    errors.push(`${label}: duplicate of ${previous} (same author, upgrade path and date)`);
  } else {
    seen.set(key, label);
  }
  for (const gotcha of report.gotchas ?? []) {
    if (!gotchas.has(`${report.product}/${gotcha.id}`)) {
      notices.push(`${label}: new gotcha "${gotcha.id}" (no src/content/gotchas/${report.product}/${gotcha.id}.yaml yet)`);
    }
  }
}

for (const notice of notices) console.log(`notice  ${notice}`);
for (const error of errors) console.error(`error   ${error}`);

const summary = `${products.size} products, ${gotchas.size} gotchas, ${reportCount} reports checked`;
if (errors.length > 0) {
  console.error(`\n${errors.length} error(s), ${summary}`);
  process.exit(1);
}
console.log(`\nContent is valid: ${summary}`);
