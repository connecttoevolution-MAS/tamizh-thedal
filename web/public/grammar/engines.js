/* Noorpa · kinetic lab engines (glass redesign).
   Each engine draws into `el` from plain data. ctx = { lang: 'ta'|'en', tone(kind), labs } */
const Engines = (() => {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const L = (ctx, ta, en) => (ctx.lang === 'en' ? en : ta);
  const reduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const M = 240; // one மாத்திரை of interface time, in ms

  const PLAY_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M8 5l12 7-12 7z" fill="#fff"/></svg>';

  /* ---------- Collide: புணர்ச்சி with a 5-frame scrub ---------- */
  const FRAMES = [['தனித்தனி', 'Apart'], ['சந்திப்பு', 'Meeting'], ['உயிரும் மெய்யும்', 'Life and body'], ['மாற்றம்', 'Reaction'], ['புணர்ந்த சொல்', 'Joined']];
  function collide(el, data, ctx) {
    const pairs = data.pairs && data.pairs.length ? data.pairs : [data];
    let pi = 0, f = 3, timer = null;
    function draw() {
      const p = pairs[pi], j = Tamil.junction(p.parts, p.result);
      let lastPart = 0;
      const chips = j.ops.map(o => {
        let sep = '';
        if (o.a && o.a.part !== lastPart) { sep = '<span class="atom-sep"></span>'; lastPart = o.a.part; }
        const kind = (o.a || o.b).t;
        if (o.op === 'eq') return sep + `<span class="atom ${kind}">${esc(o.a.ch)}</span>`;
        if (o.op === 'del') return sep + `<span class="atom ${kind} ${f >= 3 ? 'drop' : 'mark'}">${esc(o.a.ch)}</span>`;
        if (o.op === 'ins') return sep + `<span class="atom ${kind} ${f >= 3 ? 'born' : 'unborn'}">${esc(o.b.ch)}</span>`;
        if (f >= 3) {
          return sep + `<span class="atom-drop-wrap"><span class="atom ${kind} changed">${esc(o.b.ch)}</span><span class="atom ${kind} drop-ghost">${esc(o.a.ch)}</span></span>`;
        }
        return sep + `<span class="atom ${kind} mark">${esc(o.a.ch)}</span>`;
      }).join('');

      el.innerHTML = `
        ${pairs.length > 1 ? `<div class="chip-row">${pairs.map((q, i) => `<button class="chip ${i === pi ? 'on' : ''}" data-pair="${i}">${esc(q.parts.join(' + '))}</button>`).join('')}</div>` : ''}
        <div class="col-stage">
          <div class="col-track f${f}">
            ${p.parts.map(w => `<span class="col-pill g">${esc(w)}</span>`).join('')}
          </div>
          ${f >= 2 ? `<div class="col-atoms">${chips}</div>` : ''}
          ${f >= 3 ? `<div style="font-size:16px;font-weight:600;color:var(--manjal);margin-top:14px;">${j.names.map(esc).join(' · ')}</div>` : ''}
          ${f >= 3 ? `<div class="col-result ${f >= 4 ? 'float' : ''}">${esc(p.result)}</div>` : ''}
        </div>
        <div class="scrub">
          <button class="play-circle" data-act="play" aria-label="Play">${PLAY_SVG}</button>
          <div class="scrub-track">
            <input type="range" min="0" max="4" step="1" value="${f}" aria-label="frame">
            <div class="scrub-labels">${FRAMES.map((fr, idx) => `<span class="${idx === f ? 'on' : ''}">${esc(L(ctx, fr[0], fr[1]))}</span>`).join('')}</div>
          </div>
        </div>`;
      el.querySelector('input').oninput = e => { stop(); f = +e.target.value; ctx.tone('tick'); draw(); };
      el.querySelector('[data-act=play]').onclick = play;
      el.querySelectorAll('[data-pair]').forEach(b => b.onclick = () => { stop(); pi = +b.dataset.pair; f = 3; draw(); });
    }
    function stop() { if (timer) { clearTimeout(timer); timer = null; } }
    function play() {
      stop(); f = 0; draw();
      const step = () => { if (f < 4) { f++; ctx.tone(f === 3 ? 'drum' : f === 4 ? 'pluck' : 'tick'); draw(); timer = setTimeout(step, M * 3); } };
      timer = setTimeout(step, M * 2);
    }
    draw();
    return { answer: () => Tamil.junction(pairs[0].parts, pairs[0].result).names };
  }

  /* ---------- Pulse: மாத்திரை metronome ---------- */
  function pulse(el, data, ctx) {
    let word = (data.words && data.words[0]) || 'தமிழ்', timer = null;
    function draw(active) {
      const ms = Tamil.mathirai(word), total = ms.reduce((a, x) => a + x.m, 0);
      el.innerHTML = `
        <div class="chip-row">${(data.words || []).map(w => `<button class="chip ${w === word ? 'on' : ''}" data-w="${esc(w)}">${esc(w)}</button>`).join('')}
          <input class="word-in" value="${esc(word)}" aria-label="word" placeholder="சொல்"></div>
        <div class="pulse-bars">${ms.map((x, i) => `<div class="pbar ${x.kind} ${i === active ? 'on' : ''}" style="flex:${x.m}"><b>${esc(x.g)}</b><i>${x.m === 0.5 ? '½' : x.m}</i></div>`).join('')}</div>
        <div class="scrub">
          <button class="play-circle" data-act="play" aria-label="Play">${PLAY_SVG}</button>
          <span style="font-size:15px;font-weight:700;">${L(ctx, 'மொத்தம்', 'Total')}: ${total} ${L(ctx, 'மாத்திரை', 'māthirai')}</span>
        </div>
        <div class="legend">${L(ctx, 'குறில் 1 · நெடில் 2 · மெய் ½ · ஆய்தம் ½ · குற்றியலுகரம் ½', 'short vowel 1 · long vowel 2 · consonant ½ · āytham ½ · shortened final உ ½')}</div>`;
      el.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { word = b.dataset.w; draw(-1); });
      el.querySelector('.word-in').onchange = e => { const v = e.target.value.trim(); if (/^[஀-௿ ]+$/.test(v)) { word = v; draw(-1); } };
      el.querySelector('[data-act=play]').onclick = () => play(ms);
    }
    function play(ms) {
      if (timer) clearTimeout(timer);
      let i = 0;
      const next = () => { if (i >= ms.length) { draw(-1); return; } draw(i); ctx.tone(ms[i].m >= 2 ? 'drum' : 'tick'); timer = setTimeout(next, ms[i++].m * M * 2); };
      next();
    }
    draw(-1);
  }

  /* ---------- Uyirmei: life enters body ---------- */
  function uyirmei(el, data, ctx) {
    let c = 'க', v = 'ஆ', joined = false;
    function draw() {
      const res = Tamil.compose([{ t: 'c', ch: c + '்' }, { t: 'v', ch: v }]);
      el.innerHTML = `
        <div class="um-stage ${joined ? 'joined' : ''}">
          <span class="um-tile mei">${esc(c)}்<small>${L(ctx, 'மெய்', 'body')}</small></span>
          <span class="um-tile uyir">${esc(v)}<small>${L(ctx, 'உயிர்', 'life')}</small></span>
          <span class="um-tile res">${esc(res)}<small>${L(ctx, 'உயிர்மெய்', 'living body')}</small></span>
        </div>
        <div class="scrub">
          <button class="btn-nool" data-act="join">${joined ? L(ctx, 'பிரி', 'Separate') : L(ctx, 'உயிர் கொடு', 'Give it life')}</button>
          <span class="legend">${L(ctx, 'உயிர் சேர்ந்ததும் புள்ளி மறைகிறது.', 'When life enters, the dot disappears.')}</span>
        </div>
        <div class="chip-row">${Tamil.CONS.map(x => `<button class="chip ${x === c ? 'on' : ''}" data-c="${x}">${x}்</button>`).join('')}</div>
        <div class="chip-row">${Tamil.VOWELS.map(x => `<button class="chip v ${x === v ? 'on' : ''}" data-v="${x}">${x}</button>`).join('')}</div>`;
      el.querySelector('[data-act=join]').onclick = () => { joined = !joined; ctx.tone(joined ? 'pluck' : 'tick'); draw(); };
      el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { c = b.dataset.c; joined = false; draw(); });
      el.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { v = b.dataset.v; joined = false; draw(); });
    }
    draw();
  }

  /* ---------- Mouth: பிறப்பு, redesigned side-view vocal tract ---------- */
  const POSES = {
    rest:        { cx: 165, cy: 128, tx: 96,  ty: 140, lip: 0,  jaw: 4,  round: 0 },
    open:        { cx: 168, cy: 142, tx: 98,  ty: 152, lip: 0,  jaw: 14, round: 0 },
    front:       { cx: 150, cy: 98,  tx: 94,  ty: 138, lip: 0,  jaw: 8,  round: 0 },
    round:       { cx: 186, cy: 106, tx: 104, ty: 146, lip: 0,  jaw: 6,  round: 9 },
    back:        { cx: 192, cy: 84,  tx: 108, ty: 150, lip: 0,  jaw: 6,  round: 0 },
    mid:         { cx: 150, cy: 80,  tx: 100, ty: 142, lip: 0,  jaw: 6,  round: 0 },
    retro:       { cx: 152, cy: 112, tx: 112, ty: 86,  lip: 0,  jaw: 6,  round: 0 },
    dental:      { cx: 150, cy: 120, tx: 82,  ty: 106, lip: 0,  jaw: 5,  round: 0 },
    alveolar:    { cx: 150, cy: 112, tx: 97,  ty: 91,  lip: 0,  jaw: 5,  round: 0 },
    rub:         { cx: 150, cy: 112, tx: 106, ty: 90,  lip: 0,  jaw: 6,  round: 0 },
    lateral:     { cx: 150, cy: 118, tx: 88,  ty: 99,  lip: 0,  jaw: 5,  round: 0 },
    lips:        { cx: 165, cy: 128, tx: 96,  ty: 140, lip: 12, jaw: 0,  round: 0 },
    labiodental: { cx: 165, cy: 128, tx: 96,  ty: 140, lip: 9,  jaw: 2,  round: -5 },
    palatal:     { cx: 158, cy: 88,  tx: 100, ty: 140, lip: 0,  jaw: 7,  round: 0 }
  };
  const CONTACT = { back: [196, 92], mid: [150, 84], retro: [114, 86], dental: [80, 106], alveolar: [98, 90], rub: [107, 89], lateral: [87, 99], lips: [58, 120], labiodental: [64, 118] };

  function mouthSvg(p, contact, breath) {
    const jy = p.jaw, lx = 58 - p.round;
    return `<svg viewBox="0 0 300 240" class="mouth-svg" role="img" aria-label="mouth">
      <defs>
        <linearGradient id="vtBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="rgba(25,167,160,.16)"/><stop offset="1" stop-color="rgba(154,140,255,.12)"/></linearGradient>
      </defs>
      <rect width="300" height="240" rx="20" fill="url(#vtBg)"/>
      <!-- Nasal cavity + hard/soft palate + pharynx -->
      <path d="M250 30 C162 12 82 36 64 102 M64 102 C74 95 86 92 98 92 C126 74 180 72 214 92 C228 100 234 122 232 152 L232 226" fill="none" stroke="var(--text)" stroke-width="2.6" stroke-linecap="round" opacity=".88"/>
      <!-- Lower jaw & throat -->
      <path d="M62 ${132 + jy} C76 ${152 + jy} 98 ${178 + jy} 132 ${184 + jy} L204 ${188 + jy} C212 200 214 214 214 226" fill="none" stroke="var(--text)" stroke-width="2.6" stroke-linecap="round" opacity=".88"/>
      <!-- Upper & lower teeth -->
      <rect x="72" y="100" width="6" height="14" rx="2.5" fill="var(--text)" opacity=".9"/>
      <rect x="73" y="${126 + jy}" width="6" height="12" rx="2.5" fill="var(--text)" opacity=".9"/>
      <!-- Lips -->
      <ellipse cx="${lx}" cy="108" rx="7" ry="6" fill="var(--nool)"/>
      <ellipse cx="${lx}" cy="${134 + jy - p.lip}" rx="7" ry="6" fill="var(--nool)"/>
      <!-- Animated Tongue -->
      <path d="M216 ${186 + jy} Q${p.cx} ${p.cy} ${p.tx} ${p.ty} Q${p.tx + 14} ${p.ty + 26 + jy / 2} 126 ${180 + jy} Z" fill="rgba(229,72,77,.42)" stroke="var(--nool)" stroke-width="2.4"/>
      ${contact ? `<circle cx="${contact[0]}" cy="${contact[1]}" r="10" fill="var(--manjal)" opacity=".9"><animate attributeName="r" values="6;12;6" dur="0.96s" repeatCount="indefinite"/></circle>` : ''}
      ${breath ? [0, 1, 2].map(i => `<circle r="3.5" fill="var(--ezhuthu)"><animateMotion dur="1.44s" begin="${i * 0.48}s" repeatCount="indefinite" path="${breath}"/></circle>`).join('') : ''}
      <text x="240" y="220" font-size="11" fill="var(--muted)">உந்தி ↑</text>
    </svg>`;
  }

  function mouth(el, data, ctx) {
    const groups = ctx.labs.mouth; let gi = 3, letter = 'க', cur = { ...POSES.rest }, raf = null;
    const resonator = ch => Tamil.VALLINAM.has(ch) ? ['மார்பு', 'chest'] : Tamil.MELLINAM.has(ch) ? ['மூக்கு', 'nose'] : ['கழுத்து', 'throat'];
    function frame(html) { el.querySelector('.mouth-box').innerHTML = html; }
    function shell() {
      const g = groups[gi], r = resonator(letter);
      el.innerHTML = `
        <div class="mouth-wrap"><div class="mouth-box"></div>
          <div>
            <div class="big-letter">${esc(letter)}</div>
            <p style="font-size:16px;margin:8px 0;">${esc(L(ctx, g.ta, g.en))}</p>
            <p class="legend">${L(ctx, 'ஒலி தங்கும் இடம் (நன்னூல்)', 'Resonates in (Nannool)')}: <b>${L(ctx, r[0], r[1])}</b></p>
          </div></div>
        <div class="chip-row">${groups.map((x, i) => x.letters.map(ch => `<button class="chip ${ch === letter ? 'on' : ''} ${Tamil.VOWELS.includes(ch) ? 'v' : ''}" data-g="${i}" data-l="${ch}">${ch}</button>`).join('')).join('<span class="chip-gap"></span>')}</div>`;
      el.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { gi = +b.dataset.g; letter = b.dataset.l; ctx.tone('tick'); shell(); go(); });
    }
    function go() {
      const g = groups[gi], target = POSES[g.pose] || POSES.rest, from = { ...cur }, t0 = performance.now();
      const nasal = Tamil.MELLINAM.has(letter);
      const breath = nasal ? 'M226 224 L226 120 C220 84 170 60 110 62 L70 70' : 'M226 224 L226 130 C215 110 150 112 60 120';
      const contact = CONTACT[g.pose];
      if (raf) cancelAnimationFrame(raf);
      if (reduced()) { cur = { ...target }; frame(mouthSvg(cur, contact, breath)); return; }
      const tick = now => {
        const k = Math.min(1, (now - t0) / (M * 2)), e = 1 - Math.pow(1 - k, 3);
        for (const key in target) cur[key] = from[key] + (target[key] - from[key]) * e;
        frame(mouthSvg(cur, k === 1 ? contact : null, k === 1 ? breath : null));
        if (k < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }
    shell(); go();
  }

  /* ---------- Orbit: the eight வேற்றுமை ---------- */
  function orbitScene(n) {
    const on = k => (n === k ? '' : 'style="display:none"');
    return `<svg viewBox="0 0 260 170" class="scene-svg" role="img" aria-label="case scene">
      <line x1="10" y1="150" x2="250" y2="150" stroke="var(--text)" stroke-width="2" stroke-linecap="round"/>
      <rect x="122" y="92" width="14" height="58" rx="3" fill="var(--text)"/>
      <circle cx="129" cy="70" r="36" fill="var(--sol)" opacity="${n === 3 ? .35 : .85}"/>
      <g ${on(2)}><line x1="160" y1="100" x2="196" y2="64" stroke="var(--text)" stroke-width="4" stroke-linecap="round"/><path d="M150 96 L166 88 L170 108 Z" fill="var(--nool)"/></g>
      <g ${on(3)}><path d="M40 132 Q80 156 120 132 Z" fill="var(--text)"/><line x1="80" y1="132" x2="80" y2="104" stroke="var(--text)" stroke-width="3"/><path d="M12 150 q10 -6 20 0 t20 0 t20 0 t20 0 t20 0 t20 0" fill="none" stroke="var(--ezhuthu)" stroke-width="2"/></g>
      <g ${on(4)}><rect x="60" y="96" width="24" height="18" rx="3" fill="var(--ezhuthu)"/><line x1="84" y1="100" x2="100" y2="92" stroke="var(--ezhuthu)" stroke-width="3"/><circle cx="106" cy="104" r="2.5" fill="var(--ezhuthu)"/><circle cx="110" cy="116" r="2.5" fill="var(--ezhuthu)"/><circle cx="114" cy="130" r="2.5" fill="var(--ezhuthu)"/></g>
      <g ${on(5)}><circle cx="170" cy="84" r="7" fill="var(--nool)"><animate attributeName="cy" values="84;142" dur="0.96s" repeatCount="indefinite"/></circle></g>
      <g ${on(6)}><path d="M129 80 Q170 70 196 44" fill="none" stroke="var(--manjal)" stroke-width="6" stroke-linecap="round"/></g>
      <g ${on(7)}><ellipse cx="150" cy="38" rx="11" ry="7" fill="var(--nool)"/><circle cx="160" cy="33" r="5" fill="var(--nool)"/><path d="M165 33 l7 2 l-7 2 Z" fill="var(--manjal)"/></g>
      <g ${on(8)}><circle cx="46" cy="104" r="9" fill="var(--text)"/><rect x="40" y="114" width="12" height="36" rx="4" fill="var(--text)"/><path d="M64 96 q8 8 0 16 M74 90 q12 14 0 28" fill="none" stroke="var(--nool)" stroke-width="3" stroke-linecap="round"/></g>
    </svg>`;
  }
  function orbit(el, data, ctx) {
    const cases = ctx.labs.cases; let n = 1;
    function draw() {
      const c = cases[n - 1];
      el.innerHTML = `
        <div class="orbit-wrap">
          <div class="orbit">
            <div class="orbit-core"><b>${esc(c.form)}</b><small>${L(ctx, 'வேற்றுமை', 'Case')} ${c.n}</small></div>
            ${cases.map((x, i) => { const a = (i / 8) * Math.PI * 2 - Math.PI / 2; return `<button class="moon ${x.n === n ? 'on' : ''}" data-n="${x.n}" style="left:${50 + 41 * Math.cos(a)}%;top:${50 + 41 * Math.sin(a)}%"><b>${esc(x.suffix)}</b><small>${x.n}</small></button>`; }).join('')}
          </div>
          <div>${orbitScene(n)}
            <p class="serif" style="margin-top:8px;">${esc(c.ta)}</p>
            <p class="legend">${esc(c.en)}</p>
            <p class="legend">${L(ctx, 'உருபு', 'Marker')}: <b>${esc(c.name)}</b></p>
          </div>
        </div>`;
      el.querySelectorAll('.moon').forEach(b => b.onclick = () => { n = +b.dataset.n; ctx.tone('pluck'); draw(); });
    }
    draw();
  }

  /* ---------- Tinai Stage (matches 05-phone-tinai-lab.png) ---------- */
  const LANDS_SVG = {
    kurinji: '<path d="M0 240 L0 185 L70 110 L112 158 L176 70 L236 150 L282 116 L354 196 L354 240 Z" fill="#6D5DF0"/><path d="M0 240 L0 210 L60 176 L120 206 L190 160 L260 204 L354 180 L354 240 Z" fill="#4A3FB8"/>',
    mullai: '<path d="M0 240 L0 190 Q70 165 140 190 T280 185 T354 180 L354 240 Z" fill="#2F6B4F"/><g fill="#4E8B3A"><circle cx="70" cy="170" r="22"/><circle cx="110" cy="176" r="16"/><circle cx="240" cy="168" r="24"/><circle cx="285" cy="176" r="16"/></g>',
    marutham: '<path d="M0 240 L0 192 L354 192 L354 240 Z" fill="#7FA63A"/><g stroke="#4E8B3A" stroke-width="2.4"><path d="M30 192 V170 M60 192 V168 M90 192 V170 M120 192 V168 M150 192 V170 M180 192 V168 M210 192 V170 M240 192 V168 M270 192 V170 M300 192 V168 M330 192 V170"/></g>',
    neythal: '<path d="M0 240 L0 196 Q90 186 180 198 T354 192 L354 240 Z" fill="#2C6FA8"/><path d="M0 178 q22 -9 44 0 t44 0 t44 0 t44 0 t44 0 t44 0 t44 0 t46 0" fill="none" stroke="#19A7A0" stroke-width="3"/>',
    paalai: '<path d="M0 240 L0 200 Q90 175 180 202 T354 192 L354 240 Z" fill="#C4772E"/><path d="M250 196 V150 M250 170 L232 154 M250 162 L268 146" fill="none" stroke="#FF9F5A" stroke-width="3.5" stroke-linecap="round"/>'
  };
  function tinai(el, data, ctx) {
    const T = ctx.labs; let hour = 'yaamam', season = 'koothir';
    function draw() {
      const h = T.hours.find(x => x.id === hour), t = T.tinai.find(x => x.hour === hour);
      const sObj = T.seasons.find(s => s.id === season);
      const seasonOk = t && t.seasons.includes(season), dark = hour === 'yaamam' || hour === 'maalai';
      const karuText = t ? Object.values(t.karu).slice(0, 3).map(v => v.split(',')[0].trim()).join(' · ') : '—';
      el.innerHTML = `
        <div class="tinai-wrap">
          <div class="tinai-hero">
            <svg viewBox="0 0 354 240" preserveAspectRatio="xMidYMid slice" role="img" aria-label="landscape">
              <defs><linearGradient id="skyT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${h.sky[0]}"/><stop offset="1" stop-color="${h.sky[1]}"/></linearGradient></defs>
              <rect width="354" height="240" fill="url(#skyT)"/>
              <circle cx="${hour === 'vaikarai' ? 56 : hour === 'erpadu' ? 290 : 276}" cy="${hour === 'nanpakal' ? 42 : hour === 'yaamam' ? 56 : 92}" r="20" fill="${dark ? '#F4F1EA' : '#F2B544'}"/>
              ${dark ? '<g fill="#F4F1EA"><circle cx="40" cy="40" r="1.6"/><circle cx="96" cy="72" r="1.2"/><circle cx="150" cy="30" r="1.6"/><circle cx="210" cy="84" r="1.2"/></g>' : ''}
              ${t ? LANDS_SVG[t.id] : '<path d="M0 240 L0 200 L354 200 L354 240 Z" fill="rgba(255,255,255,.15)"/>'}
            </svg>
            ${t ? `<div class="g float tinai-badge"><span style="font-size:22px;font-weight:700;">${esc(t.ta)}</span> <span style="font-size:13px;color:var(--muted);">${esc(t.land_ta)} · ${esc(t.land_en)}</span></div>` : ''}
          </div>
          <div class="g tinai-rows">
            ${t ? `
              <div class="tinai-row"><span style="color:var(--muted)">முதல்</span><b>${esc(t.land_ta)} · ${esc(h.ta)} · <span style="color:${seasonOk ? 'var(--sol)' : 'var(--nool-text)'}">${esc(sObj.ta)} ${seasonOk ? '' : '✗'}</span></b></div>
              <div class="tinai-row"><span style="color:var(--muted)">கரு</span><b>${esc(karuText)}</b></div>
              <div class="tinai-row"><span style="color:var(--muted)">உரி</span><b style="color:var(--manjal)">${esc(t.uri_ta)} · ${esc(t.uri_en)}</b></div>
            ` : `<div class="legend">${L(ctx, 'இந்தச் சிறுபொழுதை எந்தத் திணையும் தனக்கெனக் கொள்ளவில்லை.', 'No tinai claims this part of the day.')}</div>`}
          </div>
          <div class="dial-label">${L(ctx, 'சிறுபொழுது · part of day', 'part of day')}</div>
          <div class="chip-row">${T.hours.map(x => `<button class="chip ${x.id === hour ? 'on' : ''}" data-h="${x.id}">${esc(L(ctx, x.ta, x.en))}</button>`).join('')}</div>
          <div class="dial-label">${L(ctx, 'பெரும்பொழுது · season', 'season')}</div>
          <div class="chip-row">${T.seasons.map(x => `<button class="chip ${x.id === season ? 'on' : ''}" data-s="${x.id}">${esc(L(ctx, x.ta, x.en))}</button>`).join('')}</div>
        </div>`;
      el.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { hour = b.dataset.h; ctx.tone('tick'); draw(); });
      el.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { season = b.dataset.s; ctx.tone('tick'); draw(); });
    }
    draw();
  }

  /* ---------- Leaf ---------- */
  function leaf(el, data, ctx) {
    const ex = data.examples || [];
    el.innerHTML = ex.length ? `<div style="display:grid;gap:10px;">${ex.map((e, i) => `
      <button class="opt-btn" style="text-align:left;" data-i="${i}"><span class="serif">${esc(e.tamil)}</span><div class="legend" style="display:none;margin-top:4px;">${esc(e.explanation || '')}</div></button>`).join('')}</div>`
      : `<p>${esc(L(ctx, data.simple_tamil, data.simple_english))}</p>`;
    el.querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
      const d = b.querySelector('.legend'); d.style.display = d.style.display === 'none' ? 'block' : 'none'; ctx.tone('tick');
    });
  }

  /* ---------- Loom: செய்யுள் cut into அசை and சீர் ---------- */
  function loom(el, data, ctx) {
    const lines = data.lines || []; let text = (lines[0] && lines[0].text) || '', on = -1, timer = null;
    const first = s => Tamil.graphemes(s)[0] || '', second = s => Tamil.graphemes(s)[1] || '';
    const base = g => (g ? g[0] : '');
    function scan() {
      const adis = text.split('\n').map(l => l.trim()).filter(Boolean).map(l => l.split(/\s+/).map(seer => ({ seer, asai: Tamil.asai(seer) })).filter(x => x.asai.length));
      const last = adis.length && adis[adis.length - 1][adis[adis.length - 1].length - 1];
      adis.forEach(adi => adi.forEach(x => { x.name = Tamil.seerName(x.asai); }));
      if (last && last.asai.length === 2) {
        const tail = last.asai[1], m = Tamil.mathirai(last.seer);
        if (tail.kind === 'ner' && m[m.length - 1].kind === 'kutriyalukaram') last.name = last.asai[0].kind === 'ner' ? 'காசு' : 'பிறப்பு';
      }
      return adis;
    }
    function draw() {
      const adis = scan(); let n = 0;
      const ethu = adis.length > 1 && adis.every(a => a[0] && second(a[0].seer) && second(a[0].seer) === second(adis[0][0].seer));
      el.innerHTML = `
        <div class="chip-row">${lines.map((l, i) => `<button class="chip ${l.text === text ? 'on' : ''}" data-line="${i}">${esc(l.label)}</button>`).join('')}</div>
        <textarea class="loom-in" rows="2" aria-label="verse">${esc(text)}</textarea>
        <div class="loom">${adis.map(adi => {
          const f0 = base(first(adi[0].seer)), monai = adi.filter(x => base(first(x.seer)) === f0).length > 1;
          return `<div class="adi">${adi.map((x, si) => `<div class="seer">
            <div class="beads">${x.asai.map(a => { const k = n++; return `<span class="bead-a ${a.kind} ${k === on ? 'on' : ''}">${esc(a.text)}</span>`; }).join('')}</div>
            <small>${monai && base(first(x.seer)) === f0 ? '<b style="color:var(--nool)">●</b> ' : ''}${ethu && si === 0 ? '<b style="color:var(--ezhuthu)">◆</b> ' : ''}${esc(x.name)}</small></div>`).join('')}</div>`;
        }).join('')}</div>
        <div class="scrub"><button class="play-circle" data-act="play" aria-label="Play">${PLAY_SVG}</button>
          <span class="legend"><span class="bead-a ner" style="height:26px;font-size:12px;">நேர்</span> · <span class="bead-a nirai" style="height:26px;font-size:12px;">நிரை</span></span></div>`;
      el.querySelectorAll('[data-line]').forEach(b => b.onclick = () => { stop(); text = lines[+b.dataset.line].text; draw(); });
      el.querySelector('.loom-in').onchange = ev => { stop(); text = ev.target.value; draw(); };
      el.querySelector('[data-act=play]').onclick = () => {
        stop(); const flat = scan().flat().flatMap(x => x.asai); on = 0;
        const next = () => { if (on >= flat.length) { on = -1; draw(); return; } draw(); ctx.tone(flat[on].kind === 'nirai' ? 'drum' : 'tick'); const d = flat[on].kind === 'nirai' ? 2 : 1; on++; timer = setTimeout(next, M * 1.5 * d); };
        next();
      };
    }
    function stop() { if (timer) { clearTimeout(timer); timer = null; } on = -1; }
    draw();
  }

  /* ---------- Payiram: பாயிரம் (Preface & Treatise Architecture) ---------- */
  function payiram(el, data, ctx) {
    const secs = (ctx.labs && ctx.labs.payiramData && ctx.labs.payiramData.sections) || [];
    let si = 0;
    function draw() {
      const s = secs[si];
      if (!s) { el.innerHTML = ''; return; }
      el.innerHTML = `
        <div class="chip-row">${secs.map((x, i) => `<button class="chip ${i === si ? 'on' : ''}" data-sec="${i}">${esc(L(ctx, x.ta, x.en))}</button>`).join('')}</div>
        <div class="g" style="padding:16px 18px;border-radius:18px;margin:10px 0;">
          <div style="font-size:12px;font-weight:700;color:var(--manjal);margin-bottom:6px;">${esc(s.sutra)}</div>
          <p class="serif" style="font-size:16px;margin:0 0 6px;">${esc(L(ctx, s.summary_ta, s.summary_en))}</p>
        </div>
        <div style="display:grid;gap:8px;">
          ${s.items.map(it => `<div class="g" style="padding:12px 16px;border-radius:14px;">
            <div style="font-weight:600;font-size:15px;">${esc(it.ta)}</div>
            <div class="legend" style="margin-top:3px;">${esc(it.en)}</div>
          </div>`).join('')}
        </div>`;
      el.querySelectorAll('[data-sec]').forEach(b => b.onclick = () => { si = +b.dataset.sec; ctx.tone('tick'); draw(); });
    }
    draw();
  }

  return { collide, pulse, uyirmei, mouth, orbit, tinai, loom, leaf, payiram, esc };
})();
