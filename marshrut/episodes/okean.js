// "Toshkentdan okeangacha" v4: 64 soniyalik marshrut videosi, Akmal ovozi bilan. Hamma ma'lumot shu faylda; chizish lib/ va scenes/ da.
import {W,H,D2R,cl,ss,eio,lerp,win,$,fonts} from '../lib/util.js';
import {makeGlobe} from '../lib/globe.js';
import {initStage} from '../lib/kit3d.js';
import {makeHud} from '../lib/hud.js';
export const TOTAL_KM=2673,VO=.25;   // VO: ovoz shu soniyadan boshlanadi (okean.audio.json bilan bir xil)
// Pastdagi hamma vaqtlar 64 soniyalik "reja" bo'yicha; okean.warp.json ularni haqiqiy ovoz vaqtiga cho'zadi (audio/warp.py).
// ---- subtitr: ovoz qatorlari bilan bir xil tartibda, "bo'lak|bo'lak"; #n = ovozda nechta so'z (raqam yozilganda)
export const TEXT=[
"Bu konteyner|Toshkentdan okeangacha|20 kun yo‘l yurdi.#4|Nega shuncha uzoq?",
"Dunyoda faqat ikkita davlat|okeanga chiqish uchun|kamida ikkita chegara|kesib o‘tadi.|Va ulardan biri…|O‘zbekiston!",
"Beshta qo‘shnimiz bor.|Birortasida ham|okean yo‘q.",
"Kaspiy-chi?|Afsus… nomi dengiz,|aslida esa okeanga|ulanmagan yopiq ko‘l.",
"Unda bu konteyner|okeanga qanday yetadi?|Qani, kuzatamiz!",
"Ertalab.|Sergeli stansiyasi.|Poyezd jo‘nadi!|Samarqand…|Buxoro…|va janubga!",
"Xo‘jadavlat.|Birinchi chegara:|Turkmaniston.",
"Mari, Tajan, Saraxs…|Ikkinchi chegara: Eron!",
"Va shu yerda…|poyezd to‘xtab qoladi!|Sababi?|Eronda relslar torroq.|Kran konteynerni ko‘tarib,|boshqa poyezdga oladi.",
"Keyin Mashhad…|va tugamaydigan cho‘l.",
"Tun.|Yomg‘ir.|Va nihoyat,|Bandar Abbos porti!|Ortda|2 673 kilometr!#7",
"Konteyner kemaga chiqadi.|Hurmuz bo‘g‘ozi…|Va oldinda…|ochiq okean!",
"Ikkinchi shunday davlat-chi?|Kichkina Lixtenshteyn.",
"Sizning shahringizdan|okeangacha-chi?|Necha kilometr?|Izohda yozing!"
];
const KEY=/(\d[\d ]*|O‘zbekiston|ikkita chegara|okeangacha|okeanga|okean|Eron(?!da)|Turkmaniston|Lixtenshteyn|kilometr|torroq|ko‘l)/g;
const BANNERS=[[14.1,18.6,'KASPIY — KO‘L, OKEAN EMAS',''],[29.2,31.3,'1-CHEGARA · TURKMANISTON','red'],[33.55,35.2,'2-CHEGARA · ERON','red'],[45.3,49.6,'BANDAR ABBOS · PORT',''],[53.7,55,'OKEAN ✓','green'],[56.9,58.4,'LIXTENSHTEYN',''],];
// ---- 3D sahnalar: [nomi, boshi, oxiri, [[video vaqti, sahna vaqti],...]]
export const SCENES=[['port',0,2.95,[[0,3.45],[2.95,6.4]]],['sergeli',22.95,27.35,[[22.95,0],[27.35,5.5]]],['saraxs',35.05,42.15,[[35.05,0],[37.15,1.72],[38.95,3.25],[42.15,6.95]]],['port',44.95,55.1,[[44.95,0],[55.1,10.15]]]];
const F=.5;   // yorug' chiziq bilan ochilish vaqti
// ---- marshrutlar [kenglik, uzunlik]
const RAIL=[[41.225,69.22],[40.49,68.78],[40.12,67.84],[39.65,66.96],[39.90,66.26],[40.10,65.38],[39.72,64.55],[39.43,63.81],[39.25,63.66],[39.07,63.57],[38.3,62.7],[37.60,61.83],[37.38,60.51],[36.54,61.16],[36.30,59.60],[35.27,59.22],[34.35,58.68],[33.60,56.92],[31.60,55.40],[29.45,55.68],[28.31,55.90],[27.19,56.28]];
export default async function(){
 const T0=await fetch('audio/voice/okean.tez.json').then(r=>r.json());const LINES=T0.lines.map((l,i)=>[l.words.map(w=>[w[0],w[1]+VO,w[2]+VO]),TEXT[i]]);
 const WP=await fetch('episodes/okean.warp.json').then(r=>r.json()),DUR=WP.at(-1)[1],plan=t=>{let i=0;while(i<WP.length-2&&t>WP[i+1][1])i++;const [a,x]=WP[i],[b,y]=WP[i+1];return a+(t-x)*(b-a)/(y-x);};
 await fonts();const G=await makeGlobe(),{THREE,cam,hl,hc,ll2v,v2ll,at}=G;initStage();
 const made={},sc=[];for(const [n,a,b,M] of SCENES){made[n]??=(await import(`../scenes/${n}.js`)).default();sc.push({a,b,s:made[n],u:t=>{let i=0;while(i<M.length-2&&t>M[i+1][0])i++;const [p,q]=M[i],[r,z]=M[i+1];return Math.max(0,q+(t-p)*(z-q)/(r-p));}});}
 const hud=makeHud({lines:LINES,key:KEY,banners:BANNERS,proj:G.proj,cta:['SHAHRINGIZ →<br>OKEAN: NECHA KM?','Izohda yozing 👇',58.5]});
 const C=c=>new THREE.Color(c);hc[1]=C('#ff3b2f');for(const i of [2,3,4,5,6,7,10,11])hc[i]=C('#ffd23d');hc[8]=C('#46e0b0');hc[9]=C('#ff3b2f');
 const rail=G.mkPath(RAIL,2);const fB1=G.nearest(rail,39.25,63.66),fSar=G.nearest(rail,36.54,61.16),fMash=G.nearest(rail,36.30,59.60);
 const rRail=G.ribbon(rail,'#FFC83D');const train=G.mkTrain(),gates=[G.mkGate(),G.mkGate()];
 function trainD(t){const K=[[26.4,0],[29.6,fB1],[33.75,fSar],[41.6,fSar],[45.2,rail.L]];if(t<=K[0][0])return 0;for(let i=0;i<K.length-1;i++){const [a,da]=K[i],[b,db]=K[i+1];if(t<=b){const k=(t-a)/(b-a);return lerp(da,db,i==0||i==3?k*k*(1.5-.5*k):k);}}return rail.L;}
 function cfTrain(t){const d=trainD(t),[la,lo]=v2ll(at(rail,d+.006).p),[la2,lo2]=v2ll(at(rail,d+.05).p),[la1,lo1]=v2ll(at(rail,Math.max(0,d-.02)).p);const head=Math.atan2((lo2-lo1)*Math.cos(la*D2R),la2-la1)/D2R+14+10*Math.sin(t*.7);
  const alt=t<29?.07:t<33?lerp(.07,.10,ss((t-29)/3)):t<41?lerp(.10,.05,ss((t-33.2)/1.8)):t<43.6?lerp(.05,.17,ss((t-41.6)/1.6)):lerp(.17,.05,ss((t-43.6)/1.4));return {lat:la,lon:lo,alt,tilt:t<41?62:lerp(62,52,ss((t-41.6)/1.5)),head};}
 const shots=[{t:0,f:t=>({lat:41.5,lon:lerp(44,63,eio((t-2.4)/5)),alt:lerp(4.2,2.2,eio((t-2.4)/6)),tilt:0,head:0})},
  {t:10.4,b:2,f:t=>({lat:40.2,lon:63.5,alt:lerp(.85,.72,ss((t-12)/3)),tilt:22,head:0})},{t:13.9,b:1.5,f:t=>({lat:41.3,lon:lerp(53.5,52.5,ss((t-15)/4)),alt:lerp(.56,.5,ss((t-15)/4)),tilt:30,head:lerp(-14,-4,ss((t-14)/5))})},
  {t:18.8,b:2.8,f:t=>t<26.4?{...cfTrain(26.4),alt:lerp(.055,.045,ss((t-21)/2.5))}:cfTrain(t)},
  {t:54.55,b:.01,f:t=>({lat:47,lon:9.9,alt:lerp(.7,.34,eio((t-54.6)/2.4)),tilt:12,head:0})},{t:58.3,b:2.2,f:t=>({lat:lerp(37.2,36.8,ss((t-60)/4)),lon:lerp(62,63,ss((t-60)/4)),alt:lerp(1.2,1.12,ss((t-60)/4)),tilt:18,head:lerp(-3,4,ss((t-59)/5))})}];
 const HL=[10.5,10.85,11.2,11.55,11.9],HLT={2:HL[0],3:HL[1],4:HL[2],5:HL[3],6:HL[4]};
 hud.labels([[41.8,63.6,'O‘zbekiston',8.95,13.8,'big'],[47.3,67,'Qozog‘iston',HL[0],13.8,'cty'],[41.6,74.8,'Qirg‘iziston',HL[1],13.8,'cty'],[38.6,71.3,'Tojikiston',HL[2],13.8,'cty'],[34.2,66,'Afg‘oniston',HL[3],13.8,'cty'],[39.2,58.6,'Turkmaniston',HL[4],13.8,'cty'],[42.5,50.6,'Kaspiy',14.1,18.7,'sea'],
  [41.31,69.28,'Toshkent',19.4,28.2,'city'],[39.65,66.96,'Samarqand',22,28.9,'city'],[39.77,64.42,'Buxoro',26.4,30,'city'],[39.07,63.57,'Turkmanobod',28.4,31.8,'city'],[37.60,61.83,'Mari',30.5,33.6,'city'],[37.38,60.51,'Tajan',31.5,34.2,'city'],[36.54,61.16,'Saraxs',32.3,43,'city'],[36.30,59.60,'Mashhad',41.8,44.2,'city'],[33.6,56.92,'Tabas',42.8,45,'city'],[27.19,56.28,'Bandar Abbos',43.6,46,'city'],
  [47.14,9.55,'Lixtenshteyn',56.9,58.6,'city'],[47.75,14.3,'Avstriya',55.6,58.6,'cty'],[46.55,7.9,'Shveytsariya',55.6,58.6,'cty'],[41.31,69.28,'Toshkent',59.4,70,'city'],[27.19,56.28,'Bandar Abbos',59.4,70,'city']]);
 hud.pills([[32.6,55.6,59.8,70,'Toshkent – Bandar Abbos','2 673 km','2 ta chegara orqali','#FFC83D']]);
 const wipe=document.createElement('div');wipe.id='wipe';$('stage').after(wipe);
 const dims=[0,1].map(()=>hud.add('dim')),our=hud.add('');our.id='our';our.textContent='BIZNING KONTEYNER';
 function render(T){const t=plan(T);
  const cur=sc.find(q=>t>=q.a&&t<q.b),kin=cur&&cur.a>0?cl((t-cur.a)/F):1,kout=cur?cl((t-cur.b+F)/F):0,m=!cur?0:kin<1||kout>0?.5:1,near=sc.find(q=>t>q.a-.35&&t<q.a+F&&q.a>0);
  // yorug' chiziq: kirishda sahnani chapdan o'ngga ochadi, chiqishda xarita ochiladi
  const e=x=>x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2,xi=e(kin)*W,xo=e(kout)*W;$('stage').style.display=cur?'block':'none';$('stage').style.opacity=1;$('stage').style.clipPath=`inset(0 ${W-xi}px 0 ${xo}px)`;
  const wx=kin<1?xi:kout>0?xo:-1;wipe.style.display=wx>=0?'block':'none';wipe.style.left=wx+'px';
  $('glab').style.opacity=cur?0:near?1-ss((t-near.a+.35)/.35):1;$('globe').style.transform=`scale(${near?1+.5*Math.pow(cl((t-near.a+.35)/(.35+F)),2):1})`;
  if(cur)cur.s.render(cur.u(t));
  if(m<1){const c=G.camAt(shots,t),d=trainD(t);G.frame(c);
   hl.fill(0);hl[1]=ss((t-8.9)/.35)*lerp(.95,0,ss((t-18.6)/2.5))+win(t,59,70,.6)*.5;for(const i of [2,3,4,5,6])hl[i]=ss((t-HLT[i])/.35)*(1-ss((t-13.7)/.8))*.75;
   hl[6]+=win(t,28.6,31.6,.4)*.3;hl[7]=win(t,33.4,36.2,.4)*.3;hl[9]=win(t,56.8,58.6,.3);hl[10]=hl[11]=win(t,55.6,58.8,.4)*.35;
   rRail.uniforms.prog.value=t>58.2?ss((t-58.9)/1.4):d/rail.L;rRail.uniforms.w.value=cl(c.alt*.009,.0004,.0042);
   const s=cl(c.alt*.12,.003,.014)*ss((t-19.2)/.6);train.forEach((o,i)=>{o.visible=t>19.1&&t<46&&s>1e-4;if(o.visible){const A=at(rail,d-i*.235*s);G.place(o,A.p,A.t,s);}});train[0].userData.body.material.color.set(t>40?'#e9edf2':'#1f8f5a');
   [fB1,fSar].forEach((q,i)=>{const g=gates[i];g.visible=t>18.9&&t<46;if(g.visible){const A=at(rail,q);G.place(g,A.p,A.t,cl(c.alt*.2,.005,.024));g.userData.pv.rotation.x=ss((d-q+.012)/.008)*1.35;}});G.draw();}
  // belgilar
  let sv='';if(t>3.2&&t<10.4){const p=G.proj(41,63.5);for(const [r,t0] of [[150,8.95],[230,9.2]]){const k=ss((t-t0)/.35);if(k>0)sv+=`<circle cx="${p.x}" cy="${p.y}" r="${r*(1.4-.4*k)}" fill="none" stroke="#FF5A4E" stroke-width="7" stroke-dasharray="${k*2*Math.PI*r*1.4} 9999" opacity="${win(t,t0,10.3,.4)}" transform="rotate(-90 ${p.x} ${p.y})"/>`;}}
  if(t>16.6&&t<18.8){const p=G.proj(41.8,50.9),s=70*ss((t-16.6)/.3);sv+=`<g opacity="${win(t,16.6,18.8,.3)}" stroke="#FF3B30" stroke-width="18" stroke-linecap="round"><line x1="${p.x-s}" y1="${p.y-s}" x2="${p.x+s}" y2="${p.y+s}"/><line x1="${p.x+s}" y1="${p.y-s}" x2="${p.x-s}" y2="${p.y+s}"/></g>`;}
  if(t>56.6&&t<58.8){const p=G.proj(47.14,9.55);if(p.vis){for(let j=0;j<3;j++){const ph=(t*1.1+j/3)%1;sv+=`<circle cx="${p.x}" cy="${p.y}" r="${12+ph*90}" fill="none" stroke="#FF5A4E" stroke-width="5" opacity="${(1-ph)*win(t,56.7,58.7,.3)}"/>`;}sv+=`<circle cx="${p.x}" cy="${p.y}" r="9" fill="#FF3B30"/>`;}}$('ov').innerHTML=sv;
  const h1=t<2.75?Math.min(1,win(t,-1,2.75,.25)):0,h2=win(t,4.3,10.2,.35);$('hook').style.opacity=Math.max(h1,h2);$('hook').innerHTML=h1>0?`<span style="font-size:80px;color:#fff">TOSHKENT → OKEAN</span><br><span style="display:inline-block;font-size:190px;color:#FFC83D;transform:scale(${1+.05*Math.sin(t*7)})">20 KUN</span>`:h2>0?'DUNYODA<br>FAQAT <span>2 TA</span>':'';$('hook').style.transform=`scale(${h1>0?.94+.06*ss(t/.3):.92+.08*ss((t-4.3)/.5)})`;
  // 3D sahna yorliqlari
  const o=cur&&cur.s.tag?win(t,cur.a+.5,cur.a+2.1,.3):0;our.style.display=o>0?'block':'none';if(o>0){const p=cur.s.w.proj(...cur.s.tag());our.style.left=p.x+'px';our.style.top=p.y-60+'px';our.style.opacity=o;}
  const q=cur&&cur.s.dims?cur.s.dims(cur.u(t)):null;dims.forEach((d,i)=>{d.style.display=q?'block':'none';if(q){const [p,a,x,y,c]=q[i];d.innerHTML=`${x}<small>${y}</small>`;Object.assign(d.style,{left:p.x+'px',top:p.y+'px',opacity:a,background:c});}});
  const f=trainD(t)/rail.L;hud.frame(t,{tc:T,on:win(t,19.6,54.8,.5),km:TOTAL_KM*f,day:1+Math.round(19*ss(f)),borders:(t>29.2)+(t>33.55),banTop:cur?360:t>55?230:420});
 }
 return {dur:DUR,render};
}
