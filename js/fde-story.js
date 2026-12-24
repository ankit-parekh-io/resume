/* FDE Engineer view: one scroll-driven forward-deployed engineering story.
   A single route line runs from Mumbai to the next client through seven pinned
   chapters. Every fact here is already stated elsewhere on the page. Reduced
   motion gets a static, fully drawn version, and narrow or short screens get an
   unpinned flow with the same chapters. */
(() => {
  'use strict';
  const root = document.documentElement;
  const intro = document.querySelector('.profile-intro');
  if (!intro) return;
  const impact = intro.querySelector('.profile-impact');
  const impactHome = document.createComment(' profile-impact ');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const icon = (id, size = 18) => `<svg class="ic" width="${size}" height="${size}" aria-hidden="true"><use href="#${id}"></use></svg>`;
  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const easeIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const easeOut = t => 1 - Math.pow(1 - t, 3);

  const STATIONS = ['Mumbai', 'Client', 'Discovery', 'Diagnosis', 'Build', 'Rollout', 'Stay & improve', 'Bring me your problem'];
  // Relative scroll length of each pinned chapter.
  const WEIGHTS = [.65, 1, 1.1, 1.3, 1, 1.1, .85];
  // Local progress at which each chapter advances to its next step.
  const STEPS = [[0], [0, .45], [0, .2, .5], [0, .15, .3, .46, .62], [.02, .34], [0, .3, .6, .9], [0, .5]];
  const STATUS = '<span class="fs-status"><i aria-hidden="true"></i>Available immediately</span><span>Mumbai · Open to relocation · Remote</span>';
  const PDF = 'https://ankit-parekh.org/AnkitParekh_Resume.pdf';
  const NEW_TAB = 'target="_blank" rel="noopener noreferrer" aria-description="Opens in a new tab"';

  const notes = [
    // text, group, scattered x/y/rotation, clustered x/y
    ['Supplier onboarding bottlenecks', 'a', 3, 4, -6, 2, 16],
    ['Product catalog mapping', 'a', 36, 1, 4, 2, 40],
    ['Supplier data → distributor requirements', 'a', 68, 9, -3, 2, 64],
    ['SKU validation', 'b', 9, 37, 3, 35.5, 16],
    ['Missing SKU attributes', 'b', 41, 33, -5, 35.5, 40],
    ['Distributor-defined validation rules', 'b', 69, 42, 5, 35.5, 64],
    ['Multi-minute UI freeze on a data screen', 'c', 17, 69, -2, 69, 16],
    ['~10M platform SKUs', 'c', 55, 73, 3, 69, 40]
  ];
  const chapters = [
    { id: 'arrival', label: 'Arrival', html: `
      <div class="fs-copy">
        <p class="fs-kicker"><b>01</b>Arrival</p>
        <div class="fs-name" role="heading" aria-level="1">Hi, I am Ankit Parekh</div>
        <h2 class="fs-title fs-hero-title">I go where <em>the problem is.</em></h2>
        <p class="fs-lede">14+ years of experience across enterprise architecture, customer engagement and production AI.</p>
        <p class="fs-meta">${STATUS}</p>
        <p class="fs-actions">
          <a class="btn primary" href="#selected">Explore my work <span aria-hidden="true">→</span></a>
          <a class="btn" href="${PDF}" ${NEW_TAB}>View résumé</a>
          <a class="btn" href="#contact">Contact me</a>
        </p>
      </div>
      <div class="fs-visual" aria-hidden="true">
        <div class="fs-ticket">
          <p class="fs-ticket-head"><span>Last assignment</span><span>Principal Forward-Deployed Engineer</span></p>
          <div class="fs-ticket-ends">
            <p><small>From</small><strong>Mumbai</strong><span>Open to relocation · Remote</span></p>
            <p><small>To</small><strong>The client</strong><span>Bluemeteor · US-based company</span></p>
          </div>
          <svg class="fs-arc" viewBox="0 0 320 96" preserveAspectRatio="xMidYMid meet">
            <path class="fs-arc-base" d="M14 80 C90 -8 230 -8 306 80"/>
            <path class="fs-arc-draw" d="M14 80 C90 -8 230 -8 306 80"/>
            <circle class="fs-arc-pin" cx="14" cy="80" r="5"/>
            <circle class="fs-arc-pin fs-arc-end" cx="306" cy="80" r="5"/>
            <g class="fs-plane"><use href="#i-plane" x="-11" y="-11" width="22" height="22"/></g>
          </svg>
          <dl class="fs-ticket-facts">
            <div><dt>Platform</dt><dd>Enterprise product content · PIM/PXM/DAM</dd></div>
            <div><dt>Scale</dt><dd>~10M platform SKUs</dd></div>
            <div><dt>Mandate</dt><dd>From discovery to production</dd></div>
          </dl>
        </div>
      </div>
      <div class="fs-impact-slot"></div>` },
    { id: 'discovery', label: 'Discovery', html: `
      <div class="fs-copy">
        <p class="fs-kicker"><b>02</b>Discovery</p>
        <h2 class="fs-title">Sit with the customer. <em>Write down every friction.</em></h2>
        <p class="fs-lede">I worked directly with enterprise customers to understand their supplier onboarding, product catalog mapping and SKU validation pain points.</p>
        <p class="fs-note-line">Mapping supplier product data to distributor requirements, and filling missing SKU attributes against distributor-defined validation rules.</p>
      </div>
      <div class="fs-visual" aria-hidden="true">
        <div class="fs-board" data-s="2">
          <span class="fs-group" style="--gx:2">Onboarding</span>
          <span class="fs-group" style="--gx:35.5">Data quality</span>
          <span class="fs-group" style="--gx:69">Scale &amp; speed</span>
          ${notes.map(([text, g, x, y, r, cx, cy], i) => `<p class="fs-sticky fs-g-${g}${i === 6 ? ' fs-hot' : ''}" data-s="1" style="--i:${i};--sx:${x};--sy:${y};--sr:${r};--cx:${cx};--cy:${cy}">${text}</p>`).join('')}
        </div>
      </div>` },
    { id: 'diagnosis', label: 'Diagnosis', html: `
      <div class="fs-copy">
        <p class="fs-kicker"><b>03</b>Diagnosis</p>
        <h2 class="fs-title">Find the <em>real friction.</em></h2>
        <p class="fs-lede">A multi-minute UI freeze in an AG Grid Enterprise workflow. I scoped about 551 lookup calls down to the 40 rows a user can actually see.</p>
        <p class="fs-note-line"><strong>92.7%</strong> fewer lookup operations, and the freeze was gone.</p>
      </div>
      <div class="fs-visual" aria-hidden="true">
        <div class="fs-zoom" data-s="1">
          <p class="fs-zoom-tag">${icon('i-table', 16)}Multi-minute UI freeze · AG Grid Enterprise</p>
          <div class="fs-zoom-body">
            <div class="fs-counter"><span class="fs-num" data-from="551" data-to="40" data-start="~551"><span>40</span></span><small>lookup calls<br>per screen</small></div>
            <div class="fs-rows" data-s="2">
              ${Array.from({ length: 12 }, (_, i) => `<i class="${i >= 4 && i <= 7 ? 'in' : ''}" style="--i:${i}"><b></b></i>`).join('')}
              <span class="fs-window"></span>
            </div>
            <div class="fs-bars" data-s="2">
              <p><span>Before</span><i class="fs-bar-before"></i><b>~551</b></p>
              <p><span>After</span><i class="fs-bar-after"></i><b>40</b></p>
            </div>
            <p class="fs-badge" data-s="3">${icon('i-zap', 16)}92.7% fewer lookup operations</p>
          </div>
        </div>
      </div>` },
    { id: 'build', label: 'Build', html: `
      <div class="fs-copy">
        <p class="fs-kicker"><b>04</b>Build</p>
        <h2 class="fs-title">An agent that plans first <em>and asks before it acts.</em></h2>
        <p class="fs-lede">I led the AI multi-agent assistant end to end, from the Angular client to the NestJS service. It answers with citations and runs multi-step workflows only after the user approves.</p>
      </div>
      <div class="fs-visual" aria-hidden="true">
        <div class="fs-build">
          <div class="fs-agent" data-s="1">
            <p class="fs-agent-head"><i></i>AI multi-agent assistant<span>Plan · 3 steps</span></p>
            <ol>
              <li data-s="1"><b>1</b>Find the matching SKUs<em>Read</em>${icon('i-circle-check', 16)}</li>
              <li data-s="2"><b>2</b>Draft the new titles<em>Read</em>${icon('i-circle-check', 16)}</li>
              <li data-s="3" class="fs-write"><b>3</b>Apply the changes<em><span class="fs-wait">Write · needs approval</span><span class="fs-done">Write · approved</span></em>${icon('i-circle-check', 16)}</li>
            </ol>
            <div class="fs-gate" data-s="4">${icon('i-shield-check', 22)}<p><strong>Approval gate</strong><span>Consequential actions wait for a person</span></p><b>Approve</b></div>
            <p class="fs-ledger" data-s="5">${icon('i-list-checks', 16)}Logged to the audit ledger</p>
          </div>
          <ul class="fs-parts">
            <li data-s="1">Deterministic action catalog</li>
            <li data-s="2">Hybrid retrieval with citations</li>
            <li data-s="3">Separate read and write risk classes</li>
            <li data-s="4">Human approval for consequential actions</li>
            <li data-s="5">Re-planning on failure · audit ledger per run</li>
          </ul>
        </div>
      </div>` },
    { id: 'rollout', label: 'Rollout', html: `
      <div class="fs-copy">
        <p class="fs-kicker"><b>05</b>Rollout</p>
        <h2 class="fs-title">One customer, <em>then all eleven.</em></h2>
        <p class="fs-lede">Delivered as a paid production feature. The AI multi-agent assistant is now live with 11 customer organizations.</p>
      </div>
      <div class="fs-visual" aria-hidden="true">
        <div class="fs-rollout">
          <svg class="fs-ring" viewBox="0 0 220 220">
            <circle class="fs-ring-track" cx="110" cy="110" r="84"/>
            ${Array.from({ length: 11 }, (_, i) => {
              const a = -Math.PI / 2 + i * 2 * Math.PI / 11;
              const x = (110 + 84 * Math.cos(a)).toFixed(1), y = (110 + 84 * Math.sin(a)).toFixed(1);
              const sx = (110 + 30 * Math.cos(a)).toFixed(1), sy = (110 + 30 * Math.sin(a)).toFixed(1);
              return `<g class="fs-org" data-s="${i ? 2 : 1}" style="--i:${i}"><path pathLength="1" d="M${sx} ${sy} L${x} ${y}"/><circle class="fs-org-halo" cx="${x}" cy="${y}" r="13"/><circle class="fs-org-dot" cx="${x}" cy="${y}" r="7"/></g>`;
            }).join('')}
            <circle class="fs-hub" cx="110" cy="110" r="28"/>
          </svg>
          <p class="fs-hub-label">${icon('i-bot', 22)}</p>
          <div class="fs-count-card">
            <span class="fs-num" data-from="1" data-to="11" data-start="1"><span>11</span></span>
            <small>customer organizations<br>live in production</small>
          </div>
        </div>
      </div>` },
    { id: 'improve', label: 'Stay and improve', html: `
      <div class="fs-copy">
        <p class="fs-kicker"><b>06</b>Stay and improve</p>
        <h2 class="fs-title">Stay after launch. <em>Let evals decide releases.</em></h2>
        <p class="fs-lede">I built evaluation harnesses and release gates for controlled production deployment, then kept demonstrating the workflows, gathering feedback, delivering improvements and troubleshooting customer-specific issues.</p>
      </div>
      <div class="fs-visual" aria-hidden="true">
        <div class="fs-health">
          <p class="fs-health-head"><span>Release health</span><em>Illustration</em></p>
          <svg class="fs-chart" viewBox="0 0 320 150" preserveAspectRatio="none">
            <path class="fs-chart-grid" d="M0 37.5H320M0 75H320M0 112.5H320"/>
            <path class="fs-chart-gate" d="M0 30H320"/>
            <polyline class="fs-line fs-line-eval"/>
            <polyline class="fs-line fs-line-trace"/>
          </svg>
          <p class="fs-legend"><span class="fs-k-eval">Eval runs</span><span class="fs-k-trace">Agent traces</span><span class="fs-k-gate">Release gate</span></p>
          <ul class="fs-gates">
            <li data-s="1">${icon('i-flask-conical', 16)}Evaluation harness<em><span>Running</span><span>Passed</span></em></li>
            <li data-s="2">${icon('i-activity', 16)}Trace review<em><span>Running</span><span>Passed</span></em></li>
            <li data-s="3">${icon('i-shield-check', 16)}Release gate<em><span>Waiting</span><span>Passed</span></em></li>
          </ul>
        </div>
      </div>` },
    { id: 'next', label: 'Next client', html: `
      <div class="fs-copy">
        <p class="fs-kicker"><b>07</b>Next client</p>
        <h2 class="fs-title fs-cta-title">Bring me <em>your problem.</em></h2>
        <p class="fs-lede">Open to Principal Forward Deployed Engineer, AI Solutions Architect and Frontend Architect opportunities.</p>
        <p class="fs-meta">${STATUS}</p>
        <p class="fs-actions fs-contact">
          <a class="btn primary" href="mailto:ankit77parekh@gmail.com">${icon('i-mail', 18)}Email me</a>
          <a class="btn" href="https://in.linkedin.com/in/akkiparekh" ${NEW_TAB}>${icon('b-linkedin', 16)}LinkedIn</a>
          <a class="btn" href="https://github.com/ankit-parekh-io" ${NEW_TAB}>${icon('b-github', 16)}GitHub</a>
          <a class="btn" href="${PDF}" ${NEW_TAB}>${icon('i-file-text', 16)}Résumé</a>
        </p>
        <a class="fs-continue" href="#selected">Or read the customer outcomes ${icon('i-arrow-right', 16)}</a>
      </div>
      <div class="fs-visual fs-destination" aria-hidden="true"><span></span><span></span><span></span>${icon('i-map-pin', 34)}</div>` }
  ];

  let story, stage, scenes, rail, band, routeSvg, baseRoute, drawRoute, tip, stations = [], segLens = [], segStart = [];
  let mode = '', frame = 0, introStart = 0, introP = 0, introFrame = 0, active = -1;
  const stepOf = [], counted = new Set();

  function build() {
    story = document.createElement('section');
    story.className = 'fs-story';
    story.id = 'fde-story';
    story.setAttribute('aria-label', 'Forward deployed engineering story');
    story.innerHTML = `
      <div class="fs-stage"><div class="wrap fs-frame">
        <div class="fs-scenes">
          <span class="fs-rail" aria-hidden="true"></span>
          ${chapters.map((c, i) => `<article class="fs-ch fs-ch-${c.id}" data-ch="${i}" data-step="0" aria-labelledby="fs-title-${i}">${c.html}</article>`).join('')}
        </div>
        <nav class="fs-route" aria-label="Story chapters">
          <svg aria-hidden="true"><path class="fs-route-base"/><path class="fs-route-draw"/><circle class="fs-route-halo" r="11"/><circle class="fs-route-tip" r="5"/><g class="fs-measure"></g></svg>
          ${STATIONS.map((s, i) => i ? `<button class="fs-station" type="button" data-go="${i - 1}"><i></i><span>${s}</span></button>` : `<span class="fs-station fs-origin"><i></i><span>${s}</span></span>`).join('')}
        </nav>
      </div></div>`;
    story.querySelectorAll('.fs-ch').forEach((ch, i) => ch.querySelector('.fs-title').id = `fs-title-${i}`);
    intro.before(story);
    stage = story.querySelector('.fs-stage');
    scenes = [...story.querySelectorAll('.fs-ch')];
    rail = story.querySelector('.fs-rail');
    band = story.querySelector('.fs-route');
    routeSvg = band.querySelector('svg');
    baseRoute = band.querySelector('.fs-route-base');
    drawRoute = band.querySelector('.fs-route-draw');
    tip = [band.querySelector('.fs-route-tip'), band.querySelector('.fs-route-halo')];
    stations = [...band.querySelectorAll('.fs-station')];
    band.addEventListener('click', event => {
      const go = event.target.closest('[data-go]');
      if (go) goTo(+go.dataset.go);
    });
    // Keyboard users land on links inside chapters; bring that chapter on stage.
    story.addEventListener('focusin', event => {
      const ch = event.target.closest('.fs-ch');
      if (mode === 'pinned' && ch && +ch.dataset.ch !== active) goTo(+ch.dataset.ch, true);
    });
  }

  function chooseMode() {
    if (reduced.matches) return 'static';
    return innerWidth >= 900 && innerHeight >= 620 ? 'pinned' : 'flow';
  }
  const headerHeight = () => (document.querySelector('header.top')?.offsetHeight || 0);
  const total = WEIGHTS.reduce((a, b) => a + b, 0);

  function layout() {
    const next = chooseMode();
    if (next !== mode) {
      mode = next;
      story.dataset.mode = mode;
      active = -1;
      scenes.forEach(ch => ch.classList.remove('is-active', 'is-past'));
    }
    story.style.setProperty('--fs-top', headerHeight() + 'px');
    story.style.height = mode === 'pinned'
      ? Math.round(stage.offsetHeight + total * innerHeight * .8) + 'px' : '';
    if (mode === 'pinned') layoutRoute();
  }

  // The route is measured in pixels so stroke widths and dots never stretch.
  function layoutRoute() {
    const w = band.clientWidth, h = band.clientHeight;
    if (!w || !h) return;
    const n = STATIONS.length;
    const pts = STATIONS.map((_, i) => [w * (.03 + .94 * i / (n - 1)), h * (i % 2 ? .36 : .46)]);
    const measure = band.querySelector('.fs-measure');
    measure.textContent = '';
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    segLens = []; segStart = [];
    let acc = 0;
    for (let i = 0; i < n - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], dx = x1 - x0;
      const c = i === 0
        ? `C${(x0 + dx * .22).toFixed(1)} ${(-h * .3).toFixed(1)} ${(x1 - dx * .22).toFixed(1)} ${(-h * .3).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`
        : `C${(x0 + dx * .5).toFixed(1)} ${y0.toFixed(1)} ${(x1 - dx * .5).toFixed(1)} ${y1.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
      const seg = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      seg.setAttribute('d', `M${x0} ${y0} ${c}`);
      measure.append(seg);
      segStart.push(acc);
      segLens.push(seg.getTotalLength());
      acc += segLens[i];
      d += ' ' + c;
    }
    baseRoute.setAttribute('d', d);
    drawRoute.setAttribute('d', d);
    drawRoute.style.strokeDasharray = `${acc} ${acc}`;
    stations.forEach((s, i) => { s.style.left = pts[i][0] + 'px'; s.style.top = pts[i][1] + 'px'; });
  }

  function paintRoute(drawn) {
    const totalLen = segStart.length ? segStart[segStart.length - 1] + segLens[segLens.length - 1] : 0;
    if (!totalLen) return;
    const len = clamp(drawn, 0, totalLen);
    drawRoute.style.strokeDashoffset = totalLen - len;
    const pt = drawRoute.getPointAtLength(len);
    tip.forEach(c => { c.setAttribute('cx', pt.x); c.setAttribute('cy', pt.y); });
    stations.forEach((s, i) => {
      const at = i ? segStart[i - 1] + segLens[i - 1] : 0;
      s.classList.toggle('is-reached', len >= at - .5);
    });
  }

  // Steps only describe what is visible; counters run once, then stay final.
  function setStep(i, step) {
    const ch = scenes[i];
    if (stepOf[i] === step) return;
    stepOf[i] = step;
    ch.dataset.step = step;
    ch.querySelectorAll('[data-s]').forEach(el => el.classList.toggle('on', step >= +el.dataset.s));
    if (i === 2) count(ch.querySelector('.fs-num'), step >= 2);
    if (i === 4) count(ch.querySelector('.fs-num'), step >= 2);
  }
  // The final number stays in the page; the moving digits are drawn in CSS, so they are never read out.
  function count(el, go) {
    if (!el || counted.has(el)) return;
    if (!go) { el.dataset.now = el.dataset.start; return; }
    counted.add(el);
    const from = +el.dataset.from, to = +el.dataset.to;
    if (mode === 'static') { delete el.dataset.now; return; }
    const start = performance.now(), dur = 1500;
    const tick = now => {
      const k = easeOut(clamp((now - start) / dur));
      if (k < 1) { el.dataset.now = Math.round(from + (to - from) * k); requestAnimationFrame(tick); }
      else delete el.dataset.now;
    };
    requestAnimationFrame(tick);
  }
  function stepFor(i, t) {
    return t < 0 ? 0 : STEPS[i].filter(th => t >= th).length;
  }

  // Chapter-specific continuous motion.
  let chartPts = null, lastSettle = -1;
  function chart(settle) {
    if (Math.abs(settle - lastSettle) < .003) return;
    lastSettle = settle;
    const ch = scenes[5];
    if (!chartPts) {
      let seed = 7;
      const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647 * 2 - 1;
      chartPts = Array.from({ length: 33 }, () => [rand(), rand()]);
    }
    const amp = .07 + .93 * (1 - easeIO(settle));
    const line = (base, k, wave) => chartPts.map((r, i) => {
      const x = i * 10;
      const y = base + amp * (r[k] * 34 + Math.sin(i * .9 + k) * wave);
      return `${x},${clamp(y, 4, 146).toFixed(1)}`;
    }).join(' ');
    ch.querySelector('.fs-line-eval').setAttribute('points', line(18, 0, 14));
    ch.querySelector('.fs-line-trace').setAttribute('points', line(92, 1, 10));
  }
  function ticket(p) {
    const ch = scenes[0];
    const path = ch.querySelector('.fs-arc-draw');
    const len = path.getTotalLength();
    path.style.strokeDasharray = `${len} ${len}`;
    path.style.strokeDashoffset = len * (1 - p);
    const at = Math.max(.5, len * p);
    const pt = path.getPointAtLength(at), ahead = path.getPointAtLength(Math.min(len, at + 1));
    const angle = Math.atan2(ahead.y - pt.y, ahead.x - pt.x) * 180 / Math.PI + 45;
    ch.querySelector('.fs-plane').setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)}) rotate(${angle.toFixed(1)})`);
    ch.querySelector('.fs-ticket').classList.toggle('is-landed', p >= 1);
  }

  function setActive(c) {
    if (c === active) return;
    active = c;
    scenes.forEach((ch, i) => {
      ch.classList.toggle('is-active', i === c);
      ch.classList.toggle('is-past', i < c);
    });
    stations.forEach((s, i) => s.classList.toggle('is-current', i === c + 1 || (c === 0 && i === 0)));
    stations.slice(1).forEach((s, i) => s.toggleAttribute('aria-current', i === c));
  }

  function render() {
    frame = 0;
    if (!story || root.dataset.profileView !== 'detailed') return;
    ticket(introP);
    if (mode === 'static') {
      scenes.forEach((_, i) => setStep(i, STEPS[i].length));
      chart(1);
      return;
    }
    const vh = innerHeight;
    if (mode === 'pinned') {
      const dist = story.offsetHeight - stage.offsetHeight;
      const p = clamp((headerHeight() - story.getBoundingClientRect().top) / Math.max(1, dist));
      let acc = 0, c = 0, t = 0;
      for (; c < WEIGHTS.length; c++) {
        const w = WEIGHTS[c] / total;
        if (p < acc + w || c === WEIGHTS.length - 1) { t = clamp((p - acc) / w); break; }
        acc += w;
      }
      setActive(c);
      scenes.forEach((_, i) => {
        const local = i < c ? 1 : i > c ? -1 : t;
        setStep(i, i < c ? STEPS[i].length : stepFor(i, local));
        if (i === 5) chart(i < c ? 1 : i > c ? 0 : clamp((t - .04) / .62));
      });
      // Segment 0 (Mumbai → client) draws on arrival; chapter c draws segment c.
      let drawn = segLens[0] * introP;
      for (let i = 1; i < segLens.length; i++) {
        const f = i < c ? 1 : i > c ? 0 : easeIO(clamp(t / .5));
        drawn += segLens[i] * f;
        if (f < 1) break;
      }
      if (introP < 1) drawn = segLens[0] * introP;
      paintRoute(drawn);
    } else {
      scenes.forEach((ch, i) => {
        // Progress follows the chapter's visual: 0 as it enters, 1 near the top third.
        const r = ch.getBoundingClientRect();
        const v = (ch.querySelector('.fs-visual') || ch).getBoundingClientRect();
        const t = (vh * .92 - v.top) / (vh * .55);
        ch.classList.toggle('is-reached', vh * .8 - r.top >= 0);
        setStep(i, i === 0 ? STEPS[0].length : stepFor(i, t));
        if (i === 5) chart(clamp((t - .1) / .7));
      });
      const r = story.getBoundingClientRect();
      story.style.setProperty('--fs-rail', clamp((vh * .6 - r.top) / r.height).toFixed(4));
    }
  }
  const schedule = () => { if (!frame) frame = requestAnimationFrame(render); };

  function playIntro() {
    cancelAnimationFrame(introFrame);
    if (mode === 'static') { introP = 1; schedule(); return; }
    introP = 0;
    introStart = performance.now() + 350;
    const tick = now => {
      introP = easeIO(clamp((now - introStart) / 1700));
      render();
      if (introP < 1) introFrame = requestAnimationFrame(tick);
    };
    introFrame = requestAnimationFrame(tick);
  }

  function goTo(c, instant) {
    let top;
    if (mode === 'pinned') {
      const dist = story.offsetHeight - stage.offsetHeight;
      const before = WEIGHTS.slice(0, c).reduce((a, b) => a + b, 0);
      const p = (before + WEIGHTS[c] * (c ? .7 : 0)) / total;
      top = story.getBoundingClientRect().top + scrollY - headerHeight() + p * dist + (c ? 0 : 1);
    } else {
      top = scenes[c].getBoundingClientRect().top + scrollY - headerHeight();
    }
    window.scrollTo({ top, behavior: instant || reduced.matches ? 'auto' : 'smooth' });
  }

  function enter() {
    if (!story) build();
    if (impact && impact.parentNode !== scenes[0].querySelector('.fs-impact-slot')) {
      if (!impactHome.parentNode) impact.before(impactHome);
      scenes[0].querySelector('.fs-impact-slot').append(impact);
    }
    mode = '';
    layout();
    playIntro();
    render();
  }
  function leave() {
    cancelAnimationFrame(introFrame);
    if (impact && impactHome.parentNode) impactHome.after(impact);
  }
  function sync() {
    if (root.dataset.profileView === 'detailed') enter();
    else if (story) leave();
  }

  let resizeTimer;
  window.addEventListener('resize', () => {
    if (!story || root.dataset.profileView !== 'detailed') return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { layout(); stepOf.length = 0; lastSettle = -1; render(); }, 120);
  });
  window.addEventListener('scroll', () => { if (story && root.dataset.profileView === 'detailed') schedule(); }, { passive: true });
  reduced.addEventListener('change', () => { if (story && root.dataset.profileView === 'detailed') { mode = ''; layout(); stepOf.length = 0; playIntro(); } });
  document.addEventListener('portfolio:viewchange', sync);
  if (document.fonts?.ready) document.fonts.ready.then(() => { if (mode === 'pinned') { layoutRoute(); schedule(); } });
  sync();
})();
