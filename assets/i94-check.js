/* Points out rows that look wrong in a pasted I-94 history. It never changes the count, and nothing leaves the browser. */
(() => {
    const text = {
        en: {
            ok: 'Arrivals and departures take turns, with no gap in the pattern. A trip CBP never recorded would not show up here.',
            title: n => n === 1 ? 'One thing to check' : `${n} things to check`,
            arrivals: (a, b) => `Two arrivals in a row, on ${a} and ${b}. The departure between them is missing, so the days from ${a} are not in the total.`,
            departures: (a, b) => `Two departures in a row, on ${a} and ${b}. The arrival between them is missing.`,
            arrivalsCa: (a, b) => `Two U.S. arrivals in a row, on ${a} and ${b}. The departure between them is missing, so any days in Canada before ${b} are not in the total.`,
            departuresCa: (a, b) => `Two U.S. departures in a row, on ${a} and ${b}. The arrival between them is missing, so the days from ${a} are not in the total.`,
            starts: a => `Your history begins with a departure on ${a}. U.S. days before it are not in the total.`,
            future: a => `${a} is in the future. Check the year.`,
            unread: n => `${n} ${n === 1 ? 'line' : 'lines'} could not be read and ${n === 1 ? 'was' : 'were'} skipped.`,
            none: 'No travel rows were found. Copy the whole table from the CBP page, with its dates and the words Arrival or Departure.',
            more: n => `And ${n} more.`,
            tip: 'Your passport stamps, tickets or bank records can fill in a missing date. Add a line such as “1 2024-03-14 Departure” and count again.'
        },
        es: {
            ok: 'Las llegadas y salidas se alternan sin huecos. Un viaje que CBP nunca registró no aparecería aquí.',
            title: n => n === 1 ? 'Un dato por revisar' : `${n} datos por revisar`,
            arrivals: (a, b) => `Dos llegadas seguidas, el ${a} y el ${b}. Falta la salida entre ambas, así que los días desde el ${a} no están en el total.`,
            departures: (a, b) => `Dos salidas seguidas, el ${a} y el ${b}. Falta la llegada entre ambas.`,
            starts: a => `Tu historial empieza con una salida el ${a}. Los días en EE. UU. anteriores no están en el total.`,
            future: a => `${a} es una fecha futura. Revisa el año.`,
            unread: n => `${n} ${n === 1 ? 'línea no se pudo leer y se omitió' : 'líneas no se pudieron leer y se omitieron'}.`,
            none: 'No encontramos viajes. Copia la tabla completa de la página de CBP, con las fechas y las palabras Arrival o Departure.',
            more: n => `Y ${n} más.`,
            tip: 'Los sellos del pasaporte, los boletos o los movimientos del banco ayudan a encontrar la fecha que falta. Añade una línea como «1 2024-03-14 Departure» y vuelve a contar.'
        }
    };
    // The calculators accept whatever Date can read, so this does too.
    function iso(value) {
        const d = new Date(value);
        if (isNaN(d)) return null;
        return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    }
    // Same rows, same order as the calculators: number, date, type, port; newest first.
    function inspect(input, {canada = false, today = ''} = {}) {
        const rows = [], notes = [];
        let unread = 0;
        input.split('\n').forEach((line, i) => {
            if (!line.trim()) return;
            const c = line.trim().split(/\s+/);
            const date = c.length >= 3 && (c[2] === 'Arrival' || c[2] === 'Departure') ? iso(c[1]) : null;
            if (date) rows.push({date, type: c[2], order: Number.parseInt(c[0], 10) || i});
            else if (/\d{4}|\d\/\d/.test(line)) unread++; // Column headings are not worth a warning.
        });
        rows.sort((a, b) => a.date === b.date ? b.order - a.order : a.date < b.date ? -1 : 1);
        if (rows.length && rows[0].type === 'Departure' && !canada) notes.push(['starts', rows[0].date]);
        for (let i = 1; i < rows.length; i++) {
            const a = rows[i - 1], b = rows[i];
            if (a.type === b.type && a.date !== b.date) notes.push([(a.type === 'Arrival' ? 'arrivals' : 'departures') + (canada ? 'Ca' : ''), a.date, b.date]);
        }
        if (today) for (const row of rows) if (row.date > today) notes.push(['future', row.date]);
        if (unread) notes.push(['unread', unread]);
        return {rows: rows.length, notes};
    }
    if (typeof module !== 'undefined' && module.exports) { module.exports = {inspect, text}; return; }

    const script = document.currentScript, result = document.getElementById('result'), input = document.getElementById('input');
    if (!result || !input) return;
    const canada = script.dataset.country === 'ca', T = text[document.documentElement.lang.startsWith('es') ? 'es' : 'en'];
    const box = document.createElement('section');
    box.className = 'row-check';
    box.setAttribute('aria-live', 'polite');
    box.hidden = true;
    result.insertAdjacentElement('afterend', box);
    const line = (tag, content) => { const e = document.createElement(tag); e.textContent = content; return e; };
    new MutationObserver(() => {
        const now = new Date(), today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        const {rows, notes} = inspect(input.value, {canada, today});
        box.replaceChildren();
        box.hidden = false;
        box.classList.toggle('fine', rows > 0 && !notes.length);
        if (!rows) return box.append(line('p', T.none));
        if (!notes.length) return box.append(line('p', T.ok));
        const list = document.createElement('ul');
        for (const [kind, ...values] of notes.slice(0, 6)) list.append(line('li', T[kind](...values)));
        if (notes.length > 6) list.append(line('li', T.more(notes.length - 6)));
        box.append(line('h2', T.title(notes.length)), list);
        if (notes.some(([kind]) => /arrivals|departures/.test(kind))) box.append(line('p', T.tip));
    }).observe(result, {childList: true});
})();
