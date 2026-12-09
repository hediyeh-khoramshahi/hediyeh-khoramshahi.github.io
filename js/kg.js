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

/* homepage lightbox: click an image, browse all boards of that project */
(function () {
    var triggers = document.querySelectorAll('[data-lb]');
    if (!triggers.length) return;
    var de = document.documentElement.lang === 'de';
    var s = document.querySelector('script[src*="js/kg.js"]');
    var base = s ? s.getAttribute('src').split('js/kg.js')[0] : '';
    var P = 'images/portfolio/';
    var G = {
        chitgar: { t: 'Chitgar Symphony', f: ['chitgar-symphony.jpg', 'chitgar-symphony2.jpg', 'chitgar-symphony3.jpg', 'chitgar-symphony4.jpg', 'chitgar-symphony5.jpg'] },
        pedestrian: { t: 'Pedestrian Serenade', f: ['pedestrian-serenade.jpg', 'pedestrian-serenade2.jpg', 'pedestrian-serenade/site-context-' + (de ? 'de' : 'en') + '.jpg'] },
        village: { t: 'It Takes a Village to Raise a Child', f: ['It%20Takes%20a%20Village%20to%20Raise%20a%20Child%201.jpg', 'village-2.jpg'] },
        river: { t: 'River of Life', f: ['River%20of%20life.jpg'] },
        thesis: { t: 'After the Experiment', f: ['after-the-experiment/street-map.jpg'], link: 'projects/after-the-experiment.html' },
        green: { t: 'Who Gets the Green?', f: ['gallery/who-gets-green-1.jpg', 'gallery/who-gets-green-2.jpg', 'gallery/who-gets-green-3.jpg', 'gallery/who-gets-green-4.jpg'], link: 'projects/who-gets-the-green.html' }
    };
    var box = document.createElement('div');
    box.className = 'kg-lb'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.hidden = true;
    box.innerHTML = '<button class="kg-lb__close" aria-label="' + (de ? 'Schließen' : 'Close') + '">&times;</button>' +
        '<button class="kg-lb__nav kg-lb__prev" aria-label="' + (de ? 'Vorheriges Bild' : 'Previous image') + '">&#8249;</button>' +
        '<figure class="kg-lb__stage"><img alt=""><figcaption><span class="kg-lb__title"></span><span class="kg-lb__count"></span><span class="kg-lb__note"></span><a class="kg-lb__link"></a></figcaption></figure>' +
        '<button class="kg-lb__nav kg-lb__next" aria-label="' + (de ? 'Nächstes Bild' : 'Next image') + '">&#8250;</button>' +
        '<div class="kg-lb__thumbs"></div>';
    document.body.appendChild(box);
    var img = box.querySelector('img'), title = box.querySelector('.kg-lb__title'), count = box.querySelector('.kg-lb__count'),
        note = box.querySelector('.kg-lb__note'), link = box.querySelector('.kg-lb__link'), thumbs = box.querySelector('.kg-lb__thumbs'),
        prev = box.querySelector('.kg-lb__prev'), next = box.querySelector('.kg-lb__next');
    var g = null, i = 0, last = null;
    function show(k) {
        i = (k + g.f.length) % g.f.length;
        img.classList.remove('is-fade'); void img.offsetWidth; img.classList.add('is-fade');
        img.src = base + P + g.f[i];
        img.alt = g.t + ' ' + (i + 1);
        count.textContent = g.f.length > 1 ? (i + 1) + ' / ' + g.f.length : '';
        note.textContent = (g.n && g.n[i]) || '';
        Array.prototype.forEach.call(thumbs.children, function (b, j) { b.classList.toggle('is-on', j === i); });
    }
    function open(key, start) {
        g = G[key]; if (!g) return; last = document.activeElement;
        title.textContent = g.t;
        if (g.link) { link.href = base + (de ? 'de/' : '') + g.link; link.textContent = de ? 'Zum Projekt →' : 'To the project →'; link.hidden = false; } else link.hidden = true;
        thumbs.innerHTML = '';
        if (g.f.length > 1) g.f.forEach(function (f, j) {
            var b = document.createElement('button'); b.setAttribute('aria-label', g.t + ' ' + (j + 1));
            b.innerHTML = '<img loading="lazy" alt="" src="' + base + P + f + '">';
            b.addEventListener('click', function () { show(j); }); thumbs.appendChild(b);
        });
        prev.hidden = next.hidden = g.f.length < 2;
        show(start || 0); box.hidden = false; document.body.classList.add('kg-lb-open');
        box.querySelector('.kg-lb__close').focus();
    }
    function close() { box.hidden = true; document.body.classList.remove('kg-lb-open'); img.src = ''; if (last) last.focus(); }
    Array.prototype.forEach.call(triggers, function (el) {
        el.style.cursor = 'zoom-in';
        el.setAttribute('tabindex', el.getAttribute('tabindex') || '0');
        function go(e) { e.preventDefault(); open(el.getAttribute('data-lb'), parseInt(el.getAttribute('data-lb-start') || '0', 10)); }
        el.addEventListener('click', go);
        el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') go(e); });
    });
    box.querySelector('.kg-lb__close').addEventListener('click', close);
    prev.addEventListener('click', function () { show(i - 1); });
    next.addEventListener('click', function () { show(i + 1); });
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    document.addEventListener('keydown', function (e) {
        if (box.hidden) return;
        if (e.key === 'Escape') close();
        else if (e.key === 'ArrowLeft') show(i - 1);
        else if (e.key === 'ArrowRight') show(i + 1);
    });
    var x0 = null;
    box.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', function (e) {
        if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null;
        if (Math.abs(dx) > 50 && g.f.length > 1) show(i + (dx < 0 ? 1 : -1));
    });
})();

/* scroll animations: maps and diagrams draw in from left to right, cards and text rise softly */
(function () {
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var groups = [
        ['.pf-fig, .kg-gallery figure, .kg-mosaic a', 'kg-anim kg-wipe'],
        ['.pf-text, .pf-facts > div, .pf-takeaways, .kg-card, .kg-about, .kg-cv > div', 'kg-anim']
    ];
    var els = [];
    groups.forEach(function (g) {
        Array.prototype.forEach.call(document.querySelectorAll(g[0]), function (el) {
            if (el.closest('.kg-lb')) return;
            g[1].split(' ').forEach(function (c) { el.classList.add(c); });
            var sibs = Array.prototype.filter.call(el.parentElement.children, function (x) { return x.classList.contains('kg-anim'); });
            el.style.transitionDelay = (Math.min(sibs.indexOf(el), 5) * 0.09) + 's';
            els.push(el);
        });
    });
    var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
            if (!e.isIntersecting) return;
            var el = e.target; io.unobserve(el);
            el.classList.add('is-in');
            setTimeout(function () { el.classList.remove('kg-anim', 'kg-wipe', 'is-in'); el.style.transitionDelay = ''; }, 2200);
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    els.forEach(function (el) { io.observe(el); });
})();
