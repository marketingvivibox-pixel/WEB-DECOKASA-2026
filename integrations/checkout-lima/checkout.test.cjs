'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createHmac,randomUUID}=require('node:crypto');
const {DatabaseSync}=require('node:sqlite');
const {createService,verifyProxy}=require('./server.cjs');
const {prepare,verify}=require('./checkout.cjs');
function folder(){
  const plan={version:1,revision:4,contacto:{nombre:'Cliente ficticio',telefono:'000000000',email:'cliente@example.invalid'},
    productos:[{linea:'123:abc',sku:'SILLA',cantidad:2}],
    entregas:[{punto:[-77.001,-12.105],cantidades:[1],direccion:'Dirección ficticia A',referencia:''},
      {punto:[-77.029,-12.122],cantidades:[1],direccion:'Dirección ficticia B',referencia:''}],
    deliveryCentimos:2500,totalCentimos:58300,adelantoEstimadoCentimos:5580};
  const money=cents=>({shopMoney:{amount:(cents/100).toFixed(2),currencyCode:'PEN'}});
  const tally=(due=58300)=>({totalPriceSet:money(58300),totalShippingPriceSet:money(2500),amountDueNowSet:money(due),amountDueLaterSet:money(58300-due)});
  const bases=Object.fromEntries(Array.from({length:50},(_,i)=>[i+1,{status:'enabled',cents:1500}]));
  const {rows}=require('../delivery/server.cjs');
  bases[rows().find(d=>d.properties.name==='Miraflores').properties.id].cents=1000;
  let created=0,draft;
  const settings={plus:false};
  async function query(doc,variables){
    if(doc.includes('query DeliveryProducts'))return {shop:{currencyCode:'PEN',plan:{shopifyPlus:settings.plus},metafield:{value:JSON.stringify({version:1,bases,zones:[],revision:4})}},
      nodes:[{id:'gid://shopify/ProductVariant/123',sku:'SILLA',availableForSale:true,inventoryItem:{tracked:true},inventoryPolicy:'DENY',inventoryQuantity:10,
        product:{productType:'Silla Gerencial',status:'ACTIVE',onlineStoreUrl:'https://example.invalid/products/silla'}}]};
    if(doc.includes('paymentTermsTemplates'))return {paymentTermsTemplates:[{id:'terms',paymentTermsType:'FULFILLMENT'}]};
    if(doc.includes('mutation DeliveryCalculate'))return {draftOrderCalculate:{userErrors:[],calculatedDraftOrder:tally(variables.input.deposit ? 5580 : 58300)}};
    if(doc.includes('mutation DeliveryCreate')){
      created++;
      draft={...tally(variables.input.deposit?5580:58300),id:'draft',invoiceUrl:'https://example.invalid/checkout/test',status:'OPEN'};
      return {draftOrderCreate:{userErrors:[],draftOrder:draft}};
    }
    if(doc.includes('query DeliveryDraft'))return {draftOrders:{nodes:draft?[draft]:[]}};
    throw Error('Operación inesperada');
  }
  return {plan,query,settings,tally,created:()=>created};
}
test('Cotiza dos direcciones y conserva los SKU y gastos de envío en la solicitud nativa',async()=>{
  const f=folder();
  const {input,quote}=await prepare(f.query,f.plan,'full');
  assert.equal(quote.total,58300);assert.equal(quote.advance,5580);assert.equal(quote.balance,52720);
  assert.equal(input.shippingLine.priceWithCurrency.amount,'25.00');assert.equal(JSON.parse(input.note).length,2);
  assert.deepEqual(input.lineItems,[{variantId:'gid://shopify/ProductVariant/123',quantity:2}]);
  await assert.rejects(prepare(f.query,f.plan,'deposit'),/no tiene habilitado/);
  f.settings.plus=true;
  const partial=await prepare(f.query,f.plan,'deposit');
  assert.equal(partial.input.paymentTerms.paymentTermsTemplateId,'terms');
  assert.throws(()=>verify(f.tally(),quote,'deposit'),/otro importe/);
  assert.equal(f.created(),0);
});
test('Valida de nuevo el punto, distribución, revisión, SKU y total del carrito',async()=>{
  for (const amend of [p=>p.revision--,p=>p.productos[0].sku='OTRO',p=>p.totalCentimos--,
    p=>p.entregas[0].cantidades=[2],p=>p.entregas[0].punto=[0,0],p=>p.deliveryCentimos=0]) {
    const f=folder();amend(f.plan);
    await assert.rejects(prepare(f.query,f.plan,'full'));assert.equal(f.created(),0);
  }
});
test('El proxy limita una solicitud repetida a un solo borrador y evita convertir adelanto en total',async(t)=>{
  const f=folder(),db=new DatabaseSync(':memory:'),shop='fixture.myshopify.com',secret=randomUUID();
  const server=createService({shop,secret,db,query:f.query,publicHost:'example.invalid'});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve)); t.after(async()=>{await new Promise(r=>server.close(r));db.close();});
  const query=new URLSearchParams({shop,timestamp:String(Math.floor(Date.now()/1000))});
  query.set('signature',createHmac('sha256',secret).update('shop='+shop+'timestamp='+query.get('timestamp')).digest('hex'));
  assert.ok(verifyProxy(query,shop,secret));assert.equal(verifyProxy(query,shop,secret,Date.now()+900000),false);
  const endpoint='http://127.0.0.1:'+server.address().port+'/session?'+query;
  const body={requestId:randomUUID(),mode:'full',plan:f.plan};
  const send=b=>fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});
  const first=await send(body);assert.equal(first.status,200);assert.equal((await first.json()).dueNow,58300);
  assert.equal((await send(body)).status,200);assert.equal(f.created(),1);
  assert.equal((await send({...body,mode:'deposit'})).status,409);
  assert.equal((await send({...body,requestId:randomUUID(),mode:'deposit'})).status,422);
  assert.equal(f.created(),1);
});

test('El adelanto de integración funciona en Basic y verifica la confirmación e idempotencia', async t => {
  const {createSandbox}=require('./culqi-test.cjs');
  const f=folder(), db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  const plan={...f.plan,saldoEstimadoCentimos:52720};
  const details={requestId:randomUUID(),plan,mode:'deposit'};
  let charges=0, uncertain=false;
  const request=async(url,options)=>{
    charges++;
    assert.equal(url,'https://api.culqi.com/v2/charges');
    assert.equal(JSON.parse(options.body).amount,5580);
    if (uncertain) throw Error('Sin respuesta');
    return {ok:true,json:async()=>({object:'charge',id:'chr_test_fixture',amount:5580,currency_code:'PEN',capture:true,amount_refunded:0})};
  };
  const settings={db,query:f.query,publicKey:'pk_test_fixture',secretKey:'sk_test_fixture',request};
  assert.throws(()=>createSandbox({...settings,secretKey:'sk_live_fixture'}),/integración/);
  const send=createSandbox(settings);
  assert.equal((await send(details,'a')).dueNow,5580);
  await assert.rejects(send({...details,plan:{...plan,adelantoEstimadoCentimos:1}},'b'),/adelanto/);
  await assert.rejects(send({...details,source:'ype_live_fixture'},'a'),/prueba/);
  assert.equal(charges,0);
  const paid=await send({...details,source:'ype_test_fixture'},'a');
  assert.deepEqual(paid,{charge:'chr_test_fixture',state:'confirmed',dueNow:5580,total:58300});
  assert.deepEqual(await send(details,'a'),paid);
  await assert.rejects(send(details,'changed'),/otro pedido/);
  assert.equal(charges,1);
  uncertain=true;
  const other={...details,requestId:randomUUID(),source:'tkn_test_fixture'};
  await assert.rejects(send(other,'c'),/Sin respuesta/);
  await assert.rejects(send(other,'c'),/verificación/);
  assert.equal(charges,2);
  assert.equal(f.created(),0);
});
