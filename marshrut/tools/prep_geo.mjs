import fs from 'fs';import * as topo from 'topojson-client';
const w=JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-50m.json'));
const fc=topo.feature(w,w.objects.countries);
const names=['Uzbekistan','Kazakhstan','Kyrgyzstan','Tajikistan','Afghanistan','Turkmenistan','Iran','Pakistan','Liechtenstein','Austria','Switzerland'];
const out={countries:{},borders:[]};
for(const f of fc.features){if(names.includes(f.properties.name))out.countries[f.properties.name]=f.geometry;}
console.log('found',Object.keys(out.countries));
const mesh=topo.mesh(w,w.objects.countries,(a,b)=>a!==b);
for(const line of mesh.coordinates){const l=line.filter(([x,y])=>x>-12&&x<95&&y>5&&y<62);if(l.length>1)out.borders.push(l.map(([x,y])=>[+x.toFixed(3),+y.toFixed(3)]));}
fs.writeFileSync('build/geo.json',JSON.stringify(out));console.log('borders',out.borders.length);
