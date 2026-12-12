'use strict';
const {prepare, CheckoutError} = require('./checkout.cjs');

function createSandbox({db, query, publicKey, secretKey, request = fetch}) {
  if (!/^pk_test_[A-Za-z0-9]+$/.test(publicKey || '') || !/^sk_test_[A-Za-z0-9]+$/.test(secretKey || '')) {
    throw Error('El adelanto de prueba requiere las dos llaves de integración de Culqi.');
  }
  db.exec(`CREATE TABLE IF NOT EXISTS culqi_test_deposits (
    request_id TEXT PRIMARY KEY, digest TEXT NOT NULL, due INTEGER NOT NULL, total INTEGER NOT NULL,
    charge TEXT, created INTEGER NOT NULL)`);
  const find = db.prepare('SELECT * FROM culqi_test_deposits WHERE request_id=?');
  function prior(row, digest) {
    if (row.digest !== digest) throw new CheckoutError('El intento corresponde a otro pedido.',409);
    if (!row.charge) throw new CheckoutError('El adelanto de prueba está en verificación. Conserva este intento.',409);
    return {state:'confirmed', dueNow:row.due, total:row.total, charge:row.charge};
  }
  return async function sandbox({requestId, plan, mode, discountCodes=[], source}, digest) {
    if (mode !== 'deposit') throw new CheckoutError('Selecciona contraentrega.');
    const previous = find.get(requestId);
    if (previous) return prior(previous, digest);
    const {quote} = await prepare(query, plan, 'full', discountCodes);
    if (!Number.isSafeInteger(quote.advance) || quote.advance <= 0 ||
        quote.advance !== plan.adelantoEstimadoCentimos || quote.balance !== plan.saldoEstimadoCentimos)
      throw new CheckoutError('El adelanto o el saldo cambió. Revisa la entrega.');
    if (source === undefined) return {state:'ready', publicKey, dueNow:quote.advance, total:quote.total};
    if (!/^(?:ype|tkn)_test_[a-zA-Z0-9]+$/.test(source) || source.length > 120)
      throw new CheckoutError('Usa un medio de pago de prueba de Culqi.');
    // Reserve before contacting Culqi. An uncertain response must never produce a second charge.
    const reserved = db.prepare('INSERT OR IGNORE INTO culqi_test_deposits VALUES(?,?,?,?,NULL,?)')
      .run(requestId, digest, quote.advance, quote.total, Date.now());
    if (!reserved.changes) return prior(find.get(requestId), digest);
    const response = await request('https://api.culqi.com/v2/charges', {
      method:'POST', redirect:'error', signal:AbortSignal.timeout(18000),
      headers:{Authorization:'Bearer '+secretKey, 'Content-Type':'application/json'},
      body:JSON.stringify({amount:quote.advance, currency_code:'PEN', email:plan.contacto.email,
        source_id:source, capture:true, description:'Adelanto de prueba Decokasa Web',
        metadata:{web_request:requestId}})
    });
    const charge = await response.json();
    if (!response.ok && charge.object === 'error' && charge.type === 'card_error' && response.status < 500) {
      db.prepare('DELETE FROM culqi_test_deposits WHERE request_id=? AND charge IS NULL').run(requestId);
      throw new CheckoutError('Culqi rechazó el medio de pago de prueba. Puedes elegir otro.');
    }
    if (!response.ok || charge.object !== 'charge' || !/^chr_test_[a-zA-Z0-9]+$/.test(charge.id) ||
        charge.amount !== quote.advance || (charge.currency_code || charge.currency) !== 'PEN' ||
        charge.capture !== true || charge.amount_refunded !== 0) {
      throw new CheckoutError('El resultado está pendiente de verificar en Culqi. Conserva este intento.',409);
    }
    db.prepare('UPDATE culqi_test_deposits SET charge=? WHERE request_id=?').run(charge.id, requestId);
    return prior(find.get(requestId), digest);
  };
}
module.exports = {createSandbox};
