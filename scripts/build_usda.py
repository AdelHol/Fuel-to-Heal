"""Velky seznam potravin z USDA SR28 (anglicky): python3 build_usda.py <slozka s FOOD_DES.txt a NUT_DATA.txt> <vystup usda.json>"""
import json, sys

D = sys.argv[1].rstrip('/') + '/'
row = lambda l: [x.strip('~') for x in l.rstrip('\r\n').split('^')]
# Bez kojenecke vyzivy, jidel americkych retezcu a tradicnich pokrmu puvodnich obyvatel.
SKIP = {'0300', '2100', '3500', '3600'}
food = {r[0]: r[2] for r in map(row, open(D + 'FOOD_DES.txt', encoding='latin-1')) if r[1] not in SKIP}
N = {'208': 'kcal', '205': 'c', '203': 'p', '204': 'f', '301': 'ca', '303': 'fe', '291': 'fib', '304': 'mg', '309': 'zn', '328': 'd', '418': 'b12'}
nut = {}
for l in open(D + 'NUT_DATA.txt', encoding='latin-1'):
    r = row(l)
    if r[1] in N and r[0] in food:
        nut.setdefault(r[0], {})[N[r[1]]] = float(r[2])
out = []
for k, name in food.items():
    n = nut.get(k, {})
    if any(x not in n for x in ('kcal', 'c', 'p', 'f')):
        continue
    n['c'] = max(0, n['c'] - n.get('fib', 0))
    out.append([name, *[None if x not in n else round(n[x], 1) for x in ('kcal', 'c', 'p', 'f', 'ca', 'fe', 'mg', 'zn', 'd', 'b12')]])
with open(sys.argv[2], 'w') as f:
    f.write('[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in out) + '\n]')
print(len(out))
