'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {build,appConfig} = require('./build.cjs');
const {createStore,themeSettings} = require('./shopify-rates.js');
const core = require('../../../assets/delivery-core.js');
const {rows} = require('../server.cjs');

const features = rows();
const clientId = '0123456789abcdef0123456789abcdef';
const origin = 'https://decokasa.example';
const settings = value => ({files:{nodes:[{body:{content:JSON.stringify({current:value})}}]}});
function fixture({legacy = '', shop = 'ruik4d-dn.myshopify.com', external = ''} = {}) {
  let field = null;
  let counter = 0;
  const writes = [];
  const call = async (operation, variables) => {
    if (operation.startsWith('query ')) return {
      shop:{id:'gid://shopify/Shop/1',myshopifyDomain:shop,metafield:field},
      themes:{nodes:[settings({delivery_rates:legacy,delivery_service_url:external})]}
    };
    const input = variables.input[0];
    writes.push(input);
    if (input.compareDigest !== (field?.compareDigest ?? null))
      return {metafieldsSet:{metafields:[],userErrors:[{code:'STALE_OBJECT'}]}};
    field = {compareDigest:'version-' + ++counter,value:input.value};
    return {metafieldsSet:{metafields:[field],userErrors:[]}};
  };
  return {open:() => createStore(call, async () => features, core), writes};
}

test('Abrir la app con tarifas pendientes conserva los 50 distritos y no escribe', async () => {
  const api = fixture();
  const {model,revision} = await api.open().load();
  assert.equal(revision,0);
  assert.equal(Object.keys(model.bases).length,50);
  assert.ok(Object.values(model.bases).every(rate => rate.status === 'pending' && rate.cents === null));
  assert.equal(api.writes.length,0);
});

test('Una tarifa anterior y un sector guardado llegan al mismo cálculo del carrito', async () => {
  const api = fixture({legacy:'Miraflores = 17,50\nSan Borja = X'});
  const store = api.open();
  const {model} = await store.load();
  const district = features.find(f => f.properties.name === 'Miraflores').properties.id;
  assert.equal(model.bases[district].cents,1750);
  model.zones.push({uid:'test-zone',name:'Prueba',district,status:'enabled',cents:900,
    points:[[-77.032,-12.122],[-77.032,-12.120],[-77.030,-12.120],[-77.030,-12.122]]});
  assert.equal(await store.save(model,0),1);
  const first = api.writes[0];
  assert.equal(first.compareDigest,null);
  assert.equal(first.namespace,'decokasa');
  assert.equal(first.key,'delivery_rates');
  const quote = core.quote(core.themeRates(features,first.value),[-77.0314,-12.121]);
  assert.equal(quote.cents,900);
  const reopened = await api.open().load();
  assert.equal(reopened.revision,1);
  assert.equal(reopened.model.zones[0].name,'Prueba');
});

test('Dos personas no pueden sobrescribir el mismo tarifario', async () => {
  const api = fixture();
  const a = api.open(), b = api.open();
  const {model} = await a.load();
  await b.load();
  await a.save(model,0);
  await assert.rejects(() => b.save(model,0),/versión más reciente/);
  assert.equal((await api.open().load()).revision,1);
});

test('La tienda y la fuente externa se verifican antes de guardar', async () => {
  await assert.rejects(() => fixture({shop:'otro.myshopify.com'}).open().load(),/tienda Decokasa/);
  await assert.rejects(() => fixture({external:'https://delivery.example'}).open().load(),/servicio externo/);
  const store = fixture().open();
  await assert.rejects(() => store.save({},0),/Recarga/);
  const theme = {files:{nodes:[{body:{content:'/* Shopify */\n{"current":"A","presets":{"A":{"delivery_rates":"Lince = 8"}}}'}}]}};
  assert.equal(themeSettings(theme).delivery_rates,'Lince = 8');
});

test('La distribución incluye el mapa, los recursos de la app y un origen HTTPS', t => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(),'decokasa-delivery-'));
  t.after(() => fs.rmSync(directory,{recursive:true,force:true}));
  const toml = build({clientId,origin,directory});
  const html = fs.readFileSync(path.join(directory,'index.html'),'utf8');
  const localFiles = [...html.matchAll(/(?:src|href)="(\/admin\/[^"]+)"/g)].map(match => match[1]);
  assert.ok(localFiles.length >= 10);
  for (const file of localFiles) assert.ok(fs.existsSync(path.join(directory,file)),file);
  assert.ok(html.indexOf('app-bridge.js') < html.indexOf('/admin/panel.js'));
  assert.ok(html.indexOf('shopify-rates.js') < html.indexOf('/admin/panel.js'));
  assert.match(toml,/embedded_app_direct_api_access = true/);
  assert.match(toml,/direct_api_mode = "online"/);
  assert.doesNotMatch(toml,/write_shipping|write_themes|write_orders/);
  assert.throws(() => appConfig(clientId,'http://decokasa.example'));
  assert.throws(() => appConfig('','https://decokasa.example'));
  const policy = require('./firebase.json').hosting.headers[0].headers.find(item => item.key === 'Content-Security-Policy').value;
  assert.match(policy,/frame-ancestors https:\/\/admin\.shopify\.com https:\/\/ruik4d-dn\.myshopify\.com/);
});
