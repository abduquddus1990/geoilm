import json,sys
sys.argv=['x']; import align as L, matn_suv as M, os
E='/home/claude/geoilm/episodes/suvaysh/voice'; FM={1:'01',2:'02',3:'03',5:'04',6:'05',7:'06',8:'07',9:'09',**{i:f'{i:02d}' for i in range(10,19)}}
if os.path.exists('/home/claude/ovoz/clean/suvaysh_22.wav'): FM[4]='22'
old=json.load(open(E+'/timing_el.json')) if os.path.exists(E+'/timing_el.json') else json.load(open(E+'/timing.json'))
json.dump(old,open('/home/claude/ovoz/timing_el.json','w')); S=[]
for k in range(1,19): S.append(L.build('suvaysh_'+FM[k],M.t[k-1],f'{E}/{k:02d}.mp3') if k in FM else old['sections'][k-1])
json.dump(dict(sections=S),open(E+'/timing.json','w'),ensure_ascii=False)
for k in (1,6,16): print(k,' '.join(f"{w[0]}@{w[1]:.1f}" for w in S[k-1]['words']))
print(sum(s['dur'] for s in S))
