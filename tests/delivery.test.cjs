'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {rows}=require('../integrations/delivery/server.cjs');
const catalog=require('../integrations/delivery/catalog.cjs');
const core=require('../assets/delivery-core.js');
const turf=require('../integrations/delivery/vendor/turf.cjs');
const book=catalog(rows());
const lima=[-77.0314,-12.121], sjl=[-76.995,-12.019];
const rate=cents=>({status:'enabled',cents});
function sector(uid,cents=1500) {
  return {uid,name:uid,district:46,...rate(cents),
    points:[[-77.0131,-12.0206],[-77.0035,-12.0119],[-76.9919,-12.0093],[-76.9819,-12.0124],
      [-76.9762,-12.0209],[-76.9894,-12.0242],[-77.0085,-12.0287]]};
}
function example() {
  const model=book.empty();
  model.bases[30]=rate(1900);model.bases[46]=rate(1000);
  model.zones.push(sector('Sector-1'),sector('Sector-2',2500));
  return model;
}
const items=[{title:'Silla negra',quantity:2,price_cents:12000},{title:'Silla gris',quantity:1,price_cents:20000}];
const stops=[{point:lima,quantities:[1,1]},{point:sjl,quantities:[1,0]}];
const prepared=book.prepare(example(),3);

test('El catálogo inicial cubre 50 distritos sin tarifas inventadas',()=>{
  const {snapshot}=book.prepare(book.empty(),0);
  assert.equal(snapshot.features.length,50);
  assert.equal(Object.values(snapshot.bases).every(row=>row.status==='pending' && row.cents===null),true);
  assert.equal(core.quote(snapshot,lima).status,'pending');
  assert.equal(core.quote(snapshot,[-71.54,-16.4]).status,'outside');
  assert.throws(()=>core.calculate(snapshot,items,stops),/cobertura/);
});
test('El valor cero solo es válido si se guarda expresamente',()=>{
  const model=book.empty();model.bases[30]=rate(0);
  assert.equal(core.quote(book.prepare(model,1).snapshot,lima).cents,0);
  for (const value of [null,-1,2.5,10000000]) {
    model.bases[30]=rate(value);assert.throws(()=>book.prepare(model,2));
  }
});
test('El sector prioritario prevalece y una restricción siempre bloquea',()=>{
  const model=example();
  const quote=()=>core.quote(book.prepare(model,1).snapshot,sjl);
  assert.equal(quote().cents,1500);
  model.zones.reverse();assert.equal(quote().cents,2500);
  model.zones[1].status='blocked';assert.equal(quote().status,'blocked');
  model.zones.pop();model.bases[46]={status:'blocked'};assert.equal(quote().status,'blocked');
});
test('Se rechazan sectores cruzados, nombres repetidos y respaldos incompletos',()=>{
  const model=example();
  model.zones[1].name='sector-1';assert.throws(()=>book.prepare(model,1));
  model.zones=[sector('X')];model.zones[0].points=[[-77,-12],[-76.98,-12.02],[-77,-12.02],[-76.98,-12]];
  assert.throws(()=>book.prepare(model,1));
  delete model.bases[1];assert.throws(()=>book.prepare(model,1));
});
test('Dos destinos y dos variantes con una sola suma de gastos',()=>{
  const bill=prepared.calculate(items,stops);
  assert.equal(bill.products,44000);assert.equal(bill.delivery,3400);
  assert.equal(bill.advance,3400);assert.equal(bill.balance,44000);assert.equal(bill.total,47400);
  assert.equal(bill.stops[0].district,'Miraflores');assert.equal(bill.stops[1].district,'San Juan de Lurigancho');
  assert.equal(bill.revision,3);
  const tampered=stops.map(s=>({...s,cents:0,advance:0}));
  assert.equal(prepared.calculate(items,tampered).delivery,3400);
});
test('Rechaza puntos duplicados, destinos vacíos, excesos, faltantes y fracciones',()=>{
  for (const quantities of [[2,0],[1,1],[0,0],[0.5,0],[-1,0],[null,0],[],[0,1]]) {
    assert.throws(()=>prepared.calculate(items,[stops[0],{point:sjl,quantities}]));
  }
  assert.throws(()=>prepared.calculate(items,[stops[0],{...stops[1],point:lima}]),/mismo punto/);
  assert.throws(()=>prepared.calculate(items,[stops[0],{...stops[1],point:null}]));
  assert.throws(()=>prepared.calculate(items,[]));
});
test('Contraentrega considera solo la mercadería en el umbral y toma el importe mayor',()=>{
  const table=[[50000,1000,1000],[50000,1001,1001],[50001,1001,5000],[50100,6000,6000],
    [50100,2100,5010],[55555,0,5556],[100000,13000,13000],[500,0,500]];
  for (const [products,delivery,expected] of table) {
    const bill=core.amounts(products,delivery);
    assert.equal(bill.advance,expected);
    assert.equal(bill.balance+bill.advance,products+delivery);
  }
  assert.equal(core.amounts(null,0).advance,null);
  assert.throws(()=>core.amounts(50000,null));assert.throws(()=>core.amounts(-1,100));
});
test('Los precios pendientes permiten cotizar solo el transporte',()=>{
  const result=prepared.calculate([{...items[0],price_cents:null},items[1]],stops);
  assert.equal(result.delivery,3400);assert.equal(result.total,null);assert.equal(result.advance,null);
});
test('Cartografía del formulario y del panel coinciden para los 50 distritos y una cuadrícula de Lima y Callao',()=>{
  const model=example();
  for(const f of book.features) model.bases[f.properties.id]=rate(f.properties.id*100);
  const state=book.engine.validate(model),{snapshot}=book.prepare(model,5);
  function compare(p) {
    const a=book.engine.quote(state,p), b=core.quote(snapshot,p);
    assert.equal(b.status,a.status,JSON.stringify(p));assert.equal(b.cents,a.cents,JSON.stringify(p));
  }
  book.features.forEach(f=>compare(turf.pointOnFeature(f).geometry.coordinates));
  for(let x=0;x<50;x++) for(let y=0;y<60;y++) compare([-77.31+x*0.014,-12.53+y*0.016]);
  compare(sjl);compare(lima);
});
test('En un límite compartido se pide precisar la ubicación',()=>{
  const f=book.features.find(f=>f.properties.id===30);
  const testMap={...prepared.snapshot,features:[f,{...f,properties:{...f.properties,id:50}}]};
  assert.equal(core.quote(testMap,lima).status,'border');
});

test('Tarifas del editor, importes en soles, envío gratuito y zona bloqueada',()=>{
  const s=core.themeRates(book.features,'Miraflores = 12,50\nSan Juan de Lurigancho = 0');
  assert.equal(core.estimate(s,items,stops).delivery,1250);
  const x=core.themeRates(book.features,'Miraflores = X');
  assert.equal(core.quote(x,lima).status,'blocked');
  assert.throws(()=>core.estimate(x,items,stops));
  assert.throws(()=>core.themeRates(book.features,'Miraflores = -1'));
  assert.throws(()=>core.themeRates(book.features,'Miraflores = 12\nmiraflores = 10'));
});
test('Un destino pendiente permite simular con el asesor sin generar saldo, adelanto ni entrega gratis',()=>{
  const s=core.themeRates(book.features,'Miraflores = 14');
  const bill=core.estimate(s,items,stops);
  assert.equal(bill.assisted,true);assert.equal(bill.delivery,null);
  assert.equal(bill.total,null);assert.equal(bill.advance,null);
  assert.throws(()=>core.calculate(s,items,stops));
  assert.throws(()=>core.estimate(s,items,[stops[0],stops[0]]));
  assert.throws(()=>core.estimate(s,items,[stops[0],{point:[-71,-16],quantities:[1,0]}]));
});
test('Los respaldos del panel conservan la prioridad y el bloqueo sobre las tarifas del tema',()=>{
  const model=example();
  const bill=core.estimate(core.themeRates(book.features,JSON.stringify(model)),items,stops);
  assert.equal(bill.delivery,3400);
  model.zones[1].status='blocked';
  assert.throws(()=>core.estimate(core.themeRates(book.features,JSON.stringify(model)),items,stops));
});

test('Contraentrega usa el subtotal con descuentos y el mayor entre el mínimo y todos los envíos',()=>{
  for (const [products, shipping, eligible, advance, balance] of [
    [27900,1500,true,1500,27900], [55800,2500,true,5580,52720],
    [50000,500,true,1000,49500], [50001,6000,false,6000,50001],
    [50000,1000,false,null,null], [999,0,true,999,0]
  ]) {
    assert.deepEqual(core.amounts(products,shipping,eligible),
      {products,delivery:shipping,total:products+shipping,advance,balance});
  }
  const model=example();
  model.revision=55;
  const map=core.themeRates(rows(),JSON.stringify(model));
  assert.equal(map.revision,55);
  const result=core.calculate(map,items,[{point:lima,quantities:[1,1]},{point:sjl,quantities:[1,0]}]);
  assert.equal(result.delivery,result.stops.reduce((sum,s)=>sum+s.cents,0));
});
