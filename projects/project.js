/* Project pages: mobile menu and image lightbox */
(function($) {
    "use strict";

    var toggleButton = $('.header-menu-toggle'),
        nav = $('.header-nav-wrap');

    toggleButton.on('click', function(event) {
        event.preventDefault();
        toggleButton.toggleClass('is-clicked');
        nav.slideToggle();
    });

    function setMobile() {
        if (toggleButton.is(':visible')) nav.addClass('mobile');
        else { nav.removeClass('mobile').removeAttr('style'); }
    }
    setMobile();
    $(window).on('resize', setMobile);

    var pswp = $('.pswp')[0],
        links = $('.pf-fig a.portfolio-lightbox'),
        items = [];

    links.each(function(i) {
        var $a = $(this),
            size = ($a.data('size') || '1600x1000').split('x');
        $a.attr('data-pswp-index', i);
        items.push({
            src: $a.attr('href'),
            w: parseInt(size[0], 10),
            h: parseInt(size[1], 10),
            title: $a.closest('figure').find('figcaption').html() || ''
        });
    });

    links.on('click', function(e) {
        if (typeof PhotoSwipe === 'undefined') return;
        e.preventDefault();
        var gallery = new PhotoSwipe(pswp, PhotoSwipeUI_Default, items, {
            index: $(this).data('pswp-index'),
            showHideOpacity: true
        });
        gallery.init();
    });

})(jQuery);
