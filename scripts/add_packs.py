"""Doplni do foods.json velikost baleni: python3 add_packs.py cz.tsv foods.json
Ke kazdemu vyrobku prida [baleni v g] nebo [baleni v g, kus v g], kdyz je baleni slozene, napr. 5 x 20 g."""
import csv, json, re, sys

csv.field_size_limit(10**9)
NUM = r'(\d+(?:[.,]\d+)?)'
UNIT = {'g': 1, 'gr': 1, 'gram': 1, 'grams': 1, 'gramů': 1, 'ml': 1, 'kg': 1000, 'l': 1000, 'cl': 10, 'dl': 100}
SIZE = re.compile(NUM + r'\s*(grams|gramů|gram|gr|g|kg|ml|cl|dl|l)\b', re.I)
MULTI = re.compile(r'(\d+)\s*[x×*]\s*' + NUM + r'\s*(grams|gramů|gram|gr|g|kg|ml|cl|dl|l)\b', re.I)
f = lambda v: float(v.replace(',', '.'))


def pack(t):
    m = MULTI.search(t)
    if m:
        n, one = int(m[1]), f(m[2]) * UNIT[m[3].lower()]
        if 2 <= n <= 60 and 3 <= one <= 2000 and n * one <= 5000:
            return [round(n * one, 1), round(one, 1)]
        return None
    m = SIZE.search(t)
    g = f(m[1]) * UNIT[m[2].lower()] if m else 0
    return [round(g, 1)] if 3 <= g <= 5000 else None


text = {}
for l in open(sys.argv[1], encoding='utf-8').read().split('\n')[1:]:
    r = l.split('\t')
    if len(r) > 3:
        text[r[0]] = r[3]
a = json.load(open(sys.argv[2]))
n = 0
for x in a:
    del x[10:]
    # Kdyz velikost chybi, byva v nazvu, tam ale jen s jednotkou a ne jako obsah zivin (napr. 20 g protein).
    p = pack(text.get(x[0], ''))
    if not p and not re.search(r'protein|b[íi]lkov|cukr|sugar', x[1], re.I):
        p = pack(x[1])
        p = p if p and p[0] >= 15 else None
    # Porce vetsi nez cele baleni je chyba zapisu.
    if p and x[9] and x[9] > p[0] * 1.05:
        x[9] = None
    if p:
        n += 1
        x.append(p)
with open(sys.argv[2], 'w') as o:
    o.write('[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in a) + '\n]')
print(len(a), n)
