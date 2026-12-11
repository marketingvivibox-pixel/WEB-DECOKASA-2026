'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const core = require('../assets/delivery-core.js');
const {rows} = require('../integrations/delivery/server.cjs');
const catalog = require('../integrations/delivery/catalog.cjs');
const script = fs.readFileSync(path.resolve(__dirname,'../assets/delivery.js'),'utf8');

function fixture(themeTariffs) {
  const catalogData=catalog(rows());
  const raw=catalogData.empty();
  raw.bases[30]={status:'enabled',cents:1900};raw.bases[46]={status:'enabled',cents:1500};
  let snapshot=catalogData.prepare(raw,1).snapshot;
  const elements=new Map(), requests=[], clicks={};
  function element() {
    return {dataset:{},value:'',children:[],hidden:false,handlers:{},classList:{toggle(){}},
      addEventListener(type,cb){this.handlers[type]=cb;},removeAttribute(){},setAttribute(){},focus(){},
      add(child){this.children.push(child);},append(...children){this.children.push(...children);},
      replaceChildren(){this.children=[];},closest(){return {hidden:false};}};
  }
  function find(key) {
    if (!elements.has(key)) elements.set(key,element());
    return elements.get(key);
  }
  const fields=['department','province','district','street_address','address_details','address_reference'].map(name=>{
    const f=find('[name='+name+']');f.name=name;return f;
  });
  find('[data-delivery-address]').querySelectorAll=()=>fields;
  find('[data-dk-delivery]').dataset={service:'https://delivery.example.invalid',mapJs:'leaflet.js',mapCss:'leaflet.css'};
  if(themeTariffs!==undefined) Object.assign(find('[data-dk-delivery]').dataset,{
    service:'',tariffs:themeTariffs,limaOne:'one',limaTwo:'two',limaThree:'three'
  });
  find('[data-region]').value='local';
  const lines=[{title:'Negra',shopify_variant_id:1,quantity:2,price_cents:12000},
    {title:'Gris',shopify_variant_id:2,quantity:1,price_cents:20000}];
  const form={querySelector:find,isConnected:true,decokasaRequestItems:()=>lines,
    closest:()=>null,requestSubmit:()=>{form.accepted=form.decokasaDelivery.beforeSubmit();}};
  const map={on(name,cb){clicks[name]=cb;},setView(){return map;},invalidateSize(){},getZoom(){return 15;}};
  const marker={addTo(){return marker;},on(){},getLatLng(){return {};},remove(){},setLatLng(){}};
  const leaflet={map:()=>map,noConflict:()=>leaflet,divIcon(){},marker:()=>marker,
    control:{attribution:()=>marker},tileLayer:()=>marker};
  const document={querySelectorAll:()=>[],createElement:element,head:{append(child){child.onload();}}};
  const window={DecokasaDeliveryCore:core,L:leaflet,confirm:()=>true};
  const fetch=async (url,options)=>{requests.push({url,options});return {ok:true,json:async()=>themeTariffs===undefined ? snapshot : {features:url==='one'?rows():[]}};};
  vm.runInNewContext(script,{window,document,location:{origin:'https://shop.example.invalid'},fetch,URL,Option:function(){},
    AbortSignal:{timeout(){}}});
  const controller=window.DecokasaDelivery.mount(form);
  const tick=async()=>{for(let i=0;i<18;i++)await Promise.resolve();};
  const pin=(lng,lat)=>clicks.click({latlng:{lng,lat}});
  const button=name=>find('[data-'+name+']');
  function address(value){find('[name=street_address]').value=value;button('delivery-address').handlers.input();}
  const assign=(index,n)=>{
    const input=button('assignments').children[index+1].children[0];
    input.value=String(n);input.oninput();
  };
  function change() {raw.bases[30].cents=2800;snapshot=catalogData.prepare(raw,2).snapshot;}
  return {controller,form,tick,button,address,pin,assign,change,find,lines,requests,window};
}
test('Dividir requiere una segunda acción y cancelar mantiene el primer destino',async()=>{
  const {controller,tick,button,pin,address}=fixture();
  controller.enter();await tick();pin(-77.0314,-12.121);address('Dirección de prueba 1');
  button('add-stop').onclick();assert.equal(button('stop-tabs').children.length,1);
  assert.equal(controller.beforeSubmit(),false);
  button('cancel-stop').onclick();assert.equal(button('stop-tabs').children.length,1);
  button('add-stop').onclick();button('accept-stop').onclick();
  assert.equal(button('stop-tabs').children.length,2);
  button('stop-remove').onclick();assert.equal(button('stop-tabs').children.length,1);
});
test('Distribuir variantes entre dos domicilios, conservar la dirección y consultar sin transmitir el pedido',async()=>{
  const {controller,form,tick,button,pin,address,assign,requests,find}=fixture();
  controller.enter();await tick();pin(-77.0314,-12.121);address('Calle ficticia 1');
  button('add-stop').onclick();button('accept-stop').onclick();
  pin(-76.995,-12.019);address('Calle ficticia 2');assign(0,1);
  assert.equal(controller.beforeSubmit(),false);assert.match(button('delivery-error').textContent,/de más/);
  button('stop-tabs').children[0].onclick();assign(0,1);
  assert.equal(find('[name=street_address]').value,'Calle ficticia 1');
  assert.equal(controller.beforeSubmit(),false);await tick();
  assert.equal(form.accepted,true);
  const receipt=controller.summary().join('\n');
  assert.match(receipt,/Calle ficticia 1/);assert.match(receipt,/Calle ficticia 2/);
  assert.match(receipt,/Total con delivery S\/ 474.00/);
  assert.doesNotMatch(receipt,/adelant/i);
  for (const r of requests) {
    assert.equal(r.url,'https://delivery.example.invalid/v1/coverage');
    assert.equal(r.options.body,undefined);assert.equal(r.options.credentials,'omit');
  }
});
test('Una tarifa cambiada exige una nueva confirmación y descarta el total anterior',async()=>{
  const {controller,form,tick,button,pin,address,change}=fixture();
  controller.enter();await tick();pin(-77.0314,-12.121);address('Calle ficticia 1');
  change();assert.equal(controller.beforeSubmit(),false);await tick();
  assert.equal(form.accepted,undefined);assert.match(button('delivery-error').textContent,/actualizó/);
  assert.match(button('delivery-total').textContent,/468.00/);
  controller.beforeSubmit();await tick();assert.equal(form.accepted,true);
});
test('Una modificación de cantidad durante la validación no se confirma por accidente',async()=>{
  const {controller,form,tick,pin,address,lines}=fixture();
  controller.enter();await tick();pin(-77.0314,-12.121);address('Calle ficticia 1');
  controller.beforeSubmit();lines[0].quantity=3;await tick();
  assert.equal(form.accepted,undefined);assert.equal(controller.beforeSubmit(),false);
});
test('Las otras provincias mantienen la solicitud asistida sin una tarifa ficticia',async()=>{
  const {controller,tick,button,find}=fixture();
  controller.enter();await tick();button('region').value='other';button('region').onchange();
  find('[name=province]').value='Lima';assert.equal(controller.beforeSubmit(),false);
  find('[name=province]').value='Arequipa';assert.equal(controller.beforeSubmit(),true);
  assert.equal(controller.summary(),null);assert.equal(find('[name=delivery_plan]').disabled,true);
});

test('Tema sin tarifas permite cotizar con asesor sin gratuidad ni cobro',async()=>{
  const {controller,tick,pin,address,find,requests}=fixture('');
  controller.enter();await tick();pin(-77.0314,-12.121);address('Dirección de prueba');
  assert.equal(controller.beforeSubmit(),true);
  const plan=JSON.parse(find('[name=delivery_plan]').value);
  assert.equal(plan.assisted,true);
  for (const part of ['delivery','total','advance','balance']) assert.equal(plan[part],null);
  assert.match(controller.summary().join(' '),/Por cotizar/);
  assert.doesNotMatch(controller.summary().join(' '),/S\/|gratis/);
  assert.equal(requests.length,3);
});
test('La tarifa configurada en Shopify se usa al confirmar y respeta bloqueos',async()=>{
  for(const tariff of ['18,50','X']) {
    const {controller,tick,pin,address,find}=fixture('Miraflores = '+tariff);
    controller.enter();await tick();pin(-77.0314,-12.121);address('Dirección de prueba');
    assert.equal(controller.beforeSubmit(),tariff!=='X');
    if(tariff!=='X') assert.equal(JSON.parse(find('[name=delivery_plan]').value).delivery,1850);
    else assert.equal(find('[name=delivery_plan]').disabled,true);
  }
});
