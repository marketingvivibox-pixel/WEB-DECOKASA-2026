'use strict';
const turf = require('./vendor/turf.cjs');
const motor = require('./rules.js');
const core = require('../../assets/delivery-core.js');

function catalog(features) {
  const engine = motor(turf,features);
  if (engine.districts.size !== 50) throw Error('El mapa debe incluir los 50 distritos.');
  function empty() {
    return {version:1,bases:Object.fromEntries(features.map(f=>[f.properties.id,{status:'pending',cents:null}])),zones:[]};
  }
  function prepare(model,revision) {
    if (!Number.isSafeInteger(revision) || revision < 0) throw Error('Versión inválida.');
    const state=engine.validate(model);
    // La tienda solo necesita áreas recortadas, estado y precio, sin nombres internos ni borradores.
    const snapshot={revision,features,bases:state.bases,zones:state.zones.map(({district,area,status,cents}) =>
      ({district,area,status,cents}))};
    return {snapshot,model:engine.pack(state),revision,
      calculate:(verifiedItems,stops)=>core.calculate(snapshot,verifiedItems,stops)};
  }
  return {features,engine,empty,prepare};
}
module.exports = catalog;
