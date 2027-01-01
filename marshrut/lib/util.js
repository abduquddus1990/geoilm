export const W=1080,H=1920,D2R=Math.PI/180;
export const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=x=>{x=cl(x);return x*x*(3-2*x)},eio=x=>{x=cl(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2},lerp=(a,b,k)=>a+(b-a)*k;
export const seg=(t,a,b)=>ss((t-a)/(b-a)),win=(t,a,b,f=.35)=>Math.min(ss((t-a)/f),ss((b-t)/f));
export const $=id=>document.getElementById(id);
export const fonts=()=>Promise.all(['900 40px M','800 40px M','700 40px M'].map(f=>document.fonts.load(f,'GEOILM Oʻ')));
const cr=(a,b,c,d,k)=>.5*((2*b)+(-a+c)*k+(2*a-5*b+4*c-d)*k*k+(-a+3*b-3*c+d)*k*k*k);
/** Silliq kamera yo'li: K=[[vaqt, ...qiymatlar], ...] */
export function track(K,t){let i=0;while(i<K.length-2&&t>K[i+1][0])i++;const k=cl((t-K[i][0])/(K[i+1][0]-K[i][0]));const g=j=>K[cl(j,0,K.length-1)];const a=g(i-1),b=g(i),c=g(i+1),d=g(i+2);return a.slice(1).map((_,q)=>cr(a[q+1],b[q+1],c[q+1],d[q+1],k));}
