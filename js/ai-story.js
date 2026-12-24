/* AI Engineer view: one agent run, scrolled from start to finish. A single field
   of dots re-forms at every step: a core that assembles, attention over a sentence,
   retrieval, a plan, an approval gate the visitor opens, evals and rollout.
   Every claim is already stated elsewhere on the page; the drawings are
   illustrations. Reduced motion gets the same steps without the animation. */
(() => {
  'use strict';
  const root = document.documentElement;
  const intro = document.querySelector('.profile-intro');
  if (!intro) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const isOn = () => root.dataset.profileView === 'minimalist';
  const icon = (id, size = 18) => `<svg class="ic" width="${size}" height="${size}" aria-hidden="true"><use href="#${id}"></use></svg>`;
  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const NEW_TAB = 'target="_blank" rel="noopener noreferrer" aria-description="Opens in a new tab"';
  // Words of the example request, with how much each one matters.
  const WORDS = [['Fill', .5], ['in', .12], ['missing', .8], ['titles', 1], ['for', .1], ['these', .22], ['SKUs', .92]];

  const chapters = [
    { id: 'start', name: 'Start', copy: `
        <p class="aie-name" role="heading" aria-level="1">Hi, I am Ankit Parekh<svg class="aie-hand" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 11V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2"/><path d="M14 10V4a2 2 0 0 0-2-2a2 2 0 0 0-2 2v2"/><path d="M10 10.5V6a2 2 0 0 0-2-2a2 2 0 0 0-2 2v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/></svg></p>
        <h2 class="aie-hero">I take AI from demos to <mark>reliable products.</mark></h2>
        <p>14+ years of experience across enterprise architecture, customer engagement and production AI.</p>
        <p class="aie-status"><span><i aria-hidden="true"></i>Available immediately</span> Mumbai · Open to relocation · Remote</p>
        <p class="aie-actions"><a class="btn primary" href="#selected">See the work</a><a class="btn" href="https://ankit-parekh.org/AnkitParekh_Resume.pdf" ${NEW_TAB}>View résumé</a><a class="btn" href="#contact">Contact me</a></p>`,
      visual: '' },
    { id: 'read', name: 'Read', copy: `
        <h2>A run starts with <mark>what someone needs.</mark></h2>
        <p>I worked directly with enterprise customers to understand their pain points in supplier onboarding, product catalog mapping and SKU validation.</p>`,
      visual: `<p class="aie-words" aria-hidden="true">${WORDS.map(([w, a]) => `<span style="--a:${a}">${w}</span>`).join('')}</p>` },
    { id: 'retrieve', name: 'Retrieve', copy: `
        <h2>Find the evidence <mark>before answering.</mark></h2>
        <p>Hybrid retrieval pulls the relevant passages first, so the assistant answers with citations. The platform behind it holds about 10M SKUs.</p>`,
      visual: `<ol class="aie-cites" aria-hidden="true"><li><b>1</b>Supplier record</li><li><b>2</b>Distributor rule</li><li><b>3</b>Catalog entry</li></ol>` },
    { id: 'plan', name: 'Plan', copy: `
        <h2>Write the plan down <mark>before anything runs.</mark></h2>
        <p>Every step comes from a deterministic action catalog, and is marked as a read or a write. If a step fails, the agent plans again.</p>`,
      visual: `<ol class="aie-plan" aria-hidden="true"><li>Find the matching SKUs<em>Read</em></li><li>Draft the new titles<em>Read</em></li><li class="is-write">Apply the changes<em>Write</em></li></ol>` },
    { id: 'approve', name: 'Approve', copy: `
        <h2>Reads run. Writes <mark>wait for a person.</mark></h2>
        <p>Consequential actions stop at the gate until someone approves them. This one is waiting for you.</p>`,
      visual: `<div class="aie-gate"><p class="aie-lane" aria-hidden="true">Reads</p><i class="aie-bar" aria-hidden="true"></i>
        <div class="aie-ask"><button type="button" class="btn primary">Approve the write</button><p role="status"></p></div></div>` },
    { id: 'check', name: 'Check', copy: `
        <h2>Evals decide <mark>what ships.</mark></h2>
        <p>I built the evaluation harnesses and release gates that check agent behavior before rollout. A failed check keeps the release closed.</p>`,
      visual: `<div class="aie-evals" aria-hidden="true"><div class="aie-cells"></div><p><span>Release gate</span><b>Closed</b></p></div>` },
    { id: 'live', name: 'Live', copy: `
        <h2>Live with <mark>11 customer organizations.</mark></h2>
        <p>I led the AI multi-agent assistant end to end, from the Angular client to the NestJS service. Every run is audited.</p>
        <p class="aie-actions"><a class="btn primary" href="#selected">See how it was built</a></p>`,
      visual: '<p class="aie-eleven" aria-hidden="true">11</p>' }
  ];

  let story, stage, canvas, ctx, visual, steps, panes, spans, gateButton, gateNote, evalNote;
  let active = -1, enteredAt = 0, approvedAt = 0, held = 0, running = 0, last = 0, visible = false, dirty = true;
  const opening = document.createElement('div');
  opening.className = 'wrap aie-opening';
  let W = 0, H = 0, box = null, marks = {}, colors = [], pointer = null;

  /* ---------- The dots ---------- */
  let N = 0, dots = null;
  // A fixed seed keeps the drawing identical on every visit.
  let seed = 11;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const gauss = () => (rand() + rand() + rand() + rand() - 2) / 1.15;
  function makeDots(n) {
    N = n; seed = 11;
    dots = Array.from({ length: n }, () => ({
      x: rand() * W, y: rand() * H, r: 0, a: 0, c: 0, sq: false,
      u: rand(), v: rand(), g1: gauss(), g2: gauss(), g3: gauss(), k: 2.6 + rand() * 4.6
    }));
  }
  const INK = 0, HOT = 1, RISK = 2, OK = 3;
  const out = { x: 0, y: 0, r: 0, a: 1, c: INK, sq: false, jump: false };
  const set = (x, y, r, a, c, sq = false, jump = false) => { out.x = x; out.y = y; out.r = r; out.a = a; out.c = c; out.sq = sq; out.jump = jump; };

  const CLUSTERS = [[-.12, .02, .5], [-.95, -.62, -.2], [.62, -.86, -.35], [-.85, .74, .1], [.6, .92, -.4]];
  const formations = {
    // Left is noise, right is order. The pointer pulls nearby dots into line.
    // With js/ai-hud.js loaded, the dots build its central core instead.
    start(d, i, t) {
      if (marks.core) return core(d, i, t);
      const x0 = wide() ? W * .4 : -10, w = W - x0 + 20, h = H - (wide() ? 84 : 44), s = Math.sqrt(w * h / N), cols = Math.ceil(w / s);
      const col = i % cols, row = Math.floor(i / cols), u = (col + .5) / cols;
      const gx = x0 + (col + .5) * s, gy = (row + .5) * s;
      let mess = Math.pow(Math.max(0, 1 - u * 1.25), 1.5) * (wide() ? 150 : 80), hot = u > .5 && Math.sin(row * .42 + col * .3 - t * .9) > .955;
      if (pointer) { const near = Math.hypot(gx - pointer.x, gy - pointer.y); if (near < 130) { mess *= near / 260; hot = near < 105; } }
      const x = gx + d.g1 * mess + Math.sin(t * .5 + d.u * 9) * mess * .16, y = gy + d.g2 * mess + Math.cos(t * .4 + d.v * 9) * mess * .16;
      // Keep the copy and the step bar clear of stray dots.
      const clear = (wide() ? clamp((x - W * .43) / (W * .06)) : 1) * clamp((h + 10 - y) / 16);
      set(x, y, hot ? 4.2 : 1.7 + u * 1.5, (hot ? 1 : .4 + u * .6) * clear, hot ? HOT : INK);
    },
    // Each word collects dots in proportion to its weight.
    read(d, i) {
      const words = marks.words, sum = WORDS.reduce((a, w) => a + w[1], 0);
      let n = 0, before = 0, share = WORDS[0][1] / sum * N;
      while (i >= before + share && n < WORDS.length - 1) { before += share; n++; share = WORDS[n][1] / sum * N; }
      const w = words[n], s = wide() ? 7.6 : 6.2, cols = Math.max(2, Math.floor(w.w / s)), j = Math.floor(i - before);
      set(w.x + (w.w - (cols - 1) * s) / 2 + (j % cols) * s, w.y - 14 - Math.floor(j / cols) * s, 2.5, .92, WORDS[n][1] > .7 ? HOT : INK);
    },
    // Records as points in space. The closest ones light up and become citations.
    retrieve(d, i, t) {
      const c = CLUSTERS[i % 5], spread = i % 5 ? .3 : .2, a = Math.sin(t * .22) * .32;
      const x = c[0] + d.g1 * spread, y = c[1] + d.g2 * spread, z = c[2] + d.g3 * spread;
      const rx = x * Math.cos(a) + z * Math.sin(a), rz = z * Math.cos(a) - x * Math.sin(a), p = 1 / (1.9 - rz * .55);
      const hit = i % 5 === 0 && i < 15, hot = i % 5 === 0 && i < N * .22;
      set(box.x + box.w * (.44 + rx * p * .62), box.y + box.h * (.42 + y * p * .62), hit ? 6 : clamp(p * 3.4, 1.2, 3.4), hot ? 1 : clamp(p * .95 - .12, .18, .8), hot ? HOT : INK);
    },
    // Dots travel around the outline of each planned step.
    plan(d, i, t) {
      const n = i % 3, b = marks.plan[n], per = 2 * (b.w + b.h);
      let q = ((i / N + t * .012) % 1) * per;
      const c = n === 2 ? RISK : INK;
      if (q < b.w) set(b.x + q, b.y, 1.9, .95, c, false, true);
      else if ((q -= b.w) < b.h) set(b.x + b.w, b.y + q, 1.9, .95, c, false, true);
      else if ((q -= b.h) < b.w) set(b.x + b.w - q, b.y + b.h, 1.9, .95, c, false, true);
      else set(b.x, b.y + b.h - (q - b.w), 1.9, .95, c, false, true);
    },
    // Reads flow past. Writes pile up until the gate is opened.
    approve(d, i, t, now) {
      const bar = marks.bar, reads = Math.floor(N * .13);
      if (i < reads) {
        const u = (i / reads + t * .07) % 1;
        set(box.x + u * box.w, marks.lane + Math.sin(i * 2.4) * 7, 2.2, Math.sin(u * Math.PI) * .9, INK, false, true);
        return;
      }
      const s = Math.min(wide() ? 8.4 : 6.6, Math.sqrt((bar.x - 24) * bar.h / (N - reads))), rows = Math.max(4, Math.floor(bar.h / s)), j = i - reads;
      const open = approvedAt && (reduced.matches || now - approvedAt > j * 1.5);
      const col = Math.floor(j / rows), side = open ? 1 : -1;
      set(bar.x + bar.w / 2 + side * (12 + col * s), bar.y + bar.h - (j % rows + .5) * s, 2.7, .95, open ? OK : RISK);
    },
    // One dot per check. A few fail, get fixed, and only then does the gate open.
    check(d, i, t, now, since) {
      const b = marks.cells, s = Math.sqrt(b.w * b.h / N), cols = Math.round(b.w / s), col = i % cols, row = Math.floor(i / cols);
      const rows = Math.ceil(N / cols), done = since > col / cols * 1.7 + d.u * .3, fail = d.v < .035 && since < 3 + d.u * .9;
      set(b.x + (col + .5) * b.w / cols, b.y + (row + .5) * b.h / rows, done && fail ? s * .4 : s * .3, done ? 1 : .22, done ? (fail ? RISK : OK) : INK, true);
    },
    // Eleven groups, one per customer organization.
    live(d, i, t) {
      const n = i % 11, m = Math.floor(i / 11), a = n / 11 * Math.PI * 2 - Math.PI / 2 + Math.sin(t * .12) * .12;
      const s = wide() ? 4.5 : 3.3, r = s * Math.sqrt(m + .5), b = m * 2.39996 + t * .15;
      set(box.x + box.w * (.5 + Math.cos(a) * .4) + Math.cos(b) * r, box.y + box.h * (.47 + Math.sin(a) * .38) + Math.sin(b) * r, m < 14 ? 2.6 : 1.9, .95, m < 14 ? HOT : INK);
    }
  };
  // Six dots in ten wrap a turning globe, two run on tilted orbits and the rest
  // hang in the air around it. The globe leans towards the pointer.
  function core(d, i, t) {
    const c = marks.core, R = c.w / 2, cx = c.x + R, cy = c.y + R, kind = i % 10, big = wide() ? 1 : .72;
    const lean = pointer ? clamp((pointer.x - cx) / W, -1, 1) : 0, nod = .34 + (pointer ? clamp((pointer.y - cy) / H, -1, 1) * .7 : 0);
    if (kind > 7) {
      const x0 = wide() ? W * .42 : 0, x = x0 + d.u * (W - x0) + Math.sin(t * .13 + d.v * 9) * 14 - lean * 26 * d.v, y = d.v * H + Math.cos(t * .11 + d.u * 9) * 14;
      const clear = (wide() ? clamp((x - W * .44) / (W * .08)) : 1) * clamp((H - (wide() ? 190 : 100) - y) / 60);
      set(x, y, (1 + d.u * 1.2) * big, (.16 + d.v * .34) * clear, INK);
      return;
    }
    let x, y, z, r, hot;
    if (kind < 6) {
      const j = Math.floor(i / 10) * 6 + kind, n = N * .6, a = j * 2.39996 + t * .24;
      y = 1 - 2 * (j + .5) / n; const ring = Math.sqrt(1 - y * y);
      x = Math.cos(a) * ring; z = Math.sin(a) * ring; r = R * (.36 + (stage.aihWave?.[0] || 0) * .035);
      hot = Math.abs(y - Math.sin(t * .6) * .9) < .05;
    } else {
      const j = Math.floor(i / 10), side = kind === 6 ? 1 : -1, a = j / (N / 10) * Math.PI * 2 + t * .3 * side, tilt = side * .95;
      x = Math.cos(a); z = Math.sin(a); y = z * Math.sin(tilt); z *= Math.cos(tilt); r = R * (kind === 6 ? .5 : .46);
      hot = j < N / 80;
    }
    const s = Math.sin(lean * .9), k = Math.cos(lean * .9), x1 = x * k + z * s, z1 = z * k - x * s;
    const y1 = y * Math.cos(nod) - z1 * Math.sin(nod), near = (y * Math.sin(nod) + z1 * Math.cos(nod) + 1) / 2;
    set(cx + x1 * r, cy + y1 * r, (.8 + near * 1.7) * big, .16 + near * .84, hot ? HOT : INK);
  }
  // The voice, drawn round the core: the newest sound at the foot, older sound above.
  function voice() {
    const c = marks.core, w = stage.aihWave;
    if (!c || !w) return;
    const R = c.w / 2, cx = c.x + R, cy = c.y + R;
    ctx.strokeStyle = colors[INK]; ctx.lineWidth = wide() ? 2 : 1.4; ctx.globalAlpha = .9;
    ctx.beginPath();
    for (let k = 0; k < w.length; k++) for (const side of k ? [1, -1] : [1]) {
      const a = Math.PI / 2 + side * k / w.length * Math.PI, x = Math.cos(a), y = Math.sin(a), from = R * .555, to = from + R * (.012 + w[k] * .1);
      ctx.moveTo(cx + x * from, cy + y * from); ctx.lineTo(cx + x * to, cy + y * to);
    }
    ctx.stroke(); ctx.globalAlpha = 1;
  }
  const wide = () => innerWidth >= 900;
  const headerHeight = () => document.querySelector('header.top')?.offsetHeight || 0;

  function draw(now) {
    // The console's pause button holds the clock; it picks up where it stopped.
    if (last && stage.classList.contains('aih-hold')) held += now - last;
    const dt = Math.min(.05, (now - last) / 1000 || .016), t = reduced.matches ? 0 : (now - held) / 1000;
    last = now;
    const since = reduced.matches ? 99 : (now - enteredAt) / 1000;
    const id = chapters[active].id, form = formations[id], still = reduced.matches || dirty === 'snap';
    ctx.clearRect(0, 0, W, H);
    if (id === 'retrieve') wires(clamp((since - .7) / .9));
    for (let i = 0; i < N; i++) {
      const d = dots[i];
      form(d, i, t, now, since);
      const e = still ? 1 : 1 - Math.exp(-dt * d.k);
      // Dots on a moving track wrap around without flying back across it.
      if (out.jump && d.a > .02 && since > 1.6 && Math.abs(out.x - d.x) + Math.abs(out.y - d.y) > 60) { d.x = out.x; d.y = out.y; }
      d.x += (out.x - d.x) * e; d.y += (out.y - d.y) * e; d.r += (out.r - d.r) * e; d.a += (out.a - d.a) * e;
      d.c = out.c;
      ctx.globalAlpha = d.a;
      ctx.fillStyle = colors[d.c];
      if (out.sq) ctx.fillRect(d.x - d.r, d.y - d.r, d.r * 2, d.r * 2);
      else { ctx.beginPath(); ctx.arc(d.x, d.y, Math.max(.1, d.r), 0, 6.2832); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    if (id === 'start') voice();
    if (id === 'check') {
      const open = since > 4.1;
      if (evalNote.textContent !== (open ? 'Open' : 'Closed')) { evalNote.textContent = open ? 'Open' : 'Closed'; evalNote.classList.toggle('is-open', open); }
    }
    dirty = false;
  }
  function wires(p) {
    if (!p) return;
    ctx.strokeStyle = colors[INK]; ctx.lineWidth = 1.4; ctx.globalAlpha = .75;
    marks.cites.forEach((c, n) => {
      const d = dots[n * 5], x = c.x, y = c.y + c.h / 2;
      ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + (x - d.x) * p, d.y + (y - d.y) * p); ctx.stroke();
    });
  }

  /* ---------- Running and measuring ---------- */
  function loop(now) {
    running = 0;
    if (!isOn() || !visible || document.hidden) return;
    draw(now);
    if (!reduced.matches) running = requestAnimationFrame(loop);
  }
  const wake = () => { if (!running && story && active >= 0) running = requestAnimationFrame(loop); };
  const paint = () => {
    const css = getComputedStyle(story);
    colors = ['--aie-dot', '--aie-hot', '--aie-risk', '--aie-ok'].map(v => css.getPropertyValue(v).trim());
    wake();
  };
  function measure() {
    if (!story || !isOn()) return;
    root.style.setProperty('--aie-top', headerHeight() + 'px');
    place();
    const base = stage.getBoundingClientRect(), ratio = Math.min(2, devicePixelRatio || 1);
    if (!base.width) return;
    const at = el => { const r = el.getBoundingClientRect(); return { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height }; };
    W = base.width; H = base.height;
    canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    box = at(visual);
    marks = {
      words: [...visual.querySelectorAll('.aie-words span')].map(at), cites: [...visual.querySelectorAll('.aie-cites li')].map(at),
      plan: [...visual.querySelectorAll('.aie-plan li')].map(at), bar: at(visual.querySelector('.aie-bar')),
      cells: at(visual.querySelector('.aie-cells')), lane: 0
    };
    const middle = visual.querySelector('.aih-core');
    if (middle?.offsetWidth) marks.core = at(middle);
    const lane = at(visual.querySelector('.aie-lane'));
    marks.lane = lane.y + lane.h + 18;
    const n = wide() ? 960 : 500;
    if (N !== n) makeDots(n);
    track();
    wake();
  }
  // Phones read the name and buttons first, then the drawing; wide screens show them side by side.
  function place() {
    const list = story.querySelector('.aie-steps'), first = steps[0], home = wide() ? list : opening;
    if (first.parentNode === home) return;
    home.prepend(first);
    if (wide()) opening.remove(); else story.prepend(opening);
  }
  function track() {
    if (!story || !isOn()) return;
    const mark = wide() ? innerHeight * .6 : stage.getBoundingClientRect().bottom + (innerHeight - stage.offsetHeight) * .45;
    let now = 0;
    steps.forEach((s, i) => { if (s.getBoundingClientRect().top < mark) now = i; });
    // On phones the opening copy sits above the drawing, so step 2 waits until the drawing has docked.
    if (!wide() && steps[1].getBoundingClientRect().top > headerHeight() + stage.offsetHeight + 40) now = 0;
    const r = steps[now].getBoundingClientRect();
    spans.forEach((s, i) => s.style.setProperty('--p', i < now ? 1 : i > now ? 0 : clamp((mark - r.top) / r.height).toFixed(3)));
    if (now === active) return;
    const id = chapters[now].id;
    if (id === 'approve' && active < now) setGate(false);
    active = now; enteredAt = performance.now();
    stage.dataset.step = id;
    [steps, panes, spans].forEach(list => list.forEach((el, i) => el.classList.toggle('is-now', i === now)));
    spans.forEach((s, i) => i === now ? s.setAttribute('aria-current', 'step') : s.removeAttribute('aria-current'));
    evalNote.textContent = 'Closed'; evalNote.classList.remove('is-open');
    wake();
  }
  function setGate(open) {
    approvedAt = open ? performance.now() : 0;
    gateButton.textContent = open ? 'Close the gate again' : 'Approve the write';
    gateNote.textContent = open ? 'Approved. The write ran and was logged.' : 'Nothing gets through until you press it.';
    wake();
  }

  function build() {
    // The reading face is only fetched when this view is opened.
    const face = document.createElement('link');
    face.rel = 'stylesheet';
    face.href = 'https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,400..600&display=swap';
    face.onload = () => document.fonts?.ready.then(measure);
    document.head.append(face);
    story = document.createElement('div');
    story.className = 'aie-story';
    story.innerHTML = `
      <div class="aie-stage"><canvas aria-hidden="true"></canvas>
        <div class="wrap aie-frame"><div class="aie-visual">${chapters.map(c => `<div class="aie-pane aie-p-${c.id}">${c.visual}</div>`).join('')}<p class="aie-note" aria-hidden="true">Illustration</p></div>
          <nav class="aie-trace" aria-label="Steps of the run">${chapters.map((c, i) => `<button type="button" data-go="${i}" aria-label="${c.name}, step ${i + 1} of ${chapters.length}"><i aria-hidden="true"></i><span>${c.name}</span></button>`).join('')}</nav><a class="aie-skip" href="#selected">Skip to the work<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg></a></div>
      </div>
      <div class="wrap aie-steps">${chapters.map(c => `<article class="aie-step aie-s-${c.id}"><div>${c.copy}</div></article>`).join('')}</div>`;
    intro.append(story);
    stage = story.querySelector('.aie-stage');
    canvas = story.querySelector('canvas');
    ctx = canvas.getContext('2d');
    visual = story.querySelector('.aie-visual');
    steps = [...story.querySelectorAll('.aie-step')];
    panes = [...story.querySelectorAll('.aie-pane')];
    spans = [...story.querySelectorAll('.aie-trace button')];
    gateButton = story.querySelector('.aie-ask button');
    gateNote = story.querySelector('.aie-ask p');
    evalNote = story.querySelector('.aie-evals b');
    setGate(false);
    gateButton.addEventListener('click', () => setGate(!approvedAt));
    story.querySelector('.aie-trace').addEventListener('click', e => {
      const b = e.target.closest('[data-go]');
      if (!b) return;
      const step = steps[+b.dataset.go], offset = wide() ? headerHeight() : headerHeight() + stage.offsetHeight;
      window.scrollTo({ top: +b.dataset.go ? step.getBoundingClientRect().top + scrollY - offset + 2 : 0, behavior: reduced.matches ? 'auto' : 'smooth' });
    });
    stage.parentNode.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || chapters[active]?.id !== 'start') { pointer = null; return; }
      const r = stage.getBoundingClientRect();
      pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
    }, { passive: true });
    story.addEventListener('pointerleave', () => { pointer = null; });
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[es.length - 1].isIntersecting; if (visible) wake(); }).observe(story);
    else visible = true;
    new MutationObserver(() => { if (isOn()) paint(); }).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-palette'] });
    if ('ResizeObserver' in window) { const size = new ResizeObserver(measure), top = document.querySelector('header.top'); size.observe(stage); if (top) size.observe(top); }
    document.fonts?.ready.then(measure);
  }
  function sync() {
    root.classList.toggle('aie-ready', isOn());
    if (!isOn()) return;
    if (!story) build();
    measure();
    paint();
  }
  window.addEventListener('scroll', () => { if (story && isOn()) track(); }, { passive: true });
  window.addEventListener('resize', measure);
  document.addEventListener('visibilitychange', wake);
  reduced.addEventListener('change', wake);
  document.addEventListener('portfolio:viewchange', sync);
  sync();
})();
