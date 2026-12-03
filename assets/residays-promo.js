(() => {
    function mountPromo() {
        if (document.querySelector('.residays-promo-shell') || document.body.hasAttribute('data-residays-marketing')) return;
        const spanish = document.documentElement.lang.startsWith('es');
        const text = spanish ? {
            name: 'ResiDays para iPhone', title: 'Tus días en Canadá y EE. UU., en un solo lugar.',
            detail: 'Historial de viajes, residencia y proyecciones, siempre a mano.', short: 'Días en Canadá y EE. UU.',
            explore: 'Conoce ResiDays', download: 'Descargar ResiDays en el App Store',
            collapse: 'Ocultar anuncio de ResiDays', expand: 'Mostrar anuncio de ResiDays'
        } : {
            name: 'ResiDays for iPhone', title: 'Your residency days, in your pocket.',
            detail: 'Canada PR, citizenship & U.S. presence. Your travel history and future projections, together.', short: 'Canada & U.S. day tracker',
            explore: 'Explore ResiDays', download: 'Download ResiDays on the App Store',
            collapse: 'Collapse ResiDays banner', expand: 'Expand ResiDays banner'
        };
        const shell = document.createElement('aside');
        shell.className = 'residays-promo-shell';
        shell.setAttribute('aria-label', text.name);
        // Only trusted, local copy is interpolated here; never visitor input.
        shell.innerHTML = `<div class="residays-promo__inner" id="residays-promo-content">
            <img class="residays-promo__icon" src="/assets/residays/icon-128.webp" width="64" height="64" alt="">
            <div class="residays-promo__copy"><p class="residays-promo__name">${text.name}</p><p class="residays-promo__title">${text.title}</p><p class="residays-promo__detail">${text.detail}</p><p class="residays-promo__short">${text.short}</p></div>
            <div class="residays-promo__actions"><a class="residays-promo__app-link" href="https://apps.apple.com/us/app/residays-canada-us-days/id6822970319" aria-label="${text.download}"><img src="/assets/residays/app-store-${spanish ? 'es' : 'en'}.svg" width="135" height="45" alt="${text.download}"></a><a class="residays-promo__explore" href="/residays/">${text.explore}</a></div>
        </div><button class="residays-promo__toggle" type="button" aria-controls="residays-promo-content"><span class="residays-promo__collapsed-label" aria-hidden="true"><img src="/assets/residays-collapse-logo.png" width="40" height="40" alt=""><span>ResiDays</span></span><span class="residays-promo__symbol" aria-hidden="true"></span></button>`;
        const content = shell.querySelector('.residays-promo__inner');
        const toggle = shell.querySelector('.residays-promo__toggle');
        const symbol = shell.querySelector('.residays-promo__symbol');
        function setExpanded(expanded) {
            shell.dataset.state = expanded ? 'expanded' : 'collapsed';
            content.hidden = !expanded;
            toggle.setAttribute('aria-expanded', String(expanded));
            toggle.setAttribute('aria-label', expanded ? text.collapse : text.expand);
            symbol.textContent = expanded ? '−' : '+';
        }
        toggle.addEventListener('click', () => setExpanded(shell.dataset.state === 'collapsed'));
        setExpanded(true);
        const pageNavigation = document.body.querySelector(':scope > header, :scope > nav, :scope > .site-nav, :scope > .top-nav');
        if (pageNavigation) pageNavigation.insertAdjacentElement('beforebegin', shell);
        else document.body.prepend(shell);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountPromo, {once: true});
    else mountPromo();
})();
