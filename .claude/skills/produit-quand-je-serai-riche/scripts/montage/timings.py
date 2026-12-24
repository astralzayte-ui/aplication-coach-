# Aligne les morceaux de sous-titres sur les mots entendus (json de voixsure) -> fichier "texte|debut|fin"
import sys, json, re, unicodedata, difflib
def norm(s):
    s=unicodedata.normalize('NFD',s.lower()); s=''.join(c for c in s if unicodedata.category(c)!='Mn')
    return re.findall(r"[a-z0-9]+",s)
d=json.load(open(sys.argv[1])); chunks=[l.rstrip('\n').split('|') for l in open(sys.argv[2],encoding='utf-8') if l.strip()]
wt=[]  # (token, start, end)
for w,s,e in d['mots']:
    toks=norm(w) or ['_']
    for t in toks: wt.append((t,s,e))
spoken=[]; first=[]
for disp,said in chunks:
    first.append(len(spoken)); spoken+=norm(said)
sm=difflib.SequenceMatcher(None,spoken,[x[0] for x in wt],autojunk=False)
m={}
for a,b,n in sm.get_matching_blocks():
    for k in range(n): m[a+k]=b+k
def time_at(i):
    for j in range(i,len(spoken)):
        if j in m: return wt[m[j]][1]
    return wt[-1][2]
starts=[time_at(i) for i in first]; fin=wt[-1][2]
for k,(disp,said) in enumerate(chunks):
    e=starts[k+1] if k+1<len(chunks) else fin
    print(f"{disp}|{starts[k]:.2f}|{e:.2f}")
print(f"#FIN|{fin:.2f}")
