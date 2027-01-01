// Tinch okeanidagi orolcha tunda. tur: 'bayram' - palmalar va mushaklar (Kiritimati); 'sokin' - odamsiz, faqat qushlar (Beyker)
import * as THREE from 'three';
import {ss,lerp,cl} from '../lib/util.js';
import {V,makeWorld,rnd,seed,std,sh} from '../lib/kit3d.js';
import {makeMirror} from '../lib/fx.js';
import {makeFireworks} from '../lib/mushak.js';
export function orol(tur){const B=tur==='bayram';seed(B?5:9);const w=makeWorld({tod:B?'night':'oydin',fog:B?.0008:.0011,shadow:150,env:B?.12:undefined}),{scene,cam}=w;const U=w.ocean();U.foamQ.value=0;U.turq.value=.5;
 w.island(0,20.5,B?175:190,B?7:5,B?'#5b6b3a':'#8d8a5a');if(B)w.island(150,120,90,8,'#4d5f35');
 const mir=makeMirror(w.ren,scene,cam,.05);scene.traverse(o=>{if(o.isMesh&&o.geometry?.parameters?.width===14000)mir.patch(o,false);});
 // palmalar
 {const lg=new THREE.PlaneGeometry(1,1,2,10);lg.translate(0,.5,0);const p=lg.attributes.position;for(let i=0;i<p.count;i++){const v=p.getY(i),x=p.getX(i);p.setXYZ(i,x*.22*Math.sin(Math.PI*Math.min(1,v*.9+.08)),.34*Math.sin(v*2.2)-.62*v*v-Math.abs(x)*.12,v);}lg.computeVertexNormals();
  const L=[],T=[];const n=B?26:0;for(let i=0;i<n;i++){const a=rnd()*6.28,r=.15+rnd()*.42,x=Math.cos(a)*r*175,z=20.5+Math.sin(a)*r*96,h=17+rnd()*13,le=(rnd()-.5)*9;for(let k=0;k<7;k++){const q=u=>V(x+le*u*u,3+h*u,z+le*.3*u*u);w.beam(w.scene,q(k/7),q((k+1.1)/7),1.05-k*.07,'#6a5238');}
   for(let k=0;k<11;k++)L.push([x+le,3+h,z+le*.3,k/11*6.283+rnd()*.4,9+rnd()*3.5,(rnd()-.5)*.35]);}
  if(n){const im=sh(new THREE.InstancedMesh(lg,new THREE.MeshStandardMaterial({color:'#3f6a33',side:THREE.DoubleSide,roughness:.7}),L.length)),m=new THREE.Matrix4();L.forEach(([x,y,z,a,s,t],i)=>im.setMatrixAt(i,m.compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(t,a,0,'YXZ')),V(s,s,s))));im.frustumCulled=false;scene.add(im);}
  w.flush();}
 let fw,lit,birds,gl;
 if(B){fw=makeFireworks(scene,{N:240,TR:10});const c=['#ffcf5a','#ff5a4a','#5ad0ff','#ffd98a','#c98bff','#6dff9d'];let k=0;for(const [t,x,y,R] of [[-.25,-40,96,46],[.35,52,118,54],[1.0,-8,140,64],[1.5,-72,92,42],[2.0,66,86,40],[2.5,14,120,56],[3.1,-48,128,52],[3.7,40,102,48],[4.2,-14,100,50]])fw.add(V(x,y,60),V(0,1,0),t,R,c[k++%6],y-6);fw.done();
  lit=new THREE.PointLight('#fff',0,0,1.1);scene.add(lit);
  // sohildagi gulxan va odamlar soyasi
  const f=new THREE.PointLight('#ff9a4a',170,90,1.5);f.position.set(-22,9,-48);scene.add(f);const fl=new THREE.Mesh(new THREE.ConeGeometry(1.5,4.4,9),new THREE.MeshBasicMaterial({color:new THREE.Color('#ff8a30').multiplyScalar(5)}));fl.position.set(-22,5.6,-48);scene.add(fl);
  for(let i=0;i<16;i++){const a=i/16*6.28,x=-22+Math.cos(a)*(8+rnd()*5),z=-46+Math.sin(a)*(5+rnd()*3);const b=sh(new THREE.Mesh(new THREE.CapsuleGeometry(.62,1.7,4,8),std(['#b9483a','#3f6f9f','#d8c08a','#4f8a62'][i%4],.8)));b.position.set(x,5,z);scene.add(b);const h=sh(new THREE.Mesh(new THREE.SphereGeometry(.52,10,8),std('#7a543c')));h.position.set(x,7,z);scene.add(h);}}
 else{gl=w.gulls(16,'#c9d8f5');birds=[];const N=170,bg=new THREE.SphereGeometry(1,12,8);const a=sh(new THREE.InstancedMesh(bg,std('#5d6470',.8),N)),b=sh(new THREE.InstancedMesh(bg,std('#e6eaf2',.8),N)),c=sh(new THREE.InstancedMesh(new THREE.ConeGeometry(.16,.8,6),std('#d9a441'),N));for(const q of [a,b,c]){q.frustumCulled=false;scene.add(q);}
  for(let i=0;i<N;i++)birds.push([-85+rnd()*170,-70+rnd()*62,rnd()*6.28,rnd()*6]);
  birds.set=t=>{const m=new THREE.Matrix4(),Q=new THREE.Quaternion();birds.forEach(([x,z,r,f],i)=>{const e=1-Math.hypot(x/190,(z-20.5)/104.5)*1.02,y=Math.max(.6,e*5*1.05),n=Math.max(0,Math.sin(t*2.2+f))*.35;Q.setFromAxisAngle(V(0,1,0),r);const d=V(Math.sin(r),0,Math.cos(r));a.setMatrixAt(i,m.compose(V(x,y+.62,z),Q,V(.34,.36,.85)));b.setMatrixAt(i,m.compose(V(x,y+1.12-n*.6,z).addScaledVector(d,.62+n*.4),Q,V(.24,.24,.27)));c.setMatrixAt(i,m.compose(V(x,y+1.1-n*.6,z).addScaledVector(d,1.02+n*.4),Q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(1,0,0),Math.PI/2)),V(.7,.7,.7)));});for(const q of [a,b,c])q.instanceMatrix.needsUpdate=true;};}
 w.pre.push(t=>mir.render(t));
 return {w,render(u){U.T.value=u;if(fw){fw.set(u);const {g,c}=fw.glow(u);lit.color.copy(g>0?c.multiplyScalar(1/g):c);lit.intensity=Math.min(g,2)*420;lit.position.set(0,105,-20);w.shoot(u,[lerp(40,8,ss(u/5)),lerp(9,13,ss(u/5)),lerp(-250,-212,ss(u/5)),0,lerp(58,54,ss(u/5)),20]);}
  else{gl(u,0,20,-20);birds.set(u);w.shoot(u,[lerp(-46,-14,ss(u/5)),lerp(4.6,6.5,ss(u/5)),lerp(-104,-93,ss(u/5)),lerp(-4,8,ss(u/5)),lerp(15,18,ss(u/5)),20]);}}};}
export default ()=>orol('bayram');
