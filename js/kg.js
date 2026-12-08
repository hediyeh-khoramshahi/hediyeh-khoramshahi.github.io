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

    /* parallax: the image moves at a fifth of the scroll speed (desktop only) */
    var px = Array.prototype.slice.call(document.querySelectorAll('.kg-px'));
    var wide = window.matchMedia('(min-width: 761px)');
    var still = window.matchMedia('(prefers-reduced-motion: reduce)');

    function update() {
        var vh = window.innerHeight;
        px.forEach(function (img) {
            var box = img.parentElement;
            if (!wide.matches || still.matches) { img.style.transform = ''; img.style.height = ''; return; }
            var r = box.getBoundingClientRect();
            if (r.bottom < -50 || r.top > vh + 50) return;
            img.style.height = Math.max(vh, box.offsetHeight) + 'px';
            img.style.transform = 'translate3d(0,' + (-0.8 * r.top).toFixed(1) + 'px,0)';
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

    /* reveal: sections fade up as they enter the screen */
    var revealSel = '.sh, .about, .stats li, .xp__item, .pr, .early figure, .hl__item, .cv__col, .kg-mosaic a, .pf-facts div, .pf-text, .pf-fig';
    if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
        }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
        Array.prototype.forEach.call(document.querySelectorAll(revealSel), function (el, i) {
            var r = el.getBoundingClientRect();
            if (r.top < window.innerHeight) return; /* already on screen: show at once */
            el.classList.add('rv');
            var sib = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
            el.style.transitionDelay = Math.min(sib % 4, 3) * 80 + 'ms';
            io.observe(el);
        });
    }
})();
