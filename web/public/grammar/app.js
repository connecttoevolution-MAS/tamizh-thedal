/* Noorpa · app shell: Home, Learn Path, 5-beat Step Loop, Labs Gallery, Scholar Library */
const S = {
  sutras: [], labs: null, stops: [], items: [],
  ply: parseInt(localStorage.getItem('noorpa_ply') || '1', 10),
  lang: localStorage.getItem('noorpa_lang') || 'ta',
  sound: localStorage.getItem('noorpa_sound') === '1',
  done: new Set(JSON.parse(localStorage.getItem('noorpa_done_v3') || '[]')),
  land: 'Ezhuthadhikaram',
  cur: 0, beat: 1, misses: 0, curLab: null,
  sch: { book: '', iyal: '', sel: null, compare: true }
};
const $ = id => document.getElementById(id);
const esc = Engines.esc;
const T = (ta, en) => (S.lang === 'en' ? en : ta);

const LANDS = [
  { key: 'Payiram', ta: 'பாயிரம்', en: 'Preface', color: 'var(--manjal)' },
  { key: 'Ezhuthadhikaram', ta: 'எழுத்து', en: 'Sound', color: 'var(--ezhuthu)' },
  { key: 'Solladhikaram', ta: 'சொல்', en: 'Word', color: 'var(--sol)' },
  { key: 'Poruladhikaram', ta: 'பொருள்', en: 'Life & Poetry', color: 'var(--porul)' }
];

const LAB_CARDS = [
  ['pulse', 'மாத்திரை', 'Rhythm of letters', '#19A7A0', '<path d="M4 18V9M9 18V5M14 18v-7M19 18V8"/>'],
  ['mouth', 'பிறப்பு', 'Birth of sound', '#F2B544', '<path d="M4 12c3-6 13-6 16 0M4 12c3 6 13 6 16 0"/><circle cx="12" cy="12" r="2"/>'],
  ['collide', 'புணர்ச்சி', 'Sandhi Collider', '#E5484D', '<path d="M3 12h7M21 12h-7M8 8l4 4-4 4M16 8l-4 4 4 4"/>'],
  ['orbit', 'வேற்றுமை', 'Case Orbit', '#8FD16A', '<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="10" ry="5"/>'],
  ['tinai', 'ஐந்திணை', 'Tinai Stage', '#9A8CFF', '<path d="M3 19l6-10 4 6 3-4 5 8z"/><circle cx="17" cy="6" r="2"/>'],
  ['loom', 'யாப்பு', 'Prosody Loom', '#FF9F5A', '<circle cx="5" cy="12" r="2"/><rect x="9" y="10" width="7" height="4" rx="2"/><circle cx="20" cy="12" r="2"/><path d="M7 12h2M16 12h2"/>'],
  ['payiram', 'பாயிரம்', 'Preface & Treatise', '#F2B544', '<path d="M6 4h12v16H6z"/><path d="M9 8h6M9 12h6M9 16h4"/>'],
  ['uyirmei', 'உயிர்மெய்', 'Life enters body', '#19A7A0', '<rect x="4" y="6" width="8" height="12" rx="2"/><circle cx="17" cy="12" r="4"/>']
];

/* ---------- Sound ---------- */
let AC = null;
function tone(kind) {
  if (!S.sound) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), g = AC.createGain(), now = AC.currentTime;
    o.connect(g); g.connect(AC.destination);
    const [f, d, v] = kind === 'tick' ? [660, 0.05, 0.08] : kind === 'pluck' ? [392, 0.18, 0.1] : [150, 0.14, 0.14];
    o.frequency.setValueAtTime(f, now);
    if (kind === 'pluck') o.frequency.exponentialRampToValueAtTime(523, now + 0.14);
    g.gain.setValueAtTime(v, now); g.gain.exponentialRampToValueAtTime(0.001, now + d);
    o.start(now); o.stop(now + d);
  } catch (e) {}
}
const ctx = () => ({ lang: S.lang, tone, labs: S.labs });

/* ---------- Screen Switching ---------- */
function show(screen) {
  ['launchScreen', 'pathScreen', 'stepScreen', 'labsScreen', 'scholarScreen'].forEach(id => {
    const el = $(id);
    el.style.display = id === screen ? 'flex' : 'none';
    if (id === 'pathScreen' && id === screen) el.style.display = 'block';
    if (id === screen) { el.classList.remove('screen-enter'); void el.offsetWidth; el.classList.add('screen-enter'); }
  });
  const activeMode = screen === 'scholarScreen' ? 'scholar' : screen === 'labsScreen' ? 'labs' : 'path';
  document.querySelectorAll('#modeSeg button, #phoneTabs button').forEach(b => {
    b.classList.toggle('active', b.dataset.mode === activeMode);
  });
  window.scrollTo(0, 0);
}

function setMode(m) {
  if (m === 'scholar') { show('scholarScreen'); renderScholar(); }
  else if (m === 'labs') { S.curLab ? openLab(S.curLab) : renderLabsGallery(); }
  else { S.curLab = null; show('pathScreen'); renderPath(); }
}

function setLang(l) {
  S.lang = l; localStorage.setItem('noorpa_lang', l);
  $('langBtn').textContent = l === 'ta' ? 'த / En' : 'En / த';
  if ($('pathScreen').style.display === 'block') renderPath();
  if ($('stepScreen').style.display === 'flex') renderStep();
  if ($('scholarScreen').style.display === 'flex') renderScholar();
  if ($('labsScreen').style.display === 'flex') S.curLab ? openLab(S.curLab) : renderLabsGallery();
}

function setPly(p) {
  S.ply = p; localStorage.setItem('noorpa_ply', String(p));
  $('plyLabel').textContent = `${p}/4`;
  document.querySelectorAll('#plyBars button').forEach((b, i) => b.classList.toggle('on', i < p));
  buildPath();
  if ($('pathScreen').style.display === 'block') renderPath();
}

/* ---------- Home Launch Toy ---------- */
const launchTaps = new Set();
function tapLaunch(which) {
  $(which === 'a' ? 'tileA' : 'tileB').classList.add('on');
  launchTaps.add(which); tone('tick');
  if (launchTaps.size === 2) {
    $('launchSpark').classList.add('lit', 'pulse');
    $('launchResult').classList.add('lit');
    tone('pluck');
  }
}

function renderHomeStats() {
  $('homeStats').innerHTML = `
    <div><div class="stats-num">${S.sutras.length.toLocaleString()}</div><div class="stats-lbl">நூற்பாக்கள் · sutras</div></div>
    <div><div class="stats-num">${S.stops.length}</div><div class="stats-lbl">நிறுத்தங்கள் · stops on the thread</div></div>
    <div><div class="stats-num">${LAB_CARDS.length}</div><div class="stats-lbl">ஆய்வகங்கள் · kinetic labs</div></div>`;
}

function enterPath() {
  localStorage.setItem('noorpa_started', '1');
  show('pathScreen');
  renderPath();
}

/* ---------- Path ---------- */
const PLY_LEVELS = { 2: ['Beginner', 'Intermediate'], 3: ['Beginner', 'Intermediate', 'Advanced'] };
function pickForPly(list, picks) {
  if (S.ply === 4) return list;
  if (S.ply > 1) { const ok = new Set(PLY_LEVELS[S.ply]); const set = new Set(picks || []); return list.filter(s => ok.has(s.level) || set.has(s.sutra_num)); }
  if (picks && picks.length) return list.filter(s => picks.includes(s.sutra_num));
  if (picks) return [];
  const j = list.find(s => (s.examples || []).some(e => Tamil.parseJoin(e.tamil)));
  return list.length ? [j || list[0]] : [];
}

function buildPath() {
  const by = {};
  for (const s of S.sutras) (by[s.book + '|' + s.iyal] = by[s.book + '|' + s.iyal] || []).push(s);
  S.items = [];
  S.stops = S.labs.stops.map((st, si) => {
    const tol = st.iyal ? (by['Tolkappiyam|' + st.iyal] || []) : [];
    const nanName = st.nan || st.nanOnly, nan = nanName ? (by['Nannool|' + nanName] || []) : [];
    const nanPool = st.ply1Nan && st.ply1Nan.length && S.ply === 1 ? S.sutras.filter(s => s.book === 'Nannool') : nan;
    const tolPick = pickForPly(tol, st.ply1 && st.ply1.length ? st.ply1 : (st.iyal ? null : []));
    const list = [...tolPick, ...pickForPly(nanPool, st.ply1Nan || [])];
    const start = S.items.length;
    list.forEach((s, k) => S.items.push({ s, si, first: k === 0 }));
    return { ...st, name: st.iyal || st.nanOnly, start, count: list.length };
  });
}

function renderPath() {
  const doneN = S.items.filter(x => S.done.has(x.s.id)).length;
  const next = S.items.findIndex(x => !S.done.has(x.s.id));
  const nextItem = S.items[next >= 0 ? next : 0];
  const curStop = nextItem ? S.stops[nextItem.si] : S.stops[0];
  const circ = 2 * Math.PI * 33;
  const dash = S.items.length ? Math.round((doneN / S.items.length) * circ) : 0;

  const landCounts = k => S.stops.filter(st => st.land === k && st.count).length;
  $('pathLeft').innerHTML = `
    <div class="g today-card">
      <div style="font-size:13px;font-weight:600;color:var(--manjal);">இன்று · Today</div>
      <div class="today-row">
        <svg viewBox="0 0 80 80" width="80" height="80" role="img" aria-label="${doneN} of ${S.items.length}">
          <circle cx="40" cy="40" r="33" fill="none" stroke="rgba(128,134,168,.24)" stroke-width="8"/>
          <circle cx="40" cy="40" r="33" fill="none" stroke="var(--nool)" stroke-width="8" stroke-linecap="round" stroke-dasharray="${dash} ${Math.round(circ)}" transform="rotate(-90 40 40)"/>
          <text x="40" y="46" text-anchor="middle" font-size="18" font-weight="700" fill="currentColor">${doneN}</text>
        </svg>
        <div>
          <div style="font-size:21px;font-weight:700;">${esc(curStop ? curStop.name : '—')}</div>
          <div class="legend">${S.items.length}-இல் ${doneN} முடிந்தது</div>
        </div>
      </div>
      <button class="btn-nool" id="continueBtn">தொடர்க · Continue</button>
    </div>
    <div class="g lands-card">
      <div class="legend" style="font-weight:600;">நான்கு நிலங்கள் · Four lands</div>
      ${LANDS.map(l => `<button class="land-btn ${S.land === l.key ? 'active' : ''}" data-land="${l.key}">
        <span><span class="land-dot" style="background:${l.color}"></span>${l.ta}</span>
        <span class="legend">${landCounts(l.key)} நிறுத்தம்</span></button>`).join('')}
    </div>`;

  $('continueBtn').onclick = () => openStep(next >= 0 ? next : 0);
  $('pathLeft').querySelectorAll('[data-land]').forEach(b => b.onclick = () => { S.land = b.dataset.land; renderPath(); });

  const landObj = LANDS.find(l => l.key === S.land) || LANDS[0];
  const stops = S.stops.filter(st => st.land === S.land && st.count);
  const doneStops = stops.filter(st => S.items.slice(st.start, st.start + st.count).every(x => S.done.has(x.s.id))).length;
  const fillPct = stops.length ? Math.round((doneStops / stops.length) * 100) : 0;

  $('pathCenter').innerHTML = `
    <div class="thread-head">
      <h1>${landObj.ta} <span>${landObj.en}</span></h1>
      <span class="legend">தொல்காப்பிய வரிசையில் · in source order</span>
    </div>
    <div class="thread-spine">
      <div class="thread-line"><div class="thread-line-fill" style="height:${fillPct}%"></div></div>
      ${stops.map(st => {
        const its = S.items.slice(st.start, st.start + st.count);
        const d = its.filter(x => S.done.has(x.s.id)).length;
        const isDone = d === st.count;
        const isNext = next >= st.start && next < st.start + st.count;
        const open = its.findIndex(x => !S.done.has(x.s.id));
        const dotCls = isDone ? 'done' : (isNext ? 'next pulse' : '');
        const status = isDone ? 'முடிந்தது' : (isNext ? '<span style="color:var(--manjal)">தொடர்க →</span>' : '');
        return `<div class="knot-row">
          <span class="knot-dot ${dotCls}" aria-hidden="true"></span>
          <button class="g knot-card ${isNext ? 'next' : ''}" data-open="${st.start + Math.max(open, 0)}">
            <span><span class="knot-title">${esc(st.name)}</span>
              <span class="knot-sub">${st.nanOnly ? 'நன்னூல்' : 'தொல்காப்பியம்'}${st.nan ? ' + நன்னூல்' : ''} · ${d}/${st.count}</span></span>
            <span style="font-size:13px;font-weight:600;">${status}</span>
          </button>
        </div>`;
      }).join('')}
    </div>`;
  $('pathCenter').querySelectorAll('[data-open]').forEach(b => b.onclick = () => openStep(+b.dataset.open));

  $('pathRight').innerHTML = `
    <div class="thread-head" style="margin-bottom:12px;">
      <h2 style="font-size:21px;font-weight:700;">ஆய்வகம் <span style="font-size:14px;color:var(--muted);font-weight:500;">Labs</span></h2>
      <button style="background:none;border:none;color:var(--manjal);font-size:13px;font-weight:600;" id="allLabsBtn">அனைத்தும் →</button>
    </div>
    <div class="labs-grid">
      ${LAB_CARDS.slice(0, 8).map(([k, ta, en, col, svg]) => `
        <button class="g lab-tile" data-lab="${k}">
          <span class="lab-icon" style="background:${col}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#0B1026" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${svg}</svg></span>
          <span><span style="display:block;font-size:17px;font-weight:600;">${ta}</span><span style="display:block;font-size:12.5px;color:var(--muted);">${en}</span></span>
        </button>`).join('')}
    </div>`;
  $('allLabsBtn').onclick = renderLabsGallery;
  $('pathRight').querySelectorAll('[data-lab]').forEach(b => b.onclick = () => openLab(b.dataset.lab));
}

/* ---------- Step Loop ---------- */
function labFor(item) {
  const s = item.s, st = S.stops[item.si];
  const joins = (s.examples || []).map(e => Tamil.parseJoin(e.tamil)).filter(Boolean);
  if (item.first && st.lab && st.lab !== 'collide') return { engine: st.lab, data: { words: S.labs.pulseWords, lines: S.labs.loomLines } };
  if (joins.length) return { engine: 'collide', data: { pairs: joins }, join: joins[0] };
  if (item.first && st.lab === 'collide') return { engine: 'collide', data: { pairs: S.labs.collidePairs }, join: S.labs.collidePairs[1] };
  return { engine: 'leaf', data: s };
}
function openStep(i) { S.cur = Math.max(0, Math.min(i, S.items.length - 1)); S.beat = 1; S.misses = 0; show('stepScreen'); renderStep(); }
function stepNav(d) { const n = S.cur + d; if (n >= 0 && n < S.items.length) openStep(n); else { show('pathScreen'); renderPath(); } }
function setBeat(b) { S.beat = b; tone('tick'); renderStep(); }
function markDone() { S.done.add(S.items[S.cur].s.id); localStorage.setItem('noorpa_done_v3', JSON.stringify([...S.done])); }
const BEATS = [['கேள்வி', 'Hook'], ['செய்', 'Play'], ['நூற்பா', 'Reveal'], ['சொல்', 'Check'], ['தேடு', 'Trace']];

function renderStep() {
  const item = S.items[S.cur]; if (!item) return;
  const s = item.s, lab = labFor(item), st = S.stops[item.si];
  $('stepBackBtn').textContent = `← ${st.name}`;
  $('stepWhere').textContent = `முடிச்சு ${S.cur - st.start + 1} / ${st.count}`;
  $('beadBar').innerHTML = BEATS.map((b, i) => `${i ? `<span class="bead-bar-line ${S.beat > i ? 'lit' : ''}"></span>` : ''}<button class="bead-node ${S.beat > i + 1 ? 'done' : ''} ${S.beat === i + 1 ? 'active' : ''}" data-beat="${i + 1}"><span class="bead-dot"></span><span class="bead-lbl">${b[0]}</span></button>`).join('');
  $('beadBar').querySelectorAll('[data-beat]').forEach(b => b.onclick = () => setBeat(+b.dataset.beat));

  const L = $('stageLeft'), O = $('stageOptions');
  const titleText = esc(T(s.concept_title_ta, s.concept_title_en) || s.source_title || st.name);
  const subTitle = lab.engine === 'collide' ? 'புணர்ச்சி ஆய்வு · Sandhi Collider' : `${st.name} · ${BEATS[S.beat - 1][1]}`;

  if (S.beat === 1) {
    const q = lab.join
      ? T(`${esc(lab.join.parts.join(' + '))} ஏன் ${esc(lab.join.result)} ஆகிறது?`, `Why does ${esc(lab.join.parts.join(' + '))} become ${esc(lab.join.result)}?`)
      : titleText;
    L.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap;"><h1 style="font-size:26px;font-weight:700;">${q}</h1><span style="font-size:13px;font-weight:600;color:var(--manjal);">${subTitle}</span></div>
      <p style="font-size:18px;color:var(--muted);margin:auto 0;">${T('இதை நீங்கள் ஏற்கனவே பேச்சில் பயன்படுத்துகிறீர்கள். எப்படி என்று பார்ப்போம்.', 'You already use this when you speak. Tap Play to watch it happen.')}</p>`;
    O.innerHTML = `<button class="btn-manjal" style="width:100%;" id="nextBeatBtn">${T('செய்து பார் · Play', 'Play')} →</button>`;
    $('nextBeatBtn').onclick = () => setBeat(2);
  } else if (S.beat === 2) {
    const q = lab.join ? `${esc(lab.join.parts.join(' + '))} ஏன் ${esc(lab.join.result)} ஆகிறது?` : titleText;
    L.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap;"><h1 style="font-size:24px;font-weight:700;">${q}</h1><span style="font-size:13px;font-weight:600;color:var(--manjal);">${subTitle}</span></div><div id="labMount" style="flex:1;display:flex;flex-direction:column;"></div>`;
    Engines[lab.engine]($('labMount'), lab.data, ctx());
    O.innerHTML = `<button class="btn-manjal" style="width:100%;" id="nextBeatBtn">${T('நூற்பாவைத் திற · Unroll the sutra', 'Unroll the sutra')} →</button>`;
    $('nextBeatBtn').onclick = () => setBeat(3);
  } else if (S.beat === 3) {
    L.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:baseline;"><h1 style="font-size:24px;">${titleText}</h1><span style="font-size:13px;font-weight:600;color:var(--manjal);">3 · நூற்பா</span></div>
      <p style="font-size:17px;">${esc(T(s.simple_tamil, s.simple_english))}</p>
      <div>${(s.examples || []).slice(0, 2).map(e => `<div class="ex"><span class="serif">${esc(e.tamil)}</span><div class="legend">${esc(e.explanation || '')}</div></div>`).join('')}</div>`;
    O.innerHTML = `<button class="btn-manjal" style="width:100%;" id="nextBeatBtn">${T('சரிபார் · Check', 'Check')} →</button>`;
    $('nextBeatBtn').onclick = () => setBeat(4);
  } else if (S.beat === 4) {
    const q = checkFor(item, lab);
    L.innerHTML = `<h1 style="font-size:24px;">${q ? q.prompt : titleText}</h1><div id="labMount" style="flex:1;display:flex;flex-direction:column;"></div>`;
    if (lab.engine !== 'leaf') Engines[lab.engine]($('labMount'), lab.data, ctx());
    if (!q) {
      markDone();
      O.innerHTML = `<button class="btn-manjal" style="width:100%;" id="nextBeatBtn">${T('தேடு · Trace', 'Trace')} →</button>`;
      $('nextBeatBtn').onclick = () => setBeat(5);
    } else {
      const isShort = q.options.every(o => o.length < 18);
      O.innerHTML = `<div class="g options-card">
        <div class="legend">${T('சரியான விடையைத் தேர்ந்தெடுக்கவும்', 'Choose the right answer')}</div>
        <div class="options-grid ${isShort ? '' : 'single'}">${q.options.map((o, i) => `<button class="opt-btn" data-i="${i}">${esc(o)}</button>`).join('')}</div>
        <div id="b4Msg" class="legend"></div>
      </div>`;
      O.querySelectorAll('.opt-btn').forEach(b => b.onclick = () => {
        if (+b.dataset.i === q.correct) {
          b.classList.add('good'); tone('pluck'); markDone();
          $('b4Msg').innerHTML = `<span style="color:var(--sol);font-weight:700;">${T('சரி ✓', 'Right ✓')}</span>`;
          O.insertAdjacentHTML('beforeend', `<button class="btn-manjal" style="width:100%;" id="goB5">${T('தேடு · Trace', 'Trace')} →</button>`);
          $('goB5').onclick = () => setBeat(5);
        } else {
          b.classList.add('bad'); tone('drum'); S.misses++;
          $('b4Msg').textContent = T('ஓலையில் உள்ள நூற்பாவைப் பாருங்கள்.', 'Look at the sutra on the leaf.');
          $('stageRight').classList.add('glow'); setTimeout(() => $('stageRight').classList.remove('glow'), 960);
          if (S.misses >= 3) { O.querySelector(`[data-i="${q.correct}"]`).classList.add('good'); markDone(); }
        }
      });
    }
  } else {
    const rel = (s.related_concepts || []).map(id => S.sutras.find(x => x.concept_id === id)).filter(Boolean);
    L.innerHTML = `<h1 style="font-size:24px;">${T('65 செவ்விலக்கிய நூல்களில் இதைத் தேடுங்கள்', 'Find it in 65 classical texts')}</h1>
      <div>${(s.sollagam_words || []).map(w => `<button class="soll-chip" data-soll="${esc(w)}">${esc(w)} ↗</button>`).join('') || '<span class="legend">—</span>'}</div>
      ${rel.length ? `<div class="legend" style="margin-top:12px;">${T('தொடரும் இழைகள்', 'Related')}: ${rel.map(r => `<button class="tt-pill g" data-sch="${r.id}">${esc(T(r.concept_title_ta, r.concept_title_en))}</button>`).join(' ')}</div>` : ''}`;
    L.querySelectorAll('[data-soll]').forEach(b => b.onclick = () => goSollagam(b.dataset.soll));
    L.querySelectorAll('[data-sch]').forEach(b => b.onclick = () => openScholar(b.dataset.sch));
    O.innerHTML = `<button class="btn-nool" style="width:100%;" id="nextKnotBtn">${T('அடுத்த முடிச்சு · Next knot', 'Next knot')} →</button>`;
    $('nextKnotBtn').onclick = () => { markDone(); stepNav(1); };
  }

  const R = $('stageRight');
  R.innerHTML = S.beat >= 3
    ? leafHtml(s, false)
    : `<div style="font-size:12.5px;font-weight:600;color:var(--manjal);">ஓலை · the sutra leaf</div><div class="legend">${T('சுருட்டப்பட்டுள்ளது. மூன்றாம் மணியில் விரியும்.', 'Rolled. It opens at the third bead.')}</div>`;
  if (S.beat >= 3) bindLeafActions(R);
}

function checkFor(item, lab) {
  if (lab.join) {
    const names = Tamil.junction(lab.join.parts, lab.join.result).names, right = names.join(' + ');
    const options = ['இயல்பு', 'தோன்றல்', 'திரிதல்', 'கெடுதல்']; if (!options.includes(right)) options.push(right);
    return { prompt: `${esc(lab.join.parts.join(' + '))} → ${esc(lab.join.result)}`, options, correct: options.indexOf(right) };
  }
  const s = item.s, ex = (s.examples || []).find(e => e.explanation);
  if (!ex) return null;
  const others = [];
  for (let d = 1; others.length < 2 && d < 12; d++) for (const k of [S.cur + d, S.cur - d]) {
    const e = S.items[k] && (S.items[k].s.examples || []).find(x => x.explanation);
    if (e && e.explanation !== ex.explanation && !others.includes(e.explanation) && others.length < 2) others.push(e.explanation);
  }
  if (others.length < 2) return null;
  const pos = s.sutra_num % 3, options = [...others]; options.splice(pos, 0, ex.explanation);
  return { prompt: `<span class="serif">${esc(ex.tamil)}</span>`, options, correct: pos };
}
function goSollagam(w) { localStorage.setItem('sollagam_q', w); window.open('/corpus/', '_blank'); }

/* ---------- Labs Gallery & Full-Screen ---------- */
function renderLabsGallery() {
  S.curLab = null;
  show('labsScreen');
  $('labsScreen').innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:baseline;">
      <h1 style="font-size:28px;font-weight:700;">ஆய்வகம் <span style="font-size:16px;color:var(--muted);font-weight:500;">Kinetic Labs</span></h1>
      <span class="legend">${LAB_CARDS.length} interactive instruments</span>
    </div>
    <div class="labs-grid gallery">
      ${LAB_CARDS.map(([k, ta, en, col, svg]) => `
        <button class="g lab-tile" data-lab="${k}">
          <span class="lab-icon" style="background:${col}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#0B1026" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${svg}</svg></span>
          <span><span style="display:block;font-size:18px;font-weight:600;">${ta}</span><span style="display:block;font-size:13px;color:var(--muted);">${en}</span></span>
        </button>`).join('')}
    </div>`;
  $('labsScreen').querySelectorAll('[data-lab]').forEach(b => b.onclick = () => openLab(b.dataset.lab));
}

function openLab(k) {
  S.curLab = k; show('labsScreen');
  const c = LAB_CARDS.find(x => x[0] === k);
  $('labsScreen').innerHTML = `
    <div style="display:flex;align-items:center;gap:14px;">
      <button class="tt-pill g" id="labBackBtn">← ஆய்வகம்</button>
      <div><h1 style="font-size:22px;font-weight:700;">${c[1]}</h1><div class="legend">${c[2]}</div></div>
    </div>
    <div class="g" style="border-radius:28px;padding:24px;" id="labFree"></div>`;
  $('labBackBtn').onclick = renderLabsGallery;
  const data = k === 'collide' ? { pairs: S.labs.collidePairs } : { words: S.labs.pulseWords, lines: S.labs.loomLines };
  Engines[k]($('labFree'), data, ctx());
}

/* ---------- Scholar Library ---------- */
/* ---------- Speech Synthesis & Sutra Bookmarks ---------- */
function getBookmarks() {
  try { return new Set(JSON.parse(localStorage.getItem('noorpa_bookmarks') || '[]')); } catch { return new Set(); }
}
function toggleBookmark(id) {
  const b = getBookmarks();
  if (b.has(id)) b.delete(id); else b.add(id);
  localStorage.setItem('noorpa_bookmarks', JSON.stringify([...b]));
  return b.has(id);
}
function speakTamilSutra(text, btn) {
  if (!('speechSynthesis' in window)) { tone('pluck'); return; }
  if (window.speechSynthesis.speaking) {
    window.speechSynthesis.cancel();
    if (btn) btn.textContent = T('🔊 ஒலி', '🔊 Listen');
    return;
  }
  const u = new SpeechSynthesisUtterance(text.replace(/\n+/g, ' '));
  const voices = window.speechSynthesis.getVoices();
  const taVoice = voices.find(v => (v.lang || '').toLowerCase().startsWith('ta'));
  if (taVoice) u.voice = taVoice;
  u.lang = 'ta-IN';
  u.rate = 0.88;
  if (btn) btn.textContent = T('⏹ நிறுத்து', '⏹ Stop');
  u.onend = u.onerror = () => { if (btn) btn.textContent = T('🔊 ஒலி', '🔊 Listen'); };
  window.speechSynthesis.speak(u);
}
function bindLeafActions(root) {
  if (!root) return;
  root.querySelectorAll('[data-speak]').forEach(b => b.onclick = () => speakTamilSutra(b.dataset.speak, b));
  root.querySelectorAll('[data-bm]').forEach(b => b.onclick = () => {
    const saved = toggleBookmark(b.dataset.bm);
    b.textContent = saved ? T('★ சேமித்தது', '★ Saved') : T('☆ சேமி', '☆ Save');
    b.style.borderColor = saved ? 'var(--manjal)' : '';
    b.style.color = saved ? 'var(--manjal)' : '';
    if ($('scholarScreen').style.display === 'flex') renderScholar();
  });
}

function cite(s) {
  return s.book === 'Nannool'
    ? `நன்னூல் · ${s.iyal} · ${s.sutra_num}`
    : `தொல்காப்பியம் · ${s.adhikaram === 'Ezhuthadhikaram' ? 'எழுத்ததிகாரம்' : s.adhikaram === 'Solladhikaram' ? 'சொல்லதிகாரம்' : 'பொருளதிகாரம்'} · ${s.iyal} · ${s.sutra_num}`;
}
function leafHtml(s, full) {
  const saved = getBookmarks().has(s.id);
  const bmStyle = saved ? 'style="min-height:32px;padding:4px 10px;font-size:12px;border-color:var(--manjal);color:var(--manjal);"' : 'style="min-height:32px;padding:4px 10px;font-size:12px;"';
  return `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
      <div style="font-size:12.5px;font-weight:700;color:var(--nool-text);">${esc(cite(s))}</div>
      <div style="display:flex;gap:6px;">
        <button type="button" class="tt-pill g" style="min-height:32px;padding:4px 10px;font-size:12px;" data-speak="${esc(s.sutra_text)}">${T('🔊 ஒலி', '🔊 Listen')}</button>
        <button type="button" class="tt-pill g" ${bmStyle} data-bm="${esc(s.id)}">${saved ? T('★ சேமித்தது', '★ Saved') : T('☆ சேமி', '☆ Save')}</button>
      </div>
    </div>
    <div class="serif" style="font-size:19px;margin:8px 0;">${esc(s.sutra_text)}</div>
    ${s.sutra_text_split ? `<div class="serif" style="font-size:14px;color:var(--muted);margin-bottom:6px;">${esc(s.sutra_text_split)}</div>` : ''}
    <p style="font-size:14.5px;color:var(--muted);">${esc(T(s.simple_tamil, s.simple_english))}</p>
    ${full ? `<div style="margin-top:8px;">${(s.sollagam_words || []).map(w => `<button class="soll-chip" data-soll="${esc(w)}">${esc(w)} ↗</button>`).join('')}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
        <button class="tt-pill g" data-copy="${esc(cite(s))}">${T('மேற்கோள் நகல்', 'Copy citation')}</button>
      </div>` : ''}`;
}
function openScholar(id) { S.sch.sel = S.sutras.find(x => x.id === id) || null; S.sch.book = ''; S.sch.iyal = ''; $('schQuery').value = ''; show('scholarScreen'); renderScholar(); }
function parallelOf(s) {
  if (s.book === 'Tolkappiyam') { const st = S.labs.stops.find(x => x.iyal === s.iyal && x.nan); return st ? S.sutras.filter(x => x.book === 'Nannool' && x.iyal === st.nan) : []; }
  const st = S.labs.stops.find(x => x.nan === s.iyal); return st ? S.sutras.filter(x => x.book === 'Tolkappiyam' && x.iyal === st.iyal) : [];
}

function renderScholar() {
  const bms = getBookmarks();
  const n = b => S.sutras.filter(s => s.book === b).length;
  $('schBooks').innerHTML = [['', 'அனைத்தும்', S.sutras.length], ['Tolkappiyam', 'தொல்காப்பியம்', n('Tolkappiyam')], ['Nannool', 'நன்னூல்', n('Nannool')], ['__BOOKMARKS__', `★ சேமித்தவை (${bms.size})`, bms.size]]
    .map(([k, lbl]) => `<button class="chip ${S.sch.book === k ? 'on' : ''}" data-sb="${k}">${lbl}</button>`).join('');
  $('schBooks').querySelectorAll('[data-sb]').forEach(b => b.onclick = () => { S.sch.book = b.dataset.sb; S.sch.iyal = ''; renderScholar(); });

  const seen = new Map();
  for (const s of S.sutras) { if (S.sch.book && s.book !== S.sch.book) continue; const k = s.book + '|' + s.iyal; if (!seen.has(k)) seen.set(k, { s, c: 0 }); seen.get(k).c++; }
  $('schTree').innerHTML = `<button class="tree-btn ${!S.sch.iyal ? 'active' : ''}" data-iy=""><span>எல்லா இயல்களும்</span></button>` +
    [...seen.entries()].map(([k, v]) => `<button class="tree-btn ${S.sch.iyal === k ? 'active' : ''}" data-iy="${esc(k)}"><span>${esc(v.s.iyal)}</span><span class="legend">${v.c}</span></button>`).join('');
  $('schTree').querySelectorAll('[data-iy]').forEach(b => b.onclick = () => { S.sch.iyal = b.dataset.iy; renderScholar(); });
  renderScholarList();
}

function renderScholarList() {
  const q = ($('schQuery').value || '').trim().toLowerCase();
  const list = S.sutras.filter(s => {
    if (S.sch.book === '__BOOKMARKS__') { if (!getBookmarks().has(s.id)) return false; }
    else if (S.sch.book && s.book !== S.sch.book) return false;
    if (S.sch.iyal && s.book + '|' + s.iyal !== S.sch.iyal) return false;
    if (!q) return true;
    s._hay = s._hay || `${s.sutra_text} ${s.sutra_text_split || ''} ${s.simple_tamil} ${s.simple_english} ${s.concept_title_ta} ${s.concept_title_en} ${s.iyal} ${s.iyal_en} ${s.sutra_num}`.toLowerCase();
    return s._hay.includes(q);
  });
  S.sch.list = list;
  $('schCount').textContent = `${S.sutras.length.toLocaleString()} நூற்பாக்களில் ${list.length.toLocaleString()}`;
  $('schList').innerHTML = list.slice(0, 150).map(s => `<button class="sutra-row ${S.sch.sel === s ? 'active' : ''}" data-sid="${s.id}">
    <span style="display:block;font-size:12px;font-weight:600;color:${S.sch.sel === s ? 'var(--pill-active-fg)' : 'var(--nool-text)'};">${s.book === 'Nannool' ? 'நன்.' : 'தொல்.'} ${esc(s.iyal)} ${s.sutra_num}</span>
    <span style="display:block;font-size:15px;font-weight:600;">${esc(T(s.concept_title_ta, s.concept_title_en) || s.sutra_text.split('\n')[0])}</span></button>`).join('') || '<div class="legend">பொருத்தம் இல்லை.</div>';
  $('schList').querySelectorAll('[data-sid]').forEach(b => b.onclick = () => { S.sch.sel = S.sutras.find(x => x.id === b.dataset.sid); renderScholarList(); });
  if (!S.sch.sel || !list.includes(S.sch.sel)) S.sch.sel = list[0] || null;
  renderScholarLeaf();
}

function renderScholarLeaf() {
  const s = S.sch.sel; if (!s) { $('schLeaf').innerHTML = ''; return; }
  const par = parallelOf(s), other = s.book === 'Nannool' ? 'தொல்காப்பியம்' : 'நன்னூல்';
  const onPath = S.items.findIndex(x => x.s === s);
  $('schLeaf').innerHTML = `
    <div class="g" style="border-radius:20px;padding:12px 18px;display:flex;justify-content:space-between;align-items:center;font-size:14px;">
      <span><b>ஒப்பீடு · Compare</b> · ${par.length ? `${other} (${par.length})` : (s.adhikaram === 'Poruladhikaram' ? 'நன்னூல் பொருளதிகாரத்தைக் கூறவில்லை' : 'இயல் அளவில்')}</span>
      ${onPath >= 0 ? `<button class="tt-pill g" style="min-height:36px;" id="openPathBtn">வழியில் திற</button>` : ''}
    </div>
    <div class="compare-pair">
      <div class="g olai-leaf">${leafHtml(s, true)}</div>
      <div class="g olai-leaf">${par.length ? leafHtml(par[0], true) : `<div class="legend">${s.adhikaram === 'Poruladhikaram' ? 'நன்னூல் பொருளதிகாரத்தைக் கூறவில்லை.' : 'இணையான நூற்பா இல்லை.'}</div>`}</div>
    </div>`;
  if ($('openPathBtn')) $('openPathBtn').onclick = () => openStep(onPath);
  $('schLeaf').querySelectorAll('[data-soll]').forEach(b => b.onclick = () => goSollagam(b.dataset.soll));
  $('schLeaf').querySelectorAll('[data-copy]').forEach(b => b.onclick = () => navigator.clipboard?.writeText(b.dataset.copy));
  bindLeafActions($('schLeaf'));
}

/* ---------- Events & Boot ---------- */
function bindEvents() {
  $('brandHomeBtn').onclick = () => show('launchScreen');
  $('ttThemeBtn').onclick = () => TTShell.toggleTheme();
  $('langBtn').onclick = () => setLang(S.lang === 'ta' ? 'en' : 'ta');
  $('soundBtn').onclick = () => { S.sound = !S.sound; localStorage.setItem('noorpa_sound', S.sound ? '1' : '0'); $('soundBtn').textContent = S.sound ? '♪ on' : '♪'; tone('pluck'); };
  $('tileA').onclick = () => tapLaunch('a');
  $('tileB').onclick = () => tapLaunch('b');
  $('beginBtn').onclick = enterPath;
  $('stepBackBtn').onclick = () => { show('pathScreen'); renderPath(); };
  $('stepPrevBtn').onclick = () => stepNav(-1);
  $('stepNextBtn').onclick = () => stepNav(1);
  $('schQuery').oninput = renderScholarList;
  document.querySelectorAll('#modeSeg button, #phoneTabs button').forEach(b => b.onclick = () => setMode(b.dataset.mode));
  document.querySelectorAll('#plyBars button').forEach(b => b.onclick = () => setPly(+b.dataset.ply));

  document.addEventListener('keydown', e => {
    const typing = ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName);
    if (e.key === '/' && !typing && $('scholarScreen').style.display === 'flex') { e.preventDefault(); $('schQuery').focus(); }
    else if (e.key === 'l' && !typing) setMode($('scholarScreen').style.display === 'flex' ? 'path' : 'scholar');
    else if ((e.key === 'j' || e.key === 'k') && !typing && $('scholarScreen').style.display === 'flex' && S.sch.list) {
      const i = S.sch.list.indexOf(S.sch.sel) + (e.key === 'j' ? 1 : -1);
      if (S.sch.list[i]) { S.sch.sel = S.sch.list[i]; renderScholarList(); }
    }
  });
}

bindEvents();
$('soundBtn').textContent = S.sound ? '♪ on' : '♪';
$('langBtn').textContent = S.lang === 'ta' ? 'த / En' : 'En / த';

Promise.all([fetch('/grammar/grammar.json').then(r => r.json()), fetch('/grammar/labs.json').then(r => r.json())]).then(([g, labs]) => {
  S.sutras = g.sutras; S.labs = labs;
  buildPath();
  renderHomeStats();
  setPly(S.ply);
  const nq = localStorage.getItem('noorpa_q');
  if (nq) {
    localStorage.removeItem('noorpa_q');
    show('scholarScreen');
    $('schQuery').value = nq;
    renderScholar();
  } else if (localStorage.getItem('noorpa_started') === '1') enterPath(); else show('launchScreen');
}).catch(err => {
  document.querySelector('.tt-shell').insertAdjacentHTML('beforeend', `<div class="g" style="padding:20px;">Could not load grammar data: ${esc(err.message)}</div>`);
});
