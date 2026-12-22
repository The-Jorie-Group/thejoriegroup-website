// The Jorie Group: shared site script (no dependencies).
// Mobile nav, scroll reveals, hero engagement tracker, contact form.
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Mobile nav
  var toggle = document.getElementById('navToggle');
  var links = document.getElementById('navLinks');
  if (toggle && links) {
    toggle.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    links.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        links.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Nav: add data-scrolled once the page moves (with hysteresis so it never flickers)
  var nav = document.querySelector('.nav');
  if (nav) {
    var scrolled = false, ticking = false;
    var update = function () {
      ticking = false;
      var y = window.pageYOffset || document.documentElement.scrollTop || 0;
      var next = scrolled ? y > 6 : y > 28;
      if (next !== scrolled) {
        scrolled = next;
        if (scrolled) nav.setAttribute('data-scrolled', ''); else nav.removeAttribute('data-scrolled');
      }
    };
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  // Scroll reveals
  var els = document.querySelectorAll('.reveal, .bar, .bounce');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
    els.forEach(function (el) { io.observe(el); });
  } else {
    els.forEach(function (el) { el.classList.add('on'); });
  }

  // Animated checkmarks: turn every check list into drawn SVG checks and
  // animate them in, one after another, when the list scrolls into view.
  var CK = '<svg class="ck" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12"></circle><path d="M7 12.5l3.2 3.2L17 9"></path></svg>';
  var lists = document.querySelectorAll('ul.checks:not(.no-list)');
  lists.forEach(function (ul) {
    ul.classList.add('ck-list');
    if (ul.classList.contains('dark-checks')) ul.classList.add('ck-light');
    Array.prototype.forEach.call(ul.children, function (li, i) {
      li.style.setProperty('--i', i);
      if (!li.querySelector('.ck')) li.insertAdjacentHTML('afterbegin', CK);
    });
  });
  if ('IntersectionObserver' in window && !reduce) {
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('on'); co.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.2 });
    lists.forEach(function (ul) { co.observe(ul); });
  } else {
    lists.forEach(function (ul) { ul.classList.add('on'); });
  }

  // Marker highlights: draw each one when the word reaches the focus area
  // (lower-middle of the screen), so the stroke happens while you watch.
  var marks = document.querySelectorAll('.hl');
  if ('IntersectionObserver' in window && !reduce) {
    var mo = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target, box = el.closest('.reveal');
        mo.unobserve(el);
        // Wait for the surrounding card to finish fading in, then draw.
        var go = function () { el.classList.add('on'); };
        if (box && !box.classList.contains('on')) { setTimeout(go, 700); } else { setTimeout(go, box ? 250 : 0); }
      });
    }, { rootMargin: '0px 0px -30% 0px', threshold: 1 });
    marks.forEach(function (el) { mo.observe(el); });
  } else {
    marks.forEach(function (el) { el.classList.add('on'); });
  }

  // Hero engagement tracker: rotates examples; only the card content changes.
  var tabs = document.querySelectorAll('[data-tab]');
  var panels = document.querySelectorAll('[data-panel]');
  var current = 0, timer;
  function show(i) {
    current = i;
    tabs.forEach(function (t, j) {
      var on = j === i;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.classList.toggle('is-active', on);
    });
    panels.forEach(function (p, j) {
      p.classList.remove('run');
      p.classList.toggle('is-active', j === i);
    });
    var active = panels[i];
    if (active) { void active.offsetWidth; active.classList.add('run'); }
  }
  function start() {
    clearInterval(timer);
    if (!reduce) timer = setInterval(function () { show((current + 1) % tabs.length); }, 6500);
  }
  tabs.forEach(function (t, j) { t.addEventListener('click', function () { show(j); start(); }); });
  if (tabs.length) start();

  // FAQ accordion
  document.querySelectorAll('[data-faq]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') === 'true';
      document.querySelectorAll('[data-faq]').forEach(function (b) {
        b.setAttribute('aria-expanded', 'false');
        var a = document.getElementById(b.getAttribute('aria-controls')); if (a) a.hidden = true;
      });
      if (!open) {
        btn.setAttribute('aria-expanded', 'true');
        var p = document.getElementById(btn.getAttribute('aria-controls')); if (p) p.hidden = false;
      }
    });
  });

  // Contact forms: AJAX submit to Formspree (plain POST still works without JS)
  document.querySelectorAll('[data-ajax-form]').forEach(function (form) {
    var status = form.querySelector('[data-form-status]');
    var btn = form.querySelector('button[type="submit"]');
    form.addEventListener('submit', function (ev) {
      if (!window.fetch || !window.FormData) return;
      ev.preventDefault();
      if (btn) btn.disabled = true;
      status.className = 'form-status';
      status.textContent = 'Sending...';
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
        .then(function (r) {
          if (!r.ok) throw new Error('Request failed');
          status.className = 'form-status is-success';
          status.textContent = "Thanks, we got your message and will be in touch to set up a scoping call.";
          form.reset();
        })
        .catch(function () {
          // If the form service is down or over its monthly limit, don't lose
          // the lead: offer the same message as a pre-filled email instead.
          var d = new FormData(form), lines = [];
          ['name', 'email', 'company', 'message'].forEach(function (k) {
            var v = d.get(k); if (v) lines.push(k.charAt(0).toUpperCase() + k.slice(1) + ': ' + v);
          });
          var href = 'mailto:contact@thejoriegroup.com?subject=' + encodeURIComponent('Scoping request') +
                     '&body=' + encodeURIComponent(lines.join('\n\n'));
          status.className = 'form-status is-error';
          status.textContent = "The form didn't go through. ";
          var a = document.createElement('a');
          a.href = href; a.className = 'tlink'; a.textContent = 'Send it by email instead';
          status.appendChild(a);
          status.appendChild(document.createTextNode(' or call (312) 870-0282.'));
        })
        .then(function () { if (btn) btn.disabled = false; });
    });
  });
})();
