import sys,json
from faster_whisper import WhisperModel
m=WhisperModel(sys.argv[3],device='cpu',compute_type='int8',cpu_threads=4)
prompt=sys.argv[4] if len(sys.argv)>4 else ""  # quelques mots rares des paroles aident la reconnaissance
import wave,numpy as np
wf=wave.open(sys.argv[1]);aud=np.frombuffer(wf.readframes(wf.getnframes()),np.int16).astype(np.float32)/32768
segs,_=m.transcribe(aud,language='fr',word_timestamps=True,initial_prompt=prompt,vad_filter=False,beam_size=5)
out=[]
for s in segs:
  for w in s.words: out.append([round(w.start,2),round(w.end,2),w.word.strip()])
json.dump(out,open(sys.argv[2],'w'),ensure_ascii=False)
print(len(out));print(' '.join(f"{a}:{c}" for a,b,c in out))
