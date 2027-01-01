// Ot arava va birinchi parovozlar davri. qish=false: Angliya, yashil vodiy, arava yo'li va temir yo'l yonma-yon; qish=true: Peterburg-Moskva yo'li, qor.
import * as THREE from 'three';
import {ss,lerp,cl} from '../lib/util.js';
import {V,makeWorld,rnd,seed,std,sh,canvas} from '../lib/kit3d.js';
import {lamps} from '../lib/fx.js';
import {makeTutun} from '../lib/tutun.js';
export const G0=4.2,ZA=11,RA=3;
const cap=(g,a,b,r1,r2,m)=>{const d=b.clone().sub(a),l=d.length(),c=sh(new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,l,14),m));c.position.copy(a).addScaledVector(d,.5);c.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());g.add(c);for(const [p,r] of [[a,r1],[b,r2]]){const s=sh(new THREE.Mesh(new THREE.SphereGeometry(r,14,10),m));s.position.copy(p);g.add(s);}return c;};
const ell=(g,x,y,z,a,b,c,m,rz=0)=>{const s=sh(new THREE.Mesh(new THREE.SphereGeometry(1,24,18),m));s.scale.set(a,b,c);s.position.set(x,y,z);s.rotation.z=rz;g.add(s);return s;};
/** Ot (old tomoni +x) */
function ot(col='#6b4128'){const g=new THREE.Group(),m=std(col,.62),d=std('#1d1410',.8),l=std('#3a2417',.5);
 ell(g,0,4.75,0,2.1,1.12,.95,m);ell(g,-1.5,4.95,0,1.15,1.15,.98,m);ell(g,1.5,4.85,0,1.0,1.22,.88,m);cap(g,V(1.9,5.2,0),V(3.25,7.3,0),.82,.44,m);cap(g,V(3.2,7.35,0),V(4.55,6.55,0),.46,.27,m);ell(g,3.25,7.3,0,.55,.55,.42,m);ell(g,4.6,6.45,0,.33,.27,.26,d);
 for(const s of [-1,1]){const e=sh(new THREE.Mesh(new THREE.ConeGeometry(.14,.55,8),m));e.position.set(3.05,7.95,s*.24);g.add(e);ell(g,3.62,7.3,s*.37,.09,.09,.05,d);}
 for(let i=0;i<9;i++)ell(g,1.75+i*.17,6.15+i*.235,0,.34,.42,.13,d,-.5);cap(g,V(-2.5,5.3,0),V(-3.1,4.2,0),.24,.3,d);cap(g,V(-3.1,4.2,0),V(-3.15,2.6,0),.3,.08,d);
 // bo'yinturuq va jabduq
 const c=sh(new THREE.Mesh(new THREE.TorusGeometry(1.02,.2,10,30),l));c.position.set(1.95,5.1,0);c.rotation.y=Math.PI/2;c.rotation.x=.0;c.scale.set(.85,1.15,1);g.add(c);for(const x of [-.2])
  {const r=sh(new THREE.Mesh(new THREE.TorusGeometry(1.1,.08,8,30),l));r.position.set(x,4.75,0);r.rotation.y=Math.PI/2;g.add(r);}
 const L=[];for(const [x,s,f] of [[1.45,-1,0],[1.45,1,.5],[-1.6,-1,.72],[-1.6,1,.22]]){const a=new THREE.Group(),b=new THREE.Group();a.position.set(x,4.2,s*.52);g.add(a);cap(a,V(0,0,0),V(0,-2,0),.42,.22,m);b.position.y=-2;a.add(b);cap(b,V(0,0,0),V(0,-1.75,0),.21,.15,m);cap(b,V(.02,-1.85,0),V(.06,-2.05,0),.2,.25,d);L.push([a,b,f,x<0]);}
 return {g,yur(ph){for(const [a,b,f,hind] of L){const q=(ph+f)*6.2832,s=Math.sin(q);a.rotation.z=s*.36;b.rotation.z=(hind?-1:-1)*Math.max(0,Math.cos(q))*.75;}g.position.y=.12+Math.abs(Math.sin(ph*6.2832*2))*.07;}};}
/** Kegayli g'ildirak */
function kegay(r,n,m,mt,w=.26){const g=new THREE.Group();const t=sh(new THREE.Mesh(new THREE.TorusGeometry(r-.16,.17,8,48),m));g.add(t);const q=sh(new THREE.Mesh(new THREE.CylinderGeometry(r,r,w,48,1,true),mt));q.material.side=THREE.DoubleSide;q.rotation.x=Math.PI/2;g.add(q);const h=sh(new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.8,16),m));h.rotation.x=Math.PI/2;g.add(h);for(let i=0;i<n;i++){const a=i/n*6.2832,s=sh(new THREE.Mesh(new THREE.BoxGeometry(.13,r-.2,.16),m));s.position.set(Math.cos(a)*(r/2),Math.sin(a)*(r/2),0);s.rotation.z=a-Math.PI/2;g.add(s);}return g;}
function parovoz(w,G){const g=w.group(),wl=[];const bk=std('#15181c',.35,.5),gr=std('#1d5a3c',.35,.25),br=std('#d9a43a',.22,.9),rd=std('#a8281e',.5),wd=std('#6a4528',.8);
 const cyl=(x0,x1,y,r,m,r2=r)=>{const c=sh(new THREE.Mesh(new THREE.CylinderGeometry(r2,r,x1-x0,32),m));c.rotation.z=-Math.PI/2;c.position.set((x0+x1)/2,y,0);g.add(c);return c;};
 cyl(-3.6,4.4,4.5,1.45,gr);cyl(4.4,5.2,4.5,1.52,bk);for(const x of [-3.2,-1,1.2,3.4])cyl(x,x+.16,4.5,1.49,br);cyl(5.2,5.28,4.5,1.1,br);
 const ch=(y0,y1,r,m,r2=r,x=4.7)=>{const c=sh(new THREE.Mesh(new THREE.CylinderGeometry(r2,r,y1-y0,24),m));c.position.set(x,(y0+y1)/2,0);g.add(c);};ch(5.6,10.2,.42,bk);ch(10.2,10.9,.44,br,.72);ch(5.7,6.7,.5,br,.3,-.5);ch(5.7,6.5,.4,br,.4,1.9);
 w.bx(g,0,2.75,0,11,.5,G-.9,'#a8281e');w.bx(g,-4.3,4.6,0,1.9,3.3,2.9,'#15181c');w.bx(g,-5.6,2.95,0,2.4,.25,4.4,'#6a4528');w.bx(g,5.7,2.75,0,.5,.9,4.6,'#a8281e');
 const mk=(x,r,n)=>{for(const s of [-1,1]){const k=kegay(r,n,rd,bk);k.position.set(x,.8+r,s*G/2);g.add(k);wl.push([k,r]);}};mk(2.6,2.1,14);mk(-2.9,1.35,10);
 for(const s of [-1,1]){const c=sh(new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,1.9,18),br));c.position.set(-2.1,4.0,s*(G/2+.15));c.rotation.z=-Math.PI/2+.28;g.add(c);}
 const rod=[-1,1].map(s=>{const b=sh(new THREE.Mesh(new THREE.BoxGeometry(1,.16,.14),std('#d5dade',.25,.9)));g.add(b);b.userData.s=s;return b;});
 // tender va vagonlar
 w.bx(g,-9.6,3.6,0,5,2.3,3.8,'#1d5a3c');w.bx(g,-9.6,4.85,0,4.6,.5,3.4,'#15120f');mk(-11,1.05,8);mk(-8.2,1.05,8);for(let i=0;i<7;i++){const X=-17-i*8.4;w.bx(g,X,2.5,0,7.4,.4,4,'#3b2a1c');w.bx(g,X,4.3,0,7,3.2,4.1,i%2?'#c9a24a':'#7a2b22');w.bx(g,X,6.1,0,7.4,.35,4.5,'#2a211a');for(const q of [-2.2,0,2.2])for(const s of [-1,1])w.bx(g,X+q,4.7,s*2.08,1.3,1.4,.08,'#ffdf9a');mk(X-2.2,1.05,8);mk(X+2.2,1.05,8);}
 const L=lamps(g);L.add(5.5,6.3,0,'#ffdf9a',.3,.7,.7,9);L.done();
 return {g,yur(x){g.position.x=x;for(const [k,r] of wl)k.rotation.z=-x/r;for(const b of rod){const s=b.userData.s,a=-x/2.1+(s>0?1.57:0),p=V(2.6+Math.cos(a)*.95,2.9+Math.sin(a)*.95,s*(G/2+.4)),q=V(-1.1+Math.cos(a)*.8,3.72,s*(G/2+.3));b.position.copy(p).add(q).multiplyScalar(.5);b.scale.x=p.distanceTo(q);b.rotation.z=Math.atan2(p.y-q.y,p.x-q.x);}}};}
export default function({qish=false}={}){seed(qish?9:14);const w=makeWorld({tod:'morning',shadow:60,fog:qish?.0055:.0016,...(qish?{haze:'#d9dfe8',env:.5}:{haze:'#d9ddc8'})}),{scene}=w,g=w.group(),G=qish?G0*1524/1435:G0;
 w.ground(g,{y:-.1,w:3000,d:3000,z:900,col:qish?'#eef2f8':'#6f8d45',spots:qish?['190,205,230','255,255,255']:['50,75,25','170,185,90'],tiles:false,rep:[30,30]});w.rails(g,0,-420,420,{gauge:G,sleeper:qish?'#5b4636':'#6a503a'});
 const tr=parovoz(w,G);
 // do'nglar va daraxtlar
 const hill=(x,z,r,h,c)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(1,48,24),std(c,.95));m.scale.set(r,h,r*.6);m.position.set(x,-2,z);m.receiveShadow=true;scene.add(m);};for(const q of qish?[[-160,300,260,26,'#e6ecf5'],[180,360,300,34,'#dfe7f2']]:[[-150,230,190,30,'#7c9a4a'],[120,270,220,38,'#6d8c43'],[10,420,300,60,'#7f9b58'],[300,380,240,52,'#748f50']])hill(...q);
 if(!qish){const L=[];for(let i=0;i<70;i++)L.push([-230+rnd()*460,46+rnd()*120,9+rnd()*11]);for(let x=-200;x<200;x+=5)L.push([x+rnd()*3,26+rnd()*2,3+rnd()*1.6]);w.trees(L);
  // tuproq yo'l, g'ildirak izlari, maysa
  w.bx(g,0,.0,ZA,800,.14,8.6,'#8d6c48');for(const s of [-1,1])w.bx(g,0,.03,ZA+s*G/2,800,.14,.7,'#5f452d');w.bx(g,0,.05,ZA,800,.14,1.5,'#7f9148');
  const N=5200,im=new THREE.InstancedMesh(new THREE.ConeGeometry(.07,1,3),std('#fff',.9),N),m=new THREE.Matrix4(),e=new THREE.Euler(),q=new THREE.Quaternion();for(let i=0;i<N;i++){let x=-60+rnd()*120,z;do{z=-22+rnd()*46;}while(Math.abs(z)<5||Math.abs(z-ZA)<4.4&&Math.abs(z-ZA)>.7);const h=.5+rnd()*.9;im.setMatrixAt(i,m.compose(V(x,h*.4,z),q.setFromEuler(e.set((rnd()-.5)*.6,rnd()*6,(rnd()-.5)*.6)),V(1,h,1)));im.setColorAt(i,new THREE.Color().setHSL(.19+rnd()*.07,.42,.24+rnd()*.18));}im.receiveShadow=true;im.frustumCulled=false;scene.add(im);
  // ko'mir koni minorasi va tosh uylar
  const X=70,Z=130;for(const s of [-1,1])for(const u of [-1,1])w.beam(g,V(X+s*9,0,Z+u*7),V(X+s*2,38,Z+u*2),1.3,'#4a3626');w.bx(g,X,39,Z,8,2,8,'#4a3626');for(const y of [12,24])w.bx(g,X,y,Z,14-y*.3,1,11-y*.2,'#4a3626');for(const [x,z,s] of [[40,120,1],[98,118,1.2],[-70,112,1],[-96,126,1.2]]){w.bx(g,x,5*s,z,16*s,10*s,11*s,'#a89880');const r=sh(new THREE.Mesh(new THREE.ConeGeometry(12*s,7*s,4),std('#6b4a3c',.8)));r.rotation.y=Math.PI/4;r.position.set(x,13.4*s,z);scene.add(r);w.bx(g,x+5*s,16*s,z,1.8,6*s,1.8,'#8a5a46');}}
 else{const A=[],q=new THREE.Quaternion(),m=new THREE.Matrix4();for(let i=0;i<330;i++){let x=-260+rnd()*520,z=(rnd()<.14?-34-rnd()*14:20+rnd()*170);A.push([x,z,11+rnd()*13]);}for(const [c,k0,k1,r] of [['#2a4438',0,.46,.27],['#eef3fa',.2,.47,.17],['#2f4c3e',.26,.72,.21],['#eef3fa',.48,.73,.125],['#35543f',.52,1,.145],['#f4f8fd',.76,1.01,.075]]){const im=sh(new THREE.InstancedMesh(new THREE.ConeGeometry(1,1,9),std(c,.9),A.length));A.forEach(([x,z,h],i)=>im.setMatrixAt(i,m.compose(V(x,h*(.08+(k0+k1)/2*.92),z),q,V(h*r,h*(k1-k0),h*r))));im.frustumCulled=false;scene.add(im);}
  for(const s of [-1,1])w.bx(g,0,.25,s*6.5,800,.9,3,'#f4f7fc');for(const [x,z] of [[-50,46],[-22,60],[44,52]]){w.bx(g,x,3.4,z,13,6.8,9,'#6a4a34');const r=sh(new THREE.Mesh(new THREE.ConeGeometry(10.5,5.4,4),std('#f1f5fb',.9)));r.rotation.y=Math.PI/4;r.position.set(x,9.4,z);scene.add(r);w.bx(g,x-3,3.6,z-4.6,1.8,2,.1,'#ffcf7a');w.bx(g,x+3,3.6,z-4.6,1.8,2,.1,'#ffcf7a');const l=lamps(scene);l.add(x-3,3.6,z-4.7,'#ffc060',1.6,1.8,.1,3);l.add(x+3,3.6,z-4.7,'#ffc060',1.6,1.8,.1,3);l.done();}}
 // arava
 let ar,hr,cw=[];if(!qish){ar=new THREE.Group();scene.add(ar);const wd=std('#7a5433',.8),ir=std('#2a2624',.5,.5);w.bx(ar,0,3.75,0,8,.35,3.3,'#7a5433');for(const s of [-1,1]){for(let i=0;i<3;i++)w.bx(ar,0,4.3+i*.72,s*(1.65+i*.16),8.2,.56,.16,i%2?'#855d39':'#6f4b2d');for(let x=-3.8;x<=3.8;x+=1.9)w.beam(ar,V(x,3.7,s*1.72),V(x,6.5,s*2.16),.2,'#4e3520');w.beam(ar,V(4,3.5,s*.95),V(10.5,4.7,s*1.05),.22,'#6f4b2d');}w.bx(ar,-4,4.8,0,.16,2,3.5,'#6f4b2d');w.bx(ar,4,4.8,0,.16,2,3.5,'#6f4b2d');
   const C=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),new THREE.MeshStandardMaterial({color:'#15151a',roughness:.35,flatShading:true}),170),m=new THREE.Matrix4(),q=new THREE.Quaternion();for(let i=0;i<170;i++){const x=(rnd()-.5)*7.4,z=(rnd()-.5)*3.2;C.setMatrixAt(i,m.compose(V(x,5.5+1.1*(1-Math.abs(x)/4)*(1-Math.abs(z)/2.2)+rnd()*.3,z),q.setFromEuler(new THREE.Euler(rnd()*6,rnd()*6,0)),V(.34+rnd()*.3,.3+rnd()*.2,.34+rnd()*.25)));}sh(C);ar.add(C);
   const axl=sh(new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,G,12),ir));axl.rotation.x=Math.PI/2;axl.position.set(-.3,RA,0);ar.add(axl);for(const s of [-1,1]){const k=kegay(RA,14,wd,ir,.42);k.position.set(-.3,RA,s*G/2);ar.add(k);cw.push(k);}
   hr=ot();hr.g.position.set(10.6,0,0);ar.add(hr.g);ar.position.z=ZA;}
 const e={x:x=>0};const tut=makeTutun(scene,{n:120,life:3.2,color:qish?'#f3e6e2':'#f4f4ef',size:[1.3,11],rise:3.6,drift:[-2,0,1.2],op:.62,emit:s=>[e.x(s)+4.7,10.8,0]}),bug=makeTutun(scene,{n:40,life:1.3,color:'#ffffff',size:[.8,5],rise:.7,drift:[-1,0,-4],op:.4,emit:s=>[e.x(s)+3,1.6,-2.6]});
 w.flush();
 // qor yog'ishi
 let sn;if(qish){const N=1500,P=new Float32Array(N*3),r=Array.from({length:N},()=>[rnd(),rnd(),rnd(),rnd()]),b=new THREE.BufferGeometry();b.setAttribute('position',new THREE.BufferAttribute(P,3));const p=new THREE.Points(b,new THREE.PointsMaterial({color:'#fff',size:.3,map:canvas(32,32,x=>{const g=x.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'#fff');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,32,32);}),transparent:true,opacity:.85,depthWrite:false}));p.frustumCulled=false;scene.add(p);sn=(t,K)=>{r.forEach(([x,y,z,s],i)=>{P[i*3]=K[0]-35+(((x*70-t*(4+s*4))%70)+70)%70+Math.sin(t+s*9)*.5;P[i*3+1]=K[1]-12+(((y*34-t*(3+s*3))%34)+34)%34;P[i*3+2]=K[2]+6+z*42;});b.attributes.position.needsUpdate=true;};}
 const par=(t,X,V0)=>{e.x=s=>X+V0*s;tr.yur(X+V0*t);tut(t);bug(t);},arv=(t,x)=>{ar.visible=true;ar.position.x=x;for(const k of cw)k.rotation.z=-x/RA;hr.yur(x/5.2);ar.position.y=Math.sin(x*1.7)*.05;};
 return {w,ZA,G,
  /** parovoz kameraga qarab keladi, tutun */
  poyezd(t){if(ar)ar.visible=false;par(t,qish?-46:-34,qish?11:13);const x=tr.g.position.x,k=ss(t/5);const C=qish?[lerp(30,20,k)+t*3,lerp(3.4,8,k),lerp(-17,-25,k),x+lerp(4,-4,k),lerp(6.5,6,k),0]:[lerp(24,26,k)+t*4,lerp(2.6,4.5,k),lerp(-11,-18,k),x+3,lerp(6.4,6,k),0];sn?.(t,C);w.shoot(t,C,[x,0,0],[],{blur:.03,cx:.45,cy:.5});},
  /** arava orqadan: g'ildiraklar orasi ko'rinadi */
  arava(t,d){par(t,-300,0);const x=-6+t*3.1;arv(t,x);const k=ss(t/2.4),q=ss(d);const C=[x+lerp(lerp(22,2,k),-27,q),lerp(lerp(5,7,k),4.4,q),ZA+lerp(lerp(-44,-41,k),-3,q),x+lerp(lerp(5,4,k),0,q),lerp(5,3.4,q),ZA];w.shoot(t,C,[x,0,ZA]);return [w.proj(x-.5,1.0,ZA-G/2),w.proj(x-.5,1.0,ZA+G/2)];},
  /** yonma-yon: arava va parovoz, old tomondan */
  yonma(t){par(t,-4,5);arv(t,2+t*5);const x=6+t*5,k=ss(t/2);w.shoot(t,[x+lerp(54,47,k),lerp(7,10,k),lerp(2,6,k),x-4,4.5,5.8],[x,0,5]);return [[w.proj(x+1.2,.9,-G/2),w.proj(x+1.2,.9,G/2)],[w.proj(x+1.2,.9,ZA-G/2),w.proj(x+1.2,.9,ZA+G/2)]];}};}
