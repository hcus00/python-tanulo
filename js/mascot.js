/* Kabala (Pity, a kis kígyó) és az XP-bolt.
   A kabala a szinttel együtt fejlődik (tojás → kiskígyó → kígyó → guru), a kezdőlapon köszön, a feladatoknál néha biztat,
   az Eredmények oldalon pedig beállítható (név, be/ki). A boltban az összegyűjtött XP-ből lehet venni: kabalaszínt, fejfedőt,
   szemüveget, felületszínt és sorozatmentőt. A vásárlás NEM csökkenti a szintet: a szint az összes valaha szerzett XP-ből jön,
   a bolt egyenlege az összes XP mínusz az elköltött (State.so.sp).
   Állapot: State.so = { o: {tárgy: 1}, e: {skin, hat, eye, acc}, sp: elköltött XP }, State.fz: sorozatmentők száma,
   State.mo: 1 = a kabala ki van kapcsolva, State.mn: a kabala neve. Minden csak ezen a gépen, a böngészőben tárolódik. */

/* ---- tárgyak ---- */
var SKINS = {
  zold: { n: "Zöld", c: ["#4caf50", "#2e7d32", "#c8e6c9"] },
  kek: { n: "Kék", c: ["#3b82f6", "#1d4ed8", "#bfdbfe"] },
  lila: { n: "Lila", c: ["#a855f7", "#7e22ce", "#e9d5ff"] },
  piros: { n: "Piros", c: ["#ef4444", "#b91c1c", "#fecaca"] },
  arany: { n: "Arany", c: ["#f59e0b", "#b45309", "#fde68a"] },
  python: { n: "Python-színek", c: ["#3776ab", "#1e4f7a", "#ffd43b"], body: ["#ffd43b", "#c9a400"] }
};
var ACCENTS = {
  zold: { n: "Zöld", l: "#15803d", d: "#4ade80" },
  lila: { n: "Lila", l: "#6d28d9", d: "#c4b5fd" },
  narancs: { n: "Narancs", l: "#c2410c", d: "#fdba74" },
  pink: { n: "Rózsaszín", l: "#be185d", d: "#f9a8d4" },
  turkiz: { n: "Türkiz", l: "#0f766e", d: "#5eead4" }
};
/* k: kategória (skin, hat, eye, acc, use), p: ár XP-ben */
var SHOP = [
  { id: "skin:kek", k: "skin", v: "kek", n: "Kék kabala", p: 150 },
  { id: "skin:lila", k: "skin", v: "lila", n: "Lila kabala", p: 150 },
  { id: "skin:piros", k: "skin", v: "piros", n: "Piros kabala", p: 150 },
  { id: "skin:arany", k: "skin", v: "arany", n: "Arany kabala", p: 400 },
  { id: "skin:python", k: "skin", v: "python", n: "Python-színű kabala", p: 600 },
  { id: "hat:sapka", k: "hat", v: "sapka", n: "Baseballsapka", p: 120 },
  { id: "hat:masni", k: "hat", v: "masni", n: "Masni", p: 120 },
  { id: "hat:fejhallgato", k: "hat", v: "fejhallgato", n: "Fejhallgató", p: 200 },
  { id: "hat:diploma", k: "hat", v: "diploma", n: "Diplomasapka", p: 300 },
  { id: "hat:varazslo", k: "hat", v: "varazslo", n: "Varázslósüveg", p: 350 },
  { id: "hat:korona", k: "hat", v: "korona", n: "Korona", p: 800 },
  { id: "eye:kerek", k: "eye", v: "kerek", n: "Kerek szemüveg", p: 100 },
  { id: "eye:nap", k: "eye", v: "nap", n: "Napszemüveg", p: 180 },
  { id: "acc:zold", k: "acc", v: "zold", n: "Zöld felület", p: 200 },
  { id: "acc:lila", k: "acc", v: "lila", n: "Lila felület", p: 200 },
  { id: "acc:narancs", k: "acc", v: "narancs", n: "Narancs felület", p: 200 },
  { id: "acc:pink", k: "acc", v: "pink", n: "Rózsaszín felület", p: 200 },
  { id: "acc:turkiz", k: "acc", v: "turkiz", n: "Türkiz felület", p: 200 },
  { id: "use:fz", k: "use", n: "Sorozatmentő", p: 150, max: 2,
    d: "Ha egy napot kihagysz, a 🔥 sorozatod nem szakad meg: a mentő elhasználódik helyette. Legfeljebb 2 lehet nálad." }
];
var SHOP_CAT = [["skin", "🎨 A kabala színe"], ["hat", "🎩 Fejfedők"], ["eye", "🕶️ Szemüvegek"], ["acc", "🖌️ A felület színe"], ["use", "🛡️ Hasznos"]];

function shopSt() {
  var s = State.so;
  if (!s || typeof s !== "object") s = State.so = {};
  if (!s.o || typeof s.o !== "object") s.o = {};
  if (!s.e || typeof s.e !== "object") s.e = {};
  if (typeof s.sp !== "number" || s.sp < 0) s.sp = 0;
  return s;
}
/* az elkölthető XP: az összes szerzett XP mínusz az elköltött (a szint ettől nem változik) */
function coins() { return Math.max(0, (State.xp || 0) - shopSt().sp); }
function shopItem(id) { return SHOP.filter(function (x) { return x.id === id; })[0]; }
function shopOwned(id) { return !!shopSt().o[id]; }
function shopNOwned() { return Object.keys(shopSt().o).length; }

/* a felület kiemelőszíne: <html data-acc="..."> (a színek a css/style.css-ben, világos és sötét témához) */
function accApply() {
  var a = shopSt().e.acc, r = document.documentElement;
  if (a && ACCENTS[a]) { r.dataset.acc = a; r.style.setProperty("--acl", ACCENTS[a].l); r.style.setProperty("--acd", ACCENTS[a].d); }
  else { delete r.dataset.acc; r.style.removeProperty("--acl"); r.style.removeProperty("--acd"); }
}

/* ---- a kabala rajza ---- */
/* fejlődési szakasz a szintből: 0 tojás (1–2.), 1 kiskígyó (3–5.), 2 kígyó (6–9.), 3 guru (10.–) */
var MSC_STAGES = [["Tojás", 1, "tojás"], ["Kiskígyó", 3, "kiskígyó"], ["Kígyó", 6, "kígyó"], ["Python-guru", 10, "Python-guru"]];
function mscStage(L) { var s = 0; MSC_STAGES.forEach(function (x, i) { if (L >= x[1]) s = i; }); return s; }
function mscName() { return State.mn || "Pity"; }
/* o: { stage, skin, hat, eye, mood: "ok" | "happy" | "sad" } – minden elhagyható, alapból a saját kabala */
function mascotSvg(o, cls, label) {
  o = o || {};
  var e = shopSt().e, st = o.stage != null ? o.stage : mscStage(level(State.xp || 0));
  var sk = SKINS[o.skin || e.skin] || SKINS.zold, C = sk.c, B = sk.body || [C[0], C[1]];
  var hat = o.hat !== undefined ? o.hat : e.hat, eye = o.eye !== undefined ? o.eye : e.eye, mood = o.mood || "ok";
  var h = "";
  /* a guru fénykoszorúja */
  if (st === 3) h += '<circle cx="60" cy="62" r="54" fill="#fde68a" opacity=".45"/><path d="M98 22l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#f59e0b"/>';
  /* test */
  var body = ["", "M56 56 C40 66 34 84 50 94 S84 102 88 92", "M56 56 C34 64 26 86 46 98 S94 106 96 88 S74 74 64 84",
    "M56 56 C34 64 26 86 46 98 S94 106 96 88 S74 74 64 84"][st];
  if (body) {
    h += '<path d="' + body + '" fill="none" stroke="' + B[1] + '" stroke-width="19" stroke-linecap="round"/>' +
      '<path d="' + body + '" fill="none" stroke="' + B[0] + '" stroke-width="14" stroke-linecap="round"/>' +
      '<path d="' + body + '" fill="none" stroke="' + C[2] + '" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 9" opacity=".9"/>';
  }
  /* fej */
  h += '<ellipse cx="60" cy="40" rx="23" ry="20" fill="' + C[0] + '" stroke="' + C[1] + '" stroke-width="2.5"/>' +
    '<ellipse cx="60" cy="47" rx="13" ry="7" fill="' + C[2] + '" opacity=".55"/>';
  /* szemek */
  if (mood === "happy") h += '<path d="M47 38q5-6 10 0M63 38q5-6 10 0" fill="none" stroke="#1f2430" stroke-width="3" stroke-linecap="round"/>';
  else {
    h += '<circle cx="52" cy="37" r="5.5" fill="#fff"/><circle cx="68" cy="37" r="5.5" fill="#fff"/>' +
      '<circle cx="53" cy="38" r="3" fill="#1f2430"/><circle cx="69" cy="38" r="3" fill="#1f2430"/>' +
      '<circle cx="54" cy="36.6" r="1" fill="#fff"/><circle cx="70" cy="36.6" r="1" fill="#fff"/>';
    if (mood === "sad") h += '<path d="M45 29l9 3M75 29l-9 3" stroke="#1f2430" stroke-width="2.4" stroke-linecap="round"/>';
  }
  /* pofi és száj */
  h += '<circle cx="44" cy="45" r="3.5" fill="#f472b6" opacity=".55"/><circle cx="76" cy="45" r="3.5" fill="#f472b6" opacity=".55"/>';
  h += mood === "sad" ? '<path d="M54 50q6-4 12 0" fill="none" stroke="#1f2430" stroke-width="2.4" stroke-linecap="round"/>' :
    '<path d="M53 47q7 6 14 0" fill="none" stroke="#1f2430" stroke-width="2.4" stroke-linecap="round"/>' +
      (mood === "happy" ? '<path d="M60 51v7m0 0l-3 3m3-3l3 3" stroke="#e11d48" stroke-width="2" stroke-linecap="round" fill="none"/>' : "");
  /* szemüveg */
  if (eye === "kerek") h += '<g fill="none" stroke="#1f2430" stroke-width="2"><circle cx="52" cy="37" r="8"/><circle cx="68" cy="37" r="8"/><path d="M60 37h0.01M37 34l7 2M83 34l-7 2"/></g>';
  if (eye === "nap") h += '<g fill="#111827"><rect x="42" y="31" width="16" height="11" rx="5"/><rect x="62" y="31" width="16" height="11" rx="5"/></g>' +
      '<path d="M58 35h4M38 33l4 2M82 33l-4 2" stroke="#111827" stroke-width="2.4" stroke-linecap="round"/><path d="M45 34l4 0" stroke="#fff" stroke-width="1.5" opacity=".7"/>';
  /* fejfedő */
  if (hat === "sapka") h += '<path d="M38 30Q40 10 60 10T82 30Z" fill="#dc2626" stroke="#991b1b" stroke-width="2"/><path d="M78 28q14-1 20 5l-20 1z" fill="#991b1b"/><circle cx="60" cy="11" r="2.5" fill="#991b1b"/>';
  if (hat === "masni") h += '<g transform="translate(78 20) rotate(20)"><path d="M0 0L-12-8V8ZM0 0L12-8V8Z" fill="#ec4899" stroke="#be185d" stroke-width="1.5"/><circle r="3.5" fill="#be185d"/></g>';
  if (hat === "fejhallgato") h += '<path d="M36 40Q36 12 60 12T84 40" fill="none" stroke="#334155" stroke-width="5" stroke-linecap="round"/><rect x="31" y="33" width="9" height="15" rx="4" fill="#0ea5e9" stroke="#334155" stroke-width="2"/><rect x="80" y="33" width="9" height="15" rx="4" fill="#0ea5e9" stroke="#334155" stroke-width="2"/>';
  if (hat === "diploma") h += '<path d="M44 26v-8h32v8q-16 5-32 0z" fill="#1f2937"/><path d="M32 16L60 5l28 11-28 11z" fill="#111827"/><path d="M60 16l20 4v12" fill="none" stroke="#f59e0b" stroke-width="2"/><circle cx="80" cy="33" r="3" fill="#f59e0b"/>';
  if (hat === "varazslo") h += '<path d="M42 26L64-10L80 26Z" fill="#6d28d9" stroke="#4c1d95" stroke-width="2"/><ellipse cx="61" cy="26" rx="25" ry="5" fill="#4c1d95"/><path d="M62 6l1.5 3 3 .5-2 2 .5 3-3-1.5-3 1.5.5-3-2-2 3-.5z" fill="#fde047"/><circle cx="70" cy="17" r="1.6" fill="#fde047"/>';
  if (hat === "korona") h += '<path d="M42 26V10l9 8 9-12 9 12 9-8v16z" fill="#facc15" stroke="#a16207" stroke-width="2" stroke-linejoin="round"/><circle cx="60" cy="19" r="2.6" fill="#dc2626"/><circle cx="49" cy="21" r="2" fill="#2563eb"/><circle cx="71" cy="21" r="2" fill="#16a34a"/>';
  /* tojás: a fej alsó része a héjban */
  if (st === 0) h += '<path d="M26 60l8-7 8 7 9-7 9 7 9-7 9 7 8-7 8 7Q96 112 60 112T26 60z" fill="#fff7e0" stroke="#e0c27a" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M40 86q6-4 10 0M70 96q6-4 10 0" fill="none" stroke="#e0c27a" stroke-width="2" stroke-linecap="round"/>';
  return '<svg class="msc' + (cls ? " " + cls : "") + '" viewBox="0 -12 120 132"' + (label ? ' role="img" aria-label="' + esc(label) + '"' : ' aria-hidden="true"') +
      ' focusable="false">' + h + "</svg>";
}

/* ---- üzenetek ---- */
function mscOn() { return !State.mo; }
function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
var MSC_OK = ["Szuper!", "Ez az!", "Ügyes vagy!", "Szép munka!", "Pontosan!", "Így kell ezt!", "Sssszuper!"];
var MSC_BAD = ["Semmi baj, próbáld újra!", "Majdnem! Nézd meg még egyszer.", "A hibákból tanulunk a legtöbbet.", "Olvasd el újra a feladatot!"];
/* a kezdőlap köszöntése: a napi cél, a sorozat és a napszak alapján */
function mscGreet() {
  var d = dayState(), g = goalN(), k = streak(), h = new Date().getHours();
  var hi = h < 10 ? "Jó reggelt!" : h < 18 ? "Szia!" : "Jó estét!";
  if (d.got) return hi + " A mai cél megvan, szép munka! 🎯";
  if (d.n) return "Még " + (g - d.n) + " feladat a mai célig. Hajrá!";
  if (k >= 2) return hi + " " + k + " napos sorozatod van, ne hagyd ma abba! 🔥";
  if ((State.fz || 0) > 0 && k) return hi + " Van nálad sorozatmentő, de ma is érdemes gyakorolni.";
  return hi + " Oldjunk meg ma " + g + " feladatot!";
}
/* buborék a képernyő sarkában: rövid ideig látszik, nem takarja el a feladatot, a felolvasó nem olvassa fel (díszítés) */
function mscSay(txt, mood) {
  if (!mscOn() || document.body.classList.contains("lapmode") || document.querySelector(".qzm")) return;
  var b = $("mscb");
  if (!b) { b = document.createElement("div"); b.id = "mscb"; b.setAttribute("aria-hidden", "true"); document.body.appendChild(b); }
  b.innerHTML = mascotSvg({ mood: mood }) + "<span>" + esc(txt) + "</span>";
  b.className = "show";
  clearTimeout(mscSay.h);
  mscSay.h = setTimeout(function () { b.className = ""; }, 3200);
}
/* a feladatok visszajelzése hívja (js/app.js: onCorrect, bad) */
function mscCorrect(bonus) {
  if (!mscOn()) return;
  if (bonus && bonus.t.length && /kombó|téma kész|hibátlan/.test(bonus.t.join(" "))) mscSay(rnd(["Hű, ez nagyon ment!", "Igazi kombó!", "Szép sorozat!"]), "happy");
  else if (Math.random() < .35) mscSay(rnd(MSC_OK), "happy");
}
function mscWrong(n) {
  if (!mscOn()) return;
  if (n === 2) mscSay("Ha elakadtál, a 💡 Tipp gomb segít!", "sad");
  else if (n === 1 || Math.random() < .25) mscSay(rnd(MSC_BAD), "sad");
}
/* a kezdőlap oldalsávjának kártyája (telefonon rejtett, ott kevés a hely) */
function mscHome() {
  if (!mscOn()) return "";
  return '<button class="mhome" onclick="awards(\'msc\')" title="' + esc(mscName()) + ' – a kabalád (Eredmények)">' + mascotSvg({ mood: streak() || dayState().n ? "happy" : "ok" }) +
      '<span><b>' + esc(mscName()) + "</b>" + esc(mscGreet()) + "</span></button>";
}
/* az Eredmények oldal kabala-kártyája */
function mscCard() {
  var L = level(State.xp || 0), s = mscStage(L), nx = MSC_STAGES[s + 1];
  return '<section class="mcard" id="msc" aria-labelledby="mcardh"><div class="mpic">' + mascotSvg({ mood: "happy" }, "big", mscName() + ", a kabalád") + "</div>" +
    '<div class="mtx"><h3 id="mcardh">' + esc(mscName()) + ' <small>' + MSC_STAGES[s][0] + "</small></h3>" +
    "<p>" + (nx ? "A(z) " + nx[1] + ". szinten " + nx[2] + " lesz belőle." : "Elérte a legmagasabb fokozatot!") + "</p>" +
    '<div class="mrow"><label for="mname">Név</label><input id="mname" class="o" maxlength="16" value="' + esc(mscName()) +
      '" onchange="mscRename(this.value)" autocomplete="off"></div>' +
    '<label class="shsw msw" for="mon"><span>A kabala megjelenik (kezdőlap, biztatás a feladatoknál)</span><input type="checkbox" role="switch" id="mon"' +
      (mscOn() ? " checked" : "") + ' onchange="mscToggle(this.checked)"></label>' +
    '<p class="mact">' + btnHtml("🛍️ XP-bolt", "shop()") + ' <span class="mut">Elkölthető: <b>' + coins() + " XP</b></span></p></div></section>";
}
function mscRename(v) { v = String(v || "").replace(/[<>]/g, "").trim().slice(0, 16); State.mn = v && v !== "Pity" ? v : undefined; save(); toast("A kabalád neve: " + mscName()); }
function mscToggle(on) { State.mo = on ? undefined : 1; save(); toast(on ? "A kabala bekapcsolva." : "A kabala kikapcsolva. Az Eredmények oldalon bármikor visszakapcsolhatod."); }

/* ---- bolt ---- */
function shop() {
  reviewMode = false;
  scrollTo(0, 0);
  var s = shopSt(), c = coins();
  var item = function (it) {
    var own = shopOwned(it.id), on = it.k !== "use" && s.e[it.k] === it.v, h = "", pic = "";
    if (it.k === "skin") pic = mascotSvg({ stage: 1, skin: it.v, hat: "", eye: "", mood: "happy" });
    else if (it.k === "hat") pic = mascotSvg({ stage: 1, skin: s.e.skin, hat: it.v, eye: "", mood: "ok" });
    else if (it.k === "eye") pic = mascotSvg({ stage: 1, skin: s.e.skin, hat: "", eye: it.v, mood: "ok" });
    else if (it.k === "acc") pic = '<span class="accsw" style="--a:' + ACCENTS[it.v].l + ";--b:" + ACCENTS[it.v].d + '" aria-hidden="true"><i></i><i></i></span>';
    else pic = '<span class="usei" aria-hidden="true">🛡️</span>';
    var n = it.k === "use" ? State.fz || 0 : 0, full = it.max && n >= it.max;
    var buy = '<button class="btn" onclick="shopBuy(\'' + it.id + '\')"' + (c < it.p ? " disabled" : "") + ' aria-label="Megveszem: ' + it.n + ", " + it.p + ' XP">Megveszem</button>';
    if (it.k === "use") h = full ? '<button class="btn gh" disabled>Tele van (' + n + "/" + it.max + ")</button>" : buy;
    else if (own) h = on ? '<button class="btn gh on" onclick="shopWear(\'' + it.id + '\',0)" aria-pressed="true">✓ Rajtad · leveszem</button>' :
        '<button class="btn gh" onclick="shopWear(\'' + it.id + '\',1)" aria-pressed="false">Felveszem</button>';
    else h = buy;
    return '<div class="sit' + (on ? " on" : "") + '"><div class="sip">' + pic + '</div><b>' + it.n + "</b>" +
        (own && it.k !== "use" ? '<span class="spr own">Megvan</span>' : '<span class="spr">' + it.p + " XP</span>") +
        (it.d ? "<small>" + it.d + (n ? " Most nálad: " + n + "." : "") + "</small>" : "") +
        (!own && it.k !== "use" && c < it.p ? '<small class="mut">Még ' + (it.p - c) + " XP kell</small>" : "") + h + "</div>";
  };
  setV(pgCard("shop", "🛍️ XP-bolt", "awards()", "Eredmények") +
    '<div class="shead"><div class="spv">' + mascotSvg({ mood: "happy" }, "big", mscName() + " a jelenlegi felszerelésével") + '</div><div>' +
      '<p class="sbal">Elkölthető: <b>' + c + ' XP</b></p><p class="mut">Az összegyűjtött XP-ből vásárolhatsz. <b>A szinted nem csökken</b>: ' +
      "a szint az összes valaha szerzett XP-ből számolódik (most " + (State.xp || 0) + " XP), a vásárlás csak az elkölthető egyenleget csökkenti. " +
      "Megoldást vagy tippet nem lehet venni: azt meg kell szerezni. 🙂</p></div></div>" +
    SHOP_CAT.map(function (k) {
      return '<h3 class="shc">' + k[1] + '</h3><div class="sgrid">' + SHOP.filter(function (x) { return x.k === k[0]; }).map(item).join("") + "</div>";
    }).join("") +
    '<p class="mut"><small>A vásárlások ebben a böngészőben tárolódnak, a haladással együtt. Ha a böngésző adatait törlöd, ezek is elvesznek.</small></p></div>', "nar");
}
function shopBuy(id) {
  var it = shopItem(id), s = shopSt();
  if (!it) return;
  if (it.k !== "use" && s.o[id]) return;
  if (it.k === "use" && (State.fz || 0) >= it.max) return;
  if (coins() < it.p) { toast("Ehhez még " + (it.p - coins()) + " XP kell."); return; }
  s.sp += it.p;
  if (it.k === "use") State.fz = (State.fz || 0) + 1;
  else { s.o[id] = today(); s.e[it.k] = it.v; }
  State.sb = (State.sb || 0) + 1;
  checkBadges(); save(); accApply(); sfx("badge");
  toast("Megvetted: " + it.n + (it.k === "use" ? "." : ", és már rajtad is van.") + " Maradt " + coins() + " XP.");
  shop();
  var b = document.querySelector('[onclick="shopBuy(\'' + id + '\')"],[onclick^="shopWear(\'' + id + '\'"]');
  if (b) b.focus();
}
function shopWear(id, on) {
  var it = shopItem(id), s = shopSt();
  if (!it || !s.o[id]) return;
  s.e[it.k] = on ? it.v : "";
  save(); accApply(); shop();
  var b = document.querySelector('[onclick^="shopWear(\'' + id + '\'"]');
  if (b) b.focus();
}

/* ---- sorozatmentő: a kihagyott napokat a mentők fedezik (js/app.js: touch, streak) ---- */
function dayDiff(a, b) { var p = function (s) { var x = s.split("-"); return Date.UTC(+x[0], x[1] - 1, +x[2]); }; return Math.round((p(b) - p(a)) / 864e5); }
/* hány mentő kellene a sorozat megtartásához (0, ha nem kell; -1, ha nincs mit menteni) */
function fzNeed() {
  if (!State.sd || !State.st) return -1;
  var g = dayDiff(State.sd, today()) - 1;
  return g > 0 ? g : 0;
}


