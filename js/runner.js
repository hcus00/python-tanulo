/*
 * Böngészőben futó Python (Pyodide) + kódszerkesztő.
 * - A Pyodide csak az első futtatáskor töltődik le (CDN), addig semmit nem lassít.
 * - Az input() a "Bemenet" mezőből olvas (soronként egy érték), így tesztelhető.
 * - Végtelen ciklus ellen időkorlát védi a programot.
 */
/* A Pyodide helye. Saját szerveren is tárolható: az index.html-ben a runner.js elé írd be: <script>PY_BASE = "pyodide/";</script> */
var PY_BASE = window.PY_BASE || "https://cdn.jsdelivr.net/npm/pyodide@0.26.4/";
var pyState = { py: null, loading: null, fn: null };
var editors = {};      /* a szerkesztők állapota: azonosító -> {orig, task, tests} */
var RN_N = 0;

var PY_HARNESS = [
  "import sys, io, time, traceback, os, json",
  "def _fs_in(files):",
  "    before = set(os.listdir('.'))",
  "    for n, c in (json.loads(files) if files else []):",
  "        with open(n, 'w', encoding='utf-8', newline='\\n') as fh:",
  "            fh.write(c)",
  "    return before",
  "def _fs_out(before, skip=()):",
  "    import shutil",
  "    wr = {}",
  "    for n in sorted(set(os.listdir('.')) - before):",
  "        try:",
  "            if n not in skip and os.path.isfile(n):",
  "                with open(n, encoding='utf-8', errors='replace') as fh:",
  "                    wr[n] = fh.read(60000)",
  "            shutil.rmtree(n) if os.path.isdir(n) else os.remove(n)",
  "        except Exception:",
  "            pass",
  "    return wr",
  "class _Stop(BaseException):",
  "    pass",
  "class _Out:",
  "    def __init__(self):",
  "        self.p = []",
  "        self.n = 0",
  "    def write(self, s):",
  "        self.n += len(s)",
  "        if self.n > 20000:",
  "            raise _Stop('Túl sok kimenet: biztos, hogy nem végtelen ciklus van a programban?')",
  "        self.p.append(s)",
  "        return len(s)",
  "    def flush(self):",
  "        pass",
  "    def getvalue(self):",
  "        return ''.join(self.p)",
  "def _run(code, stdin_text, limit, seed=None, echo=False, sep=False, files=None):",
  "    _tur_reset()",
  "    out = _Out()",
  "    prompts = []",
  "    data = iter(stdin_text.split('\\n') if stdin_text != '' else [])",
  "    def fake_input(prompt=''):",
  "        if sep:",
  "            prompts.append(str(prompt))",
  "        else:",
  "            out.write(str(prompt))",
  "        try:",
  "            v = next(data)",
  "        except StopIteration:",
  "            raise EOFError('Nincs több bemenet. Írd a Bemenet mezőbe az input() által kért értékeket, soronként egyet.')",
  "        if echo and not sep:",
  "            out.write(v + '\\n')",
  "        return v",
  "    start = time.time()",
  "    cnt = [0]",
  "    def tracer(frame, event, arg):",
  "        cnt[0] += 1",
  "        if cnt[0] % 1000 == 0 and time.time() - start > limit:",
  "            raise _Stop('A program túl sokáig fut. Lehet, hogy végtelen ciklus van benne?')",
  "        return tracer",
  "    if seed is not None:",
  "        import random",
  "        random.seed(seed)",
  "    g = {'__name__': '__main__', 'input': fake_input}",
  "    err = ''",
  "    old = sys.stdout",
  "    sys.stdout = out",
  "    before = _fs_in(files)",
  "    wr = {}",
  "    try:",
  "        c = compile(code, 'program.py', 'exec')",
  "        sys.settrace(tracer)",
  "        try:",
  "            exec(c, g)",
  "        finally:",
  "            sys.settrace(None)",
  "    except _Stop as e:",
  "        err = str(e)",
  "    except BaseException as e:",
  "        lines = code.split('\\n')",
  "        fr = [f for f in traceback.extract_tb(e.__traceback__) if f.filename == 'program.py']",
  "        if fr:",
  "            err = 'Traceback (most recent call last):\\n'",
  "            for f in fr:",
  "                err += '  File \"program.py\", line %d, in %s\\n' % (f.lineno, f.name)",
  "                if 1 <= f.lineno <= len(lines):",
  "                    err += '    ' + lines[f.lineno - 1].strip() + '\\n'",
  "        err += ''.join(traceback.format_exception_only(type(e), e)).rstrip()",
  "    finally:",
  "        sys.stdout = old",
  "        wr = _fs_out(before, set(n for n, c in (json.loads(files) if files else [])))",
  "    return (out.getvalue(), err, '\\n'.join(prompts), json.dumps(wr))",
  "import json, types",
  "def _rp(v):",
  "    try:",
  "        if isinstance(v, str):",
  "            s = '\"' + v.replace('\\\\', '\\\\\\\\').replace('\"', '\\\\\"') + '\"'",
  "        else:",
  "            s = repr(v).replace(\"'\", '\"')",
  "    except Exception:",
  "        s = '?'",
  "    return s if len(s) <= 70 else s[:67] + '...'",
  "def _trace(code, stdin_text, limit, files=None):",
  "    _tur_reset()",
  "    out = _Out()",
  "    data = iter(stdin_text.split('\\n') if stdin_text != '' else [])",
  "    def fake_input(prompt=''):",
  "        out.write(str(prompt))",
  "        try:",
  "            v = next(data)",
  "        except StopIteration:",
  "            raise EOFError('Nincs több bemenet. Írd a Bemenet mezőbe az input() által kért értékeket, soronként egyet.')",
  "        if True:",
  "            out.write(v + '\\n')",
  "        return v",
  "    steps = []",
  "    start = time.time()",
  "    cnt = [0]",
  "    def snap(d):",
  "        r = {}",
  "        for k, v in list(d.items()):",
  "            if k.startswith('__') or v is fake_input or isinstance(v, (types.FunctionType, types.ModuleType, type)):",
  "                continue",
  "            r[k] = _rp(v)",
  "        return r",
  "    def tracer(frame, event, arg):",
  "        if frame.f_code.co_filename != 'program.py':",
  "            return None",
  "        cnt[0] += 1",
  "        if cnt[0] % 500 == 0 and time.time() - start > limit:",
  "            raise _Stop('A program túl sokáig fut.')",
  "        if event == 'line':",
  "            if len(steps) >= 400:",
  "                raise _Stop('trunc')",
  "            steps.append({'l': frame.f_lineno, 'v': snap(frame.f_locals), 'n': out.n, 'f': frame.f_code.co_name})",
  "        return tracer",
  "    g = {'__name__': '__main__', 'input': fake_input}",
  "    err = ''",
  "    trunc = False",
  "    old = sys.stdout",
  "    sys.stdout = out",
  "    before = _fs_in(files)",
  "    try:",
  "        c = compile(code, 'program.py', 'exec')",
  "        sys.settrace(tracer)",
  "        try:",
  "            exec(c, g)",
  "        finally:",
  "            sys.settrace(None)",
  "    except _Stop as e:",
  "        if str(e) == 'trunc':",
  "            trunc = True",
  "        else:",
  "            err = str(e)",
  "    except BaseException as e:",
  "        lines = code.split('\\n')",
  "        fr = [f for f in traceback.extract_tb(e.__traceback__) if f.filename == 'program.py']",
  "        if fr:",
  "            err = 'Traceback (most recent call last):\\n'",
  "            for f in fr:",
  "                err += '  File \"program.py\", line %d, in %s\\n' % (f.lineno, f.name)",
  "                if 1 <= f.lineno <= len(lines):",
  "                    err += '    ' + lines[f.lineno - 1].strip() + '\\n'",
  "        err += ''.join(traceback.format_exception_only(type(e), e)).rstrip()",
  "    finally:",
  "        sys.stdout = old",
  "        _fs_out(before)",
  "    return json.dumps({'steps': steps, 'out': out.getvalue(), 'err': err, 'trunc': trunc, 'end': snap(g)})"
].join("\n");

/* A Pyodide betöltése (csak egyszer, az első futtatáskor). */
function pyLoad() {
  if (pyState.fn) return Promise.resolve(pyState.fn);
  if (pyState.loading) return pyState.loading;
  pyState.loading = new Promise(function (res, rej) {
    var s = document.createElement("script");
    s.src = PY_BASE + "pyodide.js";
    s.onerror = function () { pyState.loading = null; rej(new Error("load")); };
    s.onload = function () {
      loadPyodide({ indexURL: PY_BASE }).then(function (p) {
        p.runPython(PY_HARNESS);
        p.runPython(PY_TURTLE);
        pyState.py = p; pyState.fn = p.globals.get("_run");
        res(pyState.fn);
      }).catch(function (e) { pyState.loading = null; rej(e); });
    };
    document.head.appendChild(s);
  });
  return pyState.loading;
}

/* Egy program futtatása: {out, err}. */
/* echo: a beolvasott értéket is kiírja a kérdés után (mint egy valódi konzolon); az ellenőrzések echo nélkül futnak.
   files: [[név, tartalom], ...] a futás idejére létrehozott szövegfájlok (a futás végén törlődnek, a program által készítettek is).
   sep: az input() kérdéseit nem a kimenetbe írja, hanem külön gyűjti (a pontozáshoz: prompts). */
function pyRun(code, stdin, seed, echo, sep, files) {
  return pyLoad().then(function (fn) {
    var r = fn(code, stdin || "", 5, seed == null ? null : seed, !!echo, !!sep, files && files.length ? JSON.stringify(files) : null), a = r.toJs();
    r.destroy();
    var td = pyState.py.globals.get("_tur_dump"), tj = td();
    td.destroy();
    return { out: a[0], err: a[1], prompts: a[2] || "", wr: a[3] ? JSON.parse(a[3]) : {}, tur: tj ? JSON.parse(tj) : null };
  });
}

var rnNorm = function (s) {
  var L = s.replace(/\r/g, "").split("\n").map(function (x) { return x.replace(/\s+$/, ""); });
  while (L.length && L[L.length - 1] === "") L.pop();
  return L.join("\n");
};

/* ---- a szerkesztő felülete ---- */

/* opt: {task:[i,j], tests:[[bemenet, kimenet],...], input:true/false, file:true/false, check:true/false} */
/* Gyorsbillentyűk telefonhoz: [kód, felirat, képernyőolvasós név] */
var QUICK_KEYS = [
  ["tab", "⇥", "Behúzás"], ["untab", "⇤", "Visszaléptetés"],
  [":", ":", "kettőspont"], ["()", "( )", "zárójelpár"], ["[]", "[ ]", "szögletes zárójelpár"], ['""', "\" \"", "idézőjelpár"],
  ["=", "=", "egyenlőségjel"], ["==", "==", "dupla egyenlőségjel"], ["#", "#", "kettőskereszt"], [".", ".", "pont"], [",", ",", "vessző"],
  ["+", "+", "plusz"], ["-", "-", "mínusz"], ["*", "*", "csillag"], ["/", "/", "per jel"], ["%", "%", "százalékjel"],
  ["<", "<", "kisebb jel"], [">", ">", "nagyobb jel"], ["_", "_", "alsó vonal"], ["{}", "{ }", "kapcsos zárójelpár"]
];

function rnHtml(code, opt) {
  opt = opt || {};
  var id = "rn" + (++RN_N);
  editors[id] = { orig: code, task: opt.task || null, tests: opt.tests || null, files: opt.files || null, model: opt.model || null, draw: opt.draw || null, robot: opt.robot || null };
  var inp = opt.input !== false;
  return '<div class="rn" id="' + id + '">' +
    '<div class="ed"><pre class="hlp" aria-hidden="true"></pre>' +
    '<textarea wrap="off" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="Python-kód" aria-describedby="' +
      id + 'h" rows="' + Math.max(4, Math.min(16, code.split("\n").length + 1)) + '" oninput="rnSync(\'' + id +
      '\')" onscroll="rnScroll(\'' + id + '\')" onkeydown="rnKey(event,\'' + id + '\')">' + esc(code) + '</textarea></div>' +
    '<p class="kbh" id="' + id + 'h">Billentyűzet: a Tab behúzást ad, a Shift+Tab visszaléptet, az Esc után a Tab kilép a szerkesztőből, a Ctrl+Enter futtat.</p>' +
    '<div class="qk" role="toolbar" aria-label="Gyorsbillentyűk a kódíráshoz">' + QUICK_KEYS.map(function (q, n) {
      return '<button type="button" aria-label="' + q[2] + '" onmousedown="event.preventDefault()" onclick="rnQuick(\'' + id + "'," + n + ')">' + esc(q[1]) + "</button>";
    }).join("") + "</div>" +
    (inp ? '<label class="rl" for="' + id + 'i">Bemenet (soronként egy érték)</label><textarea class="rin" id="' + id +
      'i" rows="2" spellcheck="false" placeholder="' + (opt.ph != null ? opt.ph : "pl.\n5\n12") + '">' + esc(opt.sin || "") + '</textarea>' : "") +
    '<div class="rb">' +
    '<button class="btn" onclick="rnRun(\'' + id + '\')">▶ Futtatás</button>' +
    (opt.check ? '<button class="btn ck" onclick="rnCheck(\'' + id + '\')">✔ Ellenőrzés</button>' : "") +
    (opt.notrace ? "" : '<button class="btn gh" onclick="rnTrace(\'' + id + '\')">🔍 Lépésenként</button>') +
    '<button class="btn gh" onclick="rnReset(\'' + id + '\')">↺ Eredeti kód</button>' +
    '<button class="btn gh" onclick="rnSave(\'' + id + '\')" title="A program letöltése .py fájlként">💾 Letöltés</button>' +
    (opt.share ? '<button class="btn gh" onclick="rnShare(\'' + id + '\')">🔗 Megosztás linkkel</button>' : "") +
    (opt.file ? '<label class="btn gh fl" title="Saját .py fájl feltöltése a szerkesztőbe">📎 Feltöltés<input type="file" accept=".py,.txt,text/plain" onchange="rnFile(event,\'' + id + '\')" hidden></label>' : "") +
    '</div><pre class="rout" aria-live="polite"></pre><div class="rres"></div><div class="rtr"></div></div>';
}

/* Kódelemzés: stílus- és hatékonysági megjegyzések egy működő programhoz (tools/analyze.py, ast alapján). Hibánál null. */
function pyAnalyze(code, model) {
  return pyLoad().then(function () {
    if (!pyState.an) {
      pyState.py.runPython(PY_ANALYZER + "\ndef _an(code, model=None):\n    import json\n    return json.dumps(analyze(code, model), ensure_ascii=False)");
      pyState.an = pyState.py.globals.get("_an");
    }
    return JSON.parse(pyState.an(code, model || null));
  }).catch(function () { return null; });
}
function anHtml(L) {
  if (!L) return "";
  if (!L.length) return '<p class="an ok">🔎 <b>Kódelemzés:</b> nem találtam megjegyzést, szép, tiszta megoldás!</p>';
  return '<details class="an" open><summary>🔎 Kódelemzés: ' + L.length + " megjegyzés a működő megoldásodhoz</summary><ul>" + L.map(function (x) {
    return '<li class="' + x.k + '"><span aria-hidden="true">' + (x.k === "w" ? "⚠️" : "💡") + '</span><span class="sr">' +
        (x.k === "w" ? "Javítandó: " : "Tipp: ") + "</span> " + (x.l ? "<code>" + x.l + ". sor</code> " : "") + esc(x.t) + "</li>";
  }).join("") + "</ul></details>";
}

/* A szerkesztő tartalmának letöltése .py fájlként. */
function rnSave(id) {
  var st = editors[id], t = $(id).querySelector("textarea");
  var name = st.task ? "feladat_" + st.task[0] + "_" + (+st.task[1] + 1) + ".py" : "program.py";
  var blob = new Blob([t.value.replace(/\n$/, "") + "\n"], { type: "text/x-python;charset=utf-8" });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  rnMsg($(id), "Mentve: " + name);
  State.sv = (State.sv || 0) + 1; checkBadges(); save();
}

/* A színezett réteg szinkronja a szövegmezővel. */
function rnSync(id) {
  var r = $(id), t = r.querySelector("textarea"), p = r.querySelector(".hlp");
  p.innerHTML = highlight(t.value) + "\n ";
  rnScroll(id);
}
function rnScroll(id) {
  var r = $(id), t = r.querySelector("textarea"), p = r.querySelector(".hlp");
  p.scrollTop = t.scrollTop; p.scrollLeft = t.scrollLeft;
}
/* Szöveg beszúrása a kurzorhoz (az a–b tartomány helyére) úgy, hogy a visszavonás (Ctrl+Z) is működjön. */
function rnPut(t, s, a, b) {
  t.focus({ preventScroll: true });
  if (a != null) t.setSelectionRange(a, b);
  var ok = false;
  try { ok = document.execCommand("insertText", false, s); } catch (x) {}
  if (!ok) { t.setRangeText(s, t.selectionStart, t.selectionEnd, "end"); t.dispatchEvent(new Event("input", { bubbles: true })); }
}

/* Behúzás (dir > 0) vagy visszaléptetés (dir < 0) a kijelölt soroknál; kijelölés nélkül a Tab 4 szóközt szúr be. */
function rnIndent(id, dir) {
  var t = $(id).querySelector("textarea"), v = t.value, a = t.selectionStart, b = t.selectionEnd, I = "    ";
  if (dir > 0 && a === b) { rnPut(t, I); return; }
  var ls = a > 0 ? v.lastIndexOf("\n", a - 1) + 1 : 0, e2 = b > a && v.charAt(b - 1) === "\n" ? b - 1 : b, le = v.indexOf("\n", e2);
  /* egy sor visszaléptetése: csak a sor eleji szóközöket töröljük (üres szöveg beszúrása helyett, ami Safariban és
     telefonon a kurzort az előző sor végére tehette), majd a kurzort kifejezetten visszatesszük */
  if (dir < 0 && (le < 0 ? v.length : le) >= b && v.slice(ls, Math.max(b, ls)).indexOf("\n") < 0) {
    var n = /^ {0,4}/.exec(v.slice(ls))[0].length;
    if (!n) { t.focus({ preventScroll: true }); t.setSelectionRange(a, b); return; }
    t.focus({ preventScroll: true });
    t.setSelectionRange(ls, ls + n);
    var ok = false;
    try { ok = document.execCommand("delete"); } catch (x) {}
    if (!ok || t.value.length !== v.length - n) { t.value = v; t.setRangeText("", ls, ls + n, "start"); t.dispatchEvent(new Event("input", { bubbles: true })); }
    t.setSelectionRange(Math.max(ls, a - n), Math.max(ls, b - n));
    return;
  }
  if (le < 0) le = v.length;
  var out = v.slice(ls, le).split("\n").map(function (l) { return dir > 0 ? I + l : l.replace(/^ {1,4}/, ""); }).join("\n");
  rnPut(t, out, ls, le);
  t.setSelectionRange(a === b ? Math.max(ls, a + out.length - (le - ls)) : ls, ls + out.length);
}

/* A telefonos gyorsbillentyű-sor gombjai. A párok (zárójel, idézőjel) közé teszik a kurzort, kijelölt szöveget körbevesznek. */
function rnQuick(id, n) {
  var q = QUICK_KEYS[n][0], t = $(id).querySelector("textarea");
  if (q === "tab") return rnIndent(id, 1);
  if (q === "untab") return rnIndent(id, -1);
  if (["()", "[]", '""', "{}"].indexOf(q) >= 0) {
    var a = t.selectionStart, b = t.selectionEnd, mid = t.value.slice(a, b);
    rnPut(t, q.charAt(0) + mid + q.charAt(1));
    t.setSelectionRange(mid ? a + mid.length + 2 : a + 1, mid ? a + mid.length + 2 : a + 1);
  } else rnPut(t, q);
}

/* Tab: behúzás, Shift+Tab: visszaléptetés, Esc után a Tab kilép a szerkesztőből (nem csapda a billentyűzetes használónak);
   az Enter megtartja a behúzást (kettőspont után eggyel mélyebb); Ctrl+Enter futtat. */
function rnKey(e, id) {
  var t = e.target, a = t.selectionStart, v = t.value;
  if (e.key === "Escape") { t.dataset.free = "1"; return; }
  if (e.key === "Tab") {
    if (t.dataset.free === "1") { delete t.dataset.free; return; }
    e.preventDefault(); rnIndent(id, e.shiftKey ? -1 : 1);
    return;
  }
  if (["Shift", "Control", "Alt", "Meta"].indexOf(e.key) < 0) delete t.dataset.free;
  if (e.key === "Enter" && !e.ctrlKey && !e.metaKey) {
    e.preventDefault();
    var ls = v.lastIndexOf("\n", a - 1) + 1, line = v.slice(ls, a), ind = /^ */.exec(line)[0];
    if (/:\s*$/.test(line)) ind += "    ";
    rnPut(t, "\n" + ind);
  } else if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
    e.preventDefault(); rnRun(id);
  }
}

function rnInit(root) {
  (root || document).querySelectorAll(".rn").forEach(function (r) { if (r.id) rnSync(r.id); });
  turTargets(root);
}

function rnMsg(r, s) { r.querySelector(".rout").textContent = s; }

function rnLoadErr(r) {
  rnMsg(r, "Nem sikerült betölteni a Python-futtatót. Internetkapcsolat kell hozzá (az első indításkor kb. 10 MB-ot tölt le).");
}

function rnRun(id) {
  if (editors[id] && editors[id].robot) return robotRun(id);
  var r = $(id), code = r.querySelector("textarea").value, i = r.querySelector(".rin");
  var first = !pyState.fn;
  rnMsg(r, first ? "A Python betöltődik… (az első alkalommal pár másodpercig tart)" : "Fut…");
  r.querySelector(".rres").innerHTML = "";
  r.querySelector(".rtr").innerHTML = "";
  pyRun(code, i ? i.value : "", null, true, false, editors[id].files).then(function (x) {
    r.querySelector(".rout").textContent = x.out + (x.err ? (x.out && !/\n$/.test(x.out) ? "\n" : "") +
        x.err : "") || (x.tur ? "(a program nem írt ki szöveget, a rajza alább látható)" : "(a program nem írt ki semmit)");
    r.querySelector(".rout").classList.toggle("er", !!x.err);
    r.querySelector(".rres").innerHTML = (x.err ? hibaMagyaraz(x.err, code) : "") + rnWrote(x.wr);
    if (x.tur) turDraw(r.querySelector(".rres"), x.tur);
  }).catch(function () { rnLoadErr(r); });
}
/* A program által létrehozott szövegfájlok megjelenítése (futtatás után). */
function rnWrote(wr) {
  return Object.keys(wr || {}).map(function (n) {
    var L = wr[n].split("\n"), more = L.length > 40;
    return '<details class="wf"><summary>📄 A program létrehozta a(z) <code>' + esc(n) + "</code> fájlt (" +
        (wr[n].match(/\n/g) || []).length + " sor)</summary><pre>" + esc(L.slice(0, 40).join("\n")) + (more ? "\n…" : "") + "</pre></details>";
  }).join("");
}

function rnReset(id) {
  var r = $(id); r.querySelector("textarea").value = editors[id].orig; rnSync(id);
  rnMsg(r, ""); r.querySelector(".rres").innerHTML = ""; r.querySelector(".rtr").innerHTML = "";
}

function rnFile(e, id) {
  var f = e.target.files[0], r = $(id);
  if (!f) return;
  if (f.size > 100000) { r.querySelector(".rres").innerHTML = '<span class="bd">A fájl túl nagy (legfeljebb 100 KB lehet).</span>'; return; }
  var fr = new FileReader();
  fr.onload = function () { r.querySelector("textarea").value = String(fr.result).replace(/\r\n?/g, "\n"); rnSync(id); rnMsg(r, "Betöltve: " +
      f.name + ". Most futtathatod vagy ellenőrizheted."); };
  fr.readAsText(f);
  e.target.value = "";
}

/* A feladat tesztjeinek lefuttatása sorban. */
function rnCheck(id) {
  if (editors[id] && editors[id].task && editors[id].task[0] === "0-0" && LAP && LAP.nf) return;
  if (editors[id] && editors[id].task && locked(editors[id].task[0], editors[id].task[1])) return;   /* megoldott feladat: nem adható be újra */
  var r = $(id), st = editors[id], code = r.querySelector("textarea").value, res = r.querySelector(".rres");
  if (st.draw) return rnCheckDraw(id, r, st, code, res);
  var T = st.tests, k = 0;
  rnMsg(r, !pyState.fn ? "A Python betöltődik…" : "Tesztelés…");
  res.innerHTML = "";
  (function next() {
    if (k >= T.length) {
      rnMsg(r, "");
      res.innerHTML = '<span class="gd">Mind a ' + T.length + ' teszt sikerült!</span><div class="ana"></div>';
      if (st.task) onCorrect(st.task[0], st.task[1]);
      pyAnalyze(code, st.model).then(function (L) { var a = res.querySelector(".ana"); if (a) a.innerHTML = anHtml(L); });
      return;
    }
    var t = T[k];
    /* t[2]: a tesztadatot adó első sorok (lecserélik a kód elejét), t[3]: véletlen mag */
    var c2 = t[2] ? t[2] + "\n" + code.split("\n").slice(t[2].split("\n").length).join("\n") : code;
    pyRun(c2, t[0], t[3], false, false, t[4] || st.files).then(function (x) {
      if (!x.err && rnNorm(x.out) === rnNorm(t[1])) { k++; return next(); }
      rnMsg(r, "");
      if (st.task) bad(st.task[0], st.task[1]);
      res.innerHTML = '<span class="bd">A(z) ' + (k + 1) + '. teszten (' + T.length + '-ből) nem jó a program.</span>' +
        (t[0] !== "" ? "<b>Bemenet</b><pre>" + esc(t[0]) + "</pre>" : "") +
        "<b>Várt kimenet</b><pre>" + esc(t[1]) + "</pre>" +
        "<b>A te kimeneted</b><pre>" + esc(x.out + (x.err ? (x.out && !/\n$/.test(x.out) ? "\n" : "") + x.err : "")) + "</pre>" +
        (x.err ? hibaMagyaraz(x.err, c2) : "");
    }).catch(function () { rnLoadErr(r); });
  })();
}

/* Rajzfeladat ellenőrzése: a diák rajza egyezik-e a minta rajzával (turCompare, js/turtle.js). */
function rnCheckDraw(id, r, st, code, res) {
  rnMsg(r, !pyState.fn ? "A Python betöltődik…" : "A rajz ellenőrzése…");
  res.innerHTML = "";
  pyRun(code, "", null, false, false, null).then(function (x) {
    rnMsg(r, x.err ? x.err : "");
    r.querySelector(".rout").classList.toggle("er", !!x.err);
    if (x.err) { res.innerHTML = hibaMagyaraz(x.err, code); if (st.task) bad(st.task[0], st.task[1]); return; }
    if (!x.tur) { res.innerHTML = '<span class="bd">A program nem rajzolt semmit. Nem maradt le az <code>import turtle</code> vagy a rajzoló utasítás?</span>'; if (st.task) bad(st.task[0], st.task[1]); return; }
    var c = turCompare(st.draw, x.tur);
    if (c.ok) {
      res.innerHTML = '<span class="gd">A rajzod megegyezik a mintával!</span><div class="ana"></div>';
      turDraw(res, x.tur);
      if (st.task) onCorrect(st.task[0], st.task[1]);
      pyAnalyze(code, st.model).then(function (L) { var a = res.querySelector(".ana"); if (a) a.innerHTML = anHtml(L); });
      return;
    }
    if (st.task) bad(st.task[0], st.task[1]);
    var pc = Math.round(c.shape * 100);
    res.innerHTML = '<span class="bd">' + (!c.bg ? "A háttér színe nem olyan, mint a mintán." : c.shape >= 0.96 ?
        "Az alakzat jó, de valamelyik vonal vagy kitöltés színe más, mint a mintán." :
        "A rajzod még eltér a mintától (kb. " + pc + "%-ban egyezik). Nézd meg, hol más: a méret, a fordulás szöge, a kezdőpont vagy a vonalak száma?") + "</span>" +
      '<div class="tcmp"><div><b>A minta</b><div class="tcm"></div></div><div><b>A te rajzod</b><div class="tcy"></div></div></div>';
    turDraw(res.querySelector(".tcm"), st.draw);
    turDraw(res.querySelector(".tcy"), x.tur);
  }).catch(function () { rnLoadErr(r); });
}

/* A leckék kódpéldái alatti „Kipróbálom” gomb: megnyitja / bezárja a szerkesztőt. */
/* ---- megosztás linkkel: a kód (és a bemenet) a link # utáni részébe kerül, így szerver nélkül is működik ---- */
function b64e(t) {
  var u = new TextEncoder().encode(t), b = "";
  for (var i = 0; i < u.length; i++) b += String.fromCharCode(u[i]);
  return btoa(b).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function b64d(t) {
  var b = atob(t.replace(/-/g, "+").replace(/_/g, "/")), u = new Uint8Array(b.length);
  for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  return new TextDecoder().decode(u);
}
function rnShare(id) {
  var r = $(id), code = r.querySelector("textarea").value, i = r.querySelector(".rin");
  var url = location.href.split("#")[0] + "#k=" + b64e(JSON.stringify({ c: code, i: i ? i.value : "" }));
  if (url.length > 7000) { toast("A program túl hosszú ahhoz, hogy linkbe férjen. Töltsd le (💾 Letöltés), és a fájlt küldd el."); return; }
  var done = function () { toast("A link a vágólapra került. Aki megnyitja, a Kódszerkesztőben látja a programodat."); };
  var fb = function () {
    var box = r.querySelector(".rres");
    box.innerHTML = '<p class="fb">Másold ki ezt a linket:</p><input class="o shin" readonly value="' + esc(url) +
        '" aria-label="Megosztható link" onfocus="this.select()">';
    var inp = box.querySelector("input"); inp.focus(); inp.select();
  };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, fb); else fb();
}

function rnTry(btn, code) {
  var w = btn.parentNode, box = w.nextElementSibling;
  var open = box.innerHTML && box.dataset.m !== "p";
  rnClose(w, box);
  if (open) return;
  box.dataset.m = "r";
  box.innerHTML = rnHtml(code, { input: /input\(/.test(code) });
  rnInit(box); btn.textContent = "✕ Bezárás";
}
function rnClose(w, box) {
  box.innerHTML = ""; box.dataset.m = "";
  var b = w.querySelectorAll("button");
  b[0].textContent = "▶ Kipróbálom";
  if (b[1]) b[1].textContent = "🔮 Előbb tippelek";
}

/* ---- Jóslás futtatás előtt: a diák megtippeli a kimenetet, aztán a program lefut, és összevetjük ---- */
/* Csak olyan példára, amelynek kimenete determinisztikus, nincs bemenete, és kiír valamit. */
function predOk(c) { return /\bprint\(/.test(c) && !/input\(|random|time|open\(/.test(c) && c.split("\n").length <= 14; }
/* A sor végi megjegyzések (amelyek gyakran az eredményt írják) a tippelés idejére elrejtődnek. */
function predCode(c) {
  return c.split("\n").map(function (l) {
    var i = l.indexOf("#");
    if (i <= 0 || /^\s*#/.test(l)) return l;
    var a = l.slice(0, i);
    return (a.split('"').length % 2 === 1 && a.split("'").length % 2 === 1) ? a.replace(/\s+$/, "") : l;
  }).join("\n");
}
function predKey(c) { var h = 0; for (var i = 0; i < c.length; i++) h = (h * 31 + c.charCodeAt(i)) | 0; return "p" + h; }
function rnPredict(btn, code) {
  var w = btn.parentNode, box = w.nextElementSibling;
  var open = box.innerHTML && box.dataset.m === "p";
  rnClose(w, box);
  if (open) return;
  var id = "pr" + (++RN_N);
  box.dataset.m = "p";
  box.innerHTML = '<div class="pred" id="' + id +
      '"><p><b>Mit ír ki a program?</b> Előbb írd le a tippedet, aztán futtasd, és hasonlítsd össze a kettőt. A sor végi megjegyzéseket most elrejtettük.</p>' +
    "<pre>" + highlight(dblQuotes(predCode(code))) + '</pre><label class="rl" for="' + id +
      'g">Szerinted mit ír ki? (soronként egy kiírás; ha hibát vársz, írd le a hiba nevét)</label>' +
    '<textarea class="rin" id="' + id + 'g" rows="3" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea>' +
    '<div class="rb"><button class="btn" onclick="predGo(\'' + id + '\')">▶ Futtatás és összevetés</button></div>' +
    '<div class="pres" aria-live="polite"></div></div>';
  editors[id] = { code: code };
  btn.textContent = "✕ Bezárás";
  $(id + "g").focus();
}
function predGo(id) {
  var r = $(id), code = editors[id].code, g = $(id + "g").value, res = r.querySelector(".pres");
  if (g.trim() === "") { res.innerHTML = '<p class="fb">Írj be egy tippet, mielőtt lefuttatod: ettől lesz belőle gyakorlás.</p>'; $(id + "g").focus(); return; }
  res.textContent = pyState.fn ? "Fut…" : "A Python betöltődik… (az első alkalommal pár másodpercig tart)";
  pyRun(code, "", null, false, false, null).then(function (x) {
    var ok, want;
    if (x.err) {
      var m = /(\w*Error)[^\n]*$/.exec(x.err.trim());
      want = x.err.trim().split("\n").pop();
      ok = !!m && g.toLowerCase().indexOf(m[1].toLowerCase()) >= 0;
    } else {
      want = x.out;
      ok = rnNorm(g) === rnNorm(x.out);
    }
    State.pg = (State.pg || 0) + 1;
    var key = predKey(code), xp = 0;
    if (ok) {
      State.pc = (State.pc || 0) + 1;
      State.pk = State.pk || {};
      if (!State.pk[key]) { State.pk[key] = 1; xp = gain(3); touch(); }
    }
    checkBadges(); save(); updateHeader();
    var cmp = '<div class="pcmp"><div><b>A te tipped</b><pre>' + (esc(g) || " ") + "</pre></div><div><b>" +
        (x.err ? "A program hibával áll le" : "A program kimenete") + "</b><pre" + (x.err ? ' class="er"' : "") + ">" +
        (esc(want) || "(nem írt ki semmit)") + "</pre></div></div>";
    res.innerHTML = '<p class="fb ' + (ok ? "pok" : "pno") + '">' + (ok ? "🎯 Eltaláltad!" + (xp ? " +" + xp +
        " XP" : "") : "Nem egészen. A különbségből tanulsz a legtöbbet.") + "</p>" + cmp +
      (ok ? "" : '<button class="btn gh" onclick="predStep(\'' + id + '\')">🔍 Nézzük lépésenként</button>') + '<div class="pst"></div>';
    if (ok && !reduced()) fxTask(r, "win");
  }).catch(function () { res.textContent = "Nem sikerült betölteni a Python-futtatót. Internetkapcsolat kell hozzá."; });
}
/* Ha a tipp nem jött be: ugyanaz a példa lépésenkénti nyomkövetéssel */
function predStep(id) {
  var st = $(id).querySelector(".pst");
  st.innerHTML = rnHtml(editors[id].code, { input: false });
  var n = st.querySelector(".rn");
  rnInit(st);
  rnTrace(n.id);
}

/* Futtatható-e a kódrészlet? (a pszeudokód, hibaüzenet, mintakimenet nem az) */
var runnable = function (c) { return !/^(START|\d\.|Be:|Ki:|Algoritmus|Eljárás|Függvény|Ciklus |Elágazás|\w*Error:|Mintakimenet|>>>|Traceback)/m.test(c) && !/^\.\.\.|\.\.\.$/m.test(c); };

/* ---- lépésenkénti futtatás ---- */
function pyTrace(code, stdin, files) {
  return pyLoad().then(function () {
    var f = pyState.py.globals.get("_trace"), s = f(code, stdin || "", 5, files && files.length ? JSON.stringify(files) : null);
    f.destroy();
    return JSON.parse(s);
  });
}

function rnTrace(id) {
  var r = $(id), code = r.querySelector("textarea").value, i = r.querySelector(".rin");
  rnMsg(r, !pyState.fn ? "A Python betöltődik… (az első alkalommal pár másodpercig tart)" : "Nyomkövetés…");
  r.querySelector(".rres").innerHTML = "";
  r.querySelector(".rtr").innerHTML = "";
  pyTrace(code, i ? i.value : "", editors[id].files).then(function (t) {
    rnMsg(r, "");
    State.tr = (State.tr || 0) + 1; checkBadges(); save();
    editors[id].tr = { t: t, code: code.split("\n"), k: 0 };
    rnTrFrame(id, t.steps.length);
    rnTr(id, 0);
  }).catch(function () { rnLoadErr(r); });
}

/* A nyomkövető keretét (gombok, csúszka) egyszer építjük fel, lépésenként csak a tartalmát frissítjük:
   így a megnyomott gomb és a húzott csúszka nem cserélődik le, és az elrendezés sem ugrál. */
function rnTrFrame(id, N) {
  $(id).querySelector(".rtr").innerHTML = '<div class="tr">' +
    '<div class="trc"></div>' +
    '<div class="trb"><button class="btn gh" aria-label="Az első lépés" onclick="rnTr(\'' + id + "',0)\">⏮</button>" +
    '<button class="btn gh" aria-label="Előző lépés" onclick="rnTrGo(\'' + id + "',-1)\">◀</button>" +
    '<button class="btn" onclick="rnTrGo(\'' + id + "',1)\">▶ Következő</button>" +
    '<button class="btn gh" aria-label="Az utolsó lépés" onclick="rnTr(\'' + id + "'," + N + ')">⏭</button>' +
    '<span class="tn"></span></div>' +
    '<input type="range" aria-label="Lépés" min="0" max="' + N + '" value="0" oninput="rnTr(\'' + id + '\',+this.value)">' +
    '<p class="trn"></p><div class="trg"></div><div class="tre"></div></div>';
}
function rnTrGo(id, d) { rnTr(id, editors[id].tr.k + d); }

/* A változó típusa az értékének szöveges alakjából (a nyomkövető idézőjeles, repr-szerű alakot ad). */
function vtype(v) {
  if (/^-?\d+$/.test(v)) return "int";
  if (/^-?(\d+\.\d*|\.\d+|\d+(\.\d+)?e[+-]?\d+|inf|nan)$/i.test(v)) return "float";
  if (v === "True" || v === "False") return "bool";
  if (v === "None") return "None";
  if (v.charAt(0) === '"') return "str";
  if (v.charAt(0) === "[") return "list";
  if (v.charAt(0) === "(") return "tuple";
  if (v.charAt(0) === "{") return /:/.test(v) ? "dict" : "set";
  return "érték";
}

/* A k. lépés kirajzolása: a következőnek végrehajtandó sor, a változók és a kimenet addig. */
function rnTr(id, k) {
  var r = $(id), st = editors[id].tr, t = st.t, N = t.steps.length;
  k = Math.max(0, Math.min(N, k));
  st.k = k;
  var q = function (c) { return r.querySelector(".rtr ." + c); };
  var fin = k >= N, s = fin ? null : t.steps[k], vars = fin ? t.end : s.v;
  var prev = k > 0 ? t.steps[k - 1].v : {};
  var lines = st.code.map(function (ln, i) {
    return '<div class="tl' + (!fin && i + 1 === s.l ? " cur" : "") + '"><span class="ln">' + (i + 1) + "</span>" + (highlight(ln) || " ") + "</div>";
  }).join("");
  var names = Object.keys(vars);
  var vt = names.length ? '<div class="vbx">' + names.map(function (n) {
    var ch = prev[n] !== vars[n], ty = vtype(vars[n]);
    return '<div class="vb' + (ch ? " ch" : "") + '"><span class="vn">' + esc(n) + '</span><span class="vv">' + esc(vars[n]) + '</span><span class="vt">' + ty +
      (ch ? (prev[n] !== undefined ? " · előtte: " + esc(prev[n]) : " · új") : "") + "</span></div>";
  }).join("") + "</div>" : '<span class="mut">(még nincs változó)</span>';
  var out = fin ? t.out : t.out.slice(0, s.n);
  var note = fin ? (t.err ? "A program hibával állt le." : t.trunc ? "A nyomkövetés 400 lépés után megállt." : "A program véget ért.") :
    "A kiemelt sor <b>végrehajtás előtt</b> áll: a változók az eddigi lépések eredményét mutatják." +
        (s.f !== "<module>" ? " (függvény: <code>" + esc(s.f) + "</code>)" : "");
  var cur = q("trc"), sc = cur.scrollTop;
  cur.innerHTML = lines;
  cur.scrollTop = sc;
  q("tn").textContent = (k + 1) + " / " + (N + 1);
  var sl = r.querySelector(".rtr input[type=range]");
  if (+sl.value !== k) sl.value = k;
  q("trn").innerHTML = note;
  q("trg").innerHTML = '<div><b>Változók</b>' + vt + '</div><div><b>Kimenet eddig</b><pre>' + (esc(out) || " ") + "</pre></div>";
  q("tre").innerHTML = fin && t.err ? '<pre class="rout er">' + esc(t.err) + "</pre>" + hibaMagyaraz(t.err, st.code.join("\n")) : "";
}
