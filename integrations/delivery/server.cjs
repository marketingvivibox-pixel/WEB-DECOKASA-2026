'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {timingSafeEqual,randomUUID,createHash} = require('node:crypto');
const {gzipSync,gunzipSync} = require('node:zlib');
const catalog = require('./catalog.cjs');
const source = name => fs.readFileSync(path.resolve(__dirname,name));
const rows = () => [1,2,3].flatMap(n=>JSON.parse(source('../../assets/delivery-lima-'+n+'.json')).features);
const digest = value => createHash('sha256').update(value).digest();
const adminFiles = new Map([
  ['/admin',['admin.html','text/html']], ['/admin/panel.css',['admin.css','text/css']],
  ['/admin/panel.js',['admin.js','text/javascript']], ['/admin/rules.js',['rules.js','text/javascript']],
  ['/admin/geoman.js',['vendor/geoman.js','text/javascript']], ['/admin/geoman.css',['vendor/geoman.css','text/css']],
  ['/admin/turf.js',['vendor/turf.cjs','text/javascript']], ['/admin/licenses',['LICENSES.txt','text/plain']],
  ['/admin/leaflet.js',['../../assets/delivery-leaflet.js','text/javascript']],
  ['/admin/leaflet.css',['../../assets/delivery-leaflet.css','text/css']]
]);

function createDeliveryServer({password,origin,file,shops=[],preview=false,port=4176}) {
  if (typeof password !== 'string' || !/^[!-~]{24,}$/.test(password)) throw Error('Define DELIVERY_ADMIN_PASSWORD con al menos 24 caracteres ASCII sin espacios.');
  const url=new URL(origin);
  const local = url.protocol==='http:' && ['127.0.0.1','localhost'].includes(url.hostname);
  if (url.origin !== origin || (!local && url.protocol!=='https:') || (preview && !local))
    throw Error('Usa un origen HTTPS en el servidor y HTTP solo para pruebas locales.');
  const allowed=new Set([origin,...shops]);
  const expected=digest('Basic '+Buffer.from('admin:'+password).toString('base64'));
  const book=catalog(rows());
  const encode = value => gzipSync(JSON.stringify(value));
  function build(model,revision) {
    const data=book.prepare(model,revision);
    return {data,shop:encode(data.snapshot),admin:encode({model:data.model,revision,features:book.features})};
  }
  fs.mkdirSync(path.dirname(file),{recursive:true,mode:0o700});
  const previous=fs.existsSync(file) ? JSON.parse(fs.readFileSync(file,'utf8')) : {model:book.empty(),revision:0};
  let current=build(previous.model,previous.revision);
  function commit(model,version) {
    const next=build(model,version+1);
    const temp=file+'.'+randomUUID()+'.tmp';
    fs.writeFileSync(temp,JSON.stringify({model:next.data.model,revision:next.data.revision}),{flag:'wx',mode:0o600,flush:true});
    fs.renameSync(temp,file);
    current=next;
  }
  const server=http.createServer(async (req,res)=>{
    const method=req.method, route=req.url.split('?')[0], headers=req.headers;
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('X-Frame-Options','DENY');
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
    function send(status,value='',type='text/plain') {
      res.writeHead(status,{'Content-Type':type+'; charset=utf-8'});res.end(value);
    }
    function json(buffer) {
      if (/\bgzip\b/.test(headers['accept-encoding'] || '')) res.setHeader('Content-Encoding','gzip');
      else buffer=gunzipSync(buffer);
      return send(200,buffer,'application/json');
    }
    try {
      if (headers.host!==url.host) return send(403);
      if (method==='GET' && route==='/v1/coverage') {
        const caller=headers.origin;
        if (caller && !allowed.has(caller)) return send(403);
        if (caller) res.setHeader('Access-Control-Allow-Origin',caller);
        res.setHeader('Vary','Origin, Accept-Encoding');
        return json(current.shop);
      }
      if (preview && method==='GET' && /^\/preview\/(assets\/)?[\w.-]+\.(html|css|js|jpg|webp|png|svg|woff2?|ttf)$/.test(route)) {
        const mime={html:'text/html',js:'text/javascript',css:'text/css',jpg:'image/jpeg',webp:'image/webp',png:'image/png',svg:'image/svg+xml',woff2:'font/woff2',woff:'font/woff',ttf:'font/ttf'};
        const name='../..'+route;
        if (!fs.existsSync(path.resolve(__dirname,name))) return send(404);
        return send(200,source(name),mime[route.split('.').pop()]);
      }
      if (route!=='/admin/rates' && !adminFiles.has(route)) return send(404);
      if (!timingSafeEqual(expected,digest(headers.authorization||''))) {
        res.setHeader('WWW-Authenticate','Basic realm="Decokasa Delivery"');
        return send(401,'Acceso administrativo requerido.');
      }
      if (method==='GET' && adminFiles.has(route)) {
        const [name,mime]=adminFiles.get(route);
        return send(200,source(name),mime);
      }
      if (route!=='/admin/rates') return send(405);
      if (method==='GET') return json(current.admin);
      if (method!=='PUT') return send(405);
      if (headers.origin!==origin) return send(403);
      if ((headers['content-type']||'').split(';')[0]!=='application/json') return send(415);
      const chunks=[];let count=0;
      for await (const chunk of req) {
        count+=chunk.length;
        if(count>5000000) return send(413);
        chunks.push(chunk);
      }
      // Comparar después de recibir el cuerpo. Validar, persistir y cambiar de versión
      // sin ceder el turno a otro escritor del mismo proceso.
      const revision=current.data.revision;
      if (headers['if-match']!=='"'+revision+'"') return send(412);
      try { commit(JSON.parse(Buffer.concat(chunks).toString('utf8')),revision); }
      catch (error) { return send(error.code ? 500 : 422); }
      return send(200,JSON.stringify({revision:current.data.revision}),'application/json');
    } catch { if (!res.headersSent) send(500); else res.destroy(); }
  });
  return {server,calculate:(items,stops)=>current.data.calculate(items,stops)};
}

if (require.main===module) {
  const env=process.env;
  const port=Number(env.DELIVERY_PORT||4176);
  const origin=env.DELIVERY_ORIGIN||'http://127.0.0.1:'+port;
  const file=path.resolve(env.DELIVERY_FILE||path.join(os.homedir(),'.decokasa','tarifas.json'));
  const shops=(env.DELIVERY_STORES||'').split(',').map(value=>value.trim()).filter(Boolean);
  const {server}=createDeliveryServer({password:env.DELIVERY_ADMIN_PASSWORD,origin,file,shops,preview:env.DELIVERY_PREVIEW==='1'});
  server.listen(port,'127.0.0.1',()=>console.log('Panel de delivery · '+origin+'/admin'));
}
module.exports={createDeliveryServer,rows};
