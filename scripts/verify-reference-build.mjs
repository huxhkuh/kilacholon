import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { isStubEntry, isTopicRequest } from '../src/lib/entry-search.ts';
import { guideTitle, tagline } from '../src/lib/brand.ts';
import { sourceCatalog, entryFile } from './reference-catalog.mjs';

const catalog = await sourceCatalog();
const readable = catalog.filter(entry => !isTopicRequest(entry));
const index = JSON.parse(await fs.readFile('src/data/generated/reference-index.json', 'utf8'));
for (const entry of catalog) {
  const file = entryFile(entry);
  const payload = JSON.parse(await fs.readFile(`dist/reference/${file}`, 'utf8'));
  assert.deepEqual(payload, entry, `${entry.slug}: independent payload mismatch`);
  if (isTopicRequest(entry)) continue;
  const html = await fs.readFile(`dist/entry/${entry.slug}/index.html`, 'utf8');
  const embedded = html.match(/<script type="application\/json" id="entry-data">([^]*?)<\/script>/)?.[1];
  assert(embedded, `${entry.slug}: missing direct-link content`);
  assert.deepEqual(JSON.parse(embedded), { contentFile: file, entry }, `${entry.slug}: bootstrap mismatch`);
  assert(html.includes('data-static-reference'), `${entry.slug}: static reading missing`);
  assert(!entry.shortDescription.includes('קצרמר'), `${entry.slug}: legacy label in summary`);
  if (isStubEntry(entry)) assert(html.includes('<h2>הערך בקצרה</h2>'));
  const metadata = index.find(item => item.slug === entry.slug);
  if (metadata) assert.equal(metadata.contentFile, file);
}
const dictionary = await fs.readFile('dist/dictionary/index.html', 'utf8');
assert.equal((dictionary.match(/\/entry\/[^"\s]+\/\?view=static/g) ?? []).length, readable.length);
assert.equal((dictionary.match(/ — בקצרה</g) ?? []).length, readable.filter(isStubEntry).length);
assert(!dictionary.includes('קצרמר'));
const home = await fs.readFile('dist/index.html', 'utf8');
const guide = await fs.readFile('dist/writing-guide/index.html', 'utf8');
const legacy = await fs.readFile('dist/help/wiki-syntax/index.html', 'utf8');
assert(home.includes(`<title>${tagline} — מיכלכלה</title>`));
assert(guide.includes(`<meta property="og:title" content="${guideTitle} — מיכלכלה"`));
assert(legacy.includes('writing-guide/'));
const assets = await fs.readdir('dist/assets');
assert(!assets.some(name => /^(micro|macro|finance|household|methods)-.*\.js$/.test(name)), 'Obsolete topic chunks must not be shipped');
console.log(`Verified ${catalog.length} complete article payloads, embedded articles and static dictionary links; no topic chunks.`);
