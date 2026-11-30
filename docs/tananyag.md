# A tananyag szerkesztése

A tananyag a `tananyag/` mappában van, évfolyamonként egy mappa (`9`, `10`, `11`), témánként egy szöveges fájl. Az **emelt szintű fakultáció** a `tananyag/emelt/` mappában van: nem külön évfolyam, hanem a 11. évfolyamra épülő plusz anyag (18 fejezet). Belül a 12-es azonosítót kapja (`12-3` a fejezet, `12-3-2` a feladat azonosítója, a generált fájl a `js/data/grade12.js`). A `js/app.js` elején a `GR` (évfolyamok listája), a `GN` (rövid név a fülön) és a `GL` (hosszú név a fejlécben) határozza meg a megjelenítést. A fájlnév sorszámmal (`00-`, `01-`, …) kezdődik, ez adja a témák sorrendjét. Szerkesztés után a projekt gyökeréből:

```
python3 tools/build.py            # legenerálja a js/data/*.js fájlokat (és ellenőrzi a feladatokat)
python3 tools/build.py --check    # csak azt ellenőrzi, hogy a js/data/ egyezik-e a forrásfájlokkal
```

**Fejezet beszúrása vagy átrendezése.** A fájlnevek sorszámai nem lehetnek hézagosak (`00-`, `01-`, …). A mentett haladás a fejezet sorszámára (`9-3`) és a feladat sorszámára (`9-3-2`) épül, ezért ha egy meglévő fejezet elé új kerül, vagy feladatok vándorolnak, a böngészőben mentett adatot át kell írni. Erre való a `js/app.js` elején a `migrate()` függvény (a `pyt` kulcs `mv` mezője a migrációs verzió, jelenleg 4). Átrendezésnél növeld a verziót, és adj hozzá egy új leképezést (a régi feladatazonosítókból az újakra, mint a `MAP4` táblázat); a kész fejezeteket a `migrate()` újraszámolja. Ha csak a fejezetek végére fűzöl újat, vagy egy fejezet végére új feladatot, migráció nem kell.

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

### teszt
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

- A fájl első sora `# A téma címe`. Utána `## Szakasz címe` sorok következnek: szöveg, opcionálisan egy kódblokk (három visszafelé aposztróf közé, a kódban kettős idézőjelet használj) és egy `@abra kulcs` sor (az ábra kulcsa a `js/flowchart.js` `FCD` objektumából).
- Az első `### típus` sortól kezdve már feladatok vannak. Egy feladat `mező: érték` sorokból áll. Többsoros érték: `mező: |` és alatta két szóközzel beljebb húzott sorok. Lista: `mező:` és alatta `- elem` sorok (többsoros elem: `- |` és négy szóközzel beljebb húzott sorok).
- A mezők nevei ékezet nélküliek. Az elhagyható mezőket nem kell kitölteni.

### Feladattípusok

| típus | mezők | megjegyzés |
| --- | --- | --- |
| `teszt` | `kerdes`, `valaszok`, `jo` (0-tól), `magyarazat`; elhagyható: `abra`, `kod` | tesztkérdés |
| `abrakod` | mint a `teszt`, kötelező az `abra` | ábra–kód párosítás: a válaszok kódrészletek (a `- \|` alak kell hozzá) |
| `beiros` | `kerdes`, `elfogad` (lista); elhagyható: `abra`, `kod`, `segitseg` | az elfogadott válaszok listája, a kis-nagybetű és a felesleges szóköz nem számít |
| `mikiir` | `kod`; elhagyható: `segitseg` | „Mit ír ki?”: a választ a build a program lefuttatásával számolja ki (egysoros kimenet kell) |
| `kod` | `kerdes`, `kezdokod`, `megoldas`, `tesztek`; elhagyható: `segitseg` | 💻 programozós feladat |
| `hiba` | mint a `kod`, a `kezdokod` a hibás program | 🐞 a build ellenőrzi, hogy a hibás kód tényleg elbukik egy teszten |
| `sorrend` | `kerdes`, `sorok` (a helyes sorrend); elhagyható: `tesztek`, `segitseg` | 🧩 Parsons-feladat; `tesztek` esetén más jó sorrendet is elfogad |
| `nyomkovetes` | `kerdes`, `kod`, `sor` (a figyelt sor száma), `valtozok` (vesszővel); elhagyható: `segitseg` | 🔍 a táblázat celláit a build számolja ki |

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

A `js/flowchart.js` fájlban vegyél fel egy új kulcsot az `FCD` objektumba. Az `fcBuild(magasság, leírás, rajzoló függvény)` segédeszközei: `term` (START/STOP), `io` (be/ki), `proc` (tevékenység), `dec` (elágazás), `arr` (nyíl), `lab` / `labv` (igen–nem felirat), `text`, valamint a szemléltető ábrákhoz `box` (négyzet), `circ` (kör), `t` (középre igazított szöveg), `tl` (balra igazított szöveg), `ln` (vonal), `raw` (nyers SVG, például áttetsző körökhöz). A `fcRows(leírás, sorok, felirat)` négyelemes sorokat rajzol (a rendezés lépéseihez). A `fcCells(értékek, leírás, felirat)` kész indexes cellasort rajzol (szöveg és lista indexelésének bemutatására). A kész ábrát a szakasz `@abra kulcs` sora vagy a feladat `abra` mezője hívja elő:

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
