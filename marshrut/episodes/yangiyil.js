// "Yangi yil Yerga 26 soatda keladi": globusda Yangi yil chizig'i, Kiritimati va Beyker orollari, sana chizig'i, kalendar.
import {W,H,D2R,cl,ss,eio,lerp,win,$,fonts} from '../lib/util.js';
import {makeGlobe} from '../lib/globe.js';
import {initStage} from '../lib/kit3d.js';
import {makeHud} from '../lib/hud.js';
import {makeFireworks} from '../lib/mushak.js';
import {TOD} from '../lib/fx.js';
import {orol} from '../scenes/orol.js';
export const VO=.25,DUR=57.6;
export const TEXT=["Yangi yil kecha keldi|deb o‘ylaysizmi?|Yo‘q!|Oxirgi orolga u|bugun, soat 17:00 da#3|yetib bordi!",
"Hammasi|Tinch okeanidagi|Kiritimati orolidan|boshlangan.|Toshkentda hali|kunduzi soat 15:00 edi…#4|u yerda esa|yarim tun.",
"Keyin Yangi Zelandiya…|Sidney…|Tokio…|Va nihoyat,|Toshkent!",
"Tamommi?|Yo‘q!|London,|Nyu-York hali|kutayotgan edi.",
"Oxirgi bekat…|Beyker oroli.|U yerda odam yo‘q.|Yangi yilni faqat|qushlar kutib oladi.",
"Birinchi oroldan|oxirgisigacha…|26 soat!#3|Bir sutkadan ham ko‘p.",
"Nega?|1995-yili#7|Kiribati sana chizig‘ini|surib qo‘ydi.|Butun mamlakat|bitta kunda yashasin deb.",
"Yana bir davlat esa…|kalendaridan|butun bir kunni|o‘chirib tashlagan.|Bu haqda ertaga.",
"Siz Yangi yilni|qaysi shaharda|kutib oldingiz?|Izohda yozing!"];
const KEY=/(\d\d:\d\d|26 soat|1995-yili|Yo‘q|yo‘q|Kiritimati|Toshkent(?!da)|London|Nyu-York|Sidney|Tokio|Yangi Zelandiya|Beyker|bitta kunda|butun bir kunni|yarim tun|sana chizig‘ini)/g;
const SC=[['bayram',0,3.35,.1],['sokin',4.55,6.95,.6],['bayram',13.7,16.15,.15],['sokin',28.0,32.2,1.4]];const F=.45;
const KTM=[1.87,-157.4],BKR=[.19,-176.48],TOS=[41.31,69.28];
export default async function(){
 const J=await fetch('audio/voice/yangiyil.tez.json').then(r=>r.json());const w=(l,i)=>J.lines[l].words[i][1]+VO;
 const LINES=J.lines.map((l,i)=>[l.words.map(q=>[q[0],q[1]+VO,q[2]+VO]),TEXT[i]]);
 await fonts();const G=await makeGlobe({night:true}),{THREE,ll2v}=G,U=G.U;initStage();const S={bayram:orol('bayram'),sokin:orol('sokin')};
 const hud=makeHud({lines:LINES,key:KEY,banners:[[37.7,45.2,'NEGA 26 SOAT?','']],proj:G.proj,cta:['YANGI YILNI QAYERDA<br>KUTIB OLDINGIZ?','Izohda yozing 👇',w(8,2)]});
 // Toshkentda 31-dekabr 05:00 = 0 (UTC soat). Kiritimati yarim tuni 10, Beyker 36
 const tZ=w(2,1)+.1,tS=w(2,3),tT=w(2,4),tO=w(2,7),tL=w(3,2),tN=w(3,3),tB=w(4,2),t26=w(5,3),tR=w(5,0);
 const HK=[[0,36],[7.0,36],[8.5,10],[16.2,10],[tZ,11],[tZ+.4,11],[tS,13],[tS+.35,13],[tT,15],[tT+.35,15],[tO,19],[w(3,1)+.2,19],[tL,24],[tL+.2,24],[tN,29],[w(4,0)-.1,29],[tB,36],[tR-.1,36],[tR+.35,10],[t26,36],[99,36]];
 const hour=t=>{let i=0;while(i<HK.length-2&&t>HK[i+1][0])i++;const [a,x]=HK[i],[b,y]=HK[i+1];return lerp(x,y,(k=>k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2)(cl((t-a)/(b-a))));};
 // globusdagi mushaklar
 const LN=[[10,202],[11,172],[13,150],[15,138],[19,68],[24,-1],[29,-75],[36,-180]],lonOf=h=>{let i=0;while(i<LN.length-2&&h>LN[i+1][0])i++;return lerp(LN[i][1],LN[i+1][1],(h-LN[i][0])/(LN[i+1][0]-LN[i][0]));};
 const fw=makeFireworks(G.scene,{N:130,TR:8,px:2.7,gain:2.4});const cs=['#ffcf5a','#ff5a4a','#5ad0ff','#ffe9b0','#c98bff','#6dff9d'];let ci=0;
 const at=(ll,t,n,sc=1)=>{for(let i=0;i<n;i++){const a=i*2.4,d=n>1?1.3+i*.75:0,v=ll2v(ll[0]+Math.sin(a)*d*sc,ll[1]+Math.cos(a)*d*sc/Math.cos(ll[0]*D2R),1);fw.add(v.clone().multiplyScalar(1+.055*sc),v,t+i*.13,(.062+.018*(i%3))*sc,cs[ci++%6],.045*sc);}};
 at([-36.85,174.76],tZ,4,.9);at([-33.87,151.2],tS,5,.9);at([35.68,139.7],tT,5,.9);at(TOS,tO,9,1);at([51.5,-.1],tL,5,.9);at([40.7,-74],tN,5,.9);
 for(const [ll,h] of [[KTM,10],[[-36.85,174.76],11],[[-33.87,151.2],13],[[35.68,139.7],15],[[39.9,116.4],16],[TOS,19],[[55.75,37.6],21],[[51.5,-.1],24],[[-22.9,-43.2],27],[[40.7,-74],29],[[34,-118.2],32],[[21.3,-157.8],34]])at(ll,lerp(tR+.35,t26,(k=>k)((h-10)/26)),3,2.1);
 for(let i=0;i<14;i++)at([[41.3,69.3],[55.7,37.6],[28.6,77.2],[25.2,55.3],[41,29],[39.9,116.4],[30,31.2],[1.3,103.8]][i%8],w(8,0)+i*.38,2,1.9);fw.done();
 const sweepCam=(la,lo,al,ti=0)=>({lat:la,lon:lo,alt:al,tilt:ti,head:0});
 const shots=[{t:0,f:t=>sweepCam(4,-172,lerp(3.2,.9,eio((t-3)/1.5)))},
  {t:7.0,b:1.7,f:t=>sweepCam(lerp(6,3,ss((t-8.6)/3)),-160,lerp(2.6,.75,eio((t-9.2)/3.6)))},
  {t:15.6,b:.01,f:t=>sweepCam(-46,172,1.7)},{t:tZ+.45,b:.85,f:t=>sweepCam(-28,150,1.6)},{t:tS+.42,b:.75,f:t=>sweepCam(30,138,1.6)},{t:tT+.35,b:tO-tT-.25,f:t=>sweepCam(36,68,lerp(1.5,1.05,ss((t-tO)/1.2)))},
  {t:w(3,0)+.1,b:1.7,f:t=>sweepCam(44,2,1.7)},{t:tL+.35,b:.7,f:t=>sweepCam(38,-68,1.7)},{t:w(4,0)-.15,b:1.5,f:t=>sweepCam(4,-172,lerp(2.2,.8,eio((t-26.4)/1.8)))},
  {t:31.6,b:.01,f:t=>{const h=hour(t);return sweepCam(14,lonOf(h)-14,4.3);}},
  {t:t26+.9,b:1.6,f:t=>sweepCam(-3,-171,lerp(2.05,1.9,ss((t-38)/7)))},{t:w(8,0)-.4,b:.01,f:t=>sweepCam(30,60+(t-51)*2.2,2.7)}];
 hud.labels([[...BKR,'Beyker oroli',3.5,5,'city'],[...KTM,'Kiritimati',9.6,14,'city'],[21.3,-157.8,'Gavayi',9.8,13.6,'cty'],
  [-36,171,'Yangi Zelandiya',tZ-.1,tS+.3,'big'],[-33.87,151.2,'Sidney',tS-.1,tT+.2,'big'],[35.68,139.7,'Tokio',tT-.1,tO-.6,'big'],[...TOS,'Toshkent',tO-.15,w(3,1)+.3,'big'],[51.5,-.1,'London',tL-.4,tN+.2,'big'],[40.7,-74,'Nyu-York',tN-.35,w(4,0),'big'],
  [...BKR,'Beyker oroli',tB-.5,28.6,'city'],[1.42,173,'Tarava',38.6,45.2,'city'],[...KTM,'Kiritimati',38.6,45.2,'city'],[27,-157.8,'Gavayi',38.6,45.2,'cty']]);
 // soat
 const ck=hud.add('');ck.id='soat';const st=document.createElement('style');st.textContent=`#soat{position:absolute;left:0;right:0;top:130px;text-align:center;color:#fff;text-shadow:0 4px 16px rgba(0,0,0,.9)}#soat .a{display:inline-block;background:rgba(6,10,24,.62);border-radius:30px;padding:4px 14px 4px 24px;margin-bottom:4px;font-weight:800;font-size:34px;letter-spacing:8px;color:#FFC83D}#soat .b{font-weight:900;font-size:132px;line-height:1.05;font-variant-numeric:tabular-nums}#soat .c{display:inline-block;font-weight:800;font-size:34px;padding:6px 26px;border-radius:40px;background:rgba(0,0,0,.5);border:2px solid rgba(255,255,255,.25)}#soat .c.y{background:#FFC83D;color:#1a1200;border-color:#FFC83D}
 #kal{position:absolute;left:150px;width:780px;top:470px;border-radius:36px;overflow:hidden;background:#fbf7ee;box-shadow:0 40px 120px rgba(0,0,0,.7);transform-origin:50% 0}#kal .h{background:#d8322a;color:#fff;font-weight:900;font-size:64px;letter-spacing:10px;text-align:center;padding:30px 0}#kal .g{display:grid;grid-template-columns:repeat(4,1fr);gap:18px;padding:40px 36px 60px}#kal .d{position:relative;height:210px;border-radius:22px;background:#efe7d6;display:grid;place-items:center;font-weight:900;font-size:104px;color:#2b2622}#kal .e{color:#d8322a}#nomi{position:absolute;left:0;right:0;top:300px;text-align:center;font-weight:900;font-size:84px;color:#fff;text-shadow:0 4px 18px #000}
 #kat{position:absolute;left:0;right:0;text-align:center;font-weight:900;color:#FFC83D;text-shadow:0 0 60px rgba(255,170,40,.7),0 6px 24px #000}`;document.head.append(st);
 const kal=hud.add('');kal.id='kal';kal.innerHTML='<div class=h>DEKABR</div><div class=g><div class=d>28</div><div class=d>29</div><div class=d id=x30><span>30</span><svg width="180" height="210" style="position:absolute;inset:0"></svg></div><div class="d e">31</div></div>';const nomi=hud.add('');nomi.id='nomi';nomi.textContent='? ? ?';
 const kat=hud.add('');kat.id='kat';const wipe=document.createElement('div');wipe.id='wipe';$('stage').after(wipe);
 const tK=w(6,11),tK2=w(6,15);  // "surib", "BITTA"
 const DL=k=>[[74,180],[48,180],[5,180],[-1.4,180],[-1.4,lerp(180,191,k)],[-1.4,lerp(180,198.6,k)],[5.6,lerp(180,198.6,k)],[5.6,lerp(180,210,k)],[-13,lerp(180,210,k)],[-13,lerp(183,187.5,k)],[-15,187.5],[-45,187.5],[-51,180],[-74,180]];
 const line=k=>{const P=DL(k);let d='',pen=false;for(let i=0;i<P.length-1;i++)for(let j=0;j<=12;j++){const p=G.proj(lerp(P[i][0],P[i+1][0],j/12),lerp(P[i][1],P[i+1][1],j/12),1.002);if(!p.vis){pen=false;continue;}d+=(pen?'L':'M')+p.x.toFixed(1)+' '+p.y.toFixed(1);pen=true;}return d;};
 const fmt=h=>{const m=Math.round(h*60)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');};
 const PG={bk:.5,bt:.85,ex:1.18,warm:.03,vig:.55};
 function render(t){const cur=SC.find(q=>t>=q[1]&&t<q[2]),kin=cur&&cur[1]>0?cl((t-cur[1])/F):1,kout=cur?cl((t-cur[2]+F)/F):0;const e=x=>x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2,xi=e(kin)*W,xo=e(kout)*W;
  $('stage').style.display=cur?'block':'none';$('stage').style.opacity=1;$('stage').style.clipPath=`inset(0 ${W-xi}px 0 ${xo}px)`;const wx=kin<1?xi:kout>0?xo:-1;wipe.style.display=wx>=0?'block':'none';wipe.style.left=wx+'px';
  const near=SC.find(q=>t>q[1]-.3&&t<q[1]+F&&q[1]>0);$('glab').style.opacity=cur?0:near?1-ss((t-near[1]+.3)/.3):1;
  if(cur)S[cur[0]].render(t-cur[1]+cur[3]);
  const h=hour(t),dl=win(t,t26+1.6,45.5,.8),kl=win(t,w(7,0)-.1,w(8,0)-.35,.35);
  if(!cur||kin<1||kout>0){const c=G.camAt(shots,t);const ut=t>45?19.3:h,slon=(12-ut)*15*D2R,dec=-23*D2R;U.uS.value.set(Math.cos(dec)*Math.cos(slon),Math.sin(dec),-Math.cos(dec)*Math.sin(slon));U.uN.value=1-dl*.92;U.uL.value=lonOf(h);U.uG.value=(t>8.7||t<7?1:ss((t-8)/.6))*(1-dl)*(t<7?.55:1)*(t>45?.35:1);U.uT.value=t;G.frame(c);U.uMap.value=0;fw.set(t);G.drawFx(PG,t);}
  // sana chizig'i va Kiribati orollari
  let sv='';if(dl>0){const k=eio((t-tK)/1.1),d=line(k);sv+=`<g opacity="${dl}"><path d="${d}" fill="none" stroke="#ff3b30" stroke-width="26" opacity=".25" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#ff5a4e" stroke-width="9" stroke-dasharray="26 14" stroke-linejoin="round"/>`;
   const b=t>tK2?1+.18*Math.sin((t-tK2)*9)*Math.exp(-(t-tK2)*1.5):1;for(const [a,o,g] of [[1.42,173,0],[-.4,174.5,0],[3.1,172.8,0],[-2.8,-171.7,1],[-4.5,-172.2,1],[1.87,-157.4,1],[3.9,-159.3,1],[-11.4,-151.8,1],[-10,-150.2,1]]){const p=G.proj(a,o);if(!p.vis)continue;const same=g&&k<.6;sv+=`<circle cx="${p.x}" cy="${p.y}" r="${15*b}" fill="${same?'#5ad0ff':'#FFC83D'}" stroke="#fff" stroke-width="4"/>`;}sv+='</g>';}
  $('ov').innerHTML=sv;
  const dt=(la,lo,txt,col,o)=>{const p=G.proj(la,lo);return o>0&&p.vis?`<div style="position:absolute;left:${p.x}px;top:${p.y}px;transform:translate(-50%,-50%);opacity:${o};background:${col};color:#14100a;font-weight:900;font-size:40px;padding:10px 26px;border-radius:44px;white-space:nowrap;box-shadow:0 8px 26px rgba(0,0,0,.5)">${txt}</div>`:'';};
  if(dl>0){const k=eio((t-tK)/1.1);tag.innerHTML=dt(12.5,171.5,'1-YANVAR','#FFC83D',dl)+dt(12.5,-158,k<.5?'31-DEKABR':'1-YANVAR',k<.5?'#5ad0ff':'#FFC83D',dl);}else tag.innerHTML='';
  // soat
  const so=Math.max(win(t,3.5,16.9,.3),win(t,16.6,32.2,.3))*(t>32.2?0:1);ck.style.opacity=so;const T=h+5;ck.innerHTML=`<div class=a>TOSHKENT VAQTI</div><br><div class=b>${fmt(T%24)}</div><div class="c ${T>=24?'y':''}">${T>=24?'1-YANVAR':'31-DEKABR'}</div>`;
  // hook
  const h1=t<3.2?Math.min(1,win(t,-1,3.2,.25)):0;$('hook').style.opacity=h1;$('hook').innerHTML=h1>0?(t<w(0,6)-.05?'<span style="color:#fff;font-size:96px">YANGI YIL<br>KECHA KELDI?</span>':`<span style="display:inline-block;color:#FF5A4E;font-size:230px;transform:scale(${1+.5*(1-ss((t-w(0,6)+.05)/.18))})">YO‘Q!</span>`):'';
  // 26 soat
  const ko=win(t,tR+.3,t26+1.7,.3),hit=t>=t26;kat.style.opacity=ko;if(ko>0){kat.style.top='150px';kat.style.fontSize='250px';kat.style.lineHeight='1';kat.innerHTML=`${Math.floor(h-10+.02)}<div style="font-size:88px;color:#fff">SOAT</div>`;kat.style.transform=`scale(${hit?1+.22*Math.exp(-(t-t26)*5):1})`;}
  // kalendar
  kal.style.display=nomi.style.display=kl>0?'block':'none';$('globe').style.filter=kl>0?`brightness(${1-.62*kl})`:'';if(kl>0){kal.style.opacity=nomi.style.opacity=kl;kal.style.transform=`translateY(${(1-kl)*60}px) rotate(${Math.sin(t*1.3)*.8}deg)`;const tx=w(7,8),k=ss((t-tx)/.35),fl=ss((t-tx-.75)/.7);const x=$('x30');x.querySelector('svg').innerHTML=`<path d="M28 178 L${28+124*k} ${178-146*k}" stroke="#d8322a" stroke-width="20" stroke-linecap="round" opacity="${k>0?1:0}"/><path d="M28 32 L${28+124*ss((t-tx-.2)/.3)} ${32+146*ss((t-tx-.2)/.3)}" stroke="#d8322a" stroke-width="20" stroke-linecap="round" opacity="${t>tx+.2?1:0}"/>`;x.style.transform=`translateY(${fl*fl*900}px) rotate(${fl*38}deg)`;x.style.opacity=1-ss((fl-.6)/.4);x.style.zIndex=3;}
  hud.frame(t,{on:0,km:0,day:1,borders:0,banTop:170});}
 const tag=document.createElement('div');$('glab').append(tag);
 return {dur:DUR,render};
}
