// Relslar yaqindan (1 birlik = 10 sm): x<0 da 1520 mm, x>0 da 1435 mm yo'l; x=0 da ular mos kelmaydi. G'ildirak juftligi, o'lchov chizg'ichi, g'ildirak almashtirish.
import * as THREE from 'three';
import {ss,lerp,cl,eio,win} from '../lib/util.js';
import {V,makeWorld,rnd,seed,std,sh,canvas} from '../lib/kit3d.js';
export const K=15.2,T=14.35;
export default function(){seed(51);const w=makeWorld({tod:'morning',shadow:60,fog:.0016,env:.6,haze:'#dcd3c2'}),{scene}=w,g=w.group();
 const steel=new THREE.MeshStandardMaterial({color:'#6e5546',roughness:.7,metalness:.3}),shine=new THREE.MeshStandardMaterial({color:'#e9eef2',roughness:.16,metalness:.95});
 const pr=(P,l,m)=>{const s=new THREE.Shape();P.forEach(([a,b],i)=>s[i?'lineTo':'moveTo'](a,b));const e=new THREE.ExtrudeGeometry(s,{depth:l,bevelEnabled:false});e.rotateY(Math.PI/2);return new THREE.Mesh(e,m);};
 const H=[[-.75,0],[.75,0],[.75,.12],[.13,.34],[.1,1.25],[.36,1.38],[.36,1.68],[.28,1.78],[-.28,1.78],[-.36,1.68],[-.36,1.38],[-.1,1.25],[-.13,.34],[-.75,.12]];
 const rail=(x0,x1,z)=>{const a=sh(pr(H,x1-x0,steel)),b=pr([[-.3,1.775],[.3,1.775],[.26,1.80],[-.26,1.80]],x1-x0,shine);for(const m of [a,b]){m.position.set(x0,0,z);scene.add(m);}};
 for(const s of [-1,1]){rail(-420,-.04,s*(K/2+.36));rail(.04,420,s*(T/2+.36));}
 // shpallar: kengida yog'och, torida beton
 const wood=canvas(512,64,(x,W,h)=>{x.fillStyle='#6b4b33';x.fillRect(0,0,W,h);for(let i=0;i<260;i++){x.fillStyle=`rgba(${rnd()<.5?'30,18,10':'150,110,75'},${rnd()*.35})`;x.fillRect(rnd()*W,rnd()*h,30+rnd()*120,1+rnd()*2);}}),con=canvas(256,64,(x,W,h)=>{x.fillStyle='#b9b4aa';x.fillRect(0,0,W,h);for(let i=0;i<1500;i++){x.fillStyle=`rgba(${rnd()<.5?'70,65,60':'240,235,225'},${rnd()*.25})`;x.fillRect(rnd()*W,rnd()*h,1+rnd()*3,1+rnd()*3);}});
 const sl=(x0,x1,m)=>{const n=Math.floor((x1-x0)/5.6),im=sh(new THREE.InstancedMesh(new THREE.BoxGeometry(2.4,1.5,26.5),m,n)),M=new THREE.Matrix4();for(let i=0;i<n;i++)im.setMatrixAt(i,M.setPosition(x0+(i+.5)*5.6,-.76,0));im.frustumCulled=false;scene.add(im);};sl(-420,0,new THREE.MeshStandardMaterial({map:wood,roughness:.9}));sl(0,420,new THREE.MeshStandardMaterial({map:con,roughness:.85}));
 for(let x=-61.6;x<62;x+=5.6)for(const s of [-1,1]){const G=(x<0?K:T)/2+.36;for(const q of [-1,1]){w.bx(g,x+2.8,.12,s*G+q*1.0,1.3,.24,.7,'#3a3532');w.bx(g,x+2.8,.3,s*G+q*.95,.42,.34,.42,'#1f1c1a');}}
 // shag'al
 {const N=26000,R=new THREE.IcosahedronGeometry(1,0),im=sh(new THREE.InstancedMesh(R,new THREE.MeshStandardMaterial({color:'#fff',roughness:.95,flatShading:true}),N)),m=new THREE.Matrix4(),q=new THREE.Quaternion();for(let i=0;i<N;i++){const far=i>17000,x=far?-60+rnd()*360:-52+rnd()*112,z=(rnd()-.5)*46,s=(.2+rnd()*.3)*(far?1.5:1),e=Math.max(0,Math.abs(z)-15);im.setMatrixAt(i,m.compose(V(x,-.5-e*.35+rnd()*.24,z),q.setFromEuler(new THREE.Euler(rnd()*6,rnd()*6,rnd()*6)),V(s*(.8+rnd()*.6),s*.8,s)));im.setColorAt(i,new THREE.Color().setHSL(.07+rnd()*.05,.05+rnd()*.08,.2+rnd()*.3));}im.frustumCulled=false;scene.add(im);}
 w.ground(g,{y:-.7,w:900,d:36,col:'#6f6860',tiles:false,rep:[30,1],h:6});w.ground(g,{y:-4,w:6000,d:6000,col:'#b88a5c',spots:['120,80,45','230,190,140'],tiles:false,rep:[30,30]});
 w.ridge(2600,-300,1200,5200,420,{base:'#c08a5a',rock:'#8f6050',snow:2,s:1.2});
 // g'ildirak juftligi
 const prof=[[0,-.68],[1.6,-.68],[1.6,-.5],[3.9,-.5],[3.95,-.68],[4.75,-.68],[4.75,.38],[5.05,.46],[5.12,.6],[5.05,.74],[4.2,.76],[3.9,.45],[1.7,.45],[1.5,.95],[0,.95]].map(([r,y])=>new THREE.Vector2(r,y));
 const whl=new THREE.LatheGeometry(prof,64),mw=new THREE.MeshStandardMaterial({color:'#59616a',roughness:.38,metalness:.8,side:THREE.DoubleSide}),RY=1.8+4.75;
 const juft=(G,col)=>{const o=new THREE.Group(),spin=new THREE.Group();o.add(spin);scene.add(o);for(const s of [-1,1]){const m=sh(new THREE.Mesh(whl,mw));m.rotation.x=s>0?-Math.PI/2:Math.PI/2;m.position.z=s*(G/2+.72);spin.add(m);const r=sh(new THREE.Mesh(new THREE.TorusGeometry(3.55,.13,8,60),std(col,.5)));r.position.z=s*(G/2+1.3);spin.add(r);for(let k=0;k<6;k++){const b=sh(new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.3,10),std('#c9cfd4',.4,.7)));b.rotation.x=Math.PI/2;b.position.set(Math.cos(k*1.047)*1.1,Math.sin(k*1.047)*1.1,s*(G/2+1.45));spin.add(b);}
   const bx=sh(new THREE.Mesh(new THREE.BoxGeometry(2.5,2.3,1.5),std('#23282d',.5,.3)));bx.position.z=s*(G/2+2.5);o.add(bx);const cap=sh(new THREE.Mesh(new THREE.CylinderGeometry(.85,.85,.3,24),std(col,.45)));cap.rotation.x=Math.PI/2;cap.position.z=s*(G/2+3.35);o.add(cap);}
   const ax=sh(new THREE.Mesh(new THREE.CylinderGeometry(.85,.85,G+1,28),std('#6b737b',.35,.75)));ax.rotation.x=Math.PI/2;spin.add(ax);return {o,set(x,y=0,z=0){o.position.set(x,RY+y,z);spin.rotation.z=-x/4.75;}};};
 const A=juft(K,'#1f8f5a'),B=juft(T,'#FFC83D');
 // vagon tubi (almashtirish uchun)
 const vag=new THREE.Group();scene.add(vag);w.bx(vag,0,0,0,150,1.4,20,'#3a3f46');for(const s of [-1,1]){w.bx(vag,0,-.9,s*9.6,150,2.2,.8,'#4a5058');}w.bx(vag,0,13,0,150,24,23,'#b5482f');for(let x=-70;x<=70;x+=4)for(const s of [-1,1])w.bx(vag,x,13,s*11.6,1.2,23,.5,'#9c3c27');
 const jk=new THREE.Group();scene.add(jk);
 // o'lchov chizg'ichi
 const dm=new THREE.Group();scene.add(dm);const mm=new THREE.MeshBasicMaterial({color:new THREE.Color('#FFC83D').multiplyScalar(1.5),fog:false}),bar=new THREE.Mesh(new THREE.BoxGeometry(.34,.2,1),mm);dm.add(bar);const en=[-1,1].map(()=>{const q=new THREE.Group(),a=new THREE.Mesh(new THREE.ConeGeometry(.55,1.1,4),mm),b=new THREE.Mesh(new THREE.BoxGeometry(.3,1.5,.14),mm);a.rotation.x=Math.PI/2;a.position.z=-.55;q.add(a,b);dm.add(q);return q;});en[0].rotation.y=Math.PI;
 const dim=(x,G,k,y=2.5)=>{dm.visible=k>0;if(k<=0)return;const L=G*k;dm.position.set(x,y,0);bar.scale.z=Math.max(.01,L-1.4);en[1].position.z=L/2;en[0].position.z=-L/2;};
 w.flush();const shoot=(t,k,sun=[0,0,0],j=[],f)=>{k[0]+=Math.sin(t*1.3)*.05;k[1]+=Math.cos(t*1.7)*.03;w.shoot(t,k,sun,j,f);},hide=()=>{A.o.visible=B.o.visible=vag.visible=false;dim(0,0,0);};
 return {w,
  /** juftlik keladi va relslar mos kelmay to'xtaydi; d - o'lchov ochilishi 0..1, sw - 1520 dan 1435 ga o'tish */
  yetmas(u,d,sw){hide();A.o.visible=true;const k=1-Math.pow(1-cl(u/.85),2.2),x=lerp(-34,-3.6,k);A.set(x,0,0);const q=ss((u-.75)/1.1);dim(3.2,lerp(K,T,sw),d);shoot(u,[lerp(25,46,q),lerp(6,27,q),lerp(-21,-4,q),lerp(-3,1.5,q),lerp(5,3,q),lerp(-1,0,q)],[0,0,0],[[.82,.5]]);return [w.proj(3.2,2.6,0),[-1,1].map(s=>[w.proj(.1,1.9,s*K/2),w.proj(.1,1.9,s*T/2)])];},
  /** faqat keng yo'l: o'lchov G gacha ochiladi */
  olchov(u,d){hide();A.o.visible=true;A.set(-62+u*5);const k=ss(u/1.6);dim(-23,K,d);shoot(u,[lerp(12,9,k),lerp(17,26,k),lerp(-10,-3,k),-27,2.5,0],[-24,0,0]);return w.proj(-23,3.4,0);},
  /** vagon ko'tariladi, yashil juftlik chiqib, sariq juftlik kiradi. k 0..1 */
  almash(u,k){hide();const up=ss(k/.22)*(1-ss((k-.8)/.18))*3.6;A.o.visible=B.o.visible=vag.visible=true;vag.position.set(26,RY+2.6+up,0);const o=eio((k-.14)/.62),i=o;A.set(lerp(21,-22,o));A.o.position.z=0;B.set(lerp(58,21,i));shoot(u,[lerp(8,12,k),lerp(13,11,k),lerp(-70,-64,k),lerp(20,21,k),7.5,0],[20,0,0],[[k>.97?u:99,0]]);return [w.proj(21,RY,-10),k];},
  /** tepadan: pastda keng, yuqorida tor */
  ikki(u){hide();A.o.visible=B.o.visible=true;A.set(lerp(-46,-15,ss(u/1.2)));B.set(lerp(52,17,ss((u-.5)/1.2)));const k=ss(u/3);shoot(u,[lerp(-40,-34,k),lerp(60,56,k),lerp(-9,-2,k),0,0,0],[0,0,0]);return [w.proj(-7,2,0),w.proj(9,2,0)];}};}
