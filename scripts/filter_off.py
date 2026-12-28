"""Pick products sold in Czechia from the Open Food Facts export on stdin: ... | python3 filter_off.py cz.tsv"""
import sys,csv,gzip,json
csv.field_size_limit(10**9)
W=['code','product_name','brands','quantity','countries_tags','serving_quantity','energy-kcal_100g','energy_100g','carbohydrates_100g','proteins_100g','fat_100g','calcium_100g','iron_100g','unique_scans_n','completeness']
f=gzip.open(sys.stdin.buffer,'rt',encoding='utf-8',errors='replace',newline='')
h=next(f).rstrip('\n').split('\t');ix=[h.index(w) if w in h else -1 for w in W]
o=open(sys.argv[1],'w');o.write('\t'.join(W)+'\n');n=k=0
for l in f:
    n+=1
    if 'en:czech-republic' in l:
        c=l.rstrip('\n').split('\t')
        if len(c)<len(h)-2 or 'en:czech-republic' not in c[ix[4]]: continue
        k+=1;o.write('\t'.join(c[i] if 0<=i<len(c) else '' for i in ix)+'\n')
o.close();print('done',n,k,[w for w,i in zip(W,ix) if i<0])
