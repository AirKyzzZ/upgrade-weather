import { z } from 'astro/zod';

const releaseSchema = z.object({
  name: z.string(),
  isEol: z.boolean(),
  eolFrom: z.string().nullable().optional(),
  latest: z.object({ name: z.string() }).nullable().optional(),
});

const productSchema = z.object({
  result: z.object({ releases: z.array(releaseSchema) }),
});

export type Release = z.infer<typeof releaseSchema>;

export async function fetchReleases(eolId: string): Promise<Release[]> {
  const response = await fetch(`https://endoflife.date/api/v1/products/${eolId}`, {
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`endoflife.date returned ${response.status} for "${eolId}"`);
  return productSchema.parse(await response.json()).result.releases;
}

function segments(version: string): number[] {
  return version.split('.').map((part) => Number.parseInt(part, 10) || 0);
}

export function compareVersions(a: string, b: string): number {
  const left = segments(a);
  const right = segments(b);
  for (let i = 0; i < Math.max(left.length, right.length); i += 1) {
    const diff = (left[i] ?? 0) - (right[i] ?? 0);
    if (diff !== 0) return Math.sign(diff);
  }
  return 0;
}

function startsWith(version: string, prefix: string): boolean {
  const head = segments(prefix);
  const parts = segments(version);
  return parts.length >= head.length && head.every((part, i) => part === parts[i]);
}

export function findRelease(releases: Release[], version: string): Release | undefined {
  return releases.find((release) => {
    if (startsWith(release.name, version)) return true;
    if (!startsWith(version, release.name)) return false;
    if (!release.latest) return true;
    const depth = segments(release.latest.name).length;
    return compareVersions(version.split('.').slice(0, depth).join('.'), release.latest.name) <= 0;
  });
}
