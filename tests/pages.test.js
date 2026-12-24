// Every CountToday page: one title, one h1, the shared design, and links that lead somewhere.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const files = ['index.html', 'mx.html', 'CanadaDays.html', 'CanadaDaysByI94.html', 'canada-pr-730-days.html', 'zh/canada-pr-730-days.html', 'about.html', 'contact.html',
    'privacy-policy.html', 'us-residency-101.html', 'canada-residency-101.html', ...fs.readdirSync(path.join(root, 'blog')).filter(f => f.endsWith('.html')).map(f => 'blog/' + f)];
const exists = url => [url, url + '.html', path.join(url, 'index.html')].some(f => { const p = path.join(root, f); return fs.existsSync(p) && fs.statSync(p).isFile(); });
let links = 0;
for (const file of files) {
    const html = fs.readFileSync(path.join(root, file), 'utf8');
    for (const tag of ['title', 'h1', 'main', 'footer']) if (tag !== 'main') assert.equal((html.match(new RegExp(`<${tag}[ >]`, 'g')) || []).length, 1, `${file}: one ${tag}`);
    assert.match(html, /<link rel="stylesheet" href="\/assets\/site\.css\?v=/, file);
    assert.match(html, /<header class="ct-top">/, file);
    assert.match(html, /<link rel="canonical" href="https:\/\/www\.counttoday\.com\//, file);
    for (const [, url] of html.matchAll(/(?:href|src)="(\/(?!\/)[^"#?]*)/g)) { assert.ok(exists(url), `${file}: ${url}`); links++; }
    for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(json);
}
const sitemap = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
for (const [, url] of sitemap.matchAll(/<loc>https:\/\/www\.counttoday\.com([^<]*)<\/loc>/g)) assert.ok(exists(url || '/'), `sitemap: ${url}`);
for (const page of ['canada-pr-730-days.html', 'zh/canada-pr-730-days.html']) {
    const html = fs.readFileSync(path.join(root, page), 'utf8');
    for (const [code, url] of [['en', '/canada-pr-730-days'], ['zh-Hans', '/zh/canada-pr-730-days'], ['x-default', '/canada-pr-730-days']]) assert.ok(html.includes(`hreflang="${code}" href="https://www.counttoday.com${url}"`), page);
}
console.log(`Checked ${files.length} pages and ${links} internal links.`);
