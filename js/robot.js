/*
 * Robot-labirintus: a diák Python-kóddal vezet egy robotot egy rácson a célig (🏁), útközben gyémántokat (💎) gyűjthet.
 * A robot a Python oldalon lép (PY_ROBOT): így a fal_elotte() és a többi érzékelő a program futása közben is a valódi
 * helyzetet látja. A lépéseket egy listába gyűjti, a futás végén a JS lejátssza őket (robotPlay).
 * Egy pálya: {id, t (cím), d (leírás, HTML), map (sorok: # fal, . út, S indulás, G cél, * gyémánt) vagy maps (több
 * változat: a programnak mindegyiken célba kell érnie), dir (az indulási irány: 0 jobbra, 1 le, 2 balra, 3 fel),
 * code (kezdőkód), m (mintamegoldás: a 3 csillaghoz legfeljebb ennyi sor kell), tip}.
 * Haladás: State.rb = {pálya azonosítója: csillagok száma}.
 */
var PY_ROBOT = String.raw`
import builtins, json
class RobotHiba(_Stop):
    pass
_RB = {}
_RB_DIRS = [(1, 0), (0, 1), (-1, 0), (0, -1)]
_RB_DNAME = ["jobbra", "lefelé", "balra", "felfelé"]
def _rb_fal(dx, dy):
    x = _RB["x"] + dx
    y = _RB["y"] + dy
    g = _RB["map"]
    return y < 0 or y >= len(g) or x < 0 or x >= len(g[y]) or g[y][x] == "#"
def _rb_log(e):
    _RB["log"].append(e)
    if len(_RB["log"]) > 1500:
        raise RobotHiba("Túl sok lépés: lehet, hogy a robot végtelen ciklusban van?")
def elore(n=1):
    for i in range(n):
        dx, dy = _RB_DIRS[_RB["d"]]
        if _rb_fal(dx, dy):
            _rb_log(["x", _RB["x"], _RB["y"], _RB["d"]])
            raise RobotHiba("Bumm! A robot falnak ütközött, amikor " + _RB_DNAME[_RB["d"]] + " akart lépni.")
        _RB["x"] += dx
        _RB["y"] += dy
        _rb_log(["m", _RB["x"], _RB["y"], _RB["d"]])
def balra():
    _RB["d"] = (_RB["d"] + 3) % 4
    _rb_log(["t", _RB["x"], _RB["y"], _RB["d"]])
def jobbra():
    _RB["d"] = (_RB["d"] + 1) % 4
    _rb_log(["t", _RB["x"], _RB["y"], _RB["d"]])
def fal_elotte():
    return _rb_fal(*_RB_DIRS[_RB["d"]])
def fal_balra():
    return _rb_fal(*_RB_DIRS[(_RB["d"] + 3) % 4])
def fal_jobbra():
    return _rb_fal(*_RB_DIRS[(_RB["d"] + 1) % 4])
def celban():
    return _RB["map"][_RB["y"]][_RB["x"]] == "G"
def gyemant_itt():
    return (_RB["x"], _RB["y"]) in _RB["gems"]
def gyemantok():
    return len(_RB["gems"])
def felvesz():
    p = (_RB["x"], _RB["y"])
    if p not in _RB["gems"]:
        _rb_log(["n", _RB["x"], _RB["y"], _RB["d"]])
        raise RobotHiba("Itt nincs gyémánt, amit fel lehetne venni.")
    _RB["gems"].discard(p)
    _RB["got"] += 1
    _rb_log(["g", _RB["x"], _RB["y"], _RB["d"]])
_RB_FN = [elore, balra, jobbra, fal_elotte, fal_balra, fal_jobbra, celban, gyemant_itt, gyemantok, felvesz]
def _rb_setup(js):
    d = json.loads(js)
    g = d["map"]
    _RB.clear()
    _RB.update({"map": g, "d": d["dir"], "log": [], "got": 0, "gems": set()})
    for y in range(len(g)):
        for x in range(len(g[y])):
            if g[y][x] == "S":
                _RB["x"], _RB["y"] = x, y
            elif g[y][x] == "*":
                _RB["gems"].add((x, y))
    for f in _RB_FN:
        setattr(builtins, f.__name__, f)
def _rb_done():
    for f in _RB_FN:
        if hasattr(builtins, f.__name__):
            delattr(builtins, f.__name__)
    return json.dumps({"log": _RB["log"], "goal": celban(), "left": len(_RB["gems"]), "got": _RB["got"]})
`;

var ROBOT_LEVELS = [
  { id: "r1", t: "Első lépések", dir: 0,
    map: ["#######", "#S...G#", "#######"],
    d: "Vezesd a robotot a zászlóig! Az <code>elore()</code> egyet lép előre, az <code>elore(3)</code> hármat.",
    code: "elore()\n", m: "elore(4)\n" },
  { id: "r2", t: "Kanyar", dir: 0,
    map: ["#######", "#S..###", "###.###", "###..G#", "#######"],
    d: "A robot helyben fordul: <code>balra()</code> és <code>jobbra()</code>. A fordulás a robot saját irányához képest történik!",
    code: "elore(2)\n", m: "elore(2)\njobbra()\nelore(2)\nbalra()\nelore(2)\n" },
  { id: "r3", t: "Lépcső", dir: 0,
    map: ["########", "#S.#####", "##..####", "###..###", "####..##", "#####.G#", "########"],
    d: "Ugyanaz a négy lépés ismétlődik: egy <code>for</code> ciklussal sokkal rövidebb a program.",
    code: "for i in range(4):\n    elore()\n", m: "for i in range(4):\n    elore()\n    jobbra()\n    elore()\n    balra()\nelore()\n",
    tip: "Egy lépcsőfok: előre, jobbra, előre, balra." },
  { id: "r4", t: "Gyémántsor", dir: 0,
    map: ["############", "#S********G#", "############"],
    d: "Minden mezőn gyémánt van: lépj rá, és vedd fel a <code>felvesz()</code> utasítással! A pálya akkor kész, ha mindegyiket összeszedted, és a zászlónál vagy.",
    code: "", m: "for i in range(8):\n    elore()\n    felvesz()\nelore()\n" },
  { id: "r5", t: "Ismeretlen folyosó", dir: 0,
    maps: [["########", "#S....G#", "########"], ["#####", "#S.G#", "#####"], ["#############", "#S.........G#", "#############"]],
    d: "A folyosó minden futtatásnál más hosszú (három változaton is kipróbáljuk). A <code>celban()</code> igaz, ha a robot a zászlón áll: menj, <b>amíg</b> nem vagy célban!",
    code: "", m: "while not celban():\n    elore()\n", tip: "<code>while not celban():</code>" },
  { id: "r6", t: "Fal előtt fordulj", dir: 0,
    maps: [["######", "#S...#", "####.#", "####G#", "######"], ["########", "#S.....#", "######.#", "######.#", "#G.....#", "########"]],
    d: "A <code>fal_elotte()</code> igaz, ha a robot előtt fal van. Ha fal van előtted, fordulj jobbra, különben lépj előre, és ismételd, amíg célba nem érsz.",
    code: "while not celban():\n", m: "while not celban():\n    if fal_elotte():\n        jobbra()\n    else:\n        elore()\n" },
  { id: "r7", t: "Gyémántvadász", dir: 0,
    maps: [["###########", "#S.*..**.G#", "###########"], ["########", "#S**.*G#", "########"], ["#######", "#S...G#", "#######"]],
    d: "Hol van gyémánt? A <code>gyemant_itt()</code> megmondja. Gyűjtsd össze mindet, bármelyik pályaváltozaton!",
    code: "while not celban():\n    elore()\n", m: "while not celban():\n    elore()\n    if gyemant_itt():\n        felvesz()\n" },
  { id: "r8", t: "Csigaház", dir: 0,
    map: ["#########", "#S......#", "#######.#", "#.....#.#", "#.###.#.#", "#.#G..#.#", "#.......#", "#########"],
    d: "Egy oldal: előre valahányat, aztán jobbra fordulás. Készíts függvényt: <code>def oldal(n):</code>, és hívd meg a megfelelő hosszakkal (vagy egy listán végigmenve).",
    code: "def oldal(n):\n    elore(n)\n    jobbra()\n\noldal(6)\n", m: "def oldal(n):\n    elore(n)\n    jobbra()\n\nfor n in [6, 5, 6, 3, 4, 2]:\n    oldal(n)\nelore(2)\n",
    tip: "Számold meg, hány mezőt kell menni az egyes kanyarok között: 6, 5, 6, …" },
  { id: "r9", t: "Jobbkéz-szabály", dir: 0,
    maps: [["#########", "#S..#...#", "##.##.#.#", "#..#..#.#", "#.##.##.#", "#....#G.#", "#########"],
      ["#########", "#S......#", "#.#####.#", "#.#G..#.#", "#.###.#.#", "#.....#.#", "#########"]],
    d: "Labirintus, kétféle változatban. A biztos módszer: tartsd a jobb kezed a falon! Ha jobbra nincs fal, fordulj jobbra és lépj; különben ha előtted nincs fal, lépj előre; különben fordulj balra. A <code>fal_jobbra()</code> és a <code>fal_balra()</code> is a segítségedre lesz.",
    code: "while not celban():\n", m: "while not celban():\n    if not fal_jobbra():\n        jobbra()\n        elore()\n    elif not fal_elotte():\n        elore()\n    else:\n        balra()\n" },
  { id: "r10", t: "Kincses labirintus", dir: 0,
    maps: [["#########", "#S.*#..*#", "##.##.#.#", "#*.#..#.#", "#.##*##.#", "#....#G.#", "#########"],
      ["#########", "#S..*...#", "#.#####.#", "#*#G.*#*#", "#.###.#.#", "#..*..#.#", "#########"]],
    d: "Az utolsó próba: a labirintusban gyémántok is vannak, és mindet össze kell szedni, mielőtt a zászlóhoz érsz. A jobbkéz-szabály előbb-utóbb mindenhová elvisz, de lehet, hogy a zászlóhoz előbb érsz oda, mint az utolsó gyémánthoz! A <code>gyemantok()</code> megmondja, hány gyémánt van még a pályán.",
    code: "while not celban():\n", m: "while not celban() or gyemantok() > 0:\n    if gyemant_itt():\n        felvesz()\n    if not fal_jobbra():\n        jobbra()\n        elore()\n    elif not fal_elotte():\n        elore()\n    else:\n        balra()\n" }
];

/* ---- haladás ---- */
function rbStars(id) { return (State.rb && State.rb[id]) || 0; }
function rbTotal() { return ROBOT_LEVELS.reduce(function (s, l) { return s + rbStars(l.id); }, 0); }
function rbDoneN() { return ROBOT_LEVELS.filter(function (l) { return rbStars(l.id) > 0; }).length; }
function rbOpen(i) { return i === 0 || rbStars(ROBOT_LEVELS[i - 1].id) > 0; }
function rbMaps(lv) { return lv.maps || [lv.map]; }
/* a program „hossza”: a nem üres, nem megjegyzés sorok száma */
function rbLines(code) { return code.split("\n").filter(function (l) { return l.trim() && !/^\s*#/.test(l); }).length; }
function rbStarHtml(n, max) {
  var s = "";
  for (var i = 0; i < (max || 3); i++) s += '<span class="rbs' + (i < n ? " on" : "") + '">⭐</span>';
  return '<span class="rbst" role="img" aria-label="' + n + ' csillag a 3-ból">' + s + "</span>";
}

/* ---- pályaválasztó ---- */
function robots() {
  reviewMode = false;
  scrollTo(0, 0);
  setV(pgCard("", "🤖 Robot-labirintus", "home()", "Összes téma") +
    "<p>Vezesd a robotot Python-kóddal a zászlóig! A pályák egyre nehezebbek: előbb csak lépni és fordulni kell, aztán jönnek a " +
    "<b>ciklusok</b>, a <b>feltételek</b> és a <b>függvények</b>. Egy pálya akkor nyílik meg, ha az előzőt teljesítetted. " +
    "Minél rövidebb a programod, annál több csillagot kapsz (a 3 csillaghoz a mintamegoldás hossza kell).</p>" +
    '<p class="mut">' + rbDoneN() + "/" + ROBOT_LEVELS.length + " pálya kész · " + rbTotal() + "/" + ROBOT_LEVELS.length * 3 + " csillag</p>" +
    '<div class="rbl">' + ROBOT_LEVELS.map(function (l, i) {
      var op = rbOpen(i), st = rbStars(l.id);
      return '<button class="rbc' + (st ? " d" : "") + '"' + (op ? ' onclick="robotLevel(\'' + l.id + '\')"' : " disabled") + ">" +
        '<b class="rbn" aria-hidden="true">' + (i + 1) + "</b><span class=\"rbt\">" + esc(l.t) + "</span>" +
        (op ? rbStarHtml(st) : '<span class="rbk">🔒 zárva</span>') + (op ? "" : '<span class="sr">: előbb az előző pályát teljesítsd</span>') + "</button>";
    }).join("") + "</div>" +
    '<div class="kb"><b>💡 A robot utasításai</b><p>' + RB_HELP + "</p></div></div>", "nar");
}
var RB_HELP = "<code>elore()</code> / <code>elore(3)</code>: lépés előre · <code>balra()</code>, <code>jobbra()</code>: fordulás helyben · " +
  "<code>fal_elotte()</code>, <code>fal_balra()</code>, <code>fal_jobbra()</code>: igaz, ha arra fal van · <code>celban()</code>: igaz, ha a zászlón állsz · " +
  "<code>gyemant_itt()</code>: igaz, ha gyémánton állsz · <code>felvesz()</code>: felveszi a gyémántot · <code>gyemantok()</code>: hány gyémánt van még a pályán.";

/* ---- egy pálya ---- */
var RB = { lv: null, k: 0, timer: 0, speed: 260 };
function rbLevelById(id) { return ROBOT_LEVELS.filter(function (l) { return l.id === id; })[0]; }
function robotLevel(id) {
  var lv = rbLevelById(id), i = ROBOT_LEVELS.indexOf(lv);
  if (!lv || !rbOpen(i)) return robots();
  reviewMode = false;
  scrollTo(0, 0);
  RB.lv = lv; RB.k = 0; clearTimeout(RB.timer);
  var M = rbMaps(lv), saved = null;
  try { saved = localStorage.getItem("pyt-rb-" + id); } catch (e) {}
  var next = ROBOT_LEVELS[i + 1];
  setV(pgCard("", "🤖 " + (i + 1) + ". pálya: " + esc(lv.t), "robots()", "Robot-labirintus") +
    '<p class="mut">' + rbStarHtml(rbStars(id)) + " · a 3 csillaghoz legfeljebb " + rbLines(lv.m) + " soros program kell</p>" +
    "<p>" + lv.d + "</p>" + (lv.tip ? '<details class="rbtip"><summary>💡 Tipp</summary><p>' + lv.tip + "</p></details>" : "") +
    '<div class="rbw">' +
      '<div class="rbleft">' +
        (M.length > 1 ? '<div class="tabs rbv" role="group" aria-label="Pályaváltozatok">' + M.map(function (_, k) {
          return '<button class="' + (k ? "" : "on") + '" aria-pressed="' + !k + '" onclick="rbShow(' + k + ')">' + (k + 1) + ". változat</button>"; }).join("") + "</div>" : "") +
        '<div class="rbb" id="rbb"></div>' +
        '<div class="rbsp"><label for="rbspd">Sebesség</label> <select id="rbspd" class="o" onchange="RB.speed=+this.value">' +
          [[500, "lassú"], [260, "közepes"], [110, "gyors"]].map(function (s) { return '<option value="' + s[0] + '"' + (s[0] === RB.speed ? " selected" : "") + ">" + s[1] + "</option>"; }).join("") + "</select></div>" +
      "</div>" +
      '<div class="rbright"><h3 class="rbh">A program</h3>' + rnHtml(saved || lv.code, { input: false, robot: id, notrace: true, file: false }) +
        '<p class="rbres" id="rbres" aria-live="polite"></p>' +
        (next ? '<p class="acts"><button class="btn gh" id="rbnext" onclick="robotLevel(\'' + next.id + '\')"' + (rbStars(id) ? "" : " hidden") + ">Következő pálya →</button></p>" : "") +
      "</div>" +
    "</div>" +
    '<details class="kb rbhelp"><summary>📖 A robot utasításai</summary><p>' + RB_HELP + "</p></details></div>", "nar");
  rnInit();
  rbShow(0);
}
/* a pálya kirajzolása (a k. változat) */
function rbShow(k) {
  var lv = RB.lv, M = rbMaps(lv)[k], b = $("rbb");
  if (!b) return;
  clearTimeout(RB.timer);
  RB.k = k;
  document.querySelectorAll(".rbv button").forEach(function (x, j) { x.classList.toggle("on", j === k); x.setAttribute("aria-pressed", j === k); });
  var W = M[0].length, H = M.length, c = Math.max(20, Math.min(44, Math.floor(((b.parentNode.clientWidth || 340) - 4) / W)));
  var cells = "", sx = 0, sy = 0, gems = 0;
  M.forEach(function (row, y) {
    for (var x = 0; x < W; x++) {
      var ch = row[x];
      if (ch === "S") { sx = x; sy = y; }
      if (ch === "*") gems++;
      cells += '<i class="rbq ' + (ch === "#" ? "w" : "f") + '" data-p="' + x + "," + y + '">' + (ch === "G" ? "🏁" : ch === "*" ? '<span class="gm">💎</span>' : "") + "</i>";
    }
  });
  b.style.setProperty("--c", c + "px");
  b.innerHTML = '<div class="rbg" style="grid-template-columns:repeat(' + W + ',var(--c))" role="img" aria-label="A pálya: ' + W + "×" + H +
      " mezős rács" + (gems ? ", " + gems + " gyémánttal" : "") + '">' + cells + '</div><div class="rbr" id="rbr">🤖<span class="rbd" aria-hidden="true"></span></div>';
  rbPut(sx, sy, lv.dir, true);
}
function rbPut(x, y, d, now) {
  var r = $("rbr");
  if (!r) return;
  if (now) r.style.transition = "none";
  r.style.transform = "translate(calc(var(--c) * " + x + "), calc(var(--c) * " + y + "))";
  r.querySelector(".rbd").style.transform = "rotate(" + d * 90 + "deg)";
  if (now) { void r.offsetWidth; r.style.transition = ""; }
}
/* ---- futtatás: minden változaton lefut, aztán a lépéseket lejátssza ---- */
function robotRun(id) {
  var r = $(id), code = r.querySelector("textarea").value, lv = RB.lv, M = rbMaps(lv), res = [], out = $("rbres");
  try { localStorage.setItem("pyt-rb-" + lv.id, code); } catch (e) {}
  rnMsg(r, !pyState.fn ? "A Python betöltődik… (az első alkalommal pár másodpercig tart)" : "");
  out.textContent = ""; out.className = "rbres";
  r.querySelector(".rres").innerHTML = "";
  pyLoad().then(function () {
    if (!pyState.rb) { pyState.py.runPython(PY_ROBOT); pyState.rb = { setup: pyState.py.globals.get("_rb_setup"), done: pyState.py.globals.get("_rb_done") }; }
    var k = 0;
    return (function next() {
      if (k >= M.length) return res;
      pyState.rb.setup(JSON.stringify({ map: M[k], dir: lv.dir }));
      return pyRun(code, "", null, true, false, null).then(function (x) {
        var d = JSON.parse(pyState.rb.done());
        d.out = x.out; d.err = x.err; d.ok = !x.err && d.goal && !d.left;
        res.push(d); k++;
        return next();
      });
    })();
  }).then(function (R) {
    var bad = -1;
    R.forEach(function (d, k) { if (bad < 0 && !d.ok) bad = k; });
    var show = bad >= 0 ? bad : RB.k, d = R[show];
    rnMsg(r, d.out || "");
    if (bad >= 0 && d.err && !/^Bumm|^Itt nincs|^Túl sok lépés|túl sokáig/.test(d.err)) r.querySelector(".rres").innerHTML = hibaMagyaraz(d.err, code);
    rbShow(show);
    rbPlay(d, 0, function () { rbResult(R, bad, code); });
  }).catch(function () { rnLoadErr(r); });
}
function rbPlay(d, i, done) {
  if (i >= d.log.length) return done();
  var e = d.log[i], r = $("rbr");
  if (!r) return;
  if (e[0] === "x" || e[0] === "n") {
    r.classList.remove("bump"); void r.offsetWidth; r.classList.add("bump"); sfx("bump");
    return done();
  }
  rbPut(e[1], e[2], e[3]);
  if (e[0] === "g") { var c = document.querySelector('.rbq[data-p="' + e[1] + "," + e[2] + '"] .gm'); if (c) c.classList.add("got"); sfx("badge"); }
  else sfx("step");
  RB.timer = setTimeout(function () { rbPlay(d, i + 1, done); }, reduced() ? 30 : RB.speed);
}
function rbResult(R, bad, code) {
  var lv = RB.lv, out = $("rbres"), M = R.length;
  if (bad >= 0) {
    var d = R[bad], w = M > 1 ? "A(z) " + (bad + 1) + ". változaton: " : "";
    out.className = "rbres bd";
    out.textContent = w + (d.err ? d.err.split("\n").pop() : !d.goal ? "a robot nem ért el a zászlóig." : "még " + d.left + " gyémánt maradt a pályán.");
    return;
  }
  var n = rbLines(code), par = rbLines(lv.m), st = n <= par ? 3 : n <= par + 3 ? 2 : 1, old = rbStars(lv.id);
  out.className = "rbres gd";
  out.innerHTML = (M > 1 ? "Mind a " + M + " változaton célba ért! " : "Célba ért! ") + rbStarHtml(st) + " · " + n + " soros program" +
      (st < 3 ? " (3 csillaghoz legfeljebb " + par + " sor kell)" : "");
  if (st > old) {
    State.rb = State.rb || {};
    State.rb[lv.id] = st;
    var xp = gain((st - old) * 10);
    touch(); checkBadges(); save(); updateHeader();
    floatTxt(out, "+" + xp + " XP");
    celebrate({ i: "🤖", t: old ? "Több csillag!" : "Pálya teljesítve!", s: lv.t + ": " + st + " csillag (+" + xp + " XP)", big: !old });
    var nb = $("rbnext"); if (nb) nb.hidden = false;
  } else sfx("ok");
}
