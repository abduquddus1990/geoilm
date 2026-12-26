// Bitta 3D sahnani alohida ko'rish: player.html?ep=_sahna&s=sergeli
import {fonts,$} from '../lib/util.js';
export default async function(){await fonts();const k=await import('../lib/kit3d.js');k.initStage();const s=(await import(`../scenes/${new URLSearchParams(location.search).get('s')}.js`)).default();
 $('stage').style.opacity=1;$('hud').style.display=$('cta').style.display='none';const D=[0,1].map(()=>{const d=document.createElement('div');d.className='dim';$('ui').append(d);return d;});
 return {dur:10,render:t=>{s.render(t);const q=s.dims&&s.dims(t);D.forEach((d,i)=>{d.style.display=q?'block':'none';if(q){const [p,o,a,b,c]=q[i];d.innerHTML=`${a}<small>${b}</small>`;d.style.cssText+=`;left:${p.x}px;top:${p.y}px;opacity:${o};background:${c}`;}});}};}
