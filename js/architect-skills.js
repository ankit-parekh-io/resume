/* Frontend Architect view: Skills as a field. Every skill is a point on the outer
   orbit; choosing a group, or a place I worked, draws its skills in as chips
   around the hub. Pointing at a chip shows what it was used with, choosing it
   shows where. Skill names come from the original section, which stays in the DOM. */
(() => {
  'use strict';
  const root = document.documentElement;
  const stack = document.getElementById('stack'), grid = stack?.querySelector('.skills-grid');
  if (!grid) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const isOn = () => root.dataset.profileView === 'cozy';
  const text = el => el?.textContent.replace(/\s+/g, ' ').trim() || '';
  const safe = v => v.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  // Only what this page already states in Experience, Selected work and Open source.
  const PLACES = {
    Bluemeteor: { LABEL: 'Bluemeteor', Angular: 'Client of the AI assistant', NestJS: 'Service behind the AI assistant', 'AG Grid Enterprise': 'Data screens, ~551 lookups cut to 40', 'LLM routing': 'Routing across LLM providers', 'RAG + hybrid retrieval': 'Hybrid retrieval in the AI assistant', 'Eval harness': 'Release gates before production', 'Agent Orchestration': 'Multi-step workflows that re-plan on failure', 'Human-in-the-loop': 'Workflows run only after approval' },
    Forto: { LABEL: 'Forto GmbH', TypeScript: 'Strict types and shared interfaces', React: 'Production Next.js application', 'Next.js': 'Production application', 'Frontend Architecture': 'Led it for a production application' },
    Codifyd: { LABEL: 'Codifyd', Angular: 'Large, multi-module apps', 'Frontend Architecture': 'Owned it across three products', 'CI/CD': 'Releases with DevOps and platform teams' },
    Verdantis: { LABEL: 'Verdantis', Angular: 'Merchant dashboard with live analytics', Java: 'Products with 10,000+ active users', GraphQL: 'Products with 10,000+ active users', 'Frontend Architecture': 'Modular architecture on MVC principles', 'Responsive Design': 'Mobile-responsive production application' },
    ReboundOps: { LABEL: 'ReboundOps (open source)', Angular: 'Job-search workspace', TypeScript: 'Job-search workspace', 'Node.js': 'Job-search workspace', Playwright: 'Job-search workspace' }
  };
  const usedAt = s => Object.keys(PLACES).filter(p => PLACES[p][s.key]);

  let el, stage, canvas, ctx, hub, panel, toggle, tabs, skills, groups, active = [], group = null, chosen = null, over = null;
  let built = false, seen = false, entered = false, playing = true, raf = 0, last = 0, clock = 0, W = 0, H = 0, hues = [], ink = '', px = 0, py = 0;
  const flow = () => el.classList.contains('is-flow');

  function build() {
    const domains = [...[...stack.querySelectorAll('.tech-domain')].map(d => [text(d.querySelector('h5')), [...d.querySelectorAll('li')]]),
      [text(stack.querySelector('#tech-ai-title')), [...stack.querySelectorAll('.tech-ai-grid > li')]]];
    skills = domains.flatMap(([, list], d) => list.map(li => ({ d, name: text(li.querySelector('span')), key: text(li.querySelector('span')).replace(/ \(.*/, ''), art: li.querySelector('svg')?.outerHTML || '', cert: li.querySelector('a')?.getAttribute('href') || '' })));
    groups = domains.map(([name], d) => ({ name, d, list: skills.filter(s => s.d === d) }));
    el = document.createElement('div');
    el.className = 'arc-field';
    el.innerHTML = `
      <div class="asf-tabs" role="group" aria-label="Skill groups">${groups.map((g, i) => `<button type="button" class="asf-d${i}" data-group="${i}" aria-pressed="false">${safe(g.name)} <span>${g.list.length}</span></button>`).join('')}</div>
      <div class="asf-body"><div class="asf-stage"><canvas aria-hidden="true"></canvas>
        <div class="asf-hub"><strong></strong><span></span><button type="button" class="asf-toggle"></button></div>
        <ul>${skills.map((s, i) => `<li><button type="button" class="asf-chip asf-d${s.d}" data-skill="${i}" aria-pressed="false">${s.art}<span>${safe(s.name)}</span></button></li>`).join('')}</ul></div>
      <div class="asf-panel" aria-live="polite"></div></div>`;
    grid.after(el);
    [stage, canvas, hub, panel, toggle] = ['.asf-stage', 'canvas', '.asf-hub', '.asf-panel', '.asf-toggle'].map(s => el.querySelector(s));
    ctx = canvas.getContext('2d');
    tabs = [...el.querySelectorAll('.asf-tabs button')];
    [...el.querySelectorAll('.asf-chip')].forEach((b, i) => Object.assign(skills[i], { b, li: b.parentElement, i, x: 0, y: 0, tx: 0, ty: 0, s: 0, on: false }));
    el.addEventListener('click', e => {
      const t = e.target.closest('[data-group],[data-place],[data-skill],[data-to]');
      if (e.target.closest('.asf-toggle')) { playing = !playing; label(); wake(); }
      else if (!t) return;
      else if (t.dataset.group) gather(groups[t.dataset.group]);
      else if (t.dataset.place) { gather(place(t.dataset.place), chosen); chosen.b.focus({ preventScroll: true }); }
      else if (t.dataset.skill) choose(skills[t.dataset.skill]);
      else { const s = skills[t.dataset.to]; if (!active.includes(s)) gather(groups[s.d], s); else choose(s); s.b.focus({ preventScroll: true }); }
    });
    const point = s => { if (over === s) return; over = s; mark(); wake(); };
    stage.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') { const b = e.target.closest('.asf-chip'); point(b ? skills[b.dataset.skill] : null); } });
    stage.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = stage.getBoundingClientRect(); px = (e.clientX - r.left) / r.width - .5; py = (e.clientY - r.top) / r.height - .5; });
    stage.addEventListener('pointerleave', () => { px = py = 0; point(null); });
    stage.addEventListener('focusin', e => { const b = e.target.closest('.asf-chip'); if (b) point(skills[b.dataset.skill]); });
    stage.addEventListener('focusout', () => point(null));
    built = true;
    label();
    measure();
    gather(groups[0], null, true);
    new ResizeObserver(() => { if (stage.clientWidth !== W || stage.clientHeight !== H) { measure(); arrange(); wake(); } }).observe(stage);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }).observe(stage);
    new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { entered = true; el.classList.add('is-in'); o.disconnect(); wake(); } }, { rootMargin: '0px 0px -25% 0px' }).observe(stage);
    new MutationObserver(() => { colours(); wake(); }).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-palette'] });
    document.fonts?.ready.then(() => { arrange(); wake(); });
  }
  const place = p => ({ name: p, place: p, list: skills.filter(s => PLACES[p][s.key]) });
  function label() { toggle.textContent = playing ? 'Pause' : 'Play'; toggle.setAttribute('aria-label', playing ? 'Pause the skill field' : 'Play the skill field'); }
  function colours() { hues = tabs.map(t => getComputedStyle(t).getPropertyValue('--f').trim()); ink = getComputedStyle(el).getPropertyValue('--line').trim(); }
  function measure() {
    el.classList.toggle('is-flow', el.clientWidth < 760);
    W = stage.clientWidth; H = stage.clientHeight;
    const d = Math.min(2, devicePixelRatio || 1);
    canvas.width = W * d; canvas.height = H * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    colours();
  }
  // Where a skill rests on the outer orbit.
  const star = s => { const a = s.i / skills.length * Math.PI * 2 - Math.PI / 2 + clock * .00004; return [Math.cos(a) * (W / 2 - 12), Math.sin(a) * (H / 2 - 12)]; };

  function gather(g, keep, quiet) {
    group = g; active = g.list; over = null;
    tabs.forEach((t, i) => t.setAttribute('aria-pressed', String(g.d === i)));
    hub.querySelector('strong').textContent = g.name;
    hub.querySelector('span').textContent = `${g.list.length} skills`;
    hub.className = 'asf-hub' + (g.place ? '' : ` asf-d${g.d}`);
    skills.forEach(s => {
      const on = active.includes(s);
      if (on && !s.on) { [s.x, s.y] = star(s); s.s = 0; s.li.style.visibility = 'visible'; }
      s.on = on;
      s.li.classList.toggle('is-on', on);
      s.li.style.setProperty('--n', active.indexOf(s));
      s.b.tabIndex = on ? 0 : -1;
      if (on) s.b.removeAttribute('aria-hidden'); else s.b.setAttribute('aria-hidden', 'true');
    });
    arrange();
    choose(keep && active.includes(keep) ? keep : active.find(s => usedAt(s).length) || active[0], quiet);
  }
  // Start on one or two rings, then push chips apart until none overlap.
  function arrange() {
    if (!built || flow() || !W) return;
    const n = active.length, inner = n > 10 ? Math.round(n * .36) : 0, outer = n - inner;
    const boxes = active.map((s, i) => {
      const ring = i < inner ? 0 : 1, k = ring ? i - inner : i, m = ring ? outer : inner;
      const a = (k + (ring ? 0 : .5)) / m * Math.PI * 2 - Math.PI / 2 + (n < 5 ? .7 : .25);
      return { s, x: Math.cos(a) * W * (ring ? .345 : .22), y: Math.sin(a) * H * (ring ? .37 : .215), w: s.b.offsetWidth / 2 + 9, h: s.b.offsetHeight / 2 + 9 };
    });
    const all = [{ x: 0, y: 0, w: hub.offsetWidth / 2 + 6, h: hub.offsetHeight / 2 + 4, fixed: true }, ...boxes];
    for (let t = 0; t < 400; t++) {
      let moved = false;
      for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
        const a = all[i], b = all[j], dx = b.x - a.x, dy = b.y - a.y, ox = a.w + b.w - Math.abs(dx), oy = a.h + b.h - Math.abs(dy);
        if (ox <= 0 || oy <= 0) continue;
        moved = true;
        const flat = ox < oy, by = (flat ? ox : oy) / (a.fixed ? 1 : 2) + .5, sign = (flat ? dx : dy) < 0 ? -1 : 1, key = flat ? 'x' : 'y';
        b[key] += by * sign; if (!a.fixed) a[key] -= by * sign;
      }
      boxes.forEach(b => { const mx = W / 2 - b.w - 22, my = H / 2 - b.h - 22; b.x = Math.max(-mx, Math.min(mx, b.x)); b.y = Math.max(-my, Math.min(my, b.y)); });
      if (!moved) break;
    }
    boxes.forEach(b => { b.s.tx = b.x; b.s.ty = b.y; });
  }
  const mates = s => { const p = usedAt(s); return skills.filter(o => o !== s && p.some(x => PLACES[x][o.key])); };
  function choose(s, quiet) {
    chosen = s;
    skills.forEach(o => o.b.setAttribute('aria-pressed', String(o === s)));
    const where = usedAt(s), near = mates(s).slice(0, 6);
    if (quiet) panel.setAttribute('aria-live', 'off');
    panel.innerHTML = `<div class="asf-d${s.d}"><p class="asf-kind">${safe(groups[s.d].name)}</p><h3>${s.art}${safe(s.name)}</h3>
      ${where.length ? `<h4>Where I used it</h4><ul class="asf-where">${where.map((p, i) => `<li style="--n:${i}"><button type="button" data-place="${p}" aria-label="${safe(PLACES[p].LABEL)}: ${safe(PLACES[p][s.key])}. Show every skill from there"><b>${safe(PLACES[p].LABEL)}</b><span>${safe(PLACES[p][s.key])}</span></button></li>`).join('')}</ul>` : s.cert ? `<p>Learned through certified training.</p><p><a href="${safe(s.cert)}" target="_blank" rel="noopener noreferrer" aria-description="Opens in a new tab">View the certificate</a></p>` : `<p>One of ${groups[s.d].list.length} skills in ${safe(groups[s.d].name)}.</p>`}
      ${near.length ? `<h4>Used alongside</h4><ul class="asf-near">${near.map(o => `<li><button type="button" class="asf-d${o.d}" data-to="${o.i}">${safe(o.name)}</button></li>`).join('')}</ul>` : ''}</div>`;
    if (quiet) setTimeout(() => panel.setAttribute('aria-live', 'polite'), 0);
    mark();
    wake();
  }
  function mark() {
    const near = over ? mates(over) : [];
    stage.classList.toggle('is-pointing', near.some(s => s.on));
    skills.forEach(s => s.li.classList.toggle('is-lit', s === over || near.includes(s)));
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.save(); ctx.translate(W / 2, H / 2);
    ctx.lineWidth = 1.5; ctx.strokeStyle = ink;
    ctx.beginPath(); ctx.ellipse(0, 0, W / 2 - 12, H / 2 - 12, 0, 0, 7); ctx.stroke();
    const focus = over || chosen, near = focus ? mates(focus) : [];
    const link = (x1, y1, x2, y2, hue, wide, alpha) => { ctx.globalAlpha = alpha; ctx.strokeStyle = hue; ctx.lineWidth = wide; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo((x1 + x2) / 2 - (y2 - y1) * .12, (y1 + y2) / 2 + (x2 - x1) * .12, x2, y2); ctx.stroke(); };
    skills.forEach(s => {
      const hue = hues[s.d];
      if (s.on || s.s > .02) {
        link(0, 0, s.x, s.y, hue, s === focus ? 3.5 : 1.8, (over && s !== over ? .3 : .75) * s.s);
        // A pulse leaves the hub for each chip in turn.
        if (playing && !reduced.matches && s.on) { const t = (clock / 2600 + s.i * .37) % 1, u = 1 - t, mx = s.x / 2 - s.y * .12, my = s.y / 2 + s.x * .12; ctx.globalAlpha = s.s * (1 - t * .5); ctx.fillStyle = hue; ctx.beginPath(); ctx.arc(2 * u * t * mx + t * t * s.x, 2 * u * t * my + t * t * s.y, 3.4, 0, 7); ctx.fill(); }
      }
      const [x, y] = star(s), lit = near.includes(s) && !s.on;
      if (focus && lit) link(focus.x, focus.y, x, y, hue, 1.5, over ? .9 : .4);
      ctx.globalAlpha = s.on ? .25 : 1; ctx.fillStyle = hue; ctx.beginPath(); ctx.arc(x, y, lit ? 7.5 : 4.5, 0, 7); ctx.fill();
    });
    if (over) near.filter(s => s.on).forEach(s => link(over.x, over.y, s.x, s.y, hues[s.d], 3, .95));
    ctx.restore(); ctx.globalAlpha = 1;
  }
  function tick(t) {
    raf = 0;
    if (!isOn() || flow() || !seen || document.hidden) { last = 0; return; }
    const dt = last ? Math.min(50, t - last) : 16, still = reduced.matches, run = playing && !still;
    last = t;
    if (run) clock += dt;
    let busy = false;
    skills.forEach((s, i) => {
      const goal = s.on && (entered || still) ? 1 : 0, [ox, oy] = goal ? [s.tx, s.ty] : star(s), depth = 5 + i % 4 * 3;
      const bob = run && goal ? [Math.sin(clock / 1500 + i) * 3 - px * depth, Math.cos(clock / 1800 + i * 2) * 3 - py * depth] : [0, 0];
      const k = still ? 1 : 1 - Math.exp(-dt / (goal ? 170 + Math.max(0, active.indexOf(s)) * 7 : 120));
      s.x += (ox + bob[0] - s.x) * k; s.y += (oy + bob[1] - s.y) * k; s.s += (goal - s.s) * k;
      if (Math.abs(goal - s.s) > .003 || goal && Math.abs(ox + bob[0] - s.x) + Math.abs(oy + bob[1] - s.y) > .3) busy = true; else if (!run) { s.s = goal; if (goal) { s.x = ox; s.y = oy; } }
      s.li.style.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px) scale(${(.2 + s.s * .8).toFixed(3)})`;
      s.li.style.opacity = s.s.toFixed(2);
      s.li.style.visibility = s.s < .02 ? 'hidden' : 'visible';
    });
    draw();
    if (run || busy) raf = requestAnimationFrame(tick); else last = 0;
  }
  const wake = () => { if (built && isOn() && !raf) raf = requestAnimationFrame(tick); };
  function sync() {
    if (!isOn()) return;
    if (!built) build(); else { measure(); arrange(); }
    wake();
  }
  document.addEventListener('visibilitychange', wake);
  reduced.addEventListener('change', wake);
  document.addEventListener('portfolio:viewchange', sync);
  sync();
})();
