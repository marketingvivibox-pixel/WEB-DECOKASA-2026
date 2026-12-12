(() => {
  'use strict';
  const host = document.querySelector('[data-cart-delivery]');
  if (!host) return;
  const dialog = host.querySelector('dialog');
  const form = dialog.querySelector('[data-local-order]');
  const steps = [...form.querySelectorAll('[data-request-step]')];
  const progress = [...dialog.querySelectorAll('.request-progress-list li')];
  const next = form.querySelector('[data-enable-form]');
  const back = form.querySelector('[data-local-back]');
  const status = form.querySelector('[data-local-status]');
  const view = () => document.querySelector('.dk-page [data-dk-content]');
  const state = () => document.querySelector('[data-local-state]');
  const rows = cart => [...cart.querySelectorAll('[data-dk-line]')];
  const money = cents => 'S/ ' + (cents / 100).toFixed(2);
  const planKey = 'Distribución de entrega Lima';
  const agencyKey = 'Envío por agencia';
  const agencyBox = form.querySelector('[data-agency-fallback]');
  const agencyButton = form.querySelector('[data-agency-checkout]');
  const agencyStatus = form.querySelector('[data-agency-status]');
  const clear = dialog.querySelector('[data-local-clear]');
  let step = 0, saving = false, restoreStops, signature, restoredCart;
  function restoreCart() {
    const cart = view();
    const raw = state().dataset.savedDelivery;
    if (!raw || restoredCart === raw) return;
    restoredCart = raw;
    try {
      const saved = JSON.parse(raw);
      const items = form.decokasaRequestItems();
      if (saved.version !== 1 || !Array.isArray(saved.productos) || saved.productos.length !== items.length ||
          items.some((item,i) => saved.productos[i].linea !== item.key || saved.productos[i].cantidad !== item.quantity)) return;
      form.elements.recipient.value = saved.contacto.nombre;
      form.elements.contact_phone.value = saved.contacto.telefono;
      if (form.elements.contact_email) form.elements.contact_email.value = saved.contacto.email || '';
      if (['full','deposit'].includes(saved.modalidadPago)) form.elements.payment_mode.value = saved.modalidadPago;
      restoreStops = saved.entregas.map(s => ({point:s.punto,quantities:s.cantidades,
        address:{street_address:s.direccion,address_reference:s.referencia}}));
    } catch { restoreStops = null; }
  }
  function tell(message) {
    status.textContent = message;
    status.hidden = !message;
  }
  function fingerprint(cart) {
    return JSON.stringify([cart.dataset.currency, cart.dataset.total,
      rows(cart).map(row => [row.dataset.key,row.dataset.qty,row.dataset.cost,row.hasAttribute('data-blocked')])]);
  }
  form.decokasaRequestItems = () => rows(view()).map(({dataset: line}) => ({
    key:line.key, sku:line.sku, title:line.label, quantity:Number(line.qty), price_cents:null
  }));
  form.decokasaCartPricing = () => {
    const cart = view();
    return {subtotal:cart.dataset.currency === 'PEN' && cart.querySelector('[data-dk-checkout]') ? Number(cart.dataset.total) : null};
  };
  const provinceSummary = form.querySelector('[data-province-summary]');
  const coordination = form.querySelector('[data-coordinate]');
  const choices = form.querySelector('[data-payment-choices]');
  const summary = form.querySelector('[data-order-summary]');
  const deposit = choices.querySelector('[value="deposit"]');
  const note = choices.querySelector('[data-payment-note]');
  const canChargeDeposit = () => Boolean(form.dataset.depositEndpoint || (form.dataset.checkoutEndpoint && form.hasAttribute('data-native-deposit')));
  let advance = null;
  function updatePayment() {
    const mode = form.elements.payment_mode.value;
    if (step !== 2) return;
    next.hidden = !agencyBox.hidden;
    form.querySelector('[data-delivery-address]').hidden = !agencyBox.hidden;
    if (agencyStatus.dataset.point !== form.querySelector('[data-agency-region]').dataset.point || agencyBox.hidden) agencyStatus.hidden = true;
    next.disabled = false;
    if (mode === 'deposit') {
      if (advance === 0 || !canChargeDeposit()) {
        next.textContent = 'Guardar y coordinar la contraentrega';
        note.textContent = advance === 0 ? 'El delivery de este punto es gratuito. Pagas los productos al recibir.' :
          'Guarda tu entrega y coordina el adelanto por WhatsApp.';
      } else {
        next.textContent = form.dataset.depositEndpoint ? 'Probar el adelanto con Culqi' : 'Pagar solo el adelanto';
        note.textContent = '';
      }
    } else {
      next.textContent = form.dataset.checkoutEndpoint ? 'Continuar al pago' : 'Guardar entrega en el carrito';
      note.textContent = mode === 'full' && !form.dataset.checkoutEndpoint ? 'Puedes guardar esta entrega para coordinar el pago total con un asesor.' : '';
    }
  }
  form.decokasaShowQuote = quote => {
    choices.hidden = choices.disabled = !quote;
    summary.hidden = !quote;
    if (quote) {
      summary.querySelector('[data-summary-destination]').textContent = quote.stops.length === 1 ?
        quote.stops[0].district : quote.stops.length + ' entregas';
      summary.querySelector('[data-summary-products]').textContent = money(quote.products);
      summary.querySelector('[data-summary-delivery]').textContent = money(quote.delivery);
      summary.querySelector('[data-summary-total]').textContent = money(quote.total);
      for (const row of summary.querySelectorAll('[data-summary-stop]')) row.remove();
      if (quote.stops.length > 1) {
        const deliveryRow = summary.querySelector('[data-summary-delivery-row]');
        quote.stops.forEach((stop, index) => {
          const row = document.createElement('div');
          row.setAttribute('data-summary-stop','');
          const name = document.createElement('dt');
          name.textContent = 'Entrega ' + (index + 1) + ' · ' + stop.district;
          const price = document.createElement('dd');
          price.textContent = money(stop.cents);
          row.append(name,price);
          deliveryRow.before(row);
        });
      }
    }
    advance = quote?.advance ?? null;
    const eligible = Number.isSafeInteger(advance) && advance >= 0;
    choices.querySelector('[data-deposit-label]').textContent = advance === 0 ? 'Contraentrega' : 'Contraentrega con adelanto';
    deposit.disabled = !eligible;
    choices.querySelector('[data-deposit-choice]').hidden = !eligible;
    if (!quote || !eligible && deposit.checked) choices.querySelectorAll('input').forEach(input => { input.checked = false; });
    choices.querySelector('[data-full-amount]').textContent = quote ? money(quote.total) : '';
    choices.querySelector('[data-deposit-amount]').textContent = eligible ? money(quote.advance) : '';
    choices.querySelector('[data-balance-amount]').textContent = eligible ? money(quote.balance) : '';
    updatePayment();
  };
  choices.addEventListener('change',updatePayment);
  function updateDestination() {
    const province = form.elements.delivery_area.value === 'other';
    provinceSummary.hidden = !province;
    form.querySelector('[data-local-hint]').hidden = province;
    if (step !== 0) return;
    const subtotal = form.decokasaCartPricing().subtotal;
    form.querySelector('[data-province-due]').textContent = subtotal === null ? '' : 'Pagas hoy por los productos · ' + money(subtotal);
    next.textContent = province ? 'Continuar al pago total' : 'Continuar';
  }
  form.elements.delivery_area.addEventListener('change',updateDestination);
  form.addEventListener('input',() => { coordination.hidden = true; });
  form.addEventListener('click',event => { if (step === 2 && event.target.closest('button,[data-delivery-map]')) coordination.hidden = true; });
  function show(index) {
    step = index;
    form.dataset.orderStep = String(index + 1);
    tell('');
    coordination.hidden = true;
    const tax = view().querySelector('[data-product-tax]');
    for (const target of form.querySelectorAll('[data-tax-copy]')) {
      target.replaceChildren(...(tax ? [tax.cloneNode(true)] : []));
      const taxTitle = target.hasAttribute('data-delivery-tax') && target.querySelector('summary');
      if (taxTitle) taxTitle.textContent = 'Ver impuestos incluidos';
    }
    steps.forEach((element,i) => {
      element.hidden = i !== step;
      if (i === step) progress[i].setAttribute('aria-current','step');
      else progress[i].removeAttribute('aria-current');
      progress[i].classList.toggle('is-complete', i < step);
    });
    back.hidden = step === 0;
    next.hidden = false;
    next.disabled = false;
    next.textContent = step === 2 ? (form.dataset.checkoutEndpoint ? 'Continuar al pago' : 'Guardar entrega en el carrito') : 'Continuar';
    if (step === 0) {
      const lines = form.querySelector('[data-local-lines]');
      lines.replaceChildren();
      rows(view()).forEach(row => {
        const item = document.createElement('li');
        item.textContent = row.dataset.qty + ' × ' + row.dataset.label + ' · ' + money(Number(row.dataset.cost));
        lines.append(item);
      });
      const pricing = form.decokasaCartPricing();
      form.querySelector('[data-local-subtotal]').textContent = pricing.subtotal === null ?
        'Revisa los artículos con un asesor.' : 'Subtotal ' + money(pricing.subtotal);
    }
    updateDestination();
    if (step === 2) {
      const controller = window.DecokasaDelivery?.mount(form);
      controller?.enter();
      if (controller && restoreStops) {
        try { controller.restore(restoreStops); } catch { tell('Vuelve a marcar los destinos de este carrito.'); }
        restoreStops = null;
      }
    }
    if (step === 2) updatePayment();
    steps[step].querySelector('h3').focus();
  }
  function open() {
    if (!view() || !Number(view().dataset.count) || dialog.open) return;
    clear.hidden = !state()?.dataset.savedDelivery;
    signature = fingerprint(view());
    restoreCart();
    dialog.showModal();
    show(0);
  }
  function openFor(area) {
    form.elements.delivery_area.value = area;
    open();
    updateDestination();
  }
  host.querySelector('[data-delivery-open]').addEventListener('click',open);
  dialog.querySelector('[data-delivery-close]').onclick = () => dialog.close();
  document.addEventListener('click',event => {
    const link = event.target.closest('.dk-page .dk-map-link, .dk-page .dk-province-link');
    if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      openFor(link.classList.contains('dk-province-link') ? 'other' : 'local');
    }
  });
  function reveal() {
    if (location.hash === '#envio-lima') openFor('local');
    if (location.hash === '#envio-provincia') openFor('other');
  }
  window.addEventListener('hashchange',reveal);
  document.addEventListener('decokasa:cart-updated',() => {
    host.hidden = !Number(view()?.dataset.count);
    if (!dialog.open) return;
    if (host.hidden) { dialog.close(); return; }
    clear.hidden = !state()?.dataset.savedDelivery;
    const current = fingerprint(view());
    if (saving || signature === current) return;
    signature = current;
    restoreStops = null;
    show(0);
    tell('Tu carrito cambió. Vuelve a revisar los productos y las entregas.');
  });
  clear.onclick = async () => {
    if (saving) return;
    saving = true;
    clear.disabled = true;
    try {
      const response = await fetch(form.dataset.updateUrl,{method:'POST',credentials:'same-origin',
        headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({attributes:{[planKey]:''}})});
      if (!response.ok || (await response.json()).attributes?.[planKey]) throw Error();
      location.assign(form.dataset.cartUrl);
    } catch { tell('No se pudo quitar el plan de entrega. Vuelve a intentarlo.'); }
    finally { saving = false; clear.disabled = false; }
  };
  back.onclick = () => { if (!saving) show(step-1); };
  async function savePlan(receipt, mode) {
    const original = view();
    const before = fingerprint(original);
    const url = new URL(form.dataset.cartUrl,location.origin);
    url.searchParams.set('sections','dk-cart,local-delivery-state');
    const response = await fetch(url,{cache:'no-store',credentials:'same-origin'});
    if (!response.ok) throw Error('No se pudo verificar el carrito. Vuelve a intentarlo.');
    const sections = await response.json();
    const parser = new DOMParser();
    const fresh = parser.parseFromString(sections['dk-cart'] || '','text/html').querySelector('[data-dk-content]');
    const latestState = parser.parseFromString(sections['local-delivery-state'] || '','text/html').querySelector('[data-local-state]');
    if (!fresh || !latestState || !state().dataset.rateRevision || latestState.dataset.rateRevision !== state().dataset.rateRevision ||
        fingerprint(fresh) !== before || fingerprint(view()) !== before || !dialog.open || step !== 2) {
      throw Error('El carrito o las tarifas cambiaron. Actualiza la página y revisa los importes.');
    }
    const contact = {nombre:form.elements.recipient.value.trim(),telefono:form.elements.contact_phone.value.trim(),email:form.elements.contact_email?.value.trim() || ''};
    const plan = {version:1, revision:receipt.revision, contacto:contact, modalidadPago:mode,
      productos:receipt.items.map(i => ({linea:i.key, sku:i.sku, cantidad:i.quantity})),
      entregas:receipt.stops.map(s => ({punto:s.point, distrito:s.district, direccion:s.address.street_address,
        referencia:s.address.address_reference, cantidades:s.quantities, tarifaCentimos:s.cents})),
      subtotalCentimos:receipt.products, deliveryCentimos:receipt.delivery, totalCentimos:receipt.total,
      adelantoEstimadoCentimos:receipt.advance, saldoEstimadoCentimos:receipt.balance};
    const agency = mode === 'agency';
    if (agency) plan.regionAgencia = form.querySelector('[data-agency-region]').value;
    const value = JSON.stringify(plan);
    const attributes = {[planKey]:agency ? '' : value,[agencyKey]:agency ? value : '',
      'Modalidad de entrega':agency ? 'Agencia · flete por pagar al recibir' : 'Reparto a domicilio'};
    const saved = await fetch(form.dataset.updateUrl,{method:'POST',credentials:'same-origin',
      headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({attributes})});
    if (!saved.ok) throw Error('No se pudo guardar la entrega. Vuelve a intentarlo.');
    const cart = await saved.json();
    const items = new Map(cart.items.map(item => [item.key,item.quantity]));
    if (cart.attributes?.[agency ? agencyKey : planKey] !== value || cart.attributes?.[agency ? planKey : agencyKey] || cart.currency !== 'PEN' || cart.total_price !== receipt.products ||
        items.size !== receipt.items.length || receipt.items.some(i => items.get(i.key) !== i.quantity)) {
      throw Error('El contenido del carrito cambió. Actualiza la página y revisa las entregas.');
    }
    clear.hidden = agency;
    state().dataset.savedDelivery = agency ? '' : value;
    restoredCart = state().dataset.savedDelivery;
    tell('Entrega guardada en tu carrito. Aún no se generó un pedido ni se realizó un cobro.');
    return {plan,cart};
  }
  async function checkout(plan,cart,mode) {
    if (cart.items.some(item=>item.selling_plan_allocation || Object.keys(item.properties || {}).length))
      throw Error('Los artículos personalizados requieren coordinación con un asesor.');
    const discountCodes=(cart.discount_codes || []).filter(d=>d.applicable!==false).map(d=>d.code);
    const details={plan,mode,discountCodes};
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(details)));
    const key='dk-delivery:'+Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
    let requestId=sessionStorage.getItem(key);
    if (!requestId) { requestId=crypto.randomUUID(); sessionStorage.setItem(key,requestId); }
    const response=await fetch(form.dataset.checkoutEndpoint,{method:'POST',credentials:'same-origin',
      headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({requestId,...details})});
    const data=await response.json().catch(()=>({}));
    if (!response.ok) throw Error(data.message || 'El pago aún no está disponible. Tus entregas siguen guardadas.');
    const expected=mode==='deposit'?plan.adelantoEstimadoCentimos:plan.totalCentimos;
    if (data.dueNow!==expected || data.total!==plan.totalCentimos) throw Error('Revisa el importe antes de continuar.');
    const url=new URL(data.checkout);
    if (url.protocol!=='https:' || ![location.hostname,window.Shopify?.shop,'checkout.shopify.com'].includes(url.hostname))
      throw Error('La sesión de pago no es válida.');
    location.assign(url.href);
  }
  function goToCheckout(region) {
    const native = view().querySelector('[data-dk-order]');
    const button = native?.querySelector('[data-dk-checkout]');
    if (!button) throw Error('Revisa el carrito para continuar.');
    dialog.close();
    native.dataset.checkoutRegion = region;
    native.requestSubmit(button);
  }
  async function agencyRates(region) {
    const url = new URL(form.dataset.cartUrl.replace(/\/$/,'')+'/shipping_rates.json',location.origin);
    url.searchParams.set('shipping_address[country]','PE');
    url.searchParams.set('shipping_address[province]',region);
    const response = await fetch(url,{cache:'no-store',credentials:'same-origin',headers:{Accept:'application/json'}});
    if (!response.ok) throw Error('No se pudo verificar el envío en Shopify. Vuelve a intentarlo.');
    const {shipping_rates:rates} = await response.json();
    return Array.isArray(rates) && rates.length > 0 && rates.every(rate=>/^0(?:\.0+)?$/.test(String(rate.price)));
  }
  async function orderByAgency() {
    if (saving || step !== 2 || agencyBox.hidden) return;
    const controller=window.DecokasaDelivery?.mount(form);
    const receipt=controller?.agencyReceipt();
    if (!receipt) { tell('Vuelve a marcar el punto para confirmar su cobertura.');return; }
    const region=form.querySelector('[data-agency-region]');
    saving=true; form.inert=true;
    agencyStatus.dataset.point=region.dataset.point;
    agencyStatus.hidden=false;
    agencyStatus.textContent='Verificando el importe del pedido…';
    try {
      const nativeFree=await agencyRates(region.value);
      if (!nativeFree) throw Error('Shopify propone un cargo de envío. Vuelve a verificar la tarifa antes de pagar.');
      await savePlan(receipt,'agency');
      goToCheckout('agency');
    } catch(error) {
      agencyStatus.textContent=error.message;
    } finally {saving=false;form.inert=false;}
  }
  agencyButton.addEventListener('click',orderByAgency);
  form.addEventListener('submit',async event => {
    event.preventDefault();
    if (saving) return;
    if (step === 2 && !agencyBox.hidden) { await orderByAgency();return; }
    if (step === 0 && form.decokasaCartPricing().subtotal === null) { tell('Revisa los artículos señalados en el carrito.'); return; }
    for (const input of steps[step].querySelectorAll('input:not([type="hidden"]),select')) {
      if (!input.reportValidity()) return;
    }
    if (step === 0 && form.elements.delivery_area.value === 'other') {
      if (state().dataset.savedDelivery) { tell('Quita el plan de Lima guardado para elegir otra provincia.'); return; }
      try { goToCheckout('other'); } catch (error) { tell(error.message); }
      return;
    }
    if (step < 2) { show(step+1); return; }
    const controller = window.DecokasaDelivery?.mount(form);
    if (!controller) { tell('No se pudo cargar el mapa. Vuelve a abrir el formulario.'); return; }
    if (!controller.beforeSubmit()) return;
    const receipt = JSON.parse(form.elements.delivery_plan.value);
    if (receipt.assisted || receipt.total === null) { tell('La tarifa de este pedido requiere confirmación de un asesor.'); return; }
    const mode=form.elements.payment_mode?.value;
    if (!['full','deposit'].includes(mode)) { tell('Elige cómo quieres pagar.'); return; }
    if (mode==='deposit' && receipt.advance===null) { tell('Esta compra requiere coordinación para contraentrega.'); return; }
    saving = true;
    form.inert = true;
    tell('Verificando y guardando la entrega…');
    try {
      const {plan,cart}=await savePlan(receipt,mode);
      const coordinateDeposit = mode === 'deposit' && (receipt.advance === 0 || !canChargeDeposit());
      if (!coordinateDeposit && mode === 'deposit' && form.dataset.depositEndpoint) {
        if (cart.items.some(item=>item.selling_plan_allocation || Object.keys(item.properties || {}).length)) throw Error('Los productos personalizados requieren revisión.');
        if (!window.DecokasaCulqiTest) throw Error('No se pudo cargar el pago de prueba. Actualiza la página.');
        await window.DecokasaCulqiTest.open(form, plan, cart);
      } else if (!coordinateDeposit && form.dataset.checkoutEndpoint) {
        await checkout(plan,cart,mode);
      } else {
        const lines = receipt.items.map(item => item.quantity + ' × ' + item.title);
        const amounts = ['Productos ' + money(receipt.products), 'Delivery ' + money(receipt.delivery), 'Total ' + money(receipt.total)];
        if (mode === 'deposit') {
          amounts.push('Contraentrega', 'Adelanto de delivery ' + money(receipt.advance), 'Productos al recibir ' + money(receipt.balance));
        } else {
          amounts.push('Modalidad elegida · Pago total');
        }
        const advisor = new URL(view().querySelector('.dk-assist').href);
        advisor.searchParams.set('text',['Hola, quiero coordinar mi compra web.',...lines,...amounts].join('\n'));
        coordination.href = advisor.href;
        coordination.hidden = false;
      }
    } catch (error) { tell(error.message); }
    finally { saving = false; form.inert = false; }
  });
  reveal();
})();
