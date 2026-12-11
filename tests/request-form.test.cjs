// Regression tests for the transition from the simulated form to native checkout.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {Liquid} = require('liquidjs');
const {parseHTML, DOMParser} = require('linkedom');
const {filters} = require('../scripts/product_fixture.cjs');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const engine = new Liquid({root:path.join(root, 'snippets'), extname:'.liquid'});
filters(engine);
engine.registerFilter('money', cents => 'S/ ' + (cents / 100).toFixed(2));
const section = read('sections/dk-cart.liquid').split('{% schema %}')[0];
const routes = {cart_url:'/cart',cart_add_url:'/cart/add',all_products_collection_url:'/collections/all'};
function line(id, qty = 1, unit = 9500) {
  return {key:id + ':key', sku:'SKU-' + id, variant_id:id, quantity:qty, url:'/products/silla?variant=' + id,
    url_to_remove:'/cart/change?id=' + id + '&quantity=0',
    product:{title:'Silla', has_only_default_variant:false},
    variant:{title:id === 101 ? 'Azul' : 'Gris', available:true},
    original_price:unit, final_price:unit, final_line_price:qty*unit};
}
function cart(items) {
  const sum = f => items.reduce((total,item) => total + f(item), 0);
  return {currency:{iso_code:'PEN'}, items, item_count:sum(i=>i.quantity),
    total_price:sum(i=>i.final_line_price), original_total_price:sum(i=>i.original_price*i.quantity)};
}
const render = items => engine.parseAndRender(section, {cart:cart(items),routes});
const view = async items => parseHTML(await render(items)).document;
test('Carrito vacío sin pago, dos colores con una sola compra y descuento de Shopify', async () => {
  const empty = await view([]);
  assert.ok(empty.querySelector('.dk-empty'));
  assert.equal(empty.querySelector('[name=checkout]'), null);
  const a = line(101, 2);
  a.final_line_price -= 1000;
  const doc = await view([a,line(202)]);
  assert.equal(doc.querySelectorAll('[data-dk-line]').length, 2);
  assert.equal(doc.querySelectorAll('[name=checkout]').length, 1);
  assert.equal(doc.querySelector('form').getAttribute('action'), '/cart');
  assert.equal(doc.querySelector('form').getAttribute('method'), 'post');
  assert.equal(doc.querySelector('[data-dk-content]').dataset.total, '27500');
  assert.match(doc.querySelector('.dk-savings').textContent,/10\.00/);
  assert.match(doc.querySelector('.dk-lines').textContent,/Azul[\s\S]*Gris/);
  assert.ok(doc.querySelector('[data-key="101:key"] [data-dk-remove]'));
});
test('Un artículo no disponible, con precio pendiente, sin SKU o sin existencias bloquea todo el pago', async () => {
  for (const patch of [{sku:' '},{original_price:0},{variant:{available:false}},
    {variant:{available:true,inventory_management:'shopify',inventory_policy:'deny',inventory_quantity:1}}]) {
    const doc = await view([line(101),Object.assign(line(202,2),patch)]);
    assert.equal(doc.querySelector('[name=checkout]'),null);
    assert.equal(doc.querySelectorAll('[data-blocked]').length,1);
    assert.ok(doc.querySelector('.dk-warning a[href^="https://wa.me/"]'));
  }
});
test('Seis cajas de un acabado requieren su tarifa real. Cinco no activan el tramo', async () => {
  const floor = n => {
    const item = line(101,n);
    item.product.metafields={decokasa:{quantity_prices:{value:[{min_boxes:6,price_cents:9000}]}}};
    return item;
  };
  assert.ok((await view([floor(5)])).querySelector('[name=checkout]'));
  const six = floor(6);
  assert.equal((await view([six])).querySelector('[name=checkout]'),null);
  six.final_line_price = 54000;
  assert.ok((await view([six])).querySelector('[name=checkout]'));
});
test('SPC envía id y cajas a Shopify. La ficha ya no pide datos de contacto', async () => {
  const item = line(101);
  const variant = {...item.variant, sku:item.sku, id:101, price:item.original_price};
  const html = await engine.renderFile('request-form',{routes,product:{variants:[variant],selected_or_first_available_variant:variant}});
  const doc = parseHTML(html).document;
  assert.equal(doc.querySelector('form').getAttribute('action'),'/cart/add');
  assert.equal(doc.querySelector('select[name=id] option').dataset.buyable,'true');
  assert.ok(doc.querySelector('input[name=quantity][required]'));
  assert.equal(doc.querySelector('[name=return_to]').value, '/cart');
  assert.doesNotMatch(html+read('snippets/product-landing.liquid'), /Simular solicitud|request-form\.js|name="(?:phone|email|comment|address)"/i);
});
test('Las cantidades se agrupan por variante y se rechazan fracciones, cero e IDs incorrectos', () => {
  const source = read('assets/decokasa-interface.js');
  const from = (a,b) => source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));
  const lines = vm.runInNewContext('const maxUnits=1000000;\n'+from('function validUnits','function addToCart')+from('function shopifyLines','async function cartRequest')+'\nshopifyLines');
  const units = [1,2,0,-1,1.5,'',1000001,'NaN'];
  assert.deepEqual(JSON.parse(JSON.stringify(lines([...units.map(units=>({variant:'101',units})),{variant:'202',units:2},{variant:'xyz',units:1}]))),[{id:101,quantity:3},{id:202,quantity:2}]);
});
test('Compra revalida importes, impide doble envío y solo transmite la intención de pago', async () => {
  const item=line(101);
  const drawer = await engine.renderFile('storefront-cart',{routes});
  const {window,document} = parseHTML('<html><body>'+drawer+'<div class="dk-page">'+await render([item])+'</div></body></html>');
  const posts=[];
  const create=document.createElement.bind(document);
  document.createElement = tag=>{
    const node=create(tag);
    if (tag==='form') node.submit=()=>posts.push(node);
    return node;
  };
  const origin = 'https://shop.example';
  const refreshed = await render([{...item,final_line_price:8800}]);
  let failure = false;
  const fetch = async url=>{
    assert.equal(String(url),origin+'/cart?section_id=dk-cart');
    if (failure) throw Error('offline');
    return {ok:true,text:async()=>refreshed};
  };
  vm.runInNewContext(read('assets/decokasa-interface.js'),{document,window,CustomEvent:window.CustomEvent,DOMParser,URL,URLSearchParams,location:{origin,href:origin+'/cart'},matchMedia:()=>({matches:false,addEventListener(){}}),fetch});
  const submit=()=>{
    const form=document.querySelector('.dk-page form');
    form.action='/cart';
    const event = new window.Event('submit',{bubbles:true,cancelable:true});
    form.dispatchEvent(event);
    assert.ok(event.defaultPrevented);
  };
  const settle=()=>new Promise(resolve=>setImmediate(resolve));
  failure=true;
  submit(); await settle();
  assert.equal(posts.length,0);
  failure=false;
  submit(); await settle();
  assert.equal(posts.length,0);
  assert.equal(document.querySelector('.dk-page [data-dk-content]').dataset.total,'8800');
  assert.equal(document.querySelector('[data-cart-mount] [data-dk-content]').dataset.total,'8800');
  submit(); submit(); await settle();
  assert.equal(posts.length,1);
  assert.equal(posts[0].method,'post');
  assert.equal(posts[0].action,'/cart');
  assert.equal(posts[0].children.length,1);
  assert.equal(posts[0].firstElementChild.name,'checkout');
});
