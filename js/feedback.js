/*
 * Visszajelzés ablak. Az oldal statikus, ezért nincs szerver, ami fogadná az üzenetet: az ablak előre összeállítja a szöveget
 * (kategória, hely, a diák üzenete, kérésre a kódja), és a js/config.js beállításai szerint
 *  - vágólapra másolja,
 *  - új GitHub-hibajegyet nyit előre kitöltve (ha a CFG.repo meg van adva),
 *  - levelet nyit előre kitöltve (ha a CFG.mail meg van adva).
 */
var fbState = { key: "", from: null };
var FB_CAT = ["Hiba a feladatban (rossz válasz, félreérthető kérdés)", "Hibás vagy zavaros magyarázat a leckében", "Technikai hiba (nem működik, hibásan jelenik meg)", "Ötlet, javaslat", "Egyéb"];

/* A hely leírása a megadott kulcs (feladat: "9-2-3", lecke: "9-2", érettségi: "ex") szerint. */
function fbWhere(key) {
  var m;
  if ((m = /^(\d+)-(\d+)-(\d+)$/.exec(key)) && TOPICS[m[1] + "-" + m[2]] && TOPICS[m[1] + "-" + m[2]].t[m[3]]) {
    var e = TOPICS[m[1] + "-" + m[2]], q = e.t[m[3]];
    return { t: GRADE_NAME[m[1]] + " › " + e.n + " › " + (+m[3] + 1) + ". feladat (azonosító: " + key +
        ")", q: (q.q || "").replace(/<[^>]*>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").slice(0, 160), code: ".rn textarea" };
  }
  if ((m = /^(\d+)-(\d+)$/.exec(key)) && TOPICS[key]) return { t: GRADE_NAME[m[1]] + " › " + TOPICS[key].n + " (lecke)", q: "", code: null };
  if (key === "ex" && typeof examState !== "undefined" && examState && EX[examState.i]) return { t: "Érettségi mód › " + EX[examState.i].n, q: "", code: ".exright .rn textarea" };
  return { t: document.title.replace(/ – PyTanuló$/, "") || "kezdőoldal", q: "", code: null };
}

function fbCode() {
  if (!fbState.w || !fbState.w.code) return "";
  var root = /^\d/.test(fbState.key) && $("f_" + fbState.key) ? $("f_" + fbState.key).parentNode : document, t = root.querySelector(fbState.w.code);
  return t ? t.value.replace(/\s+$/, "") : "";
}

function fbText(withCode) {
  var cat = FB_CAT[+$("fbk").value] || "", msg = $("fbx").value.trim(), code = withCode ? fbCode() : "";
  return "Kategória: " + cat + "\nHely: " + fbState.w.t + (fbState.w.q ? "\nA feladat: " + fbState.w.q : "") + "\n\nÜzenet:\n" + msg +
    (code ? "\n\nA kódom:\n```python\n" + code + "\n```" : "") +
    "\n\n— PyTanuló " + (window.NEWS && NEWS[0] ? NEWS[0].v : "") + ", " + (navigator.userAgent || "").slice(0, 90);
}

function fbOpen(key) {
  fbClose(true);
  fbState.key = key || ""; fbState.from = document.activeElement; fbState.w = fbWhere(fbState.key);
  var code = !!fbCode(), cfg = CFG.repo || CFG.mail;
  var d = document.createElement("div");
  d.id = "fbm"; d.className = "fbm";
  d.innerHTML = '<div class="fbc" role="dialog" aria-modal="true" aria-labelledby="fbt"><h2 id="fbt">💬 Visszajelzés</h2>' +
    '<p class="mut"><small>Hol: ' + esc(fbState.w.t) + "</small></p>" +
    '<label class="rl" for="fbk">Miről szól?</label><select id="fbk" class="o">' +
      FB_CAT.map(function (c, i) { return '<option value="' + i + '"' +
      (i === (/^\d+-\d+-\d+$/.test(fbState.key) ? 0 : /^\d+-\d+$/.test(fbState.key) ? 1 : 4) ? " selected" : "") + ">" + esc(c) + "</option>"; }).join("") + "</select>" +
    '<label class="rl" for="fbx">Írd le röviden, mit találtál</label><textarea id="fbx" class="rin" rows="5" placeholder="pl. a 3. válaszlehetőség is jó lehet, mert…"></textarea>' +
    (code ? '<label class="fbck"><input type="checkbox" id="fbc" checked> Csatolom a szerkesztőben lévő kódomat</label>' : "") +
    '<p class="mut"><small>' +
      (cfg ? "A gombok előre kitöltött üzenetet nyitnak meg." : "Az oldal nem küld el semmit automatikusan: másold ki a szöveget, és küldd el " +
      esc(CFG.contact || "a készítőjének") + ".") + "</small></p>" +
    '<div class="rb"><button class="btn" id="fbcp" onclick="fbCopy()">📋 Másolás a vágólapra</button>' +
    (CFG.repo ? '<button class="btn gh" onclick="fbGo(\'gh\')">GitHub-hibajegy</button>' : "") +
    (CFG.mail ? '<button class="btn gh" onclick="fbGo(\'mail\')">✉ E-mail</button>' : "") +
    btnHtml("Mégse", "fbClose()", "gh") + '</div><p id="fbs" aria-live="polite" class="mut"></p></div>';
  d.addEventListener("mousedown", function (e) { if (e.target === d) fbClose(); });
  d.addEventListener("keydown", fbKey);
  document.body.appendChild(d);
  document.body.classList.add("fbo");
  $("fbx").focus();
}
function fbClose(silent) {
  var d = $("fbm");
  if (!d) return;
  d.remove();
  document.body.classList.remove("fbo");
  if (!silent && fbState.from && fbState.from.focus) try { fbState.from.focus(); } catch (e) {}
}
/* Esc zár; a Tab az ablakon belül marad. */
function fbKey(e) {
  if (e.key === "Escape") { e.preventDefault(); fbClose(); return; }
  if (e.key !== "Tab") return;
  var f = [].filter.call($("fbm").querySelectorAll("select,textarea,input,button"), function (x) { return !x.disabled; });
  if (!f.length) return;
  var a = f[0], z = f[f.length - 1];
  if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
  else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
}
function fbOk() {
  if ($("fbx").value.trim()) return true;
  $("fbs").textContent = "Előbb írj pár szót az üzenethez.";
  $("fbx").focus();
  return false;
}
function fbWith() { return !!($("fbc") && $("fbc").checked); }
function fbCopy() {
  if (!fbOk()) return;
  var t = fbText(fbWith()), s = $("fbs");
  var done = function (ok) { s.textContent = ok ? "Kimásoltam a vágólapra. Küldd el " + (CFG.contact || "a készítőnek") +
      "." : "A másolás nem sikerült: jelöld ki a szöveget és másold ki kézzel."; };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { done(true); }, function () { fbFallback(t, done); });
  else fbFallback(t, done);
}
function fbFallback(t, done) {
  var ta = document.createElement("textarea");
  ta.value = t; ta.style.position = "fixed"; ta.style.opacity = "0";
  document.body.appendChild(ta); ta.select();
  var ok = false;
  try { ok = document.execCommand("copy"); } catch (e) {}
  ta.remove(); done(ok);
}
/* GitHub-hibajegy vagy e-mail: az URL hossza korlátos, ezért a hosszú kódot kihagyjuk, a teljes szöveg viszont a vágólapra is kerül. */
/* A js/config.js-ben a cím kódolva áll ("x:…", a tools/mail_enc.py készíti), hogy a forrásban ne legyen „@”-os szöveg, amit
   a robotok begyűjthetnek. Csak kattintáskor fejtjük vissza (megfordítás, XOR 7, base64); a sima cím is működik. */
function fbMail() {
  var m = CFG.mail || "";
  if (!/^x:/.test(m)) return m;
  try { return atob(m.slice(2)).split("").map(function (c) { return String.fromCharCode(c.charCodeAt(0) ^ 7); }).reverse().join(""); }
  catch (e) { return ""; }
}
function fbGo(how) {
  if (!fbOk()) return;
  var limit = how === "gh" ? 6000 : 1800, full = fbText(fbWith()), t = full, cut = false;
  if (encodeURIComponent(t).length > limit) { t = fbText(false); cut = fbWith(); }
  if (encodeURIComponent(t).length > limit) { t = t.slice(0, Math.floor(limit / 4)); cut = true; }
  var title = "[" + (FB_CAT[+$("fbk").value] || "").split(" (")[0] + "] " + fbState.w.t.slice(0, 80);
  var url = how === "gh"
    ? "https://github.com/" + CFG.repo + "/issues/new?title=" + encodeURIComponent(title) + "&body=" + encodeURIComponent(t)
    : "mailto:" + fbMail() + "?subject=" + encodeURIComponent("PyTanuló visszajelzés: " + title) + "&body=" + encodeURIComponent(t);
  if (cut) fbFallback(full, function () {});
  $("fbs").textContent = cut ? "A kód túl hosszú ahhoz, hogy a hivatkozásba férjen: a teljes szöveget a vágólapra is másoltam, " +
      "illeszd be az üzenet végére." : "Megnyitottam az előre kitöltött üzenetet.";
  window.open(url, how === "gh" ? "_blank" : "_self", "noopener");
}
