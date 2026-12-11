'use strict';
const fs = require('node:fs');
const path = require('node:path');

const repo = path.resolve(__dirname, '../../..');
const editor = path.join(repo, 'integrations/delivery');
const assets = path.join(repo, 'assets');

function appConfig(clientId, origin) {
  if (!/^[a-f\d]{32}$/i.test(clientId || '')) throw Error('Indica el Client ID público de Delivery Decokasa.');
  const url = new URL(origin);
  if (url.protocol !== 'https:' || url.origin !== origin) throw Error('Usa un origen HTTPS, sin ruta, credenciales o barra final.');
  return `client_id = "${clientId}"
name = "Delivery Decokasa"
application_url = "${url.origin}"
embedded = true

[access_scopes]
scopes = "read_themes"

[access.admin]
direct_api_mode = "online"
embedded_app_direct_api_access = true

[auth]
redirect_urls = ["${url.origin}/"]

[webhooks]
api_version = "2026-10"
`;
}

function appPage(source, clientId) {
  return source
    .replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/i, '')
    .replace('<title>Tarifas de delivery · Decokasa</title>',
      '<meta name="shopify-api-key" content="' + clientId + '">\n' +
      '<script src="https://cdn.shopify.com/shopifycloud/app-bridge.js"></script>\n' +
      '<meta name="robots" content="noindex,nofollow">\n<title>Delivery Decokasa</title>')
    .replace('<script src="/admin/panel.js"></script>',
      '<script src="/admin/delivery-core.js"></script>\n<script src="/admin/shopify-rates.js"></script>\n<script src="/admin/panel.js"></script>');
}

function build({clientId, origin, directory}) {
  const config = appConfig(clientId, origin);
  const dest = path.join(directory, 'admin');
  fs.mkdirSync(dest, {recursive:true});
  const files = {
    'leaflet.js':path.join(assets, 'delivery-leaflet.js'),
    'leaflet.css':path.join(assets, 'delivery-leaflet.css'),
    'geoman.js':path.join(editor, 'vendor/geoman.js'),
    'geoman.css':path.join(editor, 'vendor/geoman.css'),
    'turf.js':path.join(editor, 'vendor/turf.cjs'),
    'rules.js':path.join(editor, 'rules.js'),
    'panel.js':path.join(editor, 'admin.js'),
    'panel.css':path.join(editor, 'admin.css'),
    'delivery-core.js':path.join(assets, 'delivery-core.js'),
    'shopify-rates.js':path.join(__dirname, 'shopify-rates.js'),
    'licenses.txt':path.join(editor, 'LICENSES.txt')
  };
  for (const part of [1,2,3]) {
    const file = 'delivery-lima-' + part + '.json';
    files[file] = path.join(assets,file);
  }
  for (const [name, source] of Object.entries(files)) fs.copyFileSync(source,path.join(dest,name));
  const html = appPage(fs.readFileSync(path.join(editor,'admin.html'),'utf8'),clientId)
    .replace('href="/admin/licenses"', 'href="/admin/licenses.txt"');
  fs.writeFileSync(path.join(directory,'index.html'), html);
  return config;
}

if (require.main === module) {
  const config = build({clientId:process.env.SHOPIFY_CLIENT_ID, origin:process.env.APP_ORIGIN, directory:path.join(__dirname,'dist')});
  fs.writeFileSync(path.join(__dirname,'shopify.app.toml'), config);
  console.log('App compilada en dist. Configuración guardada en shopify.app.toml.');
}
module.exports = {build, appPage, appConfig};
