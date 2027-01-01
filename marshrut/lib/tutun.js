// Tutun va bug': aylanib kengayadigan bulutchalar. emit(s) -> [x,y,z]: s soniyada tutun chiqqan joy.
import * as THREE from 'three';
import {ss} from './util.js';
import {canvas} from './kit3d.js';
let T;const r0=i=>{const a=Math.sin(i*127.1+3.3)*43758.5453;return a-Math.floor(a);};
const tex=()=>T??=canvas(128,128,(x,w)=>{const d=x.createImageData(w,w);for(let j=0;j<w;j++)for(let i=0;i<w;i++){const u=(i-64)/64,v=(j-64)/64,r=Math.hypot(u,v),n=.55+.25*Math.sin(u*7+Math.sin(v*6)*2)*Math.cos(v*8+u*3)+.2*Math.sin(u*17+v*13);const a=Math.max(0,1-r)**1.1*n*1.5,k=(j*w+i)*4,s=200+45*(-v*.5+.5);d.data[k]=d.data[k+1]=d.data[k+2]=s;d.data[k+3]=Math.min(1,a)*255;}x.putImageData(d,0,0);});
export function makeTutun(scene,{n=90,life=3.4,color='#ffffff',size=[1.2,9],rise=4,drift=[-1.5,0,.6],op=.6,emit}){const P=[];for(let i=0;i<n;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex(),color,transparent:true,depthWrite:false,rotation:r0(i)*6}));scene.add(s);P.push([s,r0(i+.5),r0(i+.25)-.5,r0(i+.75)-.5]);}
 return t=>P.forEach(([s,f,a,b],i)=>{const ph=t/life+i/n,k=ph-Math.floor(ph),q=t-k*life,e=emit(q);s.position.set(e[0]+(drift[0]+a*1.6)*k*life,e[1]+rise*Math.pow(k,.75)*life*.7,e[2]+(drift[2]+b*1.6)*k*life);const z=size[0]+(size[1]-size[0])*Math.pow(k,.8);s.scale.set(z*(1+a*.3),z,1);s.material.rotation=f*6+t*a*.8;s.material.opacity=op*ss(k*9)*Math.pow(1-k,1.4);});}
