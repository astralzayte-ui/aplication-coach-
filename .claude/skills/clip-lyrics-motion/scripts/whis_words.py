import sys,json
from faster_whisper import WhisperModel
m=WhisperModel(sys.argv[3],device='cpu',compute_type='int8')
import soundfile as sf
aud,_sr=sf.read(sys.argv[1],dtype="float32")
segs,_=m.transcribe(aud,language='fr',word_timestamps=True,vad_filter=False,beam_size=5,condition_on_previous_text=False)
out=[{"w":w.word.strip(),"s":round(w.start,2),"e":round(w.end,2)} for s in segs for w in s.words]
json.dump(out,open(sys.argv[2],'w'),ensure_ascii=False)
print(len(out))
