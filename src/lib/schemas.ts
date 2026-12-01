import { z } from 'astro/zod';

export const KEBAB_CASE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const GITHUB_HANDLE = /^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}$/;

export const CATEGORIES = ['virtualization', 'database', 'orchestration', 'self-hosted', 'os', 'other'] as const;
export const ENVIRONMENT_KINDS = ['homelab', 'staging', 'production'] as const;
export const OUTCOMES = ['smooth', 'minor', 'broken', 'rolled-back'] as const;
export const GOTCHA_STATUSES = ['open', 'fixed', 'stale'] as const;

export const slug = z.string().regex(KEBAB_CASE, 'must be kebab-case');
export const version = z
  .string({ error: 'must be a quoted string, e.g. "9.0"' })
  .regex(/^[0-9][0-9A-Za-z.+-]*$/, 'must look like a version, e.g. "9.0" or "1.32"');

export const productSchema = z.object({
  name: z.string().min(1),
  category: z.enum(CATEGORIES),
  homepage: z.url(),
  eol: slug.optional(),
});

export const reportGotchaSchema = z.object({
  id: slug,
  title: z.string().min(1),
  fix: z.string().optional(),
});

export const reportSchema = z.object({
  product: slug,
  from: version,
  to: version,
  date: z.coerce.date(),
  author: z.string().regex(GITHUB_HANDLE, 'must be a lowercase GitHub handle'),
  environment: z.object({
    kind: z.enum(ENVIRONMENT_KINDS),
    platform: z.string().min(1),
    scale: z.string().optional(),
  }),
  outcome: z.enum(OUTCOMES),
  time_spent_minutes: z.number().int().nonnegative(),
  summary: z.string().min(1).max(140),
  gotchas: z.array(reportGotchaSchema).optional(),
  details: z.string().optional(),
  sources: z.array(z.url()).optional(),
});

export const gotchaSchema = z.object({
  product: slug,
  id: slug,
  title: z.string().min(1),
  affects: z.object({ from: version, to: version }),
  status: z.enum(GOTCHA_STATUSES),
  fixed_in: version.nullable().optional(),
  me_too: z.number().int().nonnegative().default(0),
  me_too_by: z.array(z.string().regex(GITHUB_HANDLE, 'must be a lowercase GitHub handle')).optional(),
  issue: z.number().int().positive().optional(),
});

export type Outcome = (typeof OUTCOMES)[number];
export type GotchaStatus = (typeof GOTCHA_STATUSES)[number];
