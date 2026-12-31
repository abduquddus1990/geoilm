// Sinov: cho'l sahnasi (8 s, matnsiz)
import chol from '../scenes/chol.js';import {initStage} from '../lib/kit3d.js';import {$,fonts} from '../lib/util.js';
export default async()=>{await fonts();initStage();$('stage').style.opacity=1;for(const i of ['hud','cta','globe'])$(i).style.display='none';const s=chol();return {dur:8,render:t=>s.render(t)};};
