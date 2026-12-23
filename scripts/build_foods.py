"""Vycisti cz.tsv do foods.json: python3 build_foods.py cz.tsv foods.json"""
import csv,json,re,sys
csv.field_size_limit(10**9)
def n(v):
    try:
        x=float(v);return x if x>=0 and x<1e5 else None
    except: return None
out=[];st={}
def no(r): st[r]=st.get(r,0)+1
for l in open(sys.argv[1],encoding='utf-8').read().split('\n')[1:]:
    r=l.split('\t')
    if len(r)<15: continue
    code,name,br,q,_,sv,kc,kj,c,p,f,ca,fe,sc,_=r
    name=re.sub(r'\s+',' ',name.replace('&quot;','"').replace('&amp;','&')).strip()[:90]
    if len(name)<2: no('name');continue
    if not re.fullmatch(r'\d{6,14}',code): no('code');continue
    kc=n(kc) if n(kc) is not None else (n(kj)/4.184 if n(kj) is not None else None);c,p,f=n(c),n(p),n(f)
    if None in(kc,c,p,f): no('nutr');continue
    if kc>905 or c+p+f>102: no('range');continue
    if kc and round(kc)==c==p==f: no('same');continue
    est=4*c+4*p+9*f
    if abs(est-kc)>max(25,.25*kc) : no('energy');continue
    ca,fe=n(ca),n(fe);ca=round(ca*1000) if ca is not None and 0<ca<=2 else None;fe=round(fe*1000,1) if fe is not None and 0<fe<=.06 else None
    s=n(sv);s=round(s,1) if s and 5<=s<=600 else None
    b=br.split(',')[0].strip()[:40]
    if b and b.lower() in name.lower(): b=''
    out.append((n(sc) or 0,[code,name,b,round(kc),round(c,1),round(p,1),round(f,1),ca,fe,s]))
out.sort(key=lambda x:-x[0]);out=[x[1] for x in out]
open(sys.argv[2],'w').write('[\n'+',\n'.join(json.dumps(x,ensure_ascii=False,separators=(',',':')) for x in out)+'\n]')
print(len(out),st)
