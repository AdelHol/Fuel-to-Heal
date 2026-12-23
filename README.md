# Fuel to Heal

Denní přehled: co jsem snědla, kolik energie a živin ještě chybí, abych pokryla celý výdej. Cílem je jíst dost, ne hubnout.

## Co je kde

- `app/index.html`: obrazovky, `app/style.css`: vzhled
- `app/js/`: logika podle oblastí, soubory se načítají v pořadí z `index.html` a sdílejí proměnné
  - `core.js` pomocné funkce, stav a ukládání, `main.js` záložky, dny a nastavení, `sources.js` načtení databáze, `garmin.js` propojení s Garminem
  - `target.js` výpočet denního cíle, `foods.js` seznamy potravin
  - `figures.js` avataři, pózy a stárnutí po alkoholu, `scenes.js` motivy hora, maraton a kolo, `hero.js` pohyb panáčka a simulace, `today.js` Dnes, `log.js` Jídlo, `kt.js` Kalorické tabulky, `training.js` Trénink, `body.js` Tělo, `trend.js` Vývoj, `lang.js` přepínač jazyka, `en.js` anglický slovník
- `app/foods.json`: výrobky prodávané v Česku s čárovými kódy
- `app/basic.json`: 150 základních potravin
- `DISH` v `app/js/foods.js`: běžná česká jídla z domácích receptů, hodnoty se počítají ze surovin v `basic.json` a jsou orientační
- `scripts/`: příprava obou seznamů
- `tests/flow.js`: průchod aplikací v prohlížeči s ukázkovými daty

## Obrazovky

| Záložka | Na co odpovídá |
|---|---|
| Dnes | Kolik mi chybí, co jsem snědla, čím to doplnit, z čeho se cíl skládá a simulace jídla a alkoholu |
| Jídlo | Zápis: hledání, čárový kód, popis, fotka, Kalorické tabulky |
| Aktivita | Aktivity z Garminu, plán a počasí |
| Tělo | Ručně (údaje pro výpočet, bolest), InBody (soubor nebo ručně, historie), Z Garminu (váha, regenerace, cyklus) |
| Kalendář | Bilance, přijaté, celkové a aktivní kalorie, sport s intenzitou, plán kontrolních měření, InBody a menstruace po dnech |
| Vývoj | Pokrytí výdeje za 14 dní a jak se počítá |

## Jak aplikace běží

Obě verze používají stejné soubory v `app/`.

**Na tvém počítači** (potřebuje [Node.js](https://nodejs.org) 20 nebo novější):

```
npm start
```

Otevři http://localhost:4321. V Propojení vlož klíč z [Garmin Connect](https://connect.garmin.com/app/settings/personalApiToken) a klepni na Připojit Garmin. Data i klíč zůstanou ve složce `data/`, která se do gitu neukládá. Server je dostupný jen z tohoto počítače. Klíč je v souboru `data/keys.json` nezašifrovaný, čitelný jen pro tvůj účet v počítači.

Fotky jídla, popis větou a jídelníček z Kalorických tabulek čte [Claude Code](https://code.claude.com/docs) nainstalovaný a přihlášený na stejném počítači. Fotky a texty se mu posílají a čerpá to limit předplatného. Přihlášení obnovíš příkazem `claude auth login`. Když ho aplikace nenajde, nastav cestu proměnnou `CLAUDE_BIN`.

Počasí dává [Open-Meteo](https://open-meteo.com) (data CC BY 4.0), posílá se mu jen název místa.

Kalorické tabulky se automaticky nestahují, jejich [podmínky](https://www.kaloricketabulky.cz/smluvni-podminky) to zakazují (§ 10).

**Na claude.ai** jako artifact: uložená data (`db`), Garmin přes konektor Running Workout (`mcp`) a Claude (`sample`) poskytuje claude.ai přes `claude.use(...)`. Ve vlastní verzi stejné rozhraní nabízí `app/js/local.js`.

- `app/js/calendar.js`: kalendář a kontrolní měření
- `app/js/inbody.js`: měření InBody ze souboru (PDF, obrázek, CSV) nebo ručně, historie v záložce Tělo
- `server/server.js`: stránka, ukládání dat a klíče
- `server/garmin.js`: Garmin Personal API
- `server/claude.js`: čtení fotek a textů přes Claude Code
- `server/off.js`: dohledání čárového kódu, který v seznamu chybí
- `server/weather.js`: předpověď z Open-Meteo

## Verze do telefonu s vlastním přihlášením

`cloud/` přidává ke stejné aplikaci přihlášení a databázi Firebase. Zápisy fungují i bez signálu, odešlou se po připojení. `cloud/firestore.rules` pustí každý účet jen k vlastním datům. Zatím není nasazená a chybí v ní Garmin a čtení fotek.

1. Nastavení projektu z Firebase vlož do `cloud/config.js`.
2. `npm run build:cloud` sestaví aplikaci do `dist/`, `firebase deploy` ji nahraje.
3. Test proti emulátoru: `firebase emulators:exec --project demo-fuel --only auth,firestore "npm run test:cloud"`.

## Test

```
npm install
npm test
```

Je potřeba Chrome. Jinou cestu k němu nastav proměnnou `CHROME`.

## Obnova seznamů

```
curl -s https://openfoodfacts-ds.s3.eu-west-3.amazonaws.com/en.openfoodfacts.org.products.csv.gz | python3 scripts/filter_off.py cz.tsv
python3 scripts/build_foods.py cz.tsv app/foods.json
python3 scripts/build_basic.py <složka s USDA SR28> app/basic.json
python3 scripts/build_usda.py <složka s USDA SR28> <WEIGHT.txt> app/usda.json
python3 scripts/add_packs.py cz.tsv app/foods.json
```

## Zdroje dat

- Open Food Facts, licence [ODbL](https://opendatacommons.org/licenses/odbl/1-0/)
- USDA National Nutrient Database, Release 28, volné dílo
- [PDF.js](https://mozilla.github.io/pdf.js/) 3.11.174 v `app/vendor/`, licence Apache 2.0

## Garmin v telefonu

`.github/workflows/garmin.yml` každou hodinu spustí `server/garmin_cloud.js`: stáhne posledních 30 dní z Garmin Personal API a uloží je do účtu v aplikaci. Potřebuje tři tajné hodnoty v Settings > Secrets and variables > Actions: `GARMIN_KEY`, `APP_EMAIL` a `APP_PASSWORD`. Bez nich běh skončí hned a nic nedělá. Výpis běhu je veřejný, proto obsahuje jen kód výsledku. InBody čte `app/js/inread.js` přímo v zařízení (test `npm run test:inbody`).
