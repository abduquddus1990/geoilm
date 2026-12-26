// "Toshkentdan okeangacha": 79 soniyalik marshrut videosi. Hamma ma'lumot shu faylda; chizish lib/ va scenes/ da.
import {W,H,D2R,cl,ss,eio,lerp,win,$,fonts} from '../lib/util.js';
import {makeGlobe} from '../lib/globe.js';
import {initStage} from '../lib/kit3d.js';
import {makeHud} from '../lib/hud.js';
export const DUR=79,TOTAL_KM=2673;
// ---- matn: [boshi, oxiri, "bo'lak|bo'lak"]
export const LINES=[[2.2,7,"Dunyoda faqat ikkita davlat bor:|okeanga chiqish uchun|ikki marta chegara|kesib o‘tishi kerak.|Ulardan biri —|O‘zbekiston."],
[7.2,15,"Qo‘shnilarimiz beshta.|Qozog‘iston,|Qirg‘iziston,|Tojikiston,|Afg‘oniston|va Turkmaniston.|Bittasida ham okean yo‘q."],
[15.2,20.2,"Kaspiy-chi?|U dengiz deb atalsa ham,|aslida yopiq ko‘l.|Okeanga ulanmaydi."],
[20.3,24.8,"Unda Toshkentdagi konteyner|okeanga qanday yetib boradi?|Kuzatamiz."],
[24.8,30.4,"Sergeli stansiyasi.|Poyezd janubga yo‘l oladi.|Samarqand, Buxoro…"],
[30.4,34.2,"Xo‘jadavlat.|Birinchi chegara —|Turkmaniston."],
[34.2,39.2,"Turkmanobod, Mari, Tajan…|Saraxs.|Ikkinchi chegara — Eron."],
[39.2,46,"Shu yerda poyezd to‘xtaydi.|Eronda relslar torroq,|shuning uchun konteynerlarni|boshqa vagonlarga ortishadi."],
[46,50.2,"Mashhad, keyin cho‘l.|Kilometrlar o‘tib boraveradi."],
[50.2,57.6,"Va nihoyat —|Bandar Abbos.|Toshkentdan bu yergacha|2 673 kilometr.|Konteyner yo‘lda|20 kungacha yuradi."],
[57.6,64,"Faqat shu yerda|u kemaga chiqadi.|Hurmuz bo‘g‘ozi.|Oldinda — ochiq okean."],
[64.2,68.8,"Ikkinchi shunday davlat —|Lixtenshteyn,|1918-yildan beri."],
[68.8,76,"Bizning yo‘l esa|qisqarishi mumkin.|Termizdan Afg‘oniston orqali|Pokiston portlarigacha —|temir yo‘l loyihasi.|Hozircha faqat qog‘ozda."]];
const KEY=/(\d[\d ]*|O‘zbekiston|ikki marta|okean|Eron|Turkmaniston|Lixtenshteyn|kilometr|qog‘ozda|ko‘l)/g;
const BANNERS=[[15.6,20.2,'KASPIY — KO‘L, OKEAN EMAS',''],[30.6,34.4,'1-CHEGARA · TURKMANISTON','red'],[37,39.6,'2-CHEGARA · ERON','red'],[53.2,57.6,'BANDAR ABBOS · PORT',''],[62.1,64.1,'OKEAN ✓','green'],[65.6,68.8,'LIXTENSHTEYN · 1918',''],[71,76,'TRANSAFG‘ON YO‘LI · LOYIHA','green']];
// ---- 3D sahnalar: [nomi, boshi, oxiri]
export const SCENES=[['sergeli',22.9,28.75],['saraxs',39.1,46],['port',54,64.05]];
const F=.26;
// ---- marshrutlar [kenglik, uzunlik]
const RAIL=[[41.225,69.22],[40.49,68.78],[40.12,67.84],[39.65,66.96],[39.90,66.26],[40.10,65.38],[39.72,64.55],[39.43,63.81],[39.25,63.66],[39.07,63.57],[38.3,62.7],[37.60,61.83],[37.38,60.51],[36.54,61.16],[36.30,59.60],[35.27,59.22],[34.35,58.68],[33.60,56.92],[31.60,55.40],[29.45,55.68],[28.31,55.90],[27.19,56.28]];
const TAF=[[37.22,67.28],[36.70,67.11],[35.9,67.9],[35.0,68.6],[34.40,68.87],[33.99,69.02],[33.88,70.05]];
const PAK=[[33.88,70.05],[33.37,70.55],[33.58,71.44],[33.6,73.05],[31.55,74.34],[30.2,71.47],[27.68,68.9],[25.39,68.37],[24.85,67.01]];
export default async function(){
 await fonts();const G=await makeGlobe(),{THREE,cam,hl,hc,ll2v,v2ll,at}=G;initStage();
 const sc=[];for(const [n,a,b] of SCENES)sc.push({a,b,s:(await import(`../scenes/${n}.js`)).default()});
 const hud=makeHud({lines:LINES,key:KEY,banners:BANNERS,proj:G.proj,cta:['Sizningcha, qaysi yo‘l<br>tezroq bo‘ladi?','Izohda yozing 👇',76]});
 const C=c=>new THREE.Color(c);hc[1]=C('#ff3b2f');for(const i of [2,3,4,5,6,7,10,11])hc[i]=C('#ffd23d');hc[8]=C('#46e0b0');hc[9]=C('#ff3b2f');
 const rail=G.mkPath(RAIL,2),taf=G.mkPath(TAF,2),pak=G.mkPath(PAK,2);const fB1=G.nearest(rail,39.25,63.66),fSar=G.nearest(rail,36.54,61.16),fMash=G.nearest(rail,36.30,59.60);
 const rRail=G.ribbon(rail,'#FFC83D'),rTaf=G.ribbon(taf,'#46E0B0',{dash:.006}),rPak=G.ribbon(pak,'#46E0B0',{dash:.004});const train=G.mkTrain(),gates=[G.mkGate(),G.mkGate()];
 function trainD(t){const K=[[25.8,0],[30.6,fB1],[37,fSar],[45.6,fSar],[49.5,fMash+(rail.L-fMash)*.18],[54.2,rail.L]];if(t<=K[0][0])return 0;for(let i=0;i<K.length-1;i++){const [a,da]=K[i],[b,db]=K[i+1];if(t<=b){const k=(t-a)/(b-a);return lerp(da,db,(i==0||i==3)?k*k*(1.5-.5*k):(i==K.length-2?1-(1-k)*(1-k):k));}}return rail.L;}
 function cfTrain(t){const d=trainD(t),[la,lo]=v2ll(at(rail,d+.006).p),[la2,lo2]=v2ll(at(rail,d+.05).p),[la1,lo1]=v2ll(at(rail,Math.max(0,d-.02)).p);const head=Math.atan2((lo2-lo1)*Math.cos(la*D2R),la2-la1)/D2R+14;
  const alt=t<33?.075:t<37?lerp(.075,.11,ss((t-33)/3)):t<45.5?lerp(.11,.055,ss((t-37.5)/2)):t<50?lerp(.055,.2,ss((t-45.5)/3.6)):lerp(.2,.05,ss((t-50)/4.2));return {lat:la,lon:lo,alt,tilt:t<45?58:lerp(58,50,ss((t-45)/3)),head};}
 const shots=[{t:0,f:t=>({lat:41.5,lon:lerp(40,63,eio(t/7)),alt:t<2?lerp(7.5,3,eio(t/2)):lerp(3,2.3,eio((t-2)/5)),tilt:0,head:0})},
  {t:7.2,b:2.6,f:t=>({lat:40.2,lon:63.5,alt:lerp(.85,.7,ss((t-9.8)/5)),tilt:22,head:0})},{t:15.2,b:1.8,f:t=>({lat:41.3,lon:lerp(53.5,52.5,ss((t-17)/3)),alt:.55,tilt:28,head:-10})},
  {t:20.3,b:2.8,f:t=>t<25.8?{...cfTrain(25.8),alt:.05}:cfTrain(t)},
  {t:64,b:2.6,f:t=>({lat:47,lon:9.9,alt:lerp(.42,.36,ss((t-66.6)/2.2)),tilt:10,head:0})},{t:68.8,b:2.6,f:t=>({lat:lerp(32.2,31.6,ss((t-71.4)/8)),lon:63.4,alt:lerp(1.05,.98,ss((t-71.4)/8)),tilt:16,head:0})}];
 const T=w=>hud.when(w),HLT={2:T('Qozog‘iston'),3:T('Qirg‘iziston'),4:T('Tojikiston'),5:T('Afg‘oniston'),6:T('va Turkmaniston')};
 hud.labels([[41.8,63.6,'O‘zbekiston',2.2,15,'big'],[47.3,67,'Qozog‘iston',HLT[2],15,'cty'],[41.6,74.8,'Qirg‘iziston',HLT[3],15,'cty'],[38.6,71.3,'Tojikiston',HLT[4],15,'cty'],[34.2,66,'Afg‘oniston',HLT[5],15,'cty'],[39.2,58.6,'Turkmaniston',HLT[6],15,'cty'],[42.5,50.6,'Kaspiy',15.6,20.2,'sea'],
  [41.31,69.28,'Toshkent',20.5,29.6,'city'],[39.65,66.96,'Samarqand',25,31,'city'],[39.77,64.42,'Buxoro',26.5,32,'city'],[39.07,63.57,'Turkmanobod',30.5,35,'city'],[37.60,61.83,'Mari',32,37.5,'city'],[37.38,60.51,'Tajan',33,38,'city'],[36.54,61.16,'Saraxs',34,47,'city'],[36.30,59.60,'Mashhad',44,50,'city'],[33.6,56.92,'Tabas',47,52,'city'],[27.19,56.28,'Bandar Abbos',50,55,'city'],
  [47.14,9.55,'Lixtenshteyn',65.6,68.8,'city'],[47.75,14.3,'Avstriya',65.8,68.8,'cty'],[46.55,7.9,'Shveytsariya',65.8,68.8,'cty'],[41.31,69.28,'Toshkent',70.5,76.2,'city'],[37.22,67.28,'Termiz',71,76.2,'city'],[34.53,69.17,'Kobul',72,76.2,'city'],[24.86,67,'Karachi',73.6,76.2,'city'],[27.19,56.28,'Bandar Abbos',70.5,76.2,'city']]);
 // Diqqat: yashil raqam faqat Termiz–Pokiston chegarasi qismi, butun yo'l emas
 hud.pills([[29.4,55.3,73.4,79,'Toshkent – Bandar Abbos','2 673 km','ISHLAYDI','#FFC83D'],[32.7,65.3,73.9,79,'Termiz – Pokiston chegarasi','≈650–760 km','LOYIHA','#46E0B0']]);
 const dims=[0,1].map(()=>hud.add('dim')),our=hud.add('');our.id='our';our.textContent='BIZNING KONTEYNER';
 function render(t){
  const cur=sc.find(q=>t>=q.a&&t<q.b),m=cur?win(t,cur.a,cur.b,F):0,near=sc.find(q=>t>q.a-.3&&t<q.a+F);
  $('stage').style.opacity=m;$('stage').style.display=m>0?'block':'none';$('glab').style.opacity=1-m;$('stage').style.transform=`scale(${cur?1+.16*(1-ss((t-cur.a)/.5))+.05*ss((t-cur.b+F)/F):1})`;$('globe').style.transform=`scale(${near?1+.45*Math.pow(cl((t-near.a+.3)/(.3+F)),2):1})`;
  if(cur)cur.s.render(t-cur.a);
  if(m<1){const c=G.camAt(shots,t),d=trainD(t);G.frame(c);
   hl.fill(0);hl[1]=ss((t-2.4)/.8)*(t<64?1:1-ss((t-64)/1.5))*lerp(.95,0,ss((t-20)/2.5))+(t>69.5?.5:0);for(const i of [2,3,4,5,6])hl[i]=ss((t-HLT[i])/.4)*(1-ss((t-14.6)/.8))*.75;
   hl[6]+=win(t,30.4,34.6,.4)*.3;hl[7]=win(t,36.6,40.5,.4)*.3;hl[9]=win(t,65.4,68.9,.4);hl[10]=hl[11]=win(t,65.6,68.9,.4)*.35;hl[5]=Math.max(hl[5],win(t,71,79,.6)*.4);hl[8]=win(t,72.5,79,.6)*.35;
   rRail.uniforms.prog.value=d/rail.L;rRail.uniforms.op.value=t>69?.8:1;rTaf.uniforms.prog.value=ss((t-71)/2.4);rPak.uniforms.prog.value=ss((t-73)/2.2);rTaf.uniforms.dash.value=c.alt*.03;rPak.uniforms.dash.value=c.alt*.02;for(const r of [rRail,rTaf,rPak])r.uniforms.w.value=cl(c.alt*.009,.0004,.0042);
   const s=cl(c.alt*.12,.003,.014)*ss((t-20.6)/.6);train.forEach((o,i)=>{o.visible=t>20.5&&t<55&&s>1e-4;if(o.visible){const A=at(rail,d-i*.235*s);G.place(o,A.p,A.t,s);}});train[0].userData.body.material.color.set(t>42.3?'#e9edf2':'#1f8f5a');
   [fB1,fSar].forEach((q,i)=>{const g=gates[i];g.visible=t>20&&t<58;if(g.visible){const A=at(rail,q);G.place(g,A.p,A.t,cl(c.alt*.2,.005,.024));g.userData.pv.rotation.x=ss((d-q+.012)/.008)*1.35;}});G.draw();}
  // belgilar
  let sv='';if(t<8){const p=G.proj(41,63.5);for(const [r,t0] of [[150,3.2],[230,4.3]]){const k=ss((t-t0)/.7);if(k>0)sv+=`<circle cx="${p.x}" cy="${p.y}" r="${r*(1.4-.4*k)}" fill="none" stroke="#FF5A4E" stroke-width="7" stroke-dasharray="${k*2*Math.PI*r*1.4} 9999" opacity="${win(t,t0,7.6,.4)}" transform="rotate(-90 ${p.x} ${p.y})"/>`;}}
  if(t>16.4&&t<20.2){const p=G.proj(41.8,50.9),s=70*ss((t-16.4)/.5);sv+=`<g opacity="${win(t,16.4,20.2,.3)}" stroke="#FF3B30" stroke-width="18" stroke-linecap="round"><line x1="${p.x-s}" y1="${p.y-s}" x2="${p.x+s}" y2="${p.y+s}"/><line x1="${p.x+s}" y1="${p.y-s}" x2="${p.x-s}" y2="${p.y+s}"/></g>`;}
  if(t>65.5&&t<69){const p=G.proj(47.14,9.55);if(p.vis){for(let j=0;j<3;j++){const ph=(t*1.1+j/3)%1;sv+=`<circle cx="${p.x}" cy="${p.y}" r="${12+ph*90}" fill="none" stroke="#FF5A4E" stroke-width="5" opacity="${(1-ph)*win(t,65.5,68.8,.3)}"/>`;}sv+=`<circle cx="${p.x}" cy="${p.y}" r="9" fill="#FF3B30"/>`;}}$('ov').innerHTML=sv;
  const h1=win(t,.05,2.05,.25),h2=win(t,2.2,6.9,.35);$('hook').style.opacity=Math.max(h1,h2);$('hook').innerHTML=h1>0?`<span style="font-size:74px;color:#fff">TOSHKENT → OKEAN:</span><br><span style="display:inline-block;font-size:170px;transform:scale(${1+.12*Math.sin(t*9)})">?</span>`:h2>0?'DUNYODA<br>FAQAT <span>2 TA</span>':'';$('hook').style.transform=`scale(${h1>0?.9+.1*ss(t/.4):.92+.08*ss((t-2.2)/.5)})`;
  // 3D sahna yorliqlari
  const o=cur&&cur.s.tag?win(t,cur.a+.3,cur.a+2.5,.3):0;our.style.display=o>0?'block':'none';if(o>0){const p=cur.s.w.proj(...cur.s.tag());our.style.left=p.x+'px';our.style.top=p.y-60+'px';our.style.opacity=o;}
  const q=cur&&cur.s.dims?cur.s.dims(t-cur.a):null;dims.forEach((d,i)=>{d.style.display=q?'block':'none';if(q){const [p,a,x,y,c]=q[i];d.innerHTML=`${x}<small>${y}</small>`;Object.assign(d.style,{left:p.x+'px',top:p.y+'px',opacity:a,background:c});}});
  const f=trainD(t)/rail.L;hud.frame(t,{on:win(t,21.2,64.2,.5),km:TOTAL_KM*f,day:1+Math.round(19*ss(f)),borders:(t>30.6)+(t>37),banTop:cur?360:t>64.2?230:420});
 }
 return {dur:DUR,render};
}
