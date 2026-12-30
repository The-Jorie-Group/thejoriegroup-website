// The Jorie Group: shared site script (no dependencies).
// Mobile nav, scroll reveals, hero engagement tracker, contact form, AI X-Ray tool.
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
  function bindAjaxForm(form) {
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
          status.textContent = form.getAttribute('data-success') || "Thanks, we got your message and will be in touch to set up a scoping call.";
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
  }
  window.__jgBindForm = bindAjaxForm;
  document.querySelectorAll('[data-ajax-form]').forEach(bindAjaxForm);

  // ---------------------------------------------------------------
  // AI X-Ray: pick a team and its time-eaters, get an AI opportunity map.
  // Runs entirely in the browser. Nothing is sent unless the visitor
  // chooses "Email me this plan".
  // ---------------------------------------------------------------
  var xr = document.getElementById('xray');
  if (xr) {
    var FIT = {
      high:   { label: 'Strong fit', lo: 0.40, hi: 0.70, cls: 'fit-high' },
      medium: { label: 'Good fit',   lo: 0.20, hi: 0.40, cls: 'fit-med' },
      low:    { label: 'Light touch', lo: 0.05, hi: 0.15, cls: 'fit-low' }
    };
    var TEAMS = [
      { id: 'finance', name: 'Finance and Accounting', blurb: 'Invoices, reporting, collections', tasks: [
        ['Invoice and receipt data entry', 'high', 6, 'Extract fields from invoices and receipts into your accounting system. Exceptions go to a person.', 'Financial data: access limits and an audit trail.'],
        ['Month-end reporting and variance notes', 'medium', 5, 'Pull the numbers automatically and draft the commentary for a person to review.', ''],
        ['Expense report review', 'high', 3, 'Check receipts against policy and flag the exceptions for approval.', ''],
        ['Collections and payment reminders', 'high', 3, 'Draft and schedule reminders by account status, with a person approving the tone.', ''],
        ['Vendor and contract questions', 'medium', 2, 'An assistant grounded in your contracts answers routine questions and cites the source.', 'Confidential documents: keep AI inside your approved environment.'],
        ['Audit and compliance prep', 'medium', 3, 'Gather evidence and organize it against each control.', ''],
        ['Budget forecasting', 'low', 4, 'AI helps draft scenarios. Judgment stays with finance.', '']
      ]},
      { id: 'hr', name: 'HR and People', blurb: 'Policies, hiring, onboarding', tasks: [
        ['Answering employee policy questions', 'high', 4, 'An assistant grounded in your handbook answers the common questions and hands off the rest.', 'Employee data: restrict access and log use.'],
        ['Scheduling interviews', 'high', 3, 'Automate the back and forth, with calendar checks and reminders.', ''],
        ['Onboarding checklists and paperwork', 'high', 3, 'Trigger tasks, forms, and reminders for each new hire.', ''],
        ['Job posts and screening summaries', 'medium', 3, 'Draft posts and summarize resumes against the role.', 'Hiring decisions: keep a person in charge and watch for bias.'],
        ['Benefits and leave requests', 'medium', 2, 'Route and pre-check requests, with HR approving.', ''],
        ['Training content creation', 'medium', 3, 'Draft lessons, quizzes, and job aids from your existing material.', ''],
        ['Performance review drafting', 'low', 3, 'AI can organize notes. The review itself stays human.', 'Sensitive: keep a person writing and signing off.']
      ]},
      { id: 'ops', name: 'Operations', blurb: 'Reports, approvals, handoffs', tasks: [
        ['Weekly and monthly reports built by hand', 'high', 5, 'Pull data from your systems on a schedule and draft the summary.', ''],
        ['Approvals and handoffs between teams', 'high', 4, 'Route requests, send reminders, and keep a record of who approved what.', ''],
        ['Data entry between systems', 'high', 5, 'Connect the systems so data moves once, with checks for errors.', ''],
        ['Vendor and order follow-up', 'medium', 3, 'Track status and draft the follow-ups.', ''],
        ['Writing and updating procedures', 'medium', 3, 'Draft procedures from how the work is really done, then keep them current.', ''],
        ['Scheduling and resource planning', 'medium', 3, 'Suggest schedules against your rules. A person confirms.', ''],
        ['Quality checks and exceptions', 'low', 3, 'AI flags the likely problems. People decide.', '']
      ]},
      { id: 'sales', name: 'Sales and Marketing', blurb: 'Research, outreach, content', tasks: [
        ['Researching prospects and accounts', 'high', 4, 'Gather public facts and summarize each account before the call.', ''],
        ['Drafting outreach and follow-ups', 'high', 4, 'Draft personalized messages for a person to approve and send.', 'Outreach rules: a person approves every message.'],
        ['Updating the CRM after calls', 'high', 3, 'Turn call notes into CRM updates and next steps.', ''],
        ['Meeting prep and call notes', 'high', 2, 'Prepare briefs and capture notes and action items.', ''],
        ['Proposal and quote drafting', 'medium', 4, 'Assemble first drafts from your templates and past work.', ''],
        ['Content and social posts', 'medium', 4, 'Draft in your voice from your approved messages, with review before posting.', ''],
        ['Campaign reporting', 'medium', 3, 'Pull results together and draft the readout.', '']
      ]},
      { id: 'support', name: 'Customer Service', blurb: 'Questions, routing, replies', tasks: [
        ['Answering common questions', 'high', 8, 'An assistant grounded in your knowledge base answers the routine questions and escalates the rest.', 'Customer data: define what the assistant can and cannot see.'],
        ['Sorting and routing incoming requests', 'high', 4, 'Classify each request and send it to the right queue.', ''],
        ['Drafting replies for agents', 'high', 5, 'Suggest a reply with the right facts. The agent edits and sends.', ''],
        ['Summarizing tickets and calls', 'high', 3, 'Create a short summary and next step for each contact.', ''],
        ['Updating order and account records', 'medium', 3, 'Make routine updates after checks.', ''],
        ['Knowledge base upkeep', 'medium', 2, 'Spot gaps and draft new articles from resolved tickets.', ''],
        ['Handling upset or sensitive customers', 'low', 3, 'People lead here. AI can prepare the history and options.', '']
      ]},
      { id: 'it', name: 'IT and Security', blurb: 'Requests, documentation, access', tasks: [
        ['Routine access requests and resets', 'high', 4, 'Handle standard requests through approved workflows with logging.', 'Identity and access: approvals and audit logs are essential.'],
        ['User onboarding and offboarding steps', 'high', 3, 'Run the checklist across systems and confirm each step.', ''],
        ['Summarizing alerts and incidents', 'medium', 3, 'Summarize and group alerts so analysts start with context.', ''],
        ['Writing and updating documentation', 'medium', 3, 'Draft documentation from tickets and changes.', ''],
        ['Scripting repetitive admin tasks', 'medium', 3, 'Draft scripts and automations, reviewed before they run.', ''],
        ['Reviewing access and licenses', 'medium', 2, 'Flag unused licenses and stale access for review.', ''],
        ['Security decisions and risk calls', 'low', 3, 'AI can gather evidence. Decisions stay with your team.', '']
      ]},
      { id: 'legal', name: 'Legal and Compliance', blurb: 'Review, intake, evidence', tasks: [
        ['Intake and triage of requests', 'high', 3, 'Classify and route new requests with the key facts pulled out.', ''],
        ['Collecting compliance evidence', 'high', 4, 'Gather and organize evidence against each requirement.', ''],
        ['Reviewing and summarizing contracts', 'medium', 6, 'Summarize terms and flag unusual clauses for an attorney.', 'Confidential documents: keep AI inside your approved environment. An attorney reviews.'],
        ['First drafts of standard documents', 'medium', 4, 'Draft from your approved templates for review.', ''],
        ['Policy and regulation tracking', 'medium', 3, 'Monitor sources and summarize what changed.', ''],
        ['Research and precedent lookup', 'medium', 3, 'Find and summarize sources, with citations to check.', 'AI can be wrong. Verify every cited source.'],
        ['Legal advice and final judgment', 'low', 2, 'Stays with your attorneys. AI can prepare the file.', '']
      ]},
      { id: 'exec', name: 'Leadership and Admin', blurb: 'Email, calendars, briefings', tasks: [
        ['Email triage and drafting', 'high', 5, 'Sort the inbox, draft replies, and flag what needs you.', 'A person approves anything that goes out.'],
        ['Scheduling and calendar coordination', 'high', 3, 'Find times, send invites, and handle changes, with approval.', ''],
        ['Meeting notes and action items', 'high', 3, 'Capture notes, decisions, and owners, then follow up.', ''],
        ['Board and leadership reports', 'medium', 4, 'Assemble the data and draft the narrative for you to edit.', ''],
        ['Research and briefing notes', 'medium', 3, 'Summarize sources into a short brief with links.', ''],
        ['Travel and expense logistics', 'medium', 2, 'Handle bookings and paperwork inside your rules.', ''],
        ['Strategic decisions', 'low', 4, 'AI can prepare options and evidence. The decision is yours.', '']
      ]}
    ];
    var state = { step: 1, team: null, picked: {}, hours: {}, people: 5 };
    var live = document.createElement('div');
    live.className = 'xr-live'; live.setAttribute('aria-live', 'polite'); live.setAttribute('role', 'status');
    xr.parentNode.insertBefore(live, xr);

    function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
    function fmt(n) { return n < 10 ? (Math.round(n * 10) / 10).toString() : Math.round(n).toString(); }
    function progress(n) {
      var labels = ['Team', 'Tasks', 'Time', 'Your map'], out = '<ol class="xr-progress" aria-label="Progress">';
      for (var i = 0; i < labels.length; i++) {
        out += '<li class="' + (i + 1 === n ? 'is-now' : (i + 1 < n ? 'is-done' : '')) + '"' + (i + 1 === n ? ' aria-current="step"' : '') + '><span>' + (i + 1) + '</span>' + labels[i] + '</li>';
      }
      return out + '</ol>';
    }
    function teamObj() { for (var i = 0; i < TEAMS.length; i++) if (TEAMS[i].id === state.team) return TEAMS[i]; return null; }
    function selected() {
      var t = teamObj(), out = [];
      if (!t) return out;
      t.tasks.forEach(function (k, i) { if (state.picked[i]) out.push({ i: i, label: k[0], fit: k[1], def: k[2], how: k[3], watch: k[4] }); });
      return out;
    }
    function results() {
      var rows = selected().map(function (t) {
        var hrs = state.hours[t.i] != null ? state.hours[t.i] : t.def, f = FIT[t.fit];
        var total = hrs * state.people;
        t.hrs = hrs; t.lo = total * f.lo; t.hi = total * f.hi; t.mid = (t.lo + t.hi) / 2;
        return t;
      });
      var order = { high: 0, medium: 1, low: 2 };
      rows.sort(function (a, b) { return order[a.fit] - order[b.fit] || b.mid - a.mid; });
      return rows;
    }
    function render() {
      var t = teamObj(), h = progress(state.step);
      if (state.step === 1) {
        h += '<h2 class="xr-q" tabindex="-1">Which team are we looking at?</h2><p class="xr-sub">Pick one. You can run the X-Ray again for another team.</p><div class="xr-grid">';
        TEAMS.forEach(function (x) {
          h += '<button type="button" class="xr-opt" data-team="' + x.id + '"><strong>' + esc(x.name) + '</strong><span>' + esc(x.blurb) + '</span></button>';
        });
        h += '</div>';
      } else if (state.step === 2) {
        h += '<h2 class="xr-q" tabindex="-1">What eats the week on the ' + esc(t.name) + ' team?</h2><p class="xr-sub">Tap every task that takes real time. Pick at least one.</p><div class="xr-grid xr-tasks">';
        t.tasks.forEach(function (k, i) {
          var on = !!state.picked[i];
          h += '<button type="button" class="xr-opt xr-task' + (on ? ' is-on' : '') + '" data-task="' + i + '" aria-pressed="' + on + '"><strong>' + esc(k[0]) + '</strong></button>';
        });
        h += '</div><div class="xr-nav"><button type="button" class="btn btn-ghost" data-go="1">Back</button><button type="button" class="btn btn-primary" data-go="3"' + (selected().length ? '' : ' disabled') + '>Next</button></div>';
      } else if (state.step === 3) {
        h += '<h2 class="xr-q" tabindex="-1">How big is the job?</h2><p class="xr-sub">We filled in typical numbers. Change them to match your team.</p>';
        h += '<div class="xr-row"><label for="xr-people">People who do this work</label><div class="xr-stepper"><button type="button" aria-label="Fewer people" data-people="-1">&minus;</button><output id="xr-people">' + state.people + '</output><button type="button" aria-label="More people" data-people="1">+</button></div></div>';
        selected().forEach(function (x) {
          var v = state.hours[x.i] != null ? state.hours[x.i] : x.def;
          h += '<div class="xr-row"><label>' + esc(x.label) + '<small>Hours per person, per week</small></label><div class="xr-stepper"><button type="button" aria-label="Fewer hours for ' + esc(x.label) + '" data-hours="' + x.i + '" data-d="-1">&minus;</button><output>' + v + '</output><button type="button" aria-label="More hours for ' + esc(x.label) + '" data-hours="' + x.i + '" data-d="1">+</button></div></div>';
        });
        h += '<div class="xr-nav"><button type="button" class="btn btn-ghost" data-go="2">Back</button><button type="button" class="btn btn-primary" data-go="4">Show my AI map</button></div>';
      } else {
        var rows = results(), lo = 0, hi = 0;
        rows.forEach(function (r) { lo += r.lo; hi += r.hi; });
        h += '<h2 class="xr-q" tabindex="-1">Your AI opportunity map</h2>';
        h += '<div class="xr-hero"><p class="xr-big">' + fmt(lo) + ' to ' + fmt(hi) + ' <span>hours a week</span></p><p>could shift from people to AI on the ' + esc(t.name) + ' team, across ' + state.people + (state.people === 1 ? ' person' : ' people') + '. A rough range, not a promise.</p></div>';
        h += '<div class="xr-tablewrap" tabindex="0" role="region" aria-label="AI opportunity map table"><table class="xr-table"><thead><tr><th scope="col">Task</th><th scope="col">AI fit</th><th scope="col">Hours a week</th><th scope="col">How AI could help</th></tr></thead><tbody>';
        rows.forEach(function (r) {
          h += '<tr><th scope="row">' + esc(r.label) + '</th><td data-label="AI fit"><span class="xr-badge ' + FIT[r.fit].cls + '">' + FIT[r.fit].label + '</span></td><td data-label="Hours a week">' + fmt(r.lo) + ' to ' + fmt(r.hi) + '</td><td data-label="How AI could help">' + esc(r.how) + '</td></tr>';
        });
        h += '</tbody></table></div>';
        var first = rows[0];
        h += '<div class="xr-first"><p class="xr-tag">SUGGESTED FIRST PROJECT</p><h3>' + esc(first.label) + '</h3><p>' + esc(first.how) + ' A person reviews the output. Start small with a pilot group, set a measure up front, and expand once it works.</p><p class="xr-next">A good first step is an <a href="/services#assessments">AI Readiness Workshop</a> to confirm the scope, or a scoped <a href="/services#enablement">Workflow Automation Project</a> if the process is already clear.</p></div>';
        var watch = [], seen = {};
        rows.forEach(function (r) { if (r.watch && !seen[r.watch]) { seen[r.watch] = 1; watch.push(r.watch); } });
        watch.unshift('A person reviews what AI produces before it matters.');
        h += '<div class="xr-watch"><p class="xr-tag">PLAN FOR</p><ul>';
        watch.forEach(function (w) { h += '<li>' + esc(w) + '</li>'; });
        h += '</ul></div>';
        h += '<details class="xr-how"><summary>How this estimate works</summary><p>The hours come from you (or our typical defaults). We apply a share of that time AI could take on, based on the type of task: strong fit 40 to 70%, good fit 20 to 40%, light touch 5 to 15%. Those shares are our own planning assumptions. They are not a benchmark or a guarantee. A workshop replaces them with measured numbers for your team.</p></details>';
        var summary = 'Team: ' + t.name + '\nPeople: ' + state.people + '\nEstimate: ' + fmt(lo) + ' to ' + fmt(hi) + ' hours a week\n';
        rows.forEach(function (r) { summary += '- ' + r.label + ' (' + FIT[r.fit].label + ', ' + r.hrs + ' h/person/week): ' + fmt(r.lo) + ' to ' + fmt(r.hi) + ' h/week\n'; });
        h += '<form class="form xr-form" action="https://formspree.io/f/myejyonp" method="POST" data-ajax-form data-success="Thanks. We got your AI X-Ray results and will follow up with a short written plan and next steps."><p class="eyebrow">WANT THE FULL PLAN?</p><p class="xr-sub" style="margin:0">We will follow up with a short written plan and next steps. You will hear from a person, not a mailing list.</p>' +
          '<div style="display:flex;gap:14px;flex-wrap:wrap"><label style="flex:1 1 200px">Name<input type="text" name="name" required autocomplete="name"></label><label style="flex:1 1 200px">Work email<input type="email" name="email" required autocomplete="email"></label></div>' +
          '<label>Company <span class="opt">Optional</span><input type="text" name="company" autocomplete="organization"></label>' +
          '<input type="text" name="_gotcha" class="form-hp" tabindex="-1" autocomplete="off" aria-hidden="true"><input type="hidden" name="_subject" value="AI X-Ray plan request from thejoriegroup.com"><input type="hidden" name="message" value="' + esc(summary) + '">' +
          '<button type="submit" class="btn btn-primary" style="justify-content:center">Send me this plan</button><p class="form-status" data-form-status role="status" aria-live="polite"></p></form>';
        h += '<div class="xr-nav"><button type="button" class="btn btn-ghost" data-go="1" data-reset="1">Start over</button><a class="btn btn-ghost" href="/contact">Book a scoping call</a></div>';
        h += '<p class="xr-fine">Nothing you picked here left your browser unless you sent it with the form above.</p>';
      }
      xr.innerHTML = h;
      var q = xr.querySelector('.xr-q'); if (q && state.moved) { q.focus(); }
      if (state.moved) live.textContent = 'Step ' + state.step + ' of 4';
      bindForm();
    }
    function bindForm() {
      var f = xr.querySelector('[data-ajax-form]');
      if (f && window.__jgBindForm) window.__jgBindForm(f);
    }
    xr.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button') : null;
      if (!b || !xr.contains(b)) return;
      if (b.hasAttribute('data-team')) { state.team = b.getAttribute('data-team'); state.picked = {}; state.hours = {}; state.step = 2; state.moved = true; render(); return; }
      if (b.hasAttribute('data-task')) { var i = b.getAttribute('data-task'); state.picked[i] = !state.picked[i]; render(); var nb = xr.querySelector('[data-task="' + i + '"]'); if (nb) nb.focus(); return; }
      if (b.hasAttribute('data-people')) { state.people = Math.max(1, Math.min(500, state.people + Number(b.getAttribute('data-people')) * (state.people >= 20 ? 5 : 1))); render(); var pb = xr.querySelector('[data-people="' + b.getAttribute('data-people') + '"]'); if (pb) pb.focus(); return; }
      if (b.hasAttribute('data-hours')) { var k = b.getAttribute('data-hours'), cur = state.hours[k] != null ? state.hours[k] : teamObj().tasks[k][2]; state.hours[k] = Math.max(1, Math.min(40, cur + Number(b.getAttribute('data-d')))); render(); var hb = xr.querySelector('[data-hours="' + k + '"][data-d="' + b.getAttribute('data-d') + '"]'); if (hb) hb.focus(); return; }
      if (b.hasAttribute('data-go')) { if (b.hasAttribute('data-reset')) { state.team = null; state.picked = {}; state.hours = {}; } state.step = Number(b.getAttribute('data-go')); state.moved = true; render(); window.scrollTo({ top: xr.getBoundingClientRect().top + window.pageYOffset - 90, behavior: reduce ? 'auto' : 'smooth' }); }
    });
    render();
  }
})();
