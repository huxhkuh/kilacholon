import { citedIn } from '../src/lib/article-citations.ts';
import fs from 'node:fs/promises';
import path from 'node:path';
import { brandDescription, guideDescription, guideTitle, tagline } from '../src/lib/brand.ts';
import { infoPages, serviceReferences, contactEmail, contactLink } from '../src/lib/site-info.ts';
import { explanationParts, readerFaq, isStubEntry, isTopicRequest, readingTimeLabel } from '../src/lib/entry-search.ts';
import { readingLevel } from '../src/lib/reading-level.ts';
import { subjectArt } from '../src/lib/subject-art.ts';
import { illustrations } from '../src/data/illustrations/index.ts';
import { learningPaths } from '../src/data/paths.ts';
import { categories } from '../src/data/content.ts';
import { sourceCatalog, entryFile } from './reference-catalog.mjs';

const catalog = (await sourceCatalog()).filter(entry => !isTopicRequest(entry));
const base = new URL(process.env.VITE_SITE_URL || 'https://huxhkuh.github.io/kilacholon/');
if (!base.pathname.endsWith('/')) base.pathname += '/';
const hero = (await fs.readdir("dist/assets")).find(name => /^hero-[\w-]+\.webp$/.test(name));
const shell = await fs.readFile('dist/index.html', 'utf8');
const escape = text => String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const homeLink = `<a class="reader-brand" href="${escape(base.href)}"><img src="${escape(new URL('michlchala.svg', base).pathname)}" alt="מיכלכלה" width="109" height="25" style="display:inline-block;vertical-align:middle"></a>`;
const bySlug = new Map(catalog.map(entry => [entry.slug, entry]));
const readingLink = (entry, label = entry.title) => `<a href="${escape(new URL(`entry/${entry.slug}/?view=static`, base).href)}">${escape(label)}</a>`;

// Resolve known references only. Copy never supplies HTML or a link target.
function inline(text) {
  let output = '', cursor = 0;
  for (const match of text.matchAll(/\[\[([^\]|]+)(?:\|([^\]]*))?\]\]/g)) {
    const [, slug, label] = match;
    const target = bySlug.get(slug);
    output += escape(text.slice(cursor, match.index));
    output += target ? readingLink(target, label || target.title) : escape(label || slug);
    cursor = match.index + match[0].length;
  }
  return output + escape(text.slice(cursor));
}

function sourceNumber(source, number) {
  const label = escape(source.title);
  return `<a class="reader-cite" href="${escape(source.url)}" title="${label}" aria-label="מקור ${number} · ${label} (נפתח בלשונית חדשה)" target="_blank" rel="noopener noreferrer"><bdi dir="ltr">[${number}]</bdi></a>`;
}

function readingBlocks(text, entry) {
  // Many reference articles separate headings with just one newline.
  const blocks = [];
  let list = false;
  for (const line of text.trim().split(/\r?\n/).map(value => value.trim())) {
    if (/^(?:\*|-)\s+/.test(line)) {
      if (!list) blocks.push('<ul>');
      blocks.push(`<li>${inline(line.slice(1).trim())}</li>`);
      list = true;
      continue;
    }
    if (list) blocks.push('</ul>');
    list = false;
    if (!line) continue;
    const heading = line.match(/^#{2,6}\s+(.+)$/)?.[1] ?? line.match(/^={2,6}\s*(.+?)\s*={2,6}$/)?.[1];
    blocks.push(heading
      ? `<h2 id="${escape(heading.trim().replace(/\s+/g, '_'))}">${inline(heading)}</h2>`
      : `<p>${inline(line)}${citedIn(entry.slug, line, entry.sources ?? []).map(({source, number}) => `<sup>${sourceNumber(source, number)}</sup>`).join('')}</p>`);
  }
  if (list) blocks.push('</ul>');
  return blocks.join('');
}

// Kept inside article HTML so a failed JS or CSS request cannot hide the reading view.
const levelStyle = await fs.readFile('src/reading-level.css', 'utf8');
function levelBadge(entry) {
  const { label, rank } = readingLevel(entry);
  const bars = [1, 2, 3, 4].map(n => n > rank ? '<i class="dim"></i>' : '<i></i>').join('');
  return `<b class="reading-level" role="img" aria-label="רמת קריאה ${escape(label)}, ${rank} מתוך 4"><span aria-hidden="true">${bars}</span>${escape(label)}</b>`;
}

const readerStyle = `<style>
${levelStyle}
.static-reader { width:min(1010px,90%);margin:auto;padding:24px 0 70px;color:#09234b;font:19px/1.76 Assistant,Arial,sans-serif;overflow-wrap:anywhere }
.static-reader a { color:#154777;text-decoration:underline;text-decoration-color:#b96334;text-underline-offset:4px }
.static-reader a:hover { color:#a44e20 }
.static-reader nav { display:flex;align-items:center;gap:8px 16px;flex-wrap:wrap;font-size:16px;color:#4d5e77 }
.static-reader nav a { font-weight:600;color:#a44e20;text-decoration:none }
.static-reader nav .reader-brand { margin-inline-end:auto }
.static-reader h1.dot::after { content:'.';color:#b25a2b }
.static-reader header { display:grid;grid-template-columns:minmax(0,1fr) 34%;column-gap:5%;align-items:center;margin:24px 0 32px }
.static-reader h1,.static-reader h2 { font:650 1.5em/1.2 Rubik,Arial,sans-serif;letter-spacing:-.03em;text-wrap:balance;margin:1.5em 0 .55em }
.static-reader h1 { align-self:end;font-size:clamp(42px,5.3vw,70px);font-weight:700;margin:0 }
.static-reader header img { grid-column:2;grid-row:1/3;width:100%;height:auto }
.static-reader #summary { align-self:start;font-size:1.2em;line-height:1.48;margin-top:12px }
.static-reader .reader-english { display:block;text-align:right;color:#a44e20;margin-bottom:.35em;font:600 clamp(1.6rem,3.1vw,2.5rem)/1.2 Rubik,Arial,sans-serif;letter-spacing:-.025em }
.static-reader #summary h2 { font-size:.8em;color:#a44e20;margin:0 0 .35em }
.static-reader p { margin:0 }
.static-reader p+p { margin-top:1em }
.static-reader #example { background:#f5f8fc;border-radius:20px;border:1px solid #dce2ea;padding:1.65em 5% }
.static-reader #example h2,.static-reader #example p { max-width:700px;margin-inline:auto }
.static-reader #example h2 { margin-top:0;color:#9b481b }
.static-reader .reading { width:min(100%,700px);margin:2em auto }
.static-reader ul { list-style:disc;padding-inline-start:1.25em }
.static-reader li { margin-block:.3em }
.static-reader li::marker { color:#a44e20 }
.static-reader summary { cursor:pointer;font-weight:700;padding:.7em 0 }
.static-reader details { border-bottom:1px solid #dce2ea }
.static-reader details p { padding-bottom:1em }
.static-reader .reader-refs { display:flex; align-items:center; gap:6px; flex-wrap:wrap; font-size:16px }
.static-reader .reader-cite { display:inline-block; color:#91431a; min-width:26px; text-align:center; direction:ltr }
.static-reader #sources { font-size:.9em;color:#4d5e77 }
.static-reader time { display:inline-block;margin-top:1em }
@media (max-width:650px) {
  .static-reader { font-size:18px;padding-top:14px }
  .static-reader nav { gap:6px 12px;font-size:14px }
  .static-reader nav .reader-brand { flex-basis:100% }
  .static-reader header { grid-template-columns:minmax(0,1fr) 29%;column-gap:2%;margin:14px 0 20px }
  .static-reader header img { grid-row:1 }
  .static-reader h1 { font-size:clamp(29px,8.6vw,46px);align-self:center }
  .static-reader h2 { font-size:1.28em }
  .static-reader #summary { grid-column:1/-1;font-size:1.05em }
  .static-reader #example { padding:1em 5% }
}
@media print {
  .static-reader { width:100%;font-size:12pt;padding:0 }
  .static-reader h1 { font-size:28pt }
  .static-reader details::details-content { content-visibility:visible }
  .static-reader h2 { break-after:avoid }
  .static-reader #example { break-inside:avoid }
}
</style>`;

function staticReader(entry, body, image) {
  const category = categories.find(item => item.slug === entry.category);
  return `<main data-static-reference class="static-reader" dir="rtl" lang="he">
    <nav aria-label="מיקום באתר">
      ${homeLink}
      <a href="${escape(new URL('dictionary/?view=static', base).href)}">לכל ${catalog.length} הערכים</a>
      <a href="${escape(new URL(`category/${category.slug}/?view=static`, base).href)}">${escape(category.name)}</a>
      ${levelBadge(entry)}
      <span>${escape(readingTimeLabel(entry))}</span>
    </nav>
    <article>
      <header>
        <h1${/[?!.]$/.test(entry.title) ? '' : ' class="dot"'}>${escape(entry.title)}</h1>
        <div id="summary">${entry.englishTitle ? `<bdi class="reader-english" lang="en" dir="ltr">${escape(entry.englishTitle)}</bdi>` : ''}${isStubEntry(entry) ? '<h2>הערך בקצרה</h2>' : ''}<p>${inline(entry.shortDescription)}</p>
          <div class="reader-refs"><a href="#sources">מקורות לערך</a> ${(entry.sources ?? []).map((source, i) => sourceNumber(source, i+1)).join(' ')}</div></div>
        <img src="${escape(image.pathname)}" width="${entry.slug === "ribit-deribit" ? 720 : 512}" height="${entry.slug === "ribit-deribit" ? 369 : 341}" alt="">
      </header>
      ${body}
    </article>
    ${infoNav}
  </main>`;
}

const urls = [];
const infoNav = `<nav aria-label="מידע ושירות" style="margin-top:2rem;display:flex;gap:1rem;flex-wrap:wrap">${infoPages.map(item => `<a href="${escape(new URL(item.path.slice(1) + '/?view=static', base).href)}">${escape(item.label)}</a>`).join('')}</nav>`;
async function page(route, title, description, body, entry) {
  const url = new URL(route, base).href;
  const image = new URL(entry ? `subjects/${subjectArt(entry)}.webp` : 'share.jpg', base);
  const structured = entry ? { '@context': 'https://schema.org', '@type': 'Article', headline: entry.title, description, inLanguage: 'he', dateModified: entry.updatedAt, citation: (entry.sources ?? []).map(s => s.url), image: image.href, mainEntityOfPage: url } : null;
  const content = entry ? staticReader(entry, body, image) : `<main data-static-reference dir="rtl" lang="he" style="max-width:740px;margin:2rem auto;padding:1.25rem;line-height:1.8"><nav>${homeLink} · <a href="${escape(new URL('dictionary/?view=static', base).href)}">לכל ${catalog.length} הערכים</a></nav><h1>${escape(title)}</h1><p>${escape(description)}</p>${body}${infoNav}</main>`;
  let html = shell.replace(/<title>.*?<\/title>/, () => `<title>${escape(title)} — מיכלכלה</title>`)
    .replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${escape(description)}" />`)
    .replace(/<link rel="canonical"[^>]*>/, () => `<link rel="canonical" href="${escape(url)}" />`)
    .replace(/<meta property="og:title"[^>]*>/, () => `<meta property="og:title" content="${escape(title)} — מיכלכלה" />`)
    .replace(/<meta property="og:description"[^>]*>/, () => `<meta property="og:description" content="${escape(description)}" />`)
    .replace(/<meta property="og:url"[^>]*>/, () => `<meta property="og:url" content="${escape(url)}" />`)
    .replace('<div id="root"></div>', () => `<div id="root">${content}</div>`);
  html = html.replace('</head>', () => `<meta property="og:image" content="${escape(image.href)}" /><meta property="og:locale" content="he_IL" /><meta property="og:site_name" content="מיכלכלה" /><meta name="twitter:card" content="summary_large_image" /></head>`);
  if (!route && hero) {
    html = html.replace('</head>', `<link rel="preload" as="image" fetchpriority="high" href="${escape(new URL('assets/' + hero, base).pathname)}" /></head>`);
  }
  if (structured) {
    html = html.replace('<meta property="og:type" content="website" />', '<meta property="og:type" content="article" />')
      .replace('</head>', () => `${readerStyle}<script type="application/ld+json">${JSON.stringify(structured).replace(/</g, '\\u003c')}</script></head>`);
    const payload = JSON.stringify({ contentFile: entryFile(entry), entry }).replace(/</g, '\\u003c');
    html = html.replace('</body>', () => `<script type="application/json" id="entry-data">${payload}</script></body>`);
  }
  const dir = path.join('dist', route);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, 'index.html'), html);
  urls.push({ url, updated: entry?.updatedAt });
}
for (const entry of catalog) {
  if (!/^[a-z0-9\u0590-\u05ff-]+$/.test(entry.slug)) throw new Error('Unsafe entry route');
  const { explanation } = explanationParts(entry);
  const faq = readerFaq(entry);
  const report = contactLink("תיקון בערך " + entry.title, new URL(`entry/${entry.slug}/`, base).href);
  const question = entry.slug === 'ribit-deribit' ? 'כמה כסף יצטבר?' : illustrations[entry.slug]?.[0];
  if (!question || !entry.example) throw new Error(`${entry.slug}: missing worked example`);
  const sources = (entry.sources ?? []).filter(source => /^https?:\/\//.test(source.url)).map(source => `<li><a href="${escape(source.url)}" rel="noopener noreferrer"><bdi>${escape(source.title)}</bdi></a></li>`).join('');
  const related = entry.related.map(slug => bySlug.get(slug)).filter(Boolean).map(target => `<li>${readingLink(target)}</li>`).join('');
  const points = (title, items) => items.length ? `<h2>${title}</h2><ul>${items.map(item => `<li>${inline(item)}</li>`).join('')}</ul>` : '';
  const body = [
    `<section id="example"><h2>${escape(question)}</h2><p>${inline(entry.example)}</p></section>`,
    '<div class="reading">',
    entry.whyImportant && `<section id="why"><h2>למה זה חשוב?</h2><p>${inline(entry.whyImportant)}</p></section>`,
    `<section id="full" aria-label="הסבר">${readingBlocks(explanation, entry)}</section>`,
    '<div id="pros-cons">',
    points('מה אפשר ללמוד', entry.pros),
    points('מגבלות וטעויות נפוצות', entry.cons),
    '</div>',
    faq.length && `<section id="faq"><h2>שאלות שעולות בדרך</h2>${faq.map(item => `<details><summary>${escape(item.q)}</summary><p>${inline(item.a)}</p></details>`).join('')}</section>`,
    related && `<section id="related"><h2>מה עוד תרצו להבין?</h2><ul>${related}</ul></section>`,
    `<section id="sources"><h2>מקורות ועדכונים</h2>${sources ? `<ol>${sources}</ol>` : ''}<time datetime="${escape(entry.updatedAt)}">עודכן ב־${new Date(entry.updatedAt).toLocaleDateString('he-IL', { timeZone: 'UTC' })}</time>${report ? `<p><a href="${escape(report)}">דיווח על טעות במייל</a></p>` : ''}</section>`,
    '</div>',
  ].filter(Boolean).join('');
  await page(`entry/${entry.slug}/`, entry.title, entry.shortDescription, body, entry);
}
for (const category of categories) {
  const items = catalog.filter(entry => entry.category === category.slug).map(entry => `<li><a href="${escape(new URL(`entry/${entry.slug}/`, base).href)}">${escape(entry.title)}</a> ${levelBadge(entry)}</li>`).join('');
  await page(`category/${category.slug}/`, category.name, category.description, `<ul>${items}</ul>`);
}
const dictionary = [...catalog].sort((a, b) => a.title.localeCompare(b.title, 'he'))
  .map(entry => `<li><a href="${escape(new URL(`entry/${entry.slug}/?view=static`, base).href)}">${escape(entry.title)}</a> ${levelBadge(entry)}${isStubEntry(entry) ? ' — בקצרה' : ''}<p>${escape(entry.shortDescription)}</p></li>`).join('');
await page('dictionary/', 'מילון מושגים', `כל ${catalog.length} הערכים במיכלכלה, בקצרה ובהרחבה.`, `<ul>${dictionary}</ul>`);
const topics = `<ul>${categories.filter(category => catalog.some(e => e.category === category.slug)).map(category => `<li><a href="${escape(new URL(`category/${category.slug}/`, base).href)}">${escape(category.name)}</a></li>`).join('')}</ul>`;
await page('community/', 'קהילת הכותבים', 'מי כותב במיכלכלה ואיך אפשר לעזור?', `<p>אפשר להציע דוגמה, לצרף מקור או לשפר ניסוח בערך קיים. הצעות נבדקות לפני הפרסום.</p><a href="${escape(new URL('writing-guide/', base).href)}">מדריך לכותבים</a>`);
await page('categories/',  'תחומי ידע', brandDescription, topics);
await page('writing-guide/', guideTitle, guideDescription, `<p>כתבו הגדרה קצרה, הוסיפו דוגמה והפנו למקור. אפשר להתחיל מטיוטה ולהגיש אותה לבדיקה לאחר הכניסה לחשבון.</p><a href="${escape(new URL('edit?draft=1', base).href)}">כתיבת ערך חדש</a>`);
const paths = learningPaths.map(path =>
  `<section><h3>${escape(path.question)}</h3><ol>${path.steps.map(slug => `<li>${readingLink(bySlug.get(slug))}</li>`).join('')}</ol></section>`
).join('');
await page('', tagline, brandDescription, `<h2 id="paths">מסלולי קריאה</h2>${paths}<h2>תחומי ידע</h2>${topics}`);
for (const info of infoPages) {
  const mail = contactLink(info.path === '/contact' ? 'פנייה למערכת' : info.label);
  const address = mail && ['/contact', '/privacy', '/accessibility'].includes(info.path)
    ? `<p><a href="${escape(mail)}"><bdi>${escape(contactEmail)}</bdi></a></p>` : '';
  const sections = info.sections.map(([title, text]) => {
    const refs = (serviceReferences[title] ?? []).map(([label, url]) => `<p><a href="${escape(url)}" rel="noopener noreferrer">${escape(label)} ↗</a></p>`).join('');
    return `<h2>${escape(title)}</h2><p>${escape(text)}</p>${refs}`;
  }).join('');
  const links = info.links.map(([link, label]) => `<p><a href="${escape(new URL(link.slice(1), base).href)}">${escape(label)}</a></p>`).join('');
  await page(info.path.slice(1) + '/', info.title, info.description, address + sections + links);
}

// Serve direct auth callbacks (including their fragments) and editor links
// without an intermediary 404 page. Keep account pages out of the sitemap.
for (const [route, title] of [
  ['auth', 'כניסה והרשמה'], ['avatar', 'האווטאר שלי'], ['profile', 'הפרופיל שלי'], ['edit', 'כתיבת ערך'],
  ['admin/revisions', 'בדיקת הצעות'], ['admin/users', 'ניהול משתמשים'],
  ...catalog.map(entry => [`edit/${entry.slug}`, `הצעת שיפור — ${entry.title}`]),
]) {
  const dir = path.join('dist', route);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, 'index.html'), shell
    .replace(/<title>.*?<\/title>/, () => `<title>${escape(title)} — מיכלכלה</title><meta name="robots" content="noindex,nofollow" />`)
    .replace(/<link rel="canonical"[^>]*>/, '')
    .replace('<div id="root"></div>', `<div id="root"><noscript>לכניסה ולכתיבה יש להפעיל JavaScript. <a href="${escape(new URL('dictionary/?view=static', base).href)}">לקריאה במילון</a></noscript></div>`));
}

// Open search links directly on GitHub Pages, including filters and saved lists.
await fs.mkdir('dist/search', { recursive: true });
await fs.writeFile('dist/search/index.html', shell
  .replace(/<title>.*?<\/title>/, '<title>חיפוש — מיכלכלה</title><meta name="robots" content="noindex,follow" />')
  .replace('<div id="root"></div>', `<div id="root"><noscript><a href="${escape(new URL('dictionary/?view=static', base).href)}">חיפוש במילון המושגים</a></noscript></div>`));

// GitHub Pages must serve the SPA even at previously shared guide URLs.
await fs.mkdir('dist/help/wiki-syntax', { recursive: true });
await fs.writeFile('dist/help/wiki-syntax/index.html', shell.replace('<head>', `<head><noscript><meta http-equiv="refresh" content="0;url=${escape(new URL('writing-guide/', base).href)}"></noscript>`));
await fs.writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(item => `<url><loc>${escape(item.url)}</loc>${item.updated ? `<lastmod>${escape(item.updated.slice(0, 10))}</lastmod>` : ''}</url>`).join('')}</urlset>`);
await fs.writeFile('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${new URL('sitemap.xml', base).href}\n`);
console.log(`Built ${catalog.length} readable entry pages, ${categories.length} categories and sitemap.`);
