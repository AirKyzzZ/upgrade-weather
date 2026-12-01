import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { gotchaSchema, productSchema, reportSchema } from './lib/schemas';

const pathId = ({ entry }: { entry: string }) => entry.replace(/\.ya?ml$/, '');

const products = defineCollection({
  loader: glob({ pattern: '*.{yaml,yml}', base: './src/content/products', generateId: pathId }),
  schema: productSchema,
});

const reports = defineCollection({
  loader: glob({ pattern: '*/*/*.{yaml,yml}', base: './src/content/reports', generateId: pathId }),
  schema: reportSchema.extend({ product: reference('products') }),
});

const gotchas = defineCollection({
  loader: glob({ pattern: '*/*.{yaml,yml}', base: './src/content/gotchas', generateId: pathId }),
  schema: gotchaSchema.extend({ product: reference('products') }),
});

export const collections = { products, reports, gotchas };
