/* Noorpa · Tamil text utilities. Deterministic rules only; no AI, no network. */
const Tamil = (() => {
  const VOWELS = ['அ','ஆ','இ','ஈ','உ','ஊ','எ','ஏ','ஐ','ஒ','ஓ','ஔ'];
  const SIGNS = { 'ா':'ஆ','ி':'இ','ீ':'ஈ','ு':'உ','ூ':'ஊ','ெ':'எ','ே':'ஏ','ை':'ஐ','ொ':'ஒ','ோ':'ஓ','ௌ':'ஔ' };
  const SIGN_OF = Object.fromEntries(Object.entries(SIGNS).map(([s, v]) => [v, s]));
  const LONG = new Set(['ஆ','ஈ','ஊ','ஏ','ஐ','ஓ','ஔ']);
  const CONS = ['க','ங','ச','ஞ','ட','ண','த','ந','ப','ம','ய','ர','ல','வ','ழ','ள','ற','ன'];
  const VALLINAM = new Set(['க','ச','ட','த','ப','ற']);
  const MELLINAM = new Set(['ங','ஞ','ண','ந','ம','ன']);
  const PULLI = '்';
  const isCons = ch => ch >= 'க' && ch <= 'ஹ';

  function graphemes(str) {
    if (typeof Intl !== 'undefined' && Intl.Segmenter) {
      return [...new Intl.Segmenter('ta', { granularity: 'grapheme' }).segment(str)].map(s => s.segment);
    }
    return str.match(/[அ-ஹ][ா-்]*|./gu) || [];
  }

  /* A letter broken into its மெய் (body) and உயிர் (life) atoms. */
  function atomsOfGrapheme(g) {
    const base = g[0];
    if (VOWELS.includes(base)) return [{ t: 'v', ch: base }];
    if (base === 'ஃ') return [{ t: 'a', ch: 'ஃ' }];
    if (!isCons(base)) return [];
    const rest = g.slice(1);
    if (rest.includes(PULLI)) return [{ t: 'c', ch: base + PULLI }];
    const sign = [...rest].find(c => SIGNS[c]);
    return [{ t: 'c', ch: base + PULLI }, { t: 'v', ch: sign ? SIGNS[sign] : 'அ' }];
  }
  const atoms = str => graphemes(str.normalize('NFC')).flatMap(atomsOfGrapheme);

  function compose(list) {
    let out = '';
    for (let i = 0; i < list.length; i++) {
      const a = list[i], b = list[i + 1];
      if (a.t === 'c' && b && b.t === 'v') { out += a.ch[0] + (b.ch === 'அ' ? '' : SIGN_OF[b.ch]); i++; }
      else out += a.ch;
    }
    return out;
  }

  /* மாத்திரை per letter. Final short உ on a hard consonant counts half (குற்றியலுகரம்). */
  function mathirai(word) {
    const gs = graphemes(word.normalize('NFC')).filter(g => atomsOfGrapheme(g).length);
    return gs.map((g, i) => {
      const at = atomsOfGrapheme(g);
      const v = at.find(a => a.t === 'v');
      let m, kind;
      if (at[0].t === 'a') { m = 0.5; kind = 'aytham'; }
      else if (!v) { m = 0.5; kind = 'mei'; }
      else { m = LONG.has(v.ch) ? 2 : 1; kind = LONG.has(v.ch) ? 'nedil' : 'kuril'; }
      const last = i === gs.length - 1;
      if (last && v && v.ch === 'உ' && at[0].t === 'c' && VALLINAM.has(at[0].ch[0])) {
        const before = gs.slice(0, i);
        const single = before.length === 1 && mathiraiPlain(before[0]) === 1;
        if (before.length && !single) { m = 0.5; kind = 'kutriyalukaram'; }
      }
      return { g, m, kind };
    });
  }
  function mathiraiPlain(g) {
    const at = atomsOfGrapheme(g); const v = at.find(a => a.t === 'v');
    return v ? (LONG.has(v.ch) ? 2 : 1) : 0.5;
  }

  /* Align two atom lists (LCS) and name what happened at each position. */
  function diff(a, b) {
    const n = a.length, m = b.length, L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
      L[i][j] = a[i].ch === b[j].ch ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const ops = []; let i = 0, j = 0;
    while (i < n || j < m) {
      if (i < n && j < m && a[i].ch === b[j].ch) { ops.push({ op: 'eq', a: a[i], b: b[j] }); i++; j++; }
      else if (i < n && (j >= m || L[i + 1][j] >= L[i][j + 1])) { ops.push({ op: 'del', a: a[i] }); i++; }
      else { ops.push({ op: 'ins', b: b[j] }); j++; }
    }
    /* Inside each changed run, pair what left with what arrived: that pair is a change (திரிதல்). */
    const out = []; let run = [];
    const flush = () => {
      const dels = run.filter(o => o.op === 'del'), ins = run.filter(o => o.op === 'ins');
      const k = Math.min(dels.length, ins.length);
      for (let x = 0; x < k; x++) out.push({ op: 'sub', a: dels[x].a, b: ins[x].b });
      dels.slice(k).forEach(o => out.push(o)); ins.slice(k).forEach(o => out.push(o));
      run = [];
    };
    for (const o of ops) { if (o.op === 'eq') { flush(); out.push(o); } else run.push(o); }
    flush();
    return out;
  }

  /* Parse "A + B -> C" / "A + B = C" / "A -> C". Returns null when the example is not that shape. */
  function parseJoin(text) {
    if (!text) return null;
    const m = text.match(/^(.*?)(?:->|→|=)(.*)$/);
    if (!m) return null;
    const clean = s => s.replace(/\(.*?\)/g, '').trim();
    const parts = clean(m[1]).split('+').map(s => s.trim()).filter(Boolean);
    const result = clean(m[2]);
    const tam = /^[஀-௿]+$/;
    if (!parts.length || !tam.test(result) || !parts.every(p => tam.test(p))) return null;
    return { parts, result };
  }

  /* The junction story of a verified pair: which atoms stayed, appeared, changed, dropped. */
  function junction(parts, result) {
    const src = parts.flatMap((p, k) => atoms(p).map(a => ({ ...a, part: k })));
    const ops = diff(src, atoms(result));
    const kinds = new Set(ops.filter(o => o.op !== 'eq').map(o => o.op));
    const names = [];
    if (kinds.has('ins')) names.push('தோன்றல்');
    if (kinds.has('sub')) names.push('திரிதல்');
    if (kinds.has('del')) names.push('கெடுதல்');
    if (!names.length) names.push('இயல்பு');
    return { ops, names };
  }

  /* அசை: cut one சீர் into நேர் (one beat) and நிரை (two joined beats).
     நேர் = a short or long letter, alone or with closing consonants.
     நிரை = short + short, or short + long, alone or with closing consonants. */
  function asai(seer) {
    const gs = graphemes(seer.normalize('NFC')).filter(g => atomsOfGrapheme(g).length);
    const unit = g => { const at = atomsOfGrapheme(g), v = at.find(a => a.t === 'v'); return v ? (LONG.has(v.ch) ? 'N' : 'K') : 'O'; };
    const out = []; let i = 0;
    while (i < gs.length) {
      const u = unit(gs[i]); let text = gs[i], kind = 'ner'; i++;
      if (u === 'O') { if (out.length) out[out.length - 1].text += text; else out.push({ text, kind: 'ner' }); continue; }
      if (u === 'K' && i < gs.length && unit(gs[i]) !== 'O') { text += gs[i]; kind = 'nirai'; i++; }
      while (i < gs.length && unit(gs[i]) === 'O') { text += gs[i]; i++; }
      out.push({ text, kind });
    }
    return out;
  }
  const SEER2 = { 'ner ner': 'தேமா', 'nirai ner': 'புளிமா', 'ner nirai': 'கூவிளம்', 'nirai nirai': 'கருவிளம்' };
  function seerName(list) {
    const k = list.map(a => a.kind);
    if (k.length === 1) return k[0] === 'ner' ? 'நாள்' : 'மலர்';
    const base = SEER2[k.slice(0, 2).join(' ')];
    if (k.length === 2) return base;
    if (k.length === 3) return base.replace(/ம்$/, 'ங்').replace(/மா$/, 'மாங்') + (k[2] === 'ner' ? 'காய்' : 'கனி');
    return '';
  }

  return { asai, seerName, VOWELS, CONS, LONG, VALLINAM, MELLINAM, SIGN_OF, graphemes, atoms, atomsOfGrapheme, compose, mathirai, diff, parseJoin, junction };
})();
if (typeof module !== 'undefined') module.exports = Tamil;
