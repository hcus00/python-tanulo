#!/usr/bin/env python3
"""Tartalmi ellenőrzés a tananyaghoz (a build.py az alapvető hibákat már fogja; ez a stílusra és a következetességre figyel).

    python3 tools/lektor.py            # minden ellenőrzés, a találatok listája
    python3 tools/lektor.py --strict   # hibakóddal lép ki, ha van „H” (hiba) szintű találat (a CI-hoz)

Szintek: H = hiba (javítandó), F = figyelmeztetés (valószínűleg javítandó), I = információ (tájékoztató).
Csak a Python 3 standard könyvtárát használja.
"""
import ast, difflib, html.parser, os, re, sys
from collections import Counter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build

DIRS = ['9', '10', '11', 'emelt']
FOUND = []


def rep(level, where, msg):
    FOUND.append((level, where, msg))


class Tags(html.parser.HTMLParser):
    """Kiegyensúlyozatlan HTML-címkék keresése a szövegekben."""
    VOID = ('br', 'hr', 'img')

    def __init__(self):
        super().__init__()
        self.stack, self.errs = [], []

    def handle_starttag(self, tag, attrs):
        if tag not in self.VOID: self.stack.append(tag)

    def handle_endtag(self, tag):
        if tag in self.VOID: return
        if not self.stack or self.stack[-1] != tag:
            self.errs.append('felesleges vagy rossz sorrendű </%s>' % tag)
            if tag in self.stack: self.stack = self.stack[:len(self.stack) - self.stack[::-1].index(tag) - 1]
        else:
            self.stack.pop()


def tag_errors(text):
    p = Tags()
    try:
        p.feed(text); p.close()
    except Exception as e:
        return ['értelmezhetetlen HTML: %s' % e]
    return p.errs + ['lezáratlan <%s>' % t for t in p.stack]


def plain(text):
    """A szöveg címkék és kód nélkül (a prózai ellenőrzésekhez); a kód helyén „§” áll."""
    t = re.sub(r'<(code|pre)[^>]*>.*?</\1>', '§', text, flags=re.S)
    t = re.sub(r'</?(br|li|ul|ol|p|table|tr|td|th|div)[^>]*>', '\n', t)
    t = re.sub(r'</?[a-zA-Z][a-zA-Z0-9]*(\s[^>]*)?>', '', t)
    return re.sub(r'&(lt|gt|amp|nbsp);', '§', t)


def prose_checks(where, text, quotes=True):
    p = plain(text)
    flat = re.sub(r'\s*\n\s*', ' ', p)
    m = re.search(r'.{0,12}\S  +\S.{0,12}', flat)
    if m and '|' not in flat:
        rep('F', where, 'dupla szóköz a szövegben: %r' % m.group(0))
    m = re.search(r'\S\s[,;:!?](?=\s|$)', flat)
    if m:
        rep('F', where, 'szóköz van a központozás előtt: %r' % flat[max(0, m.start() - 15):m.end() + 5])
    m = re.search(r'\b(\w{2,})\s+\1\b', flat, re.I)
    if m and m.group(1) != '§' and m.group(1).lower() != 'az':
        rep('F', where, 'szóismétlés: %r' % m.group(0))
    m = re.search(r'(?<![=\w])"[^"\n]{1,60}"(?!\w)', flat)
    if m and quotes:
        rep('F', where, 'egyenes idézőjel a szövegben (magyar: „…”): %r' % m.group(0))
    for s in re.split(r'(?<=[.!?])\s+|\n', p):
        n = len(s.split())
        if n > 50:
            rep('I', where, 'nagyon hosszú mondat (%d szó): %r…' % (n, s[:60].strip()))


def code_checks(where, code, kind='kód'):
    if 'lambda' in code:
        rep('H', where, 'lambda a kódban (a tananyagban nincs lambda)')
    if re.search(r'\t', code):
        rep('F', where, 'tabulátor a kódban')
    try:
        tree = ast.parse(code)
    except SyntaxError:
        return None
    return tree


def runnable(code):
    """Mint a runner.js `runnable` függvénye: a pszeudokód, hibaüzenet, mintakimenet nem Python."""
    return not re.search(r'^(START|\d\.|Be:|Ki:|Algoritmus|Eljárás|Függvény|Ciklus |Elágazás|\w*Error:|Mintakimenet|>>>|Traceback)', code, re.M) and not re.search(r'^\.\.\.|\.\.\.$', code, re.M)


def run():
    qs = []           # (hely, kérdés)
    jo = Counter()    # a jó válasz sorszáma a tesztkérdéseknél
    per = {}
    longest = [0, 0]
    notip = 0
    nkod = 0
    nteszt = 0
    for g in DIRS:
        d = os.path.join(build.SRC, g)
        for fn in sorted(os.listdir(d)):
            if not fn.endswith('.txt'): continue
            wf = '%s/%s' % (g, fn)
            raw = open(os.path.join(d, fn), encoding='utf-8').read()
            if 'lambda' in raw:
                rep('H', wf, 'a „lambda” szó szerepel a forrásban')
            title, secs, tasks = build.parse_topic(raw, wf)
            prose_checks(wf + ' (cím)', title)
            for s in secs:
                w = '%s › %s' % (wf, s[0])
                for e in tag_errors(s[1]): rep('H', w, e)
                prose_checks(w, s[1])
                code = s[2] if len(s) > 2 else ''
                if code:
                    tree = code_checks(w + ' (kódblokk)', code)
                    if tree is None and runnable(code):
                        try:
                            ast.parse(code)
                        except SyntaxError as e:
                            lv = 'I' if re.search(r'hib|szintaktik|váz|rossz|nem működ', s[0] + ' ' + s[1], re.I) else 'H'
                            rep(lv, w + ' (kódblokk)', 'szintaktikai hiba a kódpéldában (%s, %s. sor)%s' % (e.msg, e.lineno, ' – a szakasz hibáról szól, valószínűleg szándékos' if lv == 'I' else ''))
                if len(re.sub(r'<[^>]+>', '', s[1])) > 1800:
                    rep('I', w, 'hosszú szakasz (%d karakter): érdemes lehet kettébontani' % len(re.sub(r'<[^>]+>', '', s[1])))
            for i, (kind, f) in enumerate(tasks):
                w = '%s › %d. feladat (%s)' % (wf, i + 1, kind)
                for key in ('kerdes', 'magyarazat', 'segitseg'):
                    v = f.get(key)
                    for x in ([v] if isinstance(v, str) else v or []):
                        for e in tag_errors(x): rep('H', w + ' / ' + key, e)
                        prose_checks(w + ' / ' + key, x, False)
                if 'kerdes' in f:
                    extra = ' '.join(str(f.get(k, '')) for k in ('kod', 'abra', 'elfogad', 'valaszok', 'kezdokod', 'sor', 'valtozok'))
                    ans = ' '.join(f['elfogad']) if 'elfogad' in f else f['valaszok'][int(f['jo'])] if 'valaszok' in f and 'jo' in f else f.get('megoldas', '')
                    qs.append((w, f['kerdes'] + ' ' + extra, ans))
                if kind in ('teszt', 'abrakod'):
                    nteszt += 1
                    ans = f['valaszok']
                    for a in ans:
                        for e in tag_errors(a): rep('H', w + ' / válasz', e)
                    j = int(f['jo'])
                    jo[j] += 1
                    per.setdefault(wf, Counter())[j] += 1
                    if len(ans) > 1 and len(set(len(a) for a in ans)) > 1:
                        longest[1] += 1
                        if len(ans[j]) == max(len(a) for a in ans): longest[0] += 1
                    if len(set(a.strip() for a in ans)) != len(ans):
                        rep('H', w, 'két válaszlehetőség egyforma')
                    if not f.get('magyarazat'):
                        rep('I', w, 'nincs magyarázat a tesztkérdéshez')
                if kind in ('kod', 'hiba'):
                    nkod += 1
                    for key in ('megoldas', 'kezdokod'):
                        code_checks(w + ' / ' + key, f[key])
                    if not f.get('segitseg'): notip += 1
                if kind == 'mikiir':
                    code_checks(w, f['kod'])
                if kind == 'sorrend':
                    code_checks(w, f['sorok'])
    # közel azonos kérdések
    seen = []
    for w, q, ans in qs:
        n = re.sub(r'\W+', ' ', plain(q).lower()).strip()
        if len(n) < 40: continue
        for w2, n2, a2 in seen:
            if a2 != ans or abs(len(n) - len(n2)) > 12 or re.search(r'ismetl|alapok-ismetl', w): continue   # az ismétlő fejezetek szándékosan újra feltesznek kérdéseket
            if difflib.SequenceMatcher(None, n, n2).ratio() >= 0.92:
                rep('F', w, 'majdnem azonos kérdés (és azonos válasz), mint itt: %s' % w2)
                break
        seen.append((w, n, ans))
    tot = sum(jo.values())
    if tot:
        rep('I', 'tesztkérdések', 'a jó válasz helye: ' + ', '.join('%d. = %d%%' % (k + 1, round(100 * v / tot)) for k, v in sorted(jo.items())) + ' (%d kérdés)' % tot)
        # (az oldal a válaszlehetőségek sorrendjét megjelenítéskor összekeveri, ezért ez csak tájékoztató)
        for wf, c in per.items():
            n = sum(c.values())
            if n >= 6 and max(c.values()) / n > 0.7:
                rep('I', wf, 'a forrásban a jó válasz a(z) %d. helyen van a tesztkérdések %d%%-ában (%d kérdésből; a megjelenítés keveri)' % (c.most_common(1)[0][0] + 1, round(100 * max(c.values()) / n), n))
    if longest[1]:
        r = longest[0] / longest[1]
        rep('F' if r > 0.7 else 'I', 'tesztkérdések', 'a jó válasz a leghosszabb a kérdések %d%%-ában (a tanulók ebből sejthetik)' % round(100 * r))
    rep('I', 'kódolós feladatok', '%d kódolós/hibakereső feladat, ebből %d-nál nincs szerzői tipp (a lépcsőzetes tippnél a szerkezeti és a megoldás-részlet szint így is megvan)' % (nkod, notip))


def level_key(x):
    return 'HFI'.index(x[0])


def main():
    run()
    FOUND.sort(key=level_key)
    c = Counter(x[0] for x in FOUND)
    for lv, w, m in FOUND:
        print('%s  %s: %s' % (lv, w, m))
    print('\nÖsszesen: %d hiba (H), %d figyelmeztetés (F), %d információ (I)' % (c['H'], c['F'], c['I']))
    return 1 if '--strict' in sys.argv and c['H'] else 0


if __name__ == '__main__':
    sys.exit(main())
