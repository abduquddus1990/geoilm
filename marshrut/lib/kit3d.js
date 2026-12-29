// 3D sahna to'plami: osmon, quyosh, konteyner, temir yo'l, poyezd, kranlar, richtraktor, kema, dengiz, tog'lar.
import * as THREE from 'three';
import {W,H,cl,ss,lerp,$} from './util.js';
export const V=(x,y,z)=>new THREE.Vector3(x,y,z);
let ren,skyMat,envT;const SUN=V(-.55,.62,-.42).normalize();
let sd=11;export const seed=s=>{sd=s},rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
const skyM=()=>new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{S:{value:SUN}},
 vertexShader:`varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 d;uniform vec3 S;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p*=2.1;a*=.5;}return s;}
 void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(vec3(.70,.85,.93),vec3(.10,.36,.78),pow(y,.55));c=mix(c,vec3(.95,.9,.8),exp(-y*16.)*.35);
 if(v.y>.01){vec2 q=v.xz/(v.y+.12)*1.5;float k=smoothstep(.52,.78,fb(q+3.))*smoothstep(.01,.12,v.y);c=mix(c,vec3(1.),k*.8);}
 float s=max(dot(v,S),0.);c+=vec3(1.,.85,.6)*(pow(s,600.)*8.+pow(s,12.)*.15);gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});

export function initStage(){ren=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});ren.setSize(W,H);$('stage').append(ren.domElement);
 ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFShadowMap;ren.toneMapping=THREE.ACESFilmicToneMapping;
 const es=new THREE.Scene(),m=skyM();m.toneMapped=false;es.add(new THREE.Mesh(new THREE.SphereGeometry(100,48,32),m));envT=new THREE.PMREMGenerator(ren).fromScene(es,0,.1,500).texture;}
export const std=(c,r=.65,m=.05)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
export const sh=o=>{o.castShadow=o.receiveShadow=true;return o;};
export const canvas=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;};
// ---- konteynerlar
export const CL=12,CH=4.7,CW=4.7;
const ribs=canvas(512,192,(x,w,h)=>{x.fillStyle='#fff';x.fillRect(0,0,w,h);for(let i=0;i<32;i++){const X=16+i*15;const g=x.createLinearGradient(X,0,X+15,0);g.addColorStop(0,'#fff');g.addColorStop(.35,'#fff');g.addColorStop(.5,'#a9a9a9');g.addColorStop(.85,'#c9c9c9');g.addColorStop(1,'#fff');x.fillStyle=g;x.fillRect(X,14,15,h-28);}
 x.strokeStyle='#8f8f8f';x.lineWidth=6;x.strokeRect(3,3,w-6,h-6);for(let i=0;i<60;i++){x.fillStyle=`rgba(90,60,40,${rnd()*.12})`;x.fillRect(rnd()*w,rnd()*h,2+rnd()*5,8+rnd()*40);}});
const door=canvas(192,192,(x,w,h)=>{x.fillStyle='#f4f4f4';x.fillRect(0,0,w,h);x.strokeStyle='#777';x.lineWidth=6;x.strokeRect(4,4,w-8,h-8);x.beginPath();x.moveTo(w/2,0);x.lineTo(w/2,h);x.stroke();x.strokeStyle='#ddd';x.lineWidth=5;for(const X of [40,72,120,152]){x.beginPath();x.moveTo(X,10);x.lineTo(X,h-10);x.stroke();x.fillStyle='#555';x.fillRect(X-8,h*.62,16,8);}});
const mR=new THREE.MeshStandardMaterial({map:ribs,roughness:.6,metalness:.1}),mD=new THREE.MeshStandardMaterial({map:door,roughness:.6,metalness:.1});const cMat=[mD,mD,mR,mR,mR,mR];
const cGeo=new THREE.BoxGeometry(CL,CH,CW);
const PAL=['#2f6fb5','#1f8a8a','#a8433a','#3b4f78','#d9dde2','#5b7d4b','#8a5a9b','#c9a13b','#39708f','#7d8794'].map(c=>new THREE.Color(c));
const flagSide=canvas(1024,400,(x,w,h)=>{x.fillStyle='#ff7a00';x.fillRect(0,0,w,h);for(let i=0;i<32;i++){const X=32+i*30;x.fillStyle='rgba(120,40,0,.28)';x.fillRect(X+15,26,9,h-52);x.fillStyle='rgba(255,220,160,.25)';x.fillRect(X+3,26,6,h-52);}x.strokeStyle='#b34f00';x.lineWidth=14;x.strokeRect(7,7,w-14,h-14);
 const fx=90,fy=90,fw=400,fh=220,b=fh/3;x.fillStyle='#fff';x.fillRect(fx-10,fy-10,fw+20,fh+20);x.fillStyle='#0099B5';x.fillRect(fx,fy,fw,b);x.fillStyle='#fff';x.fillRect(fx,fy+b,fw,b);x.fillStyle='#1EB53A';x.fillRect(fx,fy+2*b,fw,b);x.fillStyle='#CE1126';x.fillRect(fx,fy+b-4,fw,8);x.fillRect(fx,fy+2*b-4,fw,8);
 x.fillStyle='#fff';x.beginPath();x.arc(fx+50,fy+35,25,0,7);x.fill();x.fillStyle='#0099B5';x.beginPath();x.arc(fx+60,fy+35,23,0,7);x.fill();x.fillStyle='#fff';
 for(let r=0;r<3;r++)for(let k=0;k<5;k++){if(r==0&&k<2||r==1&&k<1)continue;x.save();x.translate(fx+96+k*17,fy+17+r*18);x.beginPath();for(let j=0;j<10;j++){const R=j%2?2.8:7,a=-Math.PI/2+j*Math.PI/5;x.lineTo(Math.cos(a)*R,Math.sin(a)*R);}x.fill();x.restore();}
 x.fillStyle='#fff';x.font='900 92px M';x.textAlign='center';x.fillText('GEOILM',756,196);x.font='800 50px M';x.fillText('TOSHKENT',756,276);});

/** Bitta 3D sahna. Barcha yasovchi funksiyalar shu sahnaga bog'langan. */
export function makeWorld({haze='#cfe4ee',fog=.00042,shadow=120,env=.55}={}){
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(40,W/H,1,9000);scene.fog=new THREE.FogExp2(haze,fog);scene.environment=envT;scene.environmentIntensity=env;
const sky=new THREE.Mesh(new THREE.SphereGeometry(7000,48,32),skyM());scene.add(sky);
const sun=new THREE.DirectionalLight('#fff0d6',3.4);sun.castShadow=true;sun.shadow.mapSize.set(3072,3072);Object.assign(sun.shadow.camera,{left:-shadow,right:shadow,top:shadow,bottom:-shadow,near:10,far:600});sun.shadow.bias=-.0006;sun.shadow.normalBias=.12;scene.add(sun,sun.target);
const group=()=>{const g=new THREE.Group();scene.add(g);return g;};
// balkalar (rang bo'yicha instansiya)
const BM=new Map();function beam(g,a,b,w,col,w2=w){const k=g.uuid+col;if(!BM.has(k))BM.set(k,{g,col,L:[]});const d=b.clone().sub(a),l=d.length();const m=new THREE.Matrix4(),z=d.normalize();
 const up=Math.abs(z.y)>.95?V(1,0,0):V(0,1,0),x=V(0,0,0).crossVectors(up,z).normalize(),y=V(0,0,0).crossVectors(z,x);m.makeBasis(x.multiplyScalar(w),y.multiplyScalar(w2),z.clone().multiplyScalar(l));m.setPosition(a.clone().add(b).multiplyScalar(.5));BM.get(k).L.push(m);}
const bx=(g,x,y,z,w,h,d,c)=>beam(g,V(x,y,z-d/2),V(x,y,z+d/2),w,c,h);
const WH=new Map();function wheel(g,x,y,z,r,w){if(!WH.has(g))WH.set(g,[]);WH.get(g).push(new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromAxisAngle(V(1,0,0),Math.PI/2),V(r,w,r)));}
function flush(){for(const {g,col,L} of BM.values()){const im=sh(new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),std(col,.5,.15),L.length));L.forEach((m,i)=>im.setMatrixAt(i,m));im.frustumCulled=false;g.add(im);}BM.clear();
 for(const [g,L] of WH){const im=sh(new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,18),std('#1b1d21',.7),L.length));L.forEach((m,i)=>im.setMatrixAt(i,m));im.frustumCulled=false;g.add(im);}WH.clear();}
function boxes(g,L,pal=PAL){const im=sh(new THREE.InstancedMesh(cGeo,cMat,L.length));const m=new THREE.Matrix4();L.forEach(([x,y,z],i)=>{m.setPosition(x,y,z);im.setMatrixAt(i,m);im.setColorAt(i,pal[Math.floor(rnd()*pal.length)]);});im.frustumCulled=false;g.add(im);return im;}
/** Bizning to'q sariq konteyner */
function ours(){const dO=new THREE.MeshStandardMaterial({map:door,color:'#ff7a00',roughness:.5}),rO=new THREE.MeshStandardMaterial({map:ribs,color:'#ff7a00',roughness:.5}),fO=new THREE.MeshStandardMaterial({map:flagSide,roughness:.5});const m=sh(new THREE.Mesh(cGeo,[dO,dO,rO,rO,fO,fO]));scene.add(m);return m;}
/** Yer: rang, dog' va plita chiziqlari */
function ground(g,{y=0,w=900,d=300,z=0,col='#b9b2a4',spots=['70,65,60','235,225,205'],tiles=true,rep=[5,1.6],h=10}={}){const T=canvas(2048,1024,(x,w,h)=>{x.fillStyle=col;x.fillRect(0,0,w,h);for(let i=0;i<5000;i++){x.fillStyle=`rgba(${spots[rnd()<.5?0:1]},${rnd()*.09})`;const r=2+rnd()*22;x.beginPath();x.arc(rnd()*w,rnd()*h,r,0,7);x.fill();}
  if(tiles){x.strokeStyle='rgba(80,75,70,.35)';x.lineWidth=2;for(let i=0;i<=32;i++){x.beginPath();x.moveTo(i*64,0);x.lineTo(i*64,h);x.stroke();}for(let i=0;i<=16;i++){x.beginPath();x.moveTo(0,i*64);x.lineTo(w,i*64);x.stroke();}}});
 T.wrapS=T.wrapT=THREE.RepeatWrapping;T.repeat.set(...rep);const q=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({map:T,roughness:.92}));q.position.set(0,y-h/2,z);q.receiveShadow=true;g.add(q);return q;}
/** Temir yo'l: gauge = relslar orasi (sahna birligida) */
function rails(g,z,x0,x1,{y=0,gauge=4.2,ballast=true,sleeper='#7c6b5a'}={}){if(ballast)bx(g,(x0+x1)/2,y+.02,z,x1-x0,.3,9,'#9c9184');for(let x=x0;x<x1;x+=2.4)bx(g,x,y+.2,z,.9,.22,gauge+2.6,sleeper);for(const s of [-1,1]){bx(g,(x0+x1)/2,y+.52,z+s*gauge/2,x1-x0,.42,.2,'#7a4a33');bx(g,(x0+x1)/2,y+.75,z+s*gauge/2,x1-x0,.08,.34,'#dfe5ea');}}
function wagon(g,x,y,z,gauge=4.2){bx(g,x,y+1.95,z,13.6,.5,4.3,'#3a3f46');for(const s of [-1,1])bx(g,x,y+1.6,z+s*2.05,13.6,.8,.3,'#4a5058');bx(g,x+6.95,y+1.5,z,.7,.4,.6,'#1e2126');for(const a of [-4.4,4.4]){bx(g,x+a,y+1.35,z,3.4,.5,3.2,'#23272c');for(const o of [-1,1])for(const s of [-1,1])wheel(g,x+a+o,y+1.38,z+s*gauge/2,.62,.35);}}
/** Lokomotiv, old tomoni +x */
function loco(g,x,y,z,{body='#1f8f5a',band='#f3f5f6',low='#22372e',gauge=4.2}={}){const pr=(P,w,c,yo=0)=>{const s=new THREE.Shape();P.forEach(([a,b],i)=>s[i?'lineTo':'moveTo'](a,b));const e=new THREE.ExtrudeGeometry(s,{depth:w,bevelEnabled:true,bevelSize:.16,bevelThickness:.16,bevelSegments:2});e.translate(0,0,-w/2);const m=sh(new THREE.Mesh(e,std(c,.38,.12)));m.position.set(x,y+yo,z);g.add(m);};
 pr([[-10,2.6],[9.6,2.6],[10.2,3.4],[10,5.2],[8.4,8.1],[-9.6,8.1],[-10,7.6]],4.1,body);bx(g,x-.2,y+4.3,z,20.3,.75,4.62,band);bx(g,x-.2,y+3,z,20.2,.7,4.6,low);
 {const m=sh(new THREE.Mesh(new THREE.BoxGeometry(.16,2.1,3.7),std('#10202c',.12,.3)));m.position.set(x+9.38,y+6.6,z);m.rotation.z=.505;g.add(m);}
 for(const s of [-1,1]){bx(g,x+7.2,y+6.5,z+s*2.24,1.8,1.5,.14,'#10202c');for(let i=0;i<5;i++)bx(g,x-7+i*2.5,y+6.3,z+s*2.24,1.7,1.7,.1,low);
  const l=new THREE.Mesh(new THREE.SphereGeometry(.34,14,10),new THREE.MeshBasicMaterial({color:'#fff6cf'}));l.position.set(x+10.25,y+4.35,z+s*1.45);g.add(l);}
 bx(g,x-2,y+8.5,z,9,.7,2.6,low);bx(g,x+3.6,y+8.6,z,2.2,.9,2.2,'#454c52');bx(g,x+10.2,y+2.1,z,.6,1.1,4.2,'#c9362c');bx(g,x,y+1.7,z,19,.8,3.4,'#23272c');
 for(const a of [-6.4,6.4])for(const o of [-1.7,0,1.7])for(const s of [-1,1])wheel(g,x+a+o,y+1.55,z+s*gauge/2,.8,.4);}
/** Ilgich (spreder) + arqonlar + aravacha */
function hoist(g,top,{w=9.6,spread=1.6}={}){const tro=new THREE.Group(),spr=new THREE.Group();g.add(tro,spr);bx(tro,0,top+.6,0,w,1.6,6,'#2b2f36');bx(tro,-w*.645,top-3.2,-1,3.2,4,3.6,'#f3f5f6');bx(tro,-w*.645-1.7,top-3.4,-1,.2,2.6,3,'#1d3448');
 bx(spr,0,.55,0,12.3,.7,1.2,'#ffc51f');for(const x of [-5.9,5.9])bx(spr,x,.45,0,.8,.9,4.9,'#ffc51f');bx(spr,0,1.4,0,4.5,1.2,3,'#30343a');for(const x of [-5.9,5.9])for(const z of [-2.2,2.2])bx(spr,x,-.2,z,.5,.9,.5,'#22262b');
 const cab=[];for(const x of [-2,2])for(const z of [-1.2,1.2]){const m=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,1,6),std('#22262b'));m.castShadow=true;m.userData={x,z};g.add(m);cab.push(m);}
 return (y,z,tz=z,sw=0)=>{spr.position.set(0,y,z);spr.rotation.x=sw;tro.position.z=tz;cab.forEach(m=>{const a=V(m.userData.x,y+1.8,z+m.userData.z),b=V(m.userData.x,top,tz+m.userData.z*spread);m.position.copy(a.clone().add(b).multiplyScalar(.5));m.scale.y=a.distanceTo(b);m.quaternion.setFromUnitVectors(V(0,1,0),b.sub(a).normalize());});};}
/** Port krani (STS) */
function crane(G0,x0,col,GY=3){const g=new THREE.Group();g.position.x=x0;G0.add(g);const Y=52,A=11;
 for(const sx of [-A,A]){for(const z of [-4,-27]){beam(g,V(sx,GY+1.5,z),V(sx,Y,z),2,col);bx(g,sx,GY+1.1,z,6,2.2,2.4,'#30343a');}
  beam(g,V(sx,22,-27),V(sx,22,-4),1.7,col);beam(g,V(sx,22,-27),V(sx,Y-1,-4),1.1,col);beam(g,V(sx,Y,-29),V(sx,Y,-2),2,col);
  beam(g,V(sx,Y,-4),V(sx*.35,74,-6),1.4,col);beam(g,V(sx,Y,-27),V(sx*.35,74,-6),1.1,col);}
 for(const z of [-4,-27]){beam(g,V(-A,Y-1,z),V(A,Y-1,z),1.8,col);}
 beam(g,V(-A*.35,74,-6),V(A*.35,74,-6),1.4,col);
 for(const sx of [-4.2,4.2]){beam(g,V(sx,Y+1,-40),V(sx,Y+1,46),1.1,col,2);beam(g,V(sx,Y+5,-38),V(sx,Y+5,44),.5,col);for(let z=-38;z<44;z+=5.5){beam(g,V(sx,Y+2,z),V(sx,Y+5,z+2.75),.35,col);beam(g,V(sx,Y+5,z+2.75),V(sx,Y+2,z+5.5),.35,col);}
  beam(g,V(sx*.9,73.5,-6),V(sx,Y+5,22),.4,'#e8ecef');beam(g,V(sx*.9,73.5,-6),V(sx,Y+5,42),.4,'#e8ecef');beam(g,V(sx*.9,73.5,-6),V(sx,Y+5,-36),.4,'#e8ecef');}
 for(let z=-40;z<=46;z+=10.75)bx(g,0,Y+1,z,8.4,.7,.7,col);
 bx(g,0,Y+5,-32,8,6,10,'#eef1f3');bx(g,0,Y+8.2,-32,8.6,.5,10.6,'#aab2b8');return g;}

/** Echkisimon kran: relslar ustidan o'tadi */
function gantry(G0,x0,z0,z1,Y,col,A=17){const g=new THREE.Group();g.position.x=x0;G0.add(g);for(const z of [z0,z1]){for(const s of [-A,A]){beam(g,V(s,1.4,z),V(s*.8,Y,z),1.5,col);bx(g,s,1,z,4.4,2,2,'#30343a');}beam(g,V(-A*.8,Y-.6,z),V(A*.8,Y-.6,z),1.6,col);}
 for(const s of [-4.6,4.6]){beam(g,V(s,Y+.8,z0-5),V(s,Y+.8,z1+5),1.2,col,2.2);bx(g,s*1.28,Y+2.6,(z0+z1)/2,.12,1.6,z1-z0+9,'#ffd23d');}for(const z of [z0-5,z1+5])bx(g,0,Y+.8,z,10.4,2,1,col);bx(g,0,Y+4,z1+2,7,4.4,5,'#eef1f3');return g;}
/** Richtraktor: konteynerni oldida ko'tarib yuradi (old tomoni -z) */
function reachStacker(G0,col='#ffb21a'){const g=new THREE.Group();G0.add(g);bx(g,0,2.6,9,5.4,2.2,15,col);bx(g,0,3.9,14.5,5.6,2.6,4.5,col);bx(g,0,1.9,9,5.2,.8,15.4,'#2a2e33');bx(g,-1.7,6.1,8,2,3.4,3.2,'#f3f5f6');bx(g,-1.7,6.5,6.35,1.8,1.9,.12,'#10202c');bx(g,-2.75,6.5,8,.12,1.9,2.6,'#10202c');
 const w=[];for(const [z,r] of [[3.4,1.75],[14.6,1.4]])for(const s of [-1,1]){const m=sh(new THREE.Mesh(new THREE.CylinderGeometry(r,r,1.7,22),std('#191b1e',.85)));m.rotation.z=Math.PI/2;m.position.set(s*3,r,z);g.add(m);const c=new THREE.Mesh(new THREE.CylinderGeometry(r*.5,r*.5,1.76,14),std('#e8ecef'));c.rotation.z=Math.PI/2;c.position.copy(m.position);g.add(c);}
 const mk=(t,c)=>{const m=sh(new THREE.Mesh(new THREE.BoxGeometry(t,t*1.15,1),std(c,.45,.1)));g.add(m);return m;};const b1=mk(1.9,col),b2=mk(1.35,'#e8ecef'),cy=[mk(.55,'#9aa4ad'),mk(.55,'#9aa4ad')];const spr=new THREE.Group();g.add(spr);bx(spr,0,.55,0,12.3,.7,1.3,'#30343a');for(const x of [-5.9,5.9])bx(spr,x,.45,0,.8,.9,4.9,'#ffc51f');bx(spr,0,1.5,0,2.6,1.6,2.4,'#30343a');
 const st=(m,a,b)=>{m.position.copy(a).add(b).multiplyScalar(.5);m.scale.z=a.distanceTo(b);m.lookAt(g.localToWorld(b.clone()));};
 return {g,set(z,y){g.position.z=z;g.updateMatrixWorld(true);const P=V(0,6.4,15.5),T=V(0,y+2.3,-3.6),M=P.clone().lerp(T,.62);spr.position.set(0,y,-3.6);st(b1,P,M);st(b2,P.clone().lerp(T,.4),T);cy.forEach((c,i)=>st(c,V(i?1.7:-1.7,3.6,4.5),P.clone().lerp(T,.45).add(V(i?1.2:-1.2,-.6,0))));},reach:-3.6};}
/** Tog' tizmasi */
function ridge(x,z,w,d,h,{base='#8a9a6a',rock='#8d7a68',snow=.55,s=1}={}){const g=new THREE.PlaneGeometry(1,1,150,40);g.rotateX(-Math.PI/2);const p=g.attributes.position,col=[],A=new THREE.Color(base),B=new THREE.Color(rock),C=new THREE.Color('#f6fafc'),q=new THREE.Color();
 for(let i=0;i<p.count;i++){const a=p.getX(i)*2*s,b=p.getZ(i)*2;const r=1-Math.abs(Math.sin(a*7.3+Math.sin(b*3+s)*.9)),r2=1-Math.abs(Math.sin(a*17+b*6+s*2)),r3=1-Math.abs(Math.sin(a*41-b*13));const e=Math.pow(cl(1-Math.abs(b)),.8)*ss((1-Math.abs(p.getX(i)*2))*4);const y=e*(.35+r*.34+r2*.2+r3*.11);p.setY(i,y);q.copy(A).lerp(B,ss((y-.12)*3.6));if(snow<1)q.lerp(C,ss((y-snow+r3*.08)*7));col.push(q.r,q.g,q.b);}
 g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95}));m.scale.set(w,h,d);m.position.set(x,-1,z);scene.add(m);return m;}
function trees(L){const a=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshStandardMaterial({color:'#fff',roughness:.9,flatShading:true}),L.length),b=new THREE.InstancedMesh(new THREE.CylinderGeometry(.35,.45,1,6),std('#6b4d35'),L.length);const m=new THREE.Matrix4(),Q=new THREE.Quaternion();L.forEach(([x,z,h],i)=>{Q.setFromAxisAngle(V(0,1,0),rnd()*6);a.setMatrixAt(i,m.compose(V(x,h*.58,z),Q,V(h*.17,h*.46,h*.17)));a.setColorAt(i,new THREE.Color().setHSL(.27+rnd()*.06,.45,.26+rnd()*.12));b.setMatrixAt(i,m.compose(V(x,h*.09,z),Q,V(1,h*.2,1)));});sh(a);sh(b);a.frustumCulled=b.frustumCulled=false;scene.add(a,b);}
/** Bino, peshtoqida yozuv bilan */
function building(g,x,z,w,h,d,{wall='#ece4d6',roof='#b5533c',text='',tw=0,tcol='#fff',tbg='#1f8f5a'}={}){bx(g,x,h/2,z,w,h,d,wall);bx(g,x,h+.5,z,w+2,1.2,d+2,roof);for(let i=0;i<Math.floor(w/5);i++)bx(g,x-w/2+3+i*5,h*.4,z-d/2-.05,2.8,h*.36,.2,'#27465c');
 if(text){const T=canvas(1024,150,(c,W,H)=>{c.fillStyle=tbg;c.fillRect(0,0,W,H);c.fillStyle=tcol;c.font='900 104px M';c.textAlign='center';c.fillText(text,W/2,112);});const p=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshStandardMaterial({map:T,roughness:.6}));const sw=tw||Math.min(w*.92,h*3.2);p.scale.set(sw,sw*.1465,1);p.rotation.y=Math.PI;p.position.set(x,h+1.2+sw*.075,z-d/2-1.2);p.castShadow=true;g.add(p);bx(g,x,h+1,z-d/2-.9,sw,.3,.3,'#555');}}
/** Konteyner kemasi; qaytaradi: guruh va bizning konteyner uyasi */
function containerShip(){const ship=group(),DK=13;
{const N=64,M=14,hB=-4,hT=16,Lh=78,B=17;const pos=[],uv=[],idx=[];const hullT=canvas(4,1024,(x,w,h)=>{const Y=y=>h*(1-(y-hB)/24);x.fillStyle='#15335e';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.fillRect(0,Y(2.5),w,h);x.fillStyle='#b3261e';x.fillRect(0,Y(1.7),w,h);});const c1=new THREE.Color('#b3261e'),c2=new THREE.Color('#ffffff'),c3=new THREE.Color('#15335e');
 const hw=(s,k)=>{const st=lerp(.60,.80,k);let f=1;if(s>st){const u=(s-st)/(1-st);f=Math.pow(Math.max(0,1-Math.pow(u,lerp(1.5,2.3,k))),lerp(1,.75,k));}if(s<.12)f*=lerp(lerp(.55,1,k),1,s/.12);return B*f;};
 for(const sg of [-1,1])for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){const s=i/N,k=j/M,y=lerp(hB,hT,k)+(k>.99?3.2*ss((s-.82)/.14):0);const x=-Lh+2*Lh*s+(-6*(1-k)*(1-k)+6*k)*Math.pow(s,10);pos.push(x,y,sg*hw(s,k));uv.push(.5,(y-hB)/24);}
 const R=(N+1)*(M+1);for(let q=0;q<2;q++)for(let j=0;j<M;j++)for(let i=0;i<N;i++){const a=q*R+j*(N+1)+i,b=a+1,c=a+N+1,d=c+1;q?idx.push(a,b,c,b,d,c):idx.push(a,c,b,b,c,d);}
 for(let j=0;j<M;j++){const a=j*(N+1),b=a+N+1;idx.push(a,a+R,b,a+R,b+R,b);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
 ship.add(sh(new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:hullT,roughness:.42,metalness:.1,side:THREE.DoubleSide}))));
 const sp=new THREE.Shape();for(let i=0;i<=N;i++){const s=i/N;sp[i?'lineTo':'moveTo'](-Lh+2*Lh*s+5*Math.pow(s,10),-hw(s,.9)+.2);}for(let i=N;i>=0;i--){const s=i/N;sp.lineTo(-Lh+2*Lh*s+5*Math.pow(s,10),hw(s,.9)-.2);}
 const dk=new THREE.Mesh(new THREE.ShapeGeometry(sp),std('#8c4a3c',.85));dk.rotation.x=-Math.PI/2;dk.position.y=DK;dk.receiveShadow=true;ship.add(dk);
 const nm=canvas(1024,160,(x,w,h)=>{x.clearRect(0,0,w,h);x.fillStyle='#fff';x.font='900 130px M';x.textAlign='center';x.fillText('GEOILM LINE',w/2,124);});
 for(const sg of [-1,1]){const p=new THREE.Mesh(new THREE.PlaneGeometry(56,8.2),new THREE.MeshStandardMaterial({map:nm,transparent:true,roughness:.5}));p.position.set(-12,8.2,sg*17.12);if(sg<0)p.rotation.y=Math.PI;ship.add(p);}
 // superstructure
 const T=-58;for(let f=0;f<7;f++){bx(ship,T,DK+2+f*3.8,0,11-f*.35,3.4,28,'#f4f6f7');bx(ship,T,DK+3.9+f*3.8,0,12.4-f*.35,.4,29.4,'#dfe4e8');for(let z=-11;z<=11;z+=3.6){bx(ship,T,DK+2.4+f*3.8,z,11.2-f*.35,1.1,1.6,'#20364a');}for(const sg of [-1,1])for(let x=-3.4;x<=3.4;x+=3.4)bx(ship,T+x,DK+2.4+f*3.8,sg*14,1.6,1.1,.3,'#20364a');}
 bx(ship,T+.5,DK+29.4,0,9,3.6,37,'#f4f6f7');bx(ship,T+.6,DK+29.9,0,9.3,1.6,35.5,'#132433');bx(ship,T+.5,DK+31.6,0,10,.6,37.6,'#dfe4e8');beam(ship,V(T,DK+31,0),V(T,DK+42,0),.9,'#f4f6f7');bx(ship,T,DK+38,0,.7,.5,8,'#f4f6f7');bx(ship,T,DK+41,0,4.5,.6,.7,'#e8432f');
 bx(ship,-70,DK+13,0,7,26,9,'#15335e');bx(ship,-70,DK+22,0,7.2,5,9.2,'#ff7a00');for(const z of [-2,2])beam(ship,V(-70,DK+25,z),V(-71,DK+30,z),1.1,'#22262b');
 for(const sg of [-1,1]){beam(ship,V(-76,DK+3.9,sg*16.6),V(50,DK+3.9,sg*16.9),.16,'#e8ecef');}beam(ship,V(70,DK,0),V(70,DK+15,0),.7,'#f4f6f7');
}

 const BAYS=[-39,-26,-13,0,13,26,39,52],slot=V(0,DK+.4+2*(CH+.06)+CH/2,-12.75);const L=[];BAYS.forEach((x,b)=>{const nr=b==7?4:6;for(let r=0;r<nr;r++){const z=(r-(nr-1)/2)*5.1;let n=b==7?2:[3,4,4,4,4,3][r]+(b==1||b==5?1:0)-(rnd()<.18?1:0);if((b>=2&&b<=4)&&r==0)n=2;for(let k=0;k<n;k++)L.push([x,DK+.4+CH/2+k*(CH+.06),z]);}bx(ship,x+6.5,DK+6,0,.5,12,nr*5.2,'#6d747c');});boxes(ship,L);return {ship,slot};}
/** Dengiz (kema markazi z=20.5 da turadi) */
function ocean(){const U={T:{value:0},sx:{value:0},sp:{value:0},foamQ:{value:1},turq:{value:1}};

const seaM=new THREE.MeshStandardMaterial({color:'#0b4a86',roughness:.16,metalness:0,envMapIntensity:1.05});
seaM.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 wP;').replace('#include <begin_vertex>','#include <begin_vertex>\nwP=(modelMatrix*vec4(position,1.)).xyz;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
 varying vec3 wP;uniform float T,sx,sp,foamQ,turq;
 float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
 float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
 float hgt(vec2 p){p+=vec2(vn(p*.021),vn(p*.019+40.))*46.;float s=0.;s+=sin(p.x*.09+p.y*.13+T*1.1)*.55;s+=sin(-p.x*.16+p.y*.11+T*1.5)*.35;float a=.55;vec2 q=p*.22;mat2 R=mat2(.8,.6,-.6,.8);for(int i=0;i<4;i++){s+=a*(1.-abs(2.*vn(q+vec2(T*.5,-T*.35)*(1.+float(i)*.4))-1.));q=R*q*2.03;a*=.5;}return s;}
 float foamF=0.;`)
 .replace('#include <color_fragment>',`#include <color_fragment>
 vec2 wp=wP.xz+vec2(sx,0.);float dC=length(cameraPosition-wP);
 float hh=hgt(wp);diffuseColor.rgb=mix(vec3(.004,.075,.21),vec3(.01,.22,.36),smoothstep(-.3,1.6,hh));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.015,.36,.40),turq*exp(-max(wP.z,0.)/60.)*.75);
 float fn=vn(wp*.55+T*.3)*.6+vn(wp*1.4-T*.4)*.4;
 // quay foam
 foamF+=foamQ*smoothstep(3.2,.0,wP.z+fn*2.5-1.)*.55;
 // ship foam
 float X=wP.x,Z=abs(wP.z-20.5);float bw=X>16.?17.*(1.-pow(clamp((X-16.)/57.,0.,1.),1.5)):17.;
 float inl=step(-80.,X)*step(X,76.);float e=Z-bw;foamF+=inl*smoothstep(2.6+sp*3.,0.,e+fn*2.)*(.35+sp*.6);
 if(sp>.01){float bk=72.-X;if(bk>0.){float arm=Z-(6.+bk*.30);float wdt=3.+bk*.055;foamF+=sp*exp(-arm*arm/(wdt*wdt))*smoothstep(.36,.75,fn)*1.15*exp(-bk/330.);foamF+=sp*smoothstep(bk*.30+8.,0.,Z)*smoothstep(.62,.95,fn)*.35*step(bw,Z);}
  float sb=-76.-X;if(sb>0.){float w=15.+sb*.05;foamF+=sp*smoothstep(w,w*.45,Z)*mix(1.,smoothstep(.34,.7,fn),clamp(sb/70.,0.,1.))*exp(-sb/300.);}}
 foamF+=smoothstep(1.62,2.1,hh)*.3*smoothstep(600.,100.,dC);
 foamF=clamp(foamF,0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.94,.97),foamF);`)
 .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.12,.3,clamp(dC/900.,0.,1.)),.9,foamF);')
 .replace('#include <normal_fragment_maps>',`{float ep=max(.25,dC*.0022);float h0=hgt(wp),hx=hgt(wp+vec2(ep,0.)),hz=hgt(wp+vec2(0.,ep));float am=1.05/(1.+dC*.0022);vec3 wn=normalize(vec3(-(hx-h0)/ep*am,1.,-(hz-h0)/ep*am));normal=normalize((viewMatrix*vec4(wn,0.)).xyz);}`);};

 const sea=new THREE.Mesh(new THREE.PlaneGeometry(14000,14000),seaM);sea.rotation.x=-Math.PI/2;sea.receiveShadow=true;scene.add(sea);return U;}
const isl=group();
function island(x,z,r,h,c){const g=new THREE.PlaneGeometry(2,2,90,90);g.rotateX(-Math.PI/2);const p=g.attributes.position,col=[];const n2=(a,b)=>Math.sin(a*3.1+z)*Math.cos(b*2.7+x)*.5+Math.sin(a*7.3+b*5.1)*.25+Math.sin(a*15+b*13+2)*.12+Math.sin(a*31-b*27)*.05;
 const A=new THREE.Color(c),B=new THREE.Color('#f0d9a6'),D=new THREE.Color('#8b5a41'),q=new THREE.Color();
 for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getZ(i),d=Math.hypot(a,b)*(1+.18*Math.sin(Math.atan2(b,a)*3+x));const e=cl(1-d);const y=e*(1.1+n2(a,b)*1.5)*Math.pow(e,.35);p.setY(i,Math.max(-.02,y-.03));q.copy(B).lerp(A,ss(y*4)).lerp(D,ss((y-.45)*2.2)*.8);col.push(q.r,q.g,q.b);}
 g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95}));m.scale.set(r,h,r*.55);m.position.set(x,0,z);isl.add(m);}

const pufT=canvas(128,128,(x)=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,245,225,.75)');g.addColorStop(1,'rgba(255,245,225,0)');x.fillStyle=g;x.fillRect(0,0,128,128);});
/** Qo'nish changi: qaytgan funksiyaga (joy, 0..1) beriladi */
function puff(){const P=[];for(let i=0;i<14;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:pufT,transparent:true,depthWrite:false}));scene.add(s);P.push(s);}return (c,u)=>P.forEach((s,i)=>{s.visible=u>0&&u<1;if(!s.visible)return;const a=i/14*Math.PI*2;s.position.set(c.x+Math.cos(a)*(6+u*5),c.y-CH/2+.6+u*1.5,c.z+Math.sin(a)*(2.6+u*4));s.scale.setScalar(2+u*4);s.material.opacity=.7*(1-u);});}
function gulls(n=9){const g=new THREE.BufferGeometry(),A=[];g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,.35,0,0,-.35,1.6,0,0, 0,0,-.35,0,0,.35,-1.6,0,0],3));g.computeVertexNormals();for(let i=0;i<n;i++){const m=new THREE.Mesh(g.clone(),new THREE.MeshBasicMaterial({color:'#fff',side:THREE.DoubleSide}));m.userData={a:rnd()*7,r:14+rnd()*26,h:rnd()*14,w:.35+rnd()*.3};scene.add(m);A.push(m);}
 return (t,x,y,z)=>A.forEach((m,i)=>{const u=m.userData,a=u.a+t*u.w;m.position.set(x+Math.cos(a)*u.r,y+u.h,z+Math.sin(a)*u.r);m.rotation.y=-a;const f=Math.sin(t*9+i)*.7,p=m.geometry.attributes.position;p.setY(2,f);p.setY(5,f);p.needsUpdate=true;});}
/** Kamera k=[x,y,z, nishon x,y,z]; jolts=[[vaqt,kuch]] - zarba silkinishi */
function shoot(t,k,sunAt=[0,0,0],jolts=[]){let sx=0,sy=0;for(const [q,a] of jolts)if(t>q&&t<q+.6){const e=Math.exp(-(t-q)*8)*a;sx+=Math.sin(t*71)*e;sy+=Math.cos(t*83)*e;}
 cam.position.set(k[0]+sx,k[1]+sy,k[2]);cam.lookAt(k[3],k[4],k[5]);sky.position.copy(cam.position);sun.target.position.set(...sunAt);sun.position.copy(sun.target.position).addScaledVector(SUN,300);sun.target.updateMatrixWorld();cam.updateMatrixWorld();ren.render(scene,cam);}
const proj=(x,y,z)=>{const q=V(x,y,z).project(cam);return {x:(q.x+1)/2*W,y:(1-q.y)/2*H,vis:q.z<1};};
return {scene,cam,group,beam,bx,wheel,flush,boxes,ours,ground,rails,wagon,loco,hoist,crane,gantry,reachStacker,ridge,trees,building,containerShip,ocean,island,isl,puff,gulls,shoot,proj};
}
export const getRen=()=>ren;
