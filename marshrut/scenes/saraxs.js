// Saraxs: 1520 mm relsdagi vagondan 1435 mm dagisiga o'tkazish. Davomiyligi ~6.9 s.
import {ss,seg,lerp,win,cl,track} from '../lib/util.js';
import {lamps,cone} from '../lib/fx.js';
import {V,CH,makeWorld,rnd,seed} from '../lib/kit3d.js';
import * as THREE from 'three';
export const SET=5.95,C1=1.72,C2=3.25;const ZA=5,ZB=-5,GA=4.2,GB=4.2*1435/1520;
export default function(){seed(77);const w=makeWorld({tod:'dusk',fog:.0005,shadow:95});const g=w.group(),ta=w.group(),tb=w.group(),ar=w.group();
 w.ground(g,{y:-.35,w:9000,d:9000,col:'#dcb981',spots:['150,105,60','250,225,170'],tiles:false,rep:[26,26]});w.ground(g,{w:520,d:84,z:6,col:'#c9bba2',rep:[3,.5]});
 w.rails(g,ZA,-420,420,{gauge:GA});w.rails(g,ZB,-420,420,{gauge:GB,sleeper:'#b9b4aa'});
 w.gantry(g,0,-13,15,27,'#2468b2');w.gantry(g,-92,-13,15,27,'#2468b2');
 w.building(g,15,52,60,11,18,{text:'SARAXS',tw:24,wall:'#f1e2c4',roof:'#c98a4b',tbg:'#2468b2'});w.building(g,-60,58,70,12,20,{wall:'#ead9ba',roof:'#8f6a45'});
 {const L=[];for(let c=-7;c<=8;c++)for(let r=0;r<3;r++){const n=Math.floor(rnd()*3.3);for(let k=0;k<n;k++)L.push([c*13.8+6,CH/2+k*(CH+.05),27+r*5.2]);}w.boxes(g,L);}
 {const L=[];for(let i=0;i<46;i++)L.push([-600+rnd()*1200,80+rnd()*260,4+rnd()*7]);w.trees(L);}
 w.ridge(200,2300,5200,1300,330,{base:'#d9b078',rock:'#a8704a',snow:2,s:1.3});w.ridge(-2600,200,1400,5200,420,{base:'#d9b078',rock:'#a8704a',snow:2,s:.8});
 for(let i=-8;i<=0;i++){w.wagon(ta,i*14.2,0,ZA,GA);w.wagon(tb,i*14.2,0,ZB,GB);}w.loco(ta,17.4,0,ZA,{gauge:GA});w.loco(tb,17.4,0,ZB,{body:'#eef1f4',band:'#d9352b',low:'#3b4650',gauge:GB});
 {const L=[];for(const i of [-8,-7,-6,-5,-4,-3,-2,-1])L.push([i*14.2,2.2+CH/2,ZA]);w.boxes(ta,L);w.boxes(tb,[-5,-6,-7,-8].map(i=>[i*14.2,2.2+CH/2,ZB]));}
 // rels orasidagi o'lchov strelkalari
 const X=52;for(const [z,G,c] of [[ZA,GA,'#ffffff'],[ZB,GB,'#FFC83D']]){const m=new THREE.MeshBasicMaterial({color:c}),b=new THREE.Mesh(new THREE.BoxGeometry(.5,.12,G-1.2),m);b.position.set(X,1.05,z);ar.add(b);for(const s of [-1,1]){const k=new THREE.Mesh(new THREE.ConeGeometry(.55,.75,4),m);k.rotation.x=s*Math.PI/2;k.position.set(X,1.05,z+s*(G/2-.4));ar.add(k);}}
 const set=w.hoist(g,26.4,{w:8.6});const our=w.ours(),pf=w.puff();const DY=2.2+CH/2;
 {const L=lamps(w.scene);for(const x of [0,-92]){for(let z=-14;z<=16;z+=5)for(const q of [-6.1,6.1])L.add(x+q,28.4,z,'#ffe2b0',.4,.4,2.4,4);for(const q of [-13.6,13.6])for(const z of [-13,15])L.add(x+q,26,z-1,'#ffd08a',1.2,.8,.5,6);}
  for(let x=-150;x<=160;x+=52){w.beam(w.scene,V(x,0,21),V(x,19,21),.45,'#4b4a50');L.add(x,19,21,'#ffc27a',2.6,.6,1.2,6);cone(w.scene,x,18.6,21,7,18.6,'#ffb765',.3);}L.done();const l=new THREE.PointLight('#ffd9a0',120,90,1.4);l.position.set(-6,16,-24);w.scene.add(l);w.flush();}
 const A=[[0,-30,25,-58,-1,7,2],[C1,-21,18,-47,0,6.5,2]],B=[[C1,92,9.5,-.6,54,1.6,-.1],[C2,87,8.4,-.6,52,1.5,-.1]],C=[[C2,-24,20,-44,0,9.5,1],[4.6,-18,18,-40,0,11,0],[SET,-14,14,-36,0,5.5,-4],[7,-16,13,-37,3.5,4,-4]];
 return {w,dims:u=>{const o=win(u,C1+.12,C2+.1,.22);return o<=0?null:[[w.proj(X-1,3.4,ZA),o,'1520 mm','TURKMANISTON','#fff'],[w.proj(X-1,3.4,ZB),o,'1435 mm','ERON','#FFC83D']];},
  render(u){ta.position.x=lerp(-34,0,1-Math.pow(1-cl(u/1.45),2.1));ar.visible=u>C1&&u<C2;
   const up=seg(u,C2+.2,4.45),mv=seg(u,4.1,5.25),dn=seg(u,4.95,SET),top=17;const y=lerp(lerp(DY,top,up),DY,dn),z=lerp(ZA,ZB,mv),sw=Math.sin((u-4.1)*3.3)*.04*win(u,4.1,SET-.05,.5);
   const tx=u>SET+.35?2.6*Math.pow(u-SET-.35,2):0;tb.position.x=tx;
   if(u<C2)set(20,ZA);else if(u<SET+.08)set(y+CH/2+.35,z,z,sw);else set(DY+CH/2+.35+seg(u,SET+.08,SET+.8)*9,ZB);
   our.rotation.x=u<SET?sw:0;our.position.set(u<C2?ta.position.x:u<SET?0:tx,u<C2?DY:y,u<C2?ZA:z+sw*8);pf(our.position,(u-SET)/.7);
   const k=u<C1?track(A,u):u<C2?track(B,u):track(C,u);w.shoot(u,k,u>=C1&&u<C2?[45,0,0]:[0,0,5],[[C2+.2,.12],[SET,.45]]);
  }};}
