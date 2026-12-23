/* Frontend Architect hero: a working sample screen. It assembles from its
   blueprint on landing, resizes through its layouts, and runs a small mapping
   workflow that waits for approval. The pointer is a lens onto the structure
   underneath. Visitors who ask for reduced motion get the finished screen with
   the same controls, and nothing moves on its own. */
(() => {
  'use strict';
  const root = document.documentElement;
  const intro = document.querySelector('.profile-intro');
  const copy = intro?.querySelector('.profile-headline-wrap');
  if (!copy) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const isOn = () => root.dataset.profileView === 'cozy';
  const icon = (id, size = 18) => `<svg class="ic" width="${size}" height="${size}" aria-hidden="true"><use href="#${id}"></use></svg>`;
  const make = (tag, cls, html) => { const el = document.createElement(tag); el.className = cls; el.innerHTML = html; return el; };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const EASE = 'cubic-bezier(.2,.8,.2,1)';

  const FIELDS = [['Colour', 'Color'], ['Wt. (kg)', 'Weight'], ['Matl', 'Material']];
  const ROWS = [0, 1, 0, 2, 1, 2, 0, 1, 2].map((f, i) => ({ f, sku: `SKU ${1042 + i * 7}` }));
  const PARTS = [
    ['bar', 'App shell', ''],
    ['nav', 'Navigation', 'A module with its own boundary'],
    ['grid', 'Data grid', 'Looks up only the rows you can see'],
    ['chart', 'Shared component', 'Strict types at the boundary'],
    ['panel', 'AI panel', 'Wired into state and contracts. Asks before it acts.']
  ];

  // What sits under each part, lined up with the part above it.
  const UNDER = {
    nav: ['module', 'module', 'module', 'module'].map(n => `<em>${n}</em>`).join(''),
    grid: `<div class="ah-row"><em>id</em><em>source</em><em>target</em><em>state</em></div>${ROWS.map(() => '<div class="ah-row"><em>string</em><em>string</em><em>Field</em><em>State</em></div>').join('')}`,
    chart: FIELDS.map(() => '<em>typed input</em>').join(''),
    panel: ['Plan', 'Ask', 'Act', 'Audit'].map(n => `<em>${n}</em>`).join('')
  };

  let hero, stage, app, lens, ghost, handle, size, say, go, pauseBtn, built = false;
  let auto = !reduced.matches, seen = false, inside = false, onButton = false, structure = false, busy = false;
  let max = 0, width = 0, goal = 0, layout = '', dragging = false, touched = false;
  let raf = 0, last = 0, drift = 0, reveal = 0, askFor = 0, approve = null, run = 0;
  const at = { x: 0, y: 0, r: 0, tx: 0, ty: 0 }, want = { x: 0, y: 0, tx: 0, ty: 0 };
  const sleepers = [];
  const wait = ms => new Promise(done => { sleepers.push({ ms, done }); wake(); });

  function build() {
    const line = (words, cls = '') => `<span class="ah-line ${cls}">${words.split(' ').map(w => `<span class="ah-word"><span>${w}</span></span>`).join(' ')}</span>`;
    // The first phrase is the headline. The others only take turns on screen.
    const phrases = [['Scalable interfaces', 'for complex workflows.'], ['Design systems', 'teams can build on.'], ['Fast, accessible', 'frontends at scale.']];
    copy.after(make('p', 'arc-headline', phrases.map(([a, b], i) => `<span class="ah-phrase"${i ? ' aria-hidden="true"' : ''}>${line(a)} ${line(b, 'is-hot')}</span>`).join('')));
    hero = make('figure', 'arc-hero', `
      <div class="ah-stage">
        <div class="ah-tilt">
          <p class="ah-size" aria-hidden="true"><span></span></p>
          <div class="ah-app" data-layout="desktop">
            <div class="ah-layer ah-ui">
              <div class="ah-cell ah-bar" aria-hidden="true"><b>Supplier catalog</b><span class="ah-meter"><i></i></span><span class="ah-count">0 of ${ROWS.length} mapped</span></div>
              <div class="ah-cell ah-nav" aria-hidden="true">${[['i-layers', 'Catalog'], ['i-database', 'Mapping'], ['i-users', 'Suppliers'], ['i-shield-check', 'Audit']].map(([i, n], k) => `<span${k === 1 ? ' class="is-now"' : ''}>${icon(i)}<em>${n}</em></span>`).join('')}</div>
              <div class="ah-cell ah-grid" aria-hidden="true"><div class="ah-row ah-head"><span>Item</span><span>Supplier field</span><span>Maps to</span><span>Status</span></div>${ROWS.map(r => `<div class="ah-row" data-f="${r.f}"><span>${r.sku}</span><span>${FIELDS[r.f][0]}</span><span class="ah-to">${FIELDS[r.f][1]}</span><span class="ah-state"></span></div>`).join('')}</div>
              <div class="ah-cell ah-chart" aria-hidden="true">${FIELDS.map((f, i) => `<div data-f="${i}"><span>${f[1]}</span><i></i></div>`).join('')}</div>
              <div class="ah-cell ah-panel"><p class="ah-who" aria-hidden="true">${icon('i-sparkles', 16)}Assistant</p><p class="ah-say"></p><ol class="ah-plan" aria-hidden="true"><li>Read the rows</li><li>Match the field</li><li>Get approval</li><li>Update the rows</li></ol><button type="button" class="ah-go">Approve</button></div>
            </div>
            <div class="ah-layer ah-xray" aria-hidden="true">${PARTS.map(([k, n, d]) => `<div class="ah-cell ah-${k}">${UNDER[k] || ''}<p><b>${n}</b>${d ? `<span>${d}</span>` : ''}</p><i></i></div>`).join('')}</div>
            <i class="ah-lens" aria-hidden="true"></i>
            <svg class="ah-ghost" viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M4 2l15 11-7 1-3 7z"/></svg>
            <button type="button" class="ah-handle" role="slider" aria-label="Screen width" aria-orientation="horizontal"><i></i></button>
          </div>
        </div>
      </div>
      <div class="ah-tools">
        <div class="ah-sizes" role="group" aria-label="Screen size">${['Phone', 'Tablet', 'Desktop'].map(n => `<button type="button" data-size="${n.toLowerCase()}">${n}</button>`).join('')}</div>
        <button type="button" class="ah-structure" aria-pressed="false">Show structure</button>
        <button type="button" class="ah-pause"></button>
        <figcaption>Illustration with sample data</figcaption>
      </div>
      <p class="ah-live" role="status"></p>`);
    intro.querySelector('.profile-intro-grid').append(hero);
    intro.prepend(make('div', 'ah-back', '<i></i><i></i><i></i><i></i>'));
    intro.firstElementChild.setAttribute('aria-hidden', 'true');
    const q = s => hero.querySelector(s);
    stage = q('.ah-stage'); app = q('.ah-app'); lens = q('.ah-lens'); ghost = q('.ah-ghost'); handle = q('.ah-handle');
    size = q('.ah-size span'); say = q('.ah-say'); go = q('.ah-go'); pauseBtn = q('.ah-pause');

    go.addEventListener('pointerdown', e => go.setPointerCapture(e.pointerId));
    go.addEventListener('click', () => { if (approve) { hero.querySelector('.ah-live').textContent = 'Approved. Three sample rows mapped.'; approve(); } });
    q('.ah-sizes').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { touched = true; resize(widthFor(b.dataset.size)); } });
    q('.ah-structure').addEventListener('click', e => { touched = true; structure = !structure; e.currentTarget.setAttribute('aria-pressed', String(structure)); wake(); });
    pauseBtn.addEventListener('click', () => { auto = !auto; showPause(); wake(); });
    showPause();

    stage.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const r = app.getBoundingClientRect(), s = stage.getBoundingClientRect();
      inside = e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom;
      onButton = !!e.target.closest('button');
      want.x = (e.clientX - r.left) / r.width * app.offsetWidth; want.y = (e.clientY - r.top) / r.height * app.offsetHeight;
      // Hold the tilt on a button, so it cannot slide away mid-press.
      if (onButton) { want.tx = at.tx; want.ty = at.ty; }
      else { want.tx = (e.clientX - s.left) / s.width - .5; want.ty = (e.clientY - s.top) / s.height - .5; }
      wake();
    });
    stage.addEventListener('pointerleave', () => { inside = onButton = false; want.tx = want.ty = 0; wake(); });
    intro.addEventListener('pointermove', e => {
      if (!isOn() || e.pointerType === 'touch') return;
      const r = intro.getBoundingClientRect();
      intro.style.setProperty('--px', (e.clientX - r.left) + 'px'); intro.style.setProperty('--py', (e.clientY - r.top) + 'px');
    }, { passive: true });

    let from = 0, startW = 0;
    handle.addEventListener('pointerdown', e => { dragging = touched = true; from = e.clientX; startW = width; handle.setPointerCapture(e.pointerId); });
    // The screen is centred, so its edge moves half as far as its width.
    handle.addEventListener('pointermove', e => { if (dragging) { goal = clamp(startW + (e.clientX - from) * 2, 300, max); wake(); } });
    for (const n of ['pointerup', 'pointercancel']) handle.addEventListener(n, () => { dragging = false; });
    handle.addEventListener('keydown', e => {
      const step = { ArrowLeft: -40, ArrowDown: -40, ArrowRight: 40, ArrowUp: 40 }[e.key];
      const to = e.key === 'Home' ? 300 : e.key === 'End' ? max : step ? goal + step : null;
      if (to === null) return;
      e.preventDefault(); touched = true; resize(to);
    });
    new ResizeObserver(fit).observe(stage);
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; hero.classList.toggle('is-away', !seen); wake(); }).observe(stage);
    built = true;
  }

  function showPause() {
    pauseBtn.textContent = auto ? 'Pause motion' : 'Play motion';
    intro.classList.toggle('ah-paused', !auto);
  }

  /* ---------- Size and layout ---------- */
  const layoutFor = w => w < 500 ? 'phone' : w < 820 ? 'tablet' : 'desktop';
  const widthFor = n => n === 'phone' ? Math.min(340, max) : n === 'tablet' ? Math.min(680, max) : max;
  const resize = w => { goal = clamp(w, 300, max); wake(); };
  function fit() {
    const w = stage.clientWidth;
    if (!w || w === max) return;
    const full = !max || goal >= max - 1;
    max = w;
    hero.classList.toggle('is-small', max < 620);
    if (full || goal > max) { goal = width = max; draw(); }
    wake();
  }
  function relayout(next) {
    const cells = [...app.querySelectorAll('.ah-cell')];
    const before = cells.map(c => [c.offsetLeft, c.offsetTop, c.offsetWidth]);
    app.dataset.layout = layout = next;
    hero.querySelectorAll('[data-size]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.size === next)));
    if (reduced.matches || !before[0][2]) return;
    cells.forEach((c, i) => {
      const [x, y, w] = before[i], dx = x - c.offsetLeft, dy = y - c.offsetTop;
      if (!c.offsetWidth) return;
      if (!w) c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400 });
      else if (dx || dy) c.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 620, easing: EASE });
    });
  }
  function draw() {
    app.style.width = width.toFixed(1) + 'px';
    const next = layoutFor(width);
    if (next !== layout) relayout(next);
    const px = Math.round(width);
    size.textContent = `${layout[0].toUpperCase() + layout.slice(1)}, ${px} px`;
    size.parentElement.style.width = px + 'px';
    handle.setAttribute('aria-valuemin', 300); handle.setAttribute('aria-valuemax', Math.round(max));
    handle.setAttribute('aria-valuenow', px); handle.setAttribute('aria-valuetext', size.textContent);
  }

  /* ---------- Frame loop: runs only while something can move ---------- */
  function tick(now) {
    raf = 0;
    if (!built || !isOn() || !seen || document.hidden) { last = 0; return; }
    const dt = last ? Math.min(50, now - last) : 16; last = now;
    const still = reduced.matches, k = still ? 1 : 1 - Math.exp(-dt / 110);
    for (const s of [...sleepers]) if ((s.ms -= dt) <= 0) { sleepers.splice(sleepers.indexOf(s), 1); s.done(); }

    if (Math.abs(goal - width) > .4) { width += (goal - width) * (still || dragging ? 1 : 1 - Math.exp(-dt / 170)); draw(); }
    else if (width !== goal) { width = goal; draw(); }

    const w = app.offsetWidth, h = app.offsetHeight, far = Math.hypot(w, h) + 20;
    let r = 0;
    if (reveal) r = far;
    else if (structure) r = far;
    else if (onButton || dragging) r = 0;
    else if (inside) r = 92;
    else if (auto && !busy) { // Left alone, the lens drifts over the screen by itself.
      drift += dt / 1000;
      want.x = w * (.5 + .36 * Math.sin(drift * .55)); want.y = h * (.5 + .3 * Math.sin(drift * .83 + 1)); r = 74;
    }
    at.x += (want.x - at.x) * k; at.y += (want.y - at.y) * k;
    at.r += (r - at.r) * (still ? 1 : 1 - Math.exp(-dt / (r === far || at.r > 200 ? 260 : 130)));
    at.tx += (want.tx - at.tx) * k; at.ty += (want.ty - at.ty) * k;
    app.style.setProperty('--x', at.x.toFixed(1) + 'px'); app.style.setProperty('--y', at.y.toFixed(1) + 'px'); app.style.setProperty('--r', Math.max(0, at.r).toFixed(1) + 'px');
    lens.style.opacity = at.r > 4 && at.r < 200 ? 1 : 0;
    if (!still) {
      const gone = clamp(-stage.getBoundingClientRect().top / stage.offsetHeight, 0, 1);
      stage.style.setProperty('--ry', (at.tx * 9).toFixed(2) + 'deg'); stage.style.setProperty('--rx', (gone * 24 - at.ty * 7).toFixed(2) + 'deg');
    }

    if (approve && auto && !inside && !busy && width === goal) { askFor += dt; if (askFor > 1500) pressForThem(); }
    const moving = Math.abs(goal - width) > .1 || Math.abs(at.r - r) > .3 || Math.hypot(want.x - at.x, want.y - at.y) > .3 || Math.hypot(want.tx - at.tx, want.ty - at.ty) > .001;
    if (sleepers.length || moving || auto) raf = requestAnimationFrame(tick); else last = 0;
  }
  const wake = () => { if (!raf && built && isOn() && seen) raf = requestAnimationFrame(tick); };

  /* ---------- What plays ---------- */
  async function land() {
    if (reduced.matches) { hero.classList.add('is-live'); flow(); return; }
    reveal = 1; at.r = 4000;
    const away = { bar: [0, -120, -14, 0], nav: [-190, 30, 0, 34], grid: [-50, 130, 24, -8], chart: [60, 190, -26, 0], panel: [220, -20, 0, -36] };
    app.querySelectorAll('.ah-xray .ah-cell').forEach((c, i) => {
      const [x, y, rx, ry] = away[PARTS[i][0]];
      c.animate([{ opacity: 0, transform: `translate3d(${x}px,${y}px,260px) rotateX(${rx}deg) rotateY(${ry}deg)` }, { opacity: 1, offset: .35 }, { opacity: 1, transform: 'none' }], { duration: 1150, delay: 150 + i * 110, easing: EASE, fill: 'backwards' });
    });
    await wait(1850);
    want.x = at.x = app.offsetWidth * .62; want.y = at.y = app.offsetHeight * .45;
    at.r = Math.hypot(app.offsetWidth, app.offsetHeight);
    hero.classList.add('is-live');
    busy = true; reveal = 0;
    flow();
    await wait(1500);
    busy = false;
    if (max < 620) return;
    await wait(2600);
    for (const [n, ms] of [['tablet', 1500], ['phone', 2100], ['desktop', 0]]) {
      if (touched || inside || !auto) { if (!touched) resize(max); return; }
      resize(widthFor(n));
      await wait(ms);
    }
  }

  const count = () => {
    const n = app.querySelectorAll('.ah-row.is-done').length;
    hero.querySelector('.ah-count').textContent = `${n} of ${ROWS.length} mapped`;
    hero.querySelector('.ah-meter i').style.transform = `scaleX(${n / ROWS.length})`;
  };
  async function type(s) {
    if (reduced.matches) { say.textContent = s; return; }
    for (let i = 2; i < s.length + 2; i += 2) { say.textContent = s.slice(0, i); await wait(34); }
  }
  async function flow() {
    const mine = ++run, plan = hero.querySelector('.ah-plan');
    while (mine === run) {
      for (let f = 0; f < FIELDS.length; f++) {
        const rows = [...app.querySelectorAll(`.ah-row[data-f="${f}"]`)];
        rows.forEach(r => r.classList.add('is-asked'));
        go.setAttribute('aria-disabled', 'true');
        plan.dataset.step = 1;
        await type(`Map “${FIELDS[f][0]}” to ${FIELDS[f][1]} in three rows?`);
        go.removeAttribute('aria-disabled'); go.classList.add('is-ready'); askFor = 0; plan.dataset.step = 2;
        await new Promise(done => { approve = done; wake(); });
        approve = null; go.classList.remove('is-ready'); go.setAttribute('aria-disabled', 'true');
        say.textContent = 'Approved. Three rows mapped.'; plan.dataset.step = 3;
        hero.querySelector(`.ah-chart [data-f="${f}"]`).classList.add('is-done');
        for (const r of rows) { r.classList.remove('is-asked'); r.classList.add('is-done'); count(); await wait(150); }
        plan.dataset.step = 4;
        await wait(1700);
      }
      say.textContent = 'All fields mapped, each one approved.';
      await wait(3200);
      app.querySelectorAll('.is-done').forEach(e => e.classList.remove('is-done'));
      count();
      await wait(700);
    }
  }
  /* With no pointer on the screen, a drawn cursor walks over and presses Approve. */
  async function pressForThem() {
    busy = true;
    const place = () => {
      let x = go.offsetWidth * .6, y = go.offsetHeight * .55;
      for (let e = go; e && e !== app; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
      return `translate(${x}px,${y}px)`;
    };
    ghost.style.transform = `translate(${app.offsetWidth * .5}px,${app.offsetHeight * .8}px)`;
    ghost.getBoundingClientRect();
    ghost.classList.add('is-out');
    ghost.style.transform = place();
    await wait(1000);
    if (approve && auto && !inside) {
      ghost.style.transform = place() + ' scale(.8)'; go.classList.add('is-pressed');
      await wait(170);
      go.classList.remove('is-pressed'); ghost.style.transform = place();
      approve?.();
    }
    await wait(500);
    ghost.classList.remove('is-out');
    busy = false; askFor = 0;
  }

  let landed = false;
  /* The headline: type one phrase, hold it, clear it, then start the next. All
     phrases share one space that fits the longest, so nothing below moves, and
     letters are uncovered instead of inserted. Pausing motion leaves the current
     phrase complete; reduced motion shows the first one and never rotates. */
  async function rotateHeadline() {
    const line = intro.querySelector('.arc-headline'), range = document.createRange();
    const phrases = [...line.querySelectorAll('.ah-phrase')].map(el => ({ el, words: [...el.querySelectorAll('.ah-word > span')] }));
    phrases.forEach(p => { p.size = p.words.reduce((n, w) => n + w.firstChild.length, 0); });
    const caret = make('i', 'ah-caret', '');
    caret.setAttribute('aria-hidden', 'true');
    caret.hidden = reduced.matches || !auto;
    line.append(caret);
    const sleep = ms => new Promise(done => setTimeout(done, ms));
    const still = () => !auto || reduced.matches || !isOn();
    const show = (p, count) => {
      let left = count, mark = null;
      phrases.forEach(o => { o.el.style.visibility = o === p ? 'visible' : 'hidden'; });
      p.words.forEach(w => {
        const text = w.firstChild, n = clamp(left, 0, text.length), box = w.getBoundingClientRect();
        left -= text.length;
        let edge = box.left;
        if (n) { range.setStart(text, n - 1); range.setEnd(text, n); edge = range.getBoundingClientRect().right; }
        w.style.clipPath = n === text.length ? '' : n ? `inset(-20% ${Math.max(.1, box.right - edge)}px -20% -5%)` : 'inset(0 100% 0 0)';
        if (n || !mark) mark = { w, box, edge };
      });
      const base = line.getBoundingClientRect();
      caret.style.color = getComputedStyle(mark.w).color;
      caret.style.height = mark.box.height + 'px';
      caret.style.transform = `translate(${mark.edge - base.left + 3}px,${mark.box.top - base.top}px)`;
    };
    // Resolves true if motion was stopped and has since been started again.
    const rest = async p => {
      if (!still()) return false;
      show(reduced.matches ? phrases[0] : p, Infinity);
      caret.hidden = true;
      while (still()) await sleep(400);
      caret.hidden = false;
      return true;
    };
    const hold = async (p, ms) => { for (let t = 0; t < ms; t += 100) { if (await rest(p)) t = 0; await sleep(100); } };
    show(phrases[0], still() ? Infinity : 0);
    await sleep(500);
    for (let i = 0; ; i = (i + 1) % phrases.length) {
      let p = phrases[i];
      caret.classList.remove('is-waiting');
      for (let n = 1; n <= p.size; n++) { if (await rest(p)) break; show(p, n); await sleep(78 + n * 37 % 26); }
      show(p, Infinity);
      caret.classList.add('is-waiting');
      await hold(p, 2400);
      // Wait for the visitor to come back before moving on.
      while (document.hidden || intro.getBoundingClientRect().bottom < 0) await sleep(400);
      caret.classList.remove('is-waiting');
      for (let n = p.size - 1; n >= 0; n--) { if (await rest(p)) n = p.size - 1; show(p, n); await sleep(36); }
      await sleep(450);
    }
  }

  function sync() {
    if (!isOn()) return;
    if (!built) build();
    fit();
    // Wait for the layout of the view to settle, then play once.
    if (!landed) { landed = true; requestAnimationFrame(() => { fit(); hero.classList.add('is-landing'); rotateHeadline(); intro.classList.add('ah-in'); land(); }); }
    wake();
  }
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('scroll', wake, { passive: true });
  reduced.addEventListener('change', () => { if (built) { auto = !reduced.matches; showPause(); wake(); } });
  document.addEventListener('portfolio:viewchange', sync);
  sync();
})();
