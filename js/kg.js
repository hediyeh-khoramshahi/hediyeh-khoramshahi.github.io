/* Hediyeh Khoramshahi: menu, scroll-spy and parallax (after katjagadziak.com) */
(function () {
    var btn = document.querySelector('.kg-menu'),
        nav = document.querySelector('.kg-nav'),
        overlay = document.querySelector('.kg-overlay'),
        close = document.querySelector('.kg-nav__close');

    /* phone menu: white panel slides in from the right */
    function setMenu(open) {
        if (!nav) return;
        nav.classList.toggle('is-open', open);
        if (overlay) overlay.classList.toggle('is-open', open);
        if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    if (btn) btn.addEventListener('click', function () { setMenu(!nav.classList.contains('is-open')); });
    if (close) close.addEventListener('click', function () { setMenu(false); });
    if (overlay) overlay.addEventListener('click', function () { setMenu(false); });
    if (nav) nav.addEventListener('click', function (e) { if (e.target.tagName === 'A') setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

    /* scroll-spy: the menu item of the section in view turns grey */
    var links = nav ? Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]')) : [];
    var targets = links.map(function (a) { return document.querySelector(a.getAttribute('href')); });

    /* parallax: the image drifts gently while scrolling (desktop only) */
    var px = Array.prototype.slice.call(document.querySelectorAll('.kg-px'));
    var wide = window.matchMedia('(min-width: 761px)');
    var still = window.matchMedia('(prefers-reduced-motion: reduce)');

    var bar = document.querySelector('.kg-bar');
    function update() {
        var vh = window.innerHeight;
        if (bar) bar.classList.toggle('is-scrolled', window.scrollY > 10);
        px.forEach(function (img) {
            var box = img.parentElement;
            if (!wide.matches || still.matches) { img.style.transform = ''; img.style.height = ''; return; }
            var r = box.getBoundingClientRect();
            if (r.bottom < -50 || r.top > vh + 50) return;
            var H = box.offsetHeight, h = Math.round(H * 1.18);
            var p = Math.max(0, Math.min(1, (vh - r.top) / (vh + H)));
            img.style.height = h + 'px';
            img.style.transform = 'translate3d(0,' + (-(h - H) * p).toFixed(1) + 'px,0)';
        });
        if (links.length) {
            var current = -1;
            targets.forEach(function (t, i) { if (t && t.getBoundingClientRect().top <= vh * 0.35) current = i; });
            links.forEach(function (a, i) { a.classList.toggle('is-current', i === current); });
        }
        ticking = false;
    }
    var ticking = false;
    function onScroll() { if (!ticking) { ticking = true; window.requestAnimationFrame(update); } }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    window.addEventListener('load', update);
    update();
})();
