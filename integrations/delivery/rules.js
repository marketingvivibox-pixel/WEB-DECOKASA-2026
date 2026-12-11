'use strict';
// Todos los importes se guardan en céntimos. Solo se convierten al mostrarlos.
function motor(turf, features) {
  const districts = new Map(features.map(f => [f.properties.id, f]));
  for (const f of features) f.bbox = turf.bbox(f);
  const money = cents => 'S/ ' + (cents/100).toFixed(cents%100 ? 2 : 0);
  const contains = (f,xy) => (!f.bbox || (xy[0]>=f.bbox[0] && xy[0]<=f.bbox[2] && xy[1]>=f.bbox[1] && xy[1]<=f.bbox[3])) && turf.booleanPointInPolygon(xy,f);
  const findDistricts = xy => features.filter(f=>contains(f,xy)).map(f=>f.properties.id);
  function parseCents(value){
    const raw = String(value).trim().replace(',','.');
    if(!/^\d{1,5}(?:\.\d{1,2})?$/.test(raw)) throw new Error('Ingresa una tarifa entre 0 y 99 999,99 con hasta dos decimales.');
    return Math.round(Number(raw)*100);
  }
  function checkRate(obj, base=false){
    if(obj.status==='blocked'||(base&&obj.status==='pending'))return {status:obj.status, cents:null};
    if(obj.status==='enabled' && Number.isInteger(obj.cents)&&obj.cents>=0&&obj.cents<=9999999)return {status:'enabled',cents:obj.cents};
    throw new Error('Hay una tarifa incompleta o inválida.');
  }
  function nameKey(s){return s.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ')}
  function shape(id,points){
    if(!districts.has(id)||!Array.isArray(points)||points.length<3||points.length>600)throw new Error('Traza entre 3 y 600 vértices.');
    if(!points.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>-79&&p[0]<-75&&p[1]>-14&&p[1]<-10))throw new Error('Revisa las coordenadas del sector.');
    if(new Set(points.map(p=>p.join(','))).size!==points.length)throw new Error('Hay puntos repetidos en el contorno.');
    const raw = turf.polygon([[...points,points[0]]]);
    if(turf.kinks(raw).features.length)throw new Error('Dos lados se cruzan. Mueve los vértices para corregir el contorno.');
    if(turf.area(raw)<1)throw new Error('Los puntos deben encerrar un área.');
    let clipped;
    try {clipped=turf.intersect(raw,districts.get(id))} catch{throw new Error('No pudimos calcular el límite. Ajusta los vértices del sector.')}
    if(!clipped||turf.area(clipped)<1)throw new Error('El sector debe cubrir parte del distrito seleccionado.');
    clipped.bbox=turf.bbox(clipped);
    return {area:clipped, trimmed:turf.area(raw)-turf.area(clipped)>0.5};
  }
  function validate(input){
    if(input?.version!==1 || !input.bases || !Array.isArray(input.zones)||input.zones.length>500||Object.keys(input.bases).length!==districts.size)throw new Error('El archivo no es un respaldo compatible de Decokasa.');
    const bases={},zones=[],unique=new Set(),names=new Set();
    for (let [id] of districts)bases[id]=checkRate(input.bases[id]||{},true);
    for (let z of input.zones){
      if(!z||typeof z.uid!=='string'||!/^[a-zA-Z0-9-]{1,60}$/.test(z.uid)||unique.has(z.uid)||typeof z.name!=='string'||!z.name.trim()||z.name.trim().length>56||names.has(z.district+':'+nameKey(z.name)))throw new Error('Revisa los nombres de los sectores. Cada uno debe ser único dentro de su distrito.');
      unique.add(z.uid);names.add(z.district+':'+nameKey(z.name));
      const {area,trimmed}=shape(z.district,z.points);
      zones.push({uid:z.uid,district:z.district,name:z.name.trim(),...checkRate(z),points:z.points,area,trimmed});
    }
    return {version:1,bases,zones};
  }
  function pack(model) {
    return {version:1,bases:model.bases,zones:model.zones.map(({area,trimmed,...z})=>z)};
  }
  function ordered(model,id){
    return model.zones.filter(z=>z.district===id).sort((a,b)=>Number(b.status==='blocked')-Number(a.status==='blocked'));
  }
  function quote(model,xy){
    const ids=findDistricts(xy);
    if(!ids.length)return {status:'outside',cents:null};
    const matches = model.zones.filter(z=>ids.includes(z.district)&&contains(z.area,xy));
    const blocked=matches.find(z=>z.status==='blocked');
    if(blocked)return {status:'blocked',district:blocked.district,zone:blocked,cents:null};
    if(ids.length>1)return {status:'border',cents:null,ids};
    const district=ids[0],base=model.bases[district];
    if(base.status==='blocked')return {status:'blocked',cents:null,district};
    const zone=matches[0],rate=zone||base;
    return {status:rate.status,cents:rate.cents,district,zone,advance:rate.status==='enabled'&&rate.cents>1000,matchCount:matches.length};
  }
  return {districts,contains,findDistricts,money,parseCents,checkRate,nameKey,shape,pack,validate,ordered,quote};
}
if(typeof module!=='undefined'&&module.exports)module.exports=motor;
