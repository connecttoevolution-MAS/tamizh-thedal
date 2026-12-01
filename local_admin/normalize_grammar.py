"""Rebuild grammar.json on top of the source texts (deterministic, no AI).

- Sutra text, numbering, iyal and order come from the source files.
- Explanations/examples are carried over from the AI-enriched records by text alignment.
- Anything that could not be aligned cleanly is flagged in `review` and listed in grammar_report.md.
Run:  python3 local_admin/normalize_grammar.py
"""
import json, os, re, sys, bisect, collections, difflib, shutil
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from grammar_canon import BASE, TOL_ORDER, norm, parse_tol, parse_nan

OUT = os.path.join(BASE, 'web/public/grammar/grammar.json')
RAW = os.path.join(BASE, 'local_admin/grammar.raw.json')      # untouched AI export, kept as input
EXTRA = os.path.join(BASE, 'local_admin/grammar_extra.json')   # hand-added records (e.g. Nannool Payiram)
REPORT = os.path.join(BASE, 'local_admin/grammar_report.md')

IYAL_EN = {'நூல் மரபு':'Nool Marapu','மொழி மரபு':'Mozhi Marapu','பிறப்பியல்':'Pirappiyal','புணரியல்':'Punariyal','தொகை மரபு':'Thokai Marapu','உருபியல்':'Urupiyal','உயிர் மயங்கியல்':'Uyir Mayangiyal','புள்ளி மயங்கியல்':'Pulli Mayangiyal','குற்றியலுகரப் புணரியல்':'Kutriyalukara Punariyal','கிளவியாக்கம்':'Kilaviyakkam','வேற்றுமையியல்':'Vetrumaiyiyal','வேற்றுமை மயங்கியல்':'Vetrumai Mayangiyal','விளி மரபு':'Vili Marapu','பெயரியல்':'Peyariyal','வினையியல்':'Vinaiyiyal','இடையியல்':'Idaiyiyal','உரியியல்':'Uriyiyal','எச்சவியல்':'Echchaviyal','அகத்திணையியல்':'Akathinaiyiyal','புறத்திணையியல்':'Purathinaiyiyal','களவியல்':'Kalaviyal','கற்பியல்':'Karpiyal','பொருளியல்':'Poruliyal','மெய்ப்பாட்டியல்':'Meyppattiyal','உவமயியல்':'Uvamaiyiyal','செய்யுளியல்':'Seyyuliyal','மரபியல்':'Marapiyal','பாயிரம்':'Payiram','எழுத்தியல்':'Ezhuthiyal','பதவியல்':'Pathaviyal','உயிரீற்றுப் புணரியல்':'Uyireetru Punariyal','மெய்யீற்றுப் புணரியல்':'Meyyeetru Punariyal','உருபு புணரியல்':'Urupu Punariyal','பொதுவியல்':'Pothuviyal'}
NAN_IYALS = [('Ezhuthadhikaram','எழுத்தியல்'),('Ezhuthadhikaram','பதவியல்'),('Ezhuthadhikaram','உயிரீற்றுப் புணரியல்'),('Ezhuthadhikaram','மெய்யீற்றுப் புணரியல்'),('Ezhuthadhikaram','உருபு புணரியல்'),('Solladhikaram','பெயரியல்'),('Solladhikaram','வினையியல்'),('Solladhikaram','பொதுவியல்'),('Solladhikaram','இடையியல்'),('Solladhikaram','உரியியல்')]
ENRICH = ['concept_id','concept_title_ta','concept_title_en','level','simple_tamil','simple_english','examples','related_concepts','sollagam_words']

def num_of(s):
    m = re.search(r'\d+', str(s)); return int(m.group()) if m else None

def raw_split(text, noff):
    """Split raw text at the line containing the noff-th normalised char."""
    cnt = 0; pos = len(text)
    for i, ch in enumerate(text):
        if norm(ch):
            if cnt == noff: pos = i; break
            cnt += 1
    cut = text.rfind('\n', 0, pos) + 1
    if cut <= 0: cut = pos
    return text[:cut].strip(), text[cut:].strip()

def take(rec):
    return {k: rec.get(k, [] if k in ('examples','related_concepts','sollagam_words') else '') for k in ENRICH}

def merge(recs):
    base = take(recs[0])
    for r in recs[1:]:
        for ex in r.get('examples', []):
            if ex not in base['examples'] and len(base['examples']) < 3: base['examples'].append(ex)
    return base

# ---------------- Tolkappiyam ----------------
def build_tol(recs, log):
    t = parse_tol()
    canon = []
    for ai, (ad, _, iyals) in enumerate(TOL_ORDER):
        for ii, iy in enumerate(iyals):
            nums = {n for n, _ in t[iy]}
            for n, tx in t[iy]:
                canon.append({'ad': ad, 'ai': ai+1, 'iyal': iy, 'ii': ii+1, 'num': n, 'text': tx, 'n': norm(tx), 'gap': (n > 1 and (n-1) not in nums) or (n == 2 and 1 not in nums)})
    stream = ''; starts = []
    for c in canon: starts.append(len(stream)); stream += c['n'] + '|'
    span = {}
    for i, c in enumerate(canon):
        a, b = span.get(c['iyal'], (i, i)); span[c['iyal']] = (min(a, i), max(b, i))
    claimed = collections.defaultdict(list)   # canon idx -> [(offset, rec, how)]
    unmatched = []
    for r in recs:
        n = norm(r['sutra_text']); lab = r['iyal'].split('/')[-1].strip(); rn = num_of(r['sutra_num'])
        occ = []
        if n:
            p = stream.find(n)
            while p >= 0:
                i = bisect.bisect_right(starts, p) - 1; occ.append((i, p - starts[i])); p = stream.find(n, p + 1)
        how = 'exact'
        if not occ and n:
            for k in (40, 25):
                if len(n) >= k:
                    p = stream.find(n[:k])
                    if p < 0:
                        q = stream.find(n[-k:]); p = max(q - (len(n) - k), 0) if q >= 0 else -1
                    if p >= 0:
                        i = bisect.bisect_right(starts, p) - 1; occ = [(i, p - starts[i])]; how = 'partial'; break
        if not occ and n:
            rng = range(span[lab][0], span[lab][1] + 1) if lab in span else range(len(canon))
            best = max(rng, key=lambda i: difflib.SequenceMatcher(None, n, canon[i]['n']).ratio())
            if difflib.SequenceMatcher(None, n, canon[best]['n']).ratio() > 0.6: occ = [(best, 0)]; how = 'fuzzy'
        if not occ: unmatched.append(r); continue
        def score(o):
            c = canon[o[0]]
            return (c['iyal'] == lab and c['num'] == rn, c['iyal'] == lab, not claimed[o[0]], -o[0])
        i, off = max(occ, key=score)
        claimed[i].append((off, r, how))
    out = []
    for i, c in enumerate(canon):
        got = sorted(claimed.get(i, []), key=lambda x: x[0])
        pieces = [(c['num'], c['text'], got)]
        late = [g for g in got if g[0] > 0]
        if c['gap'] and late:
            a, b = raw_split(c['text'], late[0][0])
            if a and b:
                pieces = [(c['num'] - 1, a, [g for g in got if g[0] < late[0][0]]), (c['num'], b, [g for g in got if g[0] >= late[0][0]])]
                log.append(f"- Tolkappiyam {c['iyal']} {c['num']-1}/{c['num']}: source had no number on sutra {c['num']-1}; split using the enriched records.")
        elif c['gap']:
            log.append(f"- Tolkappiyam {c['iyal']} {c['num']}: source is missing the number for sutra {c['num']-1}; could not split, text may hold two sutras.")
        for num, text, g in pieces:
            rec = {'id': f"tol-{c['ai']}-{c['ii']}-{num}", 'book': 'Tolkappiyam', 'adhikaram': c['ad'], 'iyal': c['iyal'], 'iyal_en': IYAL_EN[c['iyal']], 'iyal_no': c['ii'], 'sutra_num': num, 'sutra_text': text}
            review = []
            if not g:
                rec.update(take({})); rec['level'] = ''; review.append('no_enrichment')
            else:
                rec.update(merge([x[1] for x in g]))
                if len(g) > 1: review.append('merged_records')
                if any(x[2] != 'exact' for x in g): review.append('loose_text_match')
            if review: rec['review'] = review
            out.append(rec)
    return out, unmatched

# ---------------- Nannool ----------------
CLOSE = re.compile(r'\(\s*\d+\s*\)')
# Source lines that interleave the joined and word-split forms without the usual '||' separator.
NAN_FIX = {258: (['முச்சக நிழற்று முழுமதி முக்குடை', 'யச்சுத னடிதொழு தறைகுவன் சொல்லே.'], ['முச் சகம் நிழற்றும் முழு மதி முக் குடை'])}
def build_nan(recs, log):
    lines, marks = parse_nan()
    extra = [(i, int(re.search(r'\d+', l).group())) for i, l in enumerate(lines) if re.match(r'^\(நூற்பா:\s*\d+\)', l)]
    marks = sorted(set(marks + extra))
    heads = [i for i, l in enumerate(lines) if l.startswith('=== ')][1:]
    canon = []
    for k, (li, num) in enumerate(marks):
        end = marks[k+1][0] if k + 1 < len(marks) else len(lines)
        sec = max(j for j in range(len(heads)) if heads[j] < li)
        body = lines[li+1:end]; title = ''; verse = []; split = []
        if body and body[0].startswith('(') and body[0].rstrip().endswith(')') and not CLOSE.search(body[0]):
            title = body[0].strip()[1:-1].strip(); body = body[1:]
        for bi, ln in enumerate(body):
            if ln.startswith('==='): break
            if not ln.strip() or ln.startswith('[தொகு]') or (bi + 1 < len(body) and body[bi+1].startswith('[தொகு]')): continue
            if not verse and not title and ln.lstrip("'‘’\" ").startswith('(') and ln.rstrip().endswith(')') and not CLOSE.search(ln):
                title = ln.strip().lstrip("'‘’\" ")[1:-1].strip(); continue
            left, _, right = ln.partition('||')
            closing = bool(CLOSE.search(left))
            left = CLOSE.sub('', left).strip(); right = CLOSE.sub('', right).strip()
            if left: verse.append(left)
            if right: split.append(right)
            if closing: break
        else:
            log.append(f"- Nannool {num}: no closing verse number found in source; check the text.")
        ad, iy = NAN_IYALS[sec]
        if num in NAN_FIX: verse, split = NAN_FIX[num]
        canon.append({'num': num, 'ad': ad, 'iyal': iy, 'ii': sec + 1, 'title': title, 'text': '\n'.join(verse), 'split': '\n'.join(split), 'n': norm('\n'.join(verse))})
    def rnorm(r):
        return norm('\n'.join(CLOSE.sub('', ln.partition('||')[0]) for ln in r['sutra_text'].splitlines()))
    by_n = collections.defaultdict(list)
    for i, c in enumerate(canon): by_n[c['n']].append(i)
    claimed = collections.defaultdict(list); unmatched = []
    for r in recs:
        n = rnorm(r); rn = num_of(r['sutra_num']); how = 'exact'
        cand = by_n.get(n, [])
        if not cand and n:
            cand = [i for i, c in enumerate(canon) if len(n) >= 12 and (n in c['n'] or c['n'] in n)]; how = 'partial'
        if not cand and n:
            best = max(range(len(canon)), key=lambda i: difflib.SequenceMatcher(None, n, canon[i]['n']).ratio())
            if difflib.SequenceMatcher(None, n, canon[best]['n']).ratio() > 0.6: cand = [best]; how = 'fuzzy'
        if not cand: unmatched.append(r); continue
        i = max(cand, key=lambda i: (canon[i]['num'] == rn, not claimed[i], -i))
        claimed[i].append((r, how))
    out = []
    for i, c in enumerate(canon):
        rec = {'id': f"nan-{c['num']}", 'book': 'Nannool', 'adhikaram': c['ad'], 'iyal': c['iyal'], 'iyal_en': IYAL_EN[c['iyal']], 'iyal_no': c['ii'], 'sutra_num': c['num'], 'sutra_text': c['text']}
        if c['split']: rec['sutra_text_split'] = c['split']
        if c['title']: rec['source_title'] = c['title']
        g = claimed.get(i, []); review = []
        if not g:
            rec.update(take({})); rec['level'] = ''; review.append('no_enrichment')
        else:
            rec.update(merge([x[0] for x in g]))
            if len(g) > 1: review.append('merged_records')
            if any(x[1] != 'exact' for x in g): review.append('loose_text_match')
        if not c['text']: review.append('empty_source_text')
        if review: rec['review'] = review
        out.append(rec)
    return out, unmatched

def main():
    if not os.path.exists(RAW):
        shutil.copyfile(OUT, RAW)
    raw = json.load(open(RAW, encoding='utf-8'))['sutras']
    log = []
    tol, um1 = build_tol([r for r in raw if r['book'] == 'Tolkappiyam'], log)
    nan, um2 = build_nan([r for r in raw if r['book'] == 'Nannool'], log)
    extra = json.load(open(EXTRA, encoding='utf-8'))['sutras'] if os.path.exists(EXTRA) else []
    allr = extra + nan + tol
    PATCH = os.path.join(BASE, 'local_admin/grammar_patch.json')
    if os.path.exists(PATCH):
        patch = json.load(open(PATCH, encoding='utf-8'))
        for r in allr:
            if r['id'] in patch:
                r.update(patch[r['id']]); r['review'] = [f for f in r.get('review', []) if f != 'no_enrichment'] + ['hand_written']
    ids = collections.Counter(r['id'] for r in allr)
    for i, r in enumerate(allr): r['order'] = i + 1
    json.dump({'version': 2, 'sutras': allr}, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False)
    flag = collections.Counter(f for r in allr for f in r.get('review', []))
    with open(REPORT, 'w', encoding='utf-8') as f:
        f.write('# grammar.json rebuild report\n\n')
        f.write(f"- Input (AI export): {len(raw)} records\n- Output: {len(allr)} sutras (hand-added: {len(extra)}, Nannool: {len(nan)}, Tolkappiyam: {len(tol)})\n")
        f.write(f"- Duplicate ids: {[k for k, v in ids.items() if v > 1]}\n- Review flags: {dict(flag)}\n\n## Per iyal\n\n")
        c = collections.Counter((r['book'], r['adhikaram'], r['iyal']) for r in allr)
        for k, v in c.items(): f.write(f"- {k[0]} / {k[1]} / {k[2]}: {v}\n")
        f.write('\n## Source notes\n\n' + '\n'.join(log) + '\n\n## Sutras with no explanation yet\n\n')
        for r in allr:
            if 'no_enrichment' in r.get('review', []): f.write(f"- {r['id']}: {r['sutra_text'][:70].replace(chr(10), ' / ')}\n")
        f.write('\n## Merged (AI export had split one sutra into several records)\n\n')
        for r in allr:
            if 'merged_records' in r.get('review', []): f.write(f"- {r['id']}\n")
        f.write('\n## Loose text matches (AI text differed from source; source text kept)\n\n')
        for r in allr:
            if 'loose_text_match' in r.get('review', []): f.write(f"- {r['id']}\n")
        f.write('\n## AI records that matched nothing in the source (dropped)\n\n')
        for r in um1 + um2: f.write(f"- {r['book']} {r['iyal']} {r['sutra_num']}: {r['sutra_text'][:80].replace(chr(10), ' / ')}\n")
    print(open(REPORT, encoding='utf-8').read()[:6000])

if __name__ == '__main__':
    main()
