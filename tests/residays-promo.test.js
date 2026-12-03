const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
function htmlFiles(directory) {
    return fs.readdirSync(directory, {withFileTypes: true}).flatMap(entry => {
        if (entry.name === '.git') return [];
        const file = path.join(directory, entry.name);
        return entry.isDirectory() ? htmlFiles(file) : entry.name.endsWith('.html') ? [file] : [];
    });
}
let pages = 0;
for (const file of htmlFiles(root)) {
    const html = fs.readFileSync(file, 'utf8');
    // Other apps' standalone legal pages have their own chrome.
    if (!html.includes('/assets/residays-promo.')) continue;
    assert.match(html, /href="\/assets\/residays-promo\.css\?v=20261202-1"/, file);
    assert.match(html, /src="\/assets\/residays-promo\.js\?v=20261202-1" defer/, file);
    pages++;
}
assert.ok(pages >= 18, 'Keep the banner on all existing CountToday calculators, articles and ResiDays legal pages');
const script = fs.readFileSync(path.join(root, 'assets/residays-promo.js'), 'utf8');
assert.match(script, /apps\.apple\.com\/us\/app\/residays-canada-us-days\/id6822970319/);
assert.match(script, /href="\/residays\/"/);
assert.match(script, /residays-collapse-logo\.png/);
assert.match(script, /aria-expanded/);
assert.match(script, /aria-controls/);
assert.doesNotMatch(script, /localStorage|sessionStorage/, 'The promotion must reopen on each visit');
const page = fs.readFileSync(path.join(root, 'residays/index.html'), 'utf8');
assert.match(page, /data-residays-marketing/);
assert.doesNotMatch(page, /residays-promo\.js/, 'The product page must not advertise itself with another banner');
assert.match(page, /app-id=6822970319/);
assert.match(page, /rel="canonical" href="https:\/\/www.counttoday.com\/residays\/"/);
assert.match(page, /data-download-dock/);
assert.match(page, /<source[^>]+image\/avif/);
assert.match(fs.readFileSync(path.join(root, 'assets/residays/marketing.js'), 'utf8'), /prefers-reduced-motion/);
console.log(`Verified the banner on ${pages} existing CountToday pages and the marketing-page download contract.`);
