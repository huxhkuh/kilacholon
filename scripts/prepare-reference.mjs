import fs from 'node:fs/promises';
import { illustrations } from "../src/data/illustrations/index.ts";
import { entries } from '../src/data/content.ts';
import { explanationParts, normalizeSearch, readingMinutes } from '../src/lib/entry-search.ts';
import { sourceCatalog, entryFile } from './reference-catalog.mjs';

const catalog = await sourceCatalog();
const seedSlugs = new Set(entries.map(entry => entry.slug));
await fs.mkdir('src/data/generated', { recursive: true });
// This directory contains generated public reference data only.
await fs.rm('public/reference', { recursive: true, force: true });
await fs.mkdir('public/reference', { recursive: true });
const index = [];
const search = {};
for (const entry of catalog) {
  if (!/^[a-z0-9\u0590-\u05ff-]+$/.test(entry.slug)) throw new Error('Unsafe article slug');
  const contentFile = entryFile(entry);
  await fs.writeFile(`public/reference/${contentFile}`, JSON.stringify(entry));
  if (seedSlugs.has(entry.slug)) continue;
  // Keep the searchable body terms out of the initial JS. Versioning by the
  // article filename prevents older text matching a newer revision.
  search[contentFile] = [...new Set(normalizeSearch(`${explanationParts(entry).explanation} ${entry.whyImportant} ${entry.example}`).split(' '))].join(' ');
  index.push({
    ...entry, fullDescription: '', whyImportant: '', example: '', pros: [], cons: [], faq: [], sources: [],
    contentFile, readingTime: readingMinutes(entry),
  });
}
await fs.writeFile('src/data/generated/reference-index.json', JSON.stringify(index));
await fs.writeFile('src/data/generated/reference-search.json', JSON.stringify(search));
console.log(`Prepared ${catalog.length} independent articles and a complete searchable index.`);
const calculators = catalog.filter(({ slug }) =>
  slug === 'ribit-deribit' || illustrations[slug]?.[1] === 'order' || typeof illustrations[slug]?.[3] === 'number'
).map(entry => entry.slug);
await fs.writeFile('src/data/generated/calculators.json', JSON.stringify(calculators));
// Only the contributor pages need the original links for source attribution.
const sources = Object.fromEntries(catalog.map(entry => [entry.slug, (entry.sources ?? []).map(s => s.url)]));
await fs.writeFile('src/data/generated/reference-sources.json', JSON.stringify(sources));
