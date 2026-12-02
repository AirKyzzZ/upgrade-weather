import { getCollection, type CollectionEntry } from 'astro:content';
import { fetchReleases, findRelease, type Release } from './endoflife';
import { forecast, type Forecast } from './forecast';
import { compareVersions } from './format';

export type Product = CollectionEntry<'products'>;
export type Report = CollectionEntry<'reports'>;
export type Gotcha = CollectionEntry<'gotchas'>;

export interface UpgradePath {
  key: string;
  slug: string;
  product: Product;
  from: string;
  to: string;
  reports: Report[];
  gotchas: Gotcha[];
  forecast: Forecast;
  lastReported: Date;
  /** Set when endoflife.date says the target version is no longer supported. */
  eol?: { since: string | null };
}

export function pathSlug(from: string, to: string): string {
  return `${from}-to-${to}`;
}

function newestFirst(a: Report, b: Report): number {
  return b.data.date.getTime() - a.data.date.getTime();
}

const releasesByProduct = new Map<string, Promise<Release[] | undefined>>();

/** Releases of a product on endoflife.date, fetched once per build. Undefined when unreachable, so the build never fails on it. */
function releasesFor(eolId: string): Promise<Release[] | undefined> {
  let releases = releasesByProduct.get(eolId);
  if (!releases) {
    releases = fetchReleases(eolId).catch((error: unknown) => {
      console.warn(`[eol] skipping ${eolId}: ${error instanceof Error ? error.message : String(error)}`);
      return undefined;
    });
    releasesByProduct.set(eolId, releases);
  }
  return releases;
}

async function eolStatus(product: Product, to: string): Promise<UpgradePath['eol']> {
  if (!product.data.eol) return undefined;
  const releases = await releasesFor(product.data.eol);
  const release = releases && findRelease(releases, to);
  return release?.isEol ? { since: release.eolFrom ?? null } : undefined;
}

export async function loadSite() {
  const [products, reports, gotchas] = await Promise.all([
    getCollection('products'),
    getCollection('reports'),
    getCollection('gotchas'),
  ]);
  const productById = new Map(products.map((product) => [product.id, product]));
  const grouped = new Map<string, Report[]>();
  for (const report of reports) {
    const key = `${report.data.product.id}/${pathSlug(report.data.from, report.data.to)}`;
    grouped.set(key, [...(grouped.get(key) ?? []), report]);
  }

  const paths: UpgradePath[] = [];
  for (const [key, group] of grouped) {
    const { product: ref, from, to } = group[0].data;
    const product = productById.get(ref.id);
    if (!product) throw new Error(`Unknown product "${ref.id}" in ${key}`);
    const sorted = [...group].sort(newestFirst);
    const pathGotchas = gotchas.filter(
      (gotcha) => gotcha.data.product.id === product.id && gotcha.data.affects.from === from && gotcha.data.affects.to === to,
    );
    paths.push({
      key,
      slug: pathSlug(from, to),
      product,
      from,
      to,
      reports: sorted,
      gotchas: pathGotchas,
      forecast: forecast(
        sorted.map((report) => report.data),
        pathGotchas.map((gotcha) => gotcha.data),
      ),
      lastReported: sorted[0].data.date,
      eol: await eolStatus(product, to),
    });
  }
  paths.sort(
    (a, b) =>
      a.product.data.name.localeCompare(b.product.data.name) || compareVersions(b.to, a.to) || compareVersions(b.from, a.from),
  );

  return { products, reports, gotchas, paths, productById };
}
