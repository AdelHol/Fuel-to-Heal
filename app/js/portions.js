// Běžné porce: jednotka a její hmotnost v g. Potraviny mimo seznam mají porci v gramech.
const UNITS = {
  kus: [
    ...['Rohlík, bílé pečivo', 43, 'Bageta', 120, 'Tortilla pšeničná', 60, 'Croissant', 60, 'Palačinka', 80],
    ...['Müsli bar, ovesná tyčinka', 30, 'Rýžové chlebíčky', 9, 'Vejce', 55, 'Vejce vařené', 55, 'Vaječný bílek', 33],
    ...['Párek', 50, 'Klobása', 100, 'Banán', 120, 'Jablko', 180, 'Hruška', 170, 'Pomeranč', 150, 'Mandarinka', 75],
    ...['Kiwi', 75, 'Jahody', 12, 'Švestky', 30, 'Broskev', 150, 'Avokádo', 150, 'Datle', 20, 'Sušené fíky', 10],
    ...['Rajče', 120, 'Okurka', 300, 'Paprika červená', 120, 'Paprika zelená', 120, 'Mrkev', 80, 'Cibule', 100],
    ...['Vejce smažené, volské oko', 50, 'Vejce ztracené', 50, 'Vaječný žloutek', 17, 'Mozzarella', 125],
    ...['Hermelín, camembert', 120, 'Kobliha', 70, 'Muffin borůvkový', 80, 'Brownie', 60, 'Perník', 60, 'Bagel', 100],
    ...['Pita chléb', 60, 'Houska na hamburger', 50, 'Naan', 90, 'Hamburger', 150, 'Cheeseburger', 160, 'Hot dog', 100],
    ...['Burrito s fazolemi a masem', 200, 'Kedlubna', 150, 'Nektarinka', 140, 'Meruňky', 40, 'Kaki, tomel', 170],
    ...['Grapefruit', 240, 'Citron', 80, 'Limetka', 50, 'Fíky čerstvé', 50, 'Rostlinný burger', 100, 'Marshmallow', 7],
  ],
  krajíc: ['Chléb žitný', 60, 'Chléb celozrnný', 50, 'Toustový chléb bílý', 30, 'Ciabatta, italský chléb', 40],
  plátek: [
    ...['Sýr eidam', 20, 'Sýr gouda', 20, 'Sýr ementál', 20, 'Sýr čedar', 20, 'Šunka', 17, 'Krůtí šunka', 17],
    ...['Slanina', 10, 'Salám, tvrdý', 6, 'Losos uzený', 20],
  ],
  šálek: ['Káva černá', 200, 'Čaj černý', 250, 'Čaj bylinkový', 250, 'Cappuccino', 200, 'Horká čokoláda', 250],
  sklenice: [
    ...['Mléko plnotučné', 250, 'Mléko polotučné', 250, 'Mléko odtučněné', 250, 'Kozí mléko', 250, 'Kefír', 250],
    ...['Podmáslí', 250, 'Sójový nápoj', 250, 'Mandlový nápoj', 250, 'Rýžový nápoj', 250, 'Kokosová voda', 250],
    ...['Čokoládové mléko', 250, 'Pomerančový džus', 250, 'Jablečný džus', 250, 'Hroznový džus', 250],
    ...['Rajčatová šťáva', 250, 'Mrkvová šťáva', 250, 'Víno červené', 150, 'Víno bílé', 150, 'Víno růžové', 150],
  ],
  půllitr: ['Pivo', 500, 'Pivo světlé, lehké', 500],
  panák: ['Destilát (vodka, rum, gin, whisky)', 40, 'Likér kávový', 40],
  plechovka: ['Cola', 330, 'Cola bez cukru', 330, 'Limonáda', 330, 'Ledový čaj', 330, 'Energetický nápoj', 250],
  lžíce: [
    ...['Olivový olej', 10, 'Řepkový olej', 10, 'Slunečnicový olej', 10, 'Kokosový olej', 10, 'Lněný olej', 10],
    ...['Med', 20, 'Džem', 20, 'Majonéza', 15, 'Kečup', 20, 'Arašídové máslo', 20, 'Mandlové máslo', 20],
    ...['Zakysaná smetana', 20, 'Chia semínka', 12, 'Lněná semínka', 10, 'Hummus', 25, 'Javorový sirup', 20],
    ...['Nutella, lískooříškový krém', 20, 'Ovesné vločky', 10, 'Parmazán', 5, 'Sójová omáčka', 15],
  ],
  lžička: ['Cukr', 5, 'Máslo', 5, 'Kakao prášek', 3, 'Hořčice', 5],
  hrst: [
    ...['Mandle', 30, 'Vlašské ořechy', 30, 'Kešu', 30, 'Lískové ořechy', 30, 'Arašídy', 30, 'Pistácie', 30],
    ...['Pekanové ořechy', 30, 'Rozinky', 30, 'Borůvky', 50, 'Maliny', 50, 'Dýňová semínka', 20],
  ],
};
const UNIT_OF = {};
for (const [u, a] of Object.entries(UNITS)) for (let i = 0; i < a.length; i += 2) UNIT_OF[a[i]] = [u, a[i + 1]];
// Možnosti velikosti porce, první se předvyplní.
function portions(x) {
  const u = Object.hasOwn(UNIT_OF, x.name) ? UNIT_OF[x.name] : null,
    out = [];
  if (x.last) out.push(['naposledy', x.last]);
  else if (x.s && u?.[1] !== x.s && x.s !== 100) out.push(['porce', x.s]);
  if (u) out.push(u);
  return [...out, ['', 100]];
}
const grams = (g) => g.toLocaleString(loc(), { maximumFractionDigits: 1 }) + ' g',
  portion = ([u, g]) => (u ? `1 ${u} (${grams(g)})`.replace('1 naposledy', 'naposledy') : grams(g));
const CHOD = {
  b: 'Snídaně',
  s1: 'Dopolední svačina',
  l: 'Oběd',
  s2: 'Odpolední svačina',
  d: 'Večeře',
  s3: 'Druhá večeře',
};
const clock = (t) => String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0'),
  chodAt = (h) =>
    h < '04:00'
      ? 's3'
      : h < '10:00'
        ? 'b'
        : h < '11:30'
          ? 's1'
          : h < '14:30'
            ? 'l'
            : h < '17:30'
              ? 's2'
              : h < '21:00'
                ? 'd'
                : 's3';
for (const [id, none] of [
  ['p_meal', ''],
  ['e_meal', '<option value="">Nezařazeno</option>'],
])
  $(id).innerHTML =
    none +
    Object.entries(CHOD)
      .map(([k, l]) => `<option value="${k}">${l}</option>`)
      .join('');
// Čas jídla v daném dni jako číslo, sekundy drží pořadí zápisu.
const atTime = (d, h) => new Date(`${d}T${h || '12:00'}`).getTime() + (Date.now() % 6e4);
