"""Horodatage de chaque mot chanté (faster-whisper, mots à ~0,1 s près).
Usage : python3 timing_mots.py <audio.mp3> <sortie.json> [modele]
Sortie : liste de mots {t0, t1, w, p} ; w = mot entendu (sert seulement à caler
les paroles fournies), p = probabilité.
"""
import json, sys
from faster_whisper import WhisperModel
import librosa

audio, out = sys.argv[1], sys.argv[2]
model_name = sys.argv[3] if len(sys.argv) > 3 else "large-v3-turbo"
model = WhisperModel(model_name, device="cpu", compute_type="int8", cpu_threads=4)
pcm, _ = librosa.load(audio, sr=16000, mono=True)  # évite le bug PyAV sur certains mp3
segments, info = model.transcribe(
    pcm, language="fr", word_timestamps=True, vad_filter=False,
    condition_on_previous_text=False, beam_size=5,
)
mots = []
for seg in segments:
    for w in seg.words or []:
        mots.append({"t0": round(w.start, 3), "t1": round(w.end, 3),
                     "w": w.word.strip(), "p": round(w.probability, 3)})
    print(f"{seg.start:7.2f} {len(seg.words or [])} mots", flush=True)
json.dump(mots, open(out, "w"), ensure_ascii=False, indent=0)
print("total", len(mots), "mots")
