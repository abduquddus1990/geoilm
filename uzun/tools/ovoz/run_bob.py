import json,re,sys,os
sys.argv=['x']; import align as L
D=open('/home/claude/geoilm/episodes/bob-al-mandab/diktor.txt').read(); P=re.split(r'^# ',D,flags=re.M)[1:]
P=[p for p in P if re.match(r'\d\d \||Shorts',p)]
def ordn(n):
    w=L.num(n).split(); x=w[-1]; w[-1]=x+('nchi' if x[-1] in "aeiou" else 'inchi'); return ' '.join(w)
def sp(x):
    x=re.sub(r'«[^»]*»\*?\*?\s*\{«([^»]*)»\}',r'\1',x); x=re.sub(r'\{[^}]*\}|\*\*|//|/',' ',x).replace('«','').replace('»','')
    x=re.sub(r'(\d) (\d{3})\b',r'\1\2',x)
    x=re.sub(r"(\d+)-(yil\w*|\w+)",lambda m:ordn(int(m[1]))+' '+m[2],x); x=re.sub(r'\d+',lambda m:L.num(int(m[0])),x); return re.sub(r'\s+',' ',x).strip()
T=[sp(p.split('\n',1)[1]) for p in P]; E='/home/claude/geoilm/episodes/bob-al-mandab/voice'
if __name__=='__main__':
    json.dump(T,open(E+'/matn.json','w'),ensure_ascii=False,indent=1); S=[]
    for k in range(1,17): S.append(L.build(f'bob-al-mandab_{k:02d}',T[k-1],f'{E}/{k:02d}.mp3'))
    json.dump(dict(sections=S),open(E+'/timing.json','w'),ensure_ascii=False)
    for i,s in enumerate(S,1): print(i,' '.join(f"{w[0]}@{w[1]:.1f}" for w in s['words']))
    print(sum(s['dur'] for s in S))
