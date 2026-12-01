"""Deterministic parse of the source texts into canonical sutras (no AI).
Tolkappiyam: a sutra ends on a line that ends with its number.
Nannool: sutras follow a 'நூற்பா: N' marker."""
import re, os, json, unicodedata
BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
TOL = os.path.join(BASE, 'books_unicode/Grammar/01_Tolkappiyam_Unicode.txt')
NAN = os.path.join(BASE, 'books_unicode/Grammar/04_Nannool_Unicode.txt')

TOL_ORDER = [
 ('Ezhuthadhikaram','எழுத்ததிகாரம்',['நூல் மரபு','மொழி மரபு','பிறப்பியல்','புணரியல்','தொகை மரபு','உருபியல்','உயிர் மயங்கியல்','புள்ளி மயங்கியல்','குற்றியலுகரப் புணரியல்']),
 ('Solladhikaram','சொல்லதிகாரம்',['கிளவியாக்கம்','வேற்றுமையியல்','வேற்றுமை மயங்கியல்','விளி மரபு','பெயரியல்','வினையியல்','இடையியல்','உரியியல்','எச்சவியல்']),
 ('Poruladhikaram','பொருளதிகாரம்',['அகத்திணையியல்','புறத்திணையியல்','களவியல்','கற்பியல்','பொருளியல்','மெய்ப்பாட்டியல்','உவமயியல்','செய்யுளியல்','மரபியல்']),
]
def norm(s):
    """Tamil letters only, for matching."""
    return ''.join(ch for ch in unicodedata.normalize('NFC', s) if '஀' <= ch <= '௿' and not ('௦' <= ch <= '௯'))

END = re.compile(r'^(.*?)(?:[\s\u2060\u00a0]+|(?<=\.))(\d+)\s*$')
PRE = ('தொல்காப்பிய', '→', '←', 'மொழிபெயர்ப்பு', 'வழிமாற்று')
def parse_tol():
    txt = open(TOL, encoding='utf-8').read()
    parts = re.split(r'^=== (.*?) ===$', txt, flags=re.M)
    out = {}
    for i in range(1, len(parts), 2):
        name = parts[i].split('/')[-1].strip()
        if name == 'உவமவியல்': continue
        buf, sutras = [], []
        for ln in parts[i+1].splitlines():
            ln = ln.strip()
            if not ln: continue
            m = END.match(ln)
            if m and norm(m.group(1)):
                buf.append(m.group(1).strip())
                sutras.append([int(m.group(2)), buf]); buf = []
            else:
                buf.append(ln)
        if sutras:
            first = sutras[0][1]
            cut = -1
            for k, ln in enumerate(first[:-1][:8]):
                if any(p in ln for p in PRE) or norm(ln).endswith(norm('அதிகாரம்')) or re.match(r'^\s*\d', ln) or '/' in ln:
                    cut = k
            del first[:cut + 1]
        out[name] = [(n, '\n'.join(b)) for n, b in sutras]
        out[name + '::tail'] = buf
    return out

def parse_nan():
    lines = open(NAN, encoding='utf-8').read().splitlines()
    marks = [(i, int(re.search(r'\d+', l).group())) for i, l in enumerate(lines) if l.startswith('நூற்பா')]
    return lines, marks

if __name__ == '__main__':
    t = parse_tol(); tot = 0
    for ad, adta, iyals in TOL_ORDER:
        for iy in iyals:
            s = t.get(iy, [])
            nums = [n for n, _ in s]
            ok = nums == list(range(1, len(nums)+1))
            tot += len(s)
            print(ad[:5], iy, len(s), 'seq-ok' if ok else f'SEQ? {nums[:3]}..{nums[-3:]} gaps={sorted(set(range(1,max(nums)+1))-set(nums))[:8]} dups={len(nums)-len(set(nums))}', '| first:', s[0][1].replace('\n',' / ')[:60] if s else '', '| tail:', len(t.get(iy+'::tail', [])))
    print('TOL total', tot)
    lines, marks = parse_nan()
    nums = [n for _, n in marks]
    print('NAN marks', len(marks), nums[0], nums[-1], 'missing', sorted(set(range(56,463))-set(nums)), 'dups', [n for n in set(nums) if nums.count(n)>1])
