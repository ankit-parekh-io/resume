/* AI Engineer view: the instrument layer for css/ai-hud.css. Adds the rings and
   a readout of where the visitor is in the run, and marks sections as they
   arrive so their lines can trace in. The opening is a console: it starts up
   once, then introduces the page in captions with a voice waveform that follows
   the words (there is no sound). Every readout is real: scroll progress, the
   time in Mumbai, this screen and figures stated elsewhere on the page. */
(() => {
  'use strict';
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const isOn = () => root.dataset.profileView === 'minimalist';
  const two = n => String(n).padStart(2, '0');
  let story, stage, out, spans, frame = 0, built = false;

  /* ---------- The opening console ---------- */
  const LINES = ['Welcome to Ankit’s portfolio.', 'Ankit builds agents that ask before they write.', 'Scroll to follow one run, from request to live.'];
  const FACTS = [['11', 'customer organizations'], ['~10M', 'SKUs on the platform'], ['92.7%', 'fewer lookups in one workflow']];
  // The headline takes turns. The first phrase is the one screen readers get.
  const PHRASES = [['I take AI from demos to ', 'reliable products.'], ['I build agents that plan ', 'before they act.'], ['I let evals decide ', 'what reaches users.']];
  const BOOT = 2500, BARS = 48;
  const wave = new Float32Array(BARS);
  let desk, canvas, ctx, words, lines, button, clock, ink = '', hot = '';
  let line = 0, spoken = 0, rest = 0, level = 0, beat = 0, then = 0, ticking = 0, done = false, booting = 0;

  function buildConsole() {
    desk = story.querySelector('.aie-p-start');
    desk.innerHTML = `
      <i class="aih-core" aria-hidden="true"></i><i class="aih-sweep" aria-hidden="true"></i>
      <p class="aih-clock" aria-hidden="true">Mumbai <b></b></p>
      <ul class="aih-facts" aria-hidden="true">${FACTS.map(([n, what]) => `<li><b>${n}</b>${what}</li>`).join('')}</ul>
      <div class="aih-voice"><canvas aria-hidden="true"></canvas>
        <div class="aih-says" aria-hidden="true">${LINES.map(l => `<p>${l.split(' ').map(w => `<span>${w}</span>`).join(' ')}</p>`).join('')}</div>
        <button type="button" class="aih-hush" aria-label="Pause the animation">Pause</button></div>`;
    canvas = desk.querySelector('canvas'); ctx = canvas.getContext('2d');
    lines = [...desk.querySelectorAll('.aih-says p')];
    words = lines.map(l => [...l.children]);
    button = desk.querySelector('.aih-hush');
    clock = desk.querySelector('.aih-clock b');
    button.addEventListener('click', () => {
      const hold = !stage.classList.contains('aih-hold');
      finishBoot();
      stage.classList.toggle('aih-hold', hold);
      button.textContent = hold ? 'Play' : 'Pause';
      button.setAttribute('aria-label', `${button.textContent} the animation`);
      // Playing after the introduction has finished starts it again.
      if (!hold && done) say(0);
      tick();
    });
    stage.aihWave = wave;
    const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' });
    const tell = () => { const now = time.format(new Date()); if (isOn() && clock.textContent !== now) clock.textContent = now; };
    tell(); setInterval(tell, 5000);
    if ('ResizeObserver' in window) new ResizeObserver(fit).observe(canvas);
    new MutationObserver(tint).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-palette', 'data-profile-view'] });
    new MutationObserver(tick).observe(stage, { attributes: true, attributeFilter: ['data-step'] });
    document.addEventListener('visibilitychange', tick);
  }
  /* One phrase at a time: type it, hold it, clear it, start the next. Letters
     are uncovered in place, so nothing moves, and there is a single cursor.
     Pause leaves the phrase complete; reduced motion keeps the first one. */
  async function typeHeadline() {
    const head = story.querySelector('.aie-hero');
    head.innerHTML = PHRASES.map((p, i) => `<span class="aih-phrase"${i ? ' aria-hidden="true"' : ''}><span></span><span class="is-off"></span><mark></mark><span class="is-off"></span></span>`).join('');
    const items = [...head.children].map((el, i) => ({ el, parts: [...el.children], text: PHRASES[i], size: PHRASES[i].join('').length }));
    const caret = document.createElement('i');
    caret.className = 'aih-caret'; caret.setAttribute('aria-hidden', 'true');
    const sleep = ms => new Promise(done => setTimeout(done, ms));
    const show = (p, n) => {
      const [a, b] = p.text, [on, off, mark, rest] = p.parts, m = Math.max(0, n - a.length);
      on.textContent = a.slice(0, n); off.textContent = a.slice(n); mark.textContent = b.slice(0, m); rest.textContent = b.slice(m);
      (m ? mark : on).after(caret);
      items.forEach(o => o.el.classList.toggle('is-now', o === p));
    };
    const held = () => reduced.matches || stage.classList.contains('aih-hold');
    const away = () => !isOn() || document.hidden || stage.dataset.step !== 'start' || story.classList.contains('aih-away');
    // While motion is off the phrase stands complete. True if that happened.
    const rest = async p => {
      if (!held()) return false;
      while (held()) { show(reduced.matches ? items[0] : p, Infinity); caret.hidden = true; await sleep(300); }
      caret.hidden = false; show(p, Infinity);
      return true;
    };
    items.forEach(p => show(p, Infinity));
    show(items[0], reduced.matches ? Infinity : 0);
    await sleep(500);
    for (let i = 0; ; i = (i + 1) % items.length) {
      const p = items[i];
      caret.classList.remove('is-waiting');
      for (let n = 1; n <= p.size; n++) { if (await rest(p)) break; show(p, n); await sleep(78 + n * 37 % 26); }
      caret.classList.add('is-waiting');
      for (let t = 0; t < 2400 || away(); t += 100) { if (await rest(p)) t = 0; await sleep(100); }
      caret.classList.remove('is-waiting');
      for (let n = p.size - 1; n >= 0; n--) { if (await rest(p)) { await sleep(1200); n = p.size - 1; } show(p, n); await sleep(36); }
      await sleep(450);
    }
  }
  // The hand waves once on arrival, then whenever the greeting is pointed at or tapped.
  function greet() {
    const name = story.querySelector('.aie-name'), wave = () => name.classList.add('is-waving');
    name.addEventListener('pointerenter', wave);
    name.addEventListener('animationend', e => { if (e.animationName === 'aih-wave') name.classList.remove('is-waving'); });
    setTimeout(wave, 1300);
  }
  /* ---------- Code rain, for Courses and the contact console ---------- */
  /* Tokens from the stack fall behind the streams, one cell at a time, and each
     title is decoded out of the code as it arrives. The canvas is one screen
     tall and sticks to the window, so its cost does not grow with the list. */
  const TOKENS = ['retrieve()', 'LangGraph', 'tool_call', 'await agent', 'evals.run', '0x3F9A', 'embed(sku)', 'MCP', 'RAG', 'if approved:', 'yield step', '{"plan":[]}', 'rerank', 'trace_id', 'SELECT', '=> audit', 'guardrail', 'async def', '<think>', 'top_k=8'];
  const CODE = '01<>{}[]()=/_$#;:+*&%', CELL = 19, ROW = 21;
  const any = list => list[Math.floor(Math.random() * list.length)];
  function rain(box, place, names) {
    box.insertAdjacentHTML('afterbegin', '<div class="aih-rain" aria-hidden="true"><canvas></canvas></div>');
    const sheet = box.querySelector('.aih-rain canvas'), pen = sheet.getContext('2d');
    const stop = document.createElement('button');
    stop.type = 'button'; stop.className = 'aih-hush aih-dry'; stop.textContent = 'Pause'; stop.setAttribute('aria-label', 'Pause the falling code');
    place.append(stop);
    let W = 0, H = 0, drops = [], text = [], shown = false, dry = false, at = 0, asked = 0, tone = [], near = -1e4;
    const drop = (rows, first) => ({ head: first ? Math.random() * rows * 1.4 : -Math.random() * rows * .5, pace: .35 + Math.random() * .75, long: 7 + Math.floor(Math.random() * 15), glow: .45 + Math.random() * .55 });
    function size() {
      const ratio = Math.min(1.5, devicePixelRatio || 1), w = sheet.clientWidth, h = sheet.clientHeight;
      if (!w || !h || (w === W && h === H)) return;
      W = w; H = h;
      sheet.width = Math.round(w * ratio); sheet.height = Math.round(h * ratio);
      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      // Drops that share a column share its text, so letters never overprint.
      text = Array.from({ length: Math.ceil(W / CELL) }, () => `${any(TOKENS)} ${any(TOKENS)} ${any(TOKENS)} `);
      drops = Array.from({ length: Math.ceil(W / CELL * 1.7) }, () => drop(H / ROW, true));
      pour(0);
    }
    function pour(step) {
      if (!W) return;
      const rows = Math.ceil(H / ROW);
      pen.clearRect(0, 0, W, H);
      pen.font = '500 14px ui-monospace,Menlo,Consolas,monospace'; pen.textAlign = 'center';
      drops.forEach((d, i) => {
        d.head += d.pace * step;
        if (d.head - d.long > rows) Object.assign(d, drop(rows));
        const c = i % text.length, code = text[c], x = (c + .5) * CELL, lit = Math.abs(x - near) < 70 ? 1.7 : 1, top = Math.floor(d.head);
        for (let k = 0; k < d.long; k++) {
          const r = top - k;
          if (r < 0 || r > rows) continue;
          // A letter keeps its place while the light passes over it.
          pen.globalAlpha = Math.min(1, (k ? .82 * (1 - k / d.long) ** .9 : 1) * d.glow * lit);
          pen.fillStyle = tone[k ? 0 : i % 6 ? 1 : 2];
          pen.fillText(code[r % code.length], x, (r + .8) * ROW);
        }
      });
      pen.globalAlpha = 1;
    }
    const falling = () => shown && !dry && isOn() && !document.hidden && !reduced.matches;
    function fall(now) {
      asked = 0;
      if (!falling()) return;
      if (now - at > 62) { at = now; pour(1); }
      asked = requestAnimationFrame(fall);
    }
    const go = () => { if (!asked && falling()) asked = requestAnimationFrame(fall); };
    const colour = () => {
      if (!isOn()) return;
      const css = getComputedStyle(box);
      tone = names.map(v => css.getPropertyValue(v).trim());
      pour(0);
    };
    stop.addEventListener('click', () => {
      dry = !dry;
      stop.textContent = dry ? 'Play' : 'Pause';
      stop.setAttribute('aria-label', `${stop.textContent} the falling code`);
      go();
    });
    box.addEventListener('pointermove', e => { near = e.pointerType === 'mouse' ? e.clientX - box.getBoundingClientRect().left : -1e4; }, { passive: true });
    box.addEventListener('pointerleave', () => { near = -1e4; });
    colour(); size();
    if ('ResizeObserver' in window) new ResizeObserver(size).observe(sheet);
    new MutationObserver(() => { colour(); go(); }).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-palette', 'data-profile-view'] });
    document.addEventListener('visibilitychange', go);
    reduced.addEventListener('change', go);
    if ('IntersectionObserver' in window) new IntersectionObserver(es => { shown = es.at(-1).isIntersecting; go(); }).observe(box);
    else { shown = true; go(); }
  }
  function buildRain() {
    const wire = document.querySelector('#contact .v3-grid'), bar = document.querySelector('.aie-wire-bar'), box = document.querySelector('.aie-corpus');
    if (wire && bar) rain(wire, bar, ['--t-ink', '--t-lit', '--t-ink']);
    if (!box) return;
    const slot = document.createElement('li');
    slot.className = 'aih-dry-item';
    document.querySelector('.aie-key').append(slot);
    rain(box, slot, ['--t-ink', '--t-lit', '--t-hot']);

    /* Decoding: a cover of code sits over the title and gives way to it, left to
       right. The title itself never changes, so it can always be read aloud. */
    const items = [...box.querySelectorAll('.aie-stream li')], busy = new Map();
    let turning = 0;
    const clear = li => { li.classList.remove('is-coded', 'is-decoding'); li.querySelector('.aih-cover')?.remove(); busy.delete(li); };
    const cover = (li, wait) => {
      if (busy.has(li)) return;
      const line = li.querySelector('a, span'), words = line.firstChild.data, el = document.createElement('span');
      el.className = 'aih-cover'; el.setAttribute('aria-hidden', 'true');
      line.append(el);
      li.classList.add('is-coded');
      busy.set(li, { el, words, from: performance.now() + wait });
      if (!turning) turning = requestAnimationFrame(turn);
    };
    let last = 0;
    function turn(now) {
      turning = 0;
      if (now - last > 40) {
        last = now;
        busy.forEach((b, li) => {
          const p = (now - b.from) / 750;
          if (p < 0) return;
          if (p >= 1) { clear(li); return; }
          li.classList.add('is-decoding');
          const n = Math.floor(Math.max(0, p * 1.25 - .25) * b.words.length);
          b.el.textContent = b.words.slice(0, n) + [...b.words.slice(n)].map(c => (c === ' ' ? c : any(CODE))).join('');
        });
      }
      if (busy.size) turning = requestAnimationFrame(turn);
    }
    const start = list => list.forEach(li => {
      const stream = li.closest('.aie-stream'), r = li.getBoundingClientRect();
      cover(li, [...box.querySelectorAll('.aie-stream')].indexOf(stream) * 70 + Math.max(0, Math.min(r.top, innerHeight)) / innerHeight * 700);
    });
    if ('IntersectionObserver' in window && !reduced.matches) {
        items.forEach(li => li.classList.add('is-coded'));
        const seen = new IntersectionObserver(es => start(es.filter(e => e.isIntersecting).map(e => { seen.unobserve(e.target); return e.target; })), { rootMargin: '0px 0px -6% 0px' });
        items.forEach(li => seen.observe(li));
        // Switching academy decodes its list again. A focused title is shown at once.
        document.querySelector('.aie-tabs').addEventListener('click', e => { if (e.target.closest('[data-src]') && !reduced.matches) start(items.filter(li => { const r = li.getBoundingClientRect(); return r.height && r.top < innerHeight && r.bottom > 0; })); });
        box.addEventListener('focusin', e => { const li = e.target.closest('.aie-stream li'); if (li) { seen.unobserve(li); clear(li); } });
        reduced.addEventListener('change', () => { if (reduced.matches) { seen.disconnect(); items.forEach(clear); } });
    }
  }
  function startBoot() {
    const theme = root.dataset.theme === 'dark' ? 'Dark' : 'Light', parts = document.querySelectorAll('#resume-view > .wrap > .row').length;
    const checks = [['Display', `${innerWidth} × ${innerHeight}`], ['Theme', theme], ['Sections', `${parts} loaded`], ['Console', 'Ready']];
    desk.insertAdjacentHTML('beforeend', `<ol class="aih-log" aria-hidden="true">${checks.map(([k, v], i) => `<li style="--i:${i}">${k}<i></i><b>${v}</b></li>`).join('')}</ol>`);
    root.classList.add('aih-boot');
    booting = setTimeout(finishBoot, BOOT);
    ['wheel', 'touchmove', 'keydown', 'pointerdown', 'scroll'].forEach(e => addEventListener(e, finishBoot, { passive: true }));
  }
  // Any input ends the start-up at once: the resting styles are the finished state.
  function finishBoot() {
    if (!booting) return;
    clearTimeout(booting); booting = 0;
    ['wheel', 'touchmove', 'keydown', 'pointerdown', 'scroll'].forEach(e => removeEventListener(e, finishBoot));
    root.classList.remove('aih-boot');
    desk.querySelector('.aih-log')?.remove();
    say(0);
  }
  function say(n) {
    line = n; spoken = 0; rest = 0; done = false;
    lines.forEach((l, i) => l.classList.toggle('is-now', i === n));
    words[n].forEach(w => w.classList.remove('is-said'));
    tick();
  }
  function settle() {
    done = true;
    lines.forEach((l, i) => l.classList.toggle('is-now', i === lines.length - 1));
    words.at(-1).forEach(w => w.classList.add('is-said'));
  }
  // How loud the caption is right now: vowels open up, spaces close.
  function speak(dt) {
    if (done) return 0;
    const all = LINES[line];
    if (spoken >= all.length) {
      rest += dt;
      if (rest > 1.1) { if (line < LINES.length - 1) say(line + 1); else settle(); }
      return 0;
    }
    spoken += dt * 15;
    let from = 0;
    words[line].forEach(w => { w.classList.toggle('is-said', spoken > from); from += w.textContent.length + 1; });
    const c = all[Math.min(all.length - 1, Math.floor(spoken))];
    return /[aeiouy]/i.test(c) ? .95 : /[a-z]/i.test(c) ? .5 : .06;
  }
  function run(now) {
    ticking = 0;
    if (!live()) { then = 0; return; }
    const dt = then ? Math.min(.05, (now - then) / 1000) : .016;
    then = now;
    const t = now / 1000, loud = booting ? 0 : speak(dt), idle = .1 + .06 * Math.sin(t * 1.7);
    level += (Math.max(idle, loud * (.72 + .28 * Math.sin(t * 23) * Math.sin(t * 9.1))) - level) * (1 - Math.exp(-dt * 16));
    // New sound enters at the middle and travels outwards.
    for (beat += dt; beat > .034; beat -= .034) { wave.copyWithin(1, 0); wave[0] = level; }
    paint();
    tick();
  }
  const live = () => isOn() && built && stage.dataset.step === 'start' && !document.hidden && !reduced.matches && !stage.classList.contains('aih-hold') && !story.classList.contains('aih-away');
  function tick() { if (!ticking && live()) ticking = requestAnimationFrame(run); }
  function still() {
    finishBoot(); settle();
    for (let i = 0; i < BARS; i++) wave[i] = (.2 + .6 * Math.abs(Math.sin(i * .9) * Math.cos(i * .37))) * (1 - i / BARS * .7);
    paint();
  }
  function tint() {
    if (!built || !isOn()) return;
    const css = getComputedStyle(story);
    ink = css.getPropertyValue('--link').trim(); hot = css.getPropertyValue('--aie-hot').trim();
    paint();
  }
  function fit() {
    const ratio = Math.min(2, devicePixelRatio || 1), w = Math.round(canvas.clientWidth * ratio), h = Math.round(canvas.clientHeight * ratio);
    if (!w || (canvas.width === w && canvas.height === h)) return;
    canvas.width = w; canvas.height = h;
    paint();
  }
  function paint() {
    const w = canvas.width, h = canvas.height, step = w / (BARS * 2 - 1), thick = Math.max(1, step * .46);
    ctx.clearRect(0, 0, w, h);
    for (let k = 0; k < BARS; k++) {
      const tall = Math.max(thick, Math.min(1, wave[k]) * h * (1 - (k / BARS) ** 2 * .75));
      ctx.fillStyle = k < 2 ? hot : ink;
      ctx.globalAlpha = 1 - k / BARS * .72;
      for (const side of k ? [1, -1] : [1]) ctx.fillRect(w / 2 + side * k * step - thick / 2, (h - tall) / 2, thick, tall);
    }
    ctx.globalAlpha = 1;
  }

  function build() {
    story = document.querySelector('.aie-story');
    if (!story) return;
    stage = story.querySelector('.aie-stage');
    const visual = story.querySelector('.aie-visual');
    const arc = (r, from, to) => { const p = a => `${(200 + r * Math.cos(a * Math.PI / 180)).toFixed(1)} ${(200 + r * Math.sin(a * Math.PI / 180)).toFixed(1)}`; return `M${p(from)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${p(to)}`; };
    visual.insertAdjacentHTML('afterbegin', `
      <svg class="aih-rings" viewBox="0 0 400 400" aria-hidden="true" focusable="false">
        <g class="is-far" style="--n:4"><g class="is-c"><path class="is-arc" d="${arc(236, 196, 238)}"/><path class="is-arc" d="${arc(236, 16, 40)}"/></g><g class="is-b"><circle class="is-dash" cx="200" cy="200" r="222"/></g></g>
        <g style="--n:3"><circle class="is-thin" cx="200" cy="200" r="196"/><circle class="is-tick is-a" cx="200" cy="200" r="184"/></g>
        <g style="--n:2"><g class="is-b"><path class="is-arc" d="${arc(166, 0, 74)}"/><path class="is-arc" d="${arc(166, 120, 205)}"/><path class="is-arc" d="${arc(166, 250, 318)}"/></g></g>
        <g style="--n:1"><circle class="is-thin" cx="200" cy="200" r="150"/><g class="is-c"><path class="is-hot" d="${arc(138, 20, 58)}"/><path class="is-arc" d="${arc(138, 180, 262)}"/></g></g>
        <g style="--n:0"><circle class="is-thin" cx="200" cy="200" r="104"/></g>
      </svg>
      <p class="aih-read" aria-hidden="true"><span>Step <b></b></span><span>Run <b></b></span></p>`);
    out = [...visual.querySelectorAll('.aih-read b')];
    spans = [...story.querySelectorAll('.aie-trace button')];
    buildConsole();
    typeHeadline();
    greet();
    buildRain();

    // The type is only fetched when this view is opened.
    const face = document.createElement('link');
    face.rel = 'stylesheet';
    face.href = 'https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@500;600&display=swap';
    // ai-story.js measures its drawing against the text, so ask it to again.
    face.onload = () => document.fonts?.load('600 40px "Chakra Petch"').then(() => dispatchEvent(new Event('resize')));
    document.head.append(face);

    const parts = document.querySelectorAll('#resume-view > .wrap > .row, .aie-demo, .aie-means');
    if ('IntersectionObserver' in window) {
      const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('aih-in'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
      parts.forEach(p => seen.observe(p));
      new IntersectionObserver(([e]) => { story.classList.toggle('aih-away', !e.isIntersecting); tick(); }).observe(stage);
    } else parts.forEach(p => p.classList.add('aih-in'));
    built = true;
  }
  function read() {
    frame = 0;
    if (!built || !isOn()) return;
    const r = story.getBoundingClientRect(), now = Math.max(0, spans.findIndex(s => s.classList.contains('is-now')));
    const done = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
    const next = [`${two(now + 1)}/${two(spans.length)}`, `${Math.round(done * 100)}%`];
    out.forEach((el, i) => { if (el.textContent !== next[i]) el.textContent = next[i]; });
  }
  const wake = () => { if (!frame && isOn()) frame = requestAnimationFrame(read); };
  function sync() {
    const first = isOn() && !built;
    if (first) build();
    root.classList.toggle('aih-on', isOn() && built);
    root.classList.toggle('aih-motion', isOn() && built && !reduced.matches);
    if (!isOn() || !built) { if (built) finishBoot(); return; }
    // Start up only on a fresh landing at the top of the page.
    if (reduced.matches) still();
    else if (first && scrollY < 40 && !location.hash) startBoot();
    else if (first) say(0);
    tint(); fit(); tick();
    dispatchEvent(new Event('resize'));
    wake();
  }
  addEventListener('scroll', wake, { passive: true });
  reduced.addEventListener('change', sync);
  document.addEventListener('portfolio:viewchange', sync);
  sync();
})();
