// "Bir kuni yo'qolgan davlat": Samoa 2011-yil 30-dekabrni o'tkazib yuborgan, 1892-yil 4-iyulni esa ikki marta yashagan.
import {W,H,D2R,cl,ss,eio,lerp,win,$,fonts} from '../lib/util.js';
import {makeGlobe} from '../lib/globe.js';
import {initStage} from '../lib/kit3d.js';
import {makeHud} from '../lib/hud.js';
import {apia} from '../scenes/apia.js';
export const VO=.25,DUR=54;
export const TEXT=["2011-yil,#5|30-dekabr.#2|Bu kuni Samoada|hech kim tug‘ilmagan.|Hech kim|ishga bormagan.",
"Nega?|Chunki u yerda|bunday kun…|bo‘lmagan!",
"Payshanba oqshomi|odamlar soat minorasi|oldiga yig‘ildi.|Yarim tun…|va birdan shanba!",
"Juma qayoqqa ketdi?|Uni savdo uchun|o‘chirishdi.",
"Samoa asosan|Avstraliya va|Yangi Zelandiya bilan|savdo qiladi.|Lekin Samoada|juma bo‘lsa,|u yerda allaqachon|shanba, dam olish kuni.",
"Shunda mamlakat|sana chizig‘ining|narigi tomoniga|sakradi!",
"Eng qizig‘i,|bu birinchi marta emas!|1892-yili#7|Amerika bilan savdo uchun|aksincha qilishgan:|4-iyul#2|ikki marta kelgan.",
"Bir kunni|ikki marta yashashdi…|keyin bir kunni|qaytarib berishdi.",
"Siz qaysi kunni|kalendardan|o‘chirardingiz?|Izohda yozing!"];
const KEY=/(2011-yil|30-dekabr|1892-yili|4-iyul|hech kim|Hech kim|bo‘lmagan|shanba|Juma|juma|savdo|sakradi|ikki marta|Samoada|Samoa|Avstraliya|Yangi Zelandiya|Amerika)/g;
const SAM=[-13.8,-172],NZ=[-36.85,174.76],AU=[-33.87,151.2],US=[37.8,-122.4];
const css=`.kv{position:absolute;border-radius:34px;overflow:hidden;background:#fbf7ee;box-shadow:0 40px 110px rgba(0,0,0,.65);text-align:center;transform-origin:50% 50%}.kv .h{background:#d8322a;color:#fff;font-weight:900;font-size:50px;letter-spacing:8px;padding:20px 0}.kv .n{font-weight:900;font-size:250px;line-height:1.05;color:#2b2622}.kv .w{font-weight:800;font-size:44px;letter-spacing:3px;color:#7a6f62;padding-bottom:26px}.kv.old{background:#e9d8b4}.kv.old .h{background:#7b4a2a}.kv.old .n{color:#3c2716}.kv.old .w{color:#7b5a3a}
.tg{position:absolute;transform:translate(-50%,-50%);font-weight:900;border-radius:44px;padding:12px 28px;white-space:nowrap;text-align:center;color:#14100a;box-shadow:0 8px 26px rgba(0,0,0,.5);font-size:40px;line-height:1.1}.tg small{display:block;font-size:26px;font-weight:800;opacity:.75}
#cnt{position:absolute;left:0;right:0;top:250px;display:flex;flex-direction:column;gap:26px;align-items:center}#cnt div{font-weight:900;font-size:58px;color:#fff;background:rgba(6,10,24,.66);border:3px solid rgba(255,255,255,.2);border-radius:26px;padding:16px 36px}#cnt b{color:#FF5A4E;font-size:84px;margin-right:16px;vertical-align:-8px}
#hafta{position:absolute;left:60px;right:60px;top:640px;display:grid;grid-template-columns:repeat(4,1fr);gap:20px}#hafta div{position:relative;height:170px;border-radius:26px;background:rgba(251,247,238,.96);display:grid;place-items:center;font-weight:900;font-size:46px;color:#2b2622;box-shadow:0 16px 40px rgba(0,0,0,.45)}#hafta div.e{color:#d8322a}#hafta svg,.kv svg{position:absolute;inset:0;width:100%;height:100%}
#tar{position:absolute;left:0;right:0;top:300px;text-align:center;font-weight:900;color:#fff;text-shadow:0 6px 24px #000}`;
export default async function(){
 const J=await fetch('audio/voice/samoa.tez.json').then(r=>r.json());const w=(l,i)=>J.lines[l].words[i][1]+VO;const LINES=J.lines.map((l,i)=>[l.words.map(q=>[q[0],q[1]+VO,q[2]+VO]),TEXT[i]]);
 await fonts();const G=await makeGlobe({night:true}),U=G.U;initStage();const S={bosh:apia('bosh'),olomon:apia('olomon')};const st=document.createElement('style');st.textContent=css;document.head.append(st);
 const tB=w(1,6),t3=w(2,0),tY=w(2,7),tX=w(2,11),tJ=w(3,0),tO=w(3,5),t4=w(4,0),tL=w(4,9),tD=w(4,14),tS=w(5,6),t6=w(6,0),tP=w(6,6),tF=w(6,18),tI=w(6,20),t7=w(7,0),tK=w(7,5),t8=w(8,0);
 const SC=[['bosh',0,w(1,0)+.55],['olomon',t3-.45,tJ+.3]];const F=.45;
 const hud=makeHud({lines:LINES,key:KEY,banners:[],proj:G.proj,cta:['QAYSI KUNNI<br>O‘CHIRARDINGIZ?','Izohda yozing 👇',t8+.5]});
 hud.labels([[-25,152,'Avstraliya',t4+.8,tS-2.4,'big'],[-46,172,'Yangi Zelandiya',t4+1.6,tS-2.4,'big'],[-10.5,-172,'Samoa',t4+.05,tS-2.4,'big'],[42,-119,'Amerika',tP+1.6,t7,'big'],[-20,-170,'Samoa',tP-.2,t7,'big']]);
 const rAU=G.ribbon(G.mkPath([SAM,[-25,170],AU].map(([a,o])=>[a,o<0?o+360:o]),2),'#FFC83D'),rNZ=G.ribbon(G.mkPath([[-13.8,188],NZ],2),'#FFC83D'),pU=G.mkPath([SAM,[12,-150],US],2),rUS=G.ribbon(pU,'#ffe0a0'),ship=G.mkShip();
 const cam=(la,lo,al,ti=0)=>({lat:la,lon:lo,alt:al,tilt:ti,head:0});
 const shots=[{t:0,f:t=>cam(-13.8,-172,lerp(2.4,1.7,ss((t-tJ)/4)))},{t:t4-.3,b:1.3,f:t=>cam(-31,172,lerp(2.15,2.0,ss((t-t4)/8)))},{t:tS-2.9,b:1.6,f:t=>cam(-13.75,-171.75,lerp(.135,.125,ss((t-tS)/2)))},{t:t6+.1,b:1.9,f:t=>cam(-3,-149,lerp(2.75,2.6,ss((t-tP)/5)))},{t:t8-.4,b:.01,f:t=>cam(-14,-172+(t-t8)*2,2.6)}];
 const IS=[['Savayi',[[-13.50,-172.78],[-13.46,-172.62],[-13.47,-172.45],[-13.55,-172.25],[-13.66,-172.18],[-13.78,-172.28],[-13.81,-172.45],[-13.76,-172.62],[-13.63,-172.76]]],['Upolu',[[-13.82,-172.07],[-13.78,-171.92],[-13.80,-171.74],[-13.86,-171.58],[-13.93,-171.43],[-14.02,-171.44],[-14.05,-171.60],[-14.02,-171.78],[-13.95,-171.93],[-13.88,-172.05]]],['Tutuila',[[-14.33,-170.85],[-14.27,-170.76],[-14.24,-170.62],[-14.27,-170.56],[-14.31,-170.66],[-14.37,-170.78]]]];
 const blob=P=>{const q=P.map(([a,o])=>G.proj(a,o,1.0005));if(q.some(p=>!p.vis))return '';let d='';for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length];d+=(i?'Q':'M'+((q.at(-1).x+a.x)/2).toFixed(1)+' '+((q.at(-1).y+a.y)/2).toFixed(1)+'Q')+a.x.toFixed(1)+' '+a.y.toFixed(1)+' '+((a.x+b.x)/2).toFixed(1)+' '+((a.y+b.y)/2).toFixed(1);}return d+'Z';};
 const tag=document.createElement('div');$('glab').append(tag);const T=(la,lo,h,col,o,s=1)=>{const p=G.proj(la,lo);return o>0&&p.vis?`<div class=tg style="left:${p.x}px;top:${p.y}px;opacity:${o};background:${col};transform:translate(-50%,-50%) scale(${s})">${h}</div>`:'';};
 const ln=(P,o,sw=9)=>{let d='',pen=false;for(let i=0;i<P.length-1;i++)for(let j=0;j<=14;j++){const p=G.proj(lerp(P[i][0],P[i+1][0],j/14),lerp(P[i][1],P[i+1][1],j/14),1.0008);if(!p.vis){pen=false;continue;}d+=(pen?'L':'M')+p.x.toFixed(1)+' '+p.y.toFixed(1);pen=true;}return `<g opacity="${o}" fill="none" stroke-linejoin="round"><path d="${d}" stroke="#ff3b30" stroke-width="${sw*3}" opacity=".25"/><path d="${d}" stroke="#ff5a4e" stroke-width="${sw}" stroke-dasharray="28 15"/></g>`;};
 // sana chizig'i (sxema): k=0 Samoaning g'arbida (AQSh bilan bir kun), k=1 sharqida
 const DL=k=>[[-11,187.1],[-12.6,187.1],[-13.1,lerp(187.1,189.05,k)],[-14.6,lerp(187.1,189.05,k)],[-15.2,187.1],[-19,187.1]];
 const page=(c='')=>{const d=hud.add('kv '+c);return d;};const K=[page(),page(),page()],O=[page('old'),page('old')];const fill=(d,h,n,wd)=>{d.innerHTML=`<div class=h>${h}</div><div class=n>${n}</div><div class=w>${wd}</div>`;};
 const box=(d,x,y,s,r=0,o=1)=>{d.style.display=o>0?'block':'none';d.style.width='420px';d.style.left='330px';d.style.top='700px';d.style.opacity=o;d.style.transform=`translate(${x}px,${y}px) rotate(${r}deg) scale(${s})`;};
 fill(K[0],'DEKABR',29,'PAYSHANBA');fill(K[1],'DEKABR',30,'JUMA');fill(K[2],'DEKABR',31,'SHANBA');for(const o of O)fill(o,'IYUL',4,'DUSHANBA');
 // 30-sahifa maydalanib uchadi: 7x9 parcha
 const NX=7,NY=9,sh=[];let q=31;const r=()=>(q=(q*16807)%2147483647)/2147483647;const crumb=hud.add('');crumb.style.cssText='position:absolute;left:330px;top:700px;width:420px;height:440px;display:none';for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const e=K[1].cloneNode(true);e.style.cssText=`display:block;width:420px;left:0;top:0;border-radius:0;box-shadow:none;clip-path:inset(${j/NY*100}% ${100-(i+1)/NX*100}% ${100-(j+1)/NY*100}% ${i/NX*100}%);transform-origin:${(i+.5)/NX*100}% ${(j+.5)/NY*100}%`;crumb.append(e);sh.push([e,(i-3)*70+(r()-.5)*260,-120-r()*420,(r()-.5)*720,r()*.35,j/NY]);}
 const cnt=hud.add('');cnt.id='cnt';cnt.innerHTML='<div><b>0</b>ta tug‘ilgan</div><div><b>0</b>ta ishga borgan</div>';const tar=hud.add('');tar.id='tar';const haf=hud.add('');haf.id='hafta';const DAYS=['DU','SE','CHO','PAY','JU','SHA','YAK','?'];haf.innerHTML=DAYS.map((d,i)=>`<div class="${i==6?'e':''}">${d}<svg viewBox="0 0 100 100" preserveAspectRatio="none"></svg></div>`).join('');
 const wipe=document.createElement('div');wipe.id='wipe';$('stage').after(wipe);const PG={bk:.45,bt:.9,ex:1.15,warm:.03,vig:.55};
 function render(t){const cur=SC.find(q=>t>=q[1]&&t<q[2]),kin=cur&&cur[1]>0?cl((t-cur[1])/F):1,kout=cur?cl((t-cur[2]+F)/F):0;const e=x=>x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2,xi=e(kin)*W,xo=e(kout)*W;
  $('stage').style.display=cur?'block':'none';$('stage').style.opacity=1;$('stage').style.clipPath=`inset(0 ${W-xi}px 0 ${xo}px)`;const wx=kin<1?xi:kout>0?xo:-1;wipe.style.display=wx>=0?'block':'none';wipe.style.left=wx+'px';$('glab').style.opacity=cur?0:1;
  if(cur){if(cur[0]=='bosh')S.bosh.render(t,12+t*2.2,0,ss(t/8));else{const k=cl((t-tY-.1)/(tX-tY-.25));const h=t<tY?11.72+.04*(t-t3)/3.4:lerp(11.77,12,ss(k));S.olomon.render(20+t-tX,h,ss((t-tX)/.25),ss((t-tY)/1.3));}}
  const old=win(t,t6+1.2,t8-.35,.6),k11=eio((t-tS+.25)/.5);
  if(!cur||kin<1||kout>0){const c=G.camAt(shots,t);U.uN.value=t>t8-.45?1:0;U.uG.value=0;const sl=(t>t8-.45?172:-172)*D2R*1;U.uS.value.set(Math.cos(t>t8-.45?8*D2R:172*D2R),0,t>t8-.45?0:.14).normalize();U.uT.value=t;G.frame(c);U.uMap.value=0;
   const f1=ss((t-w(4,2))/1),f2=ss((t-w(4,4))/1),fo=1-ss((t-tS+3)/.5);for(const [R,f] of [[rAU,f1*fo],[rNZ,f2*fo]]){R.uniforms.prog.value=f;R.uniforms.w.value=.0055;R.uniforms.op.value=t<tS-2.4&&t>t4?1:0;}
   const u=ss((t-tP-1.2)/2.6);rUS.uniforms.prog.value=u;rUS.uniforms.w.value=.006;rUS.uniforms.op.value=old>0?1:0;ship.visible=old>0&&u>0&&t<t7+1;if(ship.visible){const A=G.at(pU,pU.L*Math.max(.02,u));G.place(ship,A.p,A.t,.26);}G.drawFx(PG,t);}
  $('globe').style.filter=old>0?`brightness(${1+.22*old}) sepia(${old*.8})`:'';
  let sv='',tg='';const near=win(t,tS-1.9,t6+.7,.4);
  if(near>0){const jump=1+.22*Math.sin(cl((t-tS)/.45)*Math.PI);sv+=`<g opacity="${near}">`;IS.forEach(([n,P],i)=>{const d=blob(P);if(d)sv+=`<path d="${d}" fill="#7fd9e8" opacity=".35" stroke="#7fd9e8" stroke-width="34" stroke-linejoin="round"/><path d="${d}" fill="${i<2?'#5fae4f':'#7c9a6a'}" stroke="#f3e2b0" stroke-width="7" stroke-linejoin="round"/>`;});sv+='</g>'+ln(DL(k11),near,11);
   tg+=T(-13.30,-172.05,k11<.5?'SAMOA<small>JUMA · 30</small>':'SAMOA<small>SHANBA · 31</small>',k11<.5?'#5ad0ff':'#FFC83D',near,jump)+T(-14.62,-170.95,'AMERIKA SAMOASI<small>JUMA · 30</small>','#5ad0ff',near*ss((t-tS-.5)/.4));}
  const d4=win(t,tL,tS-2.5,.3);if(d4>0){tg+=T(-2,-169.5,'JUMA<small>ish kuni</small>','#5ad0ff',d4)+T(-20,158,'SHANBA<small>dam olish kuni</small>','#FFC83D',win(t,tD-.6,tS-2.5,.3));sv+=ln([[10,185],[-15,185],[-44,185],[-51,180]],d4,8);}
  $('ov').innerHTML=sv;tag.innerHTML=tg;
  // boshlanish: bo'lmagan kun
  const h1=t<w(0,7)-.05?Math.min(1,win(t,-1,w(0,7)-.05,.2)):0;tar.style.opacity=Math.max(h1,win(t,tP,tF,.3));tar.innerHTML=h1>0?'<div style="font-size:84px">BU KUN</div><div style="font-size:150px;color:#FF5A4E;line-height:1.05">BO‘LMAGAN</div><div style="font-size:64px;margin-top:10px">30.12.2011 · SAMOA</div>':'<div style="font-size:190px;color:#ffe0a0">1892</div>';tar.style.top=h1>0?'250px':'100px';
  const c0=win(t,w(0,7),w(1,0)+.4,.25);cnt.style.display=c0>0?'flex':'none';cnt.style.opacity=c0;[...cnt.children].forEach((d,i)=>{const a=ss((t-(i?w(0,13):w(0,10))+.15)/.25);d.style.opacity=a;d.style.transform=`scale(${1.5-.5*a})`;});
  // sahifalar
  const p1=win(t,w(1,1)-.1,t3-.1,.3),p2=win(t,tX-.35,tJ+.1,.2),p3=win(t,tJ+.25,t4+.1,.3),br=cl((t-tB)/1.5);for(const d of K){d.style.display='none';}crumb.style.display='none';
  const boom=(b,s,x,y,o)=>{crumb.style.display=o>0?'block':'none';crumb.style.opacity=o;crumb.style.transform=`translate(${x}px,${y}px) scale(${s})`;for(const [el,dx,dy,rot,dl,jy] of sh){const k=cl((b-dl*.25-(1-jy)*.12)/.75);el.style.transform=`translate(${dx*k}px,${dy*k+900*k*k}px) rotate(${rot*k}deg)`;el.style.opacity=1-ss((k-.55)/.45);}};
  if(p1>0){box(K[0],-345,-60,.72,-3,p1);box(K[2],345,-60,.72,3,p1);if(t<tB)box(K[1],0,-60+Math.sin(t*40)*4*ss((t-tB+.6)/.5),.9+.12*ss((t-tB+.9)/.8),Math.sin(t*46)*1.2*ss((t-tB+.6)/.5),p1);else boom(br,1.02,0,-60,p1);}
  else if(p2>0){const f=eio((t-tX+.12)/.35);if(f<.5){box(K[0],0,-450,.8*Math.cos(f*Math.PI),0,p2);}else box(K[2],0,-450,.8*(1+.25*Math.exp(-(t-tX)*5)),0,p2);}
  else if(p3>0){const a=ss((t-tO)/.35),f=ss((t-tO-.55)/.9);box(K[1],f*f*700,-160-f*300,.95-f*.5,Math.sin(t*1.6)*2+f*60,p3*(1-ss((f-.7)/.3)));K[1].querySelector('svg')?.remove();if(a>0){const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 420 440');s.innerHTML=`<g transform="translate(210 250) rotate(-16) scale(${2.2-1.2*a})" opacity="${a}"><rect x="-165" y="-52" width="330" height="104" rx="16" fill="rgba(251,247,238,.85)" stroke="#d8322a" stroke-width="12"/><text y="27" text-anchor="middle" font-family="M" font-weight="900" font-size="72" fill="#d8322a">SAVDO</text></g>`;K[1].append(s);}}
  // 1892: ikki marta 4-iyul; keyin hisob-kitob
  const o1=win(t,tF-.15,t7+.1,.25),o2=win(t,t7,t8-.3,.3);O.forEach(d=>d.style.display='none');if(o1>0){const s=eio((t-tI+.1)/.45);box(O[0],-225*s,-190,.9,-4*s,o1);if(s>0)box(O[1],225*s,-190,.9*(1+.18*Math.sin(cl((t-tI)/.4)*Math.PI)),4*s,o1);}
  if(o2>0){box(O[1],-225,-170,.86,-3,o2);const s=ss((t-tK)/.35);if(s>0){box(K[1],225,-170,.86*(1.3-.3*s),3,o2*s);K[1].querySelector('svg')?.remove();}}
  let ex=$('hisob');if(!ex){ex=hud.add('');ex.id='hisob';ex.style.cssText='position:absolute;left:0;right:0;top:390px;font-weight:900;text-align:center;color:#fff;text-shadow:0 5px 20px #000';}ex.style.opacity=o2;ex.style.display=o2>0?'block':'none';if(o2>0){const a=ss((t-t7-.5)/.3),b=ss((t-tK-.2)/.3),z=ss((t-w(7,8)-.1)/.3);ex.innerHTML=`<div style="position:absolute;left:105px;width:420px;opacity:${a};font-size:96px;color:#6dff9d">+1 KUN</div><div style="position:absolute;left:555px;width:420px;opacity:${b};font-size:96px;color:#FF5A4E">−1 KUN</div><div style="position:absolute;left:0;right:0;top:-170px;opacity:${z};font-size:130px;color:#FFC83D;transform:scale(${1.5-.5*z})">= 0</div>`;}
  // yakun: hafta kunlari
  const hf=ss((t-t8-.7)/.4);haf.style.display=hf>0?'grid':'none';haf.style.opacity=hf;if(hf>0){const c=(t-t8-1.0)/.74,i=Math.floor(c),u=c-i;[...haf.children].forEach((d,j)=>{const on=c>0&&j==[0,4,2,6,1,5,3][i%7];d.style.transform=on?`scale(${1+.08*Math.sin(Math.min(1,u*2)*Math.PI)})`:'';d.firstElementChild.innerHTML=on?`<path d="M18 80 L${18+64*ss(u*4)} ${80-60*ss(u*4)}${u>.26?`M18 20 L${18+64*ss(u*4-1)} ${20+60*ss(u*4-1)}`:''}" stroke="#d8322a" stroke-width="9" stroke-linecap="round" fill="none"/>`:'';});}
  hud.frame(t,{on:0,km:0,day:1,borders:0,banTop:240});}
 return {dur:DUR,render};
}
