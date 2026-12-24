/* Canada PR 730-day calculator. Everything runs on this page; no date leaves the browser.
   Rules (IRCC, "Permanent resident status determination", checked 2026-12-24):
   - PR for five years or more: days in Canada in the five years immediately before the check date.
   - PR for less than five years: can 730 days still be reached by the fifth anniversary of becoming a PR?
   - The day you leave and the day you return both count as days in Canada. */
(() => {
    const DAY = 86400000, NEED = 730;
    const pad = (n, w = 2) => String(n).padStart(w, '0');
    function toDay(iso) {
        const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(iso || '').trim());
        if (!m) return null;
        const t = Date.UTC(+m[1], m[2] - 1, +m[3]), d = new Date(t);
        return +m[1] >= 1900 && d.getUTCMonth() === m[2] - 1 && d.getUTCDate() === +m[3] ? t / DAY : null;
    }
    const toISO = n => { const d = new Date(n * DAY); return `${pad(d.getUTCFullYear(), 4)}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };
    // Calendar anniversaries, never 365-day shortcuts. Feb 29 becomes Feb 28 in a common year.
    function addYears(n, years) {
        const d = new Date(n * DAY), y = d.getUTCFullYear() + years, m = d.getUTCMonth();
        return Date.UTC(y, m, Math.min(d.getUTCDate(), new Date(Date.UTC(y, m + 1, 0)).getUTCDate())) / DAY;
    }
    // Trips are {out, back}: day numbers, back === null while still away. Full days away only.
    function counter(trips, from, to) {
        const away = new Uint8Array(to - from);
        for (const trip of trips) {
            const end = trip.back === null ? to : Math.min(to, trip.back);
            for (let d = Math.max(from, trip.out + 1); d < end; d++) away[d - from] = 1;
        }
        const sum = new Int32Array(away.length + 1);
        for (let i = 0; i < away.length; i++) sum[i + 1] = sum[i] + (away[i] ? 0 : 1);
        return {away: d => away[d - from] === 1, days: (a, b) => sum[b - from] - sum[a - from]};
    }
    function calculate({pr, check, trips}) {
        const five = addYears(pr, 5), limit = addYears(check, 6);
        const windowStart = d => Math.max(pr, addYears(d, -5));
        const all = counter(trips, pr, limit);
        if (check < five) {
            const soFar = all.days(pr, check), ahead = all.days(check, five);
            return {first: true, from: pr, to: check, five, count: soFar, absent: check - pr - soFar, ahead, possible: soFar + ahead,
                spare: Math.max(0, soFar + ahead - NEED), need: Math.max(0, NEED - soFar), ok: soFar + ahead >= NEED, done: soFar >= NEED, away: all.away};
        }
        const from = windowStart(check), count = all.days(from, check);
        const out = {first: false, from, to: check, five, count, absent: check - from - count, ok: count >= NEED, done: count >= NEED,
            spare: Math.max(0, count - NEED), need: Math.max(0, NEED - count), away: all.away};
        const before = trips.filter(t => t.out < check);
        if (out.ok) {
            // Leave on the check date and stay away: that day still counts, then old days fall off.
            const gone = counter([...before.map(t => t.back === null || t.back > check ? {out: t.out, back: check} : t), {out: check, back: null}], pr, limit);
            for (let d = check + 1; d < limit; d++) if (gone.days(windowStart(d), d) < NEED) { out.shortOn = d; break; }
        } else {
            const home = counter(before.map(t => t.back === null || t.back > check ? {out: t.out, back: check} : t), pr, limit);
            for (let d = check + 1; d < limit; d++) if (home.days(windowStart(d), d) >= NEED) { out.backOn = d; break; }
        }
        return out;
    }
    if (typeof module !== 'undefined' && module.exports) { module.exports = {toDay, toISO, addYears, calculate}; return; }

    const root = document.getElementById('pr730');
    if (!root) return;
    const zh = document.documentElement.lang.startsWith('zh');
    const T = zh ? {
        out: '离开加拿大', back: '回到加拿大', remove: '删掉这一行', still: '还没回来就留空',
        prFirst: '请先填成为永久居民的日期。', prLater: '成为永久居民的日期要早于查询日期。',
        order: n => `第 ${n} 段行程：回来的日期早于离开的日期。`, noOut: n => `第 ${n} 段行程：请填离开的日期。`, badLine: n => `有 ${n} 行没看懂，已跳过。每行写两个日期，例如 2024-03-01 2024-03-20。`,
        added: n => `已添加 ${n} 段行程。`,
        window: (a, b) => `${a} 至 ${b}`, inCanada: '在加拿大', of: '／730 天',
        ok: s => s ? `够了，还多出 ${s} 天。` : '刚好 730 天，没有余量。', short: s => `还差 ${s} 天。`,
        firstOk: (s, d) => `来得及。到 ${d} 满五年之前，你最多还能在外面待 ${s} 天。`,
        firstDone: d => `已经满 730 天。五年期到 ${d}，之后每天都往回看五年。`,
        firstNo: (n, d) => `就算从现在起一直住在加拿大，到 ${d} 满五年时也只有 ${n} 天。`,
        absent: '在外面的天数', spare: '还能在外面待', shortOn: '如果查询那天离开、一直不回来，会在这天跌破 730', backOn: '如果从查询那天起一直住在加拿大，会在这天满 730', possible: '五年期满时最多可达', until: '五年期满', days: n => `${n} 天`,
        legendIn: '在加拿大', legendOut: '不在加拿大', legendNext: '还没到', year: i => `第 ${i} 年`
    } : {
        out: 'Left Canada', back: 'Came back', remove: 'Remove this trip', still: 'Leave empty if still away',
        prFirst: 'Enter the date you became a permanent resident first.', prLater: 'The date you became a permanent resident must be before the check date.',
        order: n => `Trip ${n}: the return date is before the departure date.`, noOut: n => `Trip ${n}: enter the date you left Canada.`, badLine: n => `${n} ${n === 1 ? 'line was' : 'lines were'} skipped. Put two dates on each line, like 2024-03-01 2024-03-20.`,
        added: n => `${n} ${n === 1 ? 'trip' : 'trips'} added.`,
        window: (a, b) => `${a} to ${b}`, inCanada: 'days in Canada', of: '/ 730',
        ok: s => s ? `You meet 730, with ${s} ${s === 1 ? 'day' : 'days'} to spare.` : 'Exactly 730. No room at all.', short: s => `You are ${s} ${s === 1 ? 'day' : 'days'} short.`,
        firstOk: (s, d) => `You can still make it. Before ${d}, you can be away for up to ${s} more ${s === 1 ? 'day' : 'days'}.`,
        firstDone: d => `You already have 730. Your first five years end on ${d}. After that, the count looks back five years from any day you are checked.`,
        firstNo: (n, d) => `Even if you stay in Canada from now on, you would have ${n} days by ${d}, when your first five years end.`,
        absent: 'Full days away', spare: 'Days you can still be away', shortOn: 'If you left on the check date and stayed away, you would drop below 730 on', backOn: 'If you stay in Canada from the check date, you reach 730 on', possible: 'Most you can have by then', until: 'First five years end', days: n => `${n} ${n === 1 ? 'day' : 'days'}`,
        legendIn: 'In Canada', legendOut: 'Away', legendNext: 'Still to come', year: i => `Year ${i}`
    };
    const $ = id => document.getElementById(id);
    const nice = n => new Intl.DateTimeFormat(zh ? 'zh-CN' : 'en-CA', {year: 'numeric', month: zh ? 'long' : 'short', day: 'numeric', timeZone: 'UTC'}).format(n * DAY);
    const num = n => n.toLocaleString(zh ? 'zh-CN' : 'en-CA');
    const list = $('trips'), message = $('pr-message'), box = $('pr-result');
    let ran = false;

    function addTrip(out = '', back = '', focus = false) {
        const row = document.createElement('div');
        row.className = 'trip';
        row.innerHTML = `<label><span>${T.out}</span><input type="date" class="trip-out"></label><label><span>${T.back}</span><input type="date" class="trip-back" title="${T.still}"></label><button type="button" class="trip-remove" aria-label="${T.remove}">×</button>`;
        row.querySelector('.trip-out').value = out;
        row.querySelector('.trip-back').value = back;
        row.querySelector('.trip-remove').addEventListener('click', () => { row.remove(); if (!list.children.length) addTrip(); if (ran) run(); });
        list.append(row);
        if (focus) row.querySelector('input').focus();
    }
    const say = (text, bad = true) => { message.textContent = text; message.classList.toggle('bad', bad); message.hidden = !text; };

    function read() {
        const pr = toDay($('pr-date').value), check = toDay($('check-date').value);
        if (pr === null) return say(T.prFirst);
        if (check === null || check <= pr) return say(T.prLater);
        const trips = [], rows = [...list.children];
        for (let i = 0; i < rows.length; i++) {
            const a = rows[i].querySelector('.trip-out').value, b = rows[i].querySelector('.trip-back').value;
            if (!a && !b) continue;
            const out = toDay(a), back = b ? toDay(b) : null;
            if (out === null) return say(T.noOut(i + 1));
            if (back !== null && back < out) return say(T.order(i + 1));
            trips.push({out, back});
        }
        say('');
        return {pr, check, trips};
    }

    // Five rows, one per year of the five-year period; one rectangle for each unbroken stretch.
    function strip(r) {
        const start = r.first ? r.from : addYears(r.to, -5), W = 700, label = 92, h = 28, gap = 13;
        let out = '';
        for (let y = 0; y < 5; y++) {
            const a = addYears(start, y), b = y === 4 && !r.first ? r.to : addYears(start, y + 1), top = y * (h + gap), scale = W / (b - a);
            out += `<text x="0" y="${top + 22}">${T.year(y + 1)}</text><g clip-path="url(#pr-row-${y})">`;
            const kind = d => d < r.from ? 'none' : d >= r.to ? 'next' : r.away(d) ? 'away' : 'in';
            for (let d = a; d < b;) {
                const k = kind(d); let e = d + 1;
                while (e < b && kind(e) === k) e++;
                out += `<rect class="${k}" x="${(label + (d - a) * scale).toFixed(2)}" y="${top}" width="${((e - d) * scale + .3).toFixed(2)}" height="${h}"><title>${nice(d)} – ${nice(e - 1)}</title></rect>`;
                d = e;
            }
            out += `</g><clipPath id="pr-row-${y}"><rect x="${label}" y="${top}" width="${W}" height="${h}" rx="7"/></clipPath>`;
        }
        return `<svg viewBox="0 0 ${label + W} ${5 * (h + gap) - gap}" role="img" aria-label="${T.legendIn}: ${r.count}; ${T.legendOut}: ${r.absent}">${out}</svg>`;
    }
    function render(r) {
        const line = r.first ? (r.done ? T.firstDone(nice(r.five)) : r.ok ? T.firstOk(num(r.spare), nice(r.five)) : T.firstNo(num(r.possible), nice(r.five))) : r.ok ? T.ok(r.spare) : T.short(r.need);
        const facts = [[T.absent, T.days(num(r.absent))]];
        if (r.first) { facts.push([T.possible, T.days(num(r.possible))]); if (r.ok) facts.push([T.spare, T.days(num(r.spare))]); }
        else if (r.shortOn) facts.push([T.shortOn, nice(r.shortOn)]);
        else if (r.backOn) facts.push([T.backOn, nice(r.backOn)]);
        // Only fixed copy, numbers and dates built here reach this markup, never typed text.
        box.innerHTML = `<p class="pr-window">${T.window(nice(r.from), nice(r.to - 1))}</p>
            <p class="pr-big ${r.ok ? 'good' : 'low'}"><strong>${num(r.count)}</strong> <span>${T.of}</span></p>
            <div class="pr-bar ${r.ok ? 'good' : 'low'}" aria-hidden="true"><i style="width:${Math.min(100, r.count / 7.3).toFixed(1)}%"></i></div>
            <p class="pr-line">${line}</p>
            <dl>${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
            <div class="pr-strip">${strip(r)}<p class="pr-legend"><span class="in">${T.legendIn}</span><span class="away">${T.legendOut}</span>${r.first ? `<span class="next">${T.legendNext}</span>` : ''}</p></div>`;
        box.hidden = false;
        $('pr-next').hidden = false;
    }
    function run() {
        const input = read();
        if (!input) { box.hidden = true; return false; }
        render(calculate(input));
        return true;
    }

    const now = new Date();
    $('check-date').value = `${pad(now.getFullYear(), 4)}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    addTrip();
    $('add-trip').addEventListener('click', () => addTrip('', '', true));
    $('paste-add').addEventListener('click', () => {
        let good = 0, bad = 0;
        for (const line of $('paste-trips').value.split('\n')) {
            if (!line.trim()) continue;
            const dates = (line.match(/\d{4}[-/.年]\d{1,2}[-/.月]\d{1,2}/g) || []).map(d => toDay(d.replace(/[/.年月]/g, '-'))).filter(d => d !== null);
            if (!dates.length || dates.length > 2) { bad++; continue; }
            const empty = [...list.children].find(row => ![...row.querySelectorAll('input')].some(i => i.value));
            if (empty) empty.remove();
            addTrip(toISO(dates[0]), dates.length > 1 ? toISO(dates[1]) : '');
            good++;
        }
        if (good) $('paste-trips').value = '';
        say([good ? T.added(good) : '', bad ? T.badLine(bad) : ''].filter(Boolean).join(' '), bad > 0);
        if (ran && good && !bad) run();
    });
    root.addEventListener('submit', event => {
        event.preventDefault();
        ran = true;
        // The event says only that a count was made: no dates, no totals.
        if (run()) { if (typeof window.gtag === 'function') window.gtag('event', 'pr730_calculated'); box.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'nearest'}); }
    });
    root.addEventListener('change', () => { if (ran) run(); });
})();
