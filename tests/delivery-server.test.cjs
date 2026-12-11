'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const os=require('node:os');
const fs=require('node:fs');
const {randomBytes}=require('node:crypto');
const {createDeliveryServer}=require('../integrations/delivery/server.cjs');
const password=randomBytes(32).toString('hex');
const auth='Basic '+Buffer.from('admin:'+password).toString('base64');
const origin='https://delivery.example.invalid';
const store='https://shop.example.invalid';
const settings={password,origin,shops:[store]};
const send=(server,url,params={})=>new Promise((resolve,reject)=>{
  const headers={host:'delivery.example.invalid',...params.headers};
  const req={headers,url,method:params.method||'GET',async *[Symbol.asyncIterator](){
    if (params.body) yield Buffer.from(params.body);
  }};
  const res={headers:{},setHeader(k,v){this.headers[k]=v;},writeHead(status){this.status=status;},
    end(content){resolve({status:this.status,headers:this.headers,text:content.toString()});},
    destroy(){reject(Error('Respuesta interrumpida.'));}};
  server.emit('request',req,res);
});
function open() {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'dk-delivery-test-'));
  const file=path.join(dir,'rates.json');
  const setup=()=>createDeliveryServer({...settings,file});
  return {setup,server:setup().server};
}
const getRates=server=>send(server,'/admin/rates',{headers:{authorization:auth}});
const putRates=(server,model,extra={})=>send(server,'/admin/rates',{method:'PUT',headers:{
  origin,authorization:auth,'content-type':'application/json','if-match':'"0"',...extra
},body:JSON.stringify(model)});
test('Sin credencial no se puede leer ni modificar el panel',async()=>{
  const {server}=open();
  for (const route of ['/admin','/admin/rates','/admin/panel.js']) assert.equal((await send(server,route)).status,401);
  assert.equal((await putRates(server,{}, {authorization:''})).status,401);
  assert.equal((await putRates(server,{}, {origin:store})).status,403);
  assert.equal((await send(server,'/admin',{headers:{authorization:auth,host:'other.invalid'}})).status,403);
  assert.equal((await send(server,'/preview/test.html')).status,404);
  assert.equal((await getRates(server)).status,200);
});
test('Escritura validada, control de versiones y lectura al reabrir',async()=>{
  const {server,setup}=open();
  const {model}=JSON.parse((await getRates(server)).text);
  assert.equal((await putRates(server,{...model,zones:[{}]})).status,422);
  model.bases[30]={status:'enabled',cents:2100};
  assert.equal((await putRates(server,model)).status,200);
  model.bases[30].cents=0;
  assert.equal((await putRates(server,model)).status,412);
  const reopened=setup();
  const latest=JSON.parse((await getRates(reopened.server)).text);
  assert.equal(latest.model.bases[30].cents,2100);assert.equal(latest.revision,1);
  assert.equal(reopened.calculate([{title:'Producto',price_cents:10000,quantity:1}],
    [{point:[-77.0314,-12.121],quantities:[1],cents:0}]).delivery,2100);
});
test('La vista pública omite el editor y restringe los orígenes de navegador',async()=>{
  const {server}=open();
  const get=site=>send(server,'/v1/coverage',{headers:{origin:site}});
  const ok=await get(store);
  assert.equal(ok.status,200);assert.equal(ok.headers['Access-Control-Allow-Origin'],store);
  assert.equal(JSON.parse(ok.text).model,undefined);
  assert.equal((await get('https://other.example.invalid')).status,403);
  assert.equal((await send(server,'/v1/coverage',{method:'PUT'})).status,404);
});
test('El panel no arranca con credenciales incompletas o con una vista previa pública',()=>{
  assert.throws(()=>createDeliveryServer({...settings,password:'x'}));
  assert.throws(()=>createDeliveryServer({...settings,origin:'http://example.invalid'}));
  assert.throws(()=>createDeliveryServer({...settings,preview:true}));
});
