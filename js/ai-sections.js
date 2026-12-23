/* AI Engineer view: everything after the story. Selected work becomes three
   things to try, What I do a weighted sentence, Approach the reasoning loop,
   Experience the trace of a career drawn to scale, Skills plain text at the
   size it deserves, Courses one stream per academy (the rain is js/ai-hud.js),
   Education a set of credential chips, Sectors a switchboard and Contact a console that opens a channel.
   Names, dates, counts and links are read from the original sections, which
   stay in the DOM for the other views, for print and without scripting. */
(() => {
  'use strict';
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const ids = ['selected', 'focus', 'approach', 'work', 'stack', 'courses', 'education', 'contact'];
  const at = Object.fromEntries(ids.map(id => [id, document.getElementById(id)]));
  if (ids.some(id => !at[id])) return;
  const ORDER = ['selected', 'ask', 'focus', 'approach', 'work', 'stack', 'courses', 'education', 'sectors', 'oss'];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const isOn = () => root.dataset.profileView === 'minimalist';
  const text = (el, s) => (s ? el && $(s, el) : el)?.textContent.replace(/\s+/g, ' ').trim() || '';
  const safe = v => v.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const icon = (id, size = 18) => `<svg class="ic" width="${size}" height="${size}" aria-hidden="true"><use href="#${id}"></use></svg>`;
  const make = (tag, cls, html) => { const el = document.createElement(tag); el.className = cls; el.innerHTML = html; return el; };
  const press = (buttons, on) => buttons.forEach(b => b.setAttribute('aria-pressed', String(b === on)));
  const seen = [];
  let built = false, watcher = null, loop, trace, frame = 0;

  /* ---------- Selected work: three things to try ---------- */
  const PAIRS = [['prod_name', 'Product title'], ['clr', 'Color'], ['wt_kg', 'Weight (kg)']];
  const MATCH = [[.96, .16, .1], [.12, .9, .06], [.08, .05, .93]];
  const demos = [
    `<div class="aie-run"><p class="aie-req"><span>Request</span>Fill in missing titles for these SKUs</p>
      <ol>${['Find the matching SKUs', 'Draft the new titles', 'Apply the changes'].map((s, i) => `<li data-state="idle"><b>${s}</b><em>${i < 2 ? 'Read' : 'Write'}</em><span>Not started</span></li>`).join('')}</ol>
      <div class="aie-row"><button type="button" class="aie-go" data-run>Run it</button><button type="button" data-break>Run it and break step 2</button><button type="button" data-yes hidden class="aie-go">Approve the write</button><button type="button" data-no hidden>Reject it</button></div>
      <p class="aie-log-head">Audit ledger</p><ol class="aie-log" role="log" aria-label="Audit ledger"><li>Empty. Every run writes its own.</li></ol></div>`,
    `<div class="aie-match"><table><caption>Pick the retailer field that fits each supplier field</caption><thead><tr><td></td>${PAIRS.map(p => `<th scope="col">${p[1]}</th>`).join('')}</tr></thead>
      <tbody>${PAIRS.map((p, r) => `<tr><th scope="row"><code>${p[0]}</code></th>${PAIRS.map((q, c) => `<td><button type="button" style="--a:${MATCH[r][c]}" data-r="${r}" data-c="${c}" aria-pressed="false" aria-label="${p[0]} to ${q[1]}, ${r === c ? 'strong' : 'weak'} match">${icon('i-circle-check', 22)}</button></td>`).join('')}</tr>`).join('')}</tbody></table>
      <div class="aie-row"><button type="button" class="aie-go" data-all>Accept all suggestions</button><p role="status"></p></div></div>`,
    (() => { // 29 × 19 = 551 lookups; an 8 × 5 window holds the 40 that are visible.
      const dot = (c, r) => `M${c * 12 + 2} ${r * 12 + 2}h8v8h-8z`, inside = (c, r) => c > 9 && c < 18 && r > 6 && r < 12;
      const row = (r, test) => [...Array(29)].map((_, c) => (test(c, r) ? dot(c, r) : '')).join('');
      return `<div class="aie-lookups" data-now="after"><svg viewBox="-2 -2 352 232" role="img" aria-label="551 lookup operations, reduced to the 40 for visible rows">
        ${[...Array(19)].map((_, r) => `<path class="aie-off" style="--i:${Math.abs(r - 9)}" d="${row(r, (c, y) => !inside(c, y))}"/>`).join('')}
        <path class="aie-in" d="${[...Array(19)].map((_, r) => row(r, inside)).join('')}"/><rect x="117" y="81" width="102" height="66"/></svg>
        <p><strong>40</strong><span>lookup operations</span></p>
        <div class="aie-row"><button type="button" data-now="before" aria-pressed="false">Before</button><button type="button" data-now="after" aria-pressed="true">After</button></div></div>`;
    })()
  ];
  function buildWork() {
    const cases = make('div', 'aie-cases', $$('.stories .alt', at.selected).map((a, i) => `
      <article class="aie-case aie-c${i}"><div class="aie-case-copy"><p class="aie-where">${safe(text(a, '.idx').replace(/^\d+ · /, ''))}</p><h3>${safe(text(a, 'h3'))}</h3>
        <p>${safe(text(a, '.a-body > p:not([class])'))}</p><ul>${$$('.chips em', a).map(c => `<li>${safe(text(c))}</li>`).join('')}</ul></div>
        <div class="aie-demo">${demos[i]}<p class="aie-cap">${i === 2 ? 'Real numbers' : 'Illustration'}</p></div></article>`).join(''));
    $('.stories', at.selected).after(cases);
    seen.push(...cases.children);
    wireRun($('.aie-run', cases));
    wireMatch($('.aie-match', cases));
    const look = $('.aie-lookups', cases), modes = $$('button', look);
    const show = m => { look.dataset.now = m; press(modes, modes.find(b => b.dataset.now === m)); $('strong', look).textContent = m === 'after' ? '40' : '~551'; };
    look.addEventListener('click', e => { const b = e.target.closest('button'); if (b) show(b.dataset.now); });
    // Open on the slow version, then drop to 40 once the visitor sees it.
    if (!reduced.matches && 'IntersectionObserver' in window) {
      show('before');
      const o = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { o.disconnect(); setTimeout(() => show('after'), 900); } }, { threshold: .7 });
      o.observe(look);
    }
  }
  function wireRun(run) {
    const rows = $$('ol:not(.aie-log) li', run), log = $('.aie-log', run), b = k => $(`[data-${k}]`, run);
    let timers = [];
    const say = { idle: 'Not started', busy: 'Running', done: 'Done', failed: 'Failed', again: 'Trying another way', wait: 'Waiting for you', no: 'Not run' };
    const state = (n, s) => { rows[n].dataset.state = s; $('span', rows[n]).textContent = say[s]; };
    const note = (s, fresh) => { if (fresh) log.textContent = ''; log.append(make('li', '', s)); };
    const waiting = on => { b('yes').hidden = b('no').hidden = !on; b('run').hidden = b('break').hidden = on; };
    function start(broken) {
      timers.forEach(clearTimeout); timers = [];
      rows.forEach((_, i) => state(i, 'idle'));
      const script = [[() => { state(0, 'busy'); note('Plan written: 2 reads, 1 write', true); }], [() => { state(0, 'done'); state(1, 'busy'); note('Step 1 finished'); }],
        ...(broken ? [[() => { state(1, 'failed'); note('Step 2 failed'); }], [() => { state(1, 'again'); note('Agent planned again'); }]] : []),
        [() => { state(1, 'done'); note('Step 2 finished'); state(2, 'wait'); note('Step 3 is a write. Paused for approval'); waiting(true); if (run.contains(document.activeElement) || document.activeElement === document.body) b('yes').focus({ preventScroll: true }); }]];
      script.forEach(([f], i) => { if (reduced.matches) f(); else timers.push(setTimeout(f, i * 850)); });
    }
    const end = ok => { state(2, ok ? 'done' : 'no'); note(ok ? 'Approved by you. Changes applied' : 'Rejected by you. Nothing was written'); waiting(false); b('run').textContent = 'Run it again'; b('run').focus({ preventScroll: true }); };
    b('run').addEventListener('click', () => start(false));
    b('break').addEventListener('click', () => start(true));
    b('yes').addEventListener('click', () => end(true));
    b('no').addEventListener('click', () => end(false));
  }
  function wireMatch(box) {
    const cells = $$('td button', box), good = cells.filter(c => c.dataset.r === c.dataset.c), status = $('[role="status"]', box), all = $('[data-all]', box);
    const on = c => c.getAttribute('aria-pressed') === 'true';
    const tally = s => { const n = good.filter(on).length; all.textContent = n === 3 ? 'Start over' : 'Accept all suggestions'; status.textContent = s || (n === 3 ? 'All three mapped and reviewed.' : n ? `${n} of 3 accepted.` : 'A stronger color means a stronger match. You decide.'); };
    box.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b === all) { const to = String(!good.every(on)); good.forEach(c => c.setAttribute('aria-pressed', to)); tally(); return; }
      if (!good.includes(b)) { tally(`${PAIRS[b.dataset.r][0]} is a weak match for ${PAIRS[b.dataset.c][1]}. That is why a person reviews it.`); return; }
      b.setAttribute('aria-pressed', String(!on(b)));
      tally();
    });
    tally();
  }

  /* ---------- What I do: one sentence, weighted. Approach: the loop ---------- */
  function buildFocus() {
    const cards = Object.fromEntries($$('.w-card', at.focus).map(c => [text(c, 'h3'), text(c, 'p:not(.mono)')]));
    const line = [['I build ', 'Agent architecture', 1, 'agent architecture'], [', prove it with ', 'Evals and release gates', .8, 'evals and release gates'], [' and put it in front of people through ', 'Streaming AI UX', .65, 'streaming AI UX'],
      ['. Underneath are ', 'Enterprise frontend', .45, 'enterprise frontend'], [', ', 'Data-dense screens', .35, 'data-dense screens'], [' and ', 'Technical leadership', .35, 'technical leadership']];
    if (line.some(l => !cards[l[1]])) return;
    const el = make('div', 'aie-focus', `<p class="aie-sentence">${line.map(([pre, k, a, label], i) => `${pre}<button type="button" style="--a:${a}" data-k="${k}" aria-pressed="${!i}">${label}</button>`).join('')}.</p>
      <div class="aie-means" aria-live="polite"><h3></h3><p></p></div>`);
    $('.w-feat', at.focus).after(el);
    const buttons = $$('button', el);
    const pick = b => { press(buttons, b); $('h3', el).textContent = b.dataset.k; $('.aie-means p', el).textContent = cards[b.dataset.k]; };
    buttons.forEach(b => { b.addEventListener('click', () => pick(b)); b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') pick(b); }); });
    pick(buttons[0]);
    seen.push(el);
  }
  function buildApproach() {
    const items = $$('.a-mini li', at.approach).map(l => [text(l, 'b'), text(l, 'small')]);
    const arc = i => { const p = a => `${(150 + 128 * Math.cos(a)).toFixed(1)} ${(150 + 128 * Math.sin(a)).toFixed(1)}`, s = i * Math.PI / 2 - Math.PI / 2 + .09; return `<path data-arc="${i}" d="M${p(s)}A128 128 0 0 1 ${p(s + Math.PI / 2 - .18)}"/>`; };
    loop = make('div', 'aie-loop', `<div class="aie-ring"><svg viewBox="0 0 300 300" aria-hidden="true">${items.map((_, i) => arc(i)).join('')}<g class="aie-orbit"><circle cx="150" cy="22" r="8"/></g></svg>
      <blockquote><p>${safe(text(at.approach, 'blockquote p'))}</p></blockquote></div>
      <ol>${items.map(([h, p]) => `<li><h3>${safe(h)}</h3><p>${safe(p)}</p></li>`).join('')}</ol>`);
    $('.a-quote', at.approach).after(loop);
  }

  /* ---------- Experience: a trace drawn to scale ---------- */
  const FROM = 2012, TO = 2027, MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
  function buildTrace() {
    const point = s => { const m = MONTHS.indexOf(s.slice(0, 3)), y = +s.match(/\d{4}/)[0]; return y + (m > 0 ? m / 12 : 0); };
    const roles = $$('.c-rail > .c-item', at.work).map(item => {
      const when = $('.c-when', item).cloneNode(true), span = text(when, 'small');
      $('small', when)?.remove();
      const dates = text(when), [a, b] = dates.split(' – ').map(point);
      return { dates, span, a, b, title: text(item, 'h3'), also: text(item, '.c-specialty'), where: text(item, '.c-co'), sum: text(item, '.c-sum'), chips: $$('.c-chips li', item).map(c => text(c)), results: $('.kr', item)?.innerHTML || '' };
    });
    // Year-only end dates run up to the start of the next role.
    roles.forEach((r, i) => { if (i && !/[A-Z]/.test(r.dates)) r.b = Math.max(r.b, roles[i - 1].a); });
    const pc = y => ((y - FROM) / (TO - FROM) * 100).toFixed(2) + '%';
    const bar = r => `left:${pc(r.a)};width:${((r.b - r.a) / (TO - FROM) * 100).toFixed(2)}%`;
    trace = make('div', 'aie-career', `
      <div class="aie-axis" aria-hidden="true"><div>${[2012, 2015, 2018, 2021, 2024, 2027].map(y => `<span style="left:${pc(y)}">${y}</span>`).join('')}</div><p>${roles.map(r => `<i style="${bar(r)}"></i>`).join('')}</p></div>
      <ol>${roles.map((r, i) => `<li><div class="aie-span" aria-hidden="true"><i style="${bar(r)}"></i></div>
        <div class="aie-role"><div><p class="aie-when">${safe(r.dates)}${r.span ? `, ${safe(r.span)}` : ''}</p><h3>${safe(r.title)}</h3>${r.also ? `<p class="aie-also">${safe(r.also)}</p>` : ''}<p class="aie-co">${safe(r.where)}</p></div>
        <div><p class="aie-sum">${safe(r.sum)}</p>${r.chips.length ? `<ul class="aie-facts">${r.chips.map(c => `<li>${safe(c)}</li>`).join('')}</ul>` : ''}
        ${r.results ? `<details${i ? '' : ' open'}><summary>${icon('i-chevron-down', 18)}Key results</summary><ul>${r.results}</ul></details>` : ''}</div></div></li>`).join('')}</ol>`);
    $('.c-rail', at.work).after(trace);
    seen.push(...$$('ol > li', trace).filter(li => $('.aie-span', li)));
  }

  /* ---------- Skills, courses and education ---------- */
  function buildSkills() {
    const el = make('div', 'aie-skills', `
      <section><h3>${safe(text(at.stack, '#tech-ai-title'))}</h3><ul class="aie-big">${$('.tech-ai-grid', at.stack).innerHTML}</ul></section>
      <div class="aie-domains">${$$('.tech-domain', at.stack).map(d => `<section><h3>${safe(text(d, 'h5'))}</h3><ul>${$('ul', d).innerHTML}</ul></section>`).join('')}</div>
      <dl><div><dt>Status</dt><dd>${safe(text(at.stack, '.s-live'))}</dd></div>${$$('.s-rows > div', at.stack).map(d => `<div><dt>${safe(text(d, 'dt'))}</dt><dd>${safe(text(d, 'dd'))}</dd></div>`).join('')}
        <div class="aie-ways"><dt>How I work</dt><dd>${$$('.ways li', at.stack).map(l => safe(text(l))).join(', ')}</dd></div></dl>`);
    $('.skills-grid', at.stack).after(el);
    seen.push($('section', el));
  }
  function buildCourses() {
    const sources = $$('.cs-src[data-group="learn"]', at.courses).map(s => ({ key: s.dataset.csSrc, name: s.dataset.name, mark: $('.cr-mark', s)?.outerHTML || '', items: $$('li', s) }));
    const names = { badge: 'Badge', certificate: 'Certificate', completed: 'Completed' };
    const open = k => `data-aie-open="${k}" aria-haspopup="dialog"`;
    const el = make('div', 'aie-courses', `
      <div class="aie-tabs" role="group" aria-label="Show courses from"><button type="button" data-src="" aria-pressed="true">All <span>${sources.reduce((n, s) => n + s.items.length, 0)}</span></button>${sources.map(s => `<button type="button" data-src="${s.key}" aria-pressed="false">${safe(s.name)} <span>${s.items.length}</span></button>`).join('')}</div>
      <ul class="aie-key">${Object.entries(names).map(([k, n]) => `<li class="is-${k}">${n}</li>`).join('')}</ul>
      <div class="aie-corpus" id="aie-corpus">${sources.map(s => `<section class="aie-stream" data-of="${s.key}"><h3>${s.mark}<span>${safe(s.name)}</span><b>${s.items.length}</b></h3><ul>${s.items.map(li => { const a = $('a', li), t = safe(text(li, '.cs-t')), k = li.dataset.kind, inner = `${t}<span class="aie-sr">, ${names[k] || k}</span>`; return `<li class="is-${k}">${a ? `<a href="${safe(a.getAttribute('href'))}" target="_blank" rel="noopener noreferrer" aria-description="Opens in a new tab">${inner}</a>` : `<span>${inner}</span>`}</li>`; }).join('')}</ul></section>`).join('')}</div>
      <button type="button" class="aie-more" aria-expanded="false" aria-controls="aie-corpus">Show all courses</button>
      <h3 class="aie-total">Problem solving <b>${safe(text($$('.cs-kpis button', at.courses).find(b => /solved/i.test(b.textContent)), 'b'))} solved</b></h3><ul class="aie-solved">${$$('.cs-codec', at.courses).map(t => {
        const mini = $$('.cs-minis > span', t).find(m => m.textContent.trim().startsWith('Solved')), n = +(mini ? text(mini, 'b') : text(t, '.cs-big').match(/\d+/)?.[0] || 0);
        return `<li><button type="button" ${open(t.dataset.csOpen)}><span>${safe(text(t, '.cs-name'))}</span><i aria-hidden="true" style="--n:${n}"></i><b>${n} solved</b></button></li>`; }).join('')}</ul>
      ${$('.cr-next', at.courses) ? `<p class="aie-next">${safe(text(at.courses, '.cr-next b'))}: ${safe(text(at.courses, '.cr-next > span'))}</p>` : ''}`);
    // The longest bar is the largest count, so a stats refresh never overflows it.
    const bars = $$('.aie-solved i', el);
    $('.aie-solved', el).style.setProperty('--most', Math.max(1, ...bars.map(b => +b.style.getPropertyValue('--n'))));
    $('.cs-kpis', at.courses).before(el);
    seen.push($('.aie-solved', el));
    const tabs = $$('.aie-tabs button', el), more = $('.aie-more', el);
    el.addEventListener('click', e => {
      const tab = e.target.closest('[data-src]'), to = e.target.closest('[data-aie-open]');
      if (tab) { press(tabs, tab); el.classList.toggle('is-filtered', !!tab.dataset.src); $$('[data-of]', el).forEach(s => { s.hidden = !!tab.dataset.src && s.dataset.of !== tab.dataset.src; }); }
      else if (e.target.closest('.aie-more')) { const all = el.classList.toggle('is-all'); more.setAttribute('aria-expanded', String(all)); more.textContent = all ? 'Show fewer courses' : 'Show all courses'; }
      else if (to) {
        $$('[data-cs-open]', at.courses).find(x => x.dataset.csOpen === to.dataset.aieOpen)?.click();
        // The dial keeps its proportions and takes this view's three inks.
        $$('#csDrawer .cs-ring').forEach(r => r.style.setProperty('--aie-dial', r.style.getPropertyValue('--ring-bg').replace(/#16a34a/gi, 'var(--d-easy)').replace(/#f59e0b/gi, 'var(--d-med)').replace(/#dc2626/gi, 'var(--d-hard)')));
        document.getElementById('csDrawer')?.addEventListener('close', () => { if (isOn()) to.focus({ preventScroll: true }); }, { once: true });
      }
    });
  }

  /* ---------- Education: credential chips, read in line by line ---------- */
  function buildEducation() {
    const edu = $('.edu-bento', at.education), of = s => safe(text(edu, s));
    const chips = [['degree', of('.edu-degree .edu-label'), of('.edu-degree h3'), ''], ['college', 'College', of('.edu-college'), of('.edu-location')],
      ['university', of('.edu-university .edu-label'), of('.edu-university h3'), ''], ['year', of('.edu-year .edu-label'), of('.edu-year h3'), '']];
    const contact = '<svg class="aie-contact" viewBox="0 0 56 44" aria-hidden="true"><rect x="1" y="1" width="54" height="42" rx="7"/><path d="M1 15h16v14H1M55 15H39v14h16M17 1v42M39 1v42M17 22h22"/></svg>';
    const tick = '<svg class="aie-tick" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="14" pathLength="1"/><path d="m9.5 16.5 4.5 4.5 8.5-9.5" pathLength="1"/></svg>';
    const el = make('ul', 'aie-edu', chips.map(([k, label, name, more], i) => `<li class="aie-chip is-${k}" style="--i:${i}">${k === 'degree' ? contact : ''}${tick}<p>${label}</p><h3>${name}</h3>${more ? `<p class="aie-chip-more">${more}</p>` : ''}</li>`).join(''));
    edu.after(el);
    // The foil catches the light under the pointer.
    el.addEventListener('pointermove', e => { const c = e.target.closest('.aie-chip'); if (!c || e.pointerType !== 'mouse') return; const r = c.getBoundingClientRect(); c.style.setProperty('--x', `${((e.clientX - r.left) / r.width * 100).toFixed(1)}%`); c.style.setProperty('--y', `${((e.clientY - r.top) / r.height * 100).toFixed(1)}%`); }, { passive: true });
    seen.push(el);
  }

  /* ---------- Sectors: a switchboard, one channel each ---------- */
  function buildSectors() {
    const box = document.getElementById('sectors'), old = box && $('.d-wrap', box);
    if (!old) return;
    // Company names keep the link the original gives them, always in a new tab.
    const names = el => [...(el?.childNodes || [])].map(n => (n.nodeName === 'A' && /^https:/.test(n.href) ? `<a href="${safe(n.href)}" target="_blank" rel="noopener noreferrer" aria-description="Opens in a new tab">${safe(n.textContent)}</a>` : safe(n.textContent))).join('');
    const tabs = $$('.d-tab', old), list = $$('.d-pane', old).map((p, i) => ({ p, name: text(tabs[i]).replace(/^\d+\s*/, ''), tag: text(p, '.d-tag'), co: names($('.d-co', p)) }));
    if (!list.length) return;
    const no = i => String(i + 1).padStart(2, '0');
    const signal = i => `<svg viewBox="0 0 240 36" preserveAspectRatio="none" aria-hidden="true"><path d="M0 18${[...Array(80)].map((_, k) => { const x = (k + 1) * 3; return `L${x} ${(18 + 15 * Math.sin(x * (.11 + i * .1)) * Math.sin(x * .031 + i)).toFixed(1)}`; }).join('')}"/></svg>`;
    const el = make('div', 'aie-board', `
      <div class="aie-keys" role="tablist" aria-label="Industry sectors">${list.map((s, i) => `<button type="button" role="tab" id="aie-ch-${i}" aria-controls="aie-air-${i}"><i aria-hidden="true"></i><span class="aie-ch">${no(i)}</span><b>${safe(s.name)}</b><span class="aie-ch-when">${safe(s.tag.split(' · ').pop())}</span>${signal(i)}</button>`).join('')}</div>
      <div class="aie-air">${list.map((s, i) => {
        // A sector without a headline of its own shows its company as the headline.
        const head = text(s.p, 'h3'), own = head && head !== s.name, note = text(s.p, ':scope > p:not([class])'), points = $$('ul li', s.p);
        return `<div role="tabpanel" id="aie-air-${i}" aria-labelledby="aie-ch-${i}" tabindex="0"><p class="aie-air-tag">${safe(s.tag || s.name)}</p>${own ? `<h3>${safe(head)}</h3><p class="aie-air-co">${s.co}</p>` : `<h3 class="aie-air-solo">${s.co}</h3>`}${note ? `<p>${safe(note)}</p>` : ''}${points.length ? `<ul>${$('ul', s.p).innerHTML}</ul>` : ''}</div>`;
      }).join('')}</div>`);
    old.after(el);
    $('h2', box).append(make('small', 'aie-count', `${list.length} domains`));
    const keys = $$('[role="tab"]', el), panes = $$('[role="tabpanel"]', el), air = $('.aie-air', el);
    let now = -1;
    const tune = n => {
      if (n === now) return;
      keys.forEach((k, i) => { k.setAttribute('aria-selected', String(i === n)); k.tabIndex = i === n ? 0 : -1; });
      panes.forEach((p, i) => p.classList.toggle('is-on', i === n));
      if (now >= 0 && !reduced.matches) { air.classList.remove('is-tuning'); void air.offsetWidth; air.classList.add('is-tuning'); }
      now = n;
    };
    air.addEventListener('animationend', e => { if (e.target === air) air.classList.remove('is-tuning'); });
    keys.forEach((k, i) => {
      k.addEventListener('click', () => tune(i));
      k.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') tune(i); });
      k.addEventListener('keydown', e => {
        const to = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: keys.length - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        const n = (to + keys.length) % keys.length;
        tune(n); keys[n].focus();
      });
    });
    tune(0);
    seen.push(el);
  }

  /* ---------- Contact: a console that opens a channel ---------- */
  // The links are the page's own rows. This adds the log above them and, for
  // people who would rather write, three emails that are already started.
  function buildContact() {
    const mail = $('.v3-row[href^="mailto:"]', at.contact)?.getAttribute('href'), grid = $('.v3-grid', at.contact), left = $('.v3-left', at.contact);
    if (!mail || !left) return;
    const drafts = [
      ['a recruiter', 'A role for you', "Hi Ankit,\n\nI'm hiring for [role] at [company]. The work is mostly [one line].\n\nCould we talk on [day]?"],
      ['a founder', 'An AI product we are building', "Hi Ankit,\n\nWe're building [product] and want AI to [do what].\n\nCould we talk on [day]?"],
      ['an engineering leader', 'A problem my team is working on', "Hi Ankit,\n\nMy team is working on [system]. The hard part is [problem].\n\nHow would you approach it?"]
    ];
    left.after(make('div', 'aie-wire', `
      <div class="aie-wire-bar"><span>ankit-parekh.org</span><span class="aie-wire-state"><i aria-hidden="true"></i><span>Connected</span></span></div>
      <ol class="aie-wire-log"><li><span>Establishing connection</span><b>Done</b></li><li><span>Location</span><b>Mumbai, India</b></li><li><span>Status</span><b>Available immediately</b></li><li><span>Channels</span><b>Open</b></li></ol>`));
    // Last in the console, so the Tab key follows the order on screen.
    grid.append(make('div', 'aie-wire', `<p class="aie-wire-drafts"><span>Start an email as</span>${drafts.map(([who, subject, body]) => `<a href="${mail}?subject=${encodeURIComponent(subject)}&amp;body=${encodeURIComponent(body)}">${who}</a>`).join('')}</p>`));
    seen.push(grid);
  }

  /* ---------- Motion ---------- */
  function track() {
    frame = 0;
    if (!built || !isOn()) return;
    const mark = innerHeight * .55, now = list => { let n = 0; list.forEach((el, i) => { if (el.getBoundingClientRect().top < mark) n = i; }); return n; };
    const items = $$('ol > li', loop), n = now(items);
    items.forEach((el, i) => el.classList.toggle('is-now', i === n));
    $$('[data-arc]', loop).forEach((el, i) => el.classList.toggle('is-now', i === n));
    $('.aie-orbit', loop).style.rotate = n * 90 + 45 + 'deg';
    const m = now($$('.aie-role', trace));
    $$('.aie-axis i', trace).forEach((el, i) => el.classList.toggle('is-now', i === m));
  }
  const wake = () => { if (!frame && built && isOn()) frame = requestAnimationFrame(track); };
  function watch() {
    watcher?.disconnect();
    if (reduced.matches || !('IntersectionObserver' in window)) { seen.forEach(el => el.classList.add('is-in')); return; }
    watcher = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); watcher.unobserve(e.target); } }), { threshold: .15 });
    seen.forEach(el => { if (!el.classList.contains('is-in')) watcher.observe(el); });
  }
  function sync() {
    root.classList.toggle('aie-on', isOn());
    if (!isOn()) return;
    if (!built) {
      buildWork(); buildFocus(); buildApproach(); buildTrace(); buildSkills(); buildCourses(); buildEducation(); buildSectors(); buildContact();
      built = true;
      watch();
    }
    // This view's reading order. Leaving it lets profile-views.js set its own.
    const home = at.selected.parentNode;
    ORDER.forEach(id => { const el = document.getElementById(id); if (el?.parentNode === home) home.append(el); });
    wake();
  }
  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', wake);
  reduced.addEventListener('change', () => { if (built) watch(); });
  document.addEventListener('portfolio:viewchange', sync);
  sync();
})();
