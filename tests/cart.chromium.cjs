// Offline storefront run. Intercept every URL. No store credentials, orders, or payments.
const {chromium} = require('playwright-core');
const {Liquid} = require('liquidjs');
const {filters,productFixture} = require('../scripts/product_fixture.cjs');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const liquid = new Liquid({root:path.join(__dirname,'../snippets'),extname:'.liquid'});
filters(liquid);
liquid.registerFilter('asset_url', file => '/assets/'+file);
liquid.registerFilter('money', n => 'S/ '+(n/100).toFixed(2));
const routes = {root_url:'/',cart_url:'/cart',cart_update_url:'/cart/update',all_products_collection_url:'/collections/all'};
const product = productFixture({handle:'silla',name:'Silla de oficina',sku:'SILLA-001',price:12000},0);
product.url='/products/silla';
product.type='Silla Gerencial';
const rates = {version:1, revision:7, zones:[],
  bases:Object.fromEntries(Array.from({length:50},(_,i)=>[i+1,{status:'enabled',cents:1500}]))};
const shop = {metafields:{decokasa:{delivery_rates:{value:rates}}}};
product.variants.forEach((v,i)=>{v.id=101+i; v.title=i?'Gris':'Azul';});
const section = read('sections/dk-cart.liquid').split('{% schema %}')[0];
async function run(browser, width) {
  const page=await browser.newPage({viewport:{width,height:824}});
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message); console.error(e.message);});
  page.setDefaultTimeout(6000);
  shop.metafields.decokasa.checkout_lima_activo={value:false};
  shop.metafields.decokasa.contraentrega_lima_activa={value:false};
  shop.metafields.decokasa.contraentrega_culqi_test={value:false};
  let items=[], submissions=0, attributes={}, paymentRequests=[], sandboxRequests=[], agencyShippingPrice='0.00';
  function getCart(){
    return {items, attributes, taxes_included:true,cart_level_discount_applications:[],item_count:items.reduce((n,i)=>n+i.quantity,0),currency:{iso_code:'PEN'},
      original_total_price:items.reduce((n,i)=>n+i.final_line_price,0),total_price:items.reduce((n,i)=>n+i.final_line_price,0)};
  }
  const render = () => liquid.parseAndRender(section,{cart:getCart(),routes,shop,localization:{country:{iso_code:'PE'}}});
  let drawer=await liquid.renderFile('storefront-cart',{routes,shop});
  const detail=await liquid.renderFile('product-landing',{product,routes,section:{id:'product',settings:{show_price:true}}});
  const styles=['decokasa','decokasa-interface','dk-cart'].map(n=>'<link rel="stylesheet" href="/assets/'+n+'.css">').join('');
  const scripts=['decokasa-interface','decokasa'].map(n=>'<script defer src="/assets/'+n+'.js"></script>').join('');
  const layout=body=>'<!doctype html><html><head><meta name="viewport" content="width=device-width">'+styles+scripts+'</head><body class="storefront-interface"><a href="/cart" data-interface-cart>Carrito <span data-interface-cart-count></span></a>'+drawer+body+'</body></html>';
  await page.route('**/*',async route=>{
    const req=route.request(), url=new URL(req.url()), p=url.pathname;
    const html=body=>route.fulfill({contentType:'text/html; charset=utf-8',body});
    if(url.href==='https://js.culqi.com/checkout-js') return route.fulfill({contentType:'text/javascript',body:`
      window.CulqiCheckout=class {
        constructor(key,config){this.config=config;}
        open(){const b=document.createElement('button');b.textContent='Confirmar prueba '+this.config.settings.amount;
          document.querySelector(this.config.options.container).append(b);
          b.onclick=()=>{this.token={id:'ype_test_fixture'};this.culqi();};}
      };`});
    if(url.origin!=='https://test.invalid')return route.abort();
    if(/^\/assets\/[a-z-]+\.(css|js)$/.test(p))return route.fulfill({contentType:p.endsWith('css')?'text/css':'text/javascript',body:read(p.slice(1))});
    if (/^\/assets\/delivery-lima-[123]\.json$/.test(p)) return route.fulfill({contentType:'application/json',body:read(p.slice(1))});
    if(p==='/products/silla')return html(layout(detail+'<div data-interface-title="Silla"><a data-interface-card-add data-available="true" data-variant="102" href="/products/silla?variant=102"><span data-card-action-label>Ver</span></a></div>'));
    if(p==='/cart/shipping_rates.json'){
      assert.equal(url.searchParams.get('shipping_address[country]'),'PE');
      assert.ok(['PE-LMA','PE-CAL','PE-LIM'].includes(url.searchParams.get('shipping_address[province]')));
      return route.fulfill({json:{shipping_rates:[{price:agencyShippingPrice}]}});
    }
    if(p==='/cart.js')return route.fulfill({json:getCart()});
    if(p==='/apps/entregas-web/adelanto'){
      const data=req.postDataJSON();
      sandboxRequests.push(data);
      return route.fulfill({json:{state:data.source?'confirmed':'ready',publicKey:'pk_test_fixture',charge:data.source?'chr_test_fixture':null,
        dueNow:data.plan.adelantoEstimadoCentimos,total:data.plan.totalCentimos}});
    }
    if(p==='/apps/entregas-web/session'){
      const payload=req.postDataJSON();
      paymentRequests.push(payload);
      if(payload.mode==='deposit')return route.fulfill({status:422,json:{message:'El adelanto no está habilitado.'}});
      return route.fulfill({json:{checkout:url.origin+'/factura-de-prueba',dueNow:payload.plan.totalCentimos,total:payload.plan.totalCentimos}});
    }
    if(p==='/factura-de-prueba')return html('<h1 id="invoice">Checkout de prueba</h1>');
    if(p==='/cart/update.js'){
      Object.assign(attributes,req.postDataJSON().attributes);
      return route.fulfill({json:{...getCart(),token:'fixture-cart',currency:'PEN'}});
    }
    if(p==='/cart/add.js'){
      for(const {id,quantity} of req.postDataJSON().items){
        const v=product.variants.find(v=>v.id===id);
        const i=items.find(x=>x.variant_id===id);
        if(i){i.quantity+=quantity; i.final_line_price=i.quantity*i.final_price;}
        else items.push({variant_id:id,variant:v,sku:v.sku,product,key:id+':one',quantity,taxable:true,original_price:v.price,
          final_line_price:v.price*quantity,final_price:v.price,url:product.url,url_to_remove:'/cart/change?id='+id});
      }
      return route.fulfill({json:{items}});
    }
    if(p==='/cart/change.js'){
      const {id,quantity}=req.postDataJSON();
      const item=items.find(x=>x.key===id);
      if(!item||quantity>10)return route.fulfill({status:422,json:{}});
      item.quantity=quantity;
      item.final_line_price=item.final_price*quantity;
      items=items.filter(i=>i.quantity>0);
      return route.fulfill({json:getCart()});
    }
    if(p==='/cart' && req.method()==='POST'){
      assert.equal(req.postData(),'checkout=1');
      submissions++;
      return html('<h1 id="intent">Checkout</h1>');
    }
    const state=()=>liquid.parseAndRender(read('sections/local-delivery-state.liquid').split('{% schema %}')[0],{cart:getCart(),shop});
    if(p==='/cart' && url.searchParams.has('sections'))return route.fulfill({json:{'dk-cart':await render(),'local-delivery-state':await state()}});
    if(p==='/cart' && url.searchParams.get('section_id')==='dk-cart')return html(await render());
    if(p==='/cart')return html(layout('<main class="wrap dk-page"><p data-cart-page-message hidden></p>'+await render()+await state()+await liquid.renderFile('cart-delivery',{cart:getCart(),routes,shop})+'</main>'));
    return route.fulfill({status:204});
  });
  const wait = (count,scope='#InterfaceCart')=>page.waitForSelector(scope+' [data-dk-content][data-count="'+count+'"][aria-busy="false"]');
  const fit=async selector=>{const result=await page.locator(selector).evaluate(el=>[el.scrollWidth,el.clientWidth]);assert.ok(result[0]<=result[1]+1,selector+' width '+result);};
  await page.goto('https://test.invalid/products/silla');
  await page.fill('[data-product-quantity]','2');
  await page.click('[data-interface-product-add]');
  await wait(2);
  assert.equal(items[0].variant_id,101);
  await page.click('dialog[open] [data-dk-continue]');
  await page.click('[data-interface-card-add]');
  await wait(3);
  assert.equal(items.length,2);
  await fit('#InterfaceCart');
  await page.click('#InterfaceCart [data-key="102:one"] [data-dk-step="1"]');
  await wait(4);
  assert.equal(items[1].quantity,2);
  await page.fill('#InterfaceCart [data-key="101:one"] input','11');
  await page.keyboard.press('Tab');
  await page.waitForSelector('#InterfaceCart [data-cart-feedback]:not([hidden])');
  await page.waitForFunction(()=>document.querySelector('[data-cart-feedback]').textContent.includes('no está disponible'));
  assert.equal(items[0].quantity,2);
  await page.click('#InterfaceCart [data-dk-checkout]');
  await page.waitForSelector('.dk-page [data-dk-line]');
  await fit('.dk-page');
  await fit('.dk-page .dk-cart');
  await page.waitForSelector('.request-dialog[open]');
  assert.equal(submissions,0);
  const local=page.locator('[data-local-order]');
  await local.getByRole('button',{name:'Continuar'}).click();
  await local.locator('[name="recipient"]').fill('Prueba local');
  await local.locator('[name="contact_phone"]').fill('000000000');
  await local.getByRole('button',{name:'Continuar'}).click();
  await page.waitForFunction(()=>document.querySelectorAll('[data-district-search] option').length===51);
  const district = local.getByRole('combobox',{name:'Buscar distrito'});
  await district.fill('ancon');
  assert.equal(await local.getByRole('option',{name:'Ancón',exact:true}).count(),1);
  await district.fill('zzz');
  await local.getByText('Sin coincidencias.',{exact:false}).waitFor();
  await district.press('Escape');
  assert.equal(await district.getAttribute('aria-expanded'),'false');
  await district.fill('brena');
  await district.press('ArrowDown');
  await district.press('Enter');
  assert.equal(await district.inputValue(),'Breña');
  await district.fill('san bor');
  await local.getByRole('option',{name:'San Borja',exact:true}).click();
  assert.equal(await district.inputValue(),'San Borja');
  assert.match(await local.locator('[data-quote]').innerText(),/Falta marcar/);
  assert.equal(await local.evaluate(el=>el.decokasaRequestItems().length),2);
  await local.locator('[data-map-center]').click();
  await local.locator('[name="street_address"]').fill('Dirección ficticia 1');
  await local.getByRole('radio',{name:/Contraentrega con adelanto/}).check();
  const summary = local.locator('[data-order-summary]');
  assert.equal(await summary.locator('[data-summary-destination]').innerText(),'San Borja');
  assert.equal(await local.locator('[data-deposit-amount]').innerText(),'S/ 15.00');
  assert.equal(await local.locator('[data-balance-amount]').innerText(),await summary.locator('[data-summary-products]').innerText());
  assert.equal(await local.locator('[data-full-amount]').innerText(),await summary.locator('[data-summary-total]').innerText());
  const radio = await local.locator('[value="deposit"]').boundingBox();
  assert.ok(radio.width <= 22 && radio.height <= 22);
  await fit('[data-payment-choices]');
  await fit('[data-order-summary]');
  if (width <= 480) {
    const action = await local.locator('[data-enable-form]').boundingBox();
    const back = await local.locator('[data-local-back]').boundingBox();
    assert.ok(action.y + action.height <= back.y + 1);
  }
  await local.getByRole('button',{name:'Guardar y coordinar la contraentrega'}).click();
  await local.locator('[data-coordinate]').waitFor();
  assert.match(decodeURIComponent(await local.locator('[data-coordinate]').getAttribute('href')).replace(/\+/g,' '),/Adelanto de delivery S\/ 15.00/);
  assert.equal(JSON.parse(attributes['Distribución de entrega Lima']).modalidadPago,'deposit');
  assert.equal(paymentRequests.length,0);
  await local.getByRole('radio',{name:/Pago total/}).check();
  await local.getByRole('button',{name:'Guardar entrega en el carrito'}).click();
  await page.waitForFunction(()=>document.querySelector('[data-local-status]').textContent.includes('Entrega guardada'));
  assert.match(await local.locator('[data-coordinate]').getAttribute('href'),/^https:\/\/wa\.me\//);
  const plan=JSON.parse(attributes['Distribución de entrega Lima']);
  assert.equal(plan.modalidadPago,'full');
  assert.equal(plan.entregas.length,1);
  assert.equal(plan.productos.length,2);
  assert.equal(plan.entregas[0].punto.length,2);
  assert.equal(plan.contacto.telefono,'000000000');
  assert.equal(plan.deliveryCentimos,1500);
  assert.equal(plan.adelantoEstimadoCentimos,1500);
  assert.equal(plan.totalCentimos,plan.adelantoEstimadoCentimos+plan.saldoEstimadoCentimos);
  assert.equal(plan.saldoEstimadoCentimos,plan.subtotalCentimos);
  assert.equal(submissions,0);
  await page.goto('https://test.invalid/cart');
  await page.click('.dk-page [data-dk-checkout]');
  await page.waitForSelector('.request-dialog[open]');
  await local.getByRole('button',{name:'Continuar'}).click();
  assert.equal(await local.locator('[name="contact_phone"]').inputValue(),'000000000');
  await local.getByRole('button',{name:'Continuar'}).click();
  assert.equal(await local.locator('[name="street_address"]').inputValue(),'Dirección ficticia 1');
  await page.locator('[data-local-clear]').click();
  await page.waitForSelector('.dk-page [data-dk-checkout]');
  assert.equal(attributes['Distribución de entrega Lima'],'');
  await fit('.dk-page');
  await page.click('.dk-page [data-key="101:one"] [data-dk-remove]');
  await wait(2,'.dk-page');
  assert.equal(items.length,1);
  assert.equal(items[0].variant_id,102);
  assert.equal(await page.locator('[data-local-order]').evaluate(el=>el.decokasaRequestItems().length),1);
  await page.click('.dk-page .dk-province-link');
  assert.equal(await local.locator('[name=delivery_area]').inputValue(),'other');
  await local.getByText('Pagas el 100 % de los productos antes del despacho.').waitFor();
  assert.match(await local.locator('[data-province-due]').innerText(),/Pagas hoy por los productos/);
  await local.locator('[data-tax-copy]').first().getByText('Ver detalle de impuestos').click();
  assert.match(await local.locator('[data-tax-copy]').first().innerText(),/IGV incluido en productos/);
  assert.equal(await local.locator('[name=payment_mode]:visible').count(),0);
  const actualGross = items.reduce((sum,item)=>sum+item.final_line_price,0);
  assert.match(await local.locator('[data-tax-copy]').first().innerText(),new RegExp((Math.round(actualGross*18/118)/100).toFixed(2).replace('.', '\\.')));
  await local.getByRole('button',{name:'Continuar al pago total'}).click();
  await page.waitForSelector('#intent');
  assert.equal(submissions,1);
  shop.metafields.decokasa.checkout_lima_activo.value=true;
  shop.metafields.decokasa.contraentrega_lima_activa.value=true;
  drawer=await liquid.renderFile('storefront-cart',{routes,shop});
  await page.goto('https://test.invalid/cart');
  await page.click('.dk-page [data-dk-checkout]');
  await local.getByRole('button',{name:'Continuar'}).click();
  await local.locator('[name=recipient]').fill('Cliente de prueba');
  await local.locator('[name=contact_phone]').fill('000000000');
  await local.locator('[name=contact_email]').fill('cliente@example.invalid');
  await local.getByRole('button',{name:'Continuar'}).click();
  await page.waitForFunction(()=>document.querySelectorAll('[data-district-search] option').length===51);
  await local.locator('[data-map-center]').click();
  await local.locator('[name=street_address]').fill('Dirección ficticia');
  await local.getByRole('radio',{name:/Contraentrega con adelanto/}).check();
  await local.getByRole('button',{name:'Pagar solo el adelanto'}).click();
  await local.getByText('El adelanto no está habilitado.').waitFor();
  assert.equal(paymentRequests.length,1);
  assert.equal(submissions,1);
  await local.getByRole('radio',{name:/Pago total/}).check();
  await local.getByRole('button',{name:'Continuar al pago'}).click();
  await page.waitForSelector('#invoice');
  assert.deepEqual(paymentRequests.map(p=>p.mode),['deposit','full']);
  const initialBases = rates.bases;
  rates.bases = Object.fromEntries(Object.keys(initialBases).map(id=>[id,{status:'blocked',cents:null}]));
  try {
    await page.goto('https://test.invalid/cart#envio-lima');
    await local.getByRole('button',{name:'Continuar',exact:true}).click();
    await local.getByRole('button',{name:'Continuar',exact:true}).click();
    await page.waitForFunction(()=>document.querySelectorAll('[data-district-search] option').length===51);
    await local.locator('[data-map-center]').click();
    const agency=local.getByRole('button',{name:'Enviar todo el pedido por agencia'});
    await agency.waitFor();
    assert.equal(await local.getByRole('button',{name:'Guardar entrega en el carrito'}).isVisible(),false);
    assert.match(await local.locator('[data-agency-fallback]').innerText(),/100 % de los productos/);
    assert.equal(await local.locator('[data-payment-choices]').isVisible(),false);
    assert.equal(paymentRequests.length,2);
    const beforeAgency={...attributes};
    agencyShippingPrice='14.00';
    await agency.click();
    await local.locator('[data-agency-status]').getByText(/cargo de envío/).waitFor();
    assert.equal(submissions,1);
    agencyShippingPrice='0.00';
    await agency.click();
    await page.waitForSelector('#intent');
    const savedAgency=JSON.parse(attributes['Envío por agencia']);
    assert.equal(savedAgency.regionAgencia,'PE-LMA');
    assert.equal(savedAgency.modalidadPago,'agency');
    assert.equal(savedAgency.deliveryCentimos,0);
    assert.equal(savedAgency.totalCentimos,savedAgency.subtotalCentimos);
    assert.equal(savedAgency.contacto.telefono,'000000000');
    assert.equal(attributes['Distribución de entrega Lima'],'');
    assert.equal(submissions,2);
    // Restore the native draft fixture for the independent deposit path below.
    attributes=beforeAgency;
  } finally { rates.bases = initialBases; }
  shop.metafields.decokasa.contraentrega_culqi_test.value=true;
  shop.metafields.decokasa.checkout_lima_activo.value=false;
  shop.metafields.decokasa.contraentrega_lima_activa.value=false;
  await page.goto('https://test.invalid/cart');
  await page.click('.dk-page [data-dk-checkout]');
  await local.getByRole('button',{name:'Continuar',exact:true}).click();
  await local.getByRole('button',{name:'Continuar',exact:true}).click();
  await page.waitForSelector('[data-payment-choices]:visible');
  await local.getByRole('radio',{name:/Contraentrega con adelanto/}).check();
  await local.getByRole('button',{name:'Probar el adelanto con Culqi'}).click();
  await page.getByRole('button',{name:/Confirmar prueba/}).click();
  await page.getByText(/Culqi confirmó el adelanto de prueba/).waitFor();
  assert.equal(sandboxRequests.length,2);
  assert.equal(sandboxRequests[0].requestId,sandboxRequests[1].requestId);
  assert.equal(sandboxRequests[1].source,'ype_test_fixture');
  assert.equal(submissions,2);
  assert.deepEqual(errors,[]);
  console.log('Chrome '+width+'px OK: product, card, drawer, stock rejection, cart, Lima map, checkout intent');
  await page.close();
}
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try {for (const width of [360,1280,320]) await run(browser,width);}
  finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
