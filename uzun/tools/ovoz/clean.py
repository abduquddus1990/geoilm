"""Uy yozuvini studiya darajasiga keltirish: shovqin, nafas/so'lak, EQ tenglash, kompressor, pauzalar."""
import sys,glob,os,subprocess,json,numpy as np,soundfile as sf
from scipy.signal import butter,sosfiltfilt,welch,firwin2,fftconvolve,medfilt
from scipy.ndimage import gaussian_filter1d,binary_closing,minimum_filter1d,maximum_filter1d
SR=48000;H=240  # 5 ms
def ff(x,af):
    p=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar','48000','-ac','1','-i','-','-af',af,'-f','f32le','-ar','48000','-ac','1','-'],input=x.astype(np.float32).tobytes(),capture_output=True,check=True)
    return np.frombuffer(p.stdout,np.float32).copy()
def rms(x):
    n=len(x)//H; return 10*np.log10((x[:n*H].reshape(-1,H)**2).mean(1)+1e-12)
def band(x,a,b): return sosfiltfilt(butter(4,[a,b],'band',fs=SR,output='sos'),x)
def speech_spec(x):
    d=rms(x); k=np.repeat(d>np.percentile(d,60),H); y=x[:len(k)][k]; f,p=welch(y,SR,nperseg=4096); return f,10*np.log10(p+1e-15)
REF=None
def ref():
    # Hormuz ovozi — tembr etaloni (keng, yumshoq), faqat umumiy balans uchun
    y=[]
    for k in (1,3,5,7):
        r=subprocess.run(['ffmpeg','-v','error','-i',f'/home/claude/geoilm/episodes/hormuz/voice/{k:02d}.mp3','-f','f32le','-ar','48000','-ac','1','-'],capture_output=True); y.append(np.frombuffer(r.stdout,np.float32))
    return speech_spec(np.concatenate(y))
def match_eq(x,rf):
    f,s=speech_spec(x); g=np.array([80,120,180,260,400,600,900,1400,2200,3300,5000,7000,9500,13000]); o=lambda P:np.array([P[(f>c/1.25)&(f<c*1.25)].mean() for c in g])
    a,b=o(s),o(rf); a-=a[4:9].mean(); b-=b[4:9].mean(); d=np.clip((b-a)*0.55,-6,6); d=gaussian_filter1d(d,0.8)
    fr=np.concatenate([[0,50],g,[20000,24000]]); gd=np.concatenate([[d[0]-6,d[0]-2],d,[d[-1],d[-1]]]); h=firwin2(4097,fr/24000*1.0,10**(gd/20),window='hann')
    return fftconvolve(x,h,'same'),d.round(1)
def tame_noise_mouth(x):
    """nafas / so'lak: nutq orasidagi past darajali bo'laklar −20 dB, undosh dumlariga tegilmaydi"""
    d=rms(x); lv=np.percentile(d,85); n=len(d)
    lo=rms(band(x,100,900)); hi=rms(band(x,3000,12000))
    voiced=(lo>lv-21); voiced=binary_closing(voiced,np.ones(3))
    # yakka qisqa "klik"lar jaranglilar emas
    i=0
    while i<n:
        if voiced[i]:
            j=i
            while j<n and voiced[j]: j+=1
            if j-i<7: voiced[i:j]=False   # <35 ms
            i=j
        else: i+=1
    fric=(hi>lv-30)&(d>lv-30)
    keep=voiced.copy(); R=26  # 130 ms: undosh (s, sh, t, ch) jaranglidan shuncha uzoqda bo'lishi mumkin
    near=maximum_filter1d(voiced.astype(int),2*R+1).astype(bool)
    keep|=fric&near
    keep=maximum_filter1d(keep.astype(int),2*7+1).astype(bool)   # ±35 ms
    g=np.where(keep,0.,-22.)
    # tushish sekin (60 ms), ko'tarilish tez (20 ms)
    out=np.empty(n);s=0.
    for i in range(n): a=0.30 if g[i]>s else 0.10; s+=a*(g[i]-s); out[i]=s
    out=np.minimum(gaussian_filter1d(out,1.2),0)
    gg=np.interp(np.arange(len(x)),np.arange(n)*H+H/2,10**(out/20)); return x*gg,keep
def pauses(x,keep,mx=0.85,lead=0.05,tail=0.12):
    """haddan uzun jimliklarni 0,85 s ga qisqartirish, chetlarini kesish; vaqt xaritasi bilan"""
    idx=np.where(keep)[0]; a=max(0,idx[0]*H-int(lead*SR)); b=min(len(x),(idx[-1]+1)*H+int(tail*SR)); seg=[];cur=a; i=idx[0]; m=int(mx*SR)
    while i<idx[-1]:
        if not keep[i]:
            j=i
            while not keep[j]: j+=1
            L=(j-i)*H
            if L>m: c=i*H+m//2; e=j*H-m//2; seg.append((cur,c)); cur=e
            i=j
        else: i+=1
    seg.append((cur,b)); X=int(.02*SR); y=np.zeros(0)
    mp=[];
    for s,e in seg:
        p=x[s:e].copy()
        if len(y): r=np.linspace(0,1,X); y[-X:]=y[-X:]*(1-r)+p[:X]*r; mp.append((len(y)-X,s)); y=np.concatenate([y,p[X:]])
        else: mp.append((0,s)); y=p
    f=int(.03*SR); y[:f]*=np.linspace(0,1,f); y[-f:]*=np.linspace(1,0,f); return y,[(o/SR,s/SR) for o,s in mp]
def lufs(x):
    sf.write('/tmp/l.wav',x,SR); r=subprocess.run(['ffmpeg','-hide_banner','-i','/tmp/l.wav','-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr; return float(r[r.rfind('I:')+2:].split()[0])
if __name__=='__main__':
    f,rf=ref(); M={}
    for p in sorted(glob.glob('wav/*.wav')):
        if len(sys.argv)>1 and not any(a in p for a in sys.argv[1:]): continue
        k=os.path.basename(p)[:-4]; x,_=sf.read(p); x=x/max(1,np.abs(x).max()/0.98)
        d0=rms(x); floor=np.percentile(d0,5); noisy=floor>np.percentile(d0,85)-52
        y=ff(x,'highpass=f=65,adeclick=w=40:o=75:t=3.5'+(',afftdn=nr=14:nf=%d:tn=1'%int(max(-70,min(-25,floor-2))) if noisy else ''))
        y,eq=match_eq(y,rf); y=y*10**((-20-lufs(y))/20)
        y,keep=tame_noise_mouth(y)
        cut=(~keep).mean()
        y,mp=pauses(y,keep)
        y=ff(y,'deesser=i=0.35:m=0.5:f=0.28,acompressor=threshold=-24dB:ratio=2.6:attack=8:release=160:knee=6,acompressor=threshold=-14dB:ratio=4:attack=2:release=60')
        for _ in range(2): y=y*10**((-16-lufs(y))/20); y=ff(y,'alimiter=limit=0.84:attack=3:release=60:level=0')
        sf.write(f'clean/{k}.wav',y,SR,subtype='PCM_24'); M[k]=mp
        print(k,f'{len(x)/SR:.1f}→{len(y)/SR:.1f}s','shovqinli' if noisy else '',f'pauza {cut*100:.0f}% LUFS {lufs(y):.1f} floor {np.percentile(rms(y),8):.0f} EQ',eq.tolist())
    old=json.load(open('map.json')) if os.path.exists('map.json') else {}; old.update(M); json.dump(old,open('map.json','w'))
