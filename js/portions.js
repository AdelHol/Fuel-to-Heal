// Portions of basic foods: the first is the default, numbers are grams. Weights follow USDA SR28 household measures,
// a mug is 250 ml. Where USDA has none (meat, cup, plate), a common Czech portion is used.
const PORTIONS = Object.fromEntries(
  `
Ovesné vločky|porce 50|lžíce 6|hrnek 85
Rýže bílá, vařená|porce 200|hrnek 165|naběračka 80
Rýže natural, vařená|porce 200|hrnek 205|naběračka 80
Těstoviny, vařené|porce 200|hrnek 125|velká porce 300
Celozrnné těstoviny, vařené|porce 200|hrnek 120|velká porce 300
Kuskus, vařený|porce 180|hrnek 165|naběračka 80
Bulgur, vařený|porce 180|hrnek 190|naběračka 80
Pohanka, vařená|porce 180|hrnek 175|naběračka 80
Quinoa, vařená|porce 180|hrnek 195|naběračka 80
Jáhly, vařené|porce 180|hrnek 185|naběračka 80
Pšeničná mouka hladká|lžíce 10|hrnek 130
Rohlík, bílé pečivo|kus 43
Bageta|kus 120|velký kus 250|plátek 25
Chléb žitný|krajíc 60|malý krajíc 32
Chléb celozrnný|krajíc 50|malý krajíc 32
Toustový chléb bílý|plátek 29
Tortilla pšeničná|kus 60|malý kus 30|velký kus 117
Croissant|kus 57|malý kus 42|velký kus 67
Palačinka|kus 77|malý kus 38
Müsli bar, ovesná tyčinka|kus 25
Granola|porce 60|lžíce 10|hrnek 125
Rýžové chlebíčky|kus 9|2 kusy 18
Popcorn|miska 25|hrnek 8
Brambory vařené|porce 250|malý kus 125|střední kus 167|velký kus 300
Brambory pečené|porce 250|malý kus 138|střední kus 173|velký kus 299
Batáty pečené|porce 200|malý kus 60|střední kus 114|velký kus 180
Hranolky|střední porce 117|malá porce 71|velká porce 154
Bramborová kaše|porce 250|hrnek 220|naběračka 100
Mléko plnotučné|sklenice 250|hrnek 257|lžíce 15
Mléko polotučné|sklenice 250|hrnek 257|lžíce 15
Kefír|sklenice 250|kelímek 200
Podmáslí|sklenice 250|kelímek 200
Bílý jogurt|kelímek 150|lžíce 20|hrnek 258
Řecký jogurt plnotučný|kelímek 150|lžíce 20|hrnek 258
Řecký jogurt 0 %|kelímek 150|lžíce 20|hrnek 258
Skyr|kelímek 140|lžíce 20
Cottage|kelímek 150|lžíce 20|hrnek 238
Tvaroh nízkotučný|půl balení 125|balení 250|lžíce 20
Sýr eidam|2 plátky 40|plátek 20
Sýr gouda|2 plátky 40|plátek 20
Sýr ementál|2 plátky 40|plátek 20
Parmazán|lžíce 5|porce 15
Mozzarella|kus 125|plátek 28
Hermelín, camembert|půl kusu 60|kus 120|klínek 38
Feta, balkánský sýr|porce 50|klínek 38|kostka 17
Sýr čedar|2 plátky 40|plátek 20
Krémový sýr|lžíce 15|porce 30
Ricotta|porce 100|lžíce 20|hrnek 259
Smetana ke šlehání|lžíce 15|porce 50
Zakysaná smetana|lžíce 20|porce 50|kelímek 180
Máslo|lžička 5|lžíce 14|porce 10
Olivový olej|lžíce 13.5|lžička 4.5
Řepkový olej|lžíce 14|lžička 4.5
Majonéza|lžíce 14|lžička 5
Vejce|kus 50|malý kus 44|velký kus 56
Vejce vařené|kus 50|2 kusy 100
Vaječný bílek|kus 33
Kuřecí prsa, pečená|porce 150|půl prsu 86|malá porce 100
Kuřecí stehno, pečené|kus 116|velký kus 137
Krůtí prsa, pečená|porce 150|malá porce 100
Hovězí svíčková, pečená|porce 150|malá porce 100
Hovězí zadní, dušené|porce 150|malá porce 100
Mleté hovězí, propečené|porce 120|kus 77
Vepřová panenka, pečená|porce 150|malá porce 100
Vepřová pečeně|porce 150|kus 89
Vepřová játra|porce 100|velká porce 150
Kuřecí játra|porce 100|kus 44
Šunka|3 plátky 45|plátek 15|silný plátek 28
Slanina|2 plátky 16|plátek 8
Párek|kus 50|2 kusy 100
Losos, pečený|porce 150|filet 178
Losos uzený|porce 60|plátek 20
Tuňák ve vlastní šťávě|malá konzerva 80|velká konzerva 165
Sardinky v oleji|konzerva 92|kus 12
Treska, pečená|filet 150|velký filet 180
Pstruh, pečený|porce 150|filet 71
Makrela, pečená|filet 88|porce 120
Krevety|porce 100|velká porce 150
Tofu|porce 100|půl balení 90|balení 180
Tempeh|porce 100|balení 200
Čočka vařená|porce 200|hrnek 208|lžíce 12
Cizrna vařená|porce 150|hrnek 173|lžíce 12
Fazole vařené|porce 150|hrnek 187|lžíce 11
Hrášek|porce 100|hrnek 169|lžíce 11
Hummus|lžíce 15|porce 50
Syrovátkový protein|odměrka 30
Banán|kus 118|malý kus 101|velký kus 136
Jablko|kus 182|malý kus 149|velký kus 223
Hruška|kus 178|malý kus 148|velký kus 230
Pomeranč|kus 131|malý kus 96|velký kus 184
Mandarinka|kus 88|malý kus 76|velký kus 120
Kiwi|kus 69|2 kusy 138
Hroznové víno|miska 150|10 kuliček 49
Jahody|miska 150|kus 12|velký kus 18
Borůvky|miska 100|hrst 40|hrnek 156
Maliny|miska 100|hrst 40|hrnek 130
Mango|půl kusu 168|kus 336|hrnek 174
Ananas|plátek 84|hrnek 174|velký plátek 166
Švestky|kus 30|velký kus 66|miska 150
Broskev|kus 150|malý kus 130|velký kus 175
Avokádo|půl kusu 100|kus 201
Datle|kus 24|2 kusy 48
Rozinky|hrst 30|lžíce 10
Sušené meruňky|hrst 30|kus 7
Sušené fíky|kus 8.4|hrst 40
Rajče|kus 123|malý kus 62|velký kus 182|cherry 17
Okurka|půl kusu 150|kus 301|plátek 7
Paprika červená|kus 119|malý kus 74|velký kus 164
Mrkev|kus 61|malý kus 50|velký kus 72
Brokolice vařená|porce 150|hrnek 164|růžička 15
Květák vařený|porce 150|hrnek 131|růžička 18
Špenát dušený|porce 100|hrnek 190
Kapusta kadeřávek|porce 50|hrst 17
Kysané zelí|porce 100|hrnek 150|lžíce 15
Cuketa|porce 150|hrnek 190
Hlávkový salát|miska 50|list 7.5|hlávka 163
Cibule|kus 110|velký kus 150|lžíce 10|půl kusu 55
Červená řepa|2 kusy 100|kus 50|hrnek 179
Kukuřice|klas 103|hrnek 157|lžíce 11
Žampiony|porce 80|kus 18|hrnek 74
Dýně|porce 150|hrnek 216
Rajčatová omáčka|naběračka 120|hrnek 258|lžíce 16
Olivy|10 kusů 32|kus 3.2|lžíce 8.4
Mandle|hrst 30|kus 1.2|lžíce 9
Vlašské ořechy|hrst 30|kus 5|lžíce 8
Kešu|hrst 30|lžíce 9
Lískové ořechy|hrst 30|kus 1.4|lžíce 9
Arašídy|hrst 30|lžíce 9
Arašídové máslo|lžíce 16|lžička 5
Slunečnicová semínka|lžíce 9|hrst 30
Dýňová semínka|lžíce 9|hrst 30
Chia semínka|lžíce 12|lžička 4
Lněná semínka|lžíce 10.3|lžička 3.4
Mák|lžíce 8.8|lžička 2.8
Sezam, tahini|lžíce 15|lžička 5
Med|lžíce 21|lžička 7
Cukr|lžička 4.2|lžíce 12.5|kostka 4
Džem|lžíce 20|lžička 7
Čokoláda mléčná|řádek 17|půl tabulky 50|tabulka 100
Čokoláda hořká 70 %|řádek 17|půl tabulky 50|tabulka 100
Kakao prášek|lžíce 5.4|lžička 2
Zmrzlina|kopeček 50|2 kopečky 100
Pomerančový džus|sklenice 250|malá sklenice 200
Jablečný džus|sklenice 250|malá sklenice 200
Cola|plechovka 330|sklenice 250|láhev 500
Pivo|půllitr 500|třetinka 330
Víno červené|sklenice 150|velká sklenice 200
Víno bílé|sklenice 150|velká sklenice 200
Víno růžové|sklenice 150|velká sklenice 200
Destilát (vodka, rum, gin, whisky)|panák 38|malý panák 19
Káva černá|šálek 200|espresso 40|velký šálek 300
Pizza se sýrem|půl pizzy 200|celá pizza 400|dílek 50
Hovězí vývar|talíř 300|hrnek 253|naběračka 125
Kachna pečená|porce 150|malá porce 100
Kachna pečená s kůží|porce 150|čtvrtka 190
Husa pečená|porce 150|malá porce 100
Kuře pečené s kůží|čtvrtka 150|půl kuřete 299
Kuřecí křídla, pečená|kus 34|3 kusy 102
Krůtí stehno, pečené|porce 150|malá porce 100
Jehněčí kýta, pečená|porce 150|malá porce 100
Králík pečený|porce 150|malá porce 100
Srnčí, jelení pečené|porce 150|malá porce 100
Telecí pečené|porce 150|malá porce 100
Hovězí steak, grilovaný|kus 200|malý kus 150|velký kus 300
Vepřový bůček|porce 100|plátek 50
Vepřová plec, dušená|porce 150|malá porce 100
Vepřová žebra, pečená|porce 200|malá porce 138
Mleté vepřové, propečené|porce 120|malá porce 80
Salám, tvrdý|3 plátky 27|plátek 9
Klobása|kus 100|malý kus 68
Játrová paštika|lžíce 13|porce 50
Krůtí šunka|3 plátky 45|plátek 15|silný plátek 28
Sušené maso, jerky|balení 25|kus 20
Kapr, pečený|porce 150|filet 170
Sleď, zavináč|kus 80|malý kus 15
Sardele, ančovičky|5 kusů 20|kus 4|konzerva 45
Tuňák v oleji|malá konzerva 80|velká konzerva 171
Tuňák čerstvý, pečený|porce 150|malá porce 100
Úhoř, pečený|porce 100|filet 159
Halibut, pečený|filet 159|malá porce 100
Rybí prsty|3 kusy 84|kus 28
Kalamáry, smažené|porce 100|velká porce 150
Slávky, vařené|porce 100|velká porce 200
Krabí tyčinky, surimi|3 kusy 51|kus 17
Kaviár|lžíce 16|lžička 5
Vejce smažené, volské oko|kus 46|2 kusy 92
Vejce ztracené|kus 50|2 kusy 100
Vaječný žloutek|kus 17
Mléko odtučněné|sklenice 250|hrnek 258|lžíce 15
Kozí mléko|sklenice 250|hrnek 257|lžíce 15
Sójový nápoj|sklenice 250|hrnek 256
Mandlový nápoj|sklenice 250|hrnek 256
Rýžový nápoj|sklenice 250|hrnek 253
Kokosové mléko, konzerva|půl konzervy 200|lžíce 15|konzerva 400
Kokosová voda|sklenice 250|hrnek 253
Kondenzované mléko, slazené|lžíce 19|lžička 6
Smetana 12 %, do kávy|lžíce 15|kelímek 10
Šlehačka|porce 40|lžíce 8
Čokoládové mléko|sklenice 250|hrnek 263
Ovocný jogurt|kelímek 150|lžíce 20|hrnek 258
Niva, sýr s modrou plísní|porce 30|kostka 17
Brie|porce 40|kostka 17|balení 128
Kozí sýr, měkký|porce 40|lžíce 15
Tavený sýr|trojúhelník 17.5|2 trojúhelníky 35|plátek 20
Sádlo|lžíce 13|lžička 4.5
Kokosový olej|lžíce 13.6|lžička 4.5
Slunečnicový olej|lžíce 13.6|lžička 4.5
Lněný olej|lžíce 13.6|lžička 4.5
Margarín|lžička 4.7|lžíce 14
Pesto|lžíce 16|porce 50
Kečup|lžíce 17|lžička 6
Hořčice|lžička 5|lžíce 15
Sójová omáčka|lžíce 16|lžička 5.3
Tatarská omáčka|lžíce 15|porce 50
Barbecue omáčka|lžíce 17|porce 50
Salsa|lžíce 18|porce 50
Ocet|lžíce 15|lžička 5
Javorový sirup|lžíce 20|lžička 7
Marmeláda pomerančová|lžíce 20|lžička 7
Nutella, lískooříškový krém|lžíce 18.5|lžička 7
Želé, gumoví medvídci|10 kusů 22|kus 2.2|balení 100
Karamel|kus 10|3 kusy 30
Marcipán|porce 30|lžíce 14
Marshmallow|kus 7.2|3 kusy 22
Žvýkačka|kus 3
Bílá čokoláda|řádek 17|půl tabulky 50|tabulka 100
Sušenky máslové|kus 5|5 kusů 25
Sušenky s čokoládou|kus 11|3 kusy 34
Perník|kus 60|velký kus 74
Oplatky|kus 10|3 kusy 30
Kobliha|kus 85|malý kus 60
Muffin borůvkový|kus 113|malý kus 66|velký kus 139
Jablečný koláč|dílek 117
Jablečný závin|dílek 100|malý dílek 71
Tvarohový koláč, cheesecake|dílek 125|malý dílek 80
Čokoládový dort|dílek 138|malý dílek 64
Brownie|kus 56
Piškoty|5 kusů 25|kus 5
Pudink vanilkový|kelímek 125|miska 200
Rýžový nákyp|porce 150|velká porce 250
Chipsy|hrst 28|balení 65|velké balení 150
Slané tyčinky, preclíky|hrst 30|balení 85
Krekry|5 kusů 16|kus 3.2|hrst 30
Tortilla chipsy|hrst 30|balení 200
Kukuřičné lupínky|miska 40|hrnek 29|lžíce 3
Pšeničné otruby|lžíce 3.6|hrnek 61
Ovesné otruby|lžíce 6|porce 30
Krupicová kaše z vody|talíř 250|lžíce 15
Polenta, vařená|porce 200|hrnek 270|lžíce 16
Kukuřičná mouka|lžíce 10|hrnek 123
Žitná mouka|lžíce 8|hrnek 108
Celozrnná mouka|lžíce 9|hrnek 127
Škrob, solamyl|lžíce 8|lžička 3
Rýže basmati, suchá|porce 70|hrnek 195
Těstoviny, suché|porce 90|velká porce 120|hrnek 100
Divoká rýže, vařená|porce 180|hrnek 173
Rýžové nudle, vařené|porce 200|hrnek 185
Vaječné nudle, vařené|porce 200|hrnek 168
Bagel|kus 105|malý kus 69|velký kus 131
Pita chléb|kus 60
Houska na hamburger|kus 44
Ciabatta, italský chléb|plátek 20|velký plátek 30|kus 80
Naan|kus 90
Strouhanka|lžíce 7|hrnek 114
Hamburger|kus 150|malý kus 78
Cheeseburger|kus 160|malý kus 91
Hot dog|kus 98
Burrito s fazolemi a masem|kus 200|malý kus 139
Lasagne s masem|porce 300|velká porce 450
Sýrové těstoviny|porce 244|hrnek 250
Špagety s masovou omáčkou|porce 300|velká porce 525
Chilli con carne|porce 300|hrnek 255
Falafel|5 kusů 85|kus 17
Cuketa syrová|kus 196|malý kus 118|plátek 10
Lilek|porce 150|hrnek 104
Paprika zelená|kus 119|velký kus 164|malý kus 74
Chilli paprička|kus 45|plátek 1
Česnek|stroužek 3|3 stroužky 9
Pórek|kus 89|plátek 6
Zázvor|plátek 2.2|lžička 2
Celer bulva|porce 80|hrnek 164
Celer řapíkatý|řapík 40|velký řapík 64
Petržel, nať|lžíce 3.8|hrst 10
Pažitka|lžíce 3|lžička 1
Kedlubna|kus 150|plátek 16
Ředkvičky|5 kusů 22|kus 4.5
Zelí bílé|porce 100|hrnek 74|list 23
Zelí červené|porce 100|hrnek 74|list 23
Pekingské zelí|porce 100|hrnek 80
Růžičková kapusta, vařená|porce 150|kus 21
Kapusta hlávková|porce 100|hrnek 74
Brokolice syrová|porce 100|růžička 15|hrnek 96
Květák syrový|porce 100|růžička 13|hrnek 113
Špenát čerstvý|hrst 30|miska 50
Rukola|hrst 20|miska 40
Ledový salát|miska 60|list 15
Římský salát|miska 50|list 28
Chřest, vařený|4 kusy 60|kus 15|porce 150
Artyčok|kus 120
Zelené fazolky|porce 150|hrnek 132
Sójové boby, edamame|miska 100|hrnek 163
Fazole bílé, vařené|porce 150|hrnek 189|lžíce 11
Fazole černé, vařené|porce 150|hrnek 181|lžíce 11
Hrách půlený, vařený|porce 200|hrnek 207|lžíce 12
Fazole v tomatě|půl konzervy 200|konzerva 400|lžíce 17
Rajčatový protlak|lžíce 16|lžička 5.5
Rajčata krájená, konzerva|půl konzervy 200|konzerva 400|hrnek 253
Sušená rajčata|kus 2|5 kusů 10|hrst 20
Kyselé okurky|kus 35|velký kus 135|plátek 7
Mořské řasy nori|plát 2.6
Houby hlíva|porce 80|kus 15
Shiitake|4 kusy 72|kus 18
Meloun vodní|klínek 286|hrnek 160
Meloun žlutý|klínek 102|hrnek 164
Grapefruit|půl kusu 123|kus 246
Citron|plátek 7|kus 58|velký kus 84
Limetka|kus 67|plátek 7
Meruňky|kus 35|2 kusy 70
Nektarinka|kus 142|malý kus 129|velký kus 156
Třešně|miska 150|10 kusů 82|kus 8.2
Višně|miska 150|hrnek 163
Ostružiny|miska 100|hrst 40|hrnek 152
Rybíz červený|miska 100|hrst 40|hrnek 118
Rybíz černý|miska 100|hrst 40|hrnek 118
Angrešt|miska 100|hrst 40|hrnek 158
Brusinky sušené|hrst 30|lžíce 10
Granátové jablko|půl kusu 141|kus 282|lžíce 11
Papája|kus 157|hrnek 153
Kaki, tomel|kus 168
Liči|5 kusů 48|kus 9.6
Fíky čerstvé|kus 50|velký kus 64|malý kus 40
Kokos strouhaný|lžíce 5|hrst 15
Banán sušený|lžíce 6.2|hrst 30
Banánové chipsy|hrst 30
Švestky sušené|kus 9.5|hrst 40
Jablka sušená|kroužek 6.4|hrst 30
Jablečné pyré|miska 150|lžíce 15|hrnek 257
Kompot broskvový|miska 150|půlka 98|hrnek 265
Ovocný salát|miska 150|hrnek 263
Kaštany pečené|10 kusů 84|kus 8.4
Pistácie|hrst 30|lžíce 8
Pekanové ořechy|hrst 30|lžíce 7
Para ořechy|kus 5|3 kusy 15
Makadamové ořechy|hrst 30|lžíce 8
Piniové oříšky|lžíce 8.5|hrst 30
Směs ořechů a sušeného ovoce|hrst 40|lžíce 9
Mandlové máslo|lžíce 16|lžička 5
Arašídy pražené, solené|hrst 30|lžíce 9
Kešu pražené|hrst 30|lžíce 8.6
Konopné semínko, loupané|lžíce 10|lžička 3
Pšeničné klíčky|lžíce 7|hrnek 121
Lahůdkové droždí, kvasnice|lžíce 12|lžička 4
Seitan, pšeničný lepek|lžíce 9|porce 30
Tofu hedvábné|porce 100|kus 120
Rostlinný burger|kus 70|velký kus 110
Miso|lžíce 17|lžička 6
Čaj černý|hrnek 250|velký hrnek 350
Čaj bylinkový|hrnek 250|velký hrnek 350
Ledový čaj|sklenice 250|láhev 500|plechovka 330
Energetický nápoj|plechovka 250|velká plechovka 500
Sportovní nápoj|láhev 500|sklenice 250
Limonáda|sklenice 250|plechovka 330|láhev 500
Tonik|sklenice 250|plechovka 330
Cola bez cukru|plechovka 330|sklenice 250|láhev 500
Hroznový džus|sklenice 250|malá sklenice 200
Rajčatová šťáva|sklenice 250|malá sklenice 200
Mrkvová šťáva|sklenice 250|malá sklenice 200
Horká čokoláda|šálek 250|malý šálek 150
Pivo světlé, lehké|půllitr 500|třetinka 330
Likér kávový|panák 45|malý panák 22
Piña colada, koktejl|sklenice 250|malá sklenice 141
Sůl|špetka 0.4|lžička 6
Míchaná vejce|porce 150|velká porce 220
Vaječná omeleta se sýrem|kus 180
Chléb s máslem|krajíc 70
Ovesná kaše s mlékem|miska 300|velká miska 400
Guláš hovězí|porce 300|naběračka 125
Svíčková omáčka|porce 200|naběračka 125
Houskový knedlík|4 plátky 150|plátek 37.5
Bramborový knedlík|4 plátky 150|plátek 37.5
Řízek kuřecí, smažený|kus 150|malý kus 100
Řízek vepřový, smažený|kus 150|malý kus 100
Smažený sýr|kus 150
Smažený kapr|porce 200|malá porce 150
Bramborový salát s majonézou|porce 250|lžíce 30
Bramboráky|kus 75|2 kusy 150
Bramboračka|talíř 300|naběračka 125
Čočková polévka|talíř 300|naběračka 125
Vývar s nudlemi a masem|talíř 300|naběračka 125
Sekaná|plátek 75|2 plátky 150
Vánočka|plátek 40|2 plátky 80
Linecké cukroví s džemem|kus 10|4 kusy 40
Vanilkové rohlíčky|kus 6|5 kusů 30
Cappuccino|šálek 200|velký šálek 300
Caffè latte|sklenice 300|velká sklenice 400
Iontový nápoj, domácí|láhev 500|sklenice 250
Svařák|sklenice 200|velká sklenice 300
`
    .trim()
    .split('\n')
    .map((l) => l.split('|'))
    .map(([name, ...a]) => [name, a.map((t) => [t.slice(0, t.lastIndexOf(' ')), +t.slice(t.lastIndexOf(' ') + 1)])]),
);
// Shop products without a portion: usual measure by type, matched in the name without diacritics.
const KINDS = [
  [/obalovan|smazen|breaded/, 'porce', 100],
  [/^(?!.*pomazan).*(slanin|bacon)/, 'plátek', 10],
  [/tunak|tuna\b|sardin|makrel|sprot|thunfisch/, 'porce', 80],
  [/skrob|starch/, 'lžíce', 8],
  [/bonbon|zele\b|gumov|gummi|gummy|kysele pasky|sweets|candy|lizatk/, 'hrst', 30],
  [/protein.*(tycin|bar\b)|tycinka|\bbar\b/, 'kus', 50],
  [/whey|syrovatk|protein (powder|isolate)|kreatin|gainer/, 'odměrka', 30],
  [/pomazank|hummus|spread|pastik|pate\b/, 'lžíce', 15],
  [/jogurt|cocogurt|yog[h]?urt|skyr|kefirove mleko|pudink|pudding/, 'kelímek', 150],
  [/tvaroh|cottage/, 'půl balení', 125],
  [/zmrzlin|ice cream|sorbet|gelato/, 'kopeček', 50],
  [
    /napoj|drink|juice|dzus|limonad|erbse|barista|mlieko|milch\b|cola\b|water\b|ledovy caj|ice tea|mleko|\bmilk\b|kefir|smoothie/,
    'sklenice',
    250,
  ],
  [/smetana|\bcream\b/, 'lžíce', 15],
  [/\bolej|\boil\b|olio/, 'lžíce', 13.5],
  [
    /kecup|ketchup|omack|sauce|horcic|mustard|majonez|mayo|dresink|pesto|dip\b|sirup|syrup|dzem|jam\b|marmelad|honey|\bmed\b/,
    'lžíce',
    17,
  ],
  [/butter\b.*(peanut|almond)|(peanut|almond|arasidov|mandlov|kesu|orisk).*(butter|maslo|krem|pasta)/, 'lžíce', 16],
  [/\bmaslo|\bbutter\b|margarin/, 'lžička', 5],
  [/rohlik|houska|bulka|bagel|zemle|kaiserka/, 'kus', 50],
  [/chleb|bread|toust|toast/, 'krajíc', 50],
  [/tortill|wrap\b/, 'kus', 60],
  [/granola|musli|muesli|cereali|corn ?flakes|lupink|vlock|oats|kase\b|porridge/, 'porce', 50],
  [/sunka|sunky|\bham\b|salam|prosciutto|slanin|bacon|schink/, 'plátek', 15],
  [/eidam|gouda|ementa|cheddar|platk|slices|\bsyr\b|cheese/, 'plátek', 20],
  [/mozzarell/, 'kus', 125],
  [/klobas|parek|parky|sausage|spekac|frankfurt|wiener/, 'kus', 50],
  [/burger|karbanat|rizek|rizky/, 'kus', 100],
  [/knedlik/, 'plátek', 40],
  [/jerky|susene maso/, 'porce', 25],
  [/tofu|tempeh|seitan|robi\b/, 'porce', 100],
  [
    /testovin|pasta\b|spaget|spaghetti|penne|fusilli|nudle|noodle|ryze|\brice\b|kuskus|couscous|bulgur|quinoa|pohank|cocka|cizrna|fazole/,
    'porce',
    80,
  ],
  [
    /kurec|chicken|krut|turkey|vepr|pork|hovez|beef|steak|losos|salmon|tunak|tuna|treska|filet|fish|krevet|maso|kachn|jehnec/,
    'porce',
    150,
  ],
  [/cokolad|chocolate|\bchoco/, 'řádek', 17],
  [/susenk|cookie|biscuit|oplatk|wafer/, 'kus', 10],
  [
    /mandle|almond|kesu|cashew|orech|nuts?\b|arasid|peanut|pistac|liskov|hazelnut|semink|seeds|susen|dried|rozink|chips|snack|krekr|popcorn/,
    'hrst',
    30,
  ],
  [/pizza/, 'půl pizzy', 175],
  [/polevk|soup|vyvar/, 'talíř', 300],
  [/mouka|flour|\bcukr\b|kakao|cocoa/, 'lžíce', 10],
  [/salat|salad|zeli|zelenin|vegetable|kukuric|hrasek/, 'porce', 100],
];
// Portion size options, the first is the default. 100 g and exact grams are always available.
function portions(x) {
  const out = [],
    add = (u, g) => g > 0 && !out.some((o) => o[0] === u || (o[1] === g && u)) && out.push([u, g]);
  if (x.last) add('naposledy', x.last);
  if (Object.hasOwn(PORTIONS, x.name)) PORTIONS[x.name].forEach((a) => add(...a));
  else if (x.web && x.units?.length) x.units.forEach((a) => add(...a));
  else {
    const [all, one] = x.pack || [],
      kind = KINDS.find(([re]) => re.test(x.k || fold(x.name)));
    if (one) add('kus', one);
    // A "portion" entry is often the whole pack, so for large numbers the usual measure wins.
    if (kind && x.s > kind[2] * 2.5 && !(all && kind[2] > all)) add(kind[1], kind[2]);
    if (x.s && x.s !== 100) add('porce', x.s);
    // Small packs are eaten whole; larger ones offer the usual measure first and the pack as an option.
    if (all && all <= 60) add('balení', all);
    if (kind && !(all && kind[2] > all)) add(kind[1], kind[2]);
    if (all) add('balení', all);
  }
  // A large pack or a portion over 700 kcal is usually the whole product, so it is never the default.
  const huge = ([u, g]) =>
    u !== 'naposledy' &&
    ((u === 'balení' && g > 200) || (u === 'porce' && g >= 300 && g === x.pack?.[0]) || (num(x.kcal) * g) / 100 > 700);
  if (Object.hasOwn(PORTIONS, x.name) && !x.code) return [...out, ['', 100]];
  return [...out.filter((o) => !huge(o)), ['', 100], ...out.filter(huge)];
}
const grams = (g) => g.toLocaleString(loc(), { maximumFractionDigits: 1 }) + ' g',
  portion = ([u, g]) => (u ? `${/^(\d|půl |celá |naposledy)/.test(u) ? '' : '1 '}${u} (${grams(g)})` : grams(g));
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
// Meal time within the day as a number, seconds keep the order of entry.
const atTime = (d, h) => new Date(`${d}T${h || '12:00'}`).getTime() + (Date.now() % 6e4);
