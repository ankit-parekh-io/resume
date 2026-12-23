/* Frontend Architect view: the page as an architect's drawing set. One product
   screen is drawn, taken apart into its layers and put back together; the work
   becomes decision records, What I do a floor plan, Approach the pillars under
   one beam, Experience a building that gains a floor per role, and Skills a
   field (js/architect-skills.js). Names, dates, counts and results are read from, or already
   stated in, the original sections. Those stay in the DOM for the other views,
   for print and for visitors without scripting. */
(() => {
  'use strict';
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const intro = $('.profile-intro');
  const ids = ['selected', 'focus', 'approach', 'work', 'stack', 'courses', 'education', 'contact'];
  const at = Object.fromEntries(ids.map(id => [id, document.getElementById(id)]));
  if (!intro || ids.some(id => !at[id])) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const text = (el, s) => (s ? el && $(s, el) : el)?.textContent.replace(/\s+/g, ' ').trim() || '';
  const safe = v => v.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const icon = (id, size = 18) => `<svg class="ic" width="${size}" height="${size}" aria-hidden="true"><use href="#${id}"></use></svg>`;
  const make = (tag, cls, html) => { const el = document.createElement(tag); el.className = cls; el.innerHTML = html; return el; };
  const isOn = () => root.dataset.profileView === 'cozy';
  let built = false, watcher = null, story, tower, frame = 0;
  const drawn = [];

  /* ---------- One screen, drawn four ways ---------- */
  const box = (x, y, w, h, cls = '', r = 4) => `<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" pathLength="1"/>`;
  const line = (d, cls = '') => `<path class="${cls}" d="${d}" pathLength="1"/>`;
  const label = (x, y, s, cls = '') => `<text class="${cls}" x="${x}" y="${y}">${s}</text>`;
  const rows = [...Array(7)].map((_, r) => 82 + r * 32);
  const screen = `
    ${box(1, 1, 518, 328, 'arc-fill', 10)}${line('M1 38H519')}
    ${box(16, 13, 64, 12, 'arc-soft')}${box(436, 13, 68, 12, 'arc-soft')}
    ${line('M92 38V329')}${[0, 1, 2, 3, 4].map(i => box(16, 58 + i * 28, i === 1 ? 62 : 50, 10, i === 1 ? 'arc-hot' : 'arc-soft')).join('')}
    ${box(106, 52, 250, 262)}${rows.map(y => line(`M106 ${y}H356`)).join('')}${[166, 230, 294].map(x => line(`M${x} 52V314`)).join('')}
    ${rows.slice(0, 6).map((y, r) => [116, 176, 240, 304].map((x, c) => box(x, y + 12, 24 + (r * 7 + c * 11) % 18, 7, c === 3 && r < 3 ? 'arc-hot' : 'arc-soft', 2)).join('')).join('')}
    ${box(370, 52, 136, 262)}${box(382, 66, 88, 9, 'arc-soft')}${[0, 1, 2].map(i => box(382, 92 + i * 34, 112, 24, i === 2 ? 'arc-warm' : 'arc-soft')).join('')}
    ${box(382, 206, 62, 22, 'arc-hot', 11)}${box(382, 284, 112, 18, '', 9)}`;
  const modules = `
    ${box(1, 1, 518, 328, 'arc-fill', 10)}
    ${box(14, 14, 78, 302, 'arc-block')}${box(106, 14, 250, 214, 'arc-block arc-hotblock')}${box(370, 14, 136, 214, 'arc-block')}${box(106, 242, 400, 74, 'arc-block')}
    ${label(53, 170, 'Shell', 'arc-mid')}${label(231, 126, 'Data grid', 'arc-mid')}${label(438, 126, 'AI assistant', 'arc-mid')}${label(306, 285, 'Reusable UI patterns', 'arc-mid')}`;
  const contracts = `
    ${box(1, 1, 518, 328, 'arc-fill', 10)}
    ${line('M90 165H210M310 165H430M260 110V60M260 220V270M90 165L210 60M430 165L310 60', 'arc-wire')}
    ${[[90, 165], [430, 165]].map(([x, y]) => `<circle class="arc-port" cx="${x}" cy="${y}" r="9"/>`).join('')}
    ${box(170, 30, 180, 40, 'arc-block')}${box(170, 145, 180, 40, 'arc-block arc-hotblock')}${box(150, 260, 220, 40, 'arc-block')}
    ${label(260, 55, 'Strict types', 'arc-mid')}${label(260, 170, 'Shared interfaces', 'arc-mid')}${label(260, 285, 'Integration contracts', 'arc-mid')}`;
  const services = `
    ${box(1, 1, 518, 328, 'arc-fill', 10)}
    ${box(24, 34, 224, 116, 'arc-block arc-hotblock')}${box(272, 34, 224, 116, 'arc-block')}${box(24, 176, 224, 116, 'arc-block')}${box(272, 176, 224, 116, 'arc-block')}
    ${label(136, 97, 'NestJS service', 'arc-mid')}${label(384, 97, 'Action catalog', 'arc-mid')}${label(136, 239, 'Hybrid retrieval', 'arc-mid')}${label(384, 239, 'Audit ledger', 'arc-mid')}`;
  const sheet = (inner, extra = '0 0 520 330') => `<svg viewBox="${extra}" focusable="false">${inner}</svg>`;

  /* ---------- The story: five chapters around one screen ---------- */
  const chapters = [
    ['The screen', 'Start with the screen people work in.', 'Tables, forms and bulk actions for analysts and ops users.', 'Data-dense screens'],
    ['Modules', 'Give every part a boundary.', 'Module boundaries for large, multi-module Angular apps, with reusable UI patterns across three products.', 'Codifyd'],
    ['Contracts', 'Make the joints strict.', 'Strict types and shared interfaces at component and API boundaries.', 'Forto GmbH'],
    ['Intelligence', 'Run AI through the structure.', 'Wired into navigation, state and contracts. Never a bolt-on chat widget.', 'Bluemeteor'],
    ['Release', 'Put it back together, and ship it.', 'Eval-gated releases and multi-environment CDN release pipelines.', 'Bluemeteor']
  ];
  function buildStory() {
    story = make('section', 'arc-story', `<div class="wrap">
      <h2>One screen, taken apart</h2>
      <div class="arc-cols">
        <div class="arc-stage" data-step="0" aria-hidden="true">
          <div class="arc-iso">
            ${[services, contracts, modules, screen].map((s, i) => `<div class="arc-plate" style="--i:${i}">${sheet(s)}</div>`).join('')}
            <i class="arc-pulse"></i><i class="arc-pulse"></i><i class="arc-pulse"></i>
          </div>
          <ol class="arc-legend">${['Screen', 'Modules', 'Contracts', 'Services'].map(n => `<li>${n}</li>`).join('')}</ol>
          <p class="arc-shipped">${icon('i-circle-check', 18)}Evals passed. Released.</p>
        </div>
        <ol class="arc-chapters">${chapters.map(([k, h, p, w], i) => `<li><p class="arc-k"><b>${i + 1}</b>${k}</p><h3>${h}</h3><p>${p}</p><p class="arc-where">${w}</p></li>`).join('')}</ol>
      </div></div>`);
    story.setAttribute('aria-label', 'One screen, taken apart');
    intro.after(story);
  }

  /* ---------- Selected work: decision records ---------- */
  const COLS = 8, ROWS = 69, SEEN = 5; // 68 × 8 + 7 = 551 cells; 8 × 5 = 40 in view
  const cells = (from, to) => {
    let d = '';
    for (let n = from; n < to; n++) d += `M${n % COLS * 17 + 1} ${Math.floor(n / COLS) * 6 + 1}h14v4h-14z`;
    return d;
  };
  const records = [
    { id: 'freeze', where: 'Bluemeteor · Performance', title: 'A multi-minute freeze, removed',
      steps: [['Context', 'An AG Grid Enterprise screen ran about 551 lookup operations and froze for minutes.'], ['Decision', 'Look up only the rows a user can actually see.'], ['Result', '40 lookups instead of about 551: 92.7% fewer.']],
      demo: `<div class="arc-grid-demo" data-mode="seen">
        <svg class="arc-strip" viewBox="0 0 136 414" aria-hidden="true"><path class="arc-off" d="${cells(0, 551)}"/><path class="arc-all" d="${cells(0, 551)}"/><g class="arc-win"><path d="${cells(0, 40)}"/><rect x="-3" y="-2" width="142" height="34" rx="4"/></g></svg>
        <div class="arc-read">
          <p class="arc-num"><strong>40</strong><span>lookup operations</span></p>
          <div class="arc-load" aria-hidden="true"><i></i></div>
          <div class="arc-seg" role="group" aria-label="Rows looked up"><button type="button" data-mode="all" aria-pressed="false">Every row</button><button type="button" data-mode="seen" aria-pressed="true">Visible rows</button></div>
          <label>Scroll the grid<input type="range" min="0" max="${ROWS - SEEN - 1}" value="12"></label>
          <p class="arc-say" role="status"></p>
        </div></div>`, cap: 'Real numbers' },
    { id: 'agent', where: 'Bluemeteor · AI agent', title: 'An in-app agent that plans first and asks before it acts',
      steps: [['Context', 'Customers’ pain points in supplier onboarding, catalog mapping and SKU validation.'], ['Decision', 'Plan first: a deterministic action catalog, separate read and write risk classes, and an audit ledger per run.'], ['Result', 'Live with 11 customer organizations. Every run audited.']],
      demo: `<div class="arc-gate" data-at="0">
        <ol class="arc-line" aria-hidden="true">${[['i-list-checks', 'Plan'], ['i-table', 'Catalog'], ['i-shield-check', 'Approval'], ['i-server', 'Service'], ['i-file-text', 'Ledger']].map(([i, n]) => `<li>${icon(i, 20)}<span>${n}</span></li>`).join('')}<li class="arc-token"></li></ol>
        <div class="arc-btns"><button type="button" data-run="Read">Send a read</button><button type="button" data-run="Write">Send a write</button><button type="button" class="arc-main" data-approve disabled>Approve</button></div>
        <p class="arc-say" role="status">Pick a request to send it through.</p>
        <p class="arc-ledger-head">Audit ledger</p><ul class="arc-ledger" aria-label="Audit ledger"></ul></div>`, cap: 'Illustration' },
    { id: 'mapping', where: 'Bluemeteor · AI workflow', title: 'Customer-driven AI mapping and SKU data completion',
      steps: [['Context', 'Supplier fields had to match distributor-defined validation rules.'], ['Decision', 'AI suggests the mapping. A person reviews it, one by one or in bulk.'], ['Result', 'Used in 2 apps, with a review step and bulk accept.']],
      demo: `<div class="arc-map"><p class="arc-map-head"><span>Supplier</span><span>Retailer</span></p>
        <ul>${[['prod_name', 'Product title'], ['clr', 'Color'], ['wt_kg', 'Weight (kg)']].map(([a, b]) => `<li><code>${a}</code><i aria-hidden="true"></i><b>${b}</b><button type="button" aria-pressed="false" aria-label="Accept ${a} as ${b}">Accept</button></li>`).join('')}</ul>
        <div class="arc-btns"><button type="button" class="arc-main" data-all>Accept all</button></div><p class="arc-say" role="status"></p></div>`, cap: 'Illustration' }
  ];
  function buildWork() {
    const list = make('div', 'arc-records', records.map((r, i) => `
      <article class="arc-record arc-${r.id}" aria-labelledby="arc-t-${r.id}">
        <div><p class="arc-k"><b>${i + 1}</b>Decision record</p><h3 id="arc-t-${r.id}">${r.title}</h3><p class="arc-where">${r.where}</p>
          <dl>${r.steps.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div>
        <div class="arc-demo">${r.demo}<p class="arc-cap">${r.cap}</p></div>
      </article>`).join(''));
    $('.stories', at.selected).after(list);
    drawn.push(...list.children);

    const grid = $('.arc-grid-demo', list), range = $('input', grid), say = $('.arc-say', grid);
    const paint = () => {
      const all = grid.dataset.mode === 'all';
      $('.arc-win', grid).style.transform = `translateY(${range.value * 6}px)`;
      $('.arc-num strong', grid).textContent = all ? '~551' : '40';
      say.textContent = all ? 'Every row is looked up, seen or not.' : 'Scroll as far as you like. It stays at 40.';
      $$('.arc-seg button', grid).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === grid.dataset.mode)));
    };
    grid.addEventListener('click', e => { const b = e.target.closest('.arc-seg button'); if (b) { grid.dataset.mode = b.dataset.mode; paint(); } });
    range.addEventListener('input', paint);
    paint();

    const gate = $('.arc-gate', list), approve = $('[data-approve]', gate), ledger = $('.arc-ledger', gate), note = $('.arc-say', gate);
    let timer = 0;
    const move = (stops, done) => {
      clearTimeout(timer);
      if (reduced.matches) { gate.dataset.at = stops[stops.length - 1]; done(); return; }
      const next = i => { gate.dataset.at = stops[i]; timer = setTimeout(() => (i + 1 < stops.length ? next(i + 1) : done()), 420); };
      next(0);
    };
    const log = entry => { ledger.prepend(make('li', '', entry)); while (ledger.children.length > 3) ledger.lastChild.remove(); };
    gate.addEventListener('click', e => {
      const run = e.target.closest('[data-run]');
      if (run) {
        approve.disabled = true;
        const write = run.dataset.run === 'Write';
        gate.dataset.kind = write ? 'write' : 'read';
        note.textContent = 'On its way.';
        move(write ? [0, 1, 2] : [0, 1, 2, 3, 4], () => {
          if (write) { approve.disabled = false; note.textContent = 'Paused at the gate. Nothing is written until you approve.'; }
          else { note.textContent = 'A read changes nothing, so it goes straight through.'; log('Read · logged'); }
        });
      } else if (e.target.closest('[data-approve]')) {
        $('[data-run="Write"]', gate).focus({ preventScroll: true });
        approve.disabled = true;
        note.textContent = 'Approved.';
        move([3, 4], () => { note.textContent = 'Applied, and logged to the audit ledger.'; log('Write · approved by you'); });
      }
    });

    const map = $('.arc-map', list), picks = $$('li button', map), all = $('[data-all]', map);
    const tally = () => {
      const n = picks.filter(b => b.getAttribute('aria-pressed') === 'true').length;
      picks.forEach(b => { b.textContent = b.getAttribute('aria-pressed') === 'true' ? 'Accepted' : 'Accept'; });
      all.textContent = n === 3 ? 'Start over' : 'Accept all';
      $('.arc-say', map).textContent = n === 3 ? 'All 3 mappings accepted.' : `${n} of 3 accepted. The rest are only suggestions.`;
    };
    map.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b === all) { const to = String(all.textContent === 'Accept all'); picks.forEach(x => x.setAttribute('aria-pressed', to)); }
      else b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
      tally();
    });
    tally();
  }

  /* ---------- What I do: the floor plan (Approach is js/architect-approach.js) ---------- */
  function buildPlan() {
    const cards = $$('.w-card', at.focus).map(c => [text(c, 'h3'), text(c, 'p')]);
    const order = ['Enterprise frontend', 'Data-dense screens', 'Streaming AI UX', 'Agent architecture', 'Technical leadership', 'Evals and release gates'];
    cards.sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]));
    const plan = make('div', 'arc-plan', `<div class="arc-rooms">${cards.map(([h, p], i) => `<article class="arc-room arc-r${i}"><h3><button type="button" aria-pressed="false">${safe(h)}</button></h3><p>${safe(p)}</p></article>`).join('')}</div>
      <p class="arc-say" role="status">Pick a room to change it. The walls keep the change inside.</p>`);
    $('.w-feat', at.focus).after(plan);
    drawn.push(plan);
    plan.addEventListener('click', e => {
      const room = e.target.closest('.arc-room');
      if (!room) return;
      const on = !room.classList.contains('is-changed');
      $$('.arc-room', plan).forEach(r => { const yes = on && r === room; r.classList.toggle('is-changed', yes); $('button', r).setAttribute('aria-pressed', String(yes)); });
      $('.arc-say', plan).textContent = on ? `${text(room, 'h3')} changed. The other five rooms did not.` : 'Pick a room to change it. The walls keep the change inside.';
    });
  }

  /* ---------- Experience: one floor per role ---------- */
  const windows = (x, y, cols, n, w, h, gx, gy, cls) => [...Array(n)].map((_, i) => `<rect class="${cls}" x="${x + i % cols * gx}" y="${y + Math.floor(i / cols) * gy}" width="${w}" height="${h}" rx="1.5"/>`).join('');
  const floors = [
    `<rect class="arc-wall" x="40" y="380" width="220" height="80"/>${[62, 130, 198].map(x => `<path class="arc-thin" d="M${x} 460v-46a20 20 0 0 1 40 0v46"/>`).join('')}`,
    `<rect class="arc-wall" x="52" y="290" width="196" height="90"/><path class="arc-thin" d="M117 290v90M183 290v90"/>${[66, 132, 198].map(x => `<rect class="arc-glass" x="${x}" y="312" width="36" height="42" rx="2"/>`).join('')}`,
    `<rect class="arc-wall" x="64" y="210" width="172" height="80"/><path class="arc-thin" d="M64 290l43-80 43 80 43-80 43 80"/>`,
    `<rect class="arc-wall" x="76" y="94" width="148" height="116"/>${windows(86, 106, 8, 40, 11, 13, 16.6, 19.5, 'arc-glass')}`
  ];
  const crane = `<g transform="translate(-34 0)"><g class="arc-crane"><path d="M236 90V-14M228 90L244 64L228 38L244 12L228 -14M100 -14H280M236 -40L100 -14M236 -40L280 -14M236 -40V-14"/><rect x="262" y="-14" width="16" height="18"/><g class="arc-hook"><path d="M130 -22V30"/><rect x="112" y="30" width="36" height="20"/></g></g></g>`;
  const building = n => `<path class="arc-ground" d="M0 460H300"/>${floors.slice(0, n).map((f, i) => `<g class="arc-floor" data-floor="${i}">${f}</g>`).join('')}`;
  const added = {
    Verdantis: 'A modular frontend architecture based on MVC principles',
    Codifyd: 'Module boundaries for large, multi-module Angular apps',
    Forto: 'Strict types and shared interfaces at component and API boundaries',
    Bluemeteor: 'AG Grid Enterprise data screens and a plan-first AI assistant'
  };
  function buildExperience() {
    const roles = $$('.c-rail > .c-item', at.work).map(item => {
      const when = $('.c-when', item).cloneNode(true);
      const span = text(when, 'small');
      $('small', when)?.remove();
      const where = text(item, '.c-co');
      return { when: text(when), span, where, title: text(item, 'h3'), also: text(item, '.c-specialty'), sum: text(item, '.c-sum'), results: $('.kr', item)?.innerHTML || '', added: added[Object.keys(added).find(k => where.startsWith(k))] || '' };
    }).reverse();
    const names = roles.map(r => r.where.split(/ \(| GmbH| ·/)[0]);
    tower = make('div', 'arc-tower', `
      <div class="arc-elevation" data-floor="0" aria-hidden="true"><svg viewBox="0 -50 300 520">${building(4)}${crane}</svg><p>${names.map(n => `<span>${safe(n)}</span>`).join('')}</p></div>
      <ol class="arc-roles">${roles.map((r, i) => `<li>
        <p class="arc-k"><b>${i + 1}</b>${i ? 'Floor added' : 'Foundation'}</p>
        <p class="arc-added">${safe(r.added)}</p>
        <h3>${safe(r.title)}</h3>${r.also ? `<p class="arc-also">${safe(r.also)}</p>` : ''}
        <p class="arc-where">${safe(r.where)}</p><p class="arc-when">${safe(r.when)}${r.span ? ` · ${safe(r.span)}` : ''}</p>
        <p>${safe(r.sum)}</p>
        ${r.results ? `<details><summary>${icon('i-chevron-down', 16)}Key results</summary><ul>${r.results}</ul></details>` : ''}</li>`).join('')}</ol>`);
    $('.c-rail', at.work).after(tower);
  }

  /* ---------- Skills: status and ways of working (the field is js/architect-skills.js) ---------- */
  function buildSkills() {
    const kit = make('div', 'arc-skills', `
      <dl class="arc-status"><div><dt>Status</dt><dd>${safe(text(at.stack, '.s-live'))}</dd></div>${$$('.s-rows > div', at.stack).map(d => `<div><dt>${safe(text(d, 'dt'))}</dt><dd>${safe(text(d, 'dd'))}</dd></div>`).join('')}</dl>
      <ul class="arc-ways" aria-label="How I work">${$$('.ways li', at.stack).map(l => `<li>${safe(text(l))}</li>`).join('')}</ul>`);
    ($('.arc-field', at.stack) || $('.skills-grid', at.stack)).after(kit);
    drawn.push(kit);
  }

  /* ---------- Motion ---------- */
  function track() {
    frame = 0;
    if (!built || !isOn()) return;
    const mark = innerHeight * (innerWidth < 900 ? .78 : .62);
    const current = list => { let n = 0; list.forEach((el, i) => { if (el.getBoundingClientRect().top < mark) n = i; }); return n; };
    const steps = $$('.arc-chapters > li', story), step = current(steps), stage = $('.arc-stage', story);
    if (stage.dataset.step !== String(step) || !$('.is-now', story)) { stage.dataset.step = step; steps.forEach((s, i) => s.classList.toggle('is-now', i === step)); }
    const r = story.getBoundingClientRect();
    stage.style.setProperty('--turn', (Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight))) * 14 - 7).toFixed(2) + 'deg');
    const roles = $$('.arc-roles > li', tower), floor = current(roles), side = $('.arc-elevation', tower);
    side.dataset.floor = floor;
    $$('.arc-floor', side).forEach((f, i) => f.classList.toggle('is-up', i <= floor));
    $$('p span', side).forEach((s, i) => s.classList.toggle('is-now', i === floor));
  }
  const wake = () => { if (!frame && built && isOn()) frame = requestAnimationFrame(track); };
  const measure = () => { root.style.setProperty('--arc-top', ($('header.top')?.offsetHeight || 0) + 'px'); wake(); };

  function watch() {
    watcher?.disconnect();
    if (reduced.matches || !('IntersectionObserver' in window)) { drawn.forEach(el => el.classList.add('is-in')); return; }
    watcher = new IntersectionObserver(entries => entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); watcher.unobserve(e.target); } }), { threshold: .18 });
    drawn.forEach(el => { if (!el.classList.contains('is-in')) watcher.observe(el); });
  }
  function sync() {
    if (isOn() && !built) {
      buildStory(); buildWork(); buildPlan(); buildExperience(); buildSkills();
      built = true;
      watch();
    }
    root.classList.toggle('arc-ready', isOn());
    if (isOn()) measure();
  }
  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', measure);
  reduced.addEventListener('change', () => { if (built) watch(); });
  document.addEventListener('portfolio:viewchange', sync);
  sync();
})();
