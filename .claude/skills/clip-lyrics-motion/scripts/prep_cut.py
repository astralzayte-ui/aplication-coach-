# Mots recalés (CTC + corrections Whisper), coupés et décalés pour le nouvel extrait.
import json,sys
ctc,kicks,T0,T1,outw,outk=sys.argv[1],sys.argv[2],float(sys.argv[3]),float(sys.argv[4]),sys.argv[5],sys.argv[6]
R=json.load(open(ctc));W=json.load(open(sys.argv[7]))
t={r['i']:r['s'] for r in R}
for i,x in enumerate(W):
    if i not in t: t[i]=t[i-1]+0.12          # « joint » : juste après « vrai »
OV={'de-de-dedans':[14.15],'de-dedans':[15.05],'Marcory':[43.82],'16h':[44.28],"j'veux":[44.62],'manger':[44.80],'alloco':[45.00]}
seen={}
for i,x in enumerate(W):
    k=x['w'];n=seen.get(k,0);seen[k]=n+1
    if k in OV and n<len(OV[k]): t[i]=OV[k][n]
# « Elle sait » et « Elle m'dit » (refrain 2) : Whisper plus fiable
for i,x in enumerate(W):
    if x['w']=='Elle' and i+1<len(W) and W[i+1]['w']=='sait': t[i]=48.80
    if x['w']=='Elle' and i+1<len(W) and W[i+1]['w']=="m'dit" and t[i]>60: t[i]=62.55
out=[{'t':round(t[i]-T0,3),'w':x['w']} for i,x in enumerate(W) if T0<=t[i]<T1]
for a,b in zip(out,out[1:]):
    if b['t']<=a['t']: b['t']=round(a['t']+0.04,3)
json.dump(out,open(outw,'w'),ensure_ascii=False)
K=[round(k-T0,3) for k in json.load(open(kicks)) if T0<=k<T1+3]
json.dump(K,open(outk,'w'))
print(len(out),'mots',out[0],out[-1],len(K),'kicks')
