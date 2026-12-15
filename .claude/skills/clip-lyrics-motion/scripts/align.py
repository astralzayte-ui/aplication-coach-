import json,sys,unicodedata,re,difflib
G=json.load(open(sys.argv[1]));G=G['words'] if isinstance(G,dict) else G[0]['words'] if isinstance(G,list) and isinstance(G[0],dict) and 'words' in G[0] else G
Wh=json.load(open(sys.argv[2]))
def n(s):
  s=unicodedata.normalize('NFD',s.lower());s=''.join(c for c in s if unicodedata.category(c)!='Mn');return re.sub(r"[^a-z0-9]","",s)
# split whisper tokens that contain apostrophes into one token
a=[n(g['w']) for g in G];b=[n(w[2]) for w in Wh]
sm=difflib.SequenceMatcher(None,a,b,autojunk=False)
T=[None]*len(G)
for blk in sm.get_matching_blocks():
  for k in range(blk.size):
    if abs(Wh[blk.b+k][0]-G[blk.a+k]['t'])<1.0:T[blk.a+k]=Wh[blk.b+k][0]
# fuzzy pass for unmatched within replace opcodes
for tag,i1,i2,j1,j2 in sm.get_opcodes():
  if tag=='replace':
    for i in range(i1,i2):
      best=max(range(j1,j2),key=lambda j:difflib.SequenceMatcher(None,a[i],b[j]).ratio()-abs((Wh[j][0]-G[i]['t']))*0.05,default=None)
      if best is not None and abs(Wh[best][0]-G[i]['t'])<1.0 and difflib.SequenceMatcher(None,a[i],b[best]).ratio()>0.6:T[i]=Wh[best][0]
matched=sum(t is not None for t in T)
# interpolate the rest using gemini offsets anchored on neighbours
for i in range(len(T)):
  if T[i] is None:
    p=max([k for k in range(i) if T[k] is not None],default=None);q=min([k for k in range(i+1,len(T)) if T[k] is not None],default=None)
    if p is not None and q is not None and G[q]['t']>G[p]['t']:
      T[i]=T[p]+(G[i]['t']-G[p]['t'])*(T[q]-T[p])/(G[q]['t']-G[p]['t'])
    elif p is not None:T[i]=T[p]+(G[i]['t']-G[p]['t'])
    else:T[i]=G[i]['t']
# enforce monotonic
for i in range(1,len(T)):
  if T[i]<=T[i-1]:T[i]=T[i-1]+0.05
out=[{'t':round(T[i],2),'g':G[i]['t'],'w':G[i]['w'],'sec':G[i].get('sec'),'adlib':G[i].get('adlib')} for i in range(len(G))]
json.dump(out,open(sys.argv[3],'w'),ensure_ascii=False,indent=0)
d=[abs(o['t']-o['g']) for o in out]
print('matched',matched,'/',len(G),'mean diff vs gemini',round(sum(d)/len(d),3),'max',round(max(d),2))
