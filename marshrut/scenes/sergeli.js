// Sergeli stansiyasi: richtraktor konteynerni vagonga qo'yadi, poyezd yo'lga chiqadi. Davomiyligi ~5.9 s.
import {ss,seg,lerp,cl,track} from '../lib/util.js';
import {V,CH,makeWorld,rnd,seed} from '../lib/kit3d.js';
export const SET=2.55,GO=3.15,CUT=3.45;
export default function(){seed(21);const w=makeWorld({tod:'morning',fog:.0002,shadow:95});const g=w.group(),tr=w.group();
 w.ground(g,{w:1400,d:420,z:120,rep:[7,2.2],col:'#b7b3a8'});w.ground(g,{y:-.4,w:9000,d:9000,col:'#9fae78',spots:['80,100,50','190,190,120'],tiles:false,rep:[24,24]});
 w.rails(g,0,-420,420);w.rails(g,-13,-420,420);
 for(let x=-3;x<=3;x++)w.bx(g,x*70,.06,34,50,.06,.5,'#f1c83a');
 {const L=[];for(let c=-9;c<=9;c++)for(let r=0;r<5;r++){if(Math.abs(c)<2&&r<3)continue;const n=1+Math.floor(rnd()*3.4);for(let k=0;k<n;k++)L.push([c*13.6,CH/2+k*(CH+.05),50+r*5.2]);}w.boxes(g,L);}
 w.building(g,24,90,64,19,24,{text:'SERGELI',tw:36});w.building(g,-90,118,90,20,30,{wall:'#dfe6ea',roof:'#4d7c9b'});w.building(g,96,122,70,18,30,{wall:'#dfe6ea',roof:'#4d7c9b'});w.building(g,170,100,60,15,22,{wall:'#efe3c8'});
 {const L=[];for(let x=-420;x<420;x+=9)L.push([x+rnd()*5,150+rnd()*12,24+rnd()*12]);for(let i=0;i<150;i++)L.push([-900+rnd()*1800,190+rnd()*600,16+rnd()*18]);w.trees(L);}
 for(let i=0;i<26;i++){const h=18+Math.floor(rnd()*4)*9;w.bx(g,-620+i*50+rnd()*20,h/2,420+rnd()*260,30+rnd()*20,h,14,['#e9e2d4','#d9cbb4','#cfd8dc','#e6d3c0'][i%4]);}
 {const X=170,Z=1000,c='#dfe6ec';for(let k=0;k<3;k++){const a=k*2.094;w.beam(g,V(X+Math.cos(a)*48,0,Z+Math.sin(a)*48),V(X,125,Z),7,c);}w.beam(g,V(X,0,Z),V(X,190,Z),13,c);w.bx(g,X,108,Z,30,12,30,'#4d7c9b');w.bx(g,X,190,Z,18,8,18,'#4d7c9b');w.beam(g,V(X,190,Z),V(X,330,Z),4,'#e8432f');}
 w.ridge(300,3400,5200,1500,620,{snow:.6,s:1.1,rock:'#6f7f8f'});w.ridge(-900,4300,7000,1500,900,{snow:.5,s:1.6,rock:'#73859a'});
 for(let i=-8;i<=0;i++)w.wagon(tr,i*14.2,0,0);w.loco(tr,17.4,0,0);{const L=[];for(let i=-8;i<=-1;i++)L.push([i*14.2,2.2+CH/2,0]);w.boxes(tr,L);}
 const rs=w.reachStacker(g);w.flush();const our=w.ours(),pf=w.puff();const DY=2.2+CH/2;
 const A=[[0,-36,20,-66,0,11,6],[1.4,-26,15,-57,0,9.5,2],[2.5,-17,11.5,-48,0,7.5,0],[3.45,-15,10,-45,1,7,0]];
 return {w,tag:()=>[our.position.x,our.position.y+3.2,our.position.z],
  render(u){const go=u>GO?u-GO:0;const tx=go<=0?0:3.2*go*go+(u>CUT?9*(u-CUT):0);tr.position.x=tx;
   const vz=lerp(27,3.6,seg(u,0,1.55))+(u>SET+.45?Math.pow(u-SET-.45,1.5)*7:0),y=lerp(lerp(12.5,11,seg(u,0,1.2)),DY+CH/2+.3,seg(u,1.45,SET))+(u>SET+.1?seg(u,SET+.1,SET+.75)*6:0);
   rs.set(vz,y);if(u<SET)our.position.set(0,y-CH/2-.3,vz+rs.reach);else our.position.set(tx,DY,0);
   pf(our.position,(u-SET)/.7);
   if(u<CUT)w.shoot(u,track(A,u),[0,0,8],[[SET,.35]]);
   else{const v=u-CUT,k=ss(v/1.7),nx=tx+10.2;  // past uchish: kamera lokomotiv yonida, yerdan 2-3 birlik balandda
    w.shoot(u,[nx+lerp(26,9,k)+Math.sin(u*7)*.12,lerp(2.1,3.4,k)+Math.sin(u*11)*.07,lerp(-9.5,-17,k),nx-lerp(4,9,k),5.2,0],[tx,0,10],[],{blur:.065*ss(v/.5),cx:.35,cy:.55});}
  }};}
