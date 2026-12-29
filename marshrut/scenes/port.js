// Bandar Abbos tunda, yomg'ir ostida: kran konteynerni kemaga ortadi, kema okeanga chiqadi. Davomiyligi 10 s.
import {ss,seg,lerp,win,cl,track} from '../lib/util.js';
import * as THREE from 'three';
import {lamps,cone,makeRain,makeMirror} from '../lib/fx.js';
import {V,CH,makeWorld,rnd,seed} from '../lib/kit3d.js';
export const SET=5.6,CUT=6.5;
export default function(){seed(11);const w=makeWorld({tod:'night',fog:.0015});const port=w.group(),train=w.group(),G=3,{bx,beam}=w;port.add(train);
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
 // ---- tun: chiroqlar, nur konuslari, yomg'ir, aks
 const {scene,cam}=w,LT=w.group(),CN=w.group(),A=lamps(LT),sl=new THREE.Group();ship.add(sl);const B=lamps(sl);
 const spot=(c,i,x,y,z,tx,ty,tz,a=.6,p=scene)=>{const l=new THREE.SpotLight(c,i,0,a,.7,1.2);l.position.set(x,y,z);l.target.position.set(tx,ty,tz);p.add(l,l.target);return l;};
 const kl=[spot('#ffd9a0',210,-8,49,-20,0,3,-16,.75),spot('#ffd9a0',210,6,49,26,0,18,20,.8),spot('#ffb765',150,-60,33,-39,-40,3,-20,.95),spot('#ffb765',150,60,33,-39,46,3,-22,.95),spot('#a8d4ff',230,-58,50,-6,-22,14,20,.8)];
 const sailL=spot('#ffe2b8',0,-50,75,20.5,20,20,20.5,.75);
 for(let x=-160;x<=200;x+=60){A.add(x-3,29.4,-39,'#ffb765',2.4);A.add(x+3,29.4,-39,'#ffb765',2.4);for(const q of [-3,3])cone(CN,x+q,29,-39,13,26,'#ffb765',.42);}
 for(const [x,c] of [[0,'#ff5a3c'],[-74,'#38c8ff'],[74,'#38c8ff'],[150,'#38c8ff']]){for(let z=-36;z<=44;z+=8)for(const q of [-5,5])A.add(x+q,51.2,z,z%16?'#ffe2b0':c,.5,.5,3.2,5);for(const q of [-12.2,12.2])for(let y=8;y<50;y+=7)A.add(x+q,y,-4,c,.35,2.6,.35,5);A.add(x,75,-6,'#ff2a1a',1.6,1.6,1.6,9);}
 for(const z of [-20,4,26])cone(CN,0,50,z,12,z<0?46:34,'#ffe0b0',.34);for(const x of [-74,74])cone(CN,x,50,20,13,46,'#7fd0ff',.26);
 for(let f=0;f<7;f++){for(let z=-11;z<=11;z+=3.6)if((f*5+(z+11)*3|0)%4)for(const s of [-1,1])B.add(-58+s*(5.75-f*.175),15.4+f*3.8,z,'#ffcf7a',.3,1.1,1.6,2.6);for(const s of [-1,1])for(let x=-3.4;x<=3.4;x+=3.4)if((f+x*2+s|0)%3)B.add(-58+x,15.4+f*3.8,s*14.05,'#ffcf7a',1.6,1.1,.3,2.6);}
 for(const s of [-1,1])for(let z=-15;z<=15;z+=5)B.add(-57.4+s*4.7,42.9,z,'#9fe0ff',.2,.9,3,1.1);for(let x=-70;x<=64;x+=9)for(const s of [-1,1])B.add(x,17,s*16.9*(x>50?.72:1),'#fff0c8',.6,.6,.35,5);B.add(-58,55.6,0,'#ff2a1a',1,1,1,9);B.add(70,28.5,0,'#ffffff',.9,.9,.9,8);A.done();B.done();
 our.material.forEach(m=>{m.emissive=new THREE.Color('#ff7a00');m.emissiveMap=m.map;m.emissiveIntensity=.16;});our.material[4].emissive.set('#ffffff');our.material[5].emissive.set('#ffffff');
 const rain=makeRain(scene,cam),mir=makeMirror(w.ren,scene,cam,3.02);scene.traverse(o=>{const p=o.isMesh&&o.geometry?.parameters;if(p&&p.depth===300&&p.height===10)mir.patch(o,true);else if(p&&p.width===14000)mir.patch(o,false);});
 w.pre.push(t=>{rain.set(t);mir.render(t,[rain.m]);});
 const KA=[[0,-150,150,-225,8,6,4],[1.5,-17,43,-100,.5,14,-12],[2.6,-14,42,-94,.5,18,-10],[3.8,-9,45,-80,0,30,-3],[4.9,-5,44,-52,0,29,6],[5.7,-6,40,-33,0,25.5,8],[6.5,-9,37,-27,0,25,8]];
 const KB=[[6.5,-12,34,-28,0,25,8],[7.5,-58,44,-58,4,20,11],[8.8,-146,70,-104,-4,17,14],[10.3,-214,92,-137,-12,20,17]];
 return {w,render(t){const sail=t>=CUT;U.T.value=t*1.25;port.visible=LT.visible=CN.visible=!sail;kl.forEach(l=>l.visible=!sail);sailL.intensity=sail?420:0;w.isl.position.set(sail?-(t-CUT)*26:0,0,sail?0:250);U.foamQ.value=U.turq.value=sail?0:1;U.sp.value=sail?1:0;U.sx.value=sail?(t-CUT)*30:0;
   ship.rotation.set(Math.sin(t*1.1)*(sail?.012:.003),0,Math.sin(t*.9+1)*(sail?.008:.002));ship.position.y=Math.sin(t*1.3)*(sail?.5:.15)-.35*(t>SET?Math.exp(-(t-SET)*4)*Math.sin((t-SET)*14):0);
   const ax=lerp(-46,0,1-Math.pow(1-cl(t/1.05),2.2)),c=cont(t);train.position.x=ax;our.rotation.set(0,0,0);
   if(t>=SET){ship.updateMatrixWorld();our.position.copy(ship.localToWorld(slot.clone()));our.rotation.copy(ship.rotation);}else{our.position.copy(c.p);our.rotation.x=c.sw;if(t<2)our.position.x=ax;}
   const h=CH/2+.35;if(t<2)set(lerp(TOP,C0.y+h,seg(t,.55,1.85)),-16);else if(t<5.75)set(c.p.y+h,c.p.z,c.z,t<SET?c.sw:0);else set(lerp(C1.y+h,TOP,seg(t,5.75,6.9)),C1.z);
   gl(t,sail?10:-6,sail?46:40,sail?14:22);pf(C1,(t-SET)/.8);w.shoot(t,track(sail?KB:KA,t),sail?[0,0,15]:[10,0,-15],[[1.9,.12],[SET,.5]]);
  }};}
