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
    const lines = rows(cart);
    return {subtotal:cart.dataset.currency === 'PEN' && cart.querySelector('[data-dk-checkout]') ? Number(cart.dataset.total) : null,
      smallOrderEligible:lines.length > 0 && lines.every(row => [...state().querySelectorAll('[data-home-deposit="true"]')].some(item => item.dataset.itemKey === row.dataset.key))};
  };
  function show(index) {
    step = index;
    tell('');
    steps.forEach((element,i) => {
      element.hidden = i !== step;
      if (i === step) progress[i].setAttribute('aria-current','step');
      else progress[i].removeAttribute('aria-current');
      progress[i].classList.toggle('is-complete', i < step);
    });
    back.hidden = step === 0;
    next.textContent = step === 2 ? 'Guardar entrega en el carrito' : 'Continuar';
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
    if (step === 2) {
      const controller = window.DecokasaDelivery?.mount(form);
      controller?.enter();
      if (controller && restoreStops) {
        try { controller.restore(restoreStops); } catch { tell('Vuelve a marcar los destinos de este carrito.'); }
        restoreStops = null;
      }
    }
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
  host.querySelector('[data-delivery-open]').addEventListener('click',open);
  dialog.querySelector('[data-delivery-close]').onclick = () => dialog.close();
  document.addEventListener('click',event => {
    const link = event.target.closest('.dk-page .dk-map-link');
    if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      open();
    }
  });
  function reveal() { if (location.hash === '#envio-lima') open(); }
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
  async function savePlan(receipt) {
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
    const rules = node => JSON.stringify([...node.querySelectorAll('[data-item-key]')].map(i=>[i.dataset.itemKey,i.dataset.homeDeposit]));
    if (!fresh || !latestState || !state().dataset.rateRevision || latestState.dataset.rateRevision !== state().dataset.rateRevision ||
        rules(latestState) !== rules(state()) ||
        fingerprint(fresh) !== before || fingerprint(view()) !== before || !dialog.open || step !== 2) {
      throw Error('El carrito o las tarifas cambiaron. Actualiza la página y revisa los importes.');
    }
    const contact = {nombre:form.elements.recipient.value.trim(),telefono:form.elements.contact_phone.value.trim()};
    const plan = {version:1, revision:receipt.revision, contacto:contact,
      productos:receipt.items.map(i => ({linea:i.key, sku:i.sku, cantidad:i.quantity})),
      entregas:receipt.stops.map(s => ({punto:s.point, distrito:s.district, direccion:s.address.street_address,
        referencia:s.address.address_reference, cantidades:s.quantities, tarifaCentimos:s.cents})),
      subtotalCentimos:receipt.products, deliveryCentimos:receipt.delivery, totalCentimos:receipt.total,
      adelantoEstimadoCentimos:receipt.advance, saldoEstimadoCentimos:receipt.balance};
    const value = JSON.stringify(plan);
    const saved = await fetch(form.dataset.updateUrl,{method:'POST',credentials:'same-origin',
      headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({attributes:{[planKey]:value}})});
    if (!saved.ok) throw Error('No se pudo guardar la entrega. Vuelve a intentarlo.');
    const cart = await saved.json();
    const items = new Map(cart.items.map(item => [item.key,item.quantity]));
    if (cart.attributes?.[planKey] !== value || cart.currency !== 'PEN' || cart.total_price !== receipt.products ||
        items.size !== receipt.items.length || receipt.items.some(i => items.get(i.key) !== i.quantity)) {
      throw Error('El contenido del carrito cambió. Actualiza la página y revisa las entregas.');
    }
    clear.hidden = false;
    state().dataset.savedDelivery = value;
    restoredCart = value;
    tell('Entrega guardada en tu carrito. Aún no se generó un pedido ni se realizó un cobro.');
  }
  form.addEventListener('submit',async event => {
    event.preventDefault();
    if (saving) return;
    if (step === 0 && form.decokasaCartPricing().subtotal === null) { tell('Revisa los artículos señalados en el carrito.'); return; }
    for (const input of steps[step].querySelectorAll('input:not([type="hidden"])')) {
      if (!input.reportValidity()) return;
    }
    if (step < 2) { show(step+1); return; }
    const controller = window.DecokasaDelivery?.mount(form);
    if (!controller) { tell('No se pudo cargar el mapa. Vuelve a abrir el formulario.'); return; }
    if (!controller.beforeSubmit()) return;
    const receipt = JSON.parse(form.elements.delivery_plan.value);
    if (receipt.assisted || receipt.total === null) { tell('La tarifa de este pedido requiere confirmación de un asesor.'); return; }
    saving = true;
    form.inert = true;
    try { await savePlan(receipt); } catch (error) { tell(error.message); }
    finally { saving = false; form.inert = false; }
  });
  reveal();
})();
