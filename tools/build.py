#!/usr/bin/env python3
"""A tananyag forrásfájljaiból (tananyag/) elkészíti a js/data/*.js fájlokat.

Használat (a projekt gyökeréből):
    python3 tools/build.py            # legenerálja a js/data/*.js fájlokat
    python3 tools/build.py --check    # csak ellenőriz: a generált fájlok egyeznek-e a meglévőkkel
    python3 tools/build.py --no-cache # a gyorsítótár nélkül (minden mintamegoldást újra lefuttat)

A mintamegoldások futtatásának eredménye a tools/.build-cache.json fájlba kerül (nincs a tárolóban), így egy
újabb build csak a megváltozott feladatok programjait futtatja le. A futtatások több szálon, párhuzamosan mennek.

Csak Python 3 kell hozzá, külső csomag nem. A kódolós feladatok elvárt kimenetét, a nyomkövetési
táblázatok celláit és a „Mit ír ki?” feladatok válaszát a szkript a megoldás valódi lefuttatásával számolja.
A forrásfájlok formátumát a README.md írja le.
"""
import ast, concurrent.futures, contextlib, difflib, hashlib, io, json, os, re, subprocess, sys, tempfile, threading

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'tananyag')
OUT = os.path.join(ROOT, 'js', 'data')

MIKIIR_Q = 'Mit ír ki a program? (A kimenetet írd be.)'
TRACE_COL = 'Állapot'


class BuildError(Exception):
    pass


def pmap(fn, items):
    """fn alkalmazása az elemekre párhuzamosan, a sorrend megmarad (a munka nagy része külön Python-folyamatban fut)."""
    items = list(items)
    if len(items) < 2:
        return [fn(x) for x in items]
    with concurrent.futures.ThreadPoolExecutor(max_workers=min(16, (os.cpu_count() or 2) * 2)) as ex:
        return list(ex.map(fn, items))


# ======================= a futtatások gyorsítótára =======================
# kulcs: a futtatás minden bemenete (kód, stdin, seed, időkorlát, fájlok, a Python verziója) -> [stdout vagy None, stderr, írt fájlok]
CACHE_PATH = os.path.join(ROOT, 'tools', '.build-cache.json')
CACHE_VER = 1
_cache, _used, _cache_lock = {}, {}, threading.Lock()
_stdout_lock = threading.Lock()   # a contextlib.redirect_stdout az egész folyamatra hat
_gen_lock = threading.Lock()


def cache_load():
    global _cache
    try:
        with open(CACHE_PATH, encoding='utf-8') as fh:
            d = json.load(fh)
        _cache = d['runs'] if d.get('v') == CACHE_VER and d.get('py') == sys.version else {}
    except (OSError, ValueError, KeyError):
        _cache = {}


def cache_save(prune):
    """prune: csak az ebben a buildben használt bejegyzések maradnak meg (sikeres buildnél), így a fájl nem nő a végtelenségig."""
    try:
        with open(CACHE_PATH + '.tmp', 'w', encoding='utf-8') as fh:
            json.dump({'v': CACHE_VER, 'py': sys.version, 'runs': _used if prune else dict(_cache, **_used)}, fh, ensure_ascii=False, separators=(',', ':'))
        os.replace(CACHE_PATH + '.tmp', CACHE_PATH)
    except OSError:
        pass


# ======================= a forrásfájlok olvasása =======================

def parse_fields(lines, where):
    """YAML-szerű mezők: `kulcs: érték`, `kulcs: |` + behúzott sorok, `kulcs:` + `- elem` sorok.
    Az eredmény: {kulcs: str | [str]}"""
    f = {}
    i = 0
    n = len(lines)
    while i < n:
        ln = lines[i]
        if not ln.strip():
            i += 1
            continue
        m = re.match(r'^([a-z0-9_]+):(?: (.*))?$', ln)
        if not m:
            raise BuildError('%s: értelmezhetetlen sor: %r' % (where, ln))
        key, val = m.group(1), m.group(2)
        i += 1
        if val is not None and val.strip() == '|':
            blk = []
            while i < n and (lines[i] == '' or lines[i].startswith('  ')):
                blk.append(lines[i][2:])
                i += 1
            while blk and blk[-1] == '':
                blk.pop()
            f[key] = '\n'.join(blk)
        elif val is None:
            items = []
            while i < n and (lines[i] == '' or lines[i].startswith('-') or lines[i].startswith('  ')):
                if lines[i] == '':
                    i += 1
                    continue
                if not lines[i].startswith('-'):
                    raise BuildError('%s: a listaelem után behúzott sor csak „- |” blokkban lehet: %r' % (where, lines[i]))
                it = lines[i][1:].lstrip(' ') if lines[i] != '-' else ''
                i += 1
                if it.strip() == '|':
                    blk = []
                    while i < n and (lines[i] == '' or lines[i].startswith('    ')):
                        blk.append(lines[i][4:])
                        i += 1
                    while blk and blk[-1] == '':
                        blk.pop()
                    it = '\n'.join(blk)
                items.append(it)
            f[key] = items
        else:
            f[key] = val
    return f


def parse_topic(text, where):
    lines = text.replace('\r', '').split('\n')
    k = 0
    while k < len(lines) and not lines[k].strip():
        k += 1
    if k >= len(lines) or not lines[k].startswith('# '):
        raise BuildError('%s: az első sor „# Téma címe” legyen' % where)
    title = lines[k][2:].strip()
    k += 1
    sections, tasks = [], []
    cur = None          # (title, [lines])
    ctask = None        # (kind, [lines])
    fence = False
    for ln in lines[k:]:
        if ctask is not None:
            if ln.startswith('### '):
                tasks.append(ctask)
                ctask = (ln[4:].strip(), [])
            else:
                ctask[1].append(ln)
            continue
        if not fence and ln.startswith('### '):
            if cur: sections.append(cur)
            cur = None
            ctask = (ln[4:].strip(), [])
            continue
        if ln.startswith('```'):
            fence = not fence
        if not fence and ln.startswith('## '):
            if cur: sections.append(cur)
            cur = (ln[3:].strip(), [])
            continue
        if cur is not None:
            cur[1].append(ln)
        elif ln.strip():
            raise BuildError('%s: szakaszon kívüli sor: %r' % (where, ln))
    if cur: sections.append(cur)
    if ctask is not None: tasks.append(ctask)
    return title, [parse_section(s, where) for s in sections], [(kind, parse_fields(ls, where + ' / ' + kind)) for kind, ls in tasks]


def parse_section(sec, where):
    title, lines = sec
    text, code, diag, kul, hib = [], None, None, [], []
    i = 0
    while i < len(lines):
        ln = lines[i]
        if ln.startswith('```'):
            blk = []
            i += 1
            while i < len(lines) and not lines[i].startswith('```'):
                blk.append(lines[i])
                i += 1
            if code is not None:
                raise BuildError('%s: a(z) „%s” szakaszban két kódblokk van' % (where, title))
            code = '\n'.join(blk)
        elif ln.startswith('@abra '):
            diag = ln[6:].strip()
        elif ln.startswith('@kulcs '):
            kul.append(ln[7:].strip())
        elif ln.startswith('@hiba '):
            parts = [x.strip() for x in ln[6:].split(' | ')]
            if len(parts) != 3 or not all(parts):
                raise BuildError('%s: a(z) „%s” szakasz @hiba sora „hibaüzenet | emberi nyelven | javítás” alakú legyen: %r' % (where, title, ln))
            hib.append(parts)
        else:
            text.append(ln)
        i += 1
    s = '\n'.join(text).strip('\n')
    out = [title, s]
    if code is not None or diag is not None or kul or hib:
        out.append(code or '')
    if diag is not None or kul or hib:
        out.append(diag or '')
    if kul or hib:
        out.append({'k': kul, 'h': hib})
    return out


# ======================= Python-futtatás =======================

INPUT_PRE = (
    'import sys as _s\n'
    '_L = _s.stdin.read().split("\\n")[:-1]\n'
    '_i = [0]\n'
    'def input(p=""):\n'
    '    if _i[0] >= len(_L):\n'
    '        raise EOFError("nincs több bemenet")\n'
    '    v = _L[_i[0]]; _i[0] += 1\n'
    '    if _DISP:\n'
    '        _s.stdout.write(str(p) + v + "\\n")\n'
    '    return v\n'
)


def run_try(code, stdin, seed=None, timeout=2, disp=False, files=None, wr=None):
    """A megoldás futtatása. Az input() kérdése nem kerül a kimenetbe (disp=True: a kérdés és a beírt érték is, mint a konzolon).
    files: [[név, tartalom], ...]: a futtatás előtt létrejövő szövegfájlok (üres ideiglenes mappában fut a program)."""
    pre = 'import random\nrandom.seed(%d)\n' % seed if seed is not None else ''
    pre += '_DISP = %s\n' % disp + INPUT_PRE
    key = hashlib.sha256(json.dumps([pre + code, stdin, timeout, files or [], wr is not None], ensure_ascii=False).encode()).hexdigest()
    with _cache_lock:
        hit = _cache.get(key)
    if hit is not None:
        if wr is not None: wr.update(hit[2])
        with _cache_lock: _used[key] = hit
        return hit[0], hit[1]
    written = {}
    with tempfile.TemporaryDirectory() as tmp:
        for name, content in files or []:
            with open(os.path.join(tmp, name), 'w', encoding='utf-8', newline='\n') as fh:
                fh.write(content)
        try:
            r = subprocess.run([sys.executable, '-I', '-c', pre + code], input=stdin + '\n', cwd=tmp,
                               capture_output=True, text=True, timeout=timeout, encoding='utf-8',
                               env=dict(os.environ, PYTHONIOENCODING='utf-8', PYTHONUTF8='1'))
        except subprocess.TimeoutExpired:
            return None, 'timeout'
        if wr is not None:   # a program által létrehozott szövegfájlok (a bemeneti fájlok nélkül)
            ins = {n for n, c in files or []}
            for n in sorted(os.listdir(tmp)):
                if n not in ins and os.path.isfile(os.path.join(tmp, n)):
                    with open(os.path.join(tmp, n), encoding='utf-8', newline='') as fh:
                        written[n] = fh.read()
            wr.update(written)
    res = [(r.stdout if r.returncode == 0 else None), r.stderr, written]
    with _cache_lock:
        _used[key] = res
    return res[0], res[1]


def turtle_module():
    """A böngészős turtle modul Python-kódja (js/turtle.js, PY_TURTLE), hogy a build is le tudja futtatni a rajzoló programokat."""
    s = open(os.path.join(ROOT, 'js', 'turtle.js'), encoding='utf-8').read()
    a = s.index('String.raw`') + len('String.raw`')
    return 'class _Stop(Exception):\n    pass\n' + s[a:s.index('`;', a)] + '\n'


def run_turtle(code, where):
    """Egy teknőcös program futtatása: a rajz {bg, ops} alakban (a koordináták egy tizedesre kerekítve)."""
    mark = '@@TUR@@'
    out = run_sol(turtle_module() + code + '\nprint(%r + _tur_dump())\n' % mark, '')
    if mark not in out:
        raise BuildError('%s: a rajzoló program nem futott le' % where)
    js = out[out.rindex(mark) + len(mark):].strip()
    if not js:
        return None
    d = json.loads(js)
    def r1(v): return round(v, 1) if isinstance(v, float) else [r1(x) for x in v] if isinstance(v, list) else v
    d['ops'] = [r1(o) for o in d['ops']]
    return d


def run_sol(code, stdin, seed=None, disp=False, files=None, wr=None):
    out, err = run_try(code, stdin, seed, 5, disp, files, wr)
    if out is None:
        raise BuildError('a megoldás hibás:\n%s\n--- bemenet: %r\n%s' % (code, stdin, err))
    return out


def norm(o):
    L = [x.rstrip() for x in o.replace('\r', '').split('\n')]
    while L and L[-1] == '':
        L.pop()
    return '\n'.join(L)


def apply_pre(code, pre):
    if not pre:
        return code
    return pre + '\n' + '\n'.join(code.split('\n')[len(pre.split('\n')):])


def parse_files(items, where):
    """`név.txt || tartalom` (a \\n sortörés) vagy `név.txt=tartalom` -> [[név, tartalom], ...]"""
    F = []
    for it in items:
        m = re.match(r'^([\w.-]+)\s*(?:\|\||=)\s*(.*)$', it, re.S)
        if not m:
            raise BuildError('%s: a fájl „név.txt || tartalom” alakú legyen: %r' % (where, it))
        c = m.group(2).replace('\\n', '\n')
        F.append([m.group(1), c if c.endswith('\n') or c == '' else c + '\n'])
    return F


def parse_tests(items, where):
    """`- stdin || pre: adatsorok || seed: 3` (a \\n sortörés)"""
    T = []
    for it in items:
        parts = re.split(r'\s*\|\|\s*', it) if '||' in it else [it]
        t = {'i': parts[0].replace('\\n', '\n')}
        for p in parts[1:]:
            m = re.match(r'^(pre|seed|files|gen):\s*(.*)$', p)
            if not m:
                raise BuildError('%s: ismeretlen tesztmező: %r' % (where, p))
            if m.group(1) == 'pre':
                t['pre'] = m.group(2).replace('\\n', '\n')
            elif m.group(1) == 'files':
                t['files'] = parse_files(re.split(r'\s*;;\s*', m.group(2)), where)
            elif m.group(1) == 'gen':
                t['gen'] = int(m.group(2))
            else:
                t['seed'] = int(m.group(2))
        T.append(t)
    return T


def make_ts(sol, tests, files=None):
    ts = []
    for t in tests:
        pre, seed = t.get('pre'), t.get('seed')
        fl = t.get('files') or files
        out = norm(run_sol(apply_pre(sol, pre), t['i'], seed, False, fl))
        e = [t['i'], out]
        if pre or seed is not None or fl:
            e.append(pre or '')
        if seed is not None or fl:
            e.append(seed)
        if fl:
            e.append(fl)
        ts.append(e)
    return ts


def rp(v):
    if isinstance(v, str): return '"' + v + '"'
    if isinstance(v, list): return '[' + ', '.join(rp(x) for x in v) + ']'
    return str(v)


def trace_loop(code, at, where):
    """A nyomkövetési táblázat ciklusa. Ha a megadott sor egy for / while ciklus feje, az a ciklus; ha a ciklus belsejében van,
    a legbelső, azt tartalmazó ciklus. Vissza: (a ciklusfej sora, a ciklus utolsó sora)."""
    tree = ast.parse(code)
    loops = [n for n in ast.walk(tree) if isinstance(n, (ast.For, ast.While))]
    head = [n for n in loops if n.lineno == at]
    inside = [n for n in loops if n.lineno < at <= n.end_lineno]
    if head: n = head[0]
    elif inside: n = max(inside, key=lambda x: x.lineno)
    else: raise BuildError('%s: a „sor” (%d.) nincs ciklusban, a nyomkövetési táblázat ciklus futásaihoz kötődik' % (where, at))
    for m in ast.walk(n):
        if isinstance(m, ast.Break) and any(m in ast.walk(c) for c in n.body) and not any(isinstance(o, (ast.For, ast.While)) and o is not n and m in ast.walk(o) for o in ast.walk(n)):
            raise BuildError('%s: a ciklusban break van, ezért a „ciklus utáni állapot” nem követhető egyértelműen' % where)
    return n.lineno, n.end_lineno


def trace_rows(code, head, names):
    """A ciklusfej minden elérésekor a változók értéke: az első a kezdőállapot (a ciklus előtt), a többi sorban az 1., 2., ...
    lefutás utáni állapot. Amelyik változó még nem létezik (például a for ciklus változója), azt „–” jelzi."""
    rows = []

    def tracer(frame, ev, arg):
        if frame.f_code.co_filename != '<tr>': return None
        if ev == 'line' and frame.f_lineno == head:
            rows.append([rp(frame.f_globals[v]) if v in frame.f_globals else '–' for v in names])
        return tracer
    g = {'__name__': 'tr'}
    sys.settrace(tracer)
    try:
        exec(compile(code, '<tr>', 'exec'), g)
    finally:
        sys.settrace(None)
    return rows


# ======================= feladatok =======================

def need(f, keys, where):
    for k in keys:
        if k not in f:
            raise BuildError('%s: hiányzik a(z) „%s” mező' % (where, k))


def as_int(v, where):
    try:
        return int(v)
    except Exception:
        raise BuildError('%s: számot vártam, ez van: %r' % (where, v))


# ======================= lépcsőzetes tippek (kódolós és hibakereső feladatokhoz) =======================

def hint_structure(sol):
    """A mintamegoldás szerkezeti összefoglalója (mit tartalmaz, a megoldás elárulása nélkül)."""
    tree = ast.parse(sol)
    cnt = {'in': 0, 'for': 0, 'while': 0, 'if': 0, 'def': 0, 'print': 0, 'open': 0, 'ret': 0}
    mods = []
    for n in ast.walk(tree):
        if isinstance(n, ast.For): cnt['for'] += 1
        elif isinstance(n, ast.While): cnt['while'] += 1
        elif isinstance(n, ast.If): cnt['if'] += 1
        elif isinstance(n, ast.FunctionDef): cnt['def'] += 1
        elif isinstance(n, ast.Return): cnt['ret'] += 1
        elif isinstance(n, (ast.Import, ast.ImportFrom)):
            mods += [a.name for a in n.names] if isinstance(n, ast.Import) else [n.module or '']
        elif isinstance(n, ast.Call) and isinstance(n.func, ast.Name):
            nm = n.func.id
            if nm == 'input': cnt['in'] += 1
            elif nm == 'print': cnt['print'] += 1
            elif nm == 'open': cnt['open'] += 1
    lines = [l for l in sol.split('\n') if l.strip() and not l.strip().startswith('#')]
    parts = []
    for k, label in (('in', 'beolvasás (input)'), ('open', 'fájlmegnyitás (open)'), ('for', 'for ciklus'), ('while', 'while ciklus'),
                     ('if', 'elágazás (if)'), ('def', 'függvény (def)'), ('ret', 'return'), ('print', 'kiírás (print)')):
        if cnt[k]: parts.append('%d %s' % (cnt[k], label))
    if mods: parts.append('import: ' + ', '.join(sorted(set(mods))))
    return 'A mintamegoldás kb. %d soros, és ezek szerepelnek benne: %s.' % (len(lines), ', '.join(parts) if parts else 'csak egyszerű értékadások és számítások')


def hint_beginning(sol):
    """A mintamegoldás első fele (utasításhatáron vágva), a végén „…” sorral."""
    lines = sol.split('\n')
    half = (len(lines) + 1) // 2
    cuts = [n.end_lineno for n in ast.walk(ast.parse(sol)) if isinstance(n, ast.stmt) and n.end_lineno <= half]
    cut = max(cuts) if cuts else 0
    if cut <= 0 or cut >= len(lines): return None
    return '\n'.join(lines[:cut]) + '\n…'


def hint_bug(bad_code, sol):
    """Hibakereső: a hibás sorok helye, és a javított sorok."""
    a, b = bad_code.split('\n'), sol.split('\n')
    loc, fix = [], []
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if tag == 'equal': continue
        if i1 == i2: loc.append('a(z) %d. sor előtt hiányzik valami' % (i1 + 1))
        elif i2 - i1 == 1: loc.append('a(z) %d. sor' % (i1 + 1))
        else: loc.append('a(z) %d–%d. sor' % (i1 + 1, i2))
        fix.append('\n'.join(b[j1:j2]) if j2 > j1 else '(ezeket a sorokat el kell hagyni)')
    if not loc: return None, None
    return 'A hiba helye: ' + ' és '.join(loc) + '.', '\n'.join(fix)


def make_hints(kind, f, sol):
    """Tippek listája: [típus, szöveg]. t = szerzői tipp, s = szerkezet, l = a hiba helye (ezek ingyenesek),
    b = a megoldás eleje / a javított sor (ettől nem jár az „elsőre” bónusz). A teljes megoldás az utolsó szint (m)."""
    hs = []
    h = f.get('segitseg')
    for x in (h if isinstance(h, list) else [h] if h else []):
        hs.append(['t', x])
    hs.append(['s', hint_structure(sol)])
    if kind == 'hiba':
        loc, fix = hint_bug(f['kezdokod'], sol)
        if loc:
            hs.append(['l', loc])
            hs.append(['b', fix])
    else:
        b = hint_beginning(sol) if len([l for l in sol.split('\n') if l.strip()]) >= 4 else None
        if b: hs.append(['b', b])
    return hs


def build_task(kind, f, where):
    t = {}

    def copy(src, dst):
        if src in f: t[dst] = f[src]

    if kind in ('teszt', 'abrakod'):
        need(f, ['kerdes', 'valaszok', 'jo'], where)
        copy('kerdes', 'q'); copy('abra', 'g'); copy('kod', 'c')
        t['o'] = f['valaszok']; t['a'] = as_int(f['jo'], where); copy('magyarazat', 'e')
        if not 0 <= t['a'] < len(t['o']):
            raise BuildError('%s: a „jo” érték nincs a válaszok között' % where)
        if kind == 'abrakod':
            if 'abra' not in f: raise BuildError('%s: az ábra–kód feladathoz kell „abra”' % where)
            t['oc'] = 1
    elif kind == 'beiros':
        need(f, ['kerdes', 'elfogad'], where)
        copy('kerdes', 'q'); copy('abra', 'g'); copy('kod', 'c'); t['i'] = f['elfogad']; copy('segitseg', 'h')
    elif kind == 'rajz':
        # teknőcös rajzfeladat: a mintamegoldás rajzát (a műveletek listáját) a build számolja ki, a böngésző a diák rajzát
        # képpontonként hasonlítja hozzá (js/turtle.js: turCompare)
        need(f, ['kerdes', 'kezdokod', 'megoldas'], where)
        sol = f['megoldas']
        dr = run_turtle(sol, where)
        if not dr or not dr.get('ops'):
            raise BuildError('%s: a rajzfeladat mintamegoldása nem rajzol semmit' % where)
        copy('kerdes', 'q'); t['k'] = 1; t['st'] = f['kezdokod'] + '\n'; t['m'] = sol; t['dr'] = dr; t['hs'] = make_hints('kod', f, sol)
        if isinstance(f.get('segitseg'), str): t['h'] = f['segitseg']
        if str(f.get('fofeladat', '')).strip() == 'igen': t['fo'] = 1
    elif kind in ('kod', 'hiba', 'fofeladat'):
        need(f, ['kerdes', 'kezdokod', 'megoldas', 'tesztek'], where)
        sol, tests = f['megoldas'], parse_tests(f['tesztek'], where)
        files = parse_files(f['fajlok'], where) if 'fajlok' in f else None
        ts = make_ts(sol, tests, files)
        if kind == 'hiba':
            fails = 0
            for tt in tests:
                fl = tt.get('files') or files
                want = norm(run_sol(apply_pre(sol, tt.get('pre')), tt['i'], tt.get('seed'), False, fl))
                got, _ = run_try(apply_pre(f['kezdokod'], tt.get('pre')), tt['i'], tt.get('seed'), 1, False, fl)
                if got is None or norm(got) != want: fails += 1
            if not fails:
                raise BuildError('%s: a hibás kód minden teszten átmegy, ez nem hibakereső feladat' % where)
        copy('kerdes', 'q'); copy('kod', 'c'); t['k'] = 1; t['st'] = f['kezdokod'] + '\n'; t['ts'] = ts; t['m'] = sol; t['hs'] = make_hints(kind, f, sol)
        if isinstance(f.get('segitseg'), str): t['h'] = f['segitseg']
        if files: t['fl'] = files
        if kind == 'hiba': t['bug'] = 1
        if kind == 'fofeladat': t['fo'] = 1   # témazáró főfeladat: a lecke végén külön kártyán, 40 XP
        if 'lepcso' in f:
            if not re.match(r'^[1-3]/[2-3]$', str(f['lepcso']).strip()):
                raise BuildError('%s: a „lepcso” értéke „2/3” alakú legyen (a lépcső sorszáma / a lépcsők száma)' % where)
            t['lp'] = str(f['lepcso']).strip()
    elif kind == 'sorrend':
        need(f, ['kerdes', 'sorok'], where)
        copy('kerdes', 'q'); copy('kod', 'c'); t['pz'] = f['sorok'].split('\n'); copy('segitseg', 'h')
        if 'fajlok' in f:
            t['fl'] = parse_files(f['fajlok'], where)
        if 'tesztek' in f:
            t['ts'] = make_ts(f['sorok'], parse_tests(f['tesztek'], where), t.get('fl'))
    elif kind == 'nyomkovetes':
        need(f, ['kerdes', 'kod', 'sor', 'valtozok'], where)
        names = [x.strip() for x in f['valtozok'].split(',')]
        buf = io.StringIO()
        head, tail = trace_loop(f['kod'], as_int(f['sor'], where), where)
        with _stdout_lock, contextlib.redirect_stdout(buf):
            rows = trace_rows(f['kod'], head, names)
        if not 4 <= len(rows) <= 10:
            raise BuildError('%s: a nyomkövetési táblázat %d soros (kezdőállapot + a ciklus lefutásai), 4 és 10 között jó' % (where, len(rows)))
        hid = [[r, c] for r in range(1, len(rows)) for c in range(len(names))]
        copy('kerdes', 'q'); t['c'] = f['kod']; t['tr'] = {'h': TRACE_COL, 'cols': names, 'rows': rows, 'hid': hid, 'at': head, 'to': tail}
        copy('segitseg', 'h')
    elif kind == 'kimenet':
        # feladatlap-bank: „Mit ír ki a program?”, a kimenet több soros is lehet; a bemenet (stdin) megadható
        need(f, ['kod'], where)
        out = norm(run_sol(f['kod'], f.get('bemenet', '').replace('\\n', '\n')))
        if not out or len(out.split('\n')) > 10:
            raise BuildError('%s: a „kimenet” feladat kimenete 1–10 soros legyen: %r' % (where, out))
        t['q'] = f.get('kerdes', 'Mit ír ki a program?'); t['c'] = f['kod']; t['i'] = [out]; copy('segitseg', 'h')
        if 'bemenet' in f: t['bm'] = f['bemenet'].replace('\\n', '\n')
    elif kind == 'mikiir':
        need(f, ['kod'], where)
        out = norm(run_sol(f['kod'], ''))
        if not out or '\n' in out:
            raise BuildError('%s: a „Mit ír ki?” program kimenete egyetlen, nem üres sor legyen: %r' % (where, out))
        t['q'] = f.get('kerdes', MIKIIR_Q); t['c'] = f['kod']; t['i'] = [out]; copy('segitseg', 'h')
    else:
        raise BuildError('%s: ismeretlen feladattípus: %s' % (where, kind))
    return t


# ======================= érettségi feladatsorok =======================

def data_cols(src, where):
    """Az „adat” (vagy a teszt „pre”) sorai: `nev = [elemek]` értékadások -> oszlopok listája (egész vagy szöveg elemekkel)."""
    cols = []
    try:
        tree = ast.parse(src)
    except SyntaxError as e:
        raise BuildError('%s: az adat nem értelmezhető: %s' % (where, e))
    for n in tree.body:
        if not (isinstance(n, ast.Assign) and len(n.targets) == 1 and isinstance(n.targets[0], ast.Name)):
            raise BuildError('%s: az adat sorai „változó = [elemek]” alakúak legyenek' % where)
        v = ast.literal_eval(n.value)
        if not isinstance(v, list) or not v or not all(isinstance(x, (int, str)) and not isinstance(x, bool) for x in v):
            raise BuildError('%s: az adat minden eleme egész szám vagy szöveg legyen, és ne legyen üres' % where)
        cols.append(v)
    return cols


def build_exam(path, num, group='e'):
    where = os.path.relpath(path, ROOT)
    text = open(path, encoding='utf-8').read().replace('\r', '')
    lines = text.split('\n')
    k = 0
    while not lines[k].strip(): k += 1
    if not lines[k].startswith('# '):
        raise BuildError('%s: az első sor „# Cím” legyen' % where)
    title = lines[k][2:].strip()
    f = parse_fields(lines[k + 1:], where)
    need(f, ['ido', 'leiras', 'megoldas', 'reszek', 'tesztek'], where)
    emelt = group == 'm'
    gen = None      # emelt: a bemeneti fájlokat előállító gen(n) függvény (n = 0: a minta)
    if emelt:
        need(f, ['generalo'], where)
        ns = {}
        exec(f['generalo'], ns)
        if 'gen' not in ns: raise BuildError('%s: a „generalo” mezőben gen(n) függvény kell' % where)
        gen = ns['gen']
    sol = f['megoldas']
    adat = f.get('adat', '')
    if not sol.startswith(adat):
        raise BuildError('%s: a megoldás az „adat” sorokkal kezdődjön' % where)
    cols = data_cols(adat, where) if adat else []
    labels = f.get('cimkek', [])
    if len(labels) != len(cols):
        raise BuildError('%s: a „cimkek” mezőben annyi elem legyen, ahány oszlop (értékadás) van az „adat”-ban (%d)' % (where, len(cols)))
    FORBID = re.compile(r'random|randint|input\(|\blist[aáeáoö]|\bimport\b|\bprint\(|\blen\(|\bint\(|\bstr\(|\bsplit\(|\brange\(|\bappend\(', re.I)
    for tx in [f['leiras']] + list(f['reszek']):
        m = FORBID.search(re.sub(r'<code>\s*(\d+\. feladat)\s*</code>', '', tx))
        if m:
            raise BuildError('%s: a feladat szövege nem említhet konkrét Python-utasítást vagy adatszerkezetet (%r)' % (where, m.group(0)))
    parts = []
    for n, it in enumerate(f['reszek'], 1):
        m = re.match(r'^(\d+)\s*\|\|\s*(.*)$', it, re.S)
        if not m: raise BuildError('%s: a részfeladat „pont || szöveg” alakú legyen: %r' % (where, it))
        parts.append({'n': n, 'p': int(m.group(1)), 't': m.group(2)})
    # kérdések (az input() felirata): „részfeladat || a felirat szövege”; a „kerdes” szempont ellenőrzi
    for it in f.get('kerdesek', []):
        m = re.match(r'^(\d+)\s*\|\|\s*(.+)$', it, re.S)
        if not m or not any(p['n'] == int(m.group(1)) for p in parts):
            raise BuildError('%s: a kérdés „részfeladat || szöveg” alakú legyen: %r' % (where, it))
        [p for p in parts if p['n'] == int(m.group(1))][0]['q'] = m.group(2).strip()
    # pontozási szempontok (logikai egységek): „részfeladat || pont || kulcs || megnevezés”; a 0. „részfeladat” az általános szempontoké
    crit = {p['n']: [] for p in parts}
    crit[0] = []
    KEY = re.compile(r'^(blokk|sor[1-9]|szam[1-9]|felirat):(minta|rejtett|mind)$')
    # emelt, kimenet nélküli (statikus) szempontok és a kimeneti fájlok szempontjai
    SKEY = re.compile(r'^(beolv|tab|tarol:\d+(?:\.\d+)*|fv:[a-z_0-9]+:\d+|fnev:[\w.]+|fsor:[\w.]+|ftab:[\w.]+|ftart:[\w.]+:(minta|rejtett|mind))$')
    STATIC = ('adat', 'kerdes', 'beolv', 'tarol', 'fv', 'fnev', 'fsor', 'ftab', 'ftart')
    for it in f.get('pontozas', []):
        m = re.match(r'^(\d+)\s*\|\|\s*(\d+)\s*\|\|\s*([a-z0-9:_.]+)\s*\|\|\s*(.+)$', it, re.S)
        if not m or int(m.group(1)) not in crit:
            raise BuildError('%s: a pontozási szempont „részfeladat || pont || kulcs || megnevezés” alakú legyen: %r' % (where, it))
        n0, key = int(m.group(1)), m.group(3)
        if key in ('minta', 'rejtett', 'mind'): key = 'blokk:' + key
        if n0 == 0:
            if key not in ('fut', 'fejlec'):
                raise BuildError('%s: az általános (0.) szempont kulcsa fut vagy fejlec lehet: %r' % (where, key))
        elif key not in ('adat', 'kerdes') and not KEY.match(key) and not (emelt and SKEY.match(key)):
            raise BuildError('%s: ismeretlen pontozási kulcs: %r (adat, kerdes, minta, rejtett, mind, blokk/sorK/szamK/felirat:minta|rejtett|mind)' % (where, key))
        if key == 'adat' and not cols:
            raise BuildError('%s: „adat” szempont csak adatot megadó feladatsorban lehet' % where)
        if key == 'kerdes' and 'q' not in [p for p in parts if p['n'] == n0][0]:
            raise BuildError('%s: „kerdes” szempont csak a „kerdesek” mezőben szereplő részfeladathoz lehet (%d.)' % (where, n0))
        crit[n0].append({'p': int(m.group(2)), 'k': key, 't': m.group(4).strip()})
    gen_ = None
    if crit[0]:
        gen_ = {'p': sum(c['p'] for c in crit[0]), 'k': crit[0]}
    for p in parts:
        cs = crit[p['n']]
        if not cs:   # alapértelmezés: a mintára, majd más adatokra helyes kimenet
            if p['p'] == 1:
                cs.append({'p': 1, 'k': 'blokk:mind', 't': 'A kimenet helyes minden adatra'})
            else:
                a = (p['p'] + 1) // 2
                cs.append({'p': a, 'k': 'blokk:minta', 't': 'A mintaadatokra helyes a kimenet'})
                cs.append({'p': p['p'] - a, 'k': 'blokk:rejtett', 't': 'Más adatokra és bemenetre is helyes'})
        if sum(c['p'] for c in cs) != p['p']:
            raise BuildError('%s: a(z) %d. részfeladat szempontjainak pontjai (%d) nem adják ki a részfeladat pontját (%d)' % (where, p['n'], sum(c['p'] for c in cs), p['p']))
        p['k'] = cs
        p['h'] = 1 if any(c['k'].split(':')[0] not in STATIC for c in cs) else 0
    total = sum(p['p'] for p in parts) + (gen_['p'] if gen_ else 0)
    if total != (50 if emelt else 15):
        raise BuildError('%s: a részfeladatok és az általános szempontok pontjai együtt %d-et tegyenek ki (most: %d)' % (where, 50 if emelt else 15, total))
    for p in parts:
        for c in p['k']:
            mm = re.match(r'^tarol:([\d.]+)$', c['k'])
            if mm and not all(any(q['n'] == int(x) and q['h'] for q in parts) for x in mm.group(1).split('.')):
                raise BuildError('%s: a tarol szempont olyan részfeladatra mutasson, amelynek van kimenete (%r)' % (where, c['k']))
    tests = parse_tests(f['tesztek'], where)
    ts = []

    def tfiles(t):
        if not emelt: return None
        if 'files' in t: return t['files']
        with _gen_lock:   # a generátor a saját random.Random példányát használja, de a biztonság kedvéért egyszerre csak egy fut
            out = gen(t.get('gen', 0))
        return [[n, c if c.endswith('\n') else c + '\n'] for n, c in out]
    if emelt and ('gen' in tests[0] or 'files' in tests[0]):
        raise BuildError('%s: az első teszt a mintateszt (generalo: gen(0)), ahhoz nem adható meg gen/files' % where)
    for ti, t in enumerate(tests):
        pre, seed = t.get('pre'), t.get('seed')
        hc = 0
        if pre:
            if not adat or len(pre.split('\n')) != len(adat.split('\n')):
                raise BuildError('%s: a teszt adatsorainak száma egyezzen az „adat” sorok számával' % where)
            hc = data_cols(pre, where)
            if [len(c) for c in hc] and len(hc) != len(cols):
                raise BuildError('%s: a teszt adatai más számú oszlopból állnak' % where)
        fl, wr = tfiles(t), {}
        out = norm(run_sol(apply_pre(sol, pre), t['i'], seed, False, fl, wr if emelt else None))
        ts.append([t['i'], out, hc, seed] + ([fl if ti else 0, wr] if emelt else []))
    heads = {int(h) for h in re.findall(r'^(\d+)\. feladat$', ts[0][1], re.M)}
    if heads != {p['n'] for p in parts if p['h']}:
        raise BuildError('%s: a mintamegoldás minden, kimenettel értékelt részfeladat előtt írja ki az „N. feladat” fejlécet (talált: %s)' % (where, sorted(heads)))
    if any(c['k'].endswith(':rejtett') for p in parts for c in p['k']) and len(ts) < 2:
        raise BuildError('%s: „rejtett” szemponthoz legalább két teszt kell' % where)
    NUM = re.compile(r'-?\d+(?:[.,]\d+)?')
    for ti, t in enumerate(ts):
        B = {}
        cur = None
        for ln in t[1].split('\n'):
            mm = re.match(r'^(\d+)\. feladat$', ln)
            if mm: cur = int(mm.group(1)); B[cur] = []
            elif cur is not None and ln.strip(): B[cur].append(ln)
        for p in parts:
            for c in p['k']:
                if c['k'].endswith(':minta') and ti: continue
                if c['k'].endswith(':rejtett') and not ti: continue
                mm = re.match(r'^sor(\d):', c['k'])
                if mm and len(B.get(p['n'], [])) < int(mm.group(1)):
                    raise BuildError('%s: a(z) %d. részfeladat kimenete az egyik tesztben rövidebb, mint a(z) %s szempont sora' % (where, p['n'], c['k']))
                mm = re.match(r'^szam(\d):', c['k'])
                if mm and len(NUM.findall(' '.join(B.get(p['n'], [])))) < int(mm.group(1)):
                    raise BuildError('%s: a(z) %d. részfeladat kimenetében az egyik tesztben kevesebb szám van, mint a(z) %s szempont sorszáma' % (where, p['n'], c['k']))
    if emelt:
        for p in parts:
            for c in p['k']:
                mm = re.match(r'^(fnev|fsor|ftab|ftart):([\w.]+)', c['k'])
                if mm:
                    for t in ts:
                        if mm.group(2) not in t[5]:
                            raise BuildError('%s: a mintamegoldás nem hozza létre a(z) %s fájlt valamelyik tesztben' % (where, mm.group(2)))
                    if mm.group(1) == 'ftab' and not all('\t' in ln for ln in ts[0][5][mm.group(2)].split('\n') if ln):
                        raise BuildError('%s: az ftab szempont fájljának minden sorában tabulátor kell (%s)' % (where, mm.group(2)))
    sm = norm(run_sol(sol, tests[0]['i'], tests[0].get('seed'), True, tfiles(tests[0])))
    for p in parts:
        if 'q' in p and p['q'].lower() not in sm.lower():
            raise BuildError('%s: a megoldás kérdései között nincs ez: %r (a minta kimenetében sem szerepel)' % (where, p['q']))
    for t in ts:
        if {int(h) for h in re.findall(r'^(\d+)\. feladat$', t[1], re.M)} != heads:
            raise BuildError('%s: a tesztek kimenetében nem ugyanazok a „N. feladat” fejlécek szerepelnek' % where)
    st = f.get('kezdokod')
    if st is None:
        st = '# A megoldásod ide kerül\n'
    r = {'id': '%02d' % num, 'g': group, 'n': title, 't': as_int(f['ido'], where), 'd': f['leiras'], 'c': cols, 'cl': labels, 'st': st,
         'parts': parts, 'ts': ts, 'm': sol}
    if gen_: r['gen'] = gen_
    if emelt:
        r['fa'] = tfiles(tests[0])
    if sm != ts[0][1]: r['sm'] = sm
    return r


# ======================= kiírás =======================

def js_str(x):
    return "'" + x.replace('\\', '\\\\').replace("'", "\\'").replace('\n', '\\n') + "'"


def js_val(v):
    if isinstance(v, str): return js_str(v)
    if v is None: return 'null'
    if isinstance(v, bool): return 'true' if v else 'false'
    if isinstance(v, int): return str(v)
    if isinstance(v, float): return str(int(v)) if v == int(v) else repr(v)
    if isinstance(v, list): return '[' + ','.join(js_val(x) for x in v) + ']'
    if isinstance(v, dict): return '{' + ','.join((k if re.match(r'^[A-Za-z_]\w*$', k) else js_str(k)) + ':' + js_val(x) for k, x in v.items()) + '}'
    raise TypeError(v)


TASK_KEYS = ['id', 'q', 'g', 'c', 'o', 'a', 'e', 'i', 'h', 'k', 'st', 'ts', 'm', 'bug', 'hs', 'pz', 'tr', 'oc', 'fl', 'sb', 'bm', 'lp', 'dr', 'fo']


def js_task(t):
    return '{' + ','.join(k + ':' + js_val(t[k]) for k in TASK_KEYS if k in t) + '}'


def js_sec(s):
    parts = [js_str(s[0]), js_str(s[1])]
    if len(s) > 2 and (s[2] or len(s) > 3): parts.append(js_str(s[2] or ''))
    if len(s) > 3: parts.append(js_str(s[3]))
    if len(s) > 4: parts.append(js_val(s[4]))
    return '[' + ','.join(parts) + ']'


HEADER = ('/* GENERÁLT FÁJL – ne ezt szerkeszd! A forrás: tananyag/%s/ (lásd a README.md-t), újragenerálás: python3 tools/build.py\n'
          ' * %s tananyaga.\n'
          ' * Egy téma: TOPICS["%s-<sorszám>"] = {id: stabil azonosító, n: cím, s: [szakaszok], t: [feladatok]}\n'
          ' * Szakasz: [cím, szöveg, kód (elhagyható), ábra-kulcs (elhagyható)]\n'
          ' * Feladat: {id (stabil sorszám a témán belül), q, g (ábra), c (kód), o (válaszok), a (jó válasz indexe), e (magyarázat), i (elfogadott beírt válaszok), h (segítség)}\n'
          ' * A haladás a stabil azonosítókhoz kötődik („<téma id>/<feladat id>”), így a fejezetek és feladatok átrendezhetők. */')


GRADES = [('9', '9', '9. évfolyam'), ('10', '10', '10. évfolyam'), ('11', '11', '11. évfolyam'),
          ('emelt', '12', 'Emelt szintű fakultáció'), ('teknoc', '13', 'Teknőcgrafika')]   # (mappa, azonosító a kulcsokban, név)


def topic_slug(fn):
    """A téma stabil neve a fájlnévből: a sorszám és a kiterjesztés nélkül (10/06-osszegzes-tetele.txt -> osszegzes-tetele)."""
    return re.sub(r'^\d+-', '', fn[:-4])


def task_header_lines(lines):
    """A feladatfejlécek („### típus”) sorszámai a leckefájlban, a parse_topic() szabályai szerint."""
    res, fence, in_tasks = [], False, False
    for i, ln in enumerate(lines):
        if in_tasks:
            if ln.startswith('### '): res.append(i)
            continue
        if not fence and ln.startswith('### '):
            in_tasks = True
            res.append(i)
            continue
        if ln.startswith('```'):
            fence = not fence
    return res


ID_RE = re.compile(r'^id:\s*(.*?)\s*$')


def ensure_task_ids(path, where, write):
    """Minden feladatnak legyen „id: N” mezője (a témán belül egyedi pozitív egész). A hiányzókat a build pótolja
    (a legnagyobb meglévő + 1, + 2, …) és visszaírja a forrásfájlba; --check módban a hiány hiba."""
    text = open(path, encoding='utf-8').read()
    lines = text.split('\n')
    heads = task_header_lines(lines)
    ids, missing = {}, []
    for n, h in enumerate(heads):
        end = heads[n + 1] if n + 1 < len(heads) else len(lines)
        found = [ID_RE.match(lines[i]).group(1) for i in range(h + 1, end) if ID_RE.match(lines[i])]
        if not found:
            missing.append(h)
            continue
        if len(found) > 1 or not re.match(r'^[1-9]\d*$', found[0]):
            raise BuildError('%s %d. feladat: az „id” mező egyszer szerepeljen, pozitív egész számmal' % (where, n + 1))
        v = int(found[0])
        if v in ids:
            raise BuildError('%s: a(z) %d. és a(z) %d. feladat azonosítója (id: %d) megegyezik' % (where, ids[v] + 1, n + 1, v))
        ids[v] = n
    if not missing:
        return 0
    if not write:
        raise BuildError('%s: %d feladatnak nincs „id” mezője; futtasd: python3 tools/build.py (pótolja őket)' % (where, len(missing)))
    nxt = max(ids, default=0) + 1
    for h in reversed(missing):
        lines.insert(h + 1, 'id: %d' % (nxt + missing.index(h)))
    with open(path, 'w', encoding='utf-8', newline='') as fh:
        fh.write('\n'.join(lines))
    return len(missing)


def topic_files(dn):
    d = os.path.join(SRC, dn)
    if not os.path.isdir(d):
        raise BuildError('hiányzik a mappa: ' + d)
    files = sorted(x for x in os.listdir(d) if x.endswith('.txt'))
    seen = {}
    for idx, fn in enumerate(files):
        m = re.match(r'^(\d+)-', fn)
        if not m or int(m.group(1)) != idx:
            raise BuildError('%s/%s: a fájlnevek 00-, 01-, 02- … sorszámmal kezdődjenek, hézag nélkül' % (dn, fn))
        sl = topic_slug(fn)
        if sl in seen:
            raise BuildError('%s: a(z) %s és a(z) %s fájl neve a sorszám nélkül azonos; a név a téma azonosítója, legyen egyedi' % (dn, seen[sl], fn))
        seen[sl] = fn
    return files


def build_topic(job):
    dn, g, idx, fn = job
    where = dn + '/' + fn
    title, secs, tasks = parse_topic(open(os.path.join(SRC, dn, fn), encoding='utf-8').read(), where)
    T = []
    for i, (kind, f) in enumerate(tasks):
        t = build_task(kind, f, '%s %d. feladat (%s)' % (where, i + 1, kind))
        t['id'] = int(f['id'])
        T.append(t)
    return ('TOPICS[' + js_str(g + '-' + str(idx)) + ']={id:' + js_str(g + '/' + topic_slug(fn)) + ',n:' + js_str(title) + ',\ns:[\n' +
            ',\n'.join(js_sec(s) for s in secs) + '],\nt:[\n' + ',\n'.join(js_task(t) for t in T) + ']};')


def grade_files(write_ids=False):
    jobs, added = [], 0
    for dn, g, label in GRADES:
        for idx, fn in enumerate(topic_files(dn)):
            added += ensure_task_ids(os.path.join(SRC, dn, fn), dn + '/' + fn, write_ids)
            jobs.append((dn, g, idx, fn))
    if added:
        print('azonosító pótolva %d feladatnál (a tananyag/ fájljaiban)' % added)
    parts = pmap(build_topic, jobs)
    res = {}
    for dn, g, label in GRADES:
        body = [p for j, p in zip(jobs, parts) if j[0] == dn]
        res['grade' + g + '.js'] = '\n'.join([HEADER % (dn, label, g)] + body) + '\n'
    return res


# ======================= feladatlap-bank (tananyag/feladatlap/) =======================
# A tanári feladatlap generátor feladatai. A fájlok neve megegyezik a lecke fájljának nevével (tananyag/<mappa>/NN-….txt),
# és ugyanolyan feladatblokkokat tartalmaznak. Egy feladatblokk „sablon” is lehet: a `valtozatok:` lista minden eleme
# (`- a=3; b=7`) egy külön feladatot ad, a ${a}, ${b} helyére az értékek kerülnek (a kimenetet, a nyomkövetési táblázatot
# és a tesztek eredményét a build számolja ki). Az azonos sablonból jött feladatokat egy lapra csak egyet tesszük.

def parse_variants(items, where):
    out = []
    for it in items:
        d = {}
        for part in it.split(';'):
            part = part.strip()
            if not part:
                continue
            if '=' not in part:
                raise BuildError('%s: a változat „név=érték; név2=érték2” alakú legyen: %r' % (where, it))
            k, v = part.split('=', 1)
            d[k.strip()] = v.strip()
        out.append(d)
    return out


def subst(v, d, where):
    def one(x):
        for k, val in d.items():
            x = x.replace('${' + k + '}', val)
        if '${' in x:
            raise BuildError('%s: kitöltetlen sablonhely: %r' % (where, x[x.index('${'):x.index('${') + 20]))
        return x
    return one(v) if isinstance(v, str) else [one(x) for x in v]


def expand_task(kind, f, where):
    """-> [(kind, mezők, sablon-sorszám vagy None)]"""
    if 'valtozatok' not in f:
        return [(kind, f, False)]
    vs = parse_variants(f['valtozatok'], where)
    if len(vs) < 2:
        raise BuildError('%s: a sablonnak legalább két változata legyen' % where)
    base = {k: v for k, v in f.items() if k != 'valtozatok'}
    res = []
    for n, d in enumerate(vs):
        res.append((kind, {k: subst(v, d, '%s %d. változat' % (where, n + 1)) for k, v in base.items()}, True))
    return res


def lapbank_file():
    root = os.path.join(SRC, 'feladatlap')
    L = ['/* GENERÁLT FÁJL – ne ezt szerkeszd! A forrás: tananyag/feladatlap/ (lásd a docs/tananyag.md-t), újragenerálás: python3 tools/build.py\n'
         ' * A feladatlap generátor feladatbankja. WB["<évfolyam>-<téma sorszáma>"] = [feladatok]; a feladat alakja a leckékéivel megegyezik,\n'
         ' * a sb mező azonos sablonból jött feladatokat jelöl (egy lapra csak egy kerül ilyen), a bm a „kimenet” feladat bemenete. */',
         'var WB={};']
    jobs = []
    for dn, g, label in GRADES:
        d = os.path.join(root, dn)
        if not os.path.isdir(d):
            continue
        tfiles = topic_files(dn)
        for fn in sorted(x for x in os.listdir(d) if x.endswith('.txt')):
            if fn not in tfiles:
                raise BuildError('feladatlap/%s/%s: nincs ilyen nevű lecke a(z) %s mappában' % (dn, fn, dn))
            jobs.append((dn, g, tfiles.index(fn), fn))

    def one(job):
        dn, g, idx, fn = job
        where = 'feladatlap/%s/%s' % (dn, fn)
        title, secs, tasks = parse_topic(open(os.path.join(root, dn, fn), encoding='utf-8').read(), where)
        if secs:
            raise BuildError('%s: a feladatlap-bank fájljában csak feladatok lehetnek, szakasz („## …”) nem' % where)
        T = []
        for i, (kind, f) in enumerate(tasks):
            for kd, ff, is_t in expand_task(kind, f, '%s %d. blokk (%s)' % (where, i + 1, kind)):
                t = build_task(kd, ff, '%s %d. blokk (%s)' % (where, i + 1, kd))
                t.pop('hs', None)
                if is_t:
                    t['sb'] = '%s-%d-%d' % (g, idx, i + 1)
                T.append(t)
        return len(T), 'WB[' + js_str(g + '-' + str(idx)) + ']=[\n' + ',\n'.join(js_task(t) for t in T) + '];'

    parts = pmap(one, jobs)
    total = sum(n for n, _ in parts)
    L += [x for _, x in parts]
    return {'lapbank.js': '\n'.join(L) + '\n'}, total


def exam_file():
    L = []
    files = {}
    for sub, group in (('', 'e'), ('hosszu', 'h'), ('emelt', 'm')):
        d = os.path.join(SRC, 'erettsegi', sub)
        if not os.path.isdir(d): continue
        for fn in sorted(x for x in os.listdir(d) if x.endswith('.txt')):
            m = re.match(r'^(\d+)-', fn)
            if not m: raise BuildError('erettsegi/%s: a fájlnév sorszámmal kezdődjön' % fn)
            files.setdefault('%02d' % int(m.group(1)), []).append(os.path.join('erettsegi', sub, fn))
            L.append((os.path.join(d, fn), int(m.group(1)), group))
    dup = {i: f for i, f in files.items() if len(f) > 1}
    if dup:
        raise BuildError('erettsegi: két feladatsor azonosítója (a fájlnév sorszáma) megegyezik:\n' +
                         '\n'.join('  %s: %s' % (i, ', '.join(f)) for i, f in sorted(dup.items())) +
                         '\nA sorszámnak egyedinek kell lennie az erettsegi/ és az erettsegi/hosszu/ mappában együtt. '
                         'Ha egy régi verzió fájljai maradtak az erettsegi/ mappában (01–06), töröld őket: ezek a hosszu/ mappába kerültek.')
    out = ['/* GENERÁLT FÁJL – ne ezt szerkeszd! A forrás: tananyag/erettsegi/, újragenerálás: python3 tools/build.py\n'
           ' * Érettségi feladatsorok: {id, g (e: érettségi típusú, h: hosszabb gyakorló), n (cím), t (perc), d (leírás), c (a feladatban megadott adatok oszlopai), cl (az oszlopok címkéi), st (kezdőkód), parts: [{n, p (pont, csak beadás után látszik), t (szöveg), h (van-e kimenete), k: [{p, k (kulcs), t}] (pontozási szempontok)}],\n'
           ' * ts: [[bemenet, várt kimenet, adat-oszlopok (a rejtett tesztekben, különben 0), seed (vagy null), (emelt:) bemeneti fájlok [[név, tartalom]] (0: a minta, lásd fa), a mintamegoldás által írt fájlok {név: tartalom}]], m (mintamegoldás), fa (emelt: a minta bemeneti fájljai)} */',
           'var EX=[']
    out.append(',\n'.join(js_val(e) for e in pmap(lambda a: build_exam(*a), L)))
    out.append('];')
    return {'erettsegi.js': '\n'.join(out) + '\n'}


def analyzer_file():
    """A tools/analyze.py beágyazása a böngészőbe (a kódelemzést a Pyodide futtatja)."""
    src = open(os.path.join(ROOT, 'tools', 'analyze.py'), encoding='utf-8').read()
    src = src.split("\nif __name__ == '__main__':")[0].rstrip() + '\n'   # a parancssori rész nem kell a böngészőbe
    return '/* GENERÁLT FÁJL a tools/analyze.py-ból (python3 tools/build.py). Ne szerkeszd. */\nvar PY_ANALYZER = ' + js_str(src) + ';\n'


# ======================= szószedet (tananyag/szotar.txt) =======================
# Sorok: „kifejezés | meghatározás | téma”; a téma stabil azonosítója „évfolyam/fájlnév a sorszám nélkül” (például 9/valtozok-es-tipusok,
# emeltnél 12/szotarak). A kimenetbe a téma aktuális helye („9-2”) kerül, így a fejezetek átrendezése után sem kell a szószedethez nyúlni.
# A „#” kezdetű sorok megjegyzések. A kifejezések egyediek.

def glossary_file():
    p = os.path.join(SRC, 'szotar.txt')
    if not os.path.exists(p):
        return {}
    pos = {g + '/' + topic_slug(fn): '%s-%d' % (g, i) for dn, g, _ in GRADES for i, fn in enumerate(topic_files(dn))}
    rows, seen = [], set()
    for ln_no, ln in enumerate(open(p, encoding='utf-8').read().split('\n'), 1):
        if not ln.strip() or ln.startswith('#'):
            continue
        parts = [x.strip() for x in ln.split(' | ')]
        where = 'szotar.txt %d. sor' % ln_no
        if len(parts) != 3 or not all(parts):
            raise BuildError('%s: „kifejezés | meghatározás | téma” alakú legyen' % where)
        term, de, top = parts
        if top not in pos:
            raise BuildError('%s: ismeretlen téma: %s (évfolyam/fájlnév a sorszám nélkül, például 9/valtozok-es-tipusok)' % (where, top))
        top = pos[top]
        if term.lower() in seen:
            raise BuildError('%s: a(z) „%s” kifejezés már szerepel' % (where, term))
        seen.add(term.lower())
        rows.append([term, de, top])
    out = '/* GENERÁLT FÁJL – ne ezt szerkeszd! A forrás: tananyag/szotar.txt, újragenerálás: python3 tools/build.py\n * Szószedet: GLOS = [[kifejezés, meghatározás, téma-azonosító], ...] */\nvar GLOS=' + js_val(rows) + ';\n'
    return {'szotar.js': out}


# ======================= egyezés-ellenőrzés (több helyen szereplő adatok) =======================

def check_consistency():
    """Hibalista: a service worker (sw.js) SHELL listája tartalmazza-e az oldal minden saját fájlját,
    és ugyanaz-e a Pyodide verziója az oldalon (js/runner.js) és a tesztekben (tests/package.json)."""
    errs = []
    rd = lambda *p: open(os.path.join(ROOT, *p), encoding='utf-8').read()
    sw = rd('sw.js')
    m = re.search(r'var SHELL = \[(.*?)\];', sw, re.S)
    shell = set(re.findall(r'"([^"]+)"', m.group(1))) if m else set()
    if not m:
        errs.append('sw.js: nem találom a SHELL listát')
    html = rd('index.html')
    need_ = set(re.findall(r'<(?:script|link)[^>]+(?:src|href)="([^":]+)"', html))
    need_ |= {'js/' + f for f in os.listdir(os.path.join(ROOT, 'js')) if f.endswith('.js')}
    need_ |= {'js/data/' + f for f in os.listdir(OUT) if f.endswith('.js')}
    for f in sorted(need_ - shell):
        errs.append('sw.js: a SHELL listából hiányzik: %s (offline nem lenne elérhető)' % f)
    for f in sorted(shell - {'./'}):
        if not os.path.exists(os.path.join(ROOT, f)):
            errs.append('sw.js: a SHELL listában nem létező fájl: %s' % f)
    for f in sorted(re.findall(r'<script src="([^"]+)"', html)):
        if not os.path.exists(os.path.join(ROOT, f)):
            errs.append('index.html: nem létező szkript: %s' % f)
    v1 = re.search(r'pyodide@([\d.]+)/', rd('js', 'runner.js'))
    v2 = json.loads(rd('tests', 'package.json')).get('devDependencies', {}).get('pyodide')
    if not v1 or v1.group(1) != (v2 or '').lstrip('^~'):
        errs.append('a Pyodide verziója eltér: js/runner.js: %s, tests/package.json: %s (a kettő legyen azonos)' % (v1 and v1.group(1), v2))
    errs += check_icons()
    errs += check_css()
    return errs


CSS_DUP_OK = {'.btn', '.btn.go'}   # szándékosan kétszer szereplő szelektorok (lásd a css/style.css megjegyzését)


def check_css():
    """css/style.css: a kapcsos zárójelek párosak-e (egy fölösleges } a böngészőben a következő szabályt is érvényteleníti),
    és nincs-e ugyanabban a @media-környezetben kétszer ugyanaz a szelektor (az ismétlést a meglévő szabályba írd)."""
    s = open(os.path.join(ROOT, 'css', 'style.css'), encoding='utf-8').read()
    s2 = re.sub(r'/\*.*?\*/', lambda m: re.sub(r'[^\n]', ' ', m.group()), s, flags=re.S)
    s2 = re.sub(r'"[^"\n]*"', lambda m: '"' + '_' * (len(m.group()) - 2) + '"', s2)
    stack, last, seen, errs = [], 0, {}, []
    for m in re.finditer(r'[{}]', s2):
        ln = s2.count('\n', 0, m.start()) + 1
        if m.group() == '{':
            stack.append(s2[last:m.start()].strip()); last = m.end(); continue
        if not stack:
            errs.append('css/style.css %d. sor: fölösleges „}” (a következő szabály érvénytelenné válik)' % ln); last = m.end(); continue
        sel = ' '.join(stack.pop().split()); last = m.end()
        if sel.startswith('@'): continue
        key = (' '.join(stack), sel)
        if key in seen and sel not in CSS_DUP_OK:
            errs.append('css/style.css %d. sor: a(z) „%s” szelektor már szerepel a(z) %d. sorban; írd a meglévő szabályba' % (ln, sel[:60], seen[key]))
        seen.setdefault(key, ln)
    if stack:
        errs.append('css/style.css: %d le nem zárt „{”' % len(stack))
    return errs


# Szöveges jelek, amelyek minden eszközön egyformán jelennek meg, ezért nem kell helyettük ikon.
TEXT_SYMBOLS = set('→←↓↑↔▲▼▾✓✗✘✕⇥⇤◐')


def check_icons():
    """Minden emojinak legyen ikonja a js/icons.js EMO táblájában (bővítés: tools/icons_gen.py), különben az oldalon
    eszközönként eltérő emoji jelenne meg."""
    import glob, unicodedata
    p = os.path.join(ROOT, 'js', 'icons.js')
    if not os.path.exists(p):
        return ['hiányzik a js/icons.js (python3 tools/icons_gen.py)']
    m = re.search(r'var EMO = (\{.*?\});', open(p, encoding='utf-8').read())
    keys = sorted({k.replace('\ufe0f', '') for k in json.loads(m.group(1))}, key=len, reverse=True)
    files = [f for f in glob.glob(os.path.join(ROOT, 'js', '*.js')) if not f.endswith('icons.js')]
    files += [os.path.join(ROOT, 'index.html')] + glob.glob(os.path.join(SRC, '**', '*.txt'), recursive=True)
    errs = []
    for f in sorted(files):
        s = open(f, encoding='utf-8').read()
        for k in keys:
            s = s.replace(k, '')
        bad = sorted({ch for ch in s if ord(ch) >= 0x2100 and unicodedata.category(ch) == 'So' and ch not in TEXT_SYMBOLS})
        if bad:
            errs.append('%s: ikon nélküli emoji: %s (vedd fel a tools/icons_gen.py EMO táblájába, és futtasd)' % (os.path.relpath(f, ROOT), ' '.join(bad)))
    return errs


def main():
    check = '--check' in sys.argv
    if '--no-cache' not in sys.argv:
        cache_load()
    ok = False
    try:
        files = grade_files(write_ids=not check)
        files.update(exam_file())
        lb, nlb = lapbank_file()
        files.update(lb)
        files['analyzer.js'] = analyzer_file()
        files.update(glossary_file())
        ok = True
    except BuildError as e:
        print('HIBA:', e)
        return 1
    finally:
        cache_save(prune=ok)
    bad = 0
    for e in check_consistency():
        print('ELTÉRÉS:', e)
        bad += 1
    for name, content in files.items():
        p = os.path.join(OUT, name)
        if check:
            cur = open(p, encoding='utf-8').read() if os.path.exists(p) else None
            if cur != content:
                print('ELTÉRÉS: js/data/%s nem egyezik a forrásfájlokkal; futtasd: python3 tools/build.py' % name)
                bad += 1
        else:
            os.makedirs(OUT, exist_ok=True)
            open(p, 'w', encoding='utf-8').write(content)
    if check:
        print('rendben' if not bad else 'hibák: %d' % bad)
        return 1 if bad else 0
    print('kész:', ', '.join(sorted(files)), '(feladatlap-bank: %d feladat)' % nlb)
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
