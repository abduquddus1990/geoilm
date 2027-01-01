// Qizilqum shomda: haqiqiy relyefli cho'l, qum to'lqinlari, toshlar, saksovul, chang va poyezd. Davomiyligi ~8 s.
import * as THREE from 'three';
import {ss,lerp,cl,track} from '../lib/util.js';
import {V,CH,makeWorld,rnd,seed,std,sh} from '../lib/kit3d.js';
import {lamps} from '../lib/fx.js';
const H=(x,y)=>{let a=Math.sin(x*127.1+y*311.7)*43758.5453;return a-Math.floor(a);},vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);return lerp(lerp(H(i,j),H(i+1,j),f),lerp(H(i,j+1),H(i+1,j+1),f),g);};
const fb=(x,y,n=5)=>{let s=0,a=.5;for(let i=0;i<n;i++){s+=a*vn(x,y);[x,y]=[x*1.6+y*1.2+7.3,-x*1.2+y*1.6+3.1];a*=.5;}return s;};
/** Barxan: shamol tomoni yotiq, orqasi tik */
const dune=(x,z)=>{const u=x*.0135+fb(x*.006,z*.006,3)*2.6+z*.0045,p=u-Math.floor(u),c=p<.64?ss(p/.64)*.55+Math.pow(p/.64,1.5)*.45:1-ss((p-.64)/.36);return c*(.45+.9*vn(x*.004+9,z*.007))*13;};
export const hgt=(x,z)=>{const d=Math.abs(z-3),k=ss((d-13)/46);return k*(dune(x,z)+fb(x*.03,z*.03,4)*2.4)-.35+k*ss((d-260)/900)*10;};
/** tod: 'chol' | 'oydin'; stop: poyezd to'siq oldida to'xtaydi */
const STX=36;
/** Lokomotivga mayda qismlar: oyna ramkasi, tutqichlar, panjaralar, tirkagich, qor-qum tozalagich */
export function lokoDetal(w,g,z){const {beam,bx}=w;for(const s of [-1,1]){const Z=z+s*2.32;for(let x=-8.5;x<6;x+=1.55)bx(g,x,3.02,Z,.08,.62,.06,'#0f1b17');beam(g,V(-9,5.0,Z+s*.12),V(8.4,5.0,Z+s*.12),.09,'#cfd6d6');for(let x=-9;x<=8.4;x+=2.9)bx(g,x,4.92,Z+s*.05,.08,.1,.22,'#cfd6d6');
  bx(g,5.3,5,Z,1.25,3.3,.07,'#17724a');for(const q of [4.68,5.92])beam(g,V(q,3.2,Z+s*.14),V(q,6.3,Z+s*.14),.09,'#e6ebeb');for(let i=0;i<4;i++)bx(g,5.3,2.2-i*.42,z+s*(2.2+.05*i),1.3,.08,.42,'#4a5058');
  for(let i=0;i<7;i++)bx(g,-9.2+i*.34,6.4,Z,.09,1.5,.08,'#0c2c20');for(const a of [-6.4,6.4])for(const o of [-1.7,0,1.7]){bx(g,a+o,1.55,z+s*2.55,.62,.62,.2,'#8a9095');bx(g,a+o+.72,2.15,z+s*2.5,.16,.7,.16,'#b7743a');}}
 bx(g,9.5,6.65,z,.12,2.2,.12,'#1f8f5a');bx(g,10.75,2.15,z,.9,.42,.42,'#23272c');for(const s of [-1,1]){const c=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.5,16),std('#2b3036',.4,.5));c.rotation.z=Math.PI/2;c.position.set(10.75,2.3,z+s*1.35);g.add(sh(c));}beam(g,V(10.5,.95,z-2),V(10.5,.95,z+2),.5,'#f2c230',.9);for(let i=-3;i<=3;i+=2)bx(g,10.78,.95,z+i*.55,.06,.86,.5,'#1c1f22');
 bx(g,-5.5,9.1,z,1.9,.16,1.9,'#20252a');bx(g,-2.6,9.1,z,1.9,.16,1.9,'#20252a');bx(g,.3,9.1,z,1.9,.16,1.9,'#20252a');for(const s of [-.5,.5])beam(g,V(6.6,8.55,z+s),V(7.9,8.6,z+s),.16,'#d8b25a');}
/** Yo'l oxiridagi to'siq va qizil svetofor */
function tosiq(w,x){const {beam,bx,scene}=w;const g=w.group();for(const z of [-3.2,9.2])bx(g,x,2.4,z,.7,4.8,.7,'#e9e5dc');for(let i=0;i<8;i++)beam(g,V(x,4.1,-3.2+i*1.55),V(x,4.1,-3.2+(i+1)*1.55),.75,i%2?'#f4f1ea':'#d6281f');
 beam(g,V(x+1,0,12.4),V(x+1,13.5,12.4),.34,'#3a3f45');bx(g,x+.9,13,12.4,.9,3.1,1.7,'#14171a');const L=lamps(scene);L.add(x+1.4,13.6,12.4,'#ff2a1c',.25,.9,.9,16);L.add(x+.5,13.6,11.5,'#ff2a1c',.7,.9,.2,16);L.done();const l=new THREE.PointLight('#ff3a24',60,26,1.6);l.position.set(x+2.6,13.2,10.4);scene.add(l);}
export default function({tod='chol',stop=false}={}){seed(33);const NT=tod=='oydin',w=makeWorld({tod,shadow:120,fog:NT?.0021:.00062,...(NT?{env:.2,haze:'#26395c'}:{})}),{scene,cam}=w;
 // yer
 const sand=o=>{const m=new THREE.MeshStandardMaterial({color:'#d59a5e',roughness:.96});m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 wP,wN;').replace('#include <begin_vertex>','#include <begin_vertex>\nwP=(modelMatrix*vec4(position,1.)).xyz;wN=normal;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
   varying vec3 wP,wN;float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
   float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
   float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,-1.2,1.2,1.6)*p+3.7;a*=.5;}return s;}
   float rip(vec2 p,float d){float q=p.x*2.1+p.y*.5+fb(p*.16)*7.5;float s=sin(q),r=.5+.5*s;r=pow(r,1.6);float k=smoothstep(150.,25.,d);float s2=.5+.5*sin(q*.27+fb(p*.05)*5.);return r*.16*k*(.4+.6*vn(p*.09))+s2*.34*smoothstep(600.,90.,d)+fb(p*1.9)*.16*smoothstep(110.,20.,d);}`)
   .replace('#include <color_fragment>',`#include <color_fragment>
   float dC=length(cameraPosition-wP);vec2 q2=wP.xz;float n1=fb(q2*.013),n2=fb(q2*.21+5.),up=clamp(wN.y,0.,1.);
   vec3 A=vec3(.70,.40,.19),B=vec3(.52,.27,.125),D=vec3(.80,.52,.29);diffuseColor.rgb=mix(B,A,smoothstep(.28,.62,n1));diffuseColor.rgb=mix(diffuseColor.rgb,D,smoothstep(.45,.75,n2)*.5);
   diffuseColor.rgb*=.86+.28*h2(floor(q2*14.))*smoothstep(70.,14.,dC)+.10*fb(q2*3.);
   float gr=smoothstep(.62,.74,fb(q2*.55+20.))*smoothstep(.9,.99,up)*smoothstep(260.,30.,dC);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.19,.12),gr*.55);
   float rl=smoothstep(11.,7.5,abs(wP.z-3.+(n2-.5)*4.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.38,.28)*(.55+.9*h2(floor(q2*3.2))*vn(q2*6.)+.2*h2(floor(q2*8.))),rl*.7);`)
   .replace('#include <normal_fragment_maps>',`{float e=max(.05,dC*.0016);float r0=rip(wP.xz,dC),rx=rip(wP.xz+vec2(e,0.),dC),rz=rip(wP.xz+vec2(0.,e),dC);vec3 n=normalize(normalize(wN)+vec3(-(rx-r0)/e,0.,-(rz-r0)/e)*.85);normal=normalize((viewMatrix*vec4(n,0.)).xyz);}`);};return m;};
 const ter=(W0,D0,nx,nz,cx,cz,dy=0)=>{const g=new THREE.PlaneGeometry(W0,D0,nx,nz);g.rotateX(-Math.PI/2);g.translate(cx,0,cz);const p=g.attributes.position,N=g.attributes.normal,e=.8;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),h=hgt(x,z);p.setY(i,h+dy);const v=V(-(hgt(x+e,z)-hgt(x-e,z))/(2*e),1,-(hgt(x,z+e)-hgt(x,z-e))/(2*e)).normalize();N.setXYZ(i,v.x,v.y,v.z);}const m=new THREE.Mesh(g,sand());m.receiveShadow=true;m.castShadow=true;scene.add(m);return m;};
 ter(900,520,520,300,60,60);ter(3200,2400,460,360,0,900,-2.4);ter(9000,6000,200,140,0,1800,-9);
 // uzoq tog'lar
 w.ridge(-900,2500,3600,800,330,{base:'#8a5a42',rock:'#6d4a44',snow:2,s:1.4});w.ridge(1300,3100,3800,900,470,{base:'#8f6048',rock:'#70505a',snow:2,s:2.3});
 // temir yo'l va telegraf ustunlari
 const g=w.group(),tr=w.group();w.rails(g,3,-420,520,{sleeper:'#6d5a4a'});for(let x=-400;x<=500;x+=46){const z=17,y=hgt(x,z);w.beam(g,V(x,y-1,z),V(x,y+13,z),.42,'#4a3a2e');w.beam(g,V(x,y+11.4,z-2.6),V(x,y+11.4,z+2.6),.26,'#4a3a2e');}
 {const P=[];for(const o of [-2.4,2.4])for(let x=-400;x<500;x+=46){const a=hgt(x,17)+11.7,b=hgt(x+46,17)+11.7;for(let i=0;i<8;i++){const f=u=>V(x+46*u,lerp(a,b,u)-1.5*4*u*(1-u),17+o);const s=f(i/8),e=f((i+1)/8);P.push(s.x,s.y,s.z,e.x,e.y,e.z);}}const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));scene.add(new THREE.LineSegments(G,new THREE.LineBasicMaterial({color:'#2c2320'})));}
 // toshlar
 {const N=520,R=new THREE.IcosahedronGeometry(1,1),p=R.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.72+.5*vn(x*2.1+5,y*2.1+z*3);p.setXYZ(i,x*k,y*k*.7,z*k);}R.computeVertexNormals();const im=sh(new THREE.InstancedMesh(R,new THREE.MeshStandardMaterial({color:'#fff',roughness:.95,flatShading:true}),N)),m=new THREE.Matrix4();
  for(let i=0;i<N;i++){let x,z;do{x=-130+rnd()*420;z=-62+rnd()*190;}while(Math.abs(z-3)<9);const s=.16+Math.pow(rnd(),5)*2.4;im.setMatrixAt(i,m.compose(V(x,hgt(x,z)+s*.12,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd()*.6,rnd()*6,rnd()*.6)),V(s*(1+rnd()*.6),s,s)));im.setColorAt(i,new THREE.Color().setHSL(.06+rnd()*.03,.28,.20+rnd()*.16));}im.frustumCulled=false;scene.add(im);}
 // saksovul: egri shoxlar va mayda novdalar
 {const S=[],T=[];const tw=(p,d,n,q)=>{for(let i=0;i<n;i++)T.push([p(rnd()),V(d.x*.5+(rnd()-.5)*1.5,.55-rnd()*1.15,d.z*.5+(rnd()-.5)*1.5).normalize(),q*(.35+rnd()*.5)]);};
  const br=(a,d,l,r,k,q)=>{let p=a.clone(),e=d.clone();for(let i=0;i<2;i++){const b=p.clone().addScaledVector(e,l/2);S.push([p,b,r*(1-i*.18)]);const P=p.clone();if(k<2)tw(u=>P.clone().lerp(b,u),e,k?4:9,q);p=b;e.add(V((rnd()-.5)*.7,(rnd()-.4)*.4,(rnd()-.5)*.7)).normalize();}if(k<=0)return;for(let i=0;i<3;i++)br(p,e.clone().multiplyScalar(.8).add(V((rnd()-.5)*1.7,.05+rnd()*.45,(rnd()-.5)*1.7)).normalize(),l*(.55+rnd()*.3),r*.6,k-1,q);};
  for(let i=0;i<92;i++){let x,z;do{x=-120+rnd()*380;z=-58+rnd()*150;}while(Math.abs(z-3)<13);const s=1+rnd()*1.3,n=2+Math.floor(rnd()*2.5);for(let j=0;j<n;j++){const a=j/n*6.28+rnd();br(V(x,hgt(x,z)-.2,z),V(Math.cos(a)*.75,.8,Math.sin(a)*.75).normalize(),.95*s,.15*s,2,s);}}
  const mk=(G,L,mat,f)=>{const im=sh(new THREE.InstancedMesh(G,mat,L.length)),m=new THREE.Matrix4();L.forEach((q,i)=>im.setMatrixAt(i,f(q,m)));im.frustumCulled=false;scene.add(im);};
  mk(new THREE.CylinderGeometry(.7,1,1,5),S,std('#5a4636',.95),([a,b,r],m)=>m.compose(a.clone().add(b).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize()),V(r,a.distanceTo(b),r)));
  mk(new THREE.ConeGeometry(.05,1,3),T,std('#7d8050',.95),([a,d,l],m)=>m.compose(a.clone().addScaledVector(d,l/2),new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d),V(1,l,1)));}
 // poyezd
 w.loco(tr,0,0,3);lokoDetal(w,tr,3);if(stop)tosiq(w,STX+13);w.wagon(tr,-18.2,0,3);const L=[];for(let i=1;i<20;i++){w.wagon(tr,-18.2-i*14.2,0,3);if(i%7)L.push([-18.2-i*14.2,2.3+CH/2,3]);}w.boxes(tr,L);const our=w.ours();tr.add(our);our.position.set(-18.2,2.3+CH/2,3);
 {const l=lamps(tr);for(const s of [-1,1])l.add(10.5,4.35,3+s*1.45,'#ffe9b8',.5,.6,.6,14);l.done();const s=new THREE.SpotLight('#ffe0a8',700,0,.35,.8,1.15);s.position.set(11,5,3);s.target.position.set(60,0,3);tr.add(s,s.target);}
 w.flush();
 // chang: poyezd ortida ko'tariladi, quyosh nurida yonadi
 const dT=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),d=x.createImageData(128,128);for(let j=0;j<128;j++)for(let i=0;i<128;i++){const r=Math.hypot(i-64,j-64)/64,a=cl(1-r)**1.4*cl(fb(i*.05,j*.05,5)*2.1-.45),k=(j*128+i)*4;d.data[k]=d.data[k+1]=d.data[k+2]=255;d.data[k+3]=a*255;}x.putImageData(d,0,0);return new THREE.CanvasTexture(c);})();
 const DU=[];for(let i=0;i<320;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:dT,color:i%3?'#e8a566':'#f6c48a',transparent:true,depthWrite:false,rotation:rnd()*6}));scene.add(s);DU.push([s,rnd(),rnd(),rnd(),rnd()<.5?-1:1]);}
 const SP=30,X0=-70,xT=t=>stop?STX-46*Math.pow(1-cl(t/3.1),1.9):X0+SP*t;
 const setDust=t=>DU.forEach(([s,a,b,c,sg],i)=>{const life=2.6,ph=(t/life+a),k=ph-Math.floor(ph),tb=t-k*life,x=xT(tb)-b*190+9;s.position.set(x-k*7,1+k*(3+c*5),3+(i%3?-1:1)*(3+k*(5+c*11)));const q=2.4+k*(7+c*9);s.scale.set(q*1.7,q,1);s.material.opacity=(stop?.5*(1-.9*ss(t/3)):.72)*(NT?.25:1)*ss(k*6)*Math.pow(1-k,1.3)*(.5+.5*ss(b*4));});
 // havodagi mayda qum
 const N=900,PP=new Float32Array(N*3),pr=Array.from({length:N},()=>[rnd(),rnd(),rnd(),rnd()]),pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(PP,3));const pts=new THREE.Points(pg,new THREE.PointsMaterial({color:'#ffcf94',size:.11,transparent:true,opacity:NT?.12:.55,depthWrite:false}));pts.frustumCulled=false;scene.add(pts);
 return {w,tag:()=>[tr.position.x-18.2,9.4,3],render(t){const x=xT(t);tr.position.x=x;setDust(t);
  // kamera: 0-3.4 baland, poyezd qum orasidan keladi; keyin past, yonma-yon uchish
  let K,f={};if(stop){const k=ss(t/3.9);K=[lerp(STX+40,STX+31,k),lerp(13,5.2,k),lerp(-44,-20,k),lerp(STX-16,STX+7,k),lerp(4,5.6,k),lerp(8,3,k)];K[1]=Math.max(K[1],hgt(K[0],K[2])+1.8);if(t>2.9&&t<3.6)K[1]+=Math.sin(t*60)*.05*(3.6-t);}
  else if(NT){const k=t/7;K=[x+lerp(52,30,k),lerp(4.5,7.5,k),lerp(-17,-26,k),x+lerp(6,-4,k),lerp(7,6.4,k),3];K[1]=Math.max(K[1],hgt(K[0],K[2])+1.8);}
  else if(t<3.7){const k=ss(t/3.7);K=[lerp(80,72,k),lerp(20,8,k),lerp(-58,-37,k),lerp(-34,30,k),lerp(4,5.5,k),lerp(14,3,k)];}
  else{const v=t-3.7,k=ss(v/4.2);K=[x+lerp(34,-2,k),lerp(3.4,13,k)+Math.sin(t*9)*.05,lerp(-19,-50,k),x+lerp(2,-34,k),lerp(4.8,6.4,k),lerp(3,14,k)];K[1]=Math.max(K[1],hgt(K[0],K[2])+1.7);f={blur:.045*(1-k*.6),cx:.4,cy:.5};}
  for(let i=0;i<N;i++){const [a,b,c,d]=pr[i];PP[i*3]=K[0]+(((a*70-t*(9+d*8))%70+70)%70)-35;PP[i*3+1]=Math.max(.2,K[1]-7+b*b*20+Math.sin(t*2+d*9)*.4);PP[i*3+2]=K[2]+2+c*44;}pg.attributes.position.needsUpdate=true;
  w.shoot(t,K,[K[0]*.5+K[3]*.5,0,10],[],f);}};}
