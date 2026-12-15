# Alignement forcé (MMS CTC) des mots corrigés sur l'audio.
import json,sys,re,unicodedata
from ctc_forced_aligner import load_audio,generate_emissions,preprocess_text,get_alignments,get_spans,postprocess_results,AlignmentSingleton
wav,words_json,out=sys.argv[1:4]
W=json.load(open(words_json))
SPOKEN={"225":"deuxdeuxcinq","16h":"seizeheures","5":"cinq","joint":"","vrai":"brunch"}
def spoken(w):
    if w in SPOKEN: return SPOKEN[w]
    s=unicodedata.normalize('NFD',w.lower()); s=''.join(c for c in s if unicodedata.category(c)!='Mn')
    return re.sub(r"[^a-z]","",s)
toks=[];idx=[]
for i,x in enumerate(W):
    s=spoken(x['w'])
    if s: toks.append(s); idx.append(i)
A=AlignmentSingleton(model_path=sys.argv[4]); m,tok=A.model,A.tokenizer
a=load_audio(wav)
em,stride=generate_emissions(m,a,batch_size=4)
ts,txt=preprocess_text(' '.join(toks),romanize=False,language='fra')
seg,sc,blank=get_alignments(em,ts,tok)
sp=get_spans(ts,seg,blank)
res=postprocess_results(txt,sp,stride,sc)
print(len(res),len(toks))
R=[]
for k,i in enumerate(idx):
    r=res[k]; R.append({"i":i,"w":W[i]['w'],"old":W[i]['t'],"s":round(r['start'],3),"e":round(r['end'],3),"score":round(float(r.get('score',0)),3)})
json.dump(R,open(out,'w'),ensure_ascii=False,indent=0)
