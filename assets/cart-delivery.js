// The district map is a quote, never a checkout address or an extra charge.
(() => {
  const panel = document.querySelector('[data-cart-delivery]');
  if (!panel) return;
  const view = () => document.querySelector('.dk-page [data-dk-content]');
  panel.decokasaRequestItems = () => {
    const cart = view();
    const rows = [...cart.querySelectorAll('[data-dk-line]')];
    const total = rows.reduce((sum, row) => sum + Number(row.dataset.cost), 0);
    const exact = cart.dataset.currency === 'PEN' && total === Number(cart.dataset.total)
      && rows.every(row => !row.hasAttribute('data-blocked') && Number(row.dataset.cost) % Number(row.dataset.qty) === 0);
    return rows.map(({dataset: line}) => ({
      key:line.key, sku:line.sku, title:line.label, quantity:Number(line.qty),
      price_cents:exact ? Number(line.cost)/Number(line.qty) : null
    }));
  };
  function refresh() {
    panel.hidden = !Number(view()?.dataset.count);
    if (panel.hidden) panel.open = false;
    if (!panel.open) return;
    const controller = window.DecokasaDelivery?.mount(panel);
    if (controller) controller.enter();
    else panel.querySelector('[data-quote]').textContent = 'No se pudo cargar el mapa. Consulta el envío por WhatsApp.';
  }
  function reveal() {
    if (location.hash !== '#envio-lima' || panel.hidden) return;
    panel.open = true;
    panel.scrollIntoView({block:'start'});
  }
  panel.addEventListener('toggle', refresh);
  document.addEventListener('decokasa:cart-updated', refresh);
  document.addEventListener('click', event => {
    const link = event.target.closest?.('.dk-page .dk-map-link');
    if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) panel.open = true;
  });
  window.addEventListener('hashchange', reveal);
  reveal();
})();
