import json, os, sys, collections, difflib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from grammar_canon import *
SRC = os.path.join(BASE, 'web/public/grammar/grammar.json')
def load(): return json.load(open(SRC, encoding='utf-8'))['sutras']
def tol_align(recs, verbose=True):
    t = parse_tol()
    canon = []  # (ad, iyal, num, text, norm)
    for ad, _, iyals in TOL_ORDER:
        for iy in iyals:
            for n, tx in t[iy]: canon.append([ad, iy, n, tx, norm(tx)])
    stream = ''; starts = []
    for c in canon: starts.append(len(stream)); stream += c[4] + '|'
    import bisect
    by_iyal = collections.defaultdict(list)
    for i, c in enumerate(canon): by_iyal[c[1]].append(i)
    res = []
    for r in recs:
        n = norm(r['sutra_text'])
        lab = r['iyal'].split('/')[-1].strip()
        hit = None
        if lab in by_iyal:
            a, b = by_iyal[lab][0], by_iyal[lab][-1]
            lo, hi = starts[a], starts[b] + len(canon[b][4])
            p = stream.find(n, lo, hi)
            if p >= 0: hit = p
        if hit is None:
            p = stream.find(n)
            if p >= 0: hit = p
        how = 'exact'
        if hit is None:
            for k in (40, 25):
                if len(n) >= k:
                    p = stream.find(n[:k])
                    if p < 0:
                        q = stream.find(n[-k:]); p = q - (len(n) - k) if q >= 0 else -1
                    if p >= 0: hit = max(p, 0); how = 'partial'; break
        if hit is None:
            cands = by_iyal.get(lab) or range(len(canon))
            best = max(cands, key=lambda i: difflib.SequenceMatcher(None, n, canon[i][4]).ratio())
            ratio = difflib.SequenceMatcher(None, n, canon[best][4]).ratio()
            if ratio > 0.6: res.append((best, 0, 'fuzzy%.2f' % ratio)); continue
            res.append((None, 0, 'none')); continue
        i = bisect.bisect_right(starts, hit) - 1
        res.append((i, hit - starts[i], how))
    return canon, res
if __name__ == '__main__':
    d = load(); tol = [r for r in d if r['book'] == 'Tolkappiyam']
    canon, res = tol_align(tol)
    print(collections.Counter(h.rstrip('0123456789.') for _, _, h in res))
    cover = collections.defaultdict(list)
    for k, (i, off, h) in enumerate(res):
        if i is not None: cover[i].append((off, k))
    miss = [i for i in range(len(canon)) if i not in cover]
    multi = {i: v for i, v in cover.items() if len(v) > 1}
    print('canon', len(canon), 'records', len(tol), 'canon uncovered', len(miss), 'canon multi', len(multi))
    for i in miss[:40]: print('  MISSING', canon[i][1], canon[i][2], canon[i][3][:50].replace('\n', ' / '))
    for i, v in list(multi.items())[:25]:
        print('  MULTI', canon[i][1], canon[i][2], len(canon[i][4]), [(off, tol[k]['sutra_num'], len(norm(tol[k]['sutra_text']))) for off, k in sorted(v)])
    for k, (i, off, h) in enumerate(res):
        if i is None: print('  NOMATCH', tol[k]['iyal'], tol[k]['sutra_num'], tol[k]['sutra_text'][:60].replace('\n', ' / '))
