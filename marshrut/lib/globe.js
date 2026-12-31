// Globus dvigateli: realistik Yer -> yaqinda yorqin xarita, marshrut chiziqlari, poyezd/kema, kamera.
import * as THREE from 'three';
import {W,H,D2R,cl,ss,eio,lerp,win,$} from './util.js';
import {makePost} from './fx.js';
/** night: tun tomoni, shahar chiroqlari, bulut, "Yangi yil chizig'i" va porlash */
export async function makeGlobe({night=false}={}){
const ll2v=(lat,lon,r=1)=>new THREE.Vector3(r*Math.cos(lat*D2R)*Math.cos(lon*D2R),r*Math.sin(lat*D2R),-r*Math.cos(lat*D2R)*Math.sin(lon*D2R));
const v2ll=v=>{const n=v.clone().normalize();return [Math.asin(n.y)/D2R,Math.atan2(-n.z,n.x)/D2R];};

// ---------- renderer / scene
const ren=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});ren.setSize(W,H);ren.setPixelRatio(1);$('globe').append(ren.domElement);
ren.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene();const cam=new THREE.PerspectiveCamera(40,W/H,.001,200);scene.add(cam);
const ld=new THREE.TextureLoader();const load=u=>new Promise(r=>ld.load(u,r));
const [tG,tR,tI,bj,tM]=await Promise.all([load('assets/earth_8k'+''+'.jpg'),load('assets/region'+''+'.jpg'),load('assets/ids.png'),fetch('assets/borders.json').then(r=>r.json()),load('assets/map.jpg')]);
for(const t of [tG,tR,tM]){t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.wrapS=THREE.RepeatWrapping;}
tR.wrapS=tR.wrapT=tM.wrapS=tM.wrapT=THREE.ClampToEdgeWrapping;
tI.minFilter=tI.magFilter=THREE.NearestFilter;tI.generateMipmaps=false;
let post;const hl=new Array(12).fill(0),hc=new Array(12).fill(0).map(()=>new THREE.Color(1,1,1));
const [tN,tC]=night?await Promise.all([load('assets/night.jpg'),load('assets/clouds.jpg')]):[null,null];for(const t of [tN,tC])if(t){t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;t.anisotropy=8;}
const earthMat=new THREE.ShaderMaterial({defines:night?{TUN:1}:{},uniforms:{tN:{value:tN},tC:{value:tC},uS:{value:new THREE.Vector3(1,0,0)},uN:{value:0},uL:{value:210},uG:{value:0},uT:{value:0},tG:{value:tG},tR:{value:tR},tM:{value:tM},uMap:{value:0},tI:{value:tI},hl:{value:hl},hc:{value:hc},camP:{value:new THREE.Vector3()},Ld:{value:new THREE.Vector3(1,1,1)}},
vertexShader:`varying vec3 vN;varying vec3 vW;void main(){vN=normalize(position);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
fragmentShader:`uniform sampler2D tG,tR,tI,tM;uniform float uMap;uniform float hl[12];uniform vec3 hc[12];uniform vec3 camP,Ld;varying vec3 vN;varying vec3 vW;uniform sampler2D tN,tC;uniform vec3 uS;uniform float uN,uL,uG,uT;
const float PI=3.14159265;
float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 n=normalize(vN);float lat=asin(clamp(n.y,-1.,1.)),lon=atan(-n.z,n.x);float la=degrees(lat),lo=degrees(lon);
vec2 ug=vec2((lon+PI)/(2.*PI),(lat+PI*.5)/PI);vec2 dx=dFdx(ug),dy=dFdy(ug);if(abs(dx.x)>.5)dx.x-=sign(dx.x);if(abs(dy.x)>.5)dy.x-=sign(dy.x);
vec3 c=textureGrad(tG,ug,dx,dy).rgb;
vec2 ur=vec2((lo-40.)/40.,(la-18.)/32.);vec2 sc=vec2(9.,5.625);vec3 cr=textureGrad(tR,clamp(ur,0.,1.),dx*sc,dy*sc).rgb;
float e=smoothstep(0.,.03,min(min(ur.x,1.-ur.x),min(ur.y,1.-ur.y)));c=mix(c,cr,e);
vec2 q=vec2(lo,la)*180.;float nz=vnoise(q)*.5+vnoise(q*2.13)*.3+vnoise(q*4.7)*.2;float fw=length(fwidth(q));c*=1.+(nz-.5)*.08*(1.-smoothstep(.4,1.2,fw))*e*(1.-uMap);
if(uMap>0.){vec3 cm=textureGrad(tM,clamp(ur,0.,1.),dx*sc,dy*sc).rgb;c=mix(c,cm,e*uMap);}
vec2 ui=vec2((lo+10.)/100.,(la-10.)/50.);float inb=step(0.,ui.x)*step(ui.x,1.)*step(0.,ui.y)*step(ui.y,1.);
int k=int(floor(texture(tI,clamp(ui,0.,1.)).r*255./20.+.5));if(inb>.5&&k>0){float a=hl[k];c=mix(c,hc[k],a*.5);c+=hc[k]*a*.08;}
vec3 V=normalize(camP-vW);float lam=max(dot(n,Ld),0.);c*=mix(.62+.55*lam,.92+.16*lam,uMap*e);

#ifdef TUN
{vec2 uc=ug+vec2(uT*.0006,0.);float cl=textureGrad(tC,uc,dx,dy).r;c=mix(c,vec3(.93),cl*.55);float sd=dot(n,uS),dy_=smoothstep(-.10,.16,sd);vec3 L=textureGrad(tN,ug,dx,dy).rgb;float li=max(L.r,max(L.g,L.b));
 vec3 nt=c*vec3(.10,.15,.30)*1.15+vec3(1.,.72,.38)*pow(max(li-.06,0.),1.25)*5.2*(1.-cl*.5);vec3 dn=mix(nt,c*1.05,dy_)+vec3(.9,.35,.10)*c*exp(-sd*sd*160.)*.7;c=mix(c,dn,uN);
 // Yangi yil allaqachon kelgan hudud: Layn orollari (Kiribati) 210 dan boshlanadi, qolgan joylar o'z uzunligida
 float bx_=smoothstep(-165.,-159.,lo)*smoothstep(-145.,-151.,lo)*smoothstep(-17.,-11.,la)*smoothstep(11.,5.,la);float g=max(smoothstep(uL-.6,uL+.6,lo),bx_*smoothstep(uL-.6,uL+.6,lo+360.));c+=uG*g*(vec3(.26,.15,.02)*(.12+c*1.9)+c*vec3(.35,.2,.02));
 float dl=lo-uL;dl-=360.*floor(dl/360.+.5);float cw=max(cos(lat),.12);float ln=abs(dl)*cw;c+=uG*(vec3(1.,.78,.30)*exp(-ln*ln*5.5)*2.4+vec3(1.,.5,.12)*exp(-ln*.75)*.38);}
#endif
float vd=max(dot(n,V),0.);c=mix(c,vec3(.55,.72,.95),pow(1.-vd,5.)*.75);
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`});
const earth=new THREE.Mesh(new THREE.SphereGeometry(1,512,256),earthMat);scene.add(earth);
const atm=new THREE.Mesh(new THREE.SphereGeometry(1.035,128,64),new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
 vertexShader:`varying vec3 vN;varying vec3 vV;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`varying vec3 vN;varying vec3 vV;void main(){float f=pow(clamp(1.-abs(dot(vN,vV))*1.05,0.,1.),2.2);gl_FragColor=vec4(vec3(.35,.6,1.)*f*1.6,f);}`}));scene.add(atm);
{const g=new THREE.BufferGeometry(),p=[],r=Math.random;let s=7;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647;};
 for(let i=0;i<6000;i++){const v=new THREE.Vector3(rnd()-.5,rnd()-.5,rnd()-.5).normalize().multiplyScalar(80);p.push(v.x,v.y,v.z);}
 g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));scene.add(new THREE.Points(g,new THREE.PointsMaterial({color:0xffffff,size:1.6,sizeAttenuation:false,transparent:true,opacity:.8})));}
// borders
{const p=[];for(const l of bj.borders)for(let i=0;i<l.length-1;i++){const a=ll2v(l[i][1],l[i][0],1.0006),b=ll2v(l[i+1][1],l[i+1][0],1.0006);p.push(a.x,a.y,a.z,b.x,b.y,b.z);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
 var bord=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.55}));scene.add(bord);}
scene.add(new THREE.AmbientLight(0xffffff,1.1));const sun=new THREE.DirectionalLight(0xffffff,2.2);cam.add(sun);sun.position.set(-.5,1,.6);

// ---------- paths
function smooth(pts,it=2){for(let k=0;k<it;k++){const o=[pts[0]];for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];o.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75]);}o.push(pts.at(-1));pts=o;}return pts;}
function mkPath(ll,sm=2){const pts=smooth(ll,sm);const P=[];for(let i=0;i<pts.length-1;i++){const a=ll2v(...pts[i]),b=ll2v(...pts[i+1]);const ang=a.angleTo(b),n=Math.max(1,Math.ceil(ang/(.1*D2R)));
  for(let j=0;j<n;j++){const k=j/n;P.push(a.clone().multiplyScalar(Math.sin((1-k)*ang)/Math.sin(ang||1)).add(b.clone().multiplyScalar(Math.sin(k*ang)/Math.sin(ang||1))).normalize());}}
 P.push(ll2v(...pts.at(-1)));const C=[0];for(let i=1;i<P.length;i++)C.push(C[i-1]+P[i].distanceTo(P[i-1]));return {P,C,L:C.at(-1)};}
function at(pa,d){d=cl(d,0,pa.L);let lo=0,hi=pa.C.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(pa.C[m]<d)lo=m;else hi=m;}
 const k=(d-pa.C[lo])/((pa.C[hi]-pa.C[lo])||1);const p=pa.P[lo].clone().lerp(pa.P[hi],k).normalize();
 const a=pa.P[Math.max(0,lo-3)],b=pa.P[Math.min(pa.P.length-1,hi+3)];const t=b.clone().sub(a);t.sub(p.clone().multiplyScalar(t.dot(p))).normalize();return {p,t};}
function nearest(pa,lat,lon){const v=ll2v(lat,lon);let bi=0,bd=9;pa.P.forEach((p,i)=>{const d=p.distanceTo(v);if(d<bd){bd=d;bi=i;}});return pa.C[bi];}
// ribbon
function ribbon(pa,color,opts={}){const pos=[],side=[],s=[],idx=[];for(let i=0;i<pa.P.length;i++){const p=pa.P[i],a=pa.P[Math.max(0,i-1)],b=pa.P[Math.min(pa.P.length-1,i+1)];
  const t=b.clone().sub(a).normalize();const sd=new THREE.Vector3().crossVectors(p,t).normalize();
  for(const sg of [-1,1]){pos.push(p.x*1.0009,p.y*1.0009,p.z*1.0009);side.push(sd.x*sg,sd.y*sg,sd.z*sg);s.push(pa.C[i]);}
  if(i<pa.P.length-1){const k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2);}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('side',new THREE.Float32BufferAttribute(side,3));g.setAttribute('s',new THREE.Float32BufferAttribute(s,1));g.setIndex(idx);
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{w:{value:.003},prog:{value:0},col:{value:new THREE.Color(color)},dash:{value:opts.dash||0},op:{value:1},L:{value:pa.L}},
  vertexShader:`attribute vec3 side;attribute float s;uniform float w;varying float vs;varying float vy;void main(){vs=s;vy=length(side)>0.?1.:0.;vec3 p=position+side*w;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:`uniform float prog,dash,op,L;uniform vec3 col;varying float vs;void main(){float d=prog*L;if(vs>d)discard;if(dash>0.&&fract(vs/dash)>.55)discard;float head=smoothstep(d-.02,d,vs);
   vec3 c=mix(col,vec3(1.),head*.6);gl_FragColor=vec4(c,op);
   #include <colorspace_fragment>
  }`});
 const mesh=new THREE.Mesh(g,m);mesh.renderOrder=2;scene.add(mesh);return m;}
// ---------- vehicles
const box=(w,h,d,c,em=0)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color:c,roughness:.6,metalness:.2,emissive:c,emissiveIntensity:em}));return m;};
function flagTex(){const cv=document.createElement('canvas');cv.width=240;cv.height=120;const x=cv.getContext('2d');
 x.fillStyle='#0099B5';x.fillRect(0,0,240,40);x.fillStyle='#fff';x.fillRect(0,40,240,40);x.fillStyle='#1EB53A';x.fillRect(0,80,240,40);x.fillStyle='#CE1126';x.fillRect(0,38,240,4);x.fillRect(0,78,240,4);
 x.fillStyle='#fff';x.beginPath();x.arc(30,20,13,0,7);x.fill();x.fillStyle='#0099B5';x.beginPath();x.arc(36,20,12,0,7);x.fill();x.fillStyle='#fff';
 for(let r=0;r<3;r++)for(let k=0;k<5;k++){if(r==0&&k<2||r==1&&k<1)continue;x.beginPath();x.arc(52+k*9,9+r*9,2.6,0,7);x.fill();}
 const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;return t;}
const FT=flagTex();
function flag(){const g=new THREE.Group();const pole=box(.004,.09,.004,'#ddd');pole.position.y=.045;g.add(pole);
 const pl=new THREE.Mesh(new THREE.PlaneGeometry(.09,.045),new THREE.MeshBasicMaterial({map:FT,side:THREE.DoubleSide}));pl.position.set(-.046,.07,0);g.add(pl);
 const top=new THREE.Mesh(new THREE.PlaneGeometry(.16,.06),new THREE.MeshBasicMaterial({map:FT}));top.rotation.x=-Math.PI/2;top.position.y=.0005;g.add(top);return g;}
function mkGate(){const g=new THREE.Group();const p1=box(.02,.1,.02,'#ddd');p1.position.set(0,.05,.09);g.add(p1);const p2=box(.02,.06,.02,'#ddd');p2.position.set(0,.03,-.09);g.add(p2);
 const cv=document.createElement('canvas');cv.width=128;cv.height=8;const x=cv.getContext('2d');for(let i=0;i<8;i++){x.fillStyle=i%2?'#fff':'#e62020';x.fillRect(i*16,0,16,8);}
 const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;const pv=new THREE.Group();pv.position.set(0,.085,.09);g.add(pv);
 const arm=new THREE.Mesh(new THREE.BoxGeometry(.012,.012,.2),[0,1,2,3,4,5].map(()=>new THREE.MeshStandardMaterial({map:tx,emissive:'#550000',emissiveIntensity:.3})));arm.position.z=-.1;pv.add(arm);g.userData.pv=pv;scene.add(g);return g;}
function mkTrain(){const cars=[];
 const loco=new THREE.Group();const body=box(.26,.085,.075,'#1f8f5a');body.position.y=.06;loco.add(body);const cab=box(.08,.03,.073,'#f2f2f2');cab.position.set(.08,.115,0);loco.add(cab);
 const stripe=box(.262,.012,.077,'#ffffff');stripe.position.y=.05;loco.add(stripe);loco.userData.body=body;cars.push(loco);
 const cc=['#FF7A00','#6f7f99','#9b5a52','#7f8c99','#b7bec8','#5d6f8c'];
 for(let i=0;i<6;i++){const g=new THREE.Group();const fl=box(.2,.02,.07,'#333');fl.position.y=.02;g.add(fl);const ct=box(.18,.075,.068,cc[i],i==0?.45:0);ct.position.y=.07;g.add(ct);if(i==0){const f=flag();f.position.set(0,.109,0);f.scale.setScalar(.9);g.add(f);}cars.push(g);}
 cars.forEach(c=>scene.add(c));return cars;}
function mkShip(){const g=new THREE.Group();const hull=box(.9,.08,.17,'#2a2f3a');hull.position.y=.04;g.add(hull);const red=box(.9,.03,.172,'#b3262a');red.position.y=.0;g.add(red);
 const bow=new THREE.Mesh(new THREE.ConeGeometry(.085,.16,4),new THREE.MeshStandardMaterial({color:'#2a2f3a'}));bow.rotation.z=-Math.PI/2;bow.rotation.x=Math.PI/4;bow.scale.set(1,1,1);bow.position.set(.52,.04,0);g.add(bow);
 const cc=['#FF8A1F','#2F6FD6','#D93A3A','#E7E7E7','#2FA36B','#2F6FD6'];let k=0;
 for(let x=-.28;x<.38;x+=.11)for(let z=-.05;z<=.051;z+=.05)for(let y=0;y<2;y++){const c=box(.1,.035,.045,cc[(k++*7+y*3)%cc.length]);c.position.set(x,.1+y*.037,z);g.add(c);}
 const our=box(.1,.035,.045,'#FF7A00',.6);our.position.set(.33,.174,0);g.add(our);const fg=flag();fg.position.set(.33,.192,0);fg.scale.setScalar(.6);g.add(fg);
 const br=box(.08,.12,.15,'#f0f0f0');br.position.set(-.38,.14,0);g.add(br);scene.add(g);return g;}
function place(o,p,t,s){const n=p.clone();const r=new THREE.Vector3().crossVectors(t,n);const m=new THREE.Matrix4().makeBasis(t,n,r);o.position.copy(p.clone().multiplyScalar(1.0008));o.quaternion.setFromRotationMatrix(m);o.scale.setScalar(s);}

function blendCam(A,B,k){const va=ll2v(A.lat,A.lon),vb=ll2v(B.lat,B.lon);const ang=va.angleTo(vb);let v=va;if(ang>1e-6)v=va.clone().multiplyScalar(Math.sin((1-k)*ang)/Math.sin(ang)).add(vb.clone().multiplyScalar(Math.sin(k*ang)/Math.sin(ang)));
 const [la,lo]=v2ll(v);let dh=((B.head-A.head+540)%360)-180;
 return {lat:la,lon:lo,alt:Math.exp(lerp(Math.log(A.alt),Math.log(B.alt),k)),tilt:lerp(A.tilt,B.tilt,k),head:A.head+dh*k};}
function camAt(shots,t){let i=0;while(i<shots.length-1&&t>=shots[i+1].t)i++;const s=shots[i];let c=s.f(t);
 if(i>0&&s.b&&t<s.t+s.b){const k=eio((t-s.t)/s.b);const prev=shots[i-1].f(Math.min(t,s.t));c=blendCam(prev,c,k);
  const ang=ll2v(prev.lat,prev.lon).angleTo(ll2v(c.lat,c.lon));c.alt+=Math.sin(Math.PI*k)*Math.min(1.3,ang*1.15)*(prev.alt<.5||s.f(t).alt<.5?1:.3);}
 return c;}
function setCam(c){const T=ll2v(c.lat,c.lon),n=T.clone().normalize();const e=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),n).normalize(),no=new THREE.Vector3().crossVectors(n,e);
 const h=c.head*D2R,tl=c.tilt*D2R;const f=no.clone().multiplyScalar(Math.cos(h)).add(e.clone().multiplyScalar(Math.sin(h)));
 const dir=n.clone().multiplyScalar(Math.cos(tl)).sub(f.clone().multiplyScalar(Math.sin(tl)));cam.position.copy(T.clone().add(dir.multiplyScalar(c.alt)));
 const k=ss((c.alt-.6)/1.4);const look=T.clone().multiplyScalar(1-k*.92);
 cam.up.copy(f.clone().multiplyScalar(Math.cos(tl)).add(n.clone().multiplyScalar(Math.sin(tl))));cam.lookAt(look);
 cam.near=Math.max(.0004,c.alt*.04);cam.updateProjectionMatrix();cam.updateMatrixWorld();}

function proj(lat,lon,r=1.0){const p=ll2v(lat,lon,r);const vis=p.clone().normalize().dot(cam.position.clone().sub(p))>0;const q=p.clone().project(cam);return {x:(q.x+1)/2*W,y:(1-q.y)/2*H,vis:vis&&q.z<1};}
function frame(c){setCam(c);earthMat.uniforms.camP.value.copy(cam.position);earthMat.uniforms.Ld.value.copy(cam.position).normalize().add(new THREE.Vector3(0,.35,0)).normalize();
 earthMat.uniforms.uMap.value=1-ss((c.alt-.15)/.25);bord.material.opacity=c.alt>1.6?.35:.55;}
return {THREE,cam,hl,hc,ll2v,v2ll,mkPath,at,nearest,ribbon,mkTrain,mkShip,mkGate,place,camAt,frame,proj,U:earthMat.uniforms,scene,draw:()=>ren.render(scene,cam),drawFx:(P,t,o)=>{post??=makePost(ren);post(scene,cam,P,t,o);}};
}
