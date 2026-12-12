'use strict';
const http=require('node:http');
const {createHash,createHmac,timingSafeEqual}=require('node:crypto');
const {DatabaseSync}=require('node:sqlite');
const {prepare,verify,result,CREATE,FIND,CheckoutError}=require('./checkout.cjs');

function verifyProxy(search,shop,secret,now=Date.now()) {
  const sig=search.get('signature');
  if (!/^[a-f\d]{64}$/i.test(sig||'') || search.getAll('signature').length!==1 ||
      search.getAll('shop').length!==1 || search.get('shop')!==shop ||
      search.getAll('timestamp').length!==1 || Math.abs(now/1000-Number(search.get('timestamp')))>300 ||
      !/^\d+$/.test(search.get('timestamp')||'')) return false;
  const keys=[...new Set(search.keys())].filter(k=>k!=='signature').sort();
  const message=keys.map(k=>k+'='+search.getAll(k).join(',')).join('');
  return timingSafeEqual(Buffer.from(sig,'hex'),createHmac('sha256',secret).update(message).digest());
}
function createService({shop,secret,db,query,publicHost,sandboxKeys}) {
  const sandbox = sandboxKeys && require('./culqi-test.cjs').createSandbox({db,query,...sandboxKeys});
  db.exec('CREATE TABLE IF NOT EXISTS checkout_requests (request_id TEXT PRIMARY KEY, digest TEXT NOT NULL, created INTEGER NOT NULL)');
  const find=db.prepare('SELECT digest FROM checkout_requests WHERE request_id=?');
  const reserve=db.prepare('INSERT OR IGNORE INTO checkout_requests VALUES(?,?,?)');
  const hash=value=>createHash('sha256').update(value).digest('hex');
  function send(res,status,data) {
    res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
    res.end(JSON.stringify(data));
  }
  let windowStart=0, requests=0;
  return http.createServer(async(req,res)=>{
    try {
      const url=new URL(req.url,'https://localhost');
      const isDeposit=url.pathname.endsWith('/adelanto');
      if (req.method!=='POST' || !(url.pathname.endsWith('/session') || isDeposit && sandbox)) return send(res,404,{});
      if (!verifyProxy(url.searchParams,shop,secret)) return send(res,403,{});
      if (req.headers.origin && new URL(req.headers.origin).hostname!==publicHost &&
          new URL(req.headers.origin).hostname!==shop) return send(res,403,{});
      if (Date.now()-windowStart>=60000) {windowStart=Date.now();requests=0;}
      if (++requests>120) return send(res,429,{message:'Espera un momento y vuelve a intentarlo.'});
      if (req.headers['content-type']?.split(';')[0]!=='application/json') return send(res,415,{});
      const chunks=[];let size=0;
      for await(const chunk of req) {
        size+=chunk.length;
        if(size>65536) return send(res,413,{});
        chunks.push(chunk);
      }
      let payload;
      try {payload=JSON.parse(Buffer.concat(chunks));} catch {return send(res,400,{});}
      const {requestId,plan,mode,discountCodes=[]}=payload||{};
      if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId||'')) return send(res,400,{});
      const digest=hash(JSON.stringify({plan,mode,discountCodes}));
      if (isDeposit) return send(res,200,await sandbox(payload,digest));
      const tag='web-lima-'+requestId;
      const previous=find.get(requestId);
      if(previous && previous.digest!==digest) return send(res,409,{message:'El pedido cambió. Revisa sus datos.'});
      const {input,quote}=await prepare(query,plan,mode,discountCodes);
      let draft;
      if (reserve.run(requestId,digest,Date.now()).changes) {
        input.tags=[tag,'web-lima'];
        const created=await query(CREATE,{input});
        if (created.draftOrderCreate?.userErrors?.length && !created.draftOrderCreate.draftOrder)
          db.prepare('DELETE FROM checkout_requests WHERE request_id=? AND digest=?').run(requestId,digest);
        draft=result(created.draftOrderCreate,'draftOrder');
      } else {
        if(find.get(requestId)?.digest!==digest) return send(res,409,{message:'El pedido cambió.'});
        const {draftOrders}=await query(FIND,{query:'tag:'+tag});
        if(draftOrders.nodes.length!==1) return send(res,409,{message:'Se está verificando tu sesión. Reintenta con los mismos datos.'});
        draft=draftOrders.nodes[0];
      }
      if(draft.status==='COMPLETED') return send(res,409,{message:'Esta sesión de compra ya se completó.'});
      verify(draft,quote,mode);
      const invoice=new URL(draft.invoiceUrl);
      if(invoice.protocol!=='https:' || ![publicHost,shop,'checkout.shopify.com'].includes(invoice.hostname))
        throw Error('invalid-invoice-host');
      return send(res,200,{checkout:invoice.href,dueNow:mode==='full'?quote.total:quote.advance,total:quote.total});
    } catch(error) {
      return send(res,error instanceof CheckoutError ? error.status : 503,
        {message:error instanceof CheckoutError ? error.message : 'No se pudo confirmar el importe en Shopify. Reintenta con los mismos datos.'});
    }
  });
}
if(require.main===module) {
  const env=process.env,shop=env.SHOPIFY_SHOP, publicHost=env.STOREFRONT_HOST;
  if (!/^[a-z0-9-]+\.myshopify\.com$/.test(shop||'') || !/^[a-z0-9.-]+$/.test(publicHost||'') ||
      !env.SHOPIFY_APP_SECRET || !env.SHOPIFY_ADMIN_TOKEN || !env.CHECKOUT_DB)
    throw Error('Configura el dominio, las credenciales del servidor y una base SQLite persistente.');
  process.umask(0o077);
  const db=new DatabaseSync(env.CHECKOUT_DB);
  const query=async(query,variables)=>{
    const response=await fetch('https://'+shop+'/admin/api/2026-10/graphql.json',{method:'POST',
      headers:{'X-Shopify-Access-Token':env.SHOPIFY_ADMIN_TOKEN,'Content-Type':'application/json'},
      body:JSON.stringify({query,variables}),signal:AbortSignal.timeout(15000)});
    if(!response.ok) throw Error('shopify-http');
    const {data,errors}=await response.json();
    if(!data || errors?.length) throw Error('shopify-graphql');
    return data;
  };
  const sandboxKeys = env.CULQI_TEST_PUBLIC_KEY || env.CULQI_TEST_SECRET_KEY ?
    {publicKey:env.CULQI_TEST_PUBLIC_KEY,secretKey:env.CULQI_TEST_SECRET_KEY} : undefined;
  createService({shop,secret:env.SHOPIFY_APP_SECRET,db,query,publicHost,sandboxKeys}).listen(Number(env.PORT||4177),env.LISTEN_HOST||'127.0.0.1');
}
module.exports={createService,verifyProxy};
