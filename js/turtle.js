/*
 * Teknősgrafika (turtle) a böngészős Pythonhoz.
 * A Pyodide nem tartalmaz működő turtle modult (nincs tkinter), ezért itt egy saját, a tanult részhalmazt tudó változat van:
 * a Python oldal a rajzolási műveleteket egy listába gyűjti (_TUR), a futás végén a JS kirajzolja egy vászonra (turDraw).
 * Támogatott: forward/backward/left/right/goto/setheading/home, penup/pendown, pensize, color/pencolor/fillcolor,
 * begin_fill/end_fill, circle, dot, write, hideturtle, bgcolor, speed/tracer/update/done (ezek nem csinálnak semmit).
 */
var PY_TURTLE = String.raw`
import sys, math, json, types
_TUR = {"bg": "#ffffff", "ops": [], "n": 0}
_TMODE = [1.0]
def _tur_reset():
    _TUR["bg"] = "#ffffff"
    _TUR["ops"] = []
    _TUR["n"] = 0
    _T0.__init__()
def _tur_dump():
    if not _TUR["ops"]:
        return ""
    return json.dumps({"bg": _TUR["bg"], "ops": _TUR["ops"]})
def _tc(c):
    if isinstance(c, (tuple, list)) and len(c) == 3:
        v = [max(0, min(255, int(round(x * 255 / _TMODE[0])))) for x in c]
        return "#%02x%02x%02x" % tuple(v)
    return str(c)
def _tadd(op):
    _TUR["n"] += 1
    if _TUR["n"] > 40000:
        raise _Stop("Túl sok rajzolási lépés: biztos, hogy nem végtelen ciklus van a programban?")
    _TUR["ops"].append(op)
class Turtle:
    def __init__(self):
        self.x = 0.0
        self.y = 0.0
        self.h = 0.0
        self.down = True
        self.pc = "black"
        self.fc = "black"
        self.w = 1
        self.fill = None
        self.vis = True
    def _go(self, nx, ny):
        if self.down:
            _tadd(["s", round(self.x, 2), round(self.y, 2), round(nx, 2), round(ny, 2), self.pc, self.w])
        self.x = nx
        self.y = ny
        if self.fill is not None:
            self.fill.append([round(nx, 2), round(ny, 2)])
    def forward(self, d):
        r = math.radians(self.h)
        self._go(self.x + d * math.cos(r), self.y + d * math.sin(r))
    def backward(self, d):
        self.forward(-d)
    def left(self, a):
        self.h = (self.h + a) % 360
    def right(self, a):
        self.h = (self.h - a) % 360
    def goto(self, x, y=None):
        if y is None:
            x, y = x
        self._go(float(x), float(y))
    def setx(self, x):
        self._go(float(x), self.y)
    def sety(self, y):
        self._go(self.x, float(y))
    def setheading(self, a):
        self.h = a % 360
    def home(self):
        self._go(0.0, 0.0)
        self.h = 0.0
    def penup(self):
        self.down = False
    def pendown(self):
        self.down = True
    def isdown(self):
        return self.down
    def pensize(self, w=None):
        if w is None:
            return self.w
        self.w = max(1, w)
    def pencolor(self, *c):
        if not c:
            return self.pc
        self.pc = _tc(c[0] if len(c) == 1 else c)
    def fillcolor(self, *c):
        if not c:
            return self.fc
        self.fc = _tc(c[0] if len(c) == 1 else c)
    def color(self, *c):
        if not c:
            return (self.pc, self.fc)
        if len(c) == 2:
            self.pc = _tc(c[0])
            self.fc = _tc(c[1])
        else:
            self.pc = self.fc = _tc(c[0] if len(c) == 1 else c)
    def begin_fill(self):
        self.fill = [[round(self.x, 2), round(self.y, 2)]]
    def end_fill(self):
        if self.fill is not None and len(self.fill) > 2:
            _tadd(["f", self.fill, self.fc])
        self.fill = None
    def circle(self, radius, extent=None, steps=None):
        if extent is None:
            extent = 360
        n = steps if steps else max(6, int(abs(extent) / 6))
        a = extent / n
        chord = 2 * abs(radius) * math.sin(math.radians(abs(a)) / 2)
        sgn = 1 if a >= 0 else -1
        for i in range(n):
            if radius >= 0:
                self.left(a / 2)
                self.forward(sgn * chord)
                self.left(a / 2)
            else:
                self.right(a / 2)
                self.forward(sgn * chord)
                self.right(a / 2)
    def dot(self, size=None, *color):
        _tadd(["d", round(self.x, 2), round(self.y, 2), size if size else max(self.w + 4, self.w * 2), _tc(color[0] if len(color) == 1 else color) if color else self.pc])
    def write(self, text, move=False, align="left", font=("Arial", 12, "normal")):
        _tadd(["t", round(self.x, 2), round(self.y, 2), str(text), self.pc, font[1] if len(font) > 1 else 12, align])
    def hideturtle(self):
        self.vis = False
    def showturtle(self):
        self.vis = True
    def isvisible(self):
        return self.vis
    def xcor(self):
        return self.x
    def ycor(self):
        return self.y
    def heading(self):
        return self.h
    def position(self):
        return (self.x, self.y)
    def distance(self, x, y=None):
        if y is None:
            x, y = x
        return math.hypot(x - self.x, y - self.y)
    def towards(self, x, y=None):
        if y is None:
            x, y = x
        return math.degrees(math.atan2(y - self.y, x - self.x)) % 360
    def clear(self):
        _TUR["ops"] = []
    def reset(self):
        _TUR["ops"] = []
        self.x = self.y = self.h = 0.0
        self.down = True
    def noop(self, *a, **k):
        return None
    fd = forward
    bk = back = backward
    lt = left
    rt = right
    setpos = setposition = goto
    seth = setheading
    pu = up = penup
    pd = pendown
    width = pensize
    ht = hideturtle
    st = showturtle
    pos = position
    speed = shape = shapesize = tracer = update = delay = stamp = noop
class _Screen:
    def bgcolor(self, *c):
        if c:
            _TUR["bg"] = _tc(c[0] if len(c) == 1 else c)
    def colormode(self, m=None):
        if m is not None:
            _TMODE[0] = float(m)
    def noop(self, *a, **k):
        return None
    title = setup = tracer = update = delay = mainloop = done = exitonclick = listen = onkey = onkeypress = ontimer = bye = mode = screensize = noop
_SCR = _Screen()
def Screen():
    return _SCR
_tm = types.ModuleType("turtle")
_T0 = Turtle()
for _n in dir(Turtle):
    if not _n.startswith("_") and _n not in ("noop",):
        setattr(_tm, _n, getattr(_T0, _n))
for _n in ("bgcolor", "colormode", "title", "setup", "mainloop", "done", "exitonclick", "listen", "onkey", "onkeypress", "ontimer", "bye", "mode", "screensize"):
    setattr(_tm, _n, getattr(_SCR, _n))
_tm.tracer = _SCR.tracer
_tm.update = _SCR.update
_tm.delay = _SCR.delay
_tm.speed = _T0.noop
_tm.Turtle = _tm.Pen = _tm.RawTurtle = Turtle
_tm.Screen = Screen
sys.modules["turtle"] = _tm
`;

/* A teknős rajzának kirajzolása egy vászonra. host: a konténer; d: a Python oldal által összegyűjtött adat. */
var TUR_N = 0;
function turDraw(host, d) {
  var id = "tc" + (++TUR_N), W = 480, H = 360, dpr = Math.min(2, window.devicePixelRatio || 1);
  var n = d.ops.length;
  host.insertAdjacentHTML("beforeend", '<div class="tcv" id="' + id + '"><canvas width="' + W * dpr + '" height="' + H * dpr +
      '" role="img" aria-label="A program rajza: ' + n + ' rajzolási művelet"></canvas>' +
    '<div class="tcb"><button class="btn gh" onclick="turPlay(\'' + id +
        '\')">▶ Újrajátszás</button><button class="btn gh" onclick="turSave(\'' + id + '\')">🖼 Kép mentése (PNG)</button></div></div>');
  var el = $(id), cv = el.querySelector("canvas");
  el._d = d; el._cv = cv; el._dpr = dpr; el._W = W; el._H = H;
  /* a rajz befér-e: ha nem, kicsinyítjük */
  var mx = 0, my = 0;
  d.ops.forEach(function (o) {
    var xs = o[0] === "s" ? [o[1], o[3]] : o[0] === "f" ? o[1].map(function (p) { return p[0]; }) : [o[1]];
    var ys = o[0] === "s" ? [o[2], o[4]] : o[0] === "f" ? o[1].map(function (p) { return p[1]; }) : [o[2]];
    xs.forEach(function (v) { mx = Math.max(mx, Math.abs(v)); });
    ys.forEach(function (v) { my = Math.max(my, Math.abs(v)); });
  });
  el._k = Math.min(1, (W / 2 - 8) / (mx || 1), (H / 2 - 8) / (my || 1));
  turPlay(id, true);
}
function turFrame(el, upto) {
  var c = el._cv.getContext("2d"), k = el._k, dpr = el._dpr, W = el._W, H = el._H, d = el._d;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = d.bg; c.fillRect(0, 0, W, H);
  c.setTransform(dpr * k, 0, 0, -dpr * k, dpr * W / 2, dpr * H / 2);
  c.lineCap = "round"; c.lineJoin = "round";
  for (var i = 0; i < upto; i++) {
    var o = d.ops[i];
    if (o[0] === "s") { c.strokeStyle = o[5]; c.lineWidth = Math.max(o[6], 1.6 / k); c.beginPath(); c.moveTo(o[1], o[2]); c.lineTo(o[3], o[4]); c.stroke(); }
    else if (o[0] === "f") { c.fillStyle = o[2]; c.beginPath(); o[1].forEach(function (p, j) { if (j) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); }
    else if (o[0] === "d") { c.fillStyle = o[4]; c.beginPath(); c.arc(o[1], o[2], o[3] / 2, 0, 6.2832); c.fill(); }
    else if (o[0] === "t") { c.save(); c.scale(1, -1); c.fillStyle = o[4]; c.font = (o[5] * 1.3) +
        "px sans-serif"; c.textAlign = o[6] === "center" ? "center" : o[6] === "right" ? "right" : "left"; c.fillText(o[3], o[1], -o[2]); c.restore(); }
  }
}
function turPlay(id, first) {
  var el = $(id);
  if (!el) return;
  var n = el._d.ops.length;
  cancelAnimationFrame(el._raf);
  if ((window.reduced && reduced()) || n < 2 || (first && n > 4000)) { turFrame(el, n); return; }
  var step = Math.max(1, Math.ceil(n / 90)), k = 0;
  (function f() {
    k = Math.min(n, k + step);
    turFrame(el, k);
    if (k < n) el._raf = requestAnimationFrame(f);
  })();
}
function turSave(id) {
  var el = $(id);
  turFrame(el, el._d.ops.length);
  var a = document.createElement("a");
  a.download = "rajz.png"; a.href = el._cv.toDataURL("image/png");
  document.body.appendChild(a); a.click(); a.remove();
  State.sv = (State.sv || 0) + 1; checkBadges(); save();
  toast("A rajz képként mentve (rajz.png).");
}

/* ---- rajzfeladatok: a minta rajza és a diák rajzának összehasonlítása ---- */
/* A feladat mintarajza (q.dr, a build számolja ki) a .tdr helyőrzőkbe kerül (rnInit hívja). */
function turTargets(root) {
  (root || document).querySelectorAll(".tdr[data-p]:not(.on)").forEach(function (h) {
    var q = TOPICS[h.dataset.p] && TOPICS[h.dataset.p].t[+h.dataset.j];
    if (!q || !q.dr) return;
    h.classList.add("on");
    turDraw(h, q.dr);
    var c = h.querySelector("canvas"); if (c) c.setAttribute("aria-label", "A minta rajza, ezt kell elkészítened");
  });
}
/* Egy rajz kirajzolása egy kis, átlátszó vászonra közös léptékkel (az összehasonlításhoz). */
function turRaster(d, k, W, H) {
  var cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  var c = cv.getContext("2d");
  c.setTransform(k, 0, 0, -k, W / 2, H / 2);
  c.lineCap = "round"; c.lineJoin = "round";
  d.ops.forEach(function (o) {
    if (o[0] === "s") { c.strokeStyle = o[5]; c.lineWidth = 3 / k; c.beginPath(); c.moveTo(o[1], o[2]); c.lineTo(o[3], o[4]); c.stroke(); }
    else if (o[0] === "f") { c.fillStyle = o[2]; c.beginPath(); o[1].forEach(function (p, j) { if (j) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); }
    else if (o[0] === "d") { c.fillStyle = o[4]; c.beginPath(); c.arc(o[1], o[2], Math.max(o[3] / 2, 1.5 / k), 0, 6.2832); c.fill(); }
    else if (o[0] === "t") { c.save(); c.scale(1, -1); c.fillStyle = o[4]; c.font = (o[5] * 1.3) + "px sans-serif"; c.fillText(o[3], o[1], -o[2]); c.restore(); }
  });
  return c.getImageData(0, 0, W, H).data;
}
function turBounds(d) {
  var m = 1;
  d.ops.forEach(function (o) {
    var P = o[0] === "s" ? [o[1], o[2], o[3], o[4]] : o[0] === "f" ? [].concat.apply([], o[1]) : [o[1] + (o[0] === "d" ? o[3] / 2 : 0), o[2]];
    P.forEach(function (v) { m = Math.max(m, Math.abs(v)); });
  });
  return m;
}
/* Mennyire egyezik a két rajz: {ok, shape (az alak egyezése), color (az alak és a szín egyezése), bg (a háttér egyezik)}.
   Mindkét rajzot ugyanabban a léptékben, 200×150-es vásznon raszterizáljuk; egy képpont akkor „fedett”, ha 2 képponton
   belül van a másik rajznak is festett képpontja (színes összehasonlításnál hasonló színnel). */
function turCompare(a, b) {
  var W = 200, H = 150, k = Math.min((W / 2 - 6) / Math.max(turBounds(a), turBounds(b)), (H / 2 - 6) / Math.max(turBounds(a), turBounds(b)));
  var A = turRaster(a, k, W, H), B = turRaster(b, k, W, H), R = 2;
  function cover(X, Y, col) {
    var n = 0, hit = 0;
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      var i = (y * W + x) * 4;
      if (X[i + 3] < 100) continue;
      n++;
      search: for (var dy = -R; dy <= R; dy++) for (var dx = -R; dx <= R; dx++) {
        var xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        var q = (yy * W + xx) * 4;
        if (Y[q + 3] < 100) continue;
        if (col && Math.abs(X[i] - Y[q]) + Math.abs(X[i + 1] - Y[q + 1]) + Math.abs(X[i + 2] - Y[q + 2]) > 120) continue;
        hit++; break search;
      }
    }
    return n ? hit / n : 1;
  }
  var norm = function (c) { var x = document.createElement("canvas").getContext("2d"); x.fillStyle = "#fff"; x.fillStyle = c; return x.fillStyle; };
  var shape = Math.min(cover(A, B, false), cover(B, A, false)), color = Math.min(cover(A, B, true), cover(B, A, true));
  var bg = norm(a.bg || "#ffffff") === norm(b.bg || "#ffffff");
  return { ok: color >= 0.96 && bg, shape: shape, color: color, bg: bg };
}
