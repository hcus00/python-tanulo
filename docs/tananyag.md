# A tananyag szerkesztése

A tananyag a `tananyag/` mappában van, évfolyamonként egy mappa (`9`, `10`, `11`), témánként egy szöveges fájl. Az **emelt szintű fakultáció** a `tananyag/emelt/` mappában van: nem külön évfolyam, hanem a 11. évfolyamra épülő plusz anyag (18 fejezet). Belül a 12-es azonosítót kapja (a felületen `12-3` a fejezet helye, a generált fájl a `js/data/grade12.js`). A **teknőcgrafika** a `tananyag/teknoc/` mappában van (9 fejezet): ez sem évfolyam, hanem önálló fejezet, belül a 13-as azonosítót kapja (`js/data/grade13.js`, a fülön 🐢). A `js/app.js` elején a `GRADES` (évfolyamok listája), a `GRADE_SHORT` (rövid név a fülön) és a `GRADE_NAME` (hosszú név a fejlécben) határozza meg a megjelenítést. A fájlnév sorszámmal (`00-`, `01-`, …) kezdődik, ez adja a témák sorrendjét. Szerkesztés után a projekt gyökeréből:

```
python3 tools/build.py            # legenerálja a js/data/*.js fájlokat (és ellenőrzi a feladatokat)
python3 tools/build.py --check    # csak azt ellenőrzi, hogy a js/data/ egyezik-e a forrásfájlokkal
python3 tools/build.py --no-cache # gyorsítótár nélkül, minden mintamegoldást újra lefuttat
```

A build a mintamegoldások futtatásának eredményét a `tools/.build-cache.json` fájlban tárolja (nincs a repóban), és párhuzamosan dolgozik, így egy szövegjavítás után néhány másodperc alatt lefut. A `--check` azt is ellenőrzi, hogy a `sw.js` offline listája (`SHELL`) tartalmazza-e az oldal minden saját fájlját, hogy a Pyodide verziója a `js/runner.js`-ben és a `tests/package.json`-ban azonos-e, hogy minden emojinak van-e ikonja (`js/icons.js`), és hogy a `css/style.css` kapcsos zárójelei párosak-e, illetve nincs-e benne kétszer ugyanaz a szelektor.

**Stabil azonosítók: fejezet beszúrása vagy átrendezése.** A mentett haladás nem a sorszámokhoz, hanem stabil azonosítókhoz kötődik:

- a **téma azonosítója** a fájlnév a sorszám nélkül, az évfolyammal: `tananyag/9/09-szamlalos-ciklus.txt` → `9/szamlalos-ciklus` (emeltnél `12/…`);
- a **feladat azonosítója** az `id: N` mező (a témán belül egyedi pozitív egész): `9/szamlalos-ciklus/6`.

Ezért a fájlok **szabadon átszámozhatók** (új fejezet beszúrása, sorrendcsere), és a feladatok egy fájlon belül **szabadon átrendezhetők**: a diákok haladása megmarad, migráció nem kell. Új feladatnál az `id` mezőt nem kell kézzel beírni: a `python3 tools/build.py` a hiányzókat pótolja (a fájl legnagyobb azonosítója + 1) és visszaírja a forrásfájlba; a `--check` (és a GitHub Actions) hibát jelez, ha valamelyik feladatnak nincs azonosítója. Amit **ne** csinálj:

- ne nevezd át a fájlt a sorszám utáni részében (a sorszám átírása rendben van), és ne írd át egy meglévő feladat `id`-jét: ilyenkor a hozzá tartozó haladás elvész;
- egy törölt feladat azonosítóját ne add oda új feladatnak (különben a régi feladat „megoldva” jelzését örökli).

Ha mégis át kell nevezni egy témát vagy azonosítót, a `js/migrate.js` `migrate()` függvényébe kell új lépés (a `pyt` kulcs `mv` mezője a migrációs verzió, jelenleg 5). Az 5. lépés írta át a régi, sorszámos kulcsokat (`9-3`, `9-3-2`) a stabilakra; ehhez a `SNAP5` pillanatkép tárolja a tananyag akkori elrendezését, ezt ne módosítsd.

A generált `js/data/*.js` fájlokat is fel kell tölteni a repóba (a GitHub Pages nem futtat buildet). Ha elfelejted újragenerálni, a GitHub Actions ellenőrzése hibát jelez.

### Egy téma fájlja

```
# Számlálós ciklus

## Miért kell ciklus?
Szakaszszöveg. Használhatók a <b>félkövér</b> és a <code>kód</code> jelölők. A < és > jelet
&lt; és &gt; alakban írd. A „- ” kezdetű sorok felsorolássá, az „1. ” kezdetűek számozott listává válnak.
```python
for i in range(5):
    print("Szia!")
```
@abra for_osszeg

## Megoldás: valami
A „Megoldás” szóval kezdődő szakasz lenyitható blokk lesz.

A kódpéldákban **ne írd megjegyzésbe a kimenetet** (`print(len(szo))   # 6`): a példákat a tanulók a 🔮 Előbb tippelek gombbal megtippelhetik, és a ▶ Kipróbálom gombbal úgyis látják az eredményt. Magyarázó megjegyzés maradhat (`# az utolsó számjegy`), és az is, ahol a megjegyzés maga a tanulság (például egy hibás példánál: `# a 6 benne maradt!`).

### teszt
id: 1
kerdes: Hányszor ír ki valamit a program?
kod: |
  for i in range(4):
      print("x")
valaszok:
- 3
- 4
- 5
jo: 1
magyarazat: A range(4) négy értéket ad.
```

- A fájl első sora `# A téma címe`. Utána `## Szakasz címe` sorok következnek: szöveg, opcionálisan egy kódblokk (három visszafelé aposztróf közé, a kódban kettős idézőjelet használj) és egy `@abra kulcs` sor (az ábra kulcsa a `js/flowchart.js` `FLOWCHARTS` objektumából).
- Az első `### típus` sortól kezdve már feladatok vannak. Egy feladat `mező: érték` sorokból áll. Többsoros érték: `mező: |` és alatta két szóközzel beljebb húzott sorok. Lista: `mező:` és alatta `- elem` sorok (többsoros elem: `- |` és négy szóközzel beljebb húzott sorok).
- A mezők nevei ékezet nélküliek. Az elhagyható mezőket nem kell kitölteni.
- Minden leckefeladat első mezője az `id: N` (a stabil azonosító, lásd fent); új feladatnál elhagyhatod, a build pótolja. A feladatlap-bank (`tananyag/feladatlap/`) és az érettségi feladatsorok feladatainak nem kell `id`.

### Magyarázó dobozok egy szakaszban: `@kulcs` és `@hiba`

Egy szakasz szövege után (a kódblokk vagy az `@abra` sor elé, de bárhová a szakaszon belül írhatók) két külön sor adható meg:

```
@kulcs Az <code>input()</code> mindig szöveget ad vissza.
@hiba TypeError: can only concatenate str (not "int") to str | A + jel szöveget és számot nem tud összefűzni. | Alakítsd szöveggé a számot: <code>str(szam)</code>.
```

- A `@kulcs` egyetlen mondatos **💡 Kulcsgondolat** doboz (szakaszonként több is lehet; a Puska is ezeket gyűjti).
- A `@hiba` **⚠️ Gyakori hiba** doboz: `hibaüzenet | emberi nyelven | javítás` (pontosan három rész, ` | ` elválasztóval). A hibaüzenet a valódi Python 3.12 üzenet legyen. Ha nincs hibaüzenet, a hiba jelét írd (például „Nincs hibaüzenet, csak rossz alakzat”). Ezekből áll a menü **Hibakártyák** gyűjteménye is.
- A szöveg HTML-t is tartalmazhat (`<code>`, `&lt;`). A kettős idézőjel a kódban és a szövegben egyaránt marad.
- A build a szakasz 5. elemeként (`s[4] = {k: [...], h: [[...]]}`) írja ki.

### Lépcsős feladatok: `lepcso`

Egy `kod` vagy `hiba` feladat kaphat `lepcso: 1/3` mezőt (az alak: `sorszám/darabszám`, 1–3 lépcső). A feladat előtt „🪜 1/3 lépcső” jelzés látszik. A javasolt sor: 1/3 kitöltendő (`___` helyeket kell kitölteni), 2/3 adott váz, 3/3 önálló megoldás, mind ugyanabban a témában, egymás után. A `___` a kezdőkódban szintaktikai hibát ad, ez szándékos, az ellenőrzést a build a megoldás futtatásával végzi.

### A szószedet: `tananyag/szotar.txt`

Soronként egy bejegyzés: `kifejezés | meghatározás | téma`, ahol a téma a stabil azonosítója: `évfolyam/fájlnév a sorszám nélkül` (`9/valtozok-es-tipusok`, emeltnél `12/szotarak`), így a fejezetek átszámozása után sem kell hozzányúlni. A `#` kezdetű sorok megjegyzések. A build ellenőrzi, hogy a téma létezik, és hogy a kifejezések egyediek; a kimenet a `js/data/szotar.js` (`GLOS`).

### Feladattípusok

| típus | mezők | megjegyzés |
| --- | --- | --- |
| `teszt` | `kerdes`, `valaszok`, `jo` (0-tól), `magyarazat`; elhagyható: `abra`, `kod` | tesztkérdés |
| `abrakod` | mint a `teszt`, kötelező az `abra` | ábra–kód párosítás: a válaszok kódrészletek (a `- \|` alak kell hozzá) |
| `beiros` | `kerdes`, `elfogad` (lista); elhagyható: `abra`, `kod`, `segitseg` | az elfogadott válaszok listája, a kis-nagybetű és a felesleges szóköz nem számít |
| `mikiir` | `kod`; elhagyható: `segitseg` | „Mit ír ki?”: a választ a build a program lefuttatásával számolja ki (egysoros kimenet kell) |
| `kod` | `kerdes`, `kezdokod`, `megoldas`, `tesztek`; elhagyható: `segitseg` | 💻 programozós feladat |
| `fofeladat` | mint a `kod` | ⚔️ témazáró főfeladat: a lecke végén külön kártyán jelenik meg, 40 XP jár érte, saját jelvényei vannak. Témánként egy legyen, ami a téma szinte minden eszközét használja |
| `rajz` | `kerdes`, `kezdokod`, `megoldas`; elhagyható: `segitseg`, `fofeladat: igen` | 🐢 teknőcrajz-feladat: a build lefuttatja a megoldást a teknőc-modullal, a rajzot (`dr`) elmenti mintának, a felület pedig a diák rajzát képpontonként veti össze vele (alak és szín, 96%-os egyezés kell). Tesztek nincsenek; a feladatlap-generátor kihagyja |
| `hiba` | mint a `kod`, a `kezdokod` a hibás program | 🐞 a build ellenőrzi, hogy a hibás kód tényleg elbukik egy teszten |
| `sorrend` | `kerdes`, `sorok` (a helyes sorrend); elhagyható: `tesztek`, `segitseg` | 🧩 Parsons-feladat; `tesztek` esetén más jó sorrendet is elfogad |
| `nyomkovetes` | `kerdes`, `kod`, `sor` (a figyelt **ciklus** fejsorának száma, vagy egy sor a ciklusmagban; a build a legbelső tartalmazó ciklust veszi, `break`-es ciklus nem lehet), `valtozok` (vesszővel); elhagyható: `segitseg`, `valtozatok` | 🔍 a táblázat celláit a build számolja ki: az 1. sor a **kezdőállapot** (a ciklus előtt, ez a minta), a többi a ciklus **1., 2., … lefutása utáni** állapot (4–10 sor). Ha egy változó még nem létezik (pl. a `for` ciklusváltozója), „–” áll. Beágyazott ciklusnál a külső ciklust követi a táblázat. Az adatban: `rows`, `hid` (a kitöltendő cellák), `at` (a ciklus fejsora), `to` (a ciklus utolsó sora). A kód a lapon sorszámozva, a ciklus kiemelésével jelenik meg. Ha a tanuló mindenhová az előző sor értékét írja, a visszajelzés ezt felismeri |

**Tippek.** A `segitseg` mező egy szöveg vagy egy lista (`segitseg:` után `- tipp` sorok). A `kod` és `hiba` feladatoknál ezek az első szintek; a többit (szerkezet, hiba helye, megoldás eleje) a build a `megoldas` és a `kezdokod` alapján magától készíti, a teljes megoldás az utolsó szint. Nem kell külön semmit megadnod, de egy jó szerzői tipp sokat segít. Részletek: [mukodes.md](mukodes.md#lépcsőzetes-tippek).

**Tesztek** (`kod`, `hiba`, `sorrend`): minden listaelem egy teszt, `bemenet || pre: adatsorok || seed: szám` alakban. A bemenet az `input()` értékei (`\n` az új sor), a `pre` a kód első sorait cseréli le (így a kódban megadott lista is több adattal tesztelhető), a `seed` a `random` kezdőértéke. Elég a bemenetet megadni: a **várt kimenetet a build a `megoldas` valódi lefuttatásával számolja ki**. Üres bemenet: egy sor, amelyen csak `-` áll.

**Fájlok a feladatban** (`kod`, `hiba`, `sorrend`). A `fajlok:` lista elemei `név || tartalom` alakúak (a `\n` új sort jelent), ezeket a feladat megmutatja, és a program a futtatás előtt megtalálja a munkakönyvtárban. A tesztekben `|| files: név=tartalom;; másik=tartalom` cseréli le őket. A futtató minden futás előtt létrehozza, utána törli a fájlokat (a program által írt fájlokat is), ezért a futások nem hatnak egymásra. Az adatfájl a generált adatban a `fl` mező, a tesztek ötödik eleme.

```
### kod
kerdes: A szamok.txt fájl soronként egy számot tartalmaz. Írd ki az összegüket.
fajlok:
- szamok.txt || 4\n8\n15
kezdokod: |
  # Írd ide a programot
megoldas: |
  osszeg = 0
  with open("szamok.txt", encoding="utf-8") as f:
      for sor in f:
          osszeg += int(sor)
  print(osszeg)
tesztek:
-
- || files: szamok.txt=5\n-3
```

Ha egy feladat **mondatszerű leírást** vagy más kódblokkot mutat a kérdés fölött (nem futtatható pszeudokód), a `kod:` mezőbe kerül, a megoldás kezdőkódja pedig a `kezdokod`-ba.

```
### kod
kerdes: Olvass be egy számot, és írd ki a dupláját.
kezdokod: |
  szam = int(input())
megoldas: |
  szam = int(input())
  print(szam * 2)
tesztek:
- 3
- -1
- 0
```

Az indulókód végére a build mindig sortörést tesz. Ha hibát vétesz a forrásfájlban (hibás megoldás, hiányzó mező, rossz típus), a build hibaüzenettel megáll, és megmondja, melyik fájl hányadik feladata a hibás.

## Lektorálás

```
python3 tools/lektor.py            # a találatok listája
python3 tools/lektor.py --strict   # hibakóddal lép ki, ha van „H” (hiba) szintű találat (a CI is ezt futtatja)
```

A `build.py` az alapvető hibákat fogja (hiányzó mező, hibás megoldás); a `lektor.py` a stílust és a következetességet nézi: lambda a forrásban, szintaktikai hiba a lecke kódpéldájában (a hibáról szóló szakaszoknál csak jelzi), kiegyensúlyozatlan HTML-címke, két egyforma válaszlehetőség, majdnem azonos kérdés és azonos válasz, dupla szóköz, szóismétlés, egyenes idézőjel a szövegben (a magyar: „…”), nagyon hosszú mondat és szakasz, a jó válasz a leghosszabb legyen-e (a tanulók ebből sejtik), a jó válasz helye. Szintek: **H** hiba (javítandó), **F** figyelmeztetés, **I** tájékoztató. A találatok a leckeszövegekre és a feladatmezőkre vonatkoznak; az érettségi feladatsorokat a build és a tesztek ellenőrzik.

## Új folyamatábra

A `js/flowchart.js` fájlban vegyél fel egy új kulcsot a `FLOWCHARTS` objektumba. Az `fcBuild(magasság, leírás, rajzoló függvény)` segédeszközei: `term` (START/STOP), `io` (be/ki), `proc` (tevékenység), `dec` (elágazás), `arr` (nyíl), `lab` / `labv` (igen–nem felirat), `text`, valamint a szemléltető ábrákhoz `box` (négyzet), `circ` (kör), `t` (középre igazított szöveg), `tl` (balra igazított szöveg), `ln` (vonal), `raw` (nyers SVG, például áttetsző körökhöz). A `fcRows(leírás, sorok, felirat)` négyelemes sorokat rajzol (a rendezés lépéseihez). A `fcCells(értékek, leírás, felirat)` kész indexes cellasort rajzol (szöveg és lista indexelésének bemutatására). A kész ábrát a szakasz `@abra kulcs` sora vagy a feladat `abra` mezője hívja elő:

```js
FCD.sajat = function () {
  return fcBuild(200, "Folyamatábra: ...", function (f) {
    var s = f.term(150, 24, "START");
    var p = f.proc(150, 90, "x = 1");
    f.arr([s.b, p.t]);          // .t felső, .b alsó, .l bal, .r jobb csatlakozási pont
  });
};
```

Az ábrák inline SVG-ként készülnek, ezért a világos/sötét témaváltást automatikusan követik, képernyőolvasónak szöveges leírást adnak (`role="img"`), és minden képernyőméreten élesek.


## A feladatlap-bank (a tanári feladatlap generátorhoz)

A 📝 Feladatlap generátor a leckék feladatain kívül egy külön bankból is válogat: `tananyag/feladatlap/<mappa>/NN-….txt` (a fájl neve **megegyezik a lecke fájljának nevével**, így tudja a build, melyik témához tartozik). A fájl első sora `# Cím`, utána csak feladatblokkok jönnek (`### típus`), szakaszok (`## …`) nem. A blokkok a leckék blokkjaival megegyeznek, plusz egy új típus:

| típus | mezők | megjegyzés |
| --- | --- | --- |
| `kimenet` | `kod`; elhagyható: `kerdes`, `bemenet` (stdin, `\n` a sortörés), `segitseg` | „Mit ír ki a program?”: a kimenet **több soros** is lehet (legfeljebb 10 sor), a választ a build a kód lefuttatásával számolja |

Az eredmény a `js/data/lapbank.js` (`WB["<évfolyam>-<téma>"]`); a böngésző csak a feladatlap generátor megnyitásakor tölti be.

### Sablonok: egy blokk, sok változat

Bármelyik blokkból sablon lesz, ha van benne `valtozatok:` lista. Minden elem (`- a=3; b=7`) külön feladatot ad, a `${a}`, `${b}` helyére az érték kerül (minden mezőben, a tesztek bemenetében is). A kimenetet, a nyomkövetési táblázatot és a tesztek elvárt kimenetét a build számolja a behelyettesített kódból, ezért hibás sablon a buildnél kiderül.

```
### kimenet
valtozatok:
- a=4; b=9
- a=12; b=5
- a=7; b=30
kod: |
  a = ${a}
  b = ${b}
  c = a
  a = b
  b = c
  print(a, b)
```

- Egy sablonnak legalább két változata legyen; a változat értékében nem lehet `;` és az elején/végén lévő szóköz elvész.
- Az azonos sablonból jött feladatok közül **egy lapra egy kerül**, a B csoportban pedig ugyanannak a sablonnak egy másik változata. Ezért érdemes 4–6 változatot írni.
- Nyomkövetésnél a táblázatnak 3–9 sorosnak kell lennie minden változatra (a build szól, ha nem).
- Ugyanazok a szabályok érvényesek, mint a leckékben: kettős idézőjel a kódban, **lambda nincs**, és csak az adott témában tanult elemeket használd.
- A leckékben szereplő, képernyőhöz kötött feladatok (gomb, szerkesztő, Játszótér említése) és a véletlenszámos tesztek nem kerülnek a feladatlapra.
