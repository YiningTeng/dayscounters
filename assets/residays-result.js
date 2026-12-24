/* Under a finished calculation: the visitor's own last 12 months as a day calendar, then ResiDays.
   Everything is read from the result already on the page. No dates or totals leave the browser. */
(() => {
    const APP = 'https://apps.apple.com/app/id6822970319';
    // App Store Connect provider token (pt=). Empty until the owner supplies it: links then work without campaign attribution.
    const PROVIDER_TOKEN = '';
    const storeLink = placement => PROVIDER_TOKEN ? `${APP}?pt=${PROVIDER_TOKEN}&ct=counttoday_${placement}&mt=8` : APP;
    // Placement only: never dates, totals or anything typed into the page.
    const track = (name, placement, extra) => { if (typeof window.gtag === 'function') window.gtag('event', name, {placement, ...extra}); };
    window.ResiDaysStore = {storeLink, track};

    document.addEventListener('click', event => {
        const link = event.target.closest && event.target.closest('a[href*="id6822970319"]');
        if (link) track('residays_store_click', link.dataset.placement || 'banner');
    });

    const script = document.currentScript;
    const country = script && script.dataset.country;
    const result = document.getElementById('result');
    if (!country || !result) return;

    const es = document.documentElement.lang.startsWith('es');
    const locale = es ? 'es' : 'en';
    const place = country === 'ca' ? (es ? 'Canadá' : 'Canada') : (es ? 'EE. UU.' : 'the U.S.');
    const text = es ? {
        year: 'Tus últimos 12 meses', half: 'Tus últimos 6 meses', in12: `días en ${place} en los últimos 12 meses`, thisYear: year => `en ${year} hasta hoy`,
        on: `En ${place}`, off: 'Fuera o sin registro',
        title: 'La próxima vez, no empieces de cero.',
        body: 'Guarda tus viajes una vez en ResiDays y añade los siguientes sobre la marcha. Verás tus días en Canadá y EE. UU. hoy, y cómo quedarán en una fecha futura.',
        facts: ['Calendario y registro manual gratis', 'Sin cuenta: tu historial queda en tu iPhone'],
        store: 'Descargar ResiDays en el App Store', scan: 'Escanea con tu iPhone', maker: 'ResiDays para iPhone, de los creadores de CountToday'
    } : {
        year: 'Your last 12 months', half: 'Your last 6 months', in12: `days in ${place} in the last 12 months`, thisYear: year => `in ${year} so far`,
        on: `In ${place}`, off: 'Away or no record',
        title: 'Next time, don’t start from scratch.',
        body: 'Save your trips once in ResiDays, then add new ones as you go. See your Canada and U.S. days today, and where they will stand on a future date.',
        facts: ['Free calendar and manual records', 'No account. Your history stays on your iPhone'],
        store: 'Download ResiDays on the App Store', scan: 'Scan with your iPhone', maker: 'ResiDays for iPhone, from the maker of CountToday'
    };

    const DAY = 86400000;
    const utc = (y, m, d) => Date.UTC(y, m, d);
    function readDays() {
        const days = new Set();
        for (const line of result.querySelectorAll('p')) {
            const dates = line.textContent.match(/\d{4}-\d{2}-\d{2}/g);
            if (!dates || dates.length < 2) continue;
            const start = Date.parse(dates[0]), end = Date.parse(dates[1]);
            // Guard against a mistyped century turning into a very long loop.
            if (!(end >= start) || end - start > 40000 * DAY) continue;
            for (let t = start; t <= end; t += DAY) days.add(t);
        }
        return days;
    }

    function calendar(days, today, weeks) {
        const cell = 11, gap = 3, step = cell + gap, top = 18;
        const lastSunday = today - new Date(today).getUTCDay() * DAY;
        const first = lastSunday - (weeks - 1) * 7 * DAY;
        const yearAgo = utc(new Date(today).getUTCFullYear() - 1, new Date(today).getUTCMonth(), new Date(today).getUTCDate()) + DAY;
        const from = weeks > 30 ? yearAgo : first;
        const month = new Intl.DateTimeFormat(locale, {month: 'short', timeZone: 'UTC'});
        let cells = '';
        const months = [];
        for (let w = 0; w < weeks; w++) {
            const sunday = first + w * 7 * DAY, m = new Date(sunday).getUTCMonth();
            if (!months.length || months[months.length - 1].m !== m) months.push({m, w, name: month.format(sunday)});
            for (let d = 0; d < 7; d++) {
                const t = sunday + d * DAY;
                if (t > today || t < from) continue;
                cells += `<rect class="${days.has(t) ? 'on' : 'off'}" x="${w * step}" y="${top + d * step}" width="${cell}" height="${cell}" rx="3"/>`;
            }
        }
        // The first month is often only a week or two wide: leave it unlabelled rather than crowd the next one.
        const labels = months.filter((x, i) => (months[i + 1] ? months[i + 1].w : weeks) - x.w > 2).map(x => `<text x="${x.w * step}" y="10">${x.name}</text>`).join('');
        return `<svg viewBox="0 0 ${weeks * step - gap} ${top + 7 * step - gap}" aria-hidden="true" focusable="false">${labels}${cells}</svg>`;
    }

    const panel = document.createElement('section');
    panel.className = `rd-next rd-${country}`;
    panel.setAttribute('aria-label', text.year);
    panel.hidden = true;
    result.insertAdjacentElement('afterend', panel);
    let seen = false;

    function render() {
        const days = readDays();
        if (!days.size) { panel.hidden = true; return; }
        const now = new Date(), today = utc(now.getFullYear(), now.getMonth(), now.getDate()), year = now.getFullYear();
        const yearAgo = utc(year - 1, now.getMonth(), now.getDate()) + DAY, january = utc(year, 0, 1);
        let last12 = 0, current = 0;
        for (const t of days) { if (t <= today && t >= yearAgo) last12++; if (t <= today && t >= january) current++; }
        // Only fixed copy and numbers are interpolated; pasted text never reaches this markup.
        panel.innerHTML = `<div class="rd-next__year">
            <div class="rd-next__head"><p class="rd-next__label rd-wide">${text.year}</p><p class="rd-next__label rd-narrow">${text.half}</p>
                <p class="rd-next__legend"><span class="on">${text.on}</span><span class="off">${text.off}</span></p></div>
            <div class="rd-wide">${calendar(days, today, 53)}</div><div class="rd-narrow">${calendar(days, today, 26)}</div>
            <p class="rd-next__sum"><strong>${last12}</strong> ${text.in12}<span><strong>${current}</strong> ${text.thisYear(year)}</span></p>
        </div>
        <div class="rd-next__app">
            <div class="rd-next__copy">
                <p class="rd-next__maker"><img src="/assets/residays/icon-128.webp" width="36" height="36" alt="">${text.maker}</p>
                <h2>${text.title}</h2><p>${text.body}</p>
                <ul>${text.facts.map(fact => `<li>${fact}</li>`).join('')}</ul>
                <a class="rd-next__store" data-placement="result" href="${storeLink('result')}"><img src="/assets/residays/app-store-${es ? 'es' : 'en'}.svg" width="150" height="50" alt="${text.store}"></a>
            </div>
            <figure class="rd-next__qr"><img src="/assets/residays/qr-get.svg" width="132" height="132" alt=""><figcaption>${text.scan}</figcaption></figure>
        </div>`;
        panel.hidden = false;
        if (!seen) { seen = true; track('residays_result_panel', 'result'); }
    }
    new MutationObserver(render).observe(result, {childList: true});
})();
