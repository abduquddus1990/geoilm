// "521 zavod": Albert Kan filmi. Til va ovoz vaqtlari tashqaridan beriladi (o'zbekcha va inglizcha variantlar bir xil sahnalardan).
import {W,D2R,cl,ss,eio,lerp,win,$,fonts} from './util.js';
import {makeGlobe} from './globe.js';
import {initStage} from './kit3d.js';
import {makeHud} from './hud.js';
import chizma from '../scenes/chizma.js';import sex from '../scenes/sex.js';import byuro from '../scenes/byuro.js';import birja from '../scenes/birja.js';
const css=`.tg{position:absolute;transform:translate(-50%,-50%);font-weight:900;border-radius:26px;padding:9px 22px;white-space:nowrap;text-align:center;color:#14100a;box-shadow:0 8px 26px rgba(0,0,0,.5);font-size:38px;line-height:1.08}
#bosh{position:absolute;left:0;right:0;top:200px;text-align:center;font-weight:900;color:#fff;text-shadow:0 6px 26px rgba(0,0,0,.85),0 0 4px #000;line-height:1.02}#bosh .k{color:#FFC83D}#bosh .r{color:#FF5A4E}`;
/** X: {voice, TEXT, KEY, dur, c: so'z vaqtlari nomi->[qator,so'z], s: yozuvlar} */
export async function film(X){const VO=.25,J=await fetch(X.voice).then(r=>r.json()),c={};for(const k in X.c){const [l,i]=X.c[k];c[k]=J.lines[l].words[i][1]+VO;}const s=X.s,LINES=J.lines.map((l,i)=>[l.words.map(q=>[q[0],q[1]+VO,q[2]+VO]),X.TEXT[i]]);
 await fonts();const G=await makeGlobe({night:true}),U=G.U;initStage();const st=document.createElement('style');st.textContent=css;document.head.append(st);
 const C=chizma(s.shtamp),F=sex(),T=sex({tur:'traktor'}),B=byuro({yoz:s.zavod1}),R=birja();
 const hud=makeHud({lines:LINES,key:X.KEY,proj:G.proj,cta:[s.cta,s.cta2,c.cta-.1],banners:[[c.qul-.05,c.kan3-.1,s.birja,'red'],[c.byuro-.4,c.uch-.1,s.byuro,''],[c.ver,c.kap-.1,s.versiya,'']]});
 const bosh=hud.add('');bosh.id='bosh';const tag=document.createElement('div');$('glab').append(tag);const at=(la,lo,h,col,o,z=1,dy=0)=>{const p=G.proj(la,lo);return o>0&&p.vis&&p.x>-20&&p.x<W+20?`<div class=tg style="left:${Math.min(W-120,Math.max(120,p.x))}px;top:${p.y+dy}px;opacity:${o};background:${col};transform:translate(-50%,-50%) scale(${z})">${h}</div>`:'';};
 const pth=G.mkPath([[42.33,-83.05],[60,-45],[66,5],[55.75,37.6]],2),rb=G.ribbon(pth,'#FFC83D');const cam=(lat,lon,alt)=>({lat,lon,alt,tilt:0,head:0}),PG={bk:.42,bt:.95,ex:1.15,warm:.03,vig:.55};
 const PT=s.shahar,g1=c.yil-.1,g2=c.zav-.1;const shots=[{t:0,f:t=>cam(lerp(44,56,ss((t-g1)/2.6)),lerp(-80,24,eio((t-g1-.1)/2.7)),2.15)},{t:g2-.02,b:.01,f:t=>cam(51,lerp(62,86,ss((t-g2)/2.8)),lerp(1.75,2.05,ss((t-g2)/2.6)))}];
 const t2=c.bitta-.75,t3=c.traktor-.15;
 const SC=[[0,t=>{const u=t/(c.ism),k=ss(t/c.ism);C.render(t,lerp(14,330,Math.pow(cl(t/(c.zavod+1)),1.25)),[lerp(34,-16,k),lerp(46,112,k),lerp(-96,-150,k),0,lerp(6,2,k),lerp(20,62,k)]);}],
  [c.albert-.12,t=>{const u=t-c.albert;F.render(t,[lerp(-20,-8,ss(u/3.2)),lerp(5.2,8.6,ss(u/3.2)),lerp(-13,-14.5,ss(u/3)),lerp(18,34,ss(u/3.2)),4.4,1]);}],
  [g1,null],[t2,t=>C.shtamp(t,1,ss((t-t2)/1.3),'1929','1')],[t3,t=>{const u=t-t3;T.render(t,[lerp(-6,2,u/2),lerp(6,7.5,u/2),-20.5,lerp(16,20,u/2),4,0]);}],
  [c.besh-.12,t=>{const a=c.besh,q=c.qul;R.render(t-a,t<q?.5*(t-a)/(q-a):.5+.5*Math.min(1,(t-q)/.75));}],
  [c.kan3-.1,t=>{const k=(t-c.kan3)/3.1;B.render(t,[lerp(-19,-7,k),lerp(14.5,10.5,k),lerp(-2,0,k),60,lerp(6,5,k),0]);}],
  [c.uch-.1,t=>{const k=(t-c.uch)/3;B.render(t,[lerp(2,13,k),lerp(11.5,10.5,k),lerp(2.4,1.6,k),lerp(24,35,k),3.6,lerp(-9.5,-8.5,k)]);}],
  [g2,null],[c.keyin-.12,t=>{const k=(t-c.keyin)/2.3;B.render(t,[lerp(-16,-19,k),lerp(12,14,k),0,50,5,0],{off:cl((t-c.keyin-.05)/1.9),odam:false});}],
  [c.uning-.12,t=>C.shtamp(t,1-.93*ss((t-c.nomi)/1.9),.4+ss((t-c.uning)/3)*.6)],
  [c.nega-.1,t=>{const k=(t-c.nega)/4.8,b=cl((t-c.kap)/2.6);C.render(t,lerp(340,40,b*b*(3-2*b)),[lerp(-34,20,k),lerp(50,84,k),lerp(-92,-132,k),0,lerp(8,3,k),lerp(40,50,k)],.9);}],
  [c.siz-.1,t=>{const k=(t-c.siz)/5;C.render(t,lerp(30,300,ss((t-c.siz)/3.2)),[lerp(16,-12,k),lerp(70,100,k),lerp(-120,-146,k),0,2,lerp(40,56,k)],.9);}]];
 const wipe=document.createElement('div');wipe.id='wipe';$('stage').after(wipe);
 function render(t){let i=SC.length-1;while(t<SC[i][0])i--;const [s0,f]=SC[i],glob=f===null,u=t-s0;let tg='';$('stage').style.display=glob?'none':'block';$('stage').style.opacity=1;const z=1+.05*(1-ss(u/.35));$('stage').style.transform=i&&!glob?`scale(${z})`:'';$('globe').style.transform=glob?`scale(${z})`:'';const fl=i?Math.exp(-u*9)*.45:0;wipe.style.cssText=`display:${fl>.02?'block':'none'};left:0;margin:0;width:1080px;height:1920px;background:#fff;box-shadow:none;opacity:${fl}`;
  if(glob){const q=G.camAt(shots,t),d=t>=g2;U.uG.value=0;U.uMap.value=0;U.uT.value=t;U.uN.value=1;const sl=(q.lon+(d?-118:-18))*D2R;U.uS.value.set(Math.cos(sl)*.95,.2,-Math.sin(sl)*.95).normalize();G.frame(q);rb.uniforms.prog.value=d?0:ss((t-g1-.5)/2.2);rb.uniforms.w.value=.0075;rb.uniforms.op.value=d?0:1;G.drawFx(PG,t);
   if(!d)tg+=at(42.33,-83.05,s.detroyt,'#FFC83D',win(t,g1+.1,g1+2.3,.25),1.2,62)+at(55.75,37.6,s.moskva,'#FF7A6B',ss((t-g1-1.9)/.25),1.2,62);
   else PT.forEach(([la,lo,n],k)=>{const a=g2+.1+k*.22,o=ss((t-a)/.18),p=G.proj(la,lo);if(o>0&&p.vis){const r=(t-a)*1.4;tg+=`<div style="position:absolute;left:${p.x}px;top:${p.y}px;width:${20+r*120}px;height:${20+r*120}px;transform:translate(-50%,-50%);border-radius:50%;border:5px solid #FFC83D;opacity:${Math.max(0,1-r)}"></div><div style="position:absolute;left:${p.x}px;top:${p.y}px;width:20px;height:20px;transform:translate(-50%,-50%);border-radius:50%;background:#ffdf8a;box-shadow:0 0 26px 9px rgba(255,190,70,.85);opacity:${o}"></div>`;if(n)tg+=at(la,lo,n,'#FFC83D',o,1+.4*(1-ss((t-a)/.25)),(k==3?52:-52));}});}
  else f(t);
  let h='',o=0;const n0=Math.round(521*Math.pow(cl((t-.35)/(c.zavod-.35)),1.6));
  if(i==0){o=ss((t-.2)/.3);h=`<div style="font-size:${t>c.zavod?330:300}px;transform:scale(${1+.18*Math.exp(-Math.max(0,t-c.zavod)*6)*(t>c.zavod?1:0)})" class=k>${n0}</div><div style="font-size:70px">${s.zavod}</div>`;}
  else if(i==1){o=win(t,c.albert,g1-.05,.2);h=`<div style="font-size:112px" class=k>${s.nom}</div><div style="font-size:52px;opacity:${ss((t-c.ford+.1)/.25)}">${s.laqab}</div>`;}
  else if(i==2){o=win(t,g1+.1,t2,.2);h=`<div style="font-size:60px">${s.may}</div><div style="font-size:230px" class=k>1929</div>`;}
  else if(i==4){o=ss(u/.2);h=`<div style="font-size:210px" class=k>1</div><div style="font-size:60px">${s.bittaz}</div>`;}
  else if(i==7){o=win(t,c.uch,g2,.2);h=`<div style="font-size:200px" class=k>${Math.round(4000*ss((t-c.uch)/1.1)).toString().replace(/\B(?=(\d{3})+$)/g,' ')}+</div><div style="font-size:60px">${s.mut}</div>`;}
  else if(i==12){o=win(t,c.siz,c.cta-.1,.25);h=`<div style="font-size:112px" class=k>${s.nom}</div><div style="font-size:54px">${s.zavod521}</div>`;}
  bosh.style.opacity=o;bosh.innerHTML=h;$('ov').innerHTML='';tag.innerHTML=tg;hud.frame(t,{on:0,km:0,day:1,borders:0,banTop:250});}
 return {dur:X.dur,render};}
