/* Frontend Architect view: the greeting, a small live drawing in each What I do
   tile, and Education as a campus. Degree, college, university, place and year
   are read from the original section, which stays in the DOM for other views. */
(() => {
  'use strict';
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const isOn = () => root.dataset.profileView === 'cozy';
  const text = el => el?.textContent.replace(/\s+/g, ' ').trim() || '';
  const safe = v => v.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const make = (tag, cls, html) => { const el = document.createElement(tag); el.className = cls; el.innerHTML = html; return el; };
  const each = (n, f) => [...Array(n)].map((_, i) => f(i)).join('');
  const rect = (x, y, w, h, cls = '', r = 3, n = 0) => `<rect class="${cls}" style="--n:${n}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;

  /* ---------- Greeting ---------- */
  function greet() {
    const name = $('.profile-intro-copy .profile-name');
    if (!name) return;
    const words = `Hi, I am ${text(name)}`;
    const hi = make('div', 'asc-hi', `<span class="asc-sr">${safe(words)}</span><span aria-hidden="true" class="asc-words">${words.split(' ').map((w, i) => `<span style="--n:${i}">${safe(w)}</span>`).join(' ')}</span> <span class="asc-hand" aria-hidden="true"><i>👋</i><i>👍</i></span>`);
    hi.setAttribute('role', 'heading');
    hi.setAttribute('aria-level', '1');
    name.after(hi);
    setTimeout(() => hi.classList.add('is-done'), 2400); // the arrival wave plays once
  }

  /* ---------- What I do: one drawing per tile, matched by its title ---------- */
  const ART = {
    // Parts slide in and make one screen.
    'Enterprise frontend': rect(1, 1, 158, 88, 'o', 7) + rect(8, 8, 144, 13, 'a p-top') + rect(8, 27, 32, 55, 'b p-left') + rect(46, 27, 66, 55, 'a p-up') + rect(118, 27, 34, 25, 'b p-right') + rect(118, 57, 34, 25, 'a p-right', 3, 1),
    // Thousands of rows scroll by; only the visible ones are drawn.
    'Data-dense screens': `<defs><clipPath id="asc-rows"><rect x="1" y="17" width="158" height="72" rx="4"/></clipPath></defs>${rect(1, 1, 158, 88, 'o', 7)}${rect(8, 6, 30, 7, 'b')}${rect(54, 6, 38, 7, 'b')}${rect(108, 6, 24, 7, 'b')}<g clip-path="url(#asc-rows)"><g class="p-rows">${each(14, i => rect(8, 20 + i * 12, 30 - i % 3 * 5, 6, 'a') + rect(54, 20 + i * 12, 40 - i * 7 % 16, 6, 'a') + rect(108, 20 + i * 12, 16 + i * 5 % 14, 6, i % 4 === 2 ? 'b' : 'a'))}</g></g><rect class="b p-thumb" x="150" y="20" width="5" height="20" rx="2.5"/>`,
    // An answer arrives word by word.
    'Streaming AI UX': rect(76, 2, 83, 20, 'b', 10) + rect(1, 29, 134, 60, 'o', 10) + [[11, 39, 34], [50, 39, 46], [101, 39, 22], [11, 53, 52], [68, 53, 30], [11, 67, 28], [44, 67, 40]].map(([x, y, w], i) => rect(x, y, w, 7, 'a p-word', 3.5, i)).join('') + '<rect class="b p-caret" x="90" y="64" width="3" height="13"/>',
    // A plan waits at the approval gate before it runs.
    'Agent architecture': `<path class="l" d="M20 45H140M80 45V18M80 45V72"/><path class="k p-path" pathLength="100" d="M20 45H140"/>${[[20, 45], [80, 18], [80, 72], [140, 45]].map(([x, y], i) => `<circle class="${i % 3 ? 'a' : 'b'} p-node" style="--n:${i}" cx="${x}" cy="${y}" r="${i % 3 ? 9 : 13}"/>`).join('')}<g class="p-gate"><circle class="b" cx="80" cy="45" r="15"/><path class="wt" d="M73 45l5 5 9-10"/></g>`,
    // Branches come together on the main line.
    'Technical leadership': `<path class="l" d="M4 66H156"/><path class="k p-path" pathLength="100" d="M18 66C40 66 36 18 62 18H86C112 18 106 66 130 66"/><path class="k p-path p-late" pathLength="100" d="M46 66C60 66 58 42 74 42H88C104 42 100 66 112 66"/>${[[18, 66], [62, 18], [86, 18], [74, 42], [88, 42], [112, 66], [132, 66]].map(([x, y], i) => `<circle class="${i > 4 ? 'b' : 'a'} p-node" style="--n:${i}" cx="${x}" cy="${y}" r="${i > 5 ? 11 : 7}"/>`).join('')}`,
    // The score has to climb past the gate.
    'Evals and release gates': `<path class="t" d="M18 80A62 62 0 0 1 142 80"/><path class="m p-meter" pathLength="100" d="M18 80A62 62 0 0 1 142 80"/><path class="l" d="M118 17L107 33"/><path class="n p-needle" d="M80 80V34"/><circle class="b" cx="80" cy="80" r="8"/>`
  };
  function tiles() {
    $$('.arc-room').forEach(room => {
      const art = ART[text($('h3', room))];
      if (art) room.insertAdjacentHTML('afterbegin', `<svg class="asc-art" viewBox="0 0 160 90" aria-hidden="true" focusable="false">${art}</svg>`);
    });
  }

  /* ---------- Education: a campus ---------- */
  const arch = (x, y, w, h, cls = 'win', n = 0) => `<path class="${cls}" style="--n:${n}" d="M${x} ${y + h}V${y + w / 2}Q${x} ${y} ${x + w / 2} ${y - 3}Q${x + w} ${y} ${x + w} ${y + w / 2}V${y + h}Z"/>`;
  const tree = (x, s = 1) => `<g transform="translate(${x} 350) scale(${s})"><g class="tree"><path class="trunk" d="M-3 0V-34H3V0Z"/><circle class="leaf" cx="0" cy="-48" r="21"/><circle class="leaf" cx="-13" cy="-36" r="13"/><circle class="leaf" cx="14" cy="-35" r="12"/></g></g>`;
  const university = `<svg viewBox="0 0 320 360" aria-hidden="true" focusable="false"><g class="rise">
      <path class="roof" d="M26 214L52 180H268L294 214Z"/><rect class="wall" x="32" y="214" width="256" height="136"/>
      ${[30, 262].map(x => `<rect class="wall" x="${x}" y="170" width="28" height="180"/><path class="roof" d="M${x - 5} 170L${x + 14} 118L${x + 33} 170Z"/>${arch(x + 9, 186, 10, 22)}`).join('')}
      ${[70, 98, 200, 228].map((x, i) => arch(x, 232, 20, 34, 'win', i)).join('')}${[68, 98, 198, 228].map((x, i) => arch(x, 294, 24, 56, 'door', i)).join('')}
    </g><g class="rise late"><path class="flag" d="M160 4V-16L182 -9L160 -3"/><path class="roof" d="M132 96L160 2L188 96Z"/><rect class="wall tower" x="136" y="96" width="48" height="254"/><path class="roof" d="M130 96H190V104H130Z"/>
      <circle class="face" cx="160" cy="130" r="17"/><g class="hands"><path d="M160 130V119"/><path class="hour" d="M160 130H168"/></g>
      ${[164, 206, 248].map((y, i) => arch(146, y, 11, 28, 'win', i + 4) + arch(163, y, 11, 28, 'win', i + 5)).join('')}${arch(145, 296, 30, 54, 'door')}</g>${tree(12, .8)}${tree(306, .95)}</svg>`;
  const college = `<svg viewBox="0 0 320 360" aria-hidden="true" focusable="false"><g class="rise late"><rect class="wall tower" x="196" y="62" width="88" height="288" rx="3"/>${each(5, i => rect(207 + i * 14, 76, 8, 262, 'fin', 2, i))}</g>
    <g class="rise"><rect class="wall" x="34" y="134" width="170" height="216" rx="3"/><path class="roof" d="M26 126H212V136H26Z"/>${each(20, i => rect(48 + i % 5 * 29.5, 152 + Math.floor(i / 5) * 33, 21, 21, 'win', 2, i % 5 + Math.floor(i / 5)))}
      <path class="roof" d="M78 292H160V300H78Z"/><rect class="door" x="88" y="300" width="29" height="50"/><rect class="door" x="121" y="300" width="29" height="50"/></g>
    <g class="cog"><circle cx="240" cy="36" r="17"/>${each(8, i => `<path d="M240 14V7" transform="rotate(${i * 45} 240 36)"/>`)}<circle class="hole" cx="240" cy="36" r="6"/></g>${tree(16, .9)}${tree(302, .75)}</svg>`;
  const graduate = (degree, year) => `<svg viewBox="0 0 320 360" aria-hidden="true" focusable="false">
    <g class="bits">${each(22, i => `<rect class="bit b${i % 5}" style="--n:${i};--x:${(i * 67 % 250) - 125}px;--y:${-70 - i * 37 % 110}px;--r:${i * 83 % 540 - 270}deg" x="156" y="96" width="8" height="${i % 2 ? 8 : 13}" rx="1.5"/>`)}</g>
    <g class="man"><path class="step" d="M78 330H242V350H78Z"/><path class="shoe" d="M128 330q0-11 15-11h12v11zM165 330v-11h12q15 0 15 11z"/><path class="leg" d="M139 292h17v29h-17zM164 292h17v29h-17z"/>
      <path class="gown" d="M136 158Q160 148 184 158Q199 164 203 190L214 302Q160 318 106 302L117 190Q121 164 136 158Z"/><path class="fold" d="M137 212L129 303M183 212L191 303"/>
      <path class="gown sleeve" d="M126 165Q104 178 97 224L92 252Q104 262 118 254L134 206Z"/><circle class="skin" cx="103" cy="260" r="9"/>
      <path class="shirt" d="M147 152L160 184L173 152Z"/><path class="tie" d="M156 160h8l3 17-7 8-7-8z"/><path class="hood" d="M137 157L160 198L183 157L192 163L160 216L128 163Z"/>
      <path class="skin shade" d="M149 132H171V154Q160 163 149 154Z"/>
      <path class="hair" d="M126 106L119 97L127 95L121 84L131 85L130 74H190L189 85L199 84L193 95L201 98L194 107V112H126Z"/><ellipse class="skin" cx="129" cy="114" rx="6" ry="9"/><ellipse class="skin" cx="191" cy="114" rx="6" ry="9"/>
      <path class="skin" d="M131 92Q131 80 160 80Q189 80 189 92V116Q189 131 178 139Q169 146 160 146Q151 146 142 139Q131 131 131 116Z"/>
      <path class="stubble" d="M131.5 117Q135 126 146 127Q153 123 160 123Q167 123 174 127Q185 126 188.500 117Q188 132 178 139Q169 146 160 146Q151 146 142 139Q132 132 131.500 117Z"/>
      <path class="hair" d="M128 92L130 72L127 62L136 64L137 54L146 58L152 49L160 55L168 48L174 57L184 53L184 63L194 61L190 72L192 92Z"/>
      <path class="hair" d="M128 82H192L191 101L185 91L180 97L173 88L166 95L159 87L151 97L146 89L139 101L135 92L130 103Z"/>
      <path class="brow" d="M137 104Q144 99.500 153 102.500M167 102.500Q176 99.500 183 104"/><ellipse class="white" cx="146" cy="113" rx="5.500" ry="4.500"/><ellipse class="white" cx="174" cy="113" rx="5.500" ry="4.500"/><circle class="iris" cx="146.500" cy="113" r="3.300"/><circle class="iris" cx="173.500" cy="113" r="3.300"/>
      <path class="specs" d="M135 106.500H156.500V116Q156.500 121 151 121H141Q135 121 135 115ZM163.500 106.500H185V115Q185 121 179 121H169Q163.500 121 163.500 116ZM156.500 110Q160 107.500 163.500 110M135 109L130 108M185 109L190 108"/>
      <path class="nose" d="M157 123Q160 126 163 123"/><path class="smile" d="M149 130Q160 133 171 130Q168 138.500 160 138.500Q152 138.500 149 130Z"/>
      <g class="cap"><path class="gown" d="M130 86V70H190V86Q160 76 130 86Z"/><path class="board" d="M160 42L220 62L160 82L100 62Z"/><path class="tassel" d="M160 62L111 67V93"/><circle class="tassel-end" cx="111" cy="96" r="4.5"/></g>
      <g class="arm"><path class="gown sleeve" d="M190 164Q213 168 231 142L246 118L230 106L210 132Q196 146 183 156Z"/><g class="paper"><g transform="translate(9 -16)"><rect x="202" y="36" width="106" height="72" rx="4"/><path d="M216 71H294M224 80H286"/><text x="255" y="60">${safe(degree.split(' ')[0])}</text><circle cx="284" cy="93" r="8"/><text class="yr" x="236" y="98">${safe(year)}</text></g></g><path class="skin" d="M229 100q9-9 18-3q5 6-1 12q-9 7-17 1z"/></g>
    </g></svg>`;
  function campus() {
    const edu = $('#education .edu-bento');
    if (!edu) return;
    const at = s => text($(s, edu)), degree = at('.edu-degree h3'), year = at('.edu-year h3');
    const spot = (cls, art, k, name, more) => `<div class="asc-spot asc-${cls}">${art}<div class="asc-cap"><p>${k}</p><h3>${safe(name)}</h3><p>${safe(more)}</p></div></div>`;
    const scene = make('div', 'asc-campus', `<div class="asc-sky" aria-hidden="true"><i class="asc-sun"></i>${each(3, i => `<svg class="cloud" style="--n:${i}" viewBox="0 0 120 44"><path d="M22 40a16 16 0 0 1 2-32 24 24 0 0 1 44-4 19 19 0 0 1 30 12 12 12 0 0 1 0 24z"/></svg>`)}</div>
      ${spot('uni', university, 'University', at('.edu-university h3'), at('.edu-location'))}${spot('grad', graduate(degree, year), at('.edu-degree .edu-label'), degree, `Graduated ${year}`)}${spot('college', college, 'College', at('.edu-college'), at('.edu-location'))}`);
    edu.after(scene);
    const arrive = s => { s.classList.add('is-in'); setTimeout(() => s.classList.add('is-done'), 4200); };
    // Pointing at a part plays it once to the end, so leaving early never strands a pose.
    $$('.asc-spot', scene).forEach(s => s.addEventListener('pointerenter', () => {
      if (!s.classList.contains('is-done') || s.classList.contains('is-play')) return;
      s.classList.add('is-play');
      setTimeout(() => s.classList.remove('is-play'), 2300);
    }));
    if (!('IntersectionObserver' in window)) return $$('.asc-spot', scene).forEach(arrive);
    // Each part arrives when it is on screen, so nothing plays unseen on a phone.
    const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { arrive(e.target); o.unobserve(e.target); } }), { threshold: .35 });
    $$('.asc-spot', scene).forEach(s => o.observe(s));
  }

  let built = false;
  function sync() { if (isOn() && !built) { built = true; greet(); tiles(); campus(); } }
  document.addEventListener('portfolio:viewchange', sync);
  sync();
})();
