const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '..', 'assets/residays-result.js'), 'utf8');

function render(lines, {now = '2026-12-23T18:00:00.000', country = 'us', lang = 'en'} = {}) {
    let update; const events = [];
    class FixedDate extends Date { constructor(...a) { super(...(a.length ? a : [now])); } }
    const panel = {hidden: true, innerHTML: '', setAttribute() {}};
    const result = {querySelectorAll: () => lines.map(textContent => ({textContent})), insertAdjacentElement() {}};
    const window = {gtag: (...a) => events.push(a)};
    vm.runInNewContext(source, {window, Date: FixedDate, Intl, Set, MutationObserver: class { constructor(f) { update = f; } observe() {} },
        document: {currentScript: {dataset: {country}}, documentElement: {lang}, getElementById: () => result, createElement: () => panel, addEventListener() {}}});
    update(); update();
    const [last12, year] = [...panel.innerHTML.matchAll(/<strong>(\d+)<\/strong>/g)].map(m => +m[1]);
    return {panel, last12, year, events};
}
let n = 0; const check = (got, want, label) => { assert.deepEqual([got.last12, got.year], want, label); n++; };

const trips = ['1. From 2026-12-11 to 2026-12-23: 13 days', '2. From 2026-10-02 to 2026-11-28: 58 days', '3. From 2026-08-09 to 2026-08-19: 11 days',
    '4. From 2026-02-14 to 2026-05-30: 106 days', '5. From 2025-12-20 to 2026-01-06: 18 days'];
check(render(trips), [202, 194], 'window starts the day after the same date last year');
check(render(['1. From 2020-01-01 to 2026-12-23: 2549 days']), [365, 357], 'full year');
check(render(['1. From 2020-01-01 to 2028-12-31: 1 days'], {now: '2028-03-01T09:00:00.000'}), [366, 61], 'leap day is inside the window, future days are not counted');
check(render(['1. From 2026-03-07 to 2026-03-09: 3 days', '2. From 2026-10-31 to 2026-11-02: 3 days']), [6, 6], 'daylight saving changes');
check(render(['1. From 2026-05-01 to 2026-05-03: 3 days', '2. From 2026-05-03 to 2026-05-04: 2 days']), [4, 4], 'a shared day counts once');
check(render(['1. From 2019-01-01 to 2019-01-05: 5 days']), [0, 0], 'older trips still show the calendar');
assert.equal(render([]).panel.hidden, true, 'no trips, no promotion');
assert.equal(render(['1. From 0026-01-01 to 2026-01-01: 1 days']).panel.hidden, true, 'a mistyped century is ignored');
const es = render(['1. Desde 2026-05-01 hasta 2026-05-03: 3 días'], {lang: 'es'});
assert.match(es.panel.innerHTML, /empieces de cero/); assert.match(es.panel.innerHTML, /app-store-es\.svg/);
assert.match(render(trips, {country: 'ca'}).panel.innerHTML, /In Canada/);
const {events} = render(trips);
assert.deepEqual(JSON.parse(JSON.stringify(events)), [['event', 'residays_result_panel', {placement: 'result'}]], 'one event, with no dates or totals');
for (const [file, c] of [['index.html', 'us'], ['mx.html', 'us'], ['CanadaDays.html', 'ca'], ['CanadaDaysByI94.html', 'ca']])
    assert.ok(fs.readFileSync(path.join(__dirname, '..', file), 'utf8').includes(`residays-result.js?v=20261223-1" data-country="${c}" defer`), file);
console.log(`ResiDays result panel: ${n} day-count windows, empty, Spanish and privacy checks passed.`);
