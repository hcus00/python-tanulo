"""Kódelemzés: a diák működő programjára ad stílus- és hatékonysági megjegyzéseket (ast alapján).

Ez a fájl a forrás: a tools/build.py beágyazza a js/data/analyzer.js fájlba, a böngészőben a Pyodide futtatja.
Itt (a gépen) is kipróbálható: python3 tools/analyze.py fajl.py [mintamegoldas.py]

Az analyze(code, model) listát ad: [{'l': sorszám (0 = az egész programra vonatkozik), 'k': 'w' vagy 't', 't': szöveg}].
A 'w' javítandó (valószínűleg hiba vagy rossz szokás), a 't' tipp (stílus, rövidítés).
Nincs benne lambda, mert a tananyag sem használ.
"""
import ast

SHADOW = set(['list', 'dict', 'set', 'str', 'int', 'float', 'bool', 'sum', 'max', 'min', 'len', 'input', 'print', 'type', 'id', 'sorted',
              'range', 'abs', 'round', 'tuple', 'map', 'filter', 'zip', 'all', 'any', 'next', 'open', 'format', 'ord', 'chr', 'hash',
              'object', 'reversed', 'enumerate', 'pow', 'divmod', 'bin', 'hex', 'oct', 'iter', 'vars', 'dir'])
AMBIG = set(['l', 'O', 'I'])
LOOPS = (ast.For, ast.While)
BLOCKS = (ast.For, ast.While, ast.If, ast.With, ast.Try)


def _parents(tree):
    par = {}
    for n in ast.walk(tree):
        for c in ast.iter_child_nodes(n):
            par[c] = n
    return par


def _is_const(n, vals):
    return isinstance(n, ast.Constant) and any(n.value is v for v in vals)


def _depth(node, cls, cur=0):
    """A legmélyebb beágyazás a cls típusú utasításokból."""
    best = cur
    for c in ast.iter_child_nodes(node):
        d = _depth(c, cls, cur + 1 if isinstance(c, cls) else cur)
        if d > best:
            best = d
    return best


def _lines(code):
    return [l for l in code.split('\n') if l.strip() and not l.strip().startswith('#')]


def _check(code):
    """A szabályok a kódra; minden találat 'r' mezője a szabály azonosítója."""
    try:
        tree = ast.parse(code)
    except SyntaxError:
        return None
    par = _parents(tree)
    out = []
    rule = ['']

    def add(line, kind, text):
        out.append({'l': line or 0, 'k': kind, 't': text, 'r': rule[0]})

    # 1. felesleges összehasonlítás True / False / None értékkel
    rule[0] = '1'
    for n in ast.walk(tree):
        if isinstance(n, ast.Compare) and len(n.ops) == 1 and isinstance(n.ops[0], (ast.Eq, ast.NotEq)):
            r = n.comparators[0]
            if _is_const(r, (True, False)):
                add(n.lineno, 'w', 'Felesleges összehasonlítás: az „== True” / „== False” helyett elég magát a logikai értéket (vagy a tagadását, a not-ot) használni.')
            elif _is_const(r, (None,)):
                add(n.lineno, 'w', 'A None-nal nem „==”, hanem „is None” (és „is not None”) szerint szokás összehasonlítani.')

    # 2. if feltétel: return True / return False; hamis ág ugyanígy
    rule[0] = '2'
    for n in ast.walk(tree):
        if isinstance(n, ast.If) and len(n.body) == 1 and len(n.orelse) == 1:
            a, b = n.body[0], n.orelse[0]
            if isinstance(a, ast.Return) and isinstance(b, ast.Return) and _is_const(a.value, (True, False)) and _is_const(b.value, (True, False)) and a.value.value is not b.value.value:
                add(n.lineno, 't', 'Az if és az else ágban is csak True / False a visszatérési érték: elég magát a feltételt visszaadni (return feltétel).')
            elif isinstance(a, ast.Assign) and isinstance(b, ast.Assign) and _is_const(a.value, (True, False)) and _is_const(b.value, (True, False)) and a.value.value is not b.value.value \
                    and ast.dump(a.targets[0]) == ast.dump(b.targets[0]):
                add(n.lineno, 't', 'A logikai értéket az if / else nélkül, közvetlenül a feltételből is kiszámolhatod (pl. x = a > b).')

    # 3. egymásba ágyazott, else nélküli if-ek: összevonhatók
    rule[0] = '3'
    for n in ast.walk(tree):
        if isinstance(n, ast.If) and not n.orelse and len(n.body) == 1 and isinstance(n.body[0], ast.If) and not n.body[0].orelse:
            add(n.lineno, 't', 'Két egymásba ágyazott if, amelyeknek nincs else ága: összevonhatod egy feltételben az and-del.')

    # 4. range(len(x)) csak indexelésre
    rule[0] = '4'
    for n in ast.walk(tree):
        if isinstance(n, ast.For) and isinstance(n.target, ast.Name) and isinstance(n.iter, ast.Call) and isinstance(n.iter.func, ast.Name) \
                and n.iter.func.id == 'range' and len(n.iter.args) == 1 and isinstance(n.iter.args[0], ast.Call) \
                and isinstance(n.iter.args[0].func, ast.Name) and n.iter.args[0].func.id == 'len' and len(n.iter.args[0].args) == 1 \
                and isinstance(n.iter.args[0].args[0], ast.Name):
            seq, var = n.iter.args[0].args[0].id, n.target.id
            only = True
            used = False
            for s in n.body:
                for m in ast.walk(s):
                    if isinstance(m, ast.Name) and m.id == var:
                        used = True
                        p = par.get(m)
                        if not (isinstance(p, ast.Subscript) and p.slice is m and isinstance(p.value, ast.Name) and p.value.id == seq and isinstance(p.ctx, ast.Load)):
                            only = False
            if used and only:
                add(n.lineno, 't', 'A ciklusváltozót (%s) csak a(z) %s elemeinek eléréséhez használod: közvetlenül is bejárhatod (for elem in %s).' % (var, seq, seq))

    # 5. while True, amiből nincs kiút
    rule[0] = '5'
    for n in ast.walk(tree):
        if isinstance(n, ast.While) and _is_const(n.test, (True,)):
            if not any(isinstance(m, (ast.Break, ast.Return, ast.Raise)) for s in n.body for m in ast.walk(s)):
                add(n.lineno, 'w', 'A „while True” ciklusból nem lehet kilépni (nincs benne break vagy return): a program végtelen ciklusba kerülhet.')

    # 6. beépített függvény nevének felülírása
    rule[0] = '6'
    seen = set()
    for n in ast.walk(tree):
        names = []
        if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Store):
            names.append((n.id, n.lineno))
        elif isinstance(n, ast.FunctionDef):
            names.append((n.name, n.lineno))
            names += [(a.arg, n.lineno) for a in n.args.args]
        for nm, ln in names:
            if nm in SHADOW and nm not in seen:
                seen.add(nm)
                add(ln, 'w', 'A(z) „%s” egy beépített függvény neve, a saját változód vagy függvényed elfedi, és a program későbbi részén már nem érnéd el az eredetit. Válassz másik nevet (pl. osszeg, legnagyobb, szamok).' % nm)
            elif nm in AMBIG and nm not in seen:
                seen.add(nm)
                add(ln, 't', 'Az „%s” név könnyen összetéveszthető az 1-es vagy a 0 számjeggyel, használj beszédesebb nevet.' % nm)

    # 7. soha nem használt változó
    rule[0] = '7'
    stored, loaded = {}, set()
    for n in ast.walk(tree):
        if isinstance(n, ast.Name):
            if isinstance(n.ctx, ast.Store):
                p = par.get(n)
                v = p.value if isinstance(p, ast.Assign) else None
                effect = v is not None and any(isinstance(m, ast.Call) and (isinstance(m.func, ast.Attribute) or (isinstance(m.func, ast.Name) and m.func.id in ('input', 'next')))
                                               for m in ast.walk(v))
                if isinstance(p, ast.Assign) and not effect and n.id != '_':
                    stored.setdefault(n.id, n.lineno)
            else:
                loaded.add(n.id)
        elif isinstance(n, ast.AugAssign) and isinstance(n.target, ast.Name):
            loaded.add(n.target.id)
    for nm, ln in sorted(stored.items(), key=_second):
        if nm not in loaded:
            add(ln, 't', 'A(z) „%s” változónak értéket adsz, de a program később sehol nem használja fel. Felesleges, vagy valamit kifelejtettél?' % nm)

    # 8. mély beágyazás
    rule[0] = '8'
    d = _depth(tree, BLOCKS)
    if d >= 5:
        add(0, 't', 'A programban %d szint mély beágyazás van. Ilyenkor érdemes részfeladatokat függvénybe kiemelni, vagy korai continue / return-nel laposítani.' % d)

    # 9. len(x) == 0 helyett not x
    rule[0] = '9'
    for n in ast.walk(tree):
        if isinstance(n, ast.Compare) and len(n.ops) == 1 and isinstance(n.left, ast.Call) and isinstance(n.left.func, ast.Name) \
                and n.left.func.id == 'len' and isinstance(n.ops[0], (ast.Eq, ast.NotEq, ast.Gt)) and isinstance(n.comparators[0], ast.Constant) and n.comparators[0].value == 0:
            add(n.lineno, 't', 'Az üresség vizsgálható a len() nélkül is: az üres lista, szöveg „hamis” értékű (if not x: …, illetve if x: …).')

    # 10. szöveg összefűzése str()-rel a print-ben
    rule[0] = '10'
    for n in ast.walk(tree):
        if isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == 'print':
            for a in n.args:
                if isinstance(a, ast.BinOp) and isinstance(a.op, ast.Add):
                    strs = [m for m in ast.walk(a) if isinstance(m, ast.Call) and isinstance(m.func, ast.Name) and m.func.id == 'str']
                    if len(strs) >= 2:
                        add(n.lineno, 't', 'Több str()-es összefűzés helyett olvashatóbb az f-string (pl. print(f"{a} + {b} = {c}")), vagy a print vesszős felsorolása.')
                        break

    # 11. ismétlődő kódrészlet (3 egymás utáni azonos, nem triviális sor kétszer)
    rule[0] = '11'
    L = [(i + 1, l.strip()) for i, l in enumerate(code.split('\n')) if l.strip() and not l.strip().startswith('#')]
    wins = {}
    for i in range(len(L) - 2):
        key = tuple(x[1] for x in L[i:i + 3])
        if sum(len(x) for x in key) >= 40 and len(set(key)) == 3:
            wins.setdefault(key, []).append(L[i][0])
    for key, at in wins.items():
        if len(at) >= 2:
            add(at[1], 't', 'Ez a kódrészlet (a(z) %d. sorral azonos) megismétlődik: függvénnyel vagy ciklussal elég lenne egyszer leírni.' % at[0])
            break

    return out


def analyze(code, model=None):
    out = _check(code)
    if out is None:
        return None
    if model:
        # amit a mintamegoldás is így csinál, azt nem kifogásoljuk (a tananyag stílusa)
        skip = set(x['r'] for x in (_check(model) or []))
        out = [x for x in out if x['r'] not in skip]
        try:
            tree, mt = ast.parse(code), ast.parse(model)
        except SyntaxError:
            tree = mt = None
        if tree is not None:
            n1, n2 = len(_lines(code)), len(_lines(model))
            if n1 >= 8 and n1 >= 2 * n2 and n1 - n2 >= 5:
                out.append({'l': 0, 'k': 't', 'r': '12', 't': 'A programod %d soros, a mintamegoldás %d soros. Működik, de nézd meg, mi rövidíthető benne (ismétlések, felesleges segédváltozók).' % (n1, n2)})
            l1, l2 = _depth(tree, LOOPS), _depth(mt, LOOPS)
            if l1 > l2 and l1 >= 2:
                out.append({'l': 0, 'k': 't', 'r': '13', 't': 'A programodban %d egymásba ágyazott ciklus van, a mintamegoldásban legfeljebb %d. Lehet, hogy van gyorsabb megoldás is (a nagy adatoknál ez számít).' % (l1, l2)})
    out.sort(key=_order)
    return out[:6]


def _second(kv):
    return kv[1]


def _order(x):
    return (0 if x['k'] == 'w' else 1, x['l'])


if __name__ == '__main__':
    import sys, json
    src = open(sys.argv[1], encoding='utf-8').read()
    mod = open(sys.argv[2], encoding='utf-8').read() if len(sys.argv) > 2 else None
    print(json.dumps(analyze(src, mod), ensure_ascii=False, indent=1))
