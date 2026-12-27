/* Az oldal beállításai. Ezt a fájlt a készítő szerkeszti, a többi fájlhoz nem kell nyúlni.
 *
 * repo:    a GitHub-tároló neve "felhasználó/tároló" alakban (pl. "horvathbence/pytanulo"). Ha megadod, a Visszajelzés ablakban
 *          megjelenik a „GitHub-hibajegy” gomb, amely előre kitöltött új hibajegyet nyit a tárolódban (a diáknak GitHub-fiók kell hozzá).
 * mail:    e-mail-cím. Ha megadod, megjelenik az „E-mail” gomb (a diák levelezőprogramja nyílik meg előre kitöltött levéllel).
 *          Ne sima címet írj ide, hanem a kódolt változatát, különben a robotok begyűjthetik a forrásból:
 *          python3 tools/mail_enc.py cim@pelda.hu   ->  a kiírt "x:..." szöveget másold ide. (A build --check szól, ha sima cím áll itt.)
 * contact: ha sem repo, sem mail nincs megadva, ezt írja ki az ablak arra, hogy kinek küldje el a másolt szöveget (pl. "a tanárodnak").
 * (Az oldal verziója a js/info.js újdonságlistájának legfelső elemében van, az kerül a Visszajelzés szövegébe is.) */
var CFG = {
  repo: "hcus00/python-tanulo",
  mail: "",
  contact: "a tanárodnak vagy az oldal készítőjének"
};
