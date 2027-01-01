// Ekrandagi matn: subtitr, km/kun/chegara hisoblagichi, bannerlar, xarita yorliqlari, taqqoslash belgilari.
import {W,H,ss,win,$} from './util.js';
/** lines: [[so'zlar [[so'z,boshi,oxiri]..], "bo'lak|bo'lak#3"], ..] -> [boshi, oxiri, matn] */
export const chunks=lines=>{const C=[];for(const [w,s] of lines){let i=0;for(const q of s.split('|')){const [x,k]=q.split('#'),n=k?+k:x.trim().split(/\s+/).length;if(!w[i+n-1])throw Error('subtitr va ovoz mos emas: '+s);C.push([w[i][1]-.04,w[i+n-1][2]+.35,x]);i+=n;}if(i!==w.length)throw Error('subtitr va ovoz mos emas: '+s);}
 C.forEach((c,i)=>{if(C[i+1])c[1]=Math.min(c[1],C[i+1][0]);});return C;};
const fmt=n=>Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g,' ');
export function makeHud({lines,key,banners,proj,cta}){
 const CH=chunks(lines),L=[],P=[];const add=(cls,to='ui')=>{const d=document.createElement('div');d.className=cls;$(to).append(d);return d;};
 $('cta').querySelector('.q').innerHTML=cta[0];$('cta').querySelector('.sub').innerHTML=cta[1];
 return {add,when:w=>{const c=CH.find(c=>c[2].includes(w));return c?c[0]:0;},
  labels:A=>A.forEach(l=>{const d=add('lab '+l[5],'glab');d.textContent=l[2];L.push([d,l]);}),
  pills:A=>A.forEach(p=>{const d=add('pill','glab');d.innerHTML=`<small>${p[4]}</small>${p[5]}<small>${p[6]}</small>`;d.style.background=p[7];P.push([d,p]);}),
  frame(t,{tc=t,on,km,day,borders,banTop}){
   for(const [e,l] of L){const o=win(t,l[3],l[4],.35),p=o>0?proj(l[0],l[1]):null;const v=p&&p.vis&&p.x>-50&&p.x<W+50&&p.y>0&&p.y<H;e.style.display=v?'block':'none';if(v){e.style.opacity=o;e.style.left=p.x+'px';e.style.top=p.y+'px';}}
   for(const [e,l] of P){const o=win(t,l[2],l[3]+1,.4);e.style.display=o>0?'block':'none';if(o>0){const p=proj(l[0],l[1]);e.style.opacity=o;e.style.left=Math.min(W-225,Math.max(225,p.x))+'px';e.style.top=p.y+'px';e.style.transform=`translate(-50%,-50%) scale(${.7+.3*ss((t-l[2])/.4)})`;}}
   $('hud').style.opacity=on;$('km').innerHTML=fmt(km)+'<small>km</small>';$('day').textContent=day+'-KUN';$('d1').className='dot'+(borders>0?' on':'');$('d2').className='dot'+(borders>1?' on':'');
   let bh='',bo=0;for(const [a,b,s,c] of banners){const o=win(t,a,b,.3);if(o>0){const r=c=='red',st=r?2.2*(1-ss((t-a)/.22)):.25*(1-ss((t-a)/.35)),x=r&&t-a<.5?Math.sin((t-a)*80)*8*(1-(t-a)/.5):0;bh=`<div class="${c}" style="transform:translateX(${x}px) ${r?'rotate(-4deg) ':''}scale(${1+st})">${s}</div>`;bo=r?Math.max(o,ss((t-a)/.12)):o;}}$('ban').innerHTML=bh;$('ban').style.opacity=bo;$('ban').style.top=banTop+'px';
   const c=CH.find(c=>tc>=c[0]&&tc<c[1]);if(c){const k=ss((tc-c[0])/.15);$('cap').style.opacity=k;$('cap').style.transform=`translateY(${(1-k)*14}px)`;$('cap').innerHTML=c[2].replace(key,'<span class="k">$1</span>');}else $('cap').innerHTML='';
   const k=ss((t-cta[2])/.5);$('cta').style.opacity=k;$('cta').style.transform=`scale(${.9+.1*k})`;$('cta').querySelector('.sub').style.transform=`scale(${1+.05*Math.sin(t*6)})`;$('mark').style.opacity=1-k;}};
}
