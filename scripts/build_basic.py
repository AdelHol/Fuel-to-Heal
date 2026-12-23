"""Zakladni potraviny z USDA SR28: python3 build_basic.py <slozka s FOOD_DES.txt a NUT_DATA.txt> <vystup basic.json>"""
import json,sys
D=sys.argv[1].rstrip('/')+'/'
sp=lambda l:[x.strip('~') for x in l.rstrip('\r\n').split('^')]
food={r[0]:r[2] for r in map(sp,open(D+'FOOD_DES.txt',encoding='latin-1'))}
N={'208':'kcal','205':'c','203':'p','204':'f','301':'ca','303':'fe','291':'fib','304':'mg','309':'zn','328':'d','418':'b12'};nut={}
for l in open(D+'NUT_DATA.txt',encoding='latin-1'):
    r=sp(l)
    if r[1] in N: nut.setdefault(r[0],{})[N[r[1]]]=float(r[2])
L='''Ovesné vločky|Cereals, oats, regular and quick, not fortified, dry|50
Rýže bílá, vařená|Rice, white, long-grain, regular, unenriched, cooked without salt|200
Rýže natural, vařená|Rice, brown, long-grain, cooked|200
Těstoviny, vařené|Pasta, cooked, unenriched, without added salt|200
Celozrnné těstoviny, vařené|Pasta, whole-wheat, cooked|200
Kuskus, vařený|Couscous, cooked|180
Bulgur, vařený|Bulgur, cooked|180
Pohanka, vařená|Buckwheat groats, roasted, cooked|180
Quinoa, vařená|Quinoa, cooked|180
Jáhly, vařené|Millet, cooked|180
Pšeničná mouka hladká|Wheat flour, white, all-purpose, unenriched|30
Rohlík, bílé pečivo|Bread, french or vienna (includes sourdough)|43|B
Bageta|Bread, french or vienna (includes sourdough)|120|B
Chléb žitný|Bread, rye|60|B
Chléb celozrnný|Bread, whole-wheat, commercially prepared|50
Toustový chléb bílý|Bread, white, commercially prepared (includes soft bread crumbs)|30|B
Tortilla pšeničná|Tortillas, ready-to-bake or -fry, flour, refrigerated|60|B
Croissant|Croissants, butter|60|B
Palačinka|Pancakes, plain, prepared from recipe|80
Müsli bar, ovesná tyčinka|Snacks, granola bars, hard, plain|30
Granola|Cereals ready-to-eat, granola, homemade|60
Rýžové chlebíčky|Snacks, rice cakes, brown rice, plain|18
Popcorn|Snacks, popcorn, air-popped|25
Brambory vařené|Potatoes, boiled, cooked without skin, flesh, without salt|250
Brambory pečené|Potatoes, baked, flesh and skin, without salt|250
Batáty pečené|Sweet potato, cooked, baked in skin, flesh, without salt|200
Hranolky|Fast foods, potato, french fried in vegetable oil|150
Bramborová kaše|Potatoes, mashed, home-prepared, whole milk and butter added|250
Mléko plnotučné|Milk, whole, 3.25% milkfat, without added vitamin A and vitamin D|250
Mléko polotučné|Milk, reduced fat, fluid, 2% milkfat, with added vitamin A and vitamin D|250
Kefír|Kefir, lowfat, plain, LIFEWAY|250
Podmáslí|Milk, buttermilk, fluid, cultured, lowfat|250
Bílý jogurt|Yogurt, plain, whole milk, 8 grams protein per 8 ounce|150
Řecký jogurt plnotučný|Yogurt, Greek, plain, whole milk|150
Řecký jogurt 0 %|Yogurt, Greek, plain, nonfat|150
Skyr|Yogurt, Greek, plain, nonfat|140
Cottage|Cheese, cottage, lowfat, 2% milkfat|150
Tvaroh nízkotučný|Cheese, cottage, nonfat, uncreamed, dry, large or small curd|125
Sýr eidam|Cheese, edam|30
Sýr gouda|Cheese, gouda|30
Sýr ementál|Cheese, swiss|30
Parmazán|Cheese, parmesan, grated|15
Mozzarella|Cheese, mozzarella, whole milk|125
Hermelín, camembert|Cheese, camembert|60
Feta, balkánský sýr|Cheese, feta|50
Sýr čedar|Cheese, cheddar|30
Krémový sýr|Cheese, cream|30
Ricotta|Cheese, ricotta, whole milk|100
Smetana ke šlehání|Cream, fluid, heavy whipping|50
Zakysaná smetana|Cream, sour, cultured|50
Máslo|Butter, without salt|10
Olivový olej|Oil, olive, salad or cooking|10
Řepkový olej|Oil, canola|10
Majonéza|Salad dressing, mayonnaise, regular|15
Vejce|Egg, whole, raw, fresh|55
Vejce vařené|Egg, whole, cooked, hard-boiled|55
Vaječný bílek|Egg, white, raw, fresh|33
Kuřecí prsa, pečená|Chicken, broilers or fryers, breast, meat only, cooked, roasted|150
Kuřecí stehno, pečené|Chicken, broilers or fryers, thigh, meat only, cooked, roasted|130
Krůtí prsa, pečená|Turkey, breast, from whole bird, meat only, roasted|150
Hovězí svíčková, pečená|Beef, tenderloin, steak, separable lean only, trimmed to 1/8" fat, all grades, cooked, broiled|150
Hovězí zadní, dušené|Beef, round, bottom round, steak, separable lean only, trimmed to 0" fat, all grades, cooked, braised|150
Mleté hovězí, propečené|Beef, ground, 85% lean meat / 15% fat, patty, cooked, broiled|120
Vepřová panenka, pečená|Pork, fresh, loin, tenderloin, separable lean only, cooked, roasted|150
Vepřová pečeně|Pork, fresh, loin, whole, separable lean and fat, cooked, roasted|150
Vepřová játra|Pork, fresh, variety meats and by-products, liver, cooked, braised|100
Kuřecí játra|Chicken, liver, all classes, cooked, simmered|100
Šunka|Ham, sliced, regular (approximately 11% fat)|50
Slanina|Pork, cured, bacon, cooked, baked|20
Párek|Frankfurter, pork|50
Losos, pečený|Fish, salmon, Atlantic, farmed, cooked, dry heat|150
Losos uzený|Fish, salmon, chinook, smoked|60
Tuňák ve vlastní šťávě|Fish, tuna, light, canned in water, drained solids|80
Sardinky v oleji|Fish, sardine, Atlantic, canned in oil, drained solids with bone|90
Treska, pečená|Fish, cod, Atlantic, cooked, dry heat|150
Pstruh, pečený|Fish, trout, rainbow, farmed, cooked, dry heat|150
Makrela, pečená|Fish, mackerel, Atlantic, cooked, dry heat|120
Krevety|Crustaceans, shrimp, cooked|100
Tofu|Tofu, raw, firm, prepared with calcium sulfate|100
Tempeh|Tempeh|100
Čočka vařená|Lentils, mature seeds, cooked, boiled, without salt|200
Cizrna vařená|Chickpeas (garbanzo beans, bengal gram), mature seeds, cooked, boiled, without salt|150
Fazole vařené|Beans, kidney, red, mature seeds, cooked, boiled, without salt|150
Hrášek|Peas, green, cooked, boiled, drained, without salt|100
Hummus|Hummus, commercial|50
Syrovátkový protein|Beverages, Protein powder whey based|30
Banán|Bananas, raw|120
Jablko|Apples, raw, with skin|180
Hruška|Pears, raw|170
Pomeranč|Oranges, raw, all commercial varieties|150
Mandarinka|Tangerines, (mandarin oranges), raw|75
Kiwi|Kiwifruit, green, raw|75
Hroznové víno|Grapes, red or green (European type, such as Thompson seedless), raw|150
Jahody|Strawberries, raw|150
Borůvky|Blueberries, raw|100
Maliny|Raspberries, raw|100
Mango|Mangos, raw|150
Ananas|Pineapple, raw, all varieties|150
Švestky|Plums, raw|60
Broskev|Peaches, yellow, raw|150
Avokádo|Avocados, raw, all commercial varieties|100
Datle|Dates, medjool|40
Rozinky|Raisins, seedless|30
Sušené meruňky|Apricots, dried, sulfured, uncooked|30
Sušené fíky|Figs, dried, uncooked|40
Rajče|Tomatoes, red, ripe, raw, year round average|120
Okurka|Cucumber, with peel, raw|150
Paprika červená|Peppers, sweet, red, raw|120
Mrkev|Carrots, raw|80
Brokolice vařená|Broccoli, cooked, boiled, drained, without salt|150
Květák vařený|Cauliflower, cooked, boiled, drained, without salt|150
Špenát dušený|Spinach, cooked, boiled, drained, without salt|100
Kapusta kadeřávek|Kale, raw|50
Kysané zelí|Sauerkraut, canned, solids and liquids|100
Cuketa|Squash, summer, zucchini, includes skin, cooked, boiled, drained, without salt|150
Hlávkový salát|Lettuce, butterhead (includes boston and bibb types), raw|50
Cibule|Onions, raw|50
Červená řepa|Beets, cooked, boiled, drained|100
Kukuřice|Corn, sweet, yellow, cooked, boiled, drained, without salt|100
Žampiony|Mushrooms, white, raw|80
Dýně|Squash, winter, all varieties, cooked, baked, without salt|150
Rajčatová omáčka|Tomato products, canned, sauce|120
Olivy|Olives, ripe, canned (small-extra large)|30
Mandle|Nuts, almonds|30
Vlašské ořechy|Nuts, walnuts, english|30
Kešu|Nuts, cashew nuts, raw|30
Lískové ořechy|Nuts, hazelnuts or filberts|30
Arašídy|Peanuts, all types, raw|30
Arašídové máslo|Peanut butter, smooth style, without salt|20
Slunečnicová semínka|Seeds, sunflower seed kernels, dried|15
Dýňová semínka|Seeds, pumpkin and squash seed kernels, dried|20
Chia semínka|Seeds, chia seeds, dried|15
Lněná semínka|Seeds, flaxseed|10
Mák|Spices, poppy seed|15
Sezam, tahini|Seeds, sesame butter, tahini, from roasted and toasted kernels (most common type)|15
Med|Honey|20
Cukr|Sugars, granulated|5
Džem|Jams and preserves|20
Čokoláda mléčná|Candies, milk chocolate|25
Čokoláda hořká 70 %|Chocolate, dark, 70-85% cacao solids|25
Kakao prášek|Cocoa, dry powder, unsweetened|10
Zmrzlina|Ice creams, vanilla|100
Pomerančový džus|Orange juice, raw|250
Jablečný džus|Apple juice, canned or bottled, unsweetened, without added ascorbic acid|250
Cola|Beverages, carbonated, cola, regular|330
Iontový nápoj|Beverages, sports drink|500
Pivo|Alcoholic beverage, beer, regular, all|500
Víno červené|Alcoholic beverage, wine, table, red|150
Víno bílé|Alcoholic beverage, wine, table, white|150
Víno růžové|Alcoholic beverages, wine, rose|150
Destilát (vodka, rum, gin, whisky)|Alcoholic beverage, distilled, all (gin, rum, vodka, whiskey) 80 proof|40
Káva černá|Beverages, coffee, brewed, prepared with tap water|200
Pizza se sýrem|Pizza, cheese topping, regular crust, frozen, cooked|300
Hovězí vývar|Soup, beef broth or bouillon canned, ready-to-serve|300'''
# Dalsi potraviny: cesky nazev|anglicky nazev|polozka USDA|porce v g
import os
more=[x.split('|') for x in open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'basic_more.txt'),encoding='utf-8').read().splitlines()]
L+=''.join('\n%s|%s|%s'%(a,u,g) for a,_,u,g in more)
flour=next(k for k,v in food.items() if v=='Wheat flour, white, all-purpose, unenriched');out=[];miss=[]
for l in L.split('\n'):
    a=l.split('|');q=a[1].lower()
    c=[k for k,v in food.items() if v.lower()==q] or sorted((k for k,v in food.items() if v.lower().startswith(q)),key=lambda k:len(food[k]))
    if not c:
        t=[x.strip(',') for x in q.split()][:3];miss.append((a[0],q,[v for v in food.values() if all(x in v.lower() for x in t)][:7]));continue
    k=c[0];n=nut[k];o=dict(n);o['c']=max(0,o.get('c',0)-o.get('fib',0))
    if len(a)>3:o['fe'],o['ca']=nut[flour]['fe']*.65,nut[flour]['ca']*.65
    # V USA se do mleka pridava vitamin D a do peciva a cerealii zelezo, v Cesku ne.
    low=food[k].lower()
    if 'added vitamin d' in low:o['d']=0.1
    if len(a)<4 and ('enriched' in low.replace('unenriched','') or 'ready-to-eat, kellogg' in low):o['fe']=None
    if food[k].lower()!=q:print(a[0],'->',food[k])
    out.append([a[0],*[None if o.get(x,0) is None else round(o.get(x,0),1) for x in('kcal','c','p','f','ca','fe')],int(a[2]),*[None if x not in o else round(o[x],2) for x in('mg','zn','d','b12')]])
for m in miss:print('MISS',m)
print([v for v in food.values() if 'ports drink' in v][:6]);print(len(out));open(sys.argv[2],'w').write('[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in out)+'\n]')
bad=[o for o in out if abs(o[1]-(4*o[2]+4*o[3]+9*o[4]))>max(25,.2*o[1])];print('check',bad)
