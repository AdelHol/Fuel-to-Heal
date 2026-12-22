# Fuel to Heal

Denní přehled: co jsem snědla, kolik energie a živin ještě chybí, abych pokryla celý výdej. Cílem je jíst dost, ne hubnout.

## Co je kde

- `app/index.html`: celá aplikace (HTML, CSS i JavaScript)
- `app/foods.json`: výrobky prodávané v Česku s čárovými kódy
- `app/basic.json`: 150 základních potravin
- `scripts/`: příprava obou seznamů
- `tests/flow.js`: průchod aplikací v prohlížeči s ukázkovými daty

## Jak aplikace běží

Stránka je artifact na claude.ai. Uložená data (`db`), Garmin přes konektor Running Workout (`mcp`) a čtení textu a fotek (`sample`) jí poskytuje claude.ai přes `claude.use(...)`. Mimo claude.ai se stránka zobrazí, ale tyto tři věci nefungují. Samostatná mobilní aplikace pro ně bude potřebovat vlastní server.

Osobní údaje do repozitáře nepatří. Jsou jen v databázi aplikace.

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
```

## Zdroje dat

- Open Food Facts, licence [ODbL](https://opendatacommons.org/licenses/odbl/1-0/)
- USDA National Nutrient Database, Release 28, volné dílo
