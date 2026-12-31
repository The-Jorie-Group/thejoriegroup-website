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
  // ---------------------------------------------------------------
  // AI Readiness Check: seven areas, short questions with five answers
  // each, a level, a chart by area, and pre-written guidance. Runs in
  // the browser. Nothing is sent unless the visitor submits the form.
  // ---------------------------------------------------------------
  var rd = document.getElementById('readiness');
  if (rd) {
    var RD_LEVELS = ['Starting', 'Building', 'Working', 'Scaling', 'Leading'];
    var RD_LEVEL_TEXT = [
      'AI is mostly informal here. The best move is to agree on a few basics before adding more tools: who owns AI, what is allowed, and one use case worth trying.',
      'You have started, and the basics are not all in place yet. The quickest gains come from your two lowest areas below.',
      'Real foundations exist and a few use cases are moving. The work now is making them repeatable and measuring results.',
      'AI is working in several places. Focus on consistency, cost control, and moving what works into more teams.',
      'Your practices are mature. Keep reviewing, test your assumptions, and watch for new risks and cheaper ways to do the same work.'
    ];
    var RD_AREAS = [
      { name: 'Strategy and investment', blurb: 'Goals, leadership backing, and budget for AI',
        qs: [
          { q: 'How clear is your plan for AI?', a: ['There is no plan. AI comes up in conversation but nobody owns it.', 'Leaders agree AI matters. A plan is being discussed but is not written down.', 'A written plan names a few priorities and an owner.', 'The plan is tied to business goals, reviewed regularly, and guides spending.', 'AI is part of strategy and planning, and results feed back into decisions every quarter.'] },
          { q: 'How is money set aside for AI?', a: ['There is no budget. Costs show up as individual subscriptions.', 'Some spending is approved case by case, with no overall view.', 'A budget exists for a few approved projects, and costs are tracked.', 'The budget covers tools, data, training, and support, and is reviewed against results.', 'Spend is managed by cost per task and value delivered, and moves to what works.'] }
        ],
        g: { focus: { m: 'Nobody owns AI and money is spent piecemeal, so effort is scattered.', s: ['Name one executive owner for AI', 'Write a one-page plan with three priorities', 'Set a small, tracked budget for one pilot'] },
             build: { m: 'There is intent without a firm plan, so priorities can drift.', s: ['Tie each priority to a business goal', 'Agree how you will measure success', 'Review the plan every quarter'] },
             strong: { m: 'Your plan and budget are working. Keep tying spend to results.', s: ['Keep reviewing cost per task and value delivered'] } } },
      { name: 'Governance and security', blurb: 'Rules, risk, explainability, and compliance',
        qs: [
          { q: 'How are AI risks and rules handled today?', a: ['There are no written rules for AI. People use tools on their own.', 'Leaders know rules are needed and a draft AI policy is being written.', 'A basic AI policy exists and covers the main tools and types of data.', 'Risk tiers and human review rules are in place, and teams follow them.', 'AI risk is reviewed regularly and logged, with a named owner and steady improvement.'] },
          { q: 'How is data protected when people use AI, and when results are shared outside the company?', a: ['There is no guidance. People may paste anything into any tool and share output freely.', 'People are told to be careful, but nothing says what is off limits, and sharing with partners is ad hoc.', 'A written list says what data must never go into AI tools, and which tools are approved. Sharing with partners needs approval.', 'Access is limited by role, tools are vetted, activity is logged, and sharing follows agreed terms.', 'Data handling and third-party sharing are monitored and tested regularly, and incidents are rehearsed and reviewed.'] },
          { q: 'How well can people see how an AI result was produced, and what the tool can and cannot do?', a: ['Results arrive with no explanation, and nobody has said what the tool is good or bad at.', 'People know AI can be wrong, but nothing is written about what a tool is for or where it fails.', 'Key tools have short notes on purpose, limits, and how to check results.', 'Results can be traced to their inputs, and users get clear guidance and a way to give feedback.', 'Explanations and user guidance are standard, tested with users, and updated as tools change.'] },
          { q: 'How are laws, standards, and customer rules about AI tracked and met?', a: ['We have not looked into which rules apply to us.', 'Someone knows rules exist, but nothing is tracked.', 'We know the main rules that apply and have noted what we do about each.', 'Compliance is reviewed on a schedule, with evidence kept and staff trained.', 'Rules are monitored continuously, audits are routine, and the process improves every year.'] }
        ],
        g: { focus: { m: 'People are using AI without shared rules, so risk and quality depend on who is doing the work.', s: ['List the AI tools in use and who owns each', 'Write a one-page responsible-use policy', 'Name what a person must always review'] },
             build: { m: 'Basic rules exist but are not applied consistently or evidenced.', s: ['Add risk tiers (low, medium, high) and review rules for each', 'Start logging AI use and decisions', 'List the laws and customer rules that apply to you'] },
             strong: { m: 'Your governance is a strength. Keep it current as tools and rules change.', s: ['Test the rules regularly and rehearse an incident'] } } },
      { name: 'Data foundations', blurb: 'Quality, access, and ownership of your data',
        qs: [
          { q: 'How ready is the data AI would use?', a: ['We do not know what data we have or where it lives.', 'Key data is known, but it sits in several systems and quality is uneven.', 'Data for the first use cases is identified, cleaned, and has an owner.', 'Core data is organized, documented, and easy to reach in a controlled way.', 'Data is managed as an asset, with quality measures and clear ownership across the business.'] },
          { q: 'How easily can the right data reach the right people or tools?', a: ['It is mostly manual: exports, emails, and spreadsheets.', 'Some reports and exports are automated, but access is slow and inconsistent.', 'A few systems connect to each other, with approvals for access.', 'Standard, secure connections exist for most core data.', 'Data flows are automated, monitored, and reusable for new use cases.'] }
        ],
        g: { focus: { m: 'It is hard for AI to be useful or safe when data is scattered and unowned.', s: ['List the data your first use case needs', 'Name an owner for it', 'Fix the biggest quality problem in that data'] },
             build: { m: 'Data is known but not ready, so pilots will be slow to start.', s: ['Document the data and where it lives', 'Set access rules', 'Automate the one data feed a pilot needs'] },
             strong: { m: 'Your data is a strength. Keep measuring its quality.', s: ['Track data quality as a standing measure'] } } },
      { name: 'Use cases and workflows', blurb: 'Which work AI will do, and how it is redesigned',
        qs: [
          { q: 'How far along are your AI use cases?', a: ['There are no specific use cases. Ideas stay general.', 'Ideas have been collected but not ranked or checked.', 'A few use cases are ranked and approved, and one or two are being built or tested.', 'Several use cases are live, each with an owner and a measure.', 'A steady pipeline of use cases is proposed, tested, and retired based on results.'] },
          { q: 'How are workflows changed when AI is added?', a: ['AI is added on top of how work is done today.', 'Some people use AI on their own, and the process around it has not changed.', 'Pilot workflows were redesigned, with clear steps for what AI does and what people check.', 'Redesigned workflows are documented and used by whole teams.', 'Workflows are reviewed regularly for what AI should take over next, and roles are updated.'] },
          { q: 'How are the right AI tools or models chosen for each use case?', a: ['There is no process. Whatever tool is popular gets used.', 'Teams pick tools on their own, mostly by trying them, with no shared criteria.', 'Tools are chosen against the needs of each use case, such as data, accuracy, cost, and risk, and tested in a pilot.', 'Chosen tools are live and delivering value, and are reviewed against real results and user feedback.', 'There is a standard way to compare options, and better models are tried and adopted as they appear.'] },
          { q: 'How repeatable is the way you build and release AI solutions?', a: ['Each project is a one-off with no defined steps.', 'People agree a standard process is needed, and a basic version is being drafted.', 'A basic process is being tested on pilot projects.', 'A documented process is used across teams, from design and testing to release and monitoring.', 'The process is measured and improved, and new projects start quickly because the steps and tools are reusable.'] }
        ],
        g: { focus: { m: 'Ideas have not turned into work, so AI is not yet doing anything measurable.', s: ['Run one session to list and rank ideas', 'Pick one use case with a measure', 'Map how that work is done today'] },
             build: { m: 'A few use cases are moving without a shared method.', s: ['Score each use case on value, effort, and risk', 'Give each an owner and a measure', 'Redesign the workflow, not just add a tool'] },
             strong: { m: 'You have a working pipeline. Keep retiring what does not pay off.', s: ['Review each use case against its measure every quarter'] } } },
      { name: 'People and culture', blurb: 'Skills, trust, and change readiness',
        qs: [
          { q: 'How comfortable are people with AI at work?', a: ['Views are mixed to wary. Few people use it, and some are worried.', 'Some people experiment. Most are unsure what is allowed or expected.', 'Leaders have said what is welcome, and a group of early users shares tips.', 'Most people use approved AI tools, and questions get answered quickly.', 'People use AI with confidence, suggest new uses, and trust the review process.'] },
          { q: 'How are people trained and supported?', a: ['There is no training or support.', 'There are occasional demos or shared links.', 'A basic training session exists for the pilot group.', 'Training is role-based, each team has a champion, and there is a place to ask for help.', 'Learning is continuous and measured, and part of onboarding and performance conversations.'] },
          { q: 'Who has the skills and roles AI projects need?', a: ['Nobody is assigned to AI, and we have not listed the skills we would need.', 'We know skills are missing and are working out who to hire, train, or borrow.', 'A small group has relevant skills and is working on pilots, with gaps filled by partners.', 'A mixed team of business, technical, data, and risk people leads AI work across the company.', 'The team keeps learning, shares what it knows, and helps other departments adopt AI.'] }
        ],
        g: { focus: { m: 'People are unsure or worried, and nobody is helping them.', s: ['Say plainly what is allowed and what is not', 'Run one hands-on session with real tasks', 'Pick a champion on each team'] },
             build: { m: 'Interest is there, but support is thin.', s: ['Offer role-based training', 'Create one place to ask questions', 'Share wins and failures openly'] },
             strong: { m: 'Your people are ready. Keep learning built into how you work.', s: ['Add AI skills to onboarding'] } } },
      { name: 'Technology and integration', blurb: 'Systems AI must connect to, and how',
        qs: [
          { q: 'How connected are the systems AI needs?', a: ['Systems are separate, and some have no way to connect.', 'Some systems can connect, but nothing is set up.', 'Core systems for the first pilot have connections planned or built.', 'Standard integrations exist for most core systems, with security reviewed.', 'New AI tools connect quickly and safely through a managed integration layer.'] },
          { q: 'How is your technology environment prepared for AI?', a: ['It has not been considered. People use personal accounts.', 'Company accounts are used, but there is no plan for capacity, cost, or support.', 'An approved environment exists for pilots, with basic cost tracking.', 'A supported environment covers testing and production, with monitoring and cost controls.', 'The environment scales on demand, with automated monitoring and regular reviews.'] }
        ],
        g: { focus: { m: 'Tools run from personal accounts and systems do not connect, which limits what AI can do and how safely.', s: ['Move AI use to company accounts', 'Pick the one or two systems the first pilot needs', 'Check what connection options they offer'] },
             build: { m: 'Connections are planned but not standard.', s: ['Agree a standard way to connect systems', 'Review the security of each connection', 'Track capacity and cost'] },
             strong: { m: 'Your technology base is ready. Keep integrations simple and monitored.', s: ['Review integrations and costs on a schedule'] } } },
      { name: 'Vendors and models', blurb: 'Choosing, monitoring, and switching AI tools',
        qs: [
          { q: 'How are AI tools chosen and monitored?', a: ['Whoever finds a tool uses it. There is no review.', 'Some tools were reviewed, but there is no shared checklist.', 'A short checklist covers security, cost, and fit before a tool is approved.', 'Tools are reviewed regularly for results, cost, and risk, with a named owner.', 'Vendors and models are compared against alternatives, with a plan to switch if needed.'] },
          { q: 'How much do you rely on any one vendor or model?', a: ['We have not thought about it.', 'We know which tools matter most but have not looked at alternatives.', 'We know where we depend on one vendor and have noted the risk.', 'Critical workflows can move to another tool with limited effort.', 'Workflows are built so models and vendors can be swapped, and we test that regularly.'] }
        ],
        g: { focus: { m: 'Tools were picked one at a time with no shared checklist, so cost and lock-in are hard to see.', s: ['Inventory subscriptions and what each costs', 'Agree a short vendor checklist', 'Decide who can approve a new AI tool'] },
             build: { m: 'A checklist exists but there is no review cycle.', s: ['Review tools twice a year for results, cost, and risk', 'Note where one vendor is critical', 'Test a switch for one workflow'] },
             strong: { m: 'You manage vendors well. Keep comparing alternatives.', s: ['Re-test your ability to switch each year'] } } }
    ];
    function rdEsc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
    var RD_FLAT = [];
    RD_AREAS.forEach(function (ar, ai) { ar.qs.forEach(function (q, qi) { RD_FLAT.push({ area: ai, qi: qi, q: q }); }); });
    var rdState = { screen: 'intro', i: 0, ans: [], tab: 'guidance', form: false, moved: false };
    function rdAreaScore(ai) {
      var sum = 0, n = 0;
      RD_FLAT.forEach(function (f, k) { if (f.area === ai && rdState.ans[k]) { sum += rdState.ans[k]; n++; } });
      return n ? sum / n : 0;
    }
    function rdLabel(s) { return s < 2 ? 'f' : (s < 3.5 ? 'b' : 's'); }
    var RD_LABEL = { f: 'Focus now', b: 'Build next', s: 'Strong' };
    function rdLevel(avg) { var t = [1.8, 2.6, 3.4, 4.2], lv = 0; t.forEach(function (x) { if (avg >= x) lv++; }); return lv; }
    function rdResults() {
      var scores = RD_AREAS.map(function (a, i) { return { i: i, name: a.name, s: rdAreaScore(i) }; });
      var avg = scores.reduce(function (a, b) { return a + b.s; }, 0) / scores.length;
      var order = scores.slice().sort(function (a, b) { return a.s - b.s || a.i - b.i; });
      return { scores: scores, avg: avg, level: rdLevel(avg), focus: order.slice(0, 2) };
    }
    function rdProgress() {
      return '<div class="rd-prog" role="progressbar" aria-label="Progress through the check" aria-valuemin="0" aria-valuemax="' + RD_FLAT.length + '" aria-valuenow="' + rdState.i + '"><i style="width:' + Math.round(rdState.i / RD_FLAT.length * 100) + '%"></i></div>';
    }
    function rdSummaryText(r) {
      var t = 'AI Readiness Check\nOverall: ' + r.avg.toFixed(1) + ' / 5, level ' + (r.level + 1) + ' (' + RD_LEVELS[r.level] + ')\n';
      r.scores.forEach(function (x) { t += '- ' + x.name + ': ' + x.s.toFixed(1) + ' (' + RD_LABEL[rdLabel(x.s)] + ')\n'; });
      t += 'Focus areas: ' + r.focus.map(function (f) { return f.name; }).join(', ') + '\n';
      return t;
    }
    function rdRender() {
      var h = '', S = rdState;
      if (S.screen === 'intro') {
        h += '<div class="rd-card"><div class="rd-top"><span class="rd-pill">About ' + Math.round(RD_FLAT.length / 4) + ' minutes</span><span class="rd-pill">No sign-up</span></div>';
        h += '<h2 class="rd-q" tabindex="-1">Seven areas that decide whether AI sticks.</h2><p class="rd-sub">Each question describes five real situations. Pick the one that sounds most like your organization today. There are no right answers, only a starting point.</p><div class="rd-areas">';
        RD_AREAS.forEach(function (a, i) { h += '<div><b>' + (i + 1) + '</b><div><h3>' + rdEsc(a.name) + '</h3><p>' + rdEsc(a.blurb) + '</p></div></div>'; });
        h += '</div><div class="rd-nav"><button type="button" class="btn btn-primary" data-rd="start">Start the check</button><a class="btn btn-ghost" href="/assessment">Try the AI X-Ray instead</a></div>';
        h += '<p class="rd-fine">Answers are self-reported and stay in your browser unless you choose to send them. The result is a starting point for a conversation, not an audit, a benchmark, or a promise of results.</p></div>';
      } else if (S.screen === 'q') {
        var f = RD_FLAT[S.i], ar = RD_AREAS[f.area], sel = S.ans[S.i] || 0;
        h += '<div class="rd-card"><div class="rd-top"><span class="rd-pill">' + rdEsc(ar.name) + '</span><span class="rd-count">Question ' + (S.i + 1) + ' of ' + RD_FLAT.length + '</span></div>' + rdProgress();
        h += '<fieldset class="rd-fs"><legend class="rd-q" tabindex="-1">' + rdEsc(f.q.q) + '</legend><p class="rd-sub">Pick the description that sounds most like your organization right now.</p>';
        f.q.a.forEach(function (txt, k) {
          h += '<label class="rd-opt' + (sel === k + 1 ? ' sel' : '') + '"><input type="radio" name="rdq" value="' + (k + 1) + '"' + (sel === k + 1 ? ' checked' : '') + '><span class="dot"></span><span class="lv">' + RD_LEVELS[k] + '</span><span class="tx">' + rdEsc(txt) + '</span></label>';
        });
        h += '</fieldset><div class="rd-nav"><button type="button" class="btn btn-ghost" data-rd="back">Back</button><button type="button" class="btn btn-primary" data-rd="next"' + (sel ? '' : ' disabled') + '>' + (S.i === RD_FLAT.length - 1 ? 'See my results' : 'Next') + '</button></div></div>';
      } else {
        var r = rdResults(), lv = r.level;
        h += '<div class="rd-head"><p class="rd-tag">AI READINESS CHECK</p><h2 class="rd-h1" tabindex="-1">Your results</h2><p class="rd-hs">' + new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) + '</p>';
        h += '<div class="rd-level"><div class="rd-big">' + r.avg.toFixed(1) + '<span> / 5</span></div><div><span class="rd-badge">LEVEL ' + (lv + 1) + ': ' + RD_LEVELS[lv].toUpperCase() + '</span><p>' + RD_LEVEL_TEXT[lv] + '</p></div></div>';
        h += '<div class="rd-lvbar" aria-hidden="true"><div class="seg">';
        for (var k = 0; k < 5; k++) h += '<i' + (k <= lv ? ' class="on"' : '') + '></i>';
        h += '</div><span class="mk" style="left:calc(' + ((r.avg - 1) / 4 * 100).toFixed(1) + '% - 2px)"></span><div class="lb">';
        RD_LEVELS.forEach(function (n, k) { h += '<span>' + (k + 1) + ' ' + n + '</span>'; });
        h += '</div></div></div>';
        h += '<div class="rd-tabs" role="tablist"><button type="button" role="tab" aria-selected="' + (S.tab === 'guidance') + '" class="' + (S.tab === 'guidance' ? 'on' : '') + '" data-rd="tab-guidance">Guidance</button><button type="button" role="tab" aria-selected="' + (S.tab === 'answers') + '" class="' + (S.tab === 'answers' ? 'on' : '') + '" data-rd="tab-answers">Answer summary</button></div>';
        if (S.tab === 'guidance') {
          h += '<section class="rd-sec"><p class="eyebrow">YOUR SEVEN AREAS</p><h2>Where you are strong and where to focus</h2>';
          r.scores.forEach(function (x) {
            var lb = rdLabel(x.s);
            h += '<div class="rd-row"><span class="nm">' + rdEsc(x.name) + '</span><div class="br"><div class="band"><i></i><i></i><i></i></div><span class="mkr" style="left:calc(' + ((x.s - 1) / 4 * 100).toFixed(1) + '% - 2px)"></span></div><span class="sc">' + x.s.toFixed(1) + '</span><span class="st ' + lb + '">' + RD_LABEL[lb] + '</span></div>';
          });
          h += '<div class="rd-legend"><span><i style="background:#042130"></i>Focus now (under 2.0)</span><span><i style="background:#249edc"></i>Build next</span><span><i style="background:#bfe3f6"></i>Strong (3.5 and up)</span></div></section>';
          h += '<section class="rd-sec"><p class="eyebrow">YOUR TWO LOWEST AREAS</p><h2>Start here</h2><div class="rd-focus">';
          r.focus.forEach(function (x) {
            var lb = rdLabel(x.s), g = RD_AREAS[x.i].g[lb === 'f' ? 'focus' : (lb === 'b' ? 'build' : 'strong')];
            h += '<div><div class="h"><b>' + rdEsc(x.name) + '</b><span class="st ' + lb + '">' + RD_LABEL[lb] + '</span></div><div class="bd"><h3>What it means</h3><p>' + rdEsc(g.m) + '</p><h3>First steps</h3><ul>';
            g.s.forEach(function (st) { h += '<li>' + rdEsc(st) + '</li>'; });
            h += '</ul></div></div>';
          });
          h += '</div></section>';
          h += '<section class="rd-sec"><p class="eyebrow">A SUGGESTED ROADMAP</p><h2>90 days, 6 months, 12 months</h2><div class="rd-road"><div><h3>First 90 days</h3><p>The first steps for your two lowest areas, plus one pilot with a measure and a person reviewing the output.</p></div><div><h3>By 6 months</h3><p>Expand the pilot, connect the data it needs, and train the wider team.</p></div><div><h3>By 12 months</h3><p>Scale what worked, review vendors, and report results against your measures.</p></div></div></section>';
        } else {
          h += '<section class="rd-sec"><p class="eyebrow">YOUR ANSWERS</p><h2>What you told us</h2><div class="rd-tw"><table class="rd-tbl"><thead><tr><th scope="col">Area</th><th scope="col">Question</th><th scope="col">Your answer</th></tr></thead><tbody>';
          RD_FLAT.forEach(function (f, k) { var a = S.ans[k]; h += '<tr><th scope="row">' + rdEsc(RD_AREAS[f.area].name) + '</th><td>' + rdEsc(f.q.q) + '</td><td><span class="lvl">' + RD_LEVELS[a - 1] + '</span>' + rdEsc(f.q.a[a - 1]) + '</td></tr>'; });
          h += '</tbody></table></div></section>';
        }
        h += '<div class="rd-acts"><button type="button" class="btn btn-primary" data-rd="plan">Send me this plan</button><button type="button" class="btn btn-ghost" data-rd="print">Download the summary (PDF)</button><button type="button" class="btn btn-ghost" data-rd="csv">Download answers (CSV)</button><a class="btn rd-book" href="/contact">Book a scoping call</a></div>';
        if (S.form) {
          h += '<form class="form rd-form" action="https://formspree.io/f/myejyonp" method="POST" data-ajax-form data-success="Thanks. We got your AI Readiness Check results and will follow up with a short written plan and next steps."><p class="eyebrow">WANT THE FULL PLAN?</p><p class="rd-sub" style="margin:0">We will follow up with a short written plan and next steps. You will hear from a person, not a mailing list.</p><div style="display:flex;gap:14px;flex-wrap:wrap"><label style="flex:1 1 200px">Name<input type="text" name="name" required autocomplete="name"></label><label style="flex:1 1 200px">Work email<input type="email" name="email" required autocomplete="email"></label></div><label>Company <span class="opt">Optional</span><input type="text" name="company" autocomplete="organization"></label><input type="text" name="_gotcha" class="form-hp" tabindex="-1" autocomplete="off" aria-hidden="true"><input type="hidden" name="_subject" value="AI Readiness Check plan request from thejoriegroup.com"><input type="hidden" name="message" value="' + rdEsc(rdSummaryText(r)) + '"><button type="submit" class="btn btn-primary" style="justify-content:center">Send</button><p class="form-status" data-form-status role="status" aria-live="polite"></p></form>';
        }
        h += '<div class="rd-more"><button type="button" class="btn btn-ghost" data-rd="restart">Start over</button><a class="btn btn-ghost" href="/assessment">Try the AI X-Ray</a></div>';
        h += '<p class="rd-fine">Self-reported results, shown for discussion. This is not an audit, a benchmark against other organizations, or a prediction of outcomes. A readiness workshop turns it into measured findings for your team.</p>';
      }
      rd.innerHTML = h;
      rd.className = 'rdy rd-s-' + rdState.screen;
      var tgt = rd.querySelector('.rd-q, .rd-h1');
      if (tgt && rdState.moved) tgt.focus();
      if (rdState.moved) rdLive.textContent = rdState.screen === 'q' ? 'Question ' + (rdState.i + 1) + ' of ' + RD_FLAT.length : (rdState.screen === 'results' ? 'Results ready' : '');
      var fm = rd.querySelector('[data-ajax-form]'); if (fm && window.__jgBindForm) window.__jgBindForm(fm);
    }
    function rdTop() { window.scrollTo({ top: rd.getBoundingClientRect().top + window.pageYOffset - 90, behavior: reduce ? 'auto' : 'smooth' }); }
    function rdCsv() {
      var rows = [['Area', 'Question', 'Level', 'Score', 'Answer']];
      RD_FLAT.forEach(function (f, k) { var a = rdState.ans[k]; rows.push([RD_AREAS[f.area].name, f.q.q, RD_LEVELS[a - 1], a, f.q.a[a - 1]]); });
      var csv = rows.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n');
      var blob = new Blob([csv], { type: 'text/csv' }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'ai-readiness-check-answers.csv'; document.body.appendChild(a); a.click(); document.body.removeChild(a);
    }
    var rdLive = document.createElement('div'); rdLive.className = 'xr-live'; rdLive.setAttribute('aria-live', 'polite'); rdLive.setAttribute('role', 'status'); rd.parentNode.insertBefore(rdLive, rd);
    rd.addEventListener('change', function (e) {
      if (e.target && e.target.name === 'rdq') { rdState.ans[rdState.i] = Number(e.target.value); rdRender(); var inp = rd.querySelector('input[name="rdq"]:checked'); if (inp) inp.focus(); }
    });
    rd.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button') : null;
      if (!b || !rd.contains(b)) return;
      var act = b.getAttribute('data-rd'); if (!act) return;
      rdState.moved = true;
      if (act === 'start') { rdState.screen = 'q'; rdState.i = 0; rdRender(); rdTop(); }
      else if (act === 'next') { if (!rdState.ans[rdState.i]) return; if (rdState.i < RD_FLAT.length - 1) { rdState.i++; rdRender(); } else { rdState.screen = 'results'; rdState.tab = 'guidance'; rdRender(); } rdTop(); }
      else if (act === 'back') { if (rdState.i > 0) { rdState.i--; rdRender(); } else { rdState.screen = 'intro'; rdRender(); } rdTop(); }
      else if (act === 'tab-guidance' || act === 'tab-answers') { rdState.tab = act === 'tab-answers' ? 'answers' : 'guidance'; rdState.moved = false; rdRender(); }
      else if (act === 'plan') { rdState.form = true; rdState.moved = false; rdRender(); var fm = rd.querySelector('.rd-form'); if (fm) { fm.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); var fi = fm.querySelector('input[name="name"]'); if (fi) fi.focus(); } }
      else if (act === 'print') { window.print(); }
      else if (act === 'csv') { rdCsv(); }
      else if (act === 'restart') { rdState = { screen: 'intro', i: 0, ans: [], tab: 'guidance', form: false, moved: true }; rdRender(); rdTop(); }
    });
    rdRender();
  }
})();
