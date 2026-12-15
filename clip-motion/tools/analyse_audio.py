"""Analyse rythmique : tempo, beats, coups forts (kicks), énergie.
Usage : python3 analyse_audio.py <audio.mp3> <sortie.json>
"""
import json, sys
import numpy as np, librosa

audio, out = sys.argv[1], sys.argv[2]
y, sr = librosa.load(audio, sr=22050, mono=True)
dur = len(y) / sr
tempo, beats = librosa.beat.beat_track(y=y, sr=sr, units="time")
tempo = float(np.atleast_1d(tempo)[0])

# Kicks : énergie des basses (< 150 Hz), pics nets
S = np.abs(librosa.stft(y, n_fft=2048, hop_length=512))
freqs = librosa.fft_frequencies(sr=sr, n_fft=2048)
bass = S[freqs < 150].sum(axis=0)
bass_on = librosa.onset.onset_strength(S=librosa.amplitude_to_db(S[freqs < 150]), sr=sr)
peaks = librosa.util.peak_pick(bass_on, pre_max=4, post_max=4, pre_avg=8, post_avg=8, delta=np.percentile(bass_on, 85) * 0.5, wait=6)
t_frames = librosa.frames_to_time(np.arange(len(bass_on)), sr=sr, hop_length=512)
kicks = [{"t": round(float(t_frames[i]), 3), "f": round(float(bass_on[i] / (bass_on.max() + 1e-9)), 3)} for i in peaks]

# Snares / attaques médium-aigu
mid = librosa.onset.onset_strength(S=librosa.amplitude_to_db(S[(freqs > 1500) & (freqs < 6000)]), sr=sr)
pk2 = librosa.util.peak_pick(mid, pre_max=4, post_max=4, pre_avg=8, post_avg=8, delta=np.percentile(mid, 90) * 0.5, wait=8)
snares = [{"t": round(float(t_frames[i]), 3), "f": round(float(mid[i] / (mid.max() + 1e-9)), 3)} for i in pk2]

# Énergie globale lissée (10 valeurs / s)
rms = librosa.feature.rms(y=y, hop_length=2205)[0]
rms = (rms / (rms.max() + 1e-9)).round(3).tolist()

json.dump({"duree": round(dur, 3), "tempo": round(tempo, 2), "beats": [round(float(b), 3) for b in beats],
           "kicks": kicks, "snares": snares, "energie_10hz": rms}, open(out, "w"))
print("durée", round(dur, 2), "tempo", round(tempo, 1), "beats", len(beats), "kicks", len(kicks), "snares", len(snares))
