import fs from 'fs';import * as topo from 'topojson-client';
const inb=([x,y])=>x>36&&x<84&&y>14&&y<54;
const w=JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-10m.json'));
const fc=topo.feature(w,w.objects.countries);
const out={countries:[],lakes:[],rivers:[],borders:[]};
for(const f of fc.features){const g=f.geometry;if(!g)continue;const polys=g.type=='MultiPolygon'?g.coordinates:[g.coordinates];
 const keep=polys.filter(p=>p[0].some(inb));if(keep.length)out.countries.push({name:f.properties.name,polys:keep});}
const mesh=topo.mesh(w,w.objects.countries,(a,b)=>a!==b);for(const l of mesh.coordinates)if(l.some(inb))out.borders.push(l);
const s=JSON.parse(fs.readFileSync('node_modules/sane-topojson/dist/world_50m.json'));
const lk=topo.feature(s,s.objects.lakes);for(const f of lk.features){const g=f.geometry;const polys=g.type=='MultiPolygon'?g.coordinates:[g.coordinates];for(const p of polys)if(p[0].some(inb))out.lakes.push(p);}
out.rlines=[];const rl=topo.feature(s,s.objects.rivers);for(const f of rl.features){const g=f.geometry;if(!g)continue;const ls=g.type=='MultiLineString'?g.coordinates:[g.coordinates];for(const l of ls)if(l.some(inb))out.rlines.push(l);}
const rv=JSON.parse(fs.readFileSync('node_modules/@geo-maps/earth-rivers-10m/map.geo.json'));
for(const g of rv.geometries){const polys=g.type=='MultiPolygon'?g.coordinates:g.type=='Polygon'?[g.coordinates]:[];for(const p of polys)if(p[0].some(inb))out.rivers.push(p);}
fs.writeFileSync('build/map.json',JSON.stringify(out));console.log(out.countries.map(c=>c.name).join(','),'\nlakes',out.lakes.length,'rivers',out.rivers.length,'borders',out.borders.length);
