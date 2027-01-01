import json, sys, wave
import numpy as np
S=json.load(open(sys.argv[1]))['score']   # dur, start (yo'l boshlanishi), end, sweeps, impacts
import os
wf=sys.argv[1].replace('.audio.','.warp.')
if os.path.exists(wf):   # reja vaqti -> ovoz vaqti
    Wp=np.array(json.load(open(wf)));q=lambda v:float(np.interp(v,Wp[:,0],Wp[:,1]));S={k:[q(i) for i in v] if isinstance(v,list) else q(v) for k,v in S.items()}
sr=44100;D=S['dur'];A0,A1=S['start'],S['end'];t=np.arange(int(sr*D))/sr;rng=np.random.default_rng(3)
out=np.zeros((len(t),2))
def add(sig,st,pan=0):
    i=int(st*sr);n=min(len(sig),len(t)-i)
    if n<=0:return
    out[i:i+n,0]+=sig[:n]*(1-pan)*.5*2**.5;out[i:i+n,1]+=sig[:n]*(1+pan)*.5*2**.5
def env(n,a,r):e=np.ones(n);ai=int(a*sr);ri=int(r*sr);e[:ai]=np.linspace(0,1,ai) if ai else 1;e[-ri:]*=np.linspace(1,0,ri);return e
mid=lambda m:440*2**((m-69)/12)
bpm=96;beat=60/bpm;bar=4*beat
chords=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]]  # Am F C G
nb=int(D/bar)+1
for b in range(nb):
    st=b*bar;c=chords[b%4];n=int(bar*sr*1.15);tt=np.arange(n)/sr
    pad=sum(np.sin(2*np.pi*mid(m)*tt+np.sin(2*np.pi*.3*tt)*.4)+.35*np.sin(2*np.pi*mid(m+12)*tt*1.003) for m in c)
    lvl=.05 if st<A0 else .065
    add(pad*env(n,.6,.8)*lvl,st,0)
    bass=np.sin(2*np.pi*mid(c[0]-12)*tt)*np.exp(-tt*.6)
    if st>=A0: add(bass*env(n,.01,.5)*.16,st)
    # arpeggio plucks
    if st>=3:
        for k in range(8):
            m=(c+[c[0]+12,c[1]+12])[[0,1,2,3,4,2,1,3][k]]+12
            ln=int(.5*sr);ta=np.arange(ln)/sr
            pl=(np.sin(2*np.pi*mid(m)*ta)+.3*np.sin(4*np.pi*mid(m)*ta))*np.exp(-ta*7)
            add(pl*(.045 if st<A0 else .06),st+k*beat/2,pan=(-.4 if k%2 else .4))
# drums from 20.3 (journey) until 64, light after
def kick():ln=int(.35*sr);ta=np.arange(ln)/sr;f=50+90*np.exp(-ta*30);return np.sin(2*np.pi*np.cumsum(f)/sr)*np.exp(-ta*9)
def hat():ln=int(.06*sr);return rng.standard_normal(ln)*np.exp(-np.arange(ln)/sr*60)
k_=kick();h_=hat()
tb=A0
while tb<D-3:
    lv=1 if tb<A1 else .5
    add(k_*.32*lv,tb)
    add(h_*.04*lv,tb+beat/2,pan=.3)
    tb+=beat
# whooshes before transitions and impacts
def whoosh(d=1.2):ln=int(d*sr);ta=np.arange(ln)/sr;nz=rng.standard_normal(ln);
    # crude band sweep via moving average of varying length
def sweep(d):
    ln=int(d*sr);nz=rng.standard_normal(ln);ta=np.arange(ln)/sr
    sm=np.convolve(nz,np.ones(30)/30,'same');e=np.sin(np.pi*ta/d)**2
    return sm*e*np.linspace(.3,1,ln)
for w in S['sweeps']:add(sweep(1.4)*.5,max(0,w-.6))
def impact():ln=int(1.6*sr);ta=np.arange(ln)/sr;return (np.sin(2*np.pi*45*ta)*.9+rng.standard_normal(ln)*.15*np.exp(-ta*25))*np.exp(-ta*3)
for w in S['impacts']:add(impact()*.38,w)
# fade
f=np.ones(len(t));f[:int(.1*sr)]=np.linspace(0,1,int(.1*sr));fo=int(2.5*sr);f[-fo:]=np.linspace(1,0,fo)
out*=f[:,None];out/=np.abs(out).max()/0.85
w=wave.open('music.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(sr);w.writeframes((out*32767).astype('<i2').tobytes());w.close();print('ok')
