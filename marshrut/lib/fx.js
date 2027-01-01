// Kino effektlari: kun vaqti (osmon, quyosh, tuman), bloom, kino rang, tezlik xiraligi. Hamma sahna uchun umumiy.
import * as THREE from 'three';
import {W,H} from './util.js';
const N=(x,y,z)=>new THREE.Vector3(x,y,z).normalize(),C=c=>new THREE.Color(c);
/** Kun vaqtlari. sun: quyosh yo'nalishi; hor/zen: osmon; key: quyosh nuri; fill: to'ldiruvchi nur; ex: yorqinlik; bk/bt: porlash kuchi/chegarasi */
export const TOD={
 day:{sun:N(-.55,.62,-.42),hor:C('#b3d9ed'),zen:C('#1a5cc7'),glow:C('#ffd999'),cloud:C('#ffffff'),haze:'#cfe4ee',env:.55,key:['#fff0d6',3.4],ex:1,bk:.25,bt:1.5,warm:.02,vig:.45},
 morning:{sun:N(-.66,.42,-.60),hor:C('#c4e2f2'),zen:C('#1767cf'),glow:C('#ffd9a0'),cloud:C('#fff3e2'),ca:.75,haze:'#dfe3da',env:.55,key:['#ffd49a',4.3],ex:.98,bk:.28,bt:1.4,warm:.045,vig:.4},
 dusk:{sun:N(-.62,.20,.52),hor:C('#ff7a3a'),zen:C('#3a3f8f'),glow:C('#ff8a3c'),cloud:C('#ff9d7a'),haze:'#d98a66',env:.62,key:['#ff9a55',4.2],fill:['#b9a6ff',1.15,[-.4,.55,-.8]],ex:1.08,bk:.5,bt:1.15,warm:.07,vig:.6},
 chol:{sun:N(-.60,.30,.50),hor:C('#ffa25a'),zen:C('#3b5a9c'),glow:C('#ff9a4a'),cloud:C('#ffc49a'),ca:.6,haze:'#e2a272',env:.50,key:['#ffb070',5.2],fill:['#c9b6d8',.95,[-.2,.6,-.8]],ex:1.0,bk:.27,bt:1.25,warm:.06,vig:.6},
 oydin:{sun:N(-.45,.42,-.60),night:true,hor:C('#22406b'),zen:C('#03081a'),glow:C('#5f7fb8'),cloud:C('#4a628f'),haze:'#1d3050',env:.10,key:['#a9c4ff',1.5],ex:1.25,bk:.45,bt:1.0,warm:0,vig:.8},
 night:{sun:N(-.55,.62,-.42),night:true,hor:C('#0b1730'),zen:C('#02040c'),glow:C('#ffb060'),cloud:C('#22304f'),haze:'#0c1526',env:.07,key:['#8fb0ff',.75],ex:1.5,bk:.55,bt:1.0,warm:0,vig:.75}};
export const skyMat=P=>new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{S:{value:P.sun},A:{value:P.hor},Z:{value:P.zen},G:{value:P.glow},K:{value:P.cloud},ca:{value:P.night?.35:P.ca??.8},n1:{value:P.night?1:0}},
 vertexShader:`varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 d;uniform vec3 S,A,Z,G,K;uniform float n1,ca;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p*=2.1;a*=.5;}return s;}
 void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(A,Z,pow(y,n1>.5?.4:.55));
 if(v.y>.01){vec2 q=v.xz/(v.y+.12)*1.5;float k=smoothstep(.50,.78,fb(q+3.))*smoothstep(.01,.12,v.y);c=mix(c,K,k*ca);}
 if(n1>.5){c+=G*exp(-y*11.)*.05;vec2 g=floor(vec2(atan(v.z,v.x)*220.,v.y*220.));vec2 gf=fract(vec2(atan(v.z,v.x)*220.,v.y*220.))-.5;float hs=h(g);c+=step(.985,hs)*smoothstep(.12,.4,v.y)*smoothstep(.34,.0,length(gf))*(.25+fract(hs*913.)*1.1);}
 else{float s=max(dot(v,S),0.);c+=G*(pow(s,900.)*14.+pow(s,60.)*.5+pow(s,8.)*.28);}
 gl_FragColor=vec4(c,1.);}`});
/** Ekran effektlari: hamma sahna bitta konveyerdan o'tadi */
export function makePost(ren){
 const mk=(w,h,s=0)=>new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,samples:s}),A=mk(W,H,4),B=[4,8,16].map(k=>[mk(W/k|0,H/k|0),mk(W/k|0,H/k|0)]);
 const qs=new THREE.Scene(),qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1),qm=new THREE.Mesh(new THREE.PlaneGeometry(2,2));qs.add(qm);
 const sm=(u,f)=>new THREE.ShaderMaterial({uniforms:u,depthTest:false,vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:'varying vec2 u;'+f}),v=x=>({value:x});
 const thr=sm({a:v(null),b:v(1)},`uniform sampler2D a;uniform float b;void main(){vec3 c=texture(a,u).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(min(c,12.)*smoothstep(b,b*2.2,l),1.);}`),
 bl=sm({a:v(null),d:v(new THREE.Vector2())},`uniform sampler2D a;uniform vec2 d;void main(){vec3 c=vec3(0.);float s=0.;for(int i=-8;i<=8;i++){float w=exp(-float(i*i)/24.);c+=texture(a,u+d*float(i)).rgb*w;s+=w;}gl_FragColor=vec4(c/s,1.);}`),
 fin=sm({a:v(null),b0:v(null),b1:v(null),b2:v(null),k:v(0),ex:v(1),wm:v(0),vg:v(.5),rb:v(0),rc:v(new THREE.Vector2(.5,.5)),t:v(0)},`uniform sampler2D a,b0,b1,b2;uniform float k,ex,wm,vg,rb,t;uniform vec2 rc;vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
  void main(){vec2 q=u-.5;vec3 c=texture(a,u).rgb;c.r=mix(c.r,texture(a,u-q*.002).r,.8);c.b=mix(c.b,texture(a,u+q*.002).b,.8);
  if(rb>.001){vec2 r=u-rc;float m=smoothstep(.12,.6,length(r*vec2(.75,1.)));vec3 s=vec3(0.);for(int i=0;i<10;i++)s+=min(texture(a,rc+r*(1.-rb*m*float(i)/10.)).rgb,6.);c=mix(c,s/10.,smoothstep(0.,.15,m));}
  c+=k*(texture(b0,u).rgb*.55+texture(b1,u).rgb*.6+texture(b2,u).rgb*.7);c=aces(c*ex);
  float l=dot(c,vec3(.3,.59,.11));c=mix(c+vec3(-.010,.004,.026)*(1.-l),c*vec3(1.+wm,1.,1.-wm),smoothstep(.12,.7,l));c=mix(vec3(l),c,1.16);c*=1.-dot(q,q)*vg;
  c=pow(max(c,0.),vec3(1./2.2));c+=(fract(sin(dot(gl_FragCoord.xy+fract(t)*97.,vec2(12.9,78.2)))*43758.5)-.5)*.022;gl_FragColor=vec4(c,1.);}`);
 const pass=(m,to)=>{qm.material=m;ren.setRenderTarget(to);ren.render(qs,qc);};
 return (scene,cam,P,t,{blur=0,cx=.5,cy=.5}={})=>{ren.toneMapping=THREE.NoToneMapping;ren.setRenderTarget(A);ren.render(scene,cam);
  thr.uniforms.a.value=A.texture;thr.uniforms.b.value=P.bt;pass(thr,B[0][0]);
  B.forEach(([x,y],i)=>{const D=bl.uniforms;D.a.value=(i?B[i-1][0]:x).texture;D.d.value.set(1.3/x.width,0);pass(bl,y);D.a.value=y.texture;D.d.value.set(0,1.3/x.height);pass(bl,x);});
  const F=fin.uniforms;F.a.value=A.texture;B.forEach((b,i)=>F['b'+i].value=b[0].texture);F.k.value=P.bk;F.ex.value=P.ex;F.wm.value=P.warm;F.vg.value=P.vig;F.rb.value=blur;F.rc.value.set(cx,cy);F.t.value=t;pass(fin,null);};}
/** Yonuvchi chiroqlar guruhi */
export function lamps(parent){const L=[];return {add:(x,y,z,c,sx=1.4,sy=.7,sz=1.4,k=6)=>L.push([x,y,z,sx,sy,sz,C(c).multiplyScalar(k)]),
 done(){const m=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({fog:false}),L.length),M=new THREE.Matrix4();L.forEach(([x,y,z,a,b,c,q],i)=>{m.setMatrixAt(i,M.makeScale(a,b,c).setPosition(x,y,z));m.setColorAt(i,q);});m.frustumCulled=false;parent.add(m);return m;}};}
/** Havodagi nur konusi */
export function cone(parent,x,y,z,r,h,c,o){const m=new THREE.Mesh(new THREE.CylinderGeometry(.8,r,h,40,1,true),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{c:{value:C(c)},o:{value:o}},
 vertexShader:`varying vec2 u;varying vec3 n,e;void main(){u=uv;vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-m.xyz);gl_Position=projectionMatrix*m;}`,
 fragmentShader:`varying vec2 u;varying vec3 n,e;uniform vec3 c;uniform float o;void main(){float a=pow(abs(dot(normalize(n),normalize(e))),1.6)*pow(max(u.y,0.),1.5)*o;gl_FragColor=vec4(c*a,a);}`}));m.position.set(x,y-h/2,z);parent.add(m);return m;}
/** Yomg'ir: kamera atrofida */
export function makeRain(scene,cam,N=5600){const P=new Float32Array(N*6),S=[];let q=7;const r=()=>(q=(q*16807)%2147483647)/2147483647;for(let i=0;i<N;i++)S.push([r(),r(),r(),.7+r()*.6]);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));
 const m=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:'#b9cdf0',transparent:true,opacity:.34,fog:false}));m.frustumCulled=false;scene.add(m);
 return {m,set(t){const c=cam.position;for(let i=0;i<N;i++){const [a,b,d,v]=S[i],Y=((b-t*1.9*v)%1+1)%1,x=c.x+(a-.5)*110,y=c.y-45+Y*90,z=c.z+(d-.5)*110;P.set([x,y,z,x+.25,y+2.4*v,z],i*6);}g.attributes.position.needsUpdate=true;}};}
/** Ho'l yer va suvdagi aks: balandligi PL bo'lgan tekislik */
export function makeMirror(ren,scene,cam,PL){const mc=cam.clone(),rt=new THREE.WebGLRenderTarget(540,960,{type:THREE.HalfFloatType}),rm=new THREE.Matrix4(),uR={value:rt.texture},uM={value:rm},uT={value:0},flats=[];
 return {flats,patch(o,wet){const m=o.material;flats.push(o);const old=m.onBeforeCompile;m.onBeforeCompile=sh=>{old&&old.call(m,sh);Object.assign(sh.uniforms,{uR,uM,uT2:uT});sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 rW;').replace('#include <project_vertex>','#include <project_vertex>\nrW=(modelMatrix*vec4(transformed,1.)).xyz;');
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 rW;uniform sampler2D uR;uniform mat4 uM;uniform float uT2;float rh(vec2 p){p=fract(p*vec2(.1031,.103));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}float rn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rh(i),rh(i+vec2(1,0)),f.x),mix(rh(i+vec2(0,1)),rh(i+vec2(1,1)),f.x),f.y);}`)
    .replace('#include <opaque_fragment>',`{vec4 pc=uM*vec4(rW.x,${PL.toFixed(2)},rW.z,1.);vec2 u=pc.xy/pc.w*.5+.5;float pud=${wet?'smoothstep(.30,.56,rn(rW.xz*.07)*.65+rn(rW.xz*.27)*.35)':'.8'};vec2 w=(vec2(rn(rW.xz*${wet?'1.3':'.55'}+uT2*${wet?'2.':'1.1'}),rn(rW.xz*${wet?'1.7':'.8'}+7.-uT2))-.5)*${wet?'mix(.022,.008,pud)':'.05'};vec3 R=vec3(0.);for(int i=-3;i<=3;i++)R+=min(texture(uR,clamp(u+w+vec2(0.,float(i)*${wet?'mix(.011,.004,pud)':'.016'}),.002,.998)).rgb,5.);R/=7.;
     float fr=${wet?'.55+.45':'.16+.8'}*pow(1.-abs(normalize(cameraPosition-rW).y),${wet?'2.':'3.'});outgoingLight*=mix(1.,${wet?'.5':'.6'},pud);outgoingLight+=R*fr*${wet?'mix(.32,1.25,pud)':'1.'};}\n#include <opaque_fragment>`);};m.customProgramCacheKey=()=>'r'+wet;m.needsUpdate=true;},
  render(t,hide=[]){uT.value=t;const p=cam.position,d=new THREE.Vector3();mc.copy(cam);cam.getWorldDirection(d);mc.position.set(p.x,2*PL-p.y,p.z);mc.up.set(0,-1,0);mc.lookAt(p.x+d.x,2*PL-p.y-d.y,p.z+d.z);mc.updateMatrixWorld();rm.multiplyMatrices(mc.projectionMatrix,mc.matrixWorldInverse);
   const H=[...flats,...hide],v=H.map(o=>o.visible);H.forEach(o=>o.visible=false);ren.toneMapping=THREE.NoToneMapping;ren.setRenderTarget(rt);ren.render(scene,mc);H.forEach((o,i)=>o.visible=v[i]);}};}
