(() => {
    const dock = document.querySelector('[data-download-dock]');
    const visible = new Set();
    const downloads = new IntersectionObserver(entries => {
        entries.forEach(entry => entry.isIntersecting ? visible.add(entry.target) : visible.delete(entry.target));
        dock.hidden = visible.size > 0;
    });
    document.querySelectorAll('[data-main-download]').forEach(link => downloads.observe(link));
    const video = document.querySelector('video');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let inView = false, manualPause = false, interacted = false;
    function update() {
        if (!inView || document.hidden || reduced.matches || manualPause) video.pause();
        else video.play().catch(() => {});
    }
    const observer = new IntersectionObserver(entries => { inView = entries[0].isIntersecting; update(); }, {threshold: .2});
    video.addEventListener('pointerdown', () => { interacted = true; });
    video.addEventListener('keydown', () => { interacted = true; });
    video.addEventListener('pause', () => { if (interacted && inView && !document.hidden) manualPause = true; });
    video.addEventListener('play', () => { manualPause = false; });
    observer.observe(video);
    reduced.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);
})();
