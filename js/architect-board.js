/* Frontend Architect view: Courses as sticky notes on a board, and the footer
   workbench. Course names, dates, types, links and counts are read from the
   original section, which stays in the DOM; its drawer still opens from here. */
(() => {
  'use strict';
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const courses = document.getElementById('courses'), legal = $('#contact .f-legal') || $('.f-legal');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const isOn = () => root.dataset.profileView === 'cozy';
  const text = (el, s) => (s ? el && $(s, el) : el)?.textContent.replace(/\s+/g, ' ').trim() || '';
  const safe = v => v.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const make = (tag, cls, html) => { const el = document.createElement(tag); el.className = cls; el.innerHTML = html; return el; };

  /* ---------- Sticky notes ---------- */
  const KIND = { badge: 'Badge', certificate: 'Certificate', completed: 'Completed' };
  const FIRST = 15;
  function board() {
    const anchor = courses && $('.cs-kpis', courses);
    if (!anchor) return;
    const sets = $$('.cs-src[data-group="learn"]', courses).map((s, n) => ({ key: s.dataset.csSrc, name: s.dataset.name, n, items: $$('li[data-kind]', s) }));
    // Take turns between academies, credentials first, so the first notes show the range.
    const queues = sets.map(s => [...s.items].sort((a, b) => (a.dataset.kind === 'completed') - (b.dataset.kind === 'completed')).map(li => ({ li, s })));
    const notes = [];
    while (queues.some(q => q.length)) queues.forEach(q => q.length && notes.push(q.shift()));
    const note = ({ li, s }, i) => {
      const a = $('a', li), kind = li.dataset.kind, when = text(li, 'time');
      const inner = `<span class="abd-t">${safe(text(li, '.cs-t'))}</span><span class="abd-m"><b>${KIND[kind] || safe(kind)}</b> ${safe(s.name)}${when ? `<br>${safe(when)}` : ''}</span>`;
      return `<li class="abd-n${s.n}" data-of="${s.key}" style="--r:${[-2.4, 1.6, -1, 2.6, -1.8, .9, 2][i % 7]}deg">${a ? `<a href="${safe(a.getAttribute('href'))}" target="_blank" rel="noopener noreferrer" aria-description="Opens in a new tab">${inner}</a>` : `<div>${inner}</div>`}</li>`;
    };
    const profiles = $$('.cs-codec', courses).map(t => {
      const label = text(t, '.cs-big small'), big = text(t, '.cs-big').slice(0, -label.length || undefined).trim();
      const mini = $$('.cs-minis > span', t).find(m => m.textContent.trim().startsWith('Solved'));
      const more = mini ? `${big} ${label}` : $$('.cs-legend > span', t).map(x => text(x)).join(', ') || 'Practice profile';
      return { key: t.dataset.csOpen, name: text(t, '.cs-name'), n: mini ? text(mini, 'b') : big, more };
    });
    const next = $('.cr-next', courses);
    const el = make('div', 'arc-board', `
      <ul class="abd-totals">${$$('.cs-kpis button', courses).map(b => `<li><button type="button" data-abd-open="${b.dataset.csOpen}" aria-haspopup="dialog"><b>${text(b, 'b')}</b> ${safe(text(b, 'span'))}</button></li>`).join('')}</ul>
      <div class="abd-tabs" role="group" aria-label="Show notes from"><button type="button" data-from="" aria-pressed="true">All <span>${notes.length}</span></button>${sets.map(s => `<button type="button" class="abd-n${s.n}" data-from="${s.key}" aria-pressed="false">${safe(s.name)} <span>${s.items.length}</span></button>`).join('')}</div>
      <div class="abd-wall"><ul class="abd-notes" id="abd-notes">${notes.map(note).join('')}</ul>
        <button type="button" class="abd-more" aria-expanded="false" aria-controls="abd-notes"></button></div>
      <h3>Problem solving</h3>
      <ul class="abd-notes abd-code">${profiles.map((p, i) => `<li class="abd-n${[2, 1, 3][i % 3]}" style="--r:${[-1.4, 1, -.8][i % 3]}deg;--n:${i}"><button type="button" data-abd-open="${p.key}" aria-haspopup="dialog"><span class="abd-t">${safe(p.name)}</span><span class="abd-big"><b>${safe(p.n)}</b> solved</span><span class="abd-m">${safe(p.more)}</span></button></li>`).join('')}</ul>
      ${next ? `<p class="abd-next"><span>${safe(text(next, 'b'))}</span> ${safe(text(next, ':scope > span'))}</p>` : ''}`);
    anchor.before(el);
    const all = $$('.abd-wall li', el), tabs = $$('[data-from]', el), more = $('.abd-more', el);
    let from = '', open = false;
    const show = () => {
      let shown = 0;
      all.forEach((li, i) => { const yes = from ? li.dataset.of === from : open || i < FIRST; li.hidden = !yes; if (yes) li.style.setProperty('--n', Math.min(shown++, 24)); });
      more.hidden = !!from;
      more.setAttribute('aria-expanded', String(open));
      more.textContent = open ? 'Show fewer notes' : `Show all ${all.length} notes`;
    };
    // Restart the drop so a changed board pins its notes again.
    const drop = () => { el.classList.remove('is-in'); void el.offsetWidth; el.classList.add('is-in'); };
    // The drawer writes the dial's colours inline; swap them for this view's palette.
    const repaint = () => $$('#csDrawer .cs-ring').forEach(r => r.style.setProperty('--ring-bg', r.style.getPropertyValue('--ring-bg').replaceAll('#16a34a', 'var(--f2)').replaceAll('#f59e0b', 'var(--f5)').replaceAll('#dc2626', 'var(--f3)')));
    let opener = null;
    el.addEventListener('click', e => {
      const tab = e.target.closest('[data-from]'), to = e.target.closest('[data-abd-open]');
      if (tab) { from = tab.dataset.from; tabs.forEach(t => t.setAttribute('aria-pressed', String(t === tab))); show(); drop(); }
      else if (e.target.closest('.abd-more')) { open = !open; show(); if (!open) more.scrollIntoView({ block: 'center' }); }
      else if (to) { opener = to; $$('[data-cs-open]', courses).find(x => x.dataset.csOpen === to.dataset.abdOpen)?.click(); repaint(); }
    });
    document.getElementById('csDrawer')?.addEventListener('close', () => { opener?.focus({ preventScroll: true }); opener = null; });
    show();
    if ('IntersectionObserver' in window) new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { el.classList.add('is-in'); o.disconnect(); } }, { rootMargin: '0px 0px -25% 0px' }).observe($('.abd-wall', el));
    else el.classList.add('is-in');
  }

  /* ---------- Footer: the workbench ---------- */
  // Each part: its place on the library shelf, then in three layouts of the screen.
  const PARTS = [
    ['abn-bar', [56, 118, 54, 14], [384, 104, 332, 20], [384, 104, 332, 20], [384, 104, 332, 20]],
    ['abn-side', [122, 104, 16, 28], [384, 132, 66, 172], [650, 132, 66, 172], [384, 276, 332, 28]],
    ['abn-hero', [150, 104, 46, 28], [458, 132, 170, 74], [384, 132, 258, 50], [384, 132, 162, 136]],
    ['abn-card', [208, 108, 30, 24], [636, 132, 80, 74], [384, 190, 82, 114], [554, 132, 77, 64]],
    ['abn-card', [60, 206, 30, 24], [458, 214, 80, 90], [474, 190, 80, 114], [639, 132, 77, 64]],
    ['abn-card', [102, 206, 30, 24], [546, 214, 80, 90], [562, 190, 80, 114], [554, 204, 162, 28]],
    ['abn-cta', [146, 216, 46, 14], [644, 278, 64, 20], [570, 146, 62, 22], [644, 242, 72, 26]]
  ];
  const mobile = [[[884, 226, 62, 12], [884, 244, 62, 40], [884, 290, 28, 36], [918, 290, 28, 36], [884, 332, 62, 14]], [[884, 226, 62, 12], [884, 244, 28, 40], [918, 244, 28, 40], [884, 290, 62, 36], [884, 332, 62, 14]], [[884, 226, 62, 12], [884, 244, 62, 24], [884, 274, 62, 24], [884, 304, 62, 22], [884, 332, 62, 14]]];
  const box = ([x, y, w, h], cls, r = 4) => `<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
  function bench() {
    if (!legal) return;
    const spine = (x, y, w, h, n, t) => `<g class="spine s${n}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3"/><text transform="translate(${x + w / 2 + 4} ${y + h - 9}) rotate(-90)">${t}</text></g>`;
    const el = make('div', 'arc-bench', `<svg viewBox="0 0 1100 420" aria-hidden="true" focusable="false">
      <g class="far"><path class="glow" d="M443 380A205 205 0 1 1 657 380Z"/>
        <path class="wood" d="M34 134H256V142H34ZM34 232H256V240H34ZM34 338H256V346H34Z"/>${PARTS.map(p => box(p[1], 'slot', 3)).join('')}
        ${[['Buttons', 0], ['Inputs', 1], ['Tables', 2], ['Dialogs', 3], ['Menus', 4]].map(([t, n], i) => spine(56 + i * 32, 256 + i % 2 * 6, 27, 82 - i % 2 * 6, n, t)).join('')}<path class="leaf" d="M226 338c-22-14-20-40-8-52 10 14 14 30 8 52c-2-24 8-42 24-46 4 20-4 38-24 46z"/>
        <g class="tokens"><rect class="paper" x="812" y="52" width="232" height="112" rx="12"/><text class="cap" x="832" y="80">Color tokens</text>${[0, 1, 2, 3, 4].map(i => `<g class="token" data-tone="${i}"><circle class="t${i}" cx="${848 + i * 40}" cy="120" r="15"/></g>`).join('')}</g></g>
      <path class="desk" d="M-2000 380H3100"/>
      <g class="laptop"><rect class="abn-shell" x="368" y="86" width="364" height="236" rx="14"/><rect class="glass" x="378" y="96" width="344" height="216" rx="7"/><path class="abn-shell" d="M330 356L368 322H732L770 356Q770 378 752 378H348Q330 378 330 356Z"/><path class="keys" d="M386 334H714M376 345H724M480 362H620"/></g>
      <g class="phone"><rect class="abn-shell" x="874" y="212" width="82" height="166" rx="13"/><rect class="glass" x="880" y="220" width="70" height="150" rx="8"/>${mobile[0].map((b, i) => box(b, 'mini m' + i, 3)).join('')}</g>
      <g class="mug"><path class="steam" d="M1004 318q-8-12 0-22t0-22M1022 318q-8-12 0-22t0-22"/><path class="cup" d="M990 328H1036V366Q1036 378 1024 378H1002Q990 378 990 366Z"/><path class="ear" d="M1036 338q17 0 17 13t-17 13"/></g>
      <g class="parts">${PARTS.map((p, i) => box(p[2], `part ${p[0]} p${i}`, 5)).join('')}</g>
      <path class="cursor" d="M0 0L0 24L6 18L11 29L16 27L11 16H20Z"/></svg>
      <button type="button" class="abn-toggle">Pause</button>`);
    legal.before(el);
    const svg = $('svg', el), parts = $$('.part', el), minis = $$('.mini', el), cursor = $('.cursor', el), toggle = $('.abn-toggle', el);
    const small = matchMedia('(max-width: 719px)');
    let step = 0, tone = 0, playing = true, seen = false, timer = 0;
    const put = (r, [x, y, w, h]) => Object.assign(r.style, { x: x + 'px', y: y + 'px', width: w + 'px', height: h + 'px' });
    const paint = n => { tone = n; el.dataset.tone = n; $$('.token', el).forEach((t, i) => t.classList.toggle('is-now', i === n)); };
    const lay = n => {
      step = n;
      parts.forEach((r, i) => { r.style.transitionDelay = i * 70 + 'ms'; put(r, PARTS[i][n + 1]); });
      minis.forEach((r, i) => put(r, mobile[Math.max(0, n - 1)][i]));
      const [x, y, w, h] = PARTS[6][n + 1];
      cursor.style.transform = `translate(${x + w * .7}px,${y + h * .6}px)`;
    };
    const next = () => { lay(step % 3 + 1); paint((tone + 1) % 5); };
    const run = () => { clearInterval(timer); timer = 0; if (seen && playing && !reduced.matches && isOn()) timer = setInterval(() => { if (!document.hidden) next(); }, 2600); };
    const frame = () => svg.setAttribute('viewBox', small.matches ? '322 60 456 330' : '0 0 1100 420');
    toggle.addEventListener('click', () => { playing = !playing; toggle.textContent = playing ? 'Pause' : 'Play'; toggle.setAttribute('aria-label', playing ? 'Pause the workbench' : 'Play the workbench'); el.classList.toggle('is-still', !playing); run(); });
    toggle.setAttribute('aria-label', 'Pause the workbench');
    // Pointing at a token paints the screen with it; pointing at the laptop rearranges it.
    svg.addEventListener('pointerover', e => { const t = e.target.closest('.token'); if (t) { paint(+t.dataset.tone); run(); } });
    $('.laptop', el).addEventListener('pointerenter', () => { if (step && !reduced.matches) { next(); run(); } });
    svg.addEventListener('click', () => { if (!reduced.matches) { next(); run(); } });
    svg.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || reduced.matches) return; const r = svg.getBoundingClientRect(); el.style.setProperty('--px', ((e.clientX - r.left) / r.width - .5).toFixed(3)); el.style.setProperty('--py', ((e.clientY - r.top) / r.height - .5).toFixed(3)); });
    svg.addEventListener('pointerleave', () => { el.style.setProperty('--px', 0); el.style.setProperty('--py', 0); });
    small.addEventListener('change', frame);
    reduced.addEventListener('change', () => { if (reduced.matches) lay(1); run(); });
    document.addEventListener('portfolio:viewchange', run);
    frame(); paint(0);
    if (reduced.matches || !('IntersectionObserver' in window)) lay(1);
    else {
      lay(0);
      new IntersectionObserver(([e]) => { seen = e.isIntersecting; el.classList.toggle('is-away', !seen); if (seen && !step) setTimeout(() => { if (!step) lay(1); }, 350); run(); }, { threshold: .35 }).observe(svg);
    }
  }

  let built = false;
  function sync() { if (isOn() && !built) { built = true; board(); bench(); } }
  document.addEventListener('portfolio:viewchange', sync);
  sync();
})();
