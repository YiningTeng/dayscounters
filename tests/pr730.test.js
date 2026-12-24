const assert = require('node:assert/strict');
const {toDay, toISO, addYears, calculate} = require('../assets/pr730.js');
const run = (pr, check, trips = []) => calculate({pr: toDay(pr), check: toDay(check), trips: trips.map(([a, b]) => ({out: toDay(a), back: b ? toDay(b) : null}))});

// IRCC's own worked examples (Permanent resident status determination).
assert.equal(run('2020-03-14', '2023-07-13', [['2020-09-30', '2022-01-02']]).absent, 458, 'IRCC example 1');
const second = run('2018-06-02', '2023-07-13', [['2021-06-05', '2021-06-28'], ['2020-02-02', '2020-02-14']]);
assert.equal(second.absent, 22 + 11, 'IRCC example 2');
assert.equal(toISO(second.from), '2018-07-13', 'IRCC example 2 looks back five calendar years');

// The site's own article: 730 days lived in Canada, then away for good.
const lived = [['2022-05-31', null]];
assert.equal(run('2020-06-01', '2025-06-01', lived).count, 730);
assert.equal(run('2020-06-01', '2025-06-02', lived).count, 729);
assert.equal(run('2020-06-01', '2025-07-01', lived).count, 700);
assert.equal(run('2020-06-01', '2025-06-01', lived).ok, true);
// Back home, each new day only replaces an old one until the two years lived in 2020-22 have all dropped off.
assert.equal(toISO(run('2020-06-01', '2025-06-02', lived).backOn), '2027-06-02');
assert.equal(run('2020-06-01', '2027-06-01', [['2022-05-31', '2025-06-02']]).count, 729);
assert.equal(run('2020-06-01', '2027-06-02', [['2022-05-31', '2025-06-02']]).count, 730);

// Border days, day trips, overlaps.
assert.equal(run('2015-01-01', '2026-01-01', [['2025-03-01', '2025-03-01'], ['2025-04-01', '2025-04-02']]).absent, 0);
assert.equal(run('2015-01-01', '2026-01-01', [['2025-03-01', '2025-03-11'], ['2025-03-05', '2025-03-15']]).absent, 13);

// First five years: can 730 still be reached?
const early = run('2024-01-10', '2026-12-24', [['2024-02-10', '2026-12-01']]);
assert.equal(early.first, true); assert.equal(toISO(early.five), '2029-01-10');
assert.equal(early.count, 32 + 23); assert.equal(early.possible, early.count + (toDay('2029-01-10') - toDay('2026-12-24')));
assert.equal(early.ok, true); assert.equal(early.spare, early.possible - 730);
assert.equal(run('2024-01-10', '2027-12-24', [['2024-02-10', null]]).ok, false, 'still away with no return date');
assert.equal(run('2024-01-10', '2026-12-24', [['2027-01-10', '2027-02-10']]).spare, run('2024-01-10', '2026-12-24').spare - 30, 'planned trips use up spare days');

// The two five-year views meet on the fifth anniversary; leap days clamp.
assert.equal(run('2020-06-01', '2025-05-31', lived).possible, 730);
assert.equal(toISO(addYears(toDay('2024-02-29'), 5)), '2029-02-28');
assert.equal(toISO(run('2020-02-29', '2025-02-28').from), '2020-02-29');
assert.equal(toDay('2025-02-30'), null); assert.equal(toDay(''), null);

// Brute-force check of the forward-looking date.
const away = run('2015-01-01', '2026-12-24', [['2022-01-05', '2023-09-01'], ['2024-06-01', '2025-02-01']]);
const after = [['2022-01-05', '2023-09-01'], ['2024-06-01', '2025-02-01'], ['2026-12-24', null]];
assert.ok(run('2015-01-01', toISO(away.shortOn), after).count < 730);
assert.ok(run('2015-01-01', toISO(away.shortOn - 1), after).count >= 730);
console.log('Canada PR 730-day calculator: IRCC examples, border days, first five years and forward dates passed.');
