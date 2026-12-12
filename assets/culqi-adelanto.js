(() => {
  'use strict';
  const money = value => 'S/ ' + (value / 100).toFixed(2);
  let sdk;
  function loadSdk() {
    if (window.CulqiCheckout) return Promise.resolve();
    if (!sdk) sdk = new Promise((resolve,reject) => {
      const script = document.createElement('script');
      script.src = 'https://js.culqi.com/checkout-js';
      script.onload = resolve;
      script.onerror = () => { sdk = null; script.remove(); reject(Error('No se pudo cargar Culqi. Vuelve a intentarlo.')); };
      document.head.append(script);
    });
    return sdk;
  }
  async function open(form, plan, cart) {
    const dialog = form.closest('dialog');
    const panel = dialog.querySelector('[data-sandbox-payment]');
    const back = panel.querySelector('[data-sandbox-back]');
    const close = dialog.querySelector('[data-delivery-close]');
    const status = panel.querySelector('[data-sandbox-status]');
    const container = panel.querySelector('#dk-culqi-checkout');
    const discountCodes = (cart.discount_codes || []).filter(d => d.applicable !== false).map(d => d.code);
    if (!cart.token) throw Error('No se pudo identificar el carrito para la prueba.');
    const payload = {mode:'deposit', plan, discountCodes};
    // All tabs in the same cart reuse the same attempt for the same quote.
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([cart.token, payload])));
    const hex = Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2,'0')).join('');
    payload.requestId = [hex.slice(0,8),hex.slice(8,12),'4'+hex.slice(13,16),'8'+hex.slice(17,20),hex.slice(20,32)].join('-');
    async function send(source) {
      const response = await fetch(form.dataset.depositEndpoint, {method:'POST', credentials:'same-origin',
        headers:{'Content-Type':'application/json',Accept:'application/json'}, body:JSON.stringify({...payload,source})});
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw Error(data.message || 'Culqi de prueba aún no está disponible. Conserva este intento.');
      if (data.dueNow !== plan.adelantoEstimadoCentimos || data.total !== plan.totalCentimos)
        throw Error('El importe cambió. Revisa el pedido antes de continuar.');
      return data;
    }
    const session = await send();
    if (!dialog.open) return;
    if (session.state === 'ready') {
      if (!/^pk_test_[a-zA-Z0-9]+$/.test(session.publicKey)) throw Error('La configuración de prueba de Culqi está incompleta.');
      await loadSdk();
    } else if (session.state !== 'confirmed') throw Error('Revisa el estado del adelanto con la tienda.');
    if (!dialog.open) return;
    container.replaceChildren();
    status.textContent = '';
    panel.querySelector('[data-sandbox-summary]').textContent = 'Adelanto ' + money(session.dueNow) + ' · Saldo al recibir ' + money(session.total-session.dueNow);
    form.hidden = true;
    panel.hidden = false;
    panel.querySelector('h3').focus();
    let active = true, busy = false;
    function lock(value) { busy = value; back.disabled = close.disabled = value; }
    function cancel(event) { if (busy) event.preventDefault(); }
    function leave() {
      active = false;
      lock(false);
      container.replaceChildren();
      panel.hidden = true;
      form.hidden = false;
      dialog.removeEventListener('cancel',cancel);
      dialog.removeEventListener('close',leave);
      if (dialog.open) form.querySelector('[data-enable-form]').focus();
    }
    dialog.addEventListener('cancel',cancel);
    dialog.addEventListener('close',leave);
    back.onclick = leave;
    function confirmed(data) {
      if (data.state !== 'confirmed' || !/^chr_test_[a-zA-Z0-9]+$/.test(data.charge)) throw Error('El adelanto está pendiente de confirmación.');
      container.replaceChildren();
      status.textContent = 'Culqi confirmó el adelanto de prueba de ' + money(data.dueNow) + '. Saldo al recibir ' + money(data.total-data.dueNow) + '. Referencia ' + data.charge;
    }
    try {
      if (session.state === 'confirmed') { confirmed(session); return; }
      const gateway = new window.CulqiCheckout(session.publicKey,{
        settings:{title:'Decokasa · Adelanto de prueba',currency:'PEN',amount:session.dueNow},
        client:{email:plan.contacto.email},
        options:{lang:'es',installments:false,modal:false,container:'#dk-culqi-checkout',
          paymentMethods:{yape:true,tarjeta:true,billetera:false,bancaMovil:false,agente:false,cuotealo:false},paymentMethodsSort:['yape','tarjeta']}
      });
      gateway.culqi = async () => {
        if (!active || busy) return;
        const source = gateway.token?.id;
        if (!source) { status.textContent = 'Culqi no confirmó el medio de pago de prueba.'; return; }
        lock(true);
        container.inert = true;
        status.textContent = 'Verificando el adelanto con Culqi…';
        try { confirmed(await send(source)); }
        catch (error) { status.textContent = error.message; }
        finally { lock(false); container.inert = false; }
      };
      gateway.open();
    } catch (error) { leave(); throw error; }
  }
  window.DecokasaCulqiTest = {open};
})();
