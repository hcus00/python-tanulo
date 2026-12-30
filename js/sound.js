/* Hangeffektek (alapból kikapcsolva; a fejléc hang gombjával kapcsolható, a beállítás a böngészőben marad: pyt-snd).
   Nincs hangfájl: a hangokat a Web Audio API állítja elő (rövid szinuszos / háromszög hangok), így offline is működnek. */
var SND = { on: false, ctx: null };
try { SND.on = localStorage.getItem("pyt-snd") === "1"; } catch (e) {}

/* a hangok: [frekvencia (Hz), kezdés (s), hossz (s), hullámforma] */
var SFX = {
  ok: [[660, 0, .09, "triangle"], [990, .08, .16, "triangle"]],
  bad: [[220, 0, .12, "sawtooth"], [165, .1, .2, "sawtooth"]],
  win: [[523, 0, .12, "triangle"], [659, .1, .12, "triangle"], [784, .2, .12, "triangle"], [1047, .3, .32, "triangle"]],
  badge: [[880, 0, .08, "sine"], [1175, .07, .08, "sine"], [1568, .14, .26, "sine"]],
  step: [[440, 0, .05, "square"]],
  bump: [[120, 0, .18, "square"]],
  tick: [[1200, 0, .03, "square"]]
};
/* iOS (Safari): a hang csak akkor szól, ha az AudioContext egy érintés / kattintás közben indult el, ezért az első
   felhasználói műveletnél „feloldjuk” (folytatjuk, és lejátszunk egy néma hangmintát). Az audioSession „playback”
   típusa mellett a némító kapcsoló sem némítja el (Safari 17+); csak bekapcsolt hangoknál állítjuk át. */
function sndCtx() {
  if (!SND.ctx) { var A = window.AudioContext || window.webkitAudioContext; if (!A) return null; SND.ctx = new A(); }
  return SND.ctx;
}
function sndSession() {
  try { if (navigator.audioSession) navigator.audioSession.type = SND.on ? "playback" : "auto"; } catch (e) {}
}
function sndUnlock() {
  if (!SND.on) return;
  try {
    var C = sndCtx();
    if (!C) return;
    sndSession();
    if (C.state !== "running") C.resume();
    var b = C.createBuffer(1, 1, 22050), s = C.createBufferSource();
    s.buffer = b; s.connect(C.destination); s.start(0);
  } catch (e) {}
}
["pointerdown", "touchend", "keydown"].forEach(function (ev) { addEventListener(ev, sndUnlock, { passive: true, capture: true }); });
function sfx(k) {
  if (!SND.on || !SFX[k]) return;
  try {
    var C = sndCtx();
    if (!C) return;
    if (C.state !== "running") C.resume();
    var t0 = C.currentTime + .01;
    SFX[k].forEach(function (n) {
      var o = C.createOscillator(), g = C.createGain();
      o.type = n[3]; o.frequency.value = n[0];
      /* rövid felfutás és lecsengés, hogy ne kattanjon */
      g.gain.setValueAtTime(0, t0 + n[1]);
      g.gain.linearRampToValueAtTime(n[3] === "sawtooth" || n[3] === "square" ? .05 : .14, t0 + n[1] + .012);
      g.gain.exponentialRampToValueAtTime(.0001, t0 + n[1] + n[2]);
      o.connect(g); g.connect(C.destination);
      o.start(t0 + n[1]); o.stop(t0 + n[1] + n[2] + .02);
    });
  } catch (e) {}
}
function sndToggle() {
  SND.on = !SND.on;
  try { localStorage.setItem("pyt-snd", SND.on ? "1" : "0"); } catch (e) {}
  sndSession();
  if (SND.on) { sndUnlock(); sfx("ok"); }
  sndBtn();
  toast(SND.on ? "🔊 Hangok bekapcsolva" : "🔇 Hangok kikapcsolva");
}
/* a fejléc hang gombja: az ikon és a felirat az állapotot mutatja */
function sndBtn() {
  var b = $("snd");
  if (!b) return;
  b.innerHTML = SND.on ? "🔊" : "🔇";
  b.setAttribute("aria-pressed", SND.on);
  b.title = SND.on ? "Hangok: be (kattints a kikapcsoláshoz)" : "Hangok: ki (kattints a bekapcsoláshoz)";
}
