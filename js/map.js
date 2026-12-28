/*
 * Tanulási térkép: a témalista helyett (választható nézet a kezdőlapon) egy kanyargó ösvény, amelyen a kész témák
 * kivilágosodnak, a következő téma lüktet („Itt tartasz”), minden 4. téma után mérföldkő jön, a végén a cél.
 * A nézet választása a böngészőben marad (pyt-view: "list" / "map").
 */
function homeView() { try { return localStorage.getItem("pyt-view") === "map" ? "map" : "list"; } catch (e) { return "list"; } }
function setHomeView(v) { try { localStorage.setItem("pyt-view", v); } catch (e) {} home(); }
var MAP_DY = 96;
function mapX(i) { return 50 + 28 * Math.sin(i * 1.1); }
function mapHtml(y, L) {
  var nx = -1, n = L.length;
  L.forEach(function (_, i) { if (nx < 0 && !isDone(y + "-" + i)) nx = i; });
  var P = [];
  for (var i = 0; i <= n; i++) P.push([mapX(i), 56 + i * MAP_DY]);
  var H = P[n][1] + 70;
  var seg = function (a, b) { return " C " + P[a][0] + " " + (P[a][1] + MAP_DY / 2) + " " + P[b][0] + " " + (P[b][1] - MAP_DY / 2) + " " + P[b][0] + " " + P[b][1]; };
  var all = "M " + P[0][0] + " " + P[0][1], done = all, upto = nx < 0 ? n : nx;
  for (i = 1; i <= n; i++) { all += seg(i - 1, i); if (i <= upto) done += seg(i - 1, i); }
  var nodes = L.map(function (e, i) {
    var d = isDone(y + "-" + i), cur = i === nx, ms = i % 4 === 3, side = P[i][0] < 50 ? "r" : "l";
    return '<button class="mnode' + (d ? " d" : "") + (cur ? " cur" : "") + (ms ? " ms" : "") + " " + side + '" style="--x:' + P[i][0].toFixed(1) + ";left:" + P[i][0] + "%;top:" + P[i][1] +
        'px" onclick="lesson(' + i + ')"' + (cur ? ' aria-current="step"' : "") + '><b aria-hidden="true"><span>' + (d ? "✓" : i + 1) + "</span></b>" +
        '<span class="mlb">' + (d ? '<span class="sr">Kész: </span>' : "") + (cur ? '<em>Itt tartasz</em>' : "") + (ms ? '<em class="msl">' + (d ? "⛳ Mérföldkő elérve" : "⛳ Mérföldkő") + "</em>" : "") + esc(e.n) + "</span></button>";
  }).join("");
  var fin = nx < 0;
  return '<div class="map" style="height:' + H + 'px" role="group" aria-label="Tanulási térkép: ' + GRADE_NAME[y] + '">' +
    '<svg class="mpath" viewBox="0 0 100 ' + H + '" preserveAspectRatio="none" aria-hidden="true"><path class="mall" d="' + all + '"/>' +
      (upto > 0 ? '<path class="mdone" d="' + done + '"/>' : "") + "</svg>" + nodes +
    '<div class="mgoal r' + (fin ? " d" : "") + '" style="--x:' + P[n][0].toFixed(1) + ";left:" + P[n][0] + "%;top:" + P[n][1] + 'px"><b aria-hidden="true">🏆</b><span class="mlb">' +
      (fin ? GRADE_NAME[y] + " kész!" : "Cél: " + GRADE_NAME[y]) + "</span></div></div>";
}
