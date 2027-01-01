// "Relslar nega har xil?": 1435 mm va 1520 mm yo'llar. Stefenson aravasi, Uistler taklifi, afsona va chegaradagi 85 mm.
import {W,D2R,cl,ss,eio,lerp,win,$,fonts} from '../lib/util.js';
import {makeGlobe} from '../lib/globe.js';
import {initStage} from '../lib/kit3d.js';
import {makeHud} from '../lib/hud.js';
import izlar from '../scenes/izlar.js';import arava from '../scenes/arava.js';import chol from '../scenes/chol.js';import saraxs from '../scenes/saraxs.js';
export const VO=.25,DUR=50;
export const TEXT=["Bu poyezd|shu yerdan nariga…|yura olmaydi.|Sababi bor-yo‘g‘i|8,5 santimetr!#3",
"Nega dunyo|bitta rels o‘lchamiga|kelisha olmagan?",
"Angliya.|Jorj Stefenson|relslar orasini|oddiy ot aravaning|g‘ildiraklaridan olgan:|1435 millimetr.#6",
"Bugun dunyo|temir yo‘llarining|yarmidan ko‘pi…|o‘sha arava|o‘lchamida!",
"Peterburg-Moskva yo‘liga|esa amerikalik|muhandis Uistler|boshqacha taklif berdi:|roppa-rosa besh fut.",
"Mish-mish bor:|buni begona poyezdlar|kirolmasin deb|qilishgan emish…|Tarixchilar buni|afsona deyishadi.",
"Natijada chegarada|poyezd to‘xtaydi.|Yuk boshqa vagonga|olinadi|yoki g‘ildiraklar|almashtiriladi.",
"O‘zbekiston relslari ham|o‘sha besh futdan|qolgan!",
"Siz qaysi birini|tanlardingiz:|kengmi yoki tor?|Izohda yozing!"];
const KEY=/(yura olmaydi|8,5 santimetr|bitta|Stefenson|ot aravaning|1435 millimetr|yarmidan ko‘pi|arava|Uistler|besh fut|Mish-mish|afsona|to‘xtaydi|boshqa vagonga|g‘ildiraklar|O‘zbekiston|kengmi|tor)/g;
const css=`.tg{position:absolute;transform:translate(-50%,-50%);font-weight:900;border-radius:30px;padding:10px 26px;white-space:nowrap;text-align:center;color:#14100a;box-shadow:0 8px 26px rgba(0,0,0,.5);font-size:46px;line-height:1.08}.tg small{display:block;font-size:25px;font-weight:800;opacity:.78}
#bosh{position:absolute;left:0;right:0;top:215px;text-align:center;font-weight:900;color:#fff;text-shadow:0 6px 26px rgba(0,0,0,.85),0 0 4px #000}
#xal{position:absolute;left:330px;top:250px;width:420px;height:420px}#xal b{position:absolute;inset:0;display:grid;place-items:center;font-size:120px;font-weight:900;color:#fff;text-shadow:0 4px 20px #000}#xal svg{position:absolute;inset:0;filter:drop-shadow(0 8px 20px rgba(0,0,0,.5))}
#yol{position:absolute;left:90px;right:90px;top:235px;height:250px;border-radius:34px;background:rgba(10,16,30,.66);border:3px solid rgba(255,255,255,.2);color:#fff;font-weight:900}#yol svg{position:absolute;inset:0;width:100%;height:100%}`;
const C35='#FFC83D',C20='#5ad0ff',CX='#ff9b7a';
export default async function(){
 const J=await fetch('audio/voice/relslar.tez.json').then(r=>r.json());const w=(l,i)=>J.lines[l].words[i][1]+VO;const LINES=J.lines.map((l,i)=>[l.words.map(q=>[q[0],q[1]+VO,q[2]+VO]),TEXT[i]]);
 await fonts();const G=await makeGlobe({night:true}),U=G.U;initStage();const st=document.createElement('style');st.textContent=css;document.head.append(st);
 const M=izlar(),A=arava(),Q=arava({qish:true}),C1=chol({stop:true}),C2=chol({tod:'oydin'}),C3=chol(),S=saraxs();
 const a1=w(0,7)-.1,a2=w(1,0)-.08,a3=w(2,0)-.1,a4=w(2,5)-.15,a5=w(3,0)-.1,a6=w(3,6)-.1,a7=w(4,0)-.1,a8=w(4,9)-.1,a9=w(5,0)-.1,b1=w(6,0)-.12,b2=w(6,8)+.1,b3=w(7,0)-.1,b4=w(8,0)-.12;
 const t35=w(2,10),t8=w(0,9),t55=w(3,4),t5=w(4,10),tAf=w(5,11);
 const hud=makeHud({lines:LINES,key:KEY,proj:G.proj,cta:['KENGMI YOKI TOR?','Izohda yozing 👇',w(8,4)-.1],banners:[[w(0,5)-.05,a1-.05,'YURA OLMAYDI','red'],[w(5,0),w(5,9)-.15,'MISH-MISH?',''],[tAf,b1-.1,'AFSONA','red'],[w(7,0)+.3,b4-.1,'O‘ZBEKISTON · 1520 MM','green']]});
 const tag=document.createElement('div');$('glab').append(tag);const at=(p,h,col,o,s=1,dx=0,dy=0)=>p&&p.vis&&o>0?`<div class=tg style="left:${Math.min(W-130,Math.max(130,p.x+dx))}px;top:${p.y+dy}px;opacity:${o};background:${col};transform:translate(-50%,-50%) scale(${s})">${h}</div>`:'';
 const pop=(t,a)=>1+.45*(1-ss((t-a)/.25));const line=(p,q,c,o,sw=9)=>`<g opacity="${o}" stroke="${c}" stroke-width="${sw}" stroke-linecap="round"><path d="M${p.x} ${p.y}L${q.x} ${q.y}"/><path d="M${p.x} ${p.y-26}v52M${q.x} ${q.y-26}v52"/></g>`;
 const bosh=hud.add('');bosh.id='bosh';const xal=hud.add('');xal.id='xal';xal.innerHTML='<svg viewBox="0 0 420 420"></svg><b></b>';const yol=hud.add('');yol.id='yol';
 const cam=(la,lo,al)=>({lat:la,lon:lo,alt:al,tilt:0,head:0});const shots=[{t:0,f:t=>cam(33,lerp(46,66,cl((t-a2)/3)),lerp(3.2,2.95,ss((t-a2)/3)))},{t:a5-.02,b:.01,f:t=>cam(34,lerp(20,-70,eio((t-a5)/2.9)),2.75)}];const PG={bk:.4,bt:.95,ex:1.12,warm:.03,vig:.55};
 const GA=[[50,8,'1435','Yevropa',C35],[57,72,'1520','Rossiya',C20],[41.5,64,'1520','O‘zbekiston',C20],[21,78,'1676','Hindiston',CX],[34,107,'1435','Xitoy',C35],[37,139,'1067','Yaponiya','#c9a0ff'],[-29,25,'1067','Janubiy Afrika','#c9a0ff']];
 const wipe=document.createElement('div');wipe.id='wipe';$('stage').after(wipe);
 const SC=[[0,t=>C1.render(t)],[a1,0],[a2,null],[a3,t=>A.poyezd(t-a3)],[a4,0],[a5,null],[a6,0],[a7,t=>Q.poyezd(t-a7)],[a8,0],[a9,t=>C2.render(t-a9)],[b1,t=>{const u=t-b1,m=w(6,4)-b1-.1;S.render(u<m?lerp(.15,1.6,u/m):lerp(3.3,5.75,(u-m)/(b2-b1-m)));}],[b2,0],[b3,t=>C3.render(4.0+(t-b3))],[b4,0]];
 function render(t){let i=SC.length-1;while(t<SC[i][0])i--;const [s0,f]=SC[i],glob=f===null,u=t-s0;let sv='',tg='';
  $('stage').style.display=glob?'none':'block';$('stage').style.opacity=1;const z=1+.05*(1-ss(u/.35));$('stage').style.transform=i&&!glob?`scale(${z})`:'';$('glab').style.transform='';$('globe').style.transform=glob?`scale(${z})`:'';
  const fl=i?Math.exp(-u*9)*.5:0;wipe.style.cssText=`display:${fl>.02?'block':'none'};left:0;margin:0;width:1080px;height:1920px;background:#fff;box-shadow:none;opacity:${fl}`;
  bosh.style.opacity=0;xal.style.display='none';yol.style.display='none';
  if(glob){const c=G.camAt(shots,t);U.uG.value=0;U.uMap.value=0;U.uT.value=t;const d=t>a5;U.uN.value=1;const sl=(c.lon+(d?-28:-20))*D2R;U.uS.value.set(Math.cos(sl)*.95,.3,-Math.sin(sl)*.95).normalize();G.frame(c);G.drawFx(PG,t);
   if(!d)GA.forEach(([la,lo,n,nm,col],k)=>{const a=s0+.25+k*.22;tg+=at(G.proj(la,lo),`${n}<small>${nm}</small>`,col,win(t,a,a3+.3,.2),pop(t,a)*.95);});
   else{const k=eio((t-t55+.75)/1.1)*.55,o=win(t,a5+.25,a6+.3,.25),R=170,L=2*Math.PI*R;xal.style.display='block';xal.style.opacity=o;xal.firstChild.innerHTML=`<circle cx="210" cy="210" r="${R}" fill="rgba(8,14,28,.55)" stroke="rgba(255,255,255,.25)" stroke-width="46"/><circle cx="210" cy="210" r="${R}" fill="none" stroke="${C35}" stroke-width="46" stroke-dasharray="${L*k} ${L}" transform="rotate(-90 210 210)"/>`;xal.lastChild.textContent='≈'+Math.round(k*100)+'%';
    tg+=`<div class=tg style="left:540px;top:740px;opacity:${o};background:${C35}">1435 mm<small>dunyo temir yo‘llarida</small></div>`;}}
  else if(f)f(t);
  if(s0==a1){const sw=eio((t-t8-.35)/.45),d=ss((u-.95)/.3),[p,E]=M.yetmas(u+.12,d,sw);tg+=at(p,sw<.5?'1520 mm':'1435 mm',sw<.5?C20:C35,d,1+.15*Math.sin(Math.PI*cl(sw)),0,118);
    const r=ss((t-t8-.5)/.25);if(r>0)for(const [x,y] of E)sv+=`<g opacity="${r}"><circle cx="${(x.x+y.x)/2}" cy="${y.y}" r="${62+6*Math.sin(t*9)}" fill="none" stroke="#FF5A4E" stroke-width="10"/></g>`;
    bosh.style.opacity=r;bosh.innerHTML=`<div style="font-size:54px">FARQI</div><div style="font-size:210px;line-height:1;color:#FF5A4E;transform:scale(${1.5-.5*r})">8,5 sm</div>`;}
  if(s0==a3){const o=win(t,s0+.25,a4,.25);bosh.style.opacity=o;bosh.innerHTML='<div style="font-size:60px">ANGLIYA</div><div style="font-size:150px;line-height:1;color:#FFC83D">1820-yillar</div>';}
  if(s0==a4){const [p,q]=A.arava(u,(t-w(2,8)+.1)/1.15),o=ss((t-t35+.1)/.25);if(o>0){const m={x:(p.x+q.x)/2,y:p.y,vis:true};sv+=line(p,q,C35,o,11);tg+=at(m,'1435 mm',C35,o,pop(t,t35),0,72);}}
  if(s0==a6){const R=A.yonma(u),o=ss((u-.25)/.2);for(const [p,q] of R){sv+=line(p,q,C35,o);tg+=at({x:(p.x+q.x)/2,y:p.y,vis:true},'1435',C35,o,pop(t,a6+.3)*.9,0,80);}}
  if(s0==a7){const o=win(t,s0+.15,a8,.25),k=ss((t-s0-.3)/2.4),x0=110,x1=790,x=lerp(x0,x1,k);yol.style.display='block';yol.style.opacity=o;yol.innerHTML=`<svg viewBox="0 0 900 250"><path d="M${x0} 95H${x1}" stroke="rgba(255,255,255,.3)" stroke-width="12" stroke-linecap="round" stroke-dasharray="2 24"/><path d="M${x0} 95H${x}" stroke="${C20}" stroke-width="14" stroke-linecap="round"/><circle cx="${x0}" cy="95" r="20" fill="#fff"/><circle cx="${x1}" cy="95" r="20" fill="${k>.97?C20:'#fff'}"/><circle cx="${x}" cy="95" r="15" fill="${C20}"/><text x="40" y="52" font-family="M" font-weight="900" font-size="38" fill="#fff">PETERBURG</text><text x="860" y="52" text-anchor="end" font-family="M" font-weight="900" font-size="38" fill="#fff">MOSKVA</text><text x="450" y="172" text-anchor="middle" font-family="M" font-weight="900" font-size="46" fill="#FFC83D" opacity="${ss((t-w(4,3))/.3)}">Jorj Uistler</text><text x="450" y="218" text-anchor="middle" font-family="M" font-weight="800" font-size="31" fill="#fff" opacity="${ss((t-w(4,3)-.15)/.3)}">AQSh muhandisi · 1842</text></svg>`;}
  if(s0==a8){const d=eio((t-t5+.3)/.45),p=M.olchov(u,d);tg+=at(p,'5 FUT<small>1524 mm</small>',C20,d,pop(t,t5)*1.15,0,130);}
  if(s0==b2){const k=cl(u/(b3-b2-.12)),[p]=M.almash(u,k);tg+=`<div class=tg style="left:${lerp(300,540,eio((k-.4)/.3))}px;top:300px;background:${k<.5?C20:C35};font-size:70px">${k<.5?'1520':'1435'} mm</div>`;}
  if(s0==b4){const [p,q]=M.ikki(u),a=w(8,4)-.1,b=w(8,6)-.1;tg+=at(p,'KENG<small>1520 mm</small>',C20,ss((u-.6)/.3),t>a&&t<a+.5?1+.25*Math.sin((t-a)*6.28):1,0,40)+at(q,'TOR<small>1435 mm</small>',C35,ss((u-1)/.3),t>b&&t<b+.5?1+.25*Math.sin((t-b)*6.28):1,0,110);}
  $('ov').innerHTML=sv;tag.innerHTML=tg;
  hud.frame(t,{on:0,km:0,day:1,borders:0,banTop:250});}
 return {dur:DUR,render};
}
