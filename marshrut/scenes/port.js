// Bandar Abbos: kran konteynerni kemaga ortadi, kema okeanga chiqadi. Davomiyligi 10 s.
import {ss,seg,lerp,win,cl,track} from '../lib/util.js';
import {V,CH,makeWorld,rnd,seed} from '../lib/kit3d.js';
export const SET=5.6,CUT=6.5;
export default function(){seed(11);const w=makeWorld();const port=w.group(),train=w.group(),G=3,{bx,beam}=w;port.add(train);
 w.ground(port,{y:G,z:-150});bx(port,0,G+.35,-.6,900,.7,1.2,'#e9b92c');for(let x=-440;x<440;x+=9)bx(port,x,1.2,.5,2.2,3.2,1.2,'#23262b');
 for(const z of [-4,-27])for(const o of [-.8,.8])bx(port,0,G+.12,z+o,900,.24,.25,'#6b4a35');w.rails(port,-16,-420,420,{y:G-.5,gauge:3.97,ballast:false});
 for(const z of [-8.5,-22.8,-34])bx(port,0,G+.03,z,900,.06,.35,'#f1c83a');for(let x=-160;x<=200;x+=60){beam(port,V(x,G,-39),V(x,G+30,-39),.7,'#cfd4d8');bx(port,x,G+30,-39,8,.8,1.6,'#e8ecef');}
 {const L=[];for(let c=-8;c<14;c++)for(let r=0;r<16;r++){if(r%6==5)continue;const x=c*13.4+4+Math.floor(c/5)*9,z=-49-r*5.1-Math.floor(r/6)*8,n=1+Math.floor(rnd()*4.2);for(let k=0;k<n;k++)L.push([x,G+CH/2+k*(CH+.05),z]);}w.boxes(port,L);}
 w.crane(port,0,'#e8432f');for(const x of [-74,74,150])w.crane(port,x,'#2468b2');for(const [x,z,y] of [[-74,14,34],[74,18,30],[150,-16,20]]){bx(port,x,50.6,z,9.6,1.6,6,'#2b2f36');bx(port,x,y,z,12.3,.8,3,'#ffc51f');for(const a of [-2,2])beam(port,V(x+a,y,z),V(x+a,50,z),.16,'#22262b');}
 const set=w.hoist(port,50);
 for(let i=-9;i<=0;i++)w.wagon(train,i*14.2,G-.5,-16,3.97);w.loco(train,17.4,G-.5,-16,{body:'#eef1f4',band:'#d9352b',low:'#3b4650',gauge:3.97});{const L=[];for(let i=-9;i<=-1;i++)L.push([i*14.2,G+1.7+CH/2,-16]);w.boxes(train,L);}
 const {ship,slot}=w.containerShip();ship.position.z=20.5;const U=w.ocean();w.flush();
 w.island(900,1500,560,105,'#c98a5a');w.island(3300,900,800,95,'#b9774f');w.island(1500,-1050,800,210,'#c79a68');w.island(2900,-1500,1100,300,'#b98a5e');w.island(-300,2100,800,140,'#cfa06b');
 const our=w.ours(),pf=w.puff(),gl=w.gulls();const TOP=43,C0=V(0,G+1.7+CH/2,-16),C1=V(slot.x,slot.y,slot.z+20.5);
 const cont=t=>{const y=lerp(lerp(C0.y,TOP-3,seg(t,2,3.55)),C1.y,seg(t,4.35,SET)),z=lerp(C0.z,C1.z,seg(t,2.95,4.75)),sw=Math.sin((t-2.9)*3.1)*.035*win(t,2.9,5.5,.6);return {p:V(0,y,z+sw*18),sw,z};};
 const KA=[[0,-150,150,-225,8,6,4],[1.5,-17,43,-100,.5,14,-12],[2.6,-14,42,-94,.5,18,-10],[3.8,-9,45,-80,0,30,-3],[4.9,-5,44,-52,0,29,6],[5.7,-6,40,-33,0,25.5,8],[6.5,-9,37,-27,0,25,8]];
 const KB=[[6.5,-12,34,-28,0,25,8],[7.5,-58,44,-58,4,20,11],[8.8,-146,70,-104,-4,17,14],[10,-206,90,-134,-11,20,17]];
 return {w,render(t){const sail=t>=CUT;U.T.value=t*1.25;port.visible=!sail;w.isl.position.set(sail?-(t-CUT)*26:0,0,sail?0:250);U.foamQ.value=U.turq.value=sail?0:1;U.sp.value=sail?1:0;U.sx.value=sail?(t-CUT)*30:0;
   ship.rotation.set(Math.sin(t*1.1)*(sail?.012:.003),0,Math.sin(t*.9+1)*(sail?.008:.002));ship.position.y=Math.sin(t*1.3)*(sail?.5:.15)-.35*(t>SET?Math.exp(-(t-SET)*4)*Math.sin((t-SET)*14):0);
   const ax=lerp(-46,0,1-Math.pow(1-cl(t/1.05),2.2)),c=cont(t);train.position.x=ax;our.rotation.set(0,0,0);
   if(t>=SET){ship.updateMatrixWorld();our.position.copy(ship.localToWorld(slot.clone()));our.rotation.copy(ship.rotation);}else{our.position.copy(c.p);our.rotation.x=c.sw;if(t<2)our.position.x=ax;}
   const h=CH/2+.35;if(t<2)set(lerp(TOP,C0.y+h,seg(t,.55,1.85)),-16);else if(t<5.75)set(c.p.y+h,c.p.z,c.z,t<SET?c.sw:0);else set(lerp(C1.y+h,TOP,seg(t,5.75,6.9)),C1.z);
   gl(t,sail?10:-6,sail?46:40,sail?14:22);pf(C1,(t-SET)/.8);w.shoot(t,track(sail?KB:KA,t),sail?[0,0,15]:[10,0,-15],[[1.9,.12],[SET,.5]]);
  }};}
