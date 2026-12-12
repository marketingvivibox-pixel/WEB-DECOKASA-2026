'use strict';
const core = require('../../assets/delivery-core.js');
const {rows} = require('../delivery/server.cjs');

let features;
const moneyFields = 'totalPriceSet { shopMoney { amount currencyCode } } amountDueNowSet { shopMoney { amount currencyCode } } amountDueLaterSet { shopMoney { amount currencyCode } } totalShippingPriceSet { shopMoney { amount currencyCode } }';
const SHOP = `query DeliveryProducts($ids:[ID!]!){
  shop { plan { shopifyPlus } currencyCode metafield(namespace:"decokasa",key:"delivery_rates"){value} }
  nodes(ids:$ids){ ... on ProductVariant {
    id sku availableForSale inventoryPolicy inventoryQuantity inventoryItem { tracked }
    product { productType status onlineStoreUrl metafield(namespace:"decokasa",key:"adelanto_hogar"){value} }
  } }
}`;
const CALCULATE = 'mutation DeliveryCalculate($input:DraftOrderInput!){draftOrderCalculate(input:$input){calculatedDraftOrder{'+moneyFields+'} userErrors{message}}}';
const CREATE = 'mutation DeliveryCreate($input:DraftOrderInput!){draftOrderCreate(input:$input){draftOrder{id status invoiceUrl '+moneyFields+'} userErrors{message}}}';
const FIND = 'query DeliveryDraft($query:String!){draftOrders(first:2,query:$query){nodes{id status invoiceUrl '+moneyFields+'}}}';
const homeTypes = new Set(['Sillas gamer','Silla Gerencial','Mesa de noche inteligente','Artículos del hogar']);
class CheckoutError extends Error {
  constructor(message,status=422) { super(message); this.status=status; }
}
function requireThat(ok,message) { if (!ok) throw new CheckoutError(message); }
function clean(value,max) { return typeof value==='string' && value.trim().length<=max ? value.trim() : ''; }
function cents(money) {
  requireThat(money?.currencyCode==='PEN' && /^\d+(\.\d{1,2})?$/.test(money.amount),'Revisa la moneda e importes en Shopify.');
  const [whole,fraction='']=money.amount.split('.');
  const value=Number(whole)*100+Number(fraction.padEnd(2,'0'));
  requireThat(Number.isSafeInteger(value),'Importe fuera de rango.');
  return value;
}
function verify(draft, quote, mode) {
  const due=mode==='deposit' ? quote.advance : quote.total;
  requireThat(draft && cents(draft.totalPriceSet.shopMoney)===quote.total &&
    cents(draft.totalShippingPriceSet.shopMoney)===quote.delivery &&
    cents(draft.amountDueNowSet.shopMoney)===due && cents(draft.amountDueLaterSet.shopMoney)===quote.total-due,
    'Shopify calculó otro importe. Revisa el pedido antes de pagar.');
}
function result(payload,field) {
  requireThat(!payload.userErrors.length && payload[field], 'Shopify no admite el cobro solicitado con los datos y condiciones actuales.');
  return payload[field];
}
async function prepare(query, plan, mode, discountCodes=[]) {
  requireThat(['full','deposit'].includes(mode),'Elige pago total o adelanto.');
  requireThat(plan?.version===1 && Array.isArray(plan.productos) && plan.productos.length>0 && plan.productos.length<=100 &&
    Array.isArray(plan.entregas) && plan.entregas.length>0 && plan.entregas.length<=50,'Distribución de entrega inválida.');
  requireThat(Array.isArray(discountCodes) && discountCodes.length<=10 && discountCodes.every(s=>clean(s,100)===s && s),'Descuento inválido.');
  const name=clean(plan.contacto?.nombre,90), rawPhone=clean(plan.contacto?.telefono,25);
  const email=clean(plan.contacto?.email,254);
  requireThat(name && /^[+\d ()-]+$/.test(rawPhone) && /^\+?\d{7,15}$/.test(rawPhone.replace(/[ ()-]/g,'')),'Revisa el nombre y el teléfono de contacto.');
  requireThat(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),'Indica un correo para tu confirmación.');
  const lines=plan.productos.map(p=>{
    const match=typeof p.linea==='string' && /^(\d+):[a-zA-Z0-9_-]+$/.exec(p.linea);
    requireThat(match && Number.isSafeInteger(p.cantidad) && p.cantidad>0 && p.cantidad<=1000000,'Variante o cantidad inválida.');
    return {variantId:'gid://shopify/ProductVariant/'+match[1],quantity:p.cantidad};
  });
  requireThat(new Set(lines.map(l=>l.variantId)).size===lines.length,'Las líneas personalizadas requieren revisión.');
  const data=await query(SHOP,{ids:lines.map(l=>l.variantId)});
  requireThat(data.shop.currencyCode==='PEN' && data.shop.metafield?.value,'Tarifario de la tienda no disponible.');
  const map=core.themeRates(features ||= rows(),data.shop.metafield.value);
  requireThat(plan.revision===map.revision,'Las tarifas cambiaron. Vuelve a marcar y confirmar la entrega.');
  let home=true;
  const items=lines.map((line,i)=>{
    const v=data.nodes[i];
    requireThat(v?.id===line.variantId && v.sku && v.sku===plan.productos[i].sku && v.availableForSale &&
      v.product.status==='ACTIVE' && v.product.onlineStoreUrl,'Una variante ya no está disponible en la web.');
    requireThat(!v.inventoryItem.tracked || v.inventoryPolicy!=='DENY' || v.inventoryQuantity>=line.quantity,'Stock insuficiente.');
    home=home && (v.product.metafield ? v.product.metafield.value==='true' : homeTypes.has(v.product.productType));
    return {title:v.sku,quantity:line.quantity,price_cents:null};
  });
  const stops=plan.entregas.map(s=>{
    requireThat(clean(s.direccion,180) && typeof s.referencia==='string' && s.referencia.length<=180,'Revisa la dirección exacta de cada punto.');
    return {point:s.punto,quantities:s.cantidades};
  });
  let shipping;
  try { shipping=core.calculate(map,items,stops); } catch(e) { throw new CheckoutError(e.message); }
  const first=plan.entregas[0];
  const instructions=shipping.stops.map((s,i)=>({distrito:s.district,punto:s.point,
    direccion:plan.entregas[i].direccion,referencia:plan.entregas[i].referencia,
    distribucion:items.flatMap((item,j)=>s.quantities[j]?[{sku:item.title,cantidad:s.quantities[j]}]:[]),tarifaCentimos:s.cents}));
  const input={lineItems:lines,presentmentCurrencyCode:'PEN',acceptAutomaticDiscounts:true,
    allowDiscountCodesInCheckout:false,discountCodes,email,shippingAddress:{lastName:name,phone:rawPhone,address1:first.direccion,
      city:shipping.stops[0].district,countryCode:'PE'},shippingLine:{title:'Delivery de Lima y Callao',
      priceWithCurrency:{amount:(shipping.delivery/100).toFixed(2),currencyCode:'PEN'}},
    customAttributes:[{key:'Teléfono de coordinación',value:rawPhone},{key:'Modalidad',value:mode==='full'?'Pago total':'Adelanto y contraentrega'}],
    note:JSON.stringify(instructions)};
  const full=result((await query(CALCULATE,{input})).draftOrderCalculate,'calculatedDraftOrder');
  const total=cents(full.totalPriceSet.shopMoney);
  requireThat(total>=shipping.delivery && total===plan.totalCentimos && shipping.delivery===plan.deliveryCentimos,'El precio o la tarifa cambió. Actualiza el carrito.');
  const quote=core.amounts(total-shipping.delivery,shipping.delivery,home);
  if (mode==='deposit') {
    requireThat(quote.advance!==null && quote.advance===plan.adelantoEstimadoCentimos,'Confirma la condición de contraentrega.');
    if (quote.advance<quote.total) {
      requireThat(data.shop.plan.shopifyPlus,'Esta tienda no tiene habilitado el cobro nativo de adelantos.');
      const {paymentTermsTemplates}=await query('query { paymentTermsTemplates { id paymentTermsType } }',{});
      const terms=paymentTermsTemplates.find(t=>t.paymentTermsType==='FULFILLMENT');
      requireThat(terms,'Condiciones de pago no disponibles.');
      input.paymentTerms={paymentTermsTemplateId:terms.id};
      input.deposit={percentage:100*quote.advance/quote.total};
      const partial=result((await query(CALCULATE,{input})).draftOrderCalculate,'calculatedDraftOrder');
      verify(partial,quote,mode);
    } else verify(full,quote,mode);
  } else verify(full,quote,mode);
  return {input,quote};
}
module.exports={prepare,verify,result,CREATE,FIND,CheckoutError};
