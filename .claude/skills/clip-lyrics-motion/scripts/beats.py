import sys,wave,numpy as np,json
w=wave.open(sys.argv[1]);sr=w.getframerate();x=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(float)/32768
hop=256;n=2048;win=np.hanning(n)
frames=np.lib.stride_tricks.sliding_window_view(x,n)[::hop]*win
S=np.abs(np.fft.rfft(frames,axis=1));f=np.fft.rfftfreq(n,1/sr)
low=S[:,(f>30)&(f<150)].sum(1);hi=S[:,(f>2000)].sum(1)
def flux(e):d=np.diff(np.log1p(e*10),prepend=0);d[d<0]=0;return d
fl=flux(S.sum(1)*0+S[:,f<8000].sum(1))
lowf=flux(low)
fps=sr/hop
# tempo via autocorr of onset flux
o=fl-fl.mean();ac=np.correlate(o,o,'full')[len(o)-1:]
lags=np.arange(len(ac))/fps;m=(lags>60/200)&(lags<60/60)
bpmc=60/lags[m][np.argmax(ac[m])]
# kicks: peaks of lowf
thr=np.percentile(lowf,93);k=[]
for i in range(1,len(lowf)-1):
  if lowf[i]>thr and lowf[i]>=lowf[i-1] and lowf[i]>lowf[i+1]:
    t=i/fps
    if not k or t-k[-1]>0.12:k.append(round(t,3))
rms=np.sqrt((frames**2).mean(1));
env=[round(float(v),3) for v in (rms/rms.max())[::int(fps/15)]]
json.dump({'bpm':float(bpmc),'kicks':k,'env15':env},open(sys.argv[2],'w'))
print('bpm',bpmc,'kicks',len(k),k[:20])
