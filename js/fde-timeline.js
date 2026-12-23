/* FDE Engineer view: Experience as a race track. A toon character starts at the
   first role in 2012 and walks through each one as the visitor scrolls. After
   Bluemeteor the road carries on towards the next stop. Roles, dates and text are read from the
   original timeline, which stays in the DOM for the other views, for print and
   for visitors without scripting. */
(() => {
  'use strict';
  const root = document.documentElement;
  const rail = document.querySelector('#work .c-rail');
  if (!rail) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
  const DEG = Math.PI / 180;

  /* ---------- Content, oldest role first ---------- */
  const decimalYear = text => {
    const [, month, year] = text.match(/([A-Z][a-z]{2})?\s*(\d{4})/) || [];
    return +year + (month ? 'JanFebMarAprMayJunJulAugSepOctNovDec'.indexOf(month) / 36 : 0);
  };
  const roles = [...rail.querySelectorAll(':scope > .c-item')].reverse().map(item => {
    const when = item.querySelector('.c-when').cloneNode(true);
    const length = when.querySelector('small');
    length?.remove();
    const dates = when.textContent.replace(/\s+/g, ' ').trim();
    const [from, to] = dates.split('–').map(s => s.trim());
    const article = item.querySelector('article');
    const copy = selector => {
      const el = article.querySelector(selector)?.cloneNode(true);
      el?.removeAttribute('style');
      el?.removeAttribute('open');
      return el;
    };
    return {
      dates, from, to, length: length?.textContent.trim() || '',
      title: article.querySelector('h3').textContent.replace(/\s+/g, ' ').trim(),
      company: article.querySelector('.c-co').textContent.split('·')[0].replace(/\(.*?\)/, '').trim(),
      head: ['h3', '.c-specialty', '.c-co'].map(copy).filter(Boolean),
      body: ['.c-sum', '.c-chips', 'details'].map(copy).filter(Boolean)
    };
  });
  if (roles.length < 2) return;
  // The month is dropped where space is tight; the card always shows the full dates.
  const short = text => text.replace(/^([A-Z][a-z]{2}) /, '<small>$1 </small>');
  const last = roles.length - 1;

  // Where each role stands along the walk; the road carries on after the last one.
  const LATEST = .94;
  const at = roles.map((_, i) => i * (LATEST - .02) / roles.length * 1.04);
  const calendar = [...roles.map((r, i) => [at[i], decimalYear(r.from)]), [LATEST, decimalYear(roles[last].to)]];
  const yearAt = p => {
    let i = 0;
    while (i < calendar.length - 2 && p >= calendar[i + 1][0]) i++;
    const [p0, y0] = calendar[i], [p1, y1] = calendar[i + 1];
    return Math.floor(y0 + (y1 - y0) * clamp((p - p0) / (p1 - p0)) + 1e-6);
  };
  const placeOf = year => {
    for (let i = 0; i < calendar.length - 1; i++) {
      const [p0, y0] = calendar[i], [p1, y1] = calendar[i + 1];
      if (year >= y0 && year <= y1) return p0 + (p1 - p0) * (year - y0) / (y1 - y0);
    }
    return 0;
  };
  const firstYear = Math.floor(calendar[0][1]), finalYear = Math.floor(calendar[calendar.length - 1][1]);
  const years = Array.from({ length: finalYear - firstYear + 1 }, (_, i) => firstYear + i);

  /* ---------- Markup ---------- */
  // One look per role on the page, plus one for the road ahead. Glasses stay on.
  const look = (n, art) => `<g class="ft-look ft-look-${n}">${art}</g>`;
  const code = 'm-4-3-4 4 4 4m8-8 4 4-4 4';
  const badge = '<path class="ft-lanyard" d="M0-106 8-82 13-105"/><rect class="ft-badge" x="3" y="-83" width="10" height="13" rx="1.5"/><path class="ft-fine" d="M5.5-74h5"/><circle class="ft-dot" cx="8" cy="-78.5" r="1.8"/>';
  const TORSO = [
    // Senior Frontend Engineer: open hoodie, code tee, headphones
    look(0, `<path class="ft-tee" d="M1-107 3-59H14l-1-39c-1-6-5-9-12-9z"/><path class="ft-mark" transform="translate(8 -84) scale(.62)" d="${code}"/><path class="ft-hood" d="M-14-97c-5-8 1-14 9-12l7 4-5 10z"/><path class="ft-phones" d="M-8-107c1 9 17 9 19 0"/><rect class="ft-cup" x="6" y="-110" width="8" height="11" rx="3.5"/>`),
    // Team Lead: shirt, knit vest, lanyard
    look(1, `<path class="ft-vest" d="M-12-104c4-3 7-4 10-4l8 20 6-18c2 2 3 5 3 10l2 38c0 5-3 7-8 7H-9c-5 0-8-2-8-7z"/><path class="ft-collar" d="m-4-109 10 14 8-13-4-3H-1z"/>${badge}`),
    // Senior Frontend Architect: roll neck, long coat, scarf
    look(2, `<path class="ft-tail" d="M-16-62-19-32c9 4 20 4 27 1l7-31z"/><path class="ft-roll" d="M1-107 4-58H14l-1-39c-1-6-5-10-12-10z"/><path class="ft-scarf" d="M-9-111c6 4 14 4 20 0l2 7c-7 5-17 5-24 0z"/><path class="ft-scarf" d="M-6-103 0-101-2-74l-8-2z"/>`),
    // Principal Forward-Deployed Engineer: field jacket, pack strap, pass
    look(3, `<path class="ft-fine" d="M6-106 8-52M-8-68H2v11H-8zM10-68h5v10h-5"/>${badge}<path class="ft-strap" d="M-7-106c-5 10-5 22-1 32"/>`),
    // The road ahead: blazer, shirt and tie
    look(4, `<path class="ft-shirt" d="M-1-107 7-82l6-22c-2-3-7-4-14-3z"/><path class="ft-tie" d="m5-104 4 1 1 13-3 7-3-7z"/><path class="ft-lapel" d="M-1-107 7-81l0 20M13-104 7-82M8-72h.1"/>`)
  ].join('');
  const HANDLE = '<path class="ft-handle" d="M-6 5V0H6V5"/>';
  const CARRY = [
    look(0, `<rect class="ft-laptop" x="-18" y="2" width="36" height="24" rx="3"/><path class="ft-mark" transform="translate(0 13)" d="${code}"/>`),
    look(1, '<rect class="ft-board-hand" x="-12" y="2" width="24" height="31" rx="2.5"/><rect class="ft-clip" x="-5" y="-1" width="10" height="6" rx="1.5"/><path class="ft-fine" d="M-1 12h8M-1 19h8M-1 26h8"/><path class="ft-mark ft-ticks" d="m-8 12 1.5 1.5 3-3M-8 19l1.5 1.5 3-3M-8 26l1.5 1.5 3-3"/>'),
    look(2, '<g transform="rotate(-16 0 7)"><rect class="ft-plan" x="-25" y="2" width="50" height="11" rx="5.5"/><path class="ft-fine" d="M-14 2v11M14 2v11"/><ellipse class="ft-dot" cx="21" cy="7.5" rx="2" ry="3"/></g>'),
    look(3, `${HANDLE}<rect class="ft-kitcase" x="-18" y="5" width="36" height="24" rx="4"/><path class="ft-fine" d="M-18 12H18"/><path class="ft-pin" d="M0 26c-4-4-5-6-5-8a5 5 0 0 1 10 0c0 2-1 4-5 8z"/>`),
    look(4, '<rect class="ft-tablet" x="-19" y="2" width="38" height="27" rx="3.5"/><path class="ft-graph" d="M-11 15 0 8 11 13M-11 15 1 23 11 13M0 8 1 23"/><circle class="ft-node-dot" cx="-11" cy="15" r="2.6"/><circle class="ft-node-dot" cx="0" cy="8" r="2.6"/><circle class="ft-node-dot" cx="11" cy="13" r="2.6"/><circle class="ft-node-dot" cx="1" cy="23" r="2.6"/>')
  ].join('');
  const leg = side => `<g class="ft-leg ft-${side}" data-leg="${side}"><path class="ft-trouser" d="M0 0V27"/>
    <g data-shin><path class="ft-trouser" d="M0 0V23"/><path class="ft-shoe" d="M-7 22h11c7 0 11 4 11 9H-7z"/></g></g>`;
  const arm = side => `<g class="ft-arm ft-${side}" data-arm="${side}"><path class="ft-sleeve" d="M0 0V18"/>
    <g data-fore><path class="ft-sleeve" d="M0 0V13"/><circle class="ft-skin" cx="0" cy="19" r="5.5"/>${side === 'front' ? `<g data-bag>${CARRY}</g>` : ''}</g></g>`;
  const walker = `
    <svg class="ft-walker" viewBox="-60 -162 120 166">
      <ellipse class="ft-shadow" cx="0" cy="1" rx="30" ry="3"/>
      <g data-body>
        ${arm('back')}${look(3, '<rect class="ft-pack" x="-29" y="-104" width="20" height="40" rx="8"/><path class="ft-fine" d="M-27-82h12"/>')}${leg('back')}${leg('front')}
        <path class="ft-hoodie" d="M-14-96c0-8 6-12 14-12s15 4 15 12l2 38c0 5-3 7-8 7H-9c-5 0-8-2-8-7z"/>
        ${TORSO}
        <g data-head>
          <path class="ft-skin" d="M-5-114h11v11H-5z"/>
          <path class="ft-skin" d="M-19-131c0-14 9-22 21-22s20 9 20 21c0 14-8 22-21 22-12 0-20-8-20-21z"/>
          <path class="ft-hair" d="M-19-126c-6-20 5-33 22-33 14 0 21 8 20 18-9 1-18-1-24-6-2 6-5 10-9 11l-2 9z"/>
          <circle class="ft-skin" cx="-10" cy="-128" r="4.5"/>
          <ellipse class="ft-eye" cx="6.5" cy="-130" rx="1.9" ry="2.6"/><ellipse class="ft-eye" cx="18" cy="-130" rx="1.8" ry="2.5"/>
          <path class="ft-glasses" d="M-8-131l8 0M12.5-131.5h1M0-135.5h12.5v7a4 4 0 0 1-4 4H4a4 4 0 0 1-4-4zM13.5-135.5H24v7a4 4 0 0 1-4 4h-2.5a4 4 0 0 1-4-4z"/>
          <path class="ft-smile" d="M6-119c3 3 7 3 10 0"/>
          ${look(4, '<path class="ft-mic" d="M-10-124c2 8 7 10 13 9"/><circle class="ft-dot" cx="4" cy="-115" r="2.2"/><circle class="ft-dot" cx="-10" cy="-128" r="3"/>')}
        </g>
        ${arm('front')}
      </g>
    </svg>`;

  const race = document.createElement('div');
  race.className = 'ft-race';
  race.innerHTML = `
    <div class="ft-pin">
      <div class="ft-strip">
        <div class="ft-top">
          <p class="ft-year" aria-hidden="true"><span>${firstYear}</span></p>
          <nav class="ft-laps" aria-label="Career timeline">
            <span class="ft-progress" aria-hidden="true"><i></i></span>
            ${roles.map((r, i) => `<button type="button" data-role="${i}"><i aria-hidden="true"></i><b>${short(r.from)}</b><span>${r.company}</span></button>`).join('')}
          </nav>
        </div>
        <div class="ft-scene" aria-hidden="true">
          <div class="ft-sky"><i class="ft-stars"></i><i class="ft-sun"></i><i class="ft-moon"></i><div class="ft-clouds"><i></i></div><div class="ft-clouds ft-clouds-near"><i></i></div></div>
          <div class="ft-far"></div>
          <div class="ft-world">
            <div class="ft-road"></div>
            ${years.map(y => `<span class="ft-tick" data-at="${placeOf(y)}">${y}</span>`).join('')}
            <span class="ft-grid" data-at="0"></span>
            ${roles.map((r, i) => `<div class="ft-sign"${i % 2 ? ' data-raised' : ''} data-at="${at[i]}">${i ? '' : `<p class="ft-lights">${'<i></i>'.repeat(5)}</p>`}<p class="ft-board"><b><i>${short(r.from)} –</i> <i>${short(r.to)}</i></b><span class="ft-role">${r.title}</span><span>${r.company}</span></p></div>`).join('')}
            <span class="ft-ahead"></span>
            <div class="ft-next"><p><b>Next stop</b><span>The journey continues</span></p></div>
          </div>
          <div class="ft-hero">${walker}</div>
        </div>
      </div>
      <ol class="ft-cards">${roles.map((r, i) => `<li class="ft-card" data-role="${i}"><div class="ft-head"><p class="ft-dates">${r.dates}${r.length ? `<span>${r.length}</span>` : ''}</p></div><div class="ft-body"></div></li>`).join('')}</ol>
    </div>`;
  const q = s => race.querySelector(s), qa = s => [...race.querySelectorAll(s)];
  const cards = qa('.ft-card');
  cards.forEach((card, i) => {
    card.querySelector('.ft-head').append(...roles[i].head);
    card.querySelector('.ft-body').append(...roles[i].body);
  });
  rail.after(race);

  const pin = q('.ft-pin'), strip = q('.ft-strip'), scene = q('.ft-scene'), world = q('.ft-world'), far = q('.ft-far'), clouds = qa('.ft-clouds');
  const hero = q('.ft-hero'), year = q('.ft-year span'), progress = q('.ft-progress i'), laps = qa('.ft-laps button');
  const placed = qa('[data-at]'), next = q('.ft-next'), ahead = q('.ft-ahead'), signs = qa('.ft-sign');
  const bag = q('[data-bag]'), body = q('[data-body]'), head = q('[data-head]');
  const legs = qa('[data-leg]').map(el => [el, el.querySelector('[data-shin]')]);
  const arms = qa('[data-arm]').map(el => [el, el.querySelector('[data-fore]')]);

  /* ---------- Layout ---------- */
  const isOn = () => root.dataset.profileView === 'detailed';
  const headerHeight = () => document.querySelector('header.top')?.offsetHeight || 0;
  const HOLD = .94; // the last stretch of scroll holds on the open road
  let mode = '', width = 0, start = 0, distance = 0, scale = 1;
  const worldX = p => start + p * distance;
  const screenX = p => mode === 'static' ? worldX(p) : width * (mode === 'flow' ? .24 + .22 * p : .16 + .5 * p);

  function layout() {
    mode = reduced.matches ? 'static' : innerWidth >= 900 && innerHeight >= 620 ? 'pinned' : 'flow';
    race.dataset.mode = mode;
    race.style.setProperty('--ft-top', headerHeight() + 'px');
    // On the pinned stage the scene takes all the height the longest role leaves free.
    race.style.removeProperty('--ft-scene');
    if (mode === 'pinned') {
      const need = Math.max(...cards.map(c => {
        const more = c.querySelector('details[open]');
        return c.scrollHeight + 2 - (more ? more.offsetHeight - more.querySelector('summary').offsetHeight : 0);
      }));
      const free = q('.ft-cards').offsetHeight + scene.offsetHeight - need;
      race.style.setProperty('--ft-scene', Math.round(Math.min(560, Math.max(222, free))) + 'px');
    }
    race.style.height = mode === 'pinned' ? Math.round(pin.offsetHeight + innerHeight * 3.4) + 'px' : '';
    width = scene.clientWidth;
    scale = hero.offsetWidth / 120;
    start = width * (mode === 'static' ? .1 : mode === 'flow' ? .24 : .16);
    distance = mode === 'static' ? width * (width < 600 ? .54 : .64) : Math.max(width * 2.7, 1250);
    placed.forEach(el => { el.style.left = worldX(+el.dataset.at).toFixed(1) + 'px'; });
    // The next stop stands ahead of him, still to be reached.
    next.style.left = (worldX(1) + width * (mode === 'static' ? .16 : mode === 'flow' ? .27 : .2)).toFixed(1) + 'px';
    ahead.style.left = (worldX(1) + 24 * scale + 20).toFixed(1) + 'px';
    world.style.width = far.style.width = clouds[0].style.width = clouds[1].style.width = Math.ceil(worldX(1) + width) + 'px';
  }

  // How far the visitor has scrolled through the section, as 0 to 1.
  function target() {
    if (mode === 'static') return 1;
    if (mode === 'pinned') {
      const travel = race.offsetHeight - pin.offsetHeight;
      return clamp((headerHeight() - race.getBoundingClientRect().top) / Math.max(1, travel) / HOLD);
    }
    const line = readingLine();
    const tops = cards.map(c => c.getBoundingClientRect().top);
    // Arrive while the last role is still being read, before the track scrolls away.
    const end = cards[last].getBoundingClientRect().bottom - (innerHeight - line) * .4;
    const marks = [...tops, Math.max(tops[last] + 60, end)];
    const goal = [...at, 1];
    if (line <= marks[0]) return 0;
    for (let i = 0; i < marks.length - 1; i++) {
      if (line < marks[i + 1]) return goal[i] + (goal[i + 1] - goal[i]) * (line - marks[i]) / (marks[i + 1] - marks[i]);
    }
    return 1;
  }
  const readingLine = () => {
    const under = headerHeight() + strip.offsetHeight;
    return under + (innerHeight - under) * .12;
  };

  function goTo(i, instant) {
    const top = mode === 'pinned'
      ? race.getBoundingClientRect().top + scrollY - headerHeight() + (at[i] + .012) * HOLD * (race.offsetHeight - pin.offsetHeight)
      : cards[i].getBoundingClientRect().top + scrollY - (mode === 'flow' ? readingLine() - 8 : headerHeight() + 16);
    window.scrollTo({ top, behavior: instant || reduced.matches ? 'instant' : 'smooth' });
  }

  /* ---------- Painting ---------- */
  let shown = 0, phase = 0, stride = 0, hurry = 0, facing = 1, onward = 0, frame = 0, before = 0, active = -1;
  // The stylesheet crossfades clothes and blends colours whenever the look changes.
  const figure = q('.ft-walker');
  const dress = n => { if (figure.dataset.look !== String(n)) figure.dataset.look = n; };
  const turn = (el, x, y, angle) => el.setAttribute('transform', `translate(${x} ${y}) rotate(${angle.toFixed(1)})`);

  function pose() {
    const swing = (24 + 12 * hurry) * stride, bounce = Math.abs(Math.cos(phase)) * 3.5 * stride;
    legs.forEach(([thigh, shin], i) => {
      const a = phase + i * Math.PI;
      turn(thigh, 0, -58, -Math.sin(a) * swing + (i ? -7 : 7) * (1 - stride));
      // The knee bends while that leg swings forward.
      turn(shin, 0, 27, Math.max(0, Math.cos(a)) * (38 + 26 * hurry) * stride);
    });
    arms.forEach(([upper, fore], i) => {
      const a = phase + (1 - i) * Math.PI, side = i ? 1 : -1;
      const walk = Math.sin(a) * swing * 1.15;
      turn(upper, side * 2, -95, i ? walk : walk * (1 - onward) - 98 * onward);
      const bend = i ? -8 - 8 * stride : (-(14 + 46 * hurry) * stride - 8) * (1 - onward);
      turn(fore, 0, 18, bend);
      // The case hangs level while the arm swings.
      if (i) turn(bag, 0, 22, -(walk + bend) * .85);
    });
    // Planted feet: the hip drops as the legs spread.
    const drop = 54 * (1 - Math.cos(swing * Math.abs(Math.sin(phase)) * DEG));
    body.setAttribute('transform', `translate(0 ${(drop - bounce * .4).toFixed(1)}) rotate(${(7 * hurry * stride).toFixed(1)} 0 -58)`);
    head.setAttribute('transform', `rotate(${(Math.sin(phase * 2) * 2 * stride - 3 * onward).toFixed(1)} 0 -110)`);
  }

  function paint() {
    const x = screenX(shown), camera = worldX(shown) - x;
    world.style.transform = `translate3d(${-camera.toFixed(1)}px,0,0)`;
    far.style.transform = `translate3d(${(-camera * .3).toFixed(1)}px,0,0)`;
    clouds.forEach((c, i) => { c.style.transform = `translate3d(${(-camera * (i ? .16 : .07)).toFixed(1)}px,0,0)`; });
    hero.style.transform = `translate3d(${x.toFixed(1)}px,0,0) scaleX(${facing})`;
    progress.style.transform = `scaleX(${clamp(shown / at[last] * (last / roles.length) * (shown < at[last] ? 1 : 0) + (shown >= at[last] ? last / roles.length + (shown - at[last]) / (1 - at[last]) / roles.length : 0)).toFixed(4)})`;
    const y = String(yearAt(shown));
    if (year.textContent !== y) year.textContent = y;
    let now = 0;
    at.forEach((p, i) => { if (shown >= p - .004) now = i; });
    if (now !== active) {
      active = now;
      cards.forEach((c, i) => { c.classList.toggle('is-active', i === now); c.classList.toggle('is-past', i < now); });
      laps.forEach((b, i) => { b.classList.toggle('is-past', i <= now); b.toggleAttribute('data-current', i === now); if (i === now) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      signs.forEach((s, i) => s.classList.toggle('is-reached', i <= now));
    }
    dress(shown >= .985 ? roles.length : now);
    race.classList.toggle('is-off', shown > .006);
    pose();
  }

  function tick(time) {
    frame = 0;
    if (!isOn()) return;
    const dt = Math.min(50, time - before || 16);
    before = time;
    const goal = target();
    const old = shown;
    shown += (goal - shown) * (1 - Math.exp(-dt / 130));
    if (Math.abs(goal - shown) < .0004) shown = goal;
    const moved = (shown - old) * distance;
    const speed = Math.abs(moved) / dt; // px per ms
    if (Math.abs(moved) > .15) facing = moved > 0 ? 1 : -1;
    // Legs keep pace with the ground, up to a sprint the eye can still follow.
    phase += clamp(moved / (92 * scale) * Math.PI * 2, -.026 * dt, .026 * dt);
    const ease = 1 - Math.exp(-dt / 110);
    stride += ((speed > .02 ? 1 : 0) - stride) * ease;
    hurry += (clamp((speed - .35) / 1.1) - hurry) * ease;
    // At the end of the road so far he points ahead, not back.
    const there = shown >= .985;
    onward += ((there ? 1 : 0) - onward) * ease;
    if (there) facing = 1;
    paint();
    if (shown !== goal || stride > .01 || Math.abs(onward - (there ? 1 : 0)) > .01) frame = requestAnimationFrame(tick);
  }
  const wake = () => {
    if (frame || !isOn() || mode === 'static') return;
    before = 0;
    frame = requestAnimationFrame(tick);
  };

  function settle() {
    if (!isOn()) return;
    layout();
    shown = target();
    stride = hurry = 0;
    onward = shown >= .985 ? 1 : 0;
    facing = 1;
    active = -1;
    paint();
  }

  /* ---------- Events ---------- */
  q('.ft-laps').addEventListener('click', event => {
    const button = event.target.closest('[data-role]');
    if (button) goTo(+button.dataset.role);
  });
  // Keyboard users can reach a card that is not on stage yet; bring it forward.
  q('.ft-cards').addEventListener('focusin', event => {
    const i = +event.target.closest('.ft-card').dataset.role;
    if (mode === 'pinned' && i !== active) goTo(i, true);
  });
  window.addEventListener('scroll', wake, { passive: true });
  race.addEventListener('toggle', wake, true);
  let timer = 0;
  window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(settle, 120); });
  reduced.addEventListener('change', settle);
  const sync = () => { root.classList.toggle('ft-ready', isOn()); settle(); };
  document.addEventListener('portfolio:viewchange', sync);
  document.fonts?.ready.then(settle);
  sync();
})();
