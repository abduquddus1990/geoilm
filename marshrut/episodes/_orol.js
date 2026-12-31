import {orol} from '../scenes/orol.js';import {initStage} from '../lib/kit3d.js';import {$,fonts} from '../lib/util.js';
export default async()=>{await fonts();initStage();$('stage').style.opacity=1;const s=orol(new URLSearchParams(location.search).get('s'));return {dur:6,render:t=>s.render(t)};};
