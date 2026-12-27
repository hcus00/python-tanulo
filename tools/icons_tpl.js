/* GENERÁLT FÁJL – a tools/icons_gen.py készíti (az emoji -> ikon táblát ott bővítsd), ne ezt szerkeszd.
 *
 * Ikonok emojik helyett. Az emojik minden eszközön (Windows, Android, iOS, Linux) másképp néznek ki, ezért az oldal
 * megjelenítéskor egységes SVG ikonokra cseréli őket (színesek, lásd ICOL; színes gombokon a gomb szövegszínét kapják). A szövegben (js/*.js, tananyag/) tehát
 * továbbra is emoji áll, a csere automatikus: egy MutationObserver minden újonnan megjelenő szövegben elvégzi.
 * Kivétel: kód (pre, code, textarea), a program kimenete (.rout), SVG-ábrák, legördülő listák és a data-noico elemek.
 * Az attribútumokban (title, aria-label, placeholder) nem cserél.
 *
 * Az ikonok a Lucide készletből valók (https://lucide.dev), ISC licenc:
 * Copyright (c) Lucide Icons and Contributors. Permission to use, copy, modify, and/or distribute this software for any
 * purpose with or without fee is hereby granted, provided that the above copyright notice and this permission notice appear
 * in all copies. THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH REGARD TO THIS SOFTWARE.
 */
var ICONS = /*ICONS*/;
var EMO = /*EMO*/;
/* ikonszínek: ikonnév -> színcsoport (a színek a css/style.css-ben, világos és sötét témához); ami nincs benne, a szöveg színét kapja */
var ICOL = /*ICOL*/;

/* ikon HTML-ként: ico("search"), ico("search", "big") */
function ico(name, cls) {
  return '<svg class="ic' + (ICOL[name] ? " k-" + ICOL[name] : "") + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (ICONS[name] || "") + "</svg>";
}

(function () {
  /* a leghosszabb kulcs előre (pl. a ZWJ-sorozatok); a változatválasztó (U+FE0F) elhagyható, kivéve, ha a kulcs maga tartalmazza */
  var keys = Object.keys(EMO).sort(function (a, b) { return b.length - a.length; });
  var src = keys.map(function (k) { return k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + (/\uFE0F$/.test(k) ? "" : "\\uFE0F?"); }).join("|");
  var RE = new RegExp(src, "g"), TEST = new RegExp(src);
  var SKIP = "pre,code,textarea,script,style,svg,select,option,.rout,[data-noico]";
  var tpl = document.createElement("template");
  function key(m) { return EMO[m] ? m : m.replace(/\uFE0F$/, ""); }
  function swap(t) {
    var s = t.data, out = "", last = 0, m;
    RE.lastIndex = 0;
    while ((m = RE.exec(s))) {
      out += esc(s.slice(last, m.index)) + ico(EMO[key(m[0])]).replace('<svg class="ic', '<svg data-e="' + m[0] + '" class="ic emo');
      last = RE.lastIndex;
    }
    tpl.innerHTML = out + esc(s.slice(last));
    t.parentNode.replaceChild(tpl.content, t);
  }
  function scan(root) {
    if (root.nodeType === 3) { if (TEST.test(root.data) && root.parentNode && !root.parentNode.closest(SKIP)) swap(root); return; }
    if (root.nodeType !== 1 || root.closest(SKIP)) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) { return TEST.test(n.data) && !n.parentNode.closest(SKIP) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT; }
    });
    var L = [], n;
    while ((n = w.nextNode())) L.push(n);
    L.forEach(swap);
  }
  window.icoScan = scan;
  function start() {
    scan(document.body);
    new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        if (m.type === "characterData") scan(m.target);
        else m.addedNodes.forEach(scan);
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
