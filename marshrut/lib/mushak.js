// Mushaklar: bitta Points obyekti, vaqt bo'yicha deterministik. add(joy, yuqoriga yo'nalish, vaqt, kattalik, rang)
import * as THREE from 'three';
export function makeFireworks(scene,{px=1,N=120,TR=6,gain=1}={}){const B=[];let q=17;const r=()=>(q=(q*16807)%2147483647)/2147483647;let pts;
 const add=(c,up,t0,R,col,rise=0)=>B.push({c,up:up.clone().normalize(),t0,R,col:new THREE.Color(col),rise});
 function done(){const P=[],D=[],A=[],C=[],K=[];for(const b of B){const col2=b.col.clone().lerp(new THREE.Color('#fff'),.45);
   for(let i=0;i<N;i++){const z=r()*2-1,a=r()*6.2832,s=Math.sqrt(1-z*z),v=.62+.38*Math.pow(r(),.4),c=r()<.75?b.col:col2;for(let j=0;j<TR;j++){P.push(b.c.x,b.c.y,b.c.z);D.push(Math.cos(a)*s*v*b.R,Math.sin(a)*s*v*b.R,z*v*b.R);A.push(b.t0,j/TR,b.R,r());C.push(c.r,c.g,c.b);K.push(b.up.x,b.up.y,b.up.z,0);}}
   if(b.rise)for(let j=0;j<26;j++){P.push(b.c.x,b.c.y,b.c.z);D.push(0,0,0);A.push(b.t0,j/26,b.R,r());C.push(1,.75,.4);K.push(b.up.x,b.up.y,b.up.z,b.rise);}}
  const g=new THREE.BufferGeometry(),F=(n,a,k)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,k));F('position',P,3);F('dir',D,3);F('a',A,4);F('col',C,3);F('up',K,4);
  pts=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:{value:0},px:{value:px},gn:{value:gain}},
   vertexShader:`attribute vec3 dir,col;attribute vec4 a,up;uniform float t,px,gn;varying vec3 vc;void main(){float u=t-a.x;vec3 p=position;float o=0.,s=1.;
    if(up.w>0.){float k=clamp((u+.9)/.9-a.y*.16,0.,1.);p-=up.xyz*up.w*(1.-k)*(1.-k*.15);o=step(-.9,u)*step(u,.03)*(1.-a.y)*2.;s=.8;}
    else{float w=u-a.y*.24;float e=1.-exp(-w*3.2);p+=dir*e-up.xyz*a.z*.12*w*w;float tw=.75+.25*sin(t*38.+a.w*90.);o=step(0.,w)*pow(max(0.,1.-w/(1.5+a.w*.7)),1.4)*(1.-a.y*.8)*mix(1.3,1.5*tw+.6,clamp(w*2.5,0.,1.));s=(.62-a.y*.35)*mix(.6,1.,clamp(w*3.,0.,1.));}
    vc=col*o*gn;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=o>0.?clamp(px*a.z*.055*s*projectionMatrix[1][1]*960./-m.z,1.3,22.):0.;}`,
   fragmentShader:`varying vec3 vc;void main(){float d=length(gl_PointCoord-.5)*2.;float k=smoothstep(1.,.1,d);gl_FragColor=vec4(vc*k,k);}`}));pts.frustumCulled=false;pts.renderOrder=5;scene.add(pts);}
 return {add,done,B,set(t){pts.material.uniforms.t.value=t;},
  glow(t){let g=0;const c=new THREE.Color(0,0,0);for(const b of B){const u=t-b.t0;if(u>0&&u<2){const e=Math.exp(-u*2.6);g+=e;c.add(b.col.clone().multiplyScalar(e));}}return {g,c};}};}
