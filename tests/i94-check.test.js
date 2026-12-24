const assert = require('node:assert/strict');
const {inspect, text} = require('../assets/i94-check.js');
const example = `1    2024-12-11    Arrival    BLA
2    2024-12-10    Departure    840
3    2024-12-02    Arrival    MSE
4    2024-11-28    Departure    Unavailable
5    2024-11-09    Arrival    BLA`;
assert.deepEqual(inspect(example), {rows: 5, notes: []}, 'the example on the page is clean');
assert.deepEqual(inspect('Date Type Location\n' + example.replace(/ {4}/g, '\t')), {rows: 5, notes: []}, 'tabs and a heading row');
assert.deepEqual(inspect(example.split('\n').filter((_, i) => i !== 1).join('\n')).notes, [['arrivals', '2024-12-02', '2024-12-11']], 'a missing departure');
assert.deepEqual(inspect(example.split('\n').filter((_, i) => i !== 2).join('\n')).notes, [['departures', '2024-11-28', '2024-12-10']], 'a missing arrival');
assert.deepEqual(inspect(example.split('\n').slice(0, 4).join('\n')).notes, [['starts', '2024-11-28']]);
assert.deepEqual(inspect(example.split('\n').slice(0, 4).join('\n'), {canada: true}).notes, [], 'a U.S. departure is a normal start when counting Canada');
assert.deepEqual(inspect('1 2024-05-02 Departure 840\n2 2024-05-02 Departure BLA\n3 2024-05-01 Arrival BLA').notes, [], 'the same departure listed twice');
assert.deepEqual(inspect('1 2024-05-02 Arrival BLA\n2 2024-05-02 Departure BLA\n3 2024-05-01 Arrival BLA').notes, [], 'out and back on one day');
assert.deepEqual(inspect('1 2034-05-02 Arrival BLA', {today: '2026-12-24'}).notes, [['future', '2034-05-02']]);
assert.deepEqual(inspect('1 2024-05-99 Arrival BLA\n1 2024-05-01 Arrival BLA').notes, [['unread', 1]]);
assert.deepEqual(inspect('1 05/02/2024 Departure BLA\n2 05/01/2024 Arrival BLA'), {rows: 2, notes: []}, 'U.S. date order, as the calculators read it');
assert.deepEqual(inspect('hello'), {rows: 0, notes: []});
for (const lang of ['en', 'es']) for (const kind of ['arrivals', 'departures']) assert.match(text[lang][kind]('2024-01-01', '2024-02-01'), /2024-01-01.*2024-02-01/s);
console.log('I-94 row check: clean, missing, duplicate, same-day, future and unreadable rows passed.');
