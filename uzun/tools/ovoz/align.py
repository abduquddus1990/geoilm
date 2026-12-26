"""Skript so'zlarini Whisper vaqtlariga moslab, voice/NN.mp3 + timing.json yasash"""
import json,re,sys,numpy as np,soundfile as sf,subprocess,os
sys.path.insert(0,'/home/claude/ovoz'); A=sys.argv; sys.argv=['x']; import clean as C
O="bir ikki uch to'rt besh olti yetti sakkiz to'qqiz".split(); TN="o'n yigirma o'ttiz qirq ellik oltmish yetmish sakson to'qson".split()
def num(n):
    if n==0: return ''
    o=[]
    for v,w in ((10**9,'milliard'),(10**6,'million'),(1000,'ming'),(100,'yuz')):
        if n>=v: o+=[num(n//v) if not(n//v==1 and v==100 and False) else '',w]; n%=v
    if n>=10: o.append(TN[n//10-1]); n%=10
    if n: o.append(O[n-1])
    return ' '.join(o)
CY=dict(zip('абвгғдеёжзийікқлмнңоөпрстуұүфхһцчшщъыьэюя','a b v g g d e yo j z i y i k k l m n n o o p r s t u u u f h h ts ch sh sh _ i _ e yu ya'.split()))
def fold(s):
    s=re.sub(r'\d+',lambda m:num(int(m[0])),s.lower())
    s=''.join(CY.get(c,c) for c in s).replace('_','')
    for a,b in (('ı','i'),('ş','s'),('ç','c'),('sh','s'),('ch','c'),('ğ','g'),('ö','o'),('ü','u'),('ə','a'),('x','h'),('kh','h'),('gh','g'),('q','k'),('w','v'),('y','i'),('j','i')): s=s.replace(a,b)
    return re.sub(r'[^a-z]','',s)
V=set('aeiou')
def sub(a,b):
    if a==b: return 0
    if a in V and b in V: return .35
    if {a,b} in ({'k','g'},{'t','d'},{'p','b'},{'s','z'},{'c','s'},{'h','k'},{'v','u'},{'m','n'},{'f','p'},{'i','e'}): return .4
    return 1.
def align(words,wh):
    A=[];ai=[]
    for i,w in enumerate(words):
        for c in fold(w): A.append(c); ai.append(i)
    B=[];bt=[]
    for w,s,e in wh:
        f=fold(w); 
        for j,c in enumerate(f): B.append(c); bt.append(s+(e-s)*j/len(f))
    n,m=len(A),len(B); D=np.zeros((n+1,m+1)); D[:,0]=np.arange(n+1)*.8; D[0]=np.arange(m+1)*.8; P=np.zeros((n+1,m+1),int)
    P[1:,0]=1;P[0,1:]=2
    for i in range(1,n+1):
        for j in range(1,m+1):
            c=(D[i-1,j-1]+sub(A[i-1],B[j-1]),D[i-1,j]+.8,D[i,j-1]+.8); k=int(np.argmin(c)); D[i,j]=c[k];P[i,j]=k
    i,j=n,m; T=[None]*n
    while i or j:
        k=P[i,j]
        if k==0: T[i-1]=bt[j-1];i-=1;j-=1
        elif k==1: i-=1
        else: j-=1
    st=[None]*len(words); 
    for q in range(n-1,-1,-1):
        if T[q] is not None: st[ai[q]]=T[q]
    xs=[i for i,s in enumerate(st) if s is not None]; st=np.interp(range(len(words)),xs,[st[i] for i in xs]); return np.maximum.accumulate(st),D[n,m]/n
def gaps(y):
    d=C.rms(y); q=d<np.percentile(d,85)-33; g=[];i=0
    while i<len(q):
        if q[i]:
            j=i
            while j<len(q) and q[j]: j+=1
            if j-i>=22: g.append((i*.005,j*.005))
            i=j
        else:i+=1
    return g
def build(key,text,out,cutwords=None):
    y,sr=sf.read(f'/home/claude/ovoz/clean/{key}.wav'); m=json.load(open('/home/claude/ovoz/map.json'))[key]; tr=json.load(open('/home/claude/ovoz/tr.json'))[key]
    cuts=json.load(open('/home/claude/ovoz/cuts.json')).get(key,[])
    def raw(t):
        for a,b in cuts:
            if t>=b: t-=b-a
            elif t>a: t=a
        return t
    def o(t):
        t=raw(t);r=0
        for a,s in m:
            if t>=s: r=a+t-s
        return min(r,len(y)/sr)
    wh=[(w[0],o(w[1]),o(w[2])) for w in tr if not any(w[1]>=a-.15 and w[2]<=b+.15 for a,b in cuts)]
    ws=[w for w in text.split() if re.search(r'\w',w)]; st,cost=align(ws,wh); G=gaps(y); D=len(y)/sr
    # so'z boshini pauza oxiriga tortish: gap oxiri (. , — : ? !) dan keyingi so'z eng yaqin pauzaga
    raw_tokens=text.split(); after=set(); k=-1
    for tk in raw_tokens:
        if re.search(r'\w',tk):
            k+=1
            if re.search(r'[.,:?!;…]["»]?$',tk): after.add(k+1)
        else: after.add(k+1)
    for i in range(len(ws)):
        s=st[i]
        for a,b in G:
            if a-.05<=s<b: st[i]=b   # jimlik ichida boshlangan
        if i in after:
            c=[(abs(b-st[i]),b) for a,b in G if abs(b-st[i])<.7]
            if c: st[i]=min(c)[1]
    for i in range(1,len(ws)): st[i]=max(st[i],st[i-1]+.04)
    st[0]=max(0,min(st[0],.12)); W=[]
    for i,w in enumerate(ws):
        e=st[i+1]-.01 if i+1<len(ws) else D-.1
        W.append([w,round(float(st[i]),3),round(float(max(st[i]+.03,e)),3)])
    subprocess.run(['ffmpeg','-y','-v','error','-i',f'/home/claude/ovoz/clean/{key}.wav','-c:a','libmp3lame','-b:a','192k',out],check=True)
    print(key,f'{D:.1f}s xato {cost:.2f}'); return dict(dur=round(D,3),words=W)
