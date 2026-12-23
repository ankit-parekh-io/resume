/* FDE Engineer view: Selected work as field reports, the product system as a
   build → ship → observe loop, What I do as stops on the story's route, and
   Approach as friction → response. Every fact here is already stated elsewhere on
   the page. The original cards and system map stay in the DOM for the other
   views, for print and for visitors without scripting. */
(() => {
  'use strict';
  const root = document.documentElement;
  const selected = document.getElementById('selected');
  const originals = selected?.querySelector('.stories');
  if (!originals) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const canObserve = 'IntersectionObserver' in window;
  const icon = (id, size = 18) => `<svg class="ic" width="${size}" height="${size}" aria-hidden="true"><use href="#${id}"></use></svg>`;

  /* ---------- Field reports ---------- */
  // 29 × 19 = 551 lookup calls; the 8 × 5 block in the middle is the 40 kept.
  const COLS = 29, ROWS = 19;
  const kept = (c, r) => c >= 10 && c < 18 && r >= 7 && r < 12;
  const dots = keep => {
    let d = '';
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      if (kept(c, r) === keep) d += `M${c * 10 + 2} ${r * 10 + 2}h6v6h-6z`;
    }
    return d;
  };

  const reports = [
    {
      id: 'agent', kind: 'AI agent', name: 'AI multi-agent assistant',
      title: 'An in-app agent that plans first and asks before it acts',
      route: [
        ['Discovery', 'Worked directly with customers on their supplier onboarding, product catalog mapping and SKU validation pain points.'],
        ['Build', 'Led end to end, from the Angular client to the NestJS service. It answers with citations and runs multi-step workflows only after the user approves.'],
        ['Rollout', 'Delivered as a paid production feature, now live with 11 customer organizations.'],
        ['Stay &amp; improve', 'Built evaluation harnesses and release gates for controlled production deployment.']
      ],
      demo: `
        <div class="fw-panel" data-state="3">
          <p class="fw-panel-head"><span><i class="fw-live" aria-hidden="true"></i>AI multi-agent assistant</span><small>Plan · 3 steps</small></p>
          <ol class="fw-plan">
            <li><i>${icon('i-circle-check', 18)}</i>Find the matching SKUs<em>Read</em></li>
            <li><i>${icon('i-circle-check', 18)}</i>Draft the new titles<em>Read</em></li>
            <li class="fw-write"><i>${icon('i-shield-check', 18)}</i>Apply the changes<em>Write</em></li>
          </ol>
          <div class="fw-act"><button type="button" class="fw-btn" data-approve>Approve</button><p role="status"></p></div>
        </div>
        <p class="fw-cap">Illustration · you are the approver</p>`,
      proof: [['11', 'customer organizations live'], ['Every run', 'audited'], ['Eval-gated', 'releases']]
    },
    {
      id: 'mapping', kind: 'AI workflow', name: 'AI-assisted mapping',
      title: 'Customer-driven AI mapping and SKU data completion',
      route: [
        ['Discovery', 'Worked directly with enterprise customers to discover their onboarding bottlenecks.'],
        ['Build', 'Personally designed and implemented AI-assisted product catalog mapping and missing-SKU-attribute suggestions against distributor-defined validation rules.'],
        ['Stay &amp; improve', 'Demonstrated these workflows to customers, incorporated feedback and troubleshot customer-specific issues.']
      ],
      demo: `
        <div class="fw-panel fw-mapping">
          <p class="fw-panel-head"><span>${icon('i-route', 16)}Field mapping</span><small>Supplier → Retailer</small></p>
          <ul class="fw-map">
            ${[['prod_name', 'Product title'], ['clr', 'Color'], ['wt_kg', 'Weight (kg)']].map(([a, b], i) =>
              `<li style="--i:${i}"><code>${a}</code><span class="fw-wire" aria-hidden="true"><i></i></span><b>${b}</b><em>Suggested</em></li>`).join('')}
          </ul>
          <div class="fw-act"><button type="button" class="fw-btn" data-accept>Review and accept all</button><p role="status"></p></div>
        </div>
        <p class="fw-cap">Illustration · you are the reviewer</p>`,
      proof: [['2', 'apps'], ['Review', 'step'], ['Bulk', 'accept']]
    },
    {
      id: 'freeze', kind: 'Performance', name: 'Removing a UI freeze',
      title: 'A multi-minute freeze, removed',
      route: [
        ['Discovery', 'A multi-minute UI freeze in an AG Grid Enterprise workflow.'],
        ['Diagnosis', 'About 551 lookup calls per screen, when a user can actually see 40 rows.'],
        ['Build', 'Scoped the lookups to the visible rows, and the freeze was gone.']
      ],
      demo: `
        <div class="fw-panel fw-lookups" data-phase="after">
          <p class="fw-panel-head"><span>${icon('i-activity', 16)}Lookup calls per screen</span></p>
          <div class="fw-count"><strong aria-hidden="true">40</strong>
            <div class="fw-toggle" role="group" aria-label="Lookup calls per screen">
              <button type="button" data-phase="before" aria-pressed="false">Before<span class="fw-sr">: about 551 calls</span></button>
              <button type="button" data-phase="after" aria-pressed="true">After<span class="fw-sr">: 40 calls</span></button>
            </div>
          </div>
          <svg class="fw-dots" viewBox="0 0 290 190" aria-hidden="true">
            <path class="fw-dropped" d="${dots(false)}"/><path class="fw-kept" d="${dots(true)}"/>
            <rect class="fw-window" x="97" y="67" width="86" height="56" rx="5"/>
          </svg>
          <p class="fw-key">One square is one lookup call. The frame is what the user can see.</p>
        </div>
        <p class="fw-cap">Real numbers</p>`,
      proof: [['92.7%', 'fewer lookup operations'], ['~551 → 40', 'lookup calls'], ['AG Grid', 'Enterprise']]
    }
  ];

  const list = document.createElement('div');
  list.className = 'fw-list';
  list.innerHTML = reports.map((r, i) => `
    <article class="fw-card fw-${r.id}" aria-labelledby="fw-title-${r.id}">
      <div class="fw-copy">
        <p class="fw-file"><b>0${i + 1}</b><span>Field report</span><span>Bluemeteor · ${r.kind}</span></p>
        <h3 id="fw-title-${r.id}">${r.title}</h3>
        <p class="fw-name">${r.name}</p>
        <ol class="fw-route">${r.route.map(([stop, text]) => `<li><strong>${stop}</strong><p>${text}</p></li>`).join('')}</ol>
      </div>
      <div class="fw-demo">${r.demo}</div>
      <ul class="fw-proof">${r.proof.map(([a, b]) => `<li><strong>${a}</strong> <span>${b}</span></li>`).join('')}</ul>
    </article>`).join('');
  originals.after(list);
  const cards = [...list.children];
  const starts = new Map();

  // 01: the run stops at the write step until the visitor approves it.
  {
    const panel = list.querySelector('.fw-agent .fw-panel');
    const button = panel.querySelector('[data-approve]');
    const status = panel.querySelector('[role=status]');
    const steps = [...panel.querySelectorAll('.fw-plan li')];
    let timers = [];
    const set = state => {
      panel.dataset.state = state;
      steps.forEach((li, i) => {
        li.classList.toggle('is-done', state > i + 1 || state === 4);
        li.classList.toggle('is-now', state === i + 1);
      });
      steps[2].querySelector('em').textContent = state === 4 ? 'Write · approved' : 'Write · needs approval';
      button.textContent = state === 4 ? 'Run again' : 'Approve';
      button.setAttribute('aria-disabled', String(state < 3));
      status.textContent = state === 4 ? 'Applied. Logged to the audit ledger.'
        : state === 3 ? 'Paused. Nothing is written until you approve.' : 'Working through the read steps.';
    };
    const run = () => {
      timers.forEach(clearTimeout);
      if (reduced.matches) { set(3); return; }
      set(1);
      timers = [setTimeout(set, 1100, 2), setTimeout(set, 2200, 3)];
    };
    button.addEventListener('click', () => {
      const state = +panel.dataset.state;
      if (state === 3) set(4);
      else if (state === 4) run();
    });
    set(3);
    starts.set(cards[0], run);
  }

  // 02: suggestions wait for one review, then accept in bulk.
  {
    const panel = list.querySelector('.fw-mapping');
    const button = panel.querySelector('[data-accept]');
    const status = panel.querySelector('[role=status]');
    const set = accepted => {
      panel.classList.toggle('is-accepted', accepted);
      panel.querySelectorAll('.fw-map em').forEach(em => { em.textContent = accepted ? 'Accepted' : 'Suggested'; });
      button.textContent = accepted ? 'Start over' : 'Review and accept all';
      status.textContent = accepted ? '3 mappings accepted.' : '3 suggestions to review.';
    };
    button.addEventListener('click', () => set(!panel.classList.contains('is-accepted')));
    set(false);
  }

  // 03: every lookup call, before and after scoping to the visible rows.
  {
    const panel = list.querySelector('.fw-lookups');
    const number = panel.querySelector('.fw-count strong');
    const buttons = [...panel.querySelectorAll('.fw-toggle button')];
    let frame = 0, timer = 0, value = 40;
    const label = n => { value = n; number.textContent = n === 551 ? '~551' : String(n); };
    const set = phase => {
      panel.dataset.phase = phase;
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.phase === phase)));
      cancelAnimationFrame(frame);
      const from = value, to = phase === 'before' ? 551 : 40;
      if (reduced.matches || from === to) { label(to); return; }
      const start = performance.now();
      const tick = now => {
        const k = Math.min(1, Math.max(0, (now - start) / 900));
        label(Math.round(from + (to - from) * (1 - (1 - k) ** 3)));
        if (k < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };
    buttons.forEach(b => b.addEventListener('click', () => { clearTimeout(timer); set(b.dataset.phase); }));
    starts.set(cards[2], () => {
      if (reduced.matches) return;
      cancelAnimationFrame(frame);
      label(551);
      set('before');
      timer = setTimeout(set, 1500, 'after');
    });
  }

  /* ---------- Product system loop ---------- */
  const stops = [
    { phase: 'Build', icon: 'i-code-xml', title: 'Full Stack Engineering', tags: ['React', 'Node.js', 'FastAPI'], cue: 'UI · API · DB',
      text: 'React renders the interface, Node.js routes requests and FastAPI runs the service logic.',
      scene: `
        <g class="fl-box"><rect x="14" y="44" width="96" height="92" rx="8"/><path d="M14 64h96"/><circle cx="25" cy="54" r="2.5"/><circle cx="34" cy="54" r="2.5"/></g>
        <g class="fl-fill"><rect class="fl-grow" x="26" y="76" width="72" height="9" rx="3"/><rect class="fl-grow" style="--d:2.5s" x="26" y="93" width="54" height="9" rx="3"/><rect class="fl-grow" style="--d:2.7s" x="26" y="110" width="64" height="9" rx="3"/></g>
        <g class="fl-box"><rect x="156" y="62" width="68" height="56" rx="8"/><path d="m180 81-9 9 9 9m20-18 9 9-9 9"/></g>
        <g class="fl-box"><path d="M274 66v48c0 7 14 12 32 12s32-5 32-12V66"/><ellipse cx="306" cy="66" rx="32" ry="12"/><path d="M274 90c0 7 14 12 32 12s32-5 32-12"/></g>
        <path class="fl-wire" d="M110 90h46M224 90h50"/>
        <circle class="fl-packet fl-roundtrip" cx="110" cy="90" r="6"/>
        <text x="62" y="160">UI</text><text x="190" y="160">API</text><text x="306" y="160">DB</text>` },
    { phase: 'Build', icon: 'i-bot', title: 'AI Agents & RAG', tags: ['LangGraph', 'Azure AI Foundry', 'Vector DBs'], cue: 'Plan · Tool · Memory',
      text: 'An agent retrieves relevant passages before choosing a tool or drafting an answer.',
      scene: `
        ${[28, 74, 120].map((y, i) => `<g class="fl-box fl-in" style="--d:${i * .18}s"><rect x="14" y="${y}" width="78" height="34" rx="5"/><path d="M24 ${y + 12}h58M24 ${y + 22}h38"/></g>`).join('')}
        <path class="fl-wire fl-hot fl-draw" pathLength="1" style="--d:.8s" d="M92 45C124 45 122 90 150 90"/>
        <path class="fl-wire fl-hot fl-draw" pathLength="1" style="--d:1s" d="M92 137C124 137 122 90 150 90"/>
        <path class="fl-wire" d="M92 91h58"/>
        <g class="fl-core fl-pulse"><circle cx="180" cy="90" r="30"/><use href="#i-bot" x="164" y="74" width="32" height="32"/></g>
        <path class="fl-wire fl-hot fl-draw" pathLength="1" style="--d:1.8s" d="M204 72 256 48"/>
        <path class="fl-wire fl-hot fl-draw" pathLength="1" style="--d:2.4s" d="M204 108 256 132"/>
        <g class="fl-box fl-in" style="--d:2s"><rect x="256" y="28" width="88" height="40" rx="6"/></g><text class="fl-in" style="--d:2s" x="300" y="53">Tool</text>
        <g class="fl-box fl-in" style="--d:2.6s"><rect x="256" y="112" width="88" height="40" rx="6"/></g><text class="fl-in" style="--d:2.6s" x="300" y="137">Answer</text>
        <text x="53" y="176">Passages</text><text x="180" y="146">Agent</text>` },
    { phase: 'Ship', icon: 'i-cloud', title: 'Cloud Infrastructure', tags: ['Azure', 'AWS', 'SQS'], cue: 'Async messaging',
      text: 'A queue lets workers process requests in the background and retry failed jobs.',
      scene: `
        <g class="fl-box"><rect x="14" y="66" width="196" height="48" rx="8"/><path d="M63 66v48M112 66v48M161 66v48"/></g>
        <g class="fl-fill">${[0, 1, 2].map(i => `<rect class="fl-queue" style="--d:${i * .2}s" x="${72 + i * 49}" y="76" width="31" height="28" rx="5"/>`).join('')}</g>
        <path class="fl-wire" d="M210 90h54"/>
        <g class="fl-core fl-pulse"><rect x="264" y="60" width="78" height="60" rx="10"/><path d="m288 90 10 10 20-20"/></g>
        <path class="fl-wire fl-hot fl-draw" pathLength="1" style="--d:1.5s" d="M303 60C303 14 186 14 186 62"/>
        <circle class="fl-packet fl-job" cx="264" cy="90" r="6"/>
        <text x="112" y="140">Queue</text><text x="303" y="146">Worker</text><text class="fl-in" style="--d:1.7s" x="244" y="18">Retry</text>` },
    { phase: 'Observe', icon: 'i-activity', title: 'Data & Observability', tags: ['PostgreSQL', 'LangSmith', 'Langfuse'], cue: 'Traces',
      text: 'Traces connect each request to its retrieval steps, model calls and tool results.',
      scene: `
        <path class="fl-wire" d="M128 24v136M200 24v136M272 24v136M344 24v136"/>
        ${[['Request', 128, 216, 0], ['Retrieval', 140, 62, .6], ['Model call', 206, 84, 1.2], ['Tool result', 294, 44, 1.8]].map(([name, x, w, d], i) =>
          `<text class="fl-row" x="14" y="${46 + i * 34}">${name}</text><rect class="fl-bar fl-grow${i ? '' : ' fl-bar-main'}" style="--d:${d}s" x="${x}" y="${34 + i * 34}" width="${w}" height="17" rx="4"/>`).join('')}` }
  ];

  const loop = document.createElement('figure');
  loop.className = 'fde-loop';
  loop.setAttribute('aria-label', 'Product system: build, ship, observe');
  loop.dataset.play = 'paused';
  loop.innerHTML = `
    <div class="fl-head"><p><strong>Product system</strong><span>Build, ship, observe, then go round again.</span></p>
      <button type="button" class="fl-play"></button></div>
    <div class="fl-rail">
      ${stops.map((s, i) => `<span class="fl-seg" style="--i:${i}" aria-hidden="true"><i></i></span>`).join('')}
      ${stops.map((s, i) => `<button type="button" class="fl-stop" aria-pressed="false" data-stop="${i}">
        <span class="fl-phase">${s.phase}</span><span class="fl-node">${icon(s.icon, 22)}</span><span class="fl-name">${s.title.replace('&', '&amp;')}</span></button>`).join('')}
      <span class="fl-back" aria-hidden="true">Back to build</span>
    </div>
    <div class="fl-panels">
      ${stops.map((s, i) => `<div class="fl-panel" data-panel="${i}">
        <svg class="fl-scene" viewBox="0 0 360 184" aria-hidden="true">${s.scene}</svg>
        <div class="fl-text"><p class="fl-kicker">${s.phase} · ${s.cue}</p><p class="fl-title">${s.title.replace('&', '&amp;')}</p><p>${s.text}</p>
          <ul>${s.tags.map(t => `<li>${t}</li>`).join('')}</ul></div>
      </div>`).join('')}
    </div>`;
  const stopButtons = [...loop.querySelectorAll('.fl-stop')];
  const panels = [...loop.querySelectorAll('.fl-panel')];
  const segments = [...loop.querySelectorAll('.fl-seg')];
  const play = loop.querySelector('.fl-play');
  let current = 0;

  function show(index) {
    current = index;
    stopButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
    panels.forEach((p, i) => p.classList.toggle('is-active', i === index));
    segments.forEach((s, i) => {
      s.classList.toggle('is-active', i === index);
      s.classList.toggle('is-past', i < index);
    });
  }
  function setPlay(on) {
    loop.dataset.play = on ? 'playing' : 'paused';
    play.innerHTML = `<svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><path d="${on ? 'M2 1h3.5v12H2zM8.5 1H12v12H8.5z' : 'M3 1l9 6-9 6z'}"/></svg>${on ? 'Pause' : 'Play'}`;
  }
  // The travelling signal is the clock: when it reaches a stop, that stop opens.
  loop.addEventListener('animationend', event => {
    if (event.animationName.startsWith('fl-travel') && loop.dataset.play === 'playing') show((current + 1) % stops.length);
  });
  stopButtons.forEach((b, i) => b.addEventListener('click', () => { setPlay(false); show(i); }));
  play.addEventListener('click', () => setPlay(loop.dataset.play !== 'playing'));
  show(0);
  setPlay(false);

  /* ---------- What I do: which skill comes out at which stop ---------- */
  const kit = document.createElement('ol');
  kit.className = 'fw-kit';
  kit.innerHTML = [
    ['Diagnosis', [['i-table', 'Data-dense screens', 'Fast at scale']]],
    ['Build', [
      ['i-bot', 'Agent architecture', 'Planners, policy, approvals', 'Main focus'],
      ['i-layout-dashboard', 'Enterprise frontend', 'Large Angular apps'],
      ['i-radio', 'Streaming AI UX', 'Cited answers']]],
    ['Rollout', [
      ['i-flask-conical', 'Evals and release gates', 'Checks before rollout'],
      ['i-users', 'Technical leadership', 'Release coordination']]]
  ].map(([stop, tools]) => `
    <li class="fw-stop" style="--n:${tools.length}"><h3>${stop}</h3>
      <ul>${tools.map(([ic, name, text, tag], i) => `<li class="fw-tool${tag ? ' fw-main' : ''}" style="--i:${i}">
        <span class="fw-tool-icon">${icon(ic, 24)}</span><strong>${name}</strong><span>${text}</span>${tag ? `<em>${tag}</em>` : ''}</li>`).join('')}</ul></li>`).join('');
  document.querySelector('#focus .w-feat')?.after(kit);

  /* ---------- Approach: the friction on a note, the response beside it ---------- */
  const creed = document.createElement('div');
  creed.className = 'fw-creed';
  creed.innerHTML = `
    <p class="fw-creed-line">The interface is part of <em>the reasoning loop.</em></p>
    <div class="fw-creed-head" aria-hidden="true"><span>The friction</span><span>My response</span></div>
    <ul>${[
      ['A bolt-on chat widget', 'i-layers', 'AI as a system layer', 'Wired into navigation, state and contracts.'],
      ['A UI that only displays', 'i-refresh-cw', 'Frontend in the decision loop', 'Context and outcomes feed back into planning.'],
      ['An agent that only answers', 'i-zap', 'Execution, not only answers', 'APIs and workflows, with retries and guardrails.'],
      ['Cross-team change', 'i-drafting-compass', 'Architecture-first delivery', 'Clear boundaries and long-term ownership.']
    ].map(([friction, ic, name, text], i) => `<li style="--r:${[-2.2, 1.6, -1.2, 2][i]}deg">
      <p class="fw-note">${friction}</p><span class="fw-pull" aria-hidden="true"><i></i></span>
      <div class="fw-answer"><span>${icon(ic, 22)}</span><p><strong>${name}</strong>${text}</p></div></li>`).join('')}</ul>`;
  document.querySelector('#approach .a-quote')?.after(creed);

  /* ---------- View switching and scroll triggers ---------- */
  const seen = canObserve ? new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('is-in');
    seen.unobserve(entry.target);
  }), { rootMargin: '0px 0px -18% 0px' }) : null;
  const demos = canObserve ? new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    demos.unobserve(entry.target);
    const card = entry.target.closest('.fw-card');
    card.classList.add('is-running');
    starts.get(card)?.();
  }), { threshold: .45 }) : null;
  // Off screen, the loop holds its place instead of running unseen.
  const visible = canObserve ? new IntersectionObserver(entries => {
    loop.classList.toggle('is-live', entries[entries.length - 1].isIntersecting);
  }, { threshold: .3 }) : null;

  function sync() {
    const on = root.dataset.profileView === 'detailed';
    [seen, demos, visible].forEach(o => o?.disconnect());
    root.classList.toggle('fw-ready', on);
    if (!on) { loop.remove(); return; }
    if (selected.nextElementSibling !== loop) selected.after(loop);
    const animate = canObserve && !reduced.matches;
    [list, kit, creed].forEach(el => el.classList.toggle('is-animated', animate));
    play.hidden = !animate;
    setPlay(animate);
    if (!animate) return;
    [...list.querySelectorAll('.fw-card, .fw-route li'), ...kit.children, ...creed.querySelectorAll('li')].forEach(el => seen.observe(el));
    cards.forEach(card => { if (!card.classList.contains('is-running')) demos.observe(card.querySelector('.fw-panel')); });
    visible.observe(loop);
  }
  document.addEventListener('portfolio:viewchange', sync);
  reduced.addEventListener('change', sync);
  sync();
})();
