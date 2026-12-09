# Génère jusqu'à N prises, transcrit chacune, garde la plus fidèle au texte.
import sys, re, json, unicodedata, difflib, soundfile as sf
from voxcpm import VoxCPM
from faster_whisper import WhisperModel
out, texte, attendu = sys.argv[1], sys.argv[2], sys.argv[3]   # attendu = ce qu'on doit entendre (chiffres en lettres OK)
def norm(s):
    s=unicodedata.normalize('NFD',s.lower()); s=''.join(c for c in s if unicodedata.category(c)!='Mn')
    return re.findall(r"[a-z0-9]+",s)
tts=VoxCPM.from_pretrained("openbmb/VoxCPM2",load_denoiser=False,optimize=False,device="cpu",cache_dir="hf")
asr=WhisperModel("medium",device="cpu",compute_type="int8",download_root="hf")
best=None
for k in range(4):
    w=tts.generate(text=texte,reference_wav_path="ref/voix_hd.wav",cfg_value=2.0,inference_timesteps=10)
    f=f"{out}.take{k}.wav"; sf.write(f,w,tts.tts_model.sample_rate)
    segs,_=asr.transcribe(f,language="fr",word_timestamps=True,initial_prompt=attendu)
    words=[(x.word.strip(),round(x.start,2),round(x.end,2)) for s in segs for x in s.words]
    heard=" ".join(x[0] for x in words)
    r=difflib.SequenceMatcher(None,norm(attendu),norm(heard)).ratio()
    print(f"prise {k}: {r:.2f} | {heard}",flush=True)
    if not best or r>best[0]: best=(r,f,words,len(w)/tts.tts_model.sample_rate)
    if r>=0.97: break
import shutil; shutil.copy(best[1],out); json.dump({"score":best[0],"duree":best[3],"mots":best[2]},open(out+".json","w"),ensure_ascii=False)
print("GARDÉE",best[1],round(best[0],2),round(best[3],1))
