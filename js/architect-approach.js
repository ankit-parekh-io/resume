/* Frontend Architect view: Approach as a working loop. Each principle is a small
   live diagram around one hub. The loop moves on by itself while it is on screen;
   pointing at, focusing or choosing a principle takes over. Wording comes from
   the original section, which stays in the DOM for the other views and print. */
(() => {
  'use strict';
  const root = document.documentElement;
  const source = document.querySelector('#approach .a-quote');
  if (!source) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const isOn = () => root.dataset.profileView === 'cozy';
  const wide = () => innerWidth >= 900;
  const text = el => el?.textContent.replace(/\s+/g, ' ').trim() || '';
  const safe = v => v.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const DWELL = 4800;

  const label = (x, y, s) => `<text x="${x}" y="${y}">${s}</text>`;
  const svg = inner => `<svg class="apr-art" viewBox="0 0 320 150" aria-hidden="true" focusable="false">${inner}</svg>`;
  // One short line and one diagram per principle, matched by its title.
  const PARTS = {
    // AI runs through every layer instead of sitting on top.
    'AI as a system layer': ['Wired in, never bolted on.', svg(`
      ${['Navigation', 'State', 'Contracts'].map((n, i) => `<g class="apr-layer" style="--n:${i}"><rect x="${22 + i * 10}" y="${14 + i * 44}" width="256" height="34" rx="9"/>${label(42 + i * 10, 36 + i * 44, n)}</g>`).join('')}
      <path class="apr-wire" d="M226 2V148"/><path class="apr-flow" pathLength="100" d="M226 2V148"/>
      ${[0, 1, 2].map(i => `<circle class="apr-port" style="--n:${i}" cx="226" cy="${31 + i * 44}" r="7"/>`).join('')}`)],
    // Context leads to a plan, the plan to an outcome, and the outcome back to context.
    'Frontend in the decision loop': ['What users do shapes the next plan.', svg(`
      <ellipse class="apr-wire" cx="160" cy="75" rx="104" ry="52"/><ellipse class="apr-flow" pathLength="100" cx="160" cy="75" rx="104" ry="52"/>
      ${[['Context', 56, 75], ['Plan', 212, 31], ['Outcome', 212, 119]].map(([n, x, y], i) => `<g class="apr-stop" style="--n:${i}"><rect x="${x - 43}" y="${y - 17}" width="86" height="34" rx="17"/>${label(x, y + 5, n)}</g>`).join('')}`)],
    // Steps run in order; one fails, is retried, and the run goes on.
    'Execution, not only answers': ['Steps that run, retry and finish.', svg(`
      <path class="apr-wire" d="M40 88H280"/><path class="apr-run" pathLength="100" d="M40 88H280"/>
      <path class="apr-retry" pathLength="100" d="M200 66C196 26 124 26 120 66"/>
      ${[40, 120, 200, 280].map((x, i) => `<g class="apr-step${i === 2 ? ' is-retry' : ''}" style="--n:${i}"><circle cx="${x}" cy="88" r="19"/><path class="apr-tick" pathLength="100" d="M${x - 8} 88l6 6 11-12"/>${i === 2 ? `<path class="apr-cross" d="M${x - 6} 82l12 12M${x + 6} 82l-12 12"/>` : ''}</g>`).join('')}
      ${label(160, 24, 'Retry')}${[['Plan', 40], ['Read', 120], ['Act', 200], ['Done', 280]].map(([n, x]) => label(x, 132, n)).join('')}`)],
    // Blocks land inside clear boundaries.
    'Architecture-first delivery': ['Clear boundaries that last.', svg(`
      <rect class="apr-bound" pathLength="100" x="34" y="8" width="252" height="134" rx="10"/>
      ${[[46, 98, 228, 32, 'Foundation'], [46, 56, 108, 34, 'Modules'], [166, 56, 108, 34, 'Contracts'], [46, 20, 228, 28, 'Product']].map(([x, y, w, h, n], i) => `<g class="apr-block" style="--n:${i}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/>${label(x + w / 2, y + h / 2 + 5, n)}</g>`).join('')}`)]
  };

  let el, cards, wires, toggle, ring, built = false, now = 0, seen = false, playing = true, spent = 0, last = 0, raf = 0;

  function build() {
    const items = [...document.querySelectorAll('#approach .a-mini b')].map(b => [text(b), text(b.nextElementSibling)]);
    el = document.createElement('div');
    el.className = 'arc-approach';
    const quad = i => { const p = a => `${(110 + 100 * Math.cos(a)).toFixed(1)} ${(110 + 100 * Math.sin(a)).toFixed(1)}`, s = Math.PI + i * Math.PI / 2 + .07; return `M${p(s)}A100 100 0 0 1 ${p(s + Math.PI / 2 - .14)}`; };
    el.innerHTML = `
      <svg class="apr-wires" aria-hidden="true">${items.map((_, i) => `<g class="apr-c${i}"><path/><path class="apr-pulse" pathLength="100"/></g>`).join('')}</svg>
      <div class="apr-hub"><svg viewBox="0 0 220 220" aria-hidden="true">${items.map((_, i) => `<g class="apr-c${i}"><path class="apr-arc" d="${quad(i)}"/><path class="apr-time" pathLength="100" d="${quad(i)}"/></g>`).join('')}</svg>
        <blockquote>${safe(text(source.querySelector('blockquote p')))}</blockquote>
        <button type="button" class="apr-toggle"></button></div>
      <ol>${items.map(([h, p], i) => { const [short, art] = PARTS[h] || [p, '']; return `<li class="apr-card apr-c${i}" style="--i:${i}"><div class="apr-tilt">${art}<h3><button type="button" aria-pressed="false">${safe(h)}</button></h3><p>${safe(short)}</p></div></li>`; }).join('')}</ol>`;
    source.after(el);
    cards = [...el.querySelectorAll('.apr-card')];
    wires = [...el.querySelectorAll('.apr-wires g')];
    ring = [...el.querySelectorAll('.apr-hub g')];
    toggle = el.querySelector('.apr-toggle');
    toggle.addEventListener('click', () => { playing = !playing; el.classList.toggle('is-still', !playing); relabel(); wake(); });
    cards.forEach((card, i) => {
      const tilt = card.firstElementChild;
      card.querySelector('button').addEventListener('click', () => pick(i));
      card.addEventListener('focusin', () => pick(i));
      card.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') pick(i); });
      card.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse' || reduced.matches) return;
        const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        tilt.style.setProperty('--rx', ((.5 - y) * 9).toFixed(2) + 'deg'); tilt.style.setProperty('--ry', ((x - .5) * 11).toFixed(2) + 'deg');
        tilt.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); tilt.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      });
      card.addEventListener('pointerleave', () => { tilt.style.removeProperty('--rx'); tilt.style.removeProperty('--ry'); });
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => { seen = e.isIntersecting; el.classList.toggle('is-away', !seen); wake(); }).observe(el);
      new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { el.classList.add('is-in'); o.disconnect(); } }, { rootMargin: '0px 0px -22% 0px' }).observe(el);
      // On one column the principle in the middle of the screen is the live one.
      const middle = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !wide()) pick(cards.indexOf(e.target)); }), { rootMargin: '-42% 0px -42% 0px' });
      cards.forEach(c => middle.observe(c));
    } else { seen = true; el.classList.add('is-in'); }
    if ('ResizeObserver' in window) new ResizeObserver(route).observe(el);
    built = true;
    relabel();
    pick(0);
  }
  function relabel() { toggle.textContent = playing ? 'Pause' : 'Play'; toggle.setAttribute('aria-label', playing ? 'Pause the loop' : 'Play the loop'); }
  function pick(i) {
    if (i !== now || !cards[i].classList.contains('is-now')) spent = 0;
    now = i;
    [cards, wires, ring].forEach(list => list.forEach((x, n) => x.classList.toggle('is-now', n === i)));
    cards.forEach((c, n) => c.querySelector('button').setAttribute('aria-pressed', String(n === i)));
    el.dataset.now = i;
    clock();
    wake();
  }
  const clock = () => ring.forEach((g, n) => g.lastElementChild.style.setProperty('--p', n === now ? (playing && !reduced.matches && wide() ? spent / DWELL * 100 : 100).toFixed(1) : 0));
  // A principle being pointed at or focused keeps the loop waiting.
  const held = () => cards.some(c => c.matches(':hover') || c.contains(document.activeElement));
  function tick(t) {
    raf = 0;
    if (!built || !isOn() || !seen || document.hidden || !playing || reduced.matches || !wide()) { last = 0; if (built) clock(); return; }
    if (last && !held()) spent += Math.min(100, t - last);
    last = t;
    if (spent >= DWELL) { pick((now + 1) % cards.length); return; }
    clock();
    raf = requestAnimationFrame(tick);
  }
  const wake = () => { if (!raf && built && isOn()) raf = requestAnimationFrame(tick); };
  // Connectors run from the hub's edge to the facing corner of each card.
  function route() {
    if (!isOn() || !wide()) return;
    const h = el.querySelector('.apr-hub'), r = h.offsetWidth / 2, cx = h.offsetLeft + r, cy = h.offsetTop + r;
    cards.forEach((c, i) => {
      // Layout boxes, so an entrance or a tilt in progress does not bend the line.
      const left = i === 0 || i === 3, top = i < 2, x = c.offsetLeft + (left ? c.offsetWidth : 0), y = c.offsetTop + c.offsetHeight * (top ? .62 : .38);
      const a = Math.atan2((top ? -1 : 1), (left ? -1 : 1)), sx = cx + Math.cos(a) * r, sy = cy + Math.sin(a) * r;
      const d = `M${sx.toFixed(1)} ${sy.toFixed(1)}C${(sx + (x - sx) * .3).toFixed(1)} ${y.toFixed(1)} ${(sx + (x - sx) * .5).toFixed(1)} ${y.toFixed(1)} ${x} ${y.toFixed(1)}`;
      wires[i].querySelectorAll('path').forEach(p => p.setAttribute('d', d));
    });
  }
  function sync() {
    if (!isOn()) return;
    if (!built) build();
    requestAnimationFrame(route);
    wake();
  }
  document.addEventListener('visibilitychange', wake);
  addEventListener('resize', () => { if (built) { route(); wake(); } });
  reduced.addEventListener('change', () => { if (built) { clock(); wake(); } });
  document.addEventListener('portfolio:viewchange', sync);
  sync();
})();
