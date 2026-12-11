(function () {
  'use strict';
  const expectedShop = 'ruik4d-dn.myshopify.com';
  const namespace = 'decokasa';
  const key = 'delivery_rates';
  const shopQuery = `query DeliveryShop {
    shop { id myshopifyDomain metafield(namespace:"decokasa", key:"delivery_rates") { value compareDigest } }
    themes(first:1,roles:[MAIN]) {
      nodes { files(first:1,filenames:["config/settings_data.json"]) {
        nodes { body { ... on OnlineStoreThemeFileBodyText { content } } }
      } }
    }
  }`;
  const saveMutation = `mutation SaveDelivery($input:[MetafieldsSetInput!]!) {
    metafieldsSet(metafields:$input) {
      metafields { compareDigest }
      userErrors { field code message }
    }
  }`;

  async function query(document, variables) {
    const response = await fetch('shopify:admin/api/2026-10/graphql.json', {
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({query:document,variables}),
      signal:AbortSignal.timeout(20000)
    });
    if (!response.ok) throw Error('Abre Delivery Decokasa desde Apps con una cuenta autorizada.');
    const result = await response.json();
    if (result.errors?.length) throw Error(result.errors.map(error => error.message).join(' '));
    return result.data;
  }

  function themeSettings(theme) {
    const raw = theme?.files.nodes[0]?.body?.content;
    if (typeof raw !== 'string') throw Error('La app necesita leer la configuración del tema activo.');
    const settings = JSON.parse(raw.replace(/^\s*\/\*[\s\S]*?\*\/\s*/, ''));
    const current = typeof settings.current === 'string' ? settings.presets?.[settings.current] : settings.current;
    if (!current || typeof current !== 'object') throw Error('No se reconoció la configuración del tema.');
    return current;
  }

  async function readDistricts() {
    const parts = await Promise.all([1,2,3].map(async part => {
      const response = await fetch('/admin/delivery-lima-' + part + '.json');
      if (!response.ok) throw Error('No se cargaron los límites de los distritos.');
      return (await response.json()).features;
    }));
    return parts.flat();
  }

  function createStore(call = query, districts = readDistricts, core = window.DecokasaDeliveryCore) {
    let ownerId, digest, revision;
    return {
      async load() {
        const [data, features] = await Promise.all([call(shopQuery, {}), districts()]);
        if (data.shop.myshopifyDomain !== expectedShop) throw Error('Abre la app en la tienda Decokasa.');
        const settings = themeSettings(data.themes.nodes[0]);
        if (settings.delivery_service_url) throw Error('El tema usa un servicio externo de tarifas. Revisa esa configuración antes de editar aquí.');
        const field = data.shop.metafield;
        const raw = field ? field.value : (settings.delivery_rates || '');
        const parsed = core.themeRates(features, raw);
        const model = raw.trim().startsWith('{') ? JSON.parse(raw) : {version:1,bases:parsed.bases,zones:[]};
        ownerId = data.shop.id;
        digest = field?.compareDigest ?? null;
        revision = field ? (model.revision ?? 0) : 0;
        if (!Number.isSafeInteger(revision) || revision < 0) throw Error('La revisión del tarifario es inválida.');
        return {features, model, revision};
      },
      async save(model, expectedRevision) {
        if (!ownerId || expectedRevision !== revision) throw Error('Recarga la app antes de guardar.');
        const next = revision + 1;
        const value = JSON.stringify({...model,revision:next});
        if (new TextEncoder().encode(value).length > 128 * 1024) throw Error('El tarifario supera 128 KB. Simplifica los sectores antes de guardar.');
        const data = await call(saveMutation, {input:[{ownerId,namespace,key,type:'json',value,compareDigest:digest}]});
        const {metafields,userErrors} = data.metafieldsSet;
        if (userErrors.some(error => ['STALE_OBJECT','INVALID_COMPARE_DIGEST'].includes(error.code))) {
          throw Error('Otro usuario guardó una versión más reciente. Recarga la app antes de volver a editar.');
        }
        if (userErrors.length) throw Error(userErrors.map(error => error.message).join(' '));
        if (!metafields[0]?.compareDigest) throw Error('Shopify no confirmó el guardado. Recarga para comprobar la versión.');
        digest = metafields[0].compareDigest;
        revision = next;
        return revision;
      }
    };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = {createStore, themeSettings};
  else window.DecokasaShopifyRates = createStore();
})();
