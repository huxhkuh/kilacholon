import { createHash } from 'node:crypto';
import { passages } from '../src/lib/article-citations.ts';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { infoPages } from '../src/lib/site-info.ts';
import { isStubEntry, isTopicRequest, readerFaq } from '../src/lib/entry-search.ts';
import { readingLevel } from '../src/lib/reading-level.ts';
import { learningPaths } from '../src/data/paths.ts';
import { subjectArt } from '../src/lib/subject-art.ts';
import { illustrations } from '../src/data/illustrations/index.ts';
import { guideTitle, tagline } from '../src/lib/brand.ts';
import { sourceCatalog, entryFile } from './reference-catalog.mjs';

const catalog = await sourceCatalog();
const readable = catalog.filter(entry => !isTopicRequest(entry));
const index = JSON.parse(await fs.readFile('src/data/generated/reference-index.json', 'utf8'));
const wordmark = await fs.readFile('dist/michlchala.svg', 'utf8');
assert(wordmark.includes('id="wordmark"'), 'Missing SVG target for the wordmark');
const verifiedImages = new Set();
const imageHashes = new Map();
const textContent = markup => markup.replace(/<[^>]*>/g, '').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
for (const entry of catalog) {
  const file = entryFile(entry);
  const payload = JSON.parse(await fs.readFile(`dist/reference/${file}`, 'utf8'));
  assert.deepEqual(payload, entry, `${entry.slug}: independent payload mismatch`);
  if (isTopicRequest(entry)) continue;
  const html = await fs.readFile(`dist/entry/${entry.slug}/index.html`, 'utf8');
  const embedded = html.match(/<script type="application\/json" id="entry-data">([^]*?)<\/script>/)?.[1];
  assert(embedded, `${entry.slug}: missing direct-link content`);
  assert.deepEqual(JSON.parse(embedded), { contentFile: file, entry }, `${entry.slug}: bootstrap mismatch`);
  const reader = html.match(/<main data-static-reference class="static-reader"[^>]*>([^]*?)<\/main>/)?.[1];
  assert(reader, `${entry.slug}: static reading missing`);
  assert(reader.includes('/michlchala.svg" alt="מיכלכלה"'), entry.slug + ': missing reader wordmark');
  const { label, rank } = readingLevel(entry);
  const badge = reader.match(/<b class="reading-level"[^>]*>(.*?)<\/b>/)?.[1] ?? '';
  assert.equal(textContent(badge), label, `${entry.slug}: incorrect reading level`);
  assert.equal((badge.match(/<i>/g) ?? []).length, rank, `${entry.slug}: incorrect filled bars`);
  assert.equal((badge.match(/<i[ >]/g) ?? []).length, 4, `${entry.slug}: missing level bars`);
  assert.equal(textContent(reader.match(/<h1[^>]*>(.*?)<\/h1>/)?.[1] ?? ''), entry.title, `${entry.slug}: static title missing`);
  const summary = reader.match(/<div id="summary">[^]*?<p>([^]*?)<\/p>/)?.[1] ?? '';
  assert.equal(textContent(summary), entry.shortDescription, `${entry.slug}: static summary mismatch`);
  if (entry.englishTitle) {
    const caption = reader.match(/<bdi class="reader-english" lang="en" dir="ltr">(.*?)<\/bdi>/)?.[1] ?? '';
    assert.equal(textContent(caption), entry.englishTitle, `${entry.slug}: missing English title`);
  }
  const references = entry.sources ?? [];
  assert(references.length > 0, entry.slug + ': missing sources');
  assert.equal(new Set(references.map(s => s.url)).size, references.length, entry.slug + ': duplicate sources');
  const marked = reader.match(/<div class="reader-refs">([^]*?)<\/div>/)?.[1] ?? '';
  assert.equal((marked.match(/class="reader-cite"/g) ?? []).length, references.length, entry.slug + ': missing source links');
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([^]*?)<\/script>/)[1]);
  assert.deepEqual(ld.citation, references.map(s => s.url), entry.slug + ': structured references');
  const full = reader.split('id="full"')[1].split('</section>')[0];
  for (const [phrase, label] of passages.get(entry.slug) ?? []) {
    const source = references.filter(s => s.title.includes(label));
    assert.equal(source.length, 1, entry.slug + ': ambiguous or missing link for ' + label);
    const paragraphs = [...full.matchAll(/<p>([^]*?)<\/p>/g)].filter(m => textContent(m[1]).includes(phrase));
    assert.equal(paragraphs.length, 1, entry.slug + ': citation anchor ' + phrase);
    const urls = [...paragraphs[0][1].matchAll(/<sup><a class="reader-cite" href="([^"]+)"/g)].map(m => textContent(m[1]));
    assert(urls.includes(source[0].url), entry.slug + ': citation for ' + phrase);
  }
  const example = reader.match(/<section id="example"><h2>([^]*?)<\/h2><p>([^]*?)<\/p>/);
  assert(example, `${entry.slug}: static example missing`);
  const question = entry.slug === 'ribit-deribit' ? 'כמה כסף יצטבר?' : illustrations[entry.slug]?.[0];
  assert.equal(textContent(example[1]), question, `${entry.slug}: example question mismatch`);
  assert.equal(textContent(example[2]), entry.example, `${entry.slug}: static example mismatch`);
  const explanation = full;
  assert.match(explanation, /<p>[^]+?<\/p>/, `${entry.slug}: static explanation missing`);
  assert.match(reader, /<section id="related"><h2>[^<]+<\/h2><ul><li><a href="[^"]+\/entry\/[^"]+\/\?view=static"/, `${entry.slug}: related link missing`);
  assert(!/\[\[|## |נושאים להרחבת הערך|שאלות להרחבה/.test(reader), `${entry.slug}: editorial material in reading view`);
  assert.equal((reader.match(/<details><summary>/g) ?? []).length, readerFaq(entry).length, entry.slug + ': FAQ mismatch');
  assert.equal((html.match(/property="og:image"/g) ?? []).length, 1, entry.slug + ': sharing image');
  const art = `${subjectArt(entry)}.webp`;
  assert(reader.includes(`/subjects/${art}"`), `${entry.slug}: static image missing`);
  assert(!verifiedImages.has(art), `${entry.slug}: reused illustration ${art}`);
  const fileData = await fs.readFile(`dist/subjects/${art}`);
  assert.equal(fileData.toString('ascii', 8, 12), 'WEBP', `${art}: invalid subject illustration`);
  const hash = createHash('sha256').update(fileData).digest('hex');
  assert(!imageHashes.has(hash), `${art} duplicates ${imageHashes.get(hash)}`);
  imageHashes.set(hash, art);
  verifiedImages.add(art);
  assert(!entry.shortDescription.includes('קצרמר'), `${entry.slug}: legacy label in summary`);
  if (isStubEntry(entry)) assert(reader.includes('<h2>הערך בקצרה</h2>'));
  const metadata = index.find(item => item.slug === entry.slug);
  if (metadata) assert.equal(metadata.contentFile, file);
}
const dictionary = await fs.readFile('dist/dictionary/index.html', 'utf8');
assert.equal((dictionary.match(/\/entry\/[^"\s]+\/\?view=static/g) ?? []).length, readable.length);
assert.equal((dictionary.match(/ — בקצרה</g) ?? []).length, readable.filter(isStubEntry).length);
assert(!dictionary.includes('קצרמר'));
const home = await fs.readFile('dist/index.html', 'utf8');
const sitemap = await fs.readFile('dist/sitemap.xml', 'utf8');
for (const page of infoPages) {
  const info = await fs.readFile(`dist${page.path}/index.html`, 'utf8');
  assert(info.includes(`<h1>${page.title}</h1>`), page.path);
  assert(sitemap.includes(page.path + '/</loc>'), page.path);
}
assert.equal((home.match(/property="og:image"/g) ?? []).length, 1);
assert(home.includes('/share.jpg'));
assert(home.includes('/michlchala.svg" alt="מיכלכלה"'), 'Missing home wordmark');
await fs.access('dist/share.jpg');
for (const page of ['auth', 'profile', 'edit', 'edit/ribit-deribit', 'admin/users', 'admin/revisions']) {
  assert((await fs.readFile(`dist/${page}/index.html`, 'utf8')).includes('content="noindex,nofollow"'), page);
  assert(!sitemap.includes('/' + page + '/</loc>'), page);
}
const guide = await fs.readFile('dist/writing-guide/index.html', 'utf8');
const legacy = await fs.readFile('dist/help/wiki-syntax/index.html', 'utf8');
assert(home.includes(`<title>${tagline} — מיכלכלה</title>`));
assert(guide.includes(`<meta property="og:title" content="${guideTitle} — מיכלכלה"`));
assert(legacy.includes('writing-guide/'));
const search = await fs.readFile('dist/search/index.html', 'utf8');
assert(search.includes('noindex,follow'));
assert(home.includes('rel="preload" as="image"'));
for (const path of learningPaths) {
  assert(textContent(home).includes(path.question));
  assert(verifiedImages.has(path.art + '.webp'), path.id + ': broken path illustration');
  for (const slug of path.steps) assert(home.includes('/entry/' + slug + '/?view=static'), path.id + ': broken step');
}
const assets = await fs.readdir('dist/assets');
const indexFile = assets.find(name => /^reference-search-.*\.json$/.test(name));
assert(indexFile, 'The full-text index must load separately');
const words = JSON.parse(await fs.readFile('dist/assets/' + indexFile, 'utf8'));
for (const item of index) {
  assert(!item.searchText && words[item.contentFile]?.trim(), item.slug + ': missing searchable content');
}
assert.equal(verifiedImages.size, readable.length, 'Every reader must have its own illustration');
const illustrationsOnDisk = (await fs.readdir('dist/subjects')).filter(name => name.endsWith('.webp'));
assert.deepEqual(new Set(illustrationsOnDisk), verifiedImages, 'Every article illustration must have a use');

assert(!assets.some(name => /^(micro|macro|finance|household|methods)-.*\.js$/.test(name)), 'Obsolete topic chunks must not be shipped');
console.log(`Verified ${readable.length} static readers with ${verifiedImages.size} illustrations, worked examples, complete payloads and static dictionary links.`);
