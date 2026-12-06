// Shared motion/interactivity script, identical across all dark-agency
// color variants (d1 teal-navy, d2 amber-charcoal, d3 electric-blue,
// d4 deep-purple). No dependencies, no animation libraries.
// Respects prefers-reduced-motion throughout.

(function () {
  'use strict';

  var prefersReducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------------
     1. Mobile nav toggle (pre-existing behavior, now with smooth
     open/close handled by CSS transitions on .main-nav / .open).
  ----------------------------------------------------------------*/
  function initNavToggle() {
    var toggle = document.getElementById('navToggle');
    var nav = document.getElementById('mainNav');
    if (!toggle || !nav) return;

    toggle.addEventListener('click', function () {
      var isOpen = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });

    nav.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---------------------------------------------------------------
     2. Nav background/blur/shadow once scrolled past the hero.
  ----------------------------------------------------------------*/
  function initNavScroll() {
    var header = document.querySelector('.site-header');
    if (!header) return;

    function update() {
      if (window.scrollY > 40) {
        header.classList.add('scrolled');
      } else {
        header.classList.remove('scrolled');
      }
    }

    update();
    window.addEventListener('scroll', update, { passive: true });
  }

  /* ---------------------------------------------------------------
     3. Scroll-reveal: fade + slide up on enter, staggered within
     each grid/list container tagged with [data-reveal-group].
  ----------------------------------------------------------------*/
  function initScrollReveal() {
    var groups = document.querySelectorAll('[data-reveal-group]');

    groups.forEach(function (group) {
      Array.prototype.forEach.call(group.children, function (item, i) {
        item.classList.add('reveal');
        if (!prefersReducedMotion) {
          item.style.transitionDelay = (i * 80) + 'ms';
        }
      });
    });

    var items = document.querySelectorAll('.reveal');

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      items.forEach(function (item) { item.classList.add('is-visible'); });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
    );

    items.forEach(function (item) { observer.observe(item); });
  }

  /* ---------------------------------------------------------------
     4. Animated stat counters, count up from 0 to data-count target
     when scrolled into view.
  ----------------------------------------------------------------*/
  function animateCount(el, target, duration) {
    var start = null;

    function tick(timestamp) {
      if (start === null) start = timestamp;
      var progress = Math.min((timestamp - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      el.textContent = Math.round(eased * target);
      if (progress < 1) {
        window.requestAnimationFrame(tick);
      } else {
        el.textContent = target;
      }
    }

    window.requestAnimationFrame(tick);
  }

  function initCounters() {
    var counters = document.querySelectorAll('[data-count]');
    if (!counters.length) return;

    counters.forEach(function (el) {
      var target = parseInt(el.getAttribute('data-count'), 10) || 0;

      if (prefersReducedMotion || !('IntersectionObserver' in window)) {
        el.textContent = target;
        return;
      }

      el.textContent = '0';
      var done = false;

      var obs = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting && !done) {
              done = true;
              animateCount(el, target, 1300);
              obs.disconnect();
            }
          });
        },
        { threshold: 0.4 }
      );

      obs.observe(el);
    });
  }

  /* ---------------------------------------------------------------
     5. Hero chart line "draws itself" on load via stroke-dasharray/
     stroke-dashoffset.
  ----------------------------------------------------------------*/
  function initChartDraw() {
    var lines = document.querySelectorAll('.chart-draw');
    if (!lines.length) return;

    lines.forEach(function (line) {
      if (typeof line.getTotalLength !== 'function') return;

      var length = line.getTotalLength();

      if (prefersReducedMotion) {
        line.style.strokeDasharray = 'none';
        line.style.strokeDashoffset = '0';
        return;
      }

      line.style.strokeDasharray = length;
      line.style.strokeDashoffset = length;

      // Double rAF so the browser commits the starting state before the
      // transition to 0 kicks in (classic "line draws itself" effect).
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () {
          line.style.strokeDashoffset = '0';
        });
      });
    });
  }

  /* ---------------------------------------------------------------
     6. FAQ accordion: click a question to expand/collapse its answer.
     Only one open at a time within the same .faq-list.
  ----------------------------------------------------------------*/
  function initFaqAccordion() {
    var lists = document.querySelectorAll('.faq-list');

    lists.forEach(function (list) {
      var items = list.querySelectorAll('.faq-item');

      items.forEach(function (item) {
        var button = item.querySelector('.faq-question');
        if (!button) return;

        button.addEventListener('click', function () {
          var isOpen = item.classList.contains('is-open');

          items.forEach(function (other) {
            other.classList.remove('is-open');
            var otherButton = other.querySelector('.faq-question');
            if (otherButton) otherButton.setAttribute('aria-expanded', 'false');
          });

          if (!isOpen) {
            item.classList.add('is-open');
            button.setAttribute('aria-expanded', 'true');
          }
        });
      });
    });
  }

  function init() {
    initNavToggle();
    initNavScroll();
    initScrollReveal();
    initCounters();
    initChartDraw();
    initFaqAccordion();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
