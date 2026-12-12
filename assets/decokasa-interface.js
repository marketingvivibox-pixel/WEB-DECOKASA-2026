(() => {
  'use strict';

  const previewKey = 'decokasa.storefront.v1';
  const rememberKey = 'decokasa.cart.remember.v1';
  const favoritesPrefix = 'decokasa.favorites.v1.';
  const maxUnits = 1000000;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const footerMobile = matchMedia('(max-width: 699px)');
  const mobileNavQuery = matchMedia('(max-width: 899px)');
  const initializedCarousels = new WeakSet();
  const initializedFooters = new WeakSet();
  const initializedMobileNavs = new WeakSet();

  function readLocal(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  }

  function writeLocal(key, value) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch { return false; }
  }

  function readPreview() {
    const saved = readLocal(previewKey);
    return {
      cart: Array.isArray(saved?.cart) ? saved.cart : [],
      favorites: Array.isArray(saved?.favorites) ? saved.favorites : []
    };
  }

  let preview = readPreview();
  let liveCart = null;
  let cartQueue = Promise.resolve();
  let migratedCart = false;
  let favorites = [];
  let favoritesKey = '';
  const cartDialog = () => document.querySelector('[data-interface-cart-dialog]');
  const isPreview = () => cartDialog()?.hasAttribute('data-cart-preview');
  const accountId = () => cartDialog()?.dataset.customerId;
  const backupKey = () => accountId() ? rememberKey + '.' + accountId() : rememberKey;

  function announce(message) {
    const status = document.querySelector('[data-interface-status]');
    if (status) status.textContent = message;
  }

  function localUrl(value) {
    if (typeof value !== 'string' || !value) return null;
    try {
      const url = new URL(value, location.href);
      return url.origin === location.origin && url.protocol === location.protocol ? url : null;
    } catch { return null; }
  }

  function readFavorites(key) {
    const list = readLocal(key);
    if (!Array.isArray(list)) return [];
    return list.filter(item => typeof item?.handle === 'string' && typeof item.title === 'string' && localUrl(item.url));
  }

  function loadFavorites() {
    const guestKey = favoritesPrefix + 'guest';
    const customer = accountId();
    const key = isPreview() ? favoritesPrefix + 'preview' : customer ? favoritesPrefix + customer : guestKey;
    if (key === favoritesKey) return;
    favoritesKey = key;
    favorites = readFavorites(key);
    const root = isPreview() ? '/' : cartDialog()?.dataset.rootUrl || '/';
    const legacy = preview.favorites.filter(handle => typeof handle === 'string' && /^[a-z0-9-]+$/.test(handle))
      .map(handle => ({handle, title: handle.replaceAll('-', ' '), url: root.replace(/\/?$/, '/') + 'products/' + handle}));
    const guest = customer ? readFavorites(guestKey) : [];
    const merged = new Map([...legacy, ...guest, ...favorites].map(item => [item.handle, item]));
    favorites = [...merged.values()];
    if ((legacy.length || guest.length) && writeLocal(key, favorites)) {
      if (customer) writeLocal(guestKey, null);
      if (legacy.length) {
        preview.favorites = [];
        writeLocal(previewKey, preview);
      }
    }
  }

  function refreshFavorites() {
    document.querySelectorAll('[data-interface-favorite]').forEach(button => {
      const {interfaceFavorite: handle, favoriteTitle: title} = button.dataset;
      const saved = favorites.find(item => item.handle === handle);
      button.hidden = false;
      button.setAttribute('aria-pressed', String(Boolean(saved)));
      button.setAttribute('aria-label', (saved ? 'Quitar ' : 'Guardar ') + (title || handle) + (saved ? ' de favoritos' : ' en favoritos'));
      if (saved && title && localUrl(button.dataset.favoriteUrl)) {
        saved.title = title;
        saved.url = button.dataset.favoriteUrl;
      }
    });
    const dialog = document.querySelector('[data-interface-favorites-dialog]');
    if (!dialog) return;
    const list = dialog.querySelector('[data-favorites-items]');
    list.replaceChildren();
    for (const item of favorites) {
      const row = document.createElement('li');
      const link = document.createElement('a');
      link.href = item.url;
      link.textContent = item.title;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = 'Quitar';
      remove.setAttribute('aria-label', 'Quitar ' + item.title + ' de favoritos');
      remove.addEventListener('click', () => {
        const index = favorites.indexOf(item);
        toggleFavorite(item);
        (list.children[index]?.lastElementChild || list.lastElementChild?.lastElementChild || dialog.querySelector('[autofocus]')).focus();
      });
      row.append(link, remove);
      list.append(row);
    }
    dialog.querySelector('[data-favorites-empty]').hidden = favorites.length > 0;
  }

  function toggleFavorite(item) {
    const saved = favorites.some(value => value.handle === item.handle);
    favorites = saved ? favorites.filter(value => value.handle !== item.handle) : [...favorites, item];
    const persistent = writeLocal(favoritesKey, favorites);
    const message = persistent ? saved ? 'Favorito eliminado.' : 'Favorito guardado.' : 'El navegador no pudo guardar el cambio.';
    announce(message);
    const feedback = document.querySelector('[data-favorites-feedback]');
    if (feedback) feedback.textContent = persistent ? '' : message;
    refreshFavorites();
  }

  function cartMessage(message, error = false) {
    const dialog = cartDialog();
    if (!dialog) return;
    const feedback = dialog.querySelector('[data-cart-feedback]');
    feedback.hidden = !message;
    feedback.textContent = message;
    dialog.querySelector('[data-cart-fallback]').hidden = !error || isPreview();
  }

  function shopifyLines(items) {
    const quantities = new Map();
    for (const item of items) {
      if (!/^[1-9][0-9]*$/.test(item?.variant) || !Number.isSafeInteger(Number(item.variant)) || !validUnits(item.units)) continue;
      const id = Number(item.variant);
      quantities.set(id, Math.min(maxUnits, (quantities.get(id) || 0) + Number(item.units)));
    }
    return [...quantities].map(([id, quantity]) => ({id, quantity}));
  }

  async function cartRequest(action = '', body) {
    const response = await fetch(cartDialog().dataset.cartUrl + (action ? '/' + action : '') + '.js', {
      headers: {'Accept': 'application/json', ...(body ? {'Content-Type': 'application/json'} : {})},
      ...(body ? {method: 'POST', body: JSON.stringify(body)} : {cache: 'no-store'})
    });
    if (!response.ok) {
      throw new Error(response.status === 422 ? 'La cantidad solicitada no está disponible. Revisa las unidades en tu carrito.' : 'No pudimos actualizar el carrito. Inténtalo de nuevo.');
    }
    return response.json();
  }

  async function syncCart() {
    liveCart = await cartRequest();
    const legacy = migratedCart ? [] : shopifyLines(preview.cart);
    migratedCart = true;
    if (legacy.length) {
      const missing = legacy.map(({id, quantity}) => ({
        id, quantity: quantity - liveCart.items.filter(item => item.variant_id === id).reduce((sum, item) => sum + item.quantity, 0)
      })).filter(item => item.quantity > 0);
      if (missing.length) {
        try {
          await cartRequest('add', {items: missing});
          liveCart = await cartRequest();
        } catch {
          liveCart = await cartRequest();
          cartMessage('Algunos productos de tu carrito anterior ya no están disponibles en esa cantidad.');
          return;
        }
      }
      preview.cart = [];
      writeLocal(previewKey, preview);
    }
  }

  function saveCartBackup(includeEmpty = false) {
    const key = backupKey();
    if (!liveCart || (!accountId() && !Array.isArray(readLocal(key)))) return;
    if (includeEmpty || liveCart.item_count) writeLocal(key, liveCart.items.map(item => ({variant: item.variant_id, units: item.quantity})));
  }

  let pending = 0;
  let navigating = false;
  let failed = false;
  const cartViews = () => [...document.querySelectorAll('[data-dk-content]')];

  function lockCart() {
    for (const view of cartViews()) {
      view.setAttribute('aria-busy', String(Boolean(pending || navigating)));
      const pay = view.querySelector('[data-dk-checkout]');
      if (pay) pay.disabled = Boolean(pending || navigating || failed);
    }
  }

  function cartFeedback(message, error = false) {
    cartMessage(message, error);
    const feedback = document.querySelector('[data-cart-page-message]');
    if (feedback) {
      feedback.hidden = !message;
      feedback.textContent = message;
    }
  }

  async function readSummary() {
    const url = new URL(cartDialog().dataset.cartUrl, location.origin);
    url.searchParams.set('section_id', 'dk-cart');
    const response = await fetch(url, {cache: 'no-store', headers: {Accept: 'text/html'}});
    if (!response.ok) throw new Error('cart section');
    const doc = new DOMParser().parseFromString(await response.text(), 'text/html');
    const view = doc.querySelector('[data-dk-content]');
    if (!view || !Number.isSafeInteger(Number(view.dataset.count))) throw new Error('invalid cart');
    return view;
  }

  function fingerprint(view) {
    return JSON.stringify([view.dataset.currency, view.dataset.total,
      [...view.querySelectorAll('[data-dk-line]')].map(row => [
        row.dataset.key, row.dataset.qty, row.dataset.cost, row.hasAttribute('data-blocked')
      ])]);
  }

  function paint(view) {
    const dialog = cartDialog();
    const mount = dialog.querySelector('[data-cart-mount]');
    const page = document.querySelector('.dk-page [data-dk-content]');
    const focused = document.activeElement;
    const key = focused?.closest('[data-dk-line]')?.dataset.key;
    const activeInDrawer = dialog.contains(focused);
    const activeView = activeInDrawer ? mount : page;
    const index = key && activeView ? [...activeView.querySelectorAll('[data-dk-line]')].findIndex(row => row.dataset.key === key) : -1;
    if (page) {
      page.replaceWith(view.cloneNode(true));
      document.dispatchEvent(new CustomEvent('decokasa:cart-updated'));
    }
    mount.replaceChildren(view);
    refreshCartCount(Number(view.dataset.count));
    renderCart();
    lockCart();
    if (key) {
      const surface = activeInDrawer ? mount : document.querySelector('.dk-page');
      const rows = [...surface.querySelectorAll('[data-dk-line]')];
      const row = rows.find(el => el.dataset.key === key) || rows[Math.min(index, rows.length - 1)];
      const step = focused?.dataset.dkStep;
      const target = row?.querySelector(step ? '[data-dk-step="' + step + '"]:not([disabled])' : 'input');
      (target || row?.querySelector('input') || surface.querySelector('a'))?.focus({preventScroll:true});
    }
  }

  function queueCart(task, {refreshOnError = false} = {}) {
    const dialog = cartDialog();
    if (!dialog || isPreview() || navigating) return Promise.resolve();
    pending++;
    lockCart();
    cartQueue = cartQueue.then(async () => {
      try {
        await task();
        const view = await readSummary();
        failed = false;
        paint(view);
      } catch (error) {
        failed = true;
        if (refreshOnError) {
          try {
            liveCart = await cartRequest();
            saveCartBackup(true);
            const view = await readSummary();
            failed = false;
            paint(view);
          } catch { /* Keep the last visible cart, with payment unavailable. */ }
        }
        cartFeedback(error.message.startsWith('La cantidad') ? error.message :
          'No pudimos actualizar tu carrito. Vuelve a abrirlo o recarga la página.', true);
      } finally {
        pending--;
        lockCart();
      }
    });
    return cartQueue;
  }

  function openCart() {
    const dialog = cartDialog();
    if (!dialog || typeof dialog.showModal !== 'function') return false;
    if (!dialog.open) dialog.showModal();
    return true;
  }

  function renderCart() {
    const dialog = cartDialog();
    if (!dialog) return;
    if (isPreview()) {
      const mount = dialog.querySelector('[data-cart-mount]');
      const list = document.createElement('ul');
      for (const item of preview.cart) {
        const row = document.createElement('li');
        row.textContent = item.title + ' × ' + item.units;
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.textContent = 'Quitar';
        remove.addEventListener('click', () => {
          preview.cart = preview.cart.filter(entry => entry !== item);
          writeLocal(previewKey, preview);
          renderCart();
        });
        row.append(remove);
        list.append(row);
      }
      mount.replaceChildren(list, document.createTextNode(preview.cart.length ? 'Vista local. Pago disponible en la tienda.' : 'Tu carrito está vacío.'));
      refreshCartCount(preview.cart.reduce((sum, item) => sum + item.units, 0));
      return;
    }
    const saved = readLocal(backupKey());
    const remember = dialog.querySelector('[data-cart-remember]');
    if (remember) remember.checked = Array.isArray(saved);
    dialog.querySelector('[data-cart-restore]').hidden = !liveCart || liveCart.item_count > 0 || !saved?.length;
  }

  function changeQuantity(row, quantity) {
    if (pending || navigating || !row || (quantity !== 0 && !validUnits(quantity))) return;
    const id = row.dataset.key;
    cartFeedback('Actualizando carrito…');
    queueCart(async () => {
      liveCart = await cartRequest('change', {id, quantity});
      saveCartBackup(true);
      cartFeedback('');
    }, {refreshOnError:true});
  }

  document.addEventListener('click', event => {
    const trigger = event.target.closest?.('[data-dk-step], [data-dk-remove], [data-dk-continue]');
    if (!trigger) return;
    if (trigger.hasAttribute('data-dk-continue')) {
      if (cartDialog()?.contains(trigger)) {
        event.preventDefault();
        cartDialog().close();
      }
      return;
    }
    event.preventDefault();
    const row = trigger.closest('[data-dk-line]');
    if (!row) return;
    const units = Number(row.dataset.qty);
    changeQuantity(row, trigger.hasAttribute('data-dk-remove') ? 0 : units + Number(trigger.dataset.dkStep));
  });

  document.addEventListener('change', event => {
    const field = event.target;
    const row = field.closest?.('[data-dk-line]');
    if (!row || field.type !== 'number') return;
    if (pending || !validUnits(field.value)) {
      field.value = row.dataset.qty;
      if (!pending) cartFeedback('Escribe una cantidad entera de al menos una unidad.');
      return;
    }
    if (field.value !== row.dataset.qty) changeQuantity(row, Number(field.value));
  });

  // Verify the server's current lines and prices immediately before native checkout.
  document.addEventListener('submit', async event => {
    const form = event.target;
    if (!form.matches?.('[data-dk-order]')) return;
    event.preventDefault();
    if (pending || navigating || failed || isPreview() || !form.querySelector('[data-dk-checkout]')) return;
    const checkoutRegion = form.dataset.checkoutRegion;
    const selectedOtherRegion = ['other','agency'].includes(checkoutRegion);
    delete form.dataset.checkoutRegion;
    const view = form.closest('[data-dk-content]');
    const edited = [...view.querySelectorAll('[data-dk-line]')].find(row => row.querySelector('input').value !== row.dataset.qty);
    if (edited) {
      const input = edited.querySelector('input');
      if (validUnits(input.value)) changeQuantity(edited, Number(input.value));
      else input.reportValidity();
      return;
    }
    navigating = true;
    lockCart();
    cartFeedback('Verificando disponibilidad y precios…');
    try {
      const fresh = await readSummary();
      if (!fresh.querySelector('[data-dk-checkout]') || fingerprint(fresh) !== fingerprint(view)) {
        paint(fresh);
        cartFeedback('El carrito cambió. Revisa las cantidades y el importe antes de continuar.');
        navigating = false;
        lockCart();
        return;
      }
      const latestCart = await cartRequest();
      if (checkoutRegion === 'agency') {
        const plan = JSON.parse(latestCart.attributes?.['Envío por agencia'] || '{}');
        if (plan.modalidadPago !== 'agency' || plan.totalCentimos !== latestCart.total_price ||
            plan.productos?.length !== latestCart.items.length || latestCart.items.some(i=>!plan.productos.some(p=>p.linea===i.key && p.cantidad===i.quantity)))
          throw Error('agency-cart-changed');
      } else if (checkoutRegion === 'other' && latestCart.attributes?.['Envío por agencia']) {
        const url = new URL(cartDialog().dataset.cartUrl.replace(/\/$/,'')+'/update.js',location.origin);
        const response = await fetch(url,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({attributes:{'Envío por agencia':'','Modalidad de entrega':'Agencia · flete por pagar al recibir'}})});
        if (!response.ok || (await response.json()).attributes?.['Envío por agencia']) throw Error('agency-cart-changed');
      }
      if (latestCart.attributes?.['Distribución de entrega Lima'] || (cartDialog().hasAttribute('data-lima-checkout') && !selectedOtherRegion)) {
        navigating = false;
        lockCart();
        const url = new URL(cartDialog().dataset.cartUrl,location.origin);
        url.hash = 'envio-lima';
        if (document.querySelector('.dk-page [data-delivery-open]')) {
          if (cartDialog().open) cartDialog().close();
          document.querySelector('.dk-page [data-delivery-open]').click();
          cartFeedback('Elige dónde recibirás tu compra.');
        } else location.assign(url);
        return;
      }
      // Send only the checkout intent, never stale quantities, a local price or customer data.
      const checkout = document.createElement('form');
      checkout.action = form.action;
      checkout.method = 'post';
      const intent = document.createElement('input');
      intent.type = 'hidden';
      intent.name = 'checkout';
      intent.value = '1';
      checkout.append(intent);
      document.body.append(checkout);
      checkout.submit();
    } catch {
      navigating = false;
      lockCart();
      cartFeedback('No se pudo verificar el carrito. Vuelve a intentarlo antes de pagar.', true);
    }
  });

  window.addEventListener('pageshow', event => {
    if (!event.persisted || !cartDialog() || isPreview()) return;
    navigating = false;
    queueCart(async () => { await syncCart(); cartFeedback(''); });
  });
  function refreshCartCount(count) {
    document.querySelectorAll('[data-interface-cart-count]').forEach(badge => {
      badge.textContent = count > 99 ? '99+' : String(count);
      badge.hidden = count === 0;
      badge.parentElement.setAttribute('aria-label', count ? 'Abrir carrito (' + count + ' unidades)' : 'Abrir carrito');
    });
  }

  function validUnits(value) {
    const units = Number(value);
    return Number.isSafeInteger(units) && units >= 1 && units <= maxUnits;
  }

  function addToCart({title, url, variant, units}) {
    const destination = localUrl(url);
    if (pending || navigating || !variant || !destination || !validUnits(units) || !cartDialog()) return;
    if (!isPreview()) {
      const items = shopifyLines([{variant, units}]);
      if (!items.length) return;
      openCart();
      cartMessage('Actualizando carrito…');
      queueCart(async () => {
        if (!migratedCart) await syncCart();
        await cartRequest('add', {items});
        liveCart = await cartRequest();
        saveCartBackup(true);
        cartMessage(title + ' se agregó al carrito.');
      }, {refreshOnError: true});
      return;
    }
    destination.search = '';
    destination.hash = '';
    const productUrl = destination.pathname;
    const existing = preview.cart.find(item => item.variant === variant && item.url === productUrl);
    if (existing && !validUnits(existing.units + units)) {
      announce('La cantidad máxima por presentación es 1 000 000.');
      return;
    }
    if (existing) existing.units += units;
    else preview.cart.push({title, url: productUrl, variant, units});
    writeLocal(previewKey, preview);
    renderCart();
    announce(title + ' se agregó al carrito.');
  }

  function addProduct(page, units) {
    const selected = page.querySelector('[name=variant_id] option:checked');
    if (!selected || !selected.dataset.sku?.trim() || selected.dataset.buyable !== 'true') {
      announce('Consulta la disponibilidad de esta presentación.');
      return;
    }
    const title = page.dataset.interfaceTitle;
    const presentation = selected.textContent.trim();
    addToCart({
      title: presentation && presentation !== 'Default Title' && presentation !== title ? title + ' · ' + presentation : title,
      url: page.dataset.productUrl,
      variant: selected.value,
      units
    });
  }

  function setCardAction(action) {
    const available = action.dataset.available === 'true' && Boolean(action.dataset.variant);
    const title = action.closest('[data-interface-title]').dataset.interfaceTitle;
    action.querySelector('[data-card-action-label]').textContent = available ? 'Agregar al carrito' : 'Ver ficha';
    action.setAttribute('aria-label', available ? 'Agregar ' + title + ' al carrito' : 'Ver ' + title);
  }

  function initMobileCategoryNav(shell) {
    if (!shell || initializedMobileNavs.has(shell)) return;
    const nav = shell.querySelector('.store-nav');
    if (!nav) return;
    initializedMobileNavs.add(shell);

    const prevArrow = shell.querySelector('[data-store-nav-arrow="-1"]');
    const nextArrow = shell.querySelector('[data-store-nav-arrow="1"]');

    let paused = false;
    let pauseTimer = null;
    let direction = 1;
    let lastTime = 0;
    const speed = 18;
    let accum = 0;
    let endCooldown = 0;

    function tempPause(ms = 2000) {
      paused = true;
      if (pauseTimer) clearTimeout(pauseTimer);
      pauseTimer = setTimeout(() => {
        paused = false;
      }, ms);
    }

    function syncArrows() {
      if (!prevArrow || !nextArrow) return;
      const maxScroll = nav.scrollWidth - nav.clientWidth;
      if (maxScroll <= 4) {
        prevArrow.style.opacity = '0.25';
        nextArrow.style.opacity = '0.25';
        return;
      }
      prevArrow.style.opacity = nav.scrollLeft <= 2 ? '0.25' : '1';
      nextArrow.style.opacity = nav.scrollLeft >= maxScroll - 2 ? '0.25' : '1';
      if (nav.scrollLeft >= maxScroll - 2) {
        direction = -1;
      } else if (nav.scrollLeft <= 2) {
        direction = 1;
      }
    }

    if (prevArrow) {
      prevArrow.addEventListener('click', (e) => {
        e.preventDefault();
        tempPause(2200);
        direction = -1;
        nav.scrollBy({ left: -160, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
      });
    }

    if (nextArrow) {
      nextArrow.addEventListener('click', (e) => {
        e.preventDefault();
        tempPause(2200);
        direction = 1;
        nav.scrollBy({ left: 160, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
      });
    }

    nav.addEventListener('pointerdown', () => {
      paused = true;
      if (pauseTimer) clearTimeout(pauseTimer);
    }, { passive: true });

    window.addEventListener('pointerup', () => {
      if (paused) tempPause(1800);
    }, { passive: true });

    window.addEventListener('pointercancel', () => {
      if (paused) tempPause(1800);
    }, { passive: true });

    nav.addEventListener('scroll', syncArrows, { passive: true });

    function tick(time) {
      if (!lastTime) lastTime = time;
      const delta = Math.min((time - lastTime) / 1000, 0.1);
      lastTime = time;

      if (!paused && mobileNavQuery.matches && !reducedMotion.matches) {
        const maxScroll = nav.scrollWidth - nav.clientWidth;
        if (maxScroll > 6) {
          if (time >= endCooldown) {
            accum += speed * delta * direction;
            if (Math.abs(accum) >= 1) {
              const step = Math.trunc(accum);
              accum -= step;
              nav.scrollLeft += step;

              if (direction === 1 && nav.scrollLeft >= maxScroll - 1) {
                direction = -1;
                endCooldown = time + 1400;
                accum = 0;
              } else if (direction === -1 && nav.scrollLeft <= 1) {
                direction = 1;
                endCooldown = time + 1400;
                accum = 0;
              }
            }
          }
        }
      }
      syncArrows();
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    syncArrows();
  }

  function initCarousel(container) {
    if (initializedCarousels.has(container)) return;
    const track = container.querySelector('[data-carousel-track]');
    const controls = container.querySelector('[data-carousel-controls]');
    if (!track || !controls) return;
    initializedCarousels.add(container);
    const items = Array.from(track.children);
    const previous = controls.querySelector('[data-carousel-step="-1"]');
    const next = controls.querySelector('[data-carousel-step="1"]');
    const dots = controls.querySelector('[data-carousel-dots]');
    const indicators = [];
    const offset = index => items[index].offsetLeft - items[0].offsetLeft;

    function move(index) {
      track.scrollTo({left: offset(Math.max(0, Math.min(items.length - 1, index))), behavior: reducedMotion.matches ? 'auto' : 'smooth'});
    }

    function activeItem() {
      return items.reduce((closest, item, index) => Math.abs(offset(index) - track.scrollLeft) < Math.abs(offset(closest) - track.scrollLeft) ? index : closest, 0);
    }

    function sync() {
      const max = track.scrollWidth - track.clientWidth;
      controls.hidden = max < 2;
      previous.disabled = track.scrollLeft < 2;
      next.disabled = track.scrollLeft >= max - 2;
      if (dots && items.length) {
        const active = activeItem();
        indicators.forEach((button, index) => {
          if (index === active) button.setAttribute('aria-current', 'true');
          else button.removeAttribute('aria-current');
        });
      }
    }

    if (!items.length) return;
    if (dots) items.forEach((item, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', 'Ir a la diapositiva ' + (index + 1));
      button.setAttribute('aria-controls', track.id);
      button.addEventListener('click', () => move(index));
      indicators.push(button);
      dots.append(button);
    });
    previous.addEventListener('click', () => move(activeItem() - 1));
    next.addEventListener('click', () => move(activeItem() + 1));
    track.addEventListener('scroll', sync, {passive: true});
    new ResizeObserver(sync).observe(track);
    sync();
  }

  function init() {
    document.querySelectorAll('[data-interface-product-add], [data-interface-favorites]').forEach(button => { button.hidden = false; });
    document.querySelectorAll('[data-interface-card-add]').forEach(setCardAction);
    document.querySelectorAll('[data-carousel]').forEach(initCarousel);
    document.querySelectorAll('.navigation-shell').forEach(initMobileCategoryNav);
    document.querySelectorAll('[data-footer-disclosure]').forEach(details => {
      if (!initializedFooters.has(details)) {
        details.open = !footerMobile.matches || Boolean(details.querySelector('.decokasa-book-access'));
        initializedFooters.add(details);
      }
    });
    renderCart();
    loadFavorites();
    refreshFavorites();
  }

  function applyCartQuantity() {
    const query = new URLSearchParams(location.search);
    const units = query.get('unidades');
    const page = document.querySelector('[data-product-page]');
    const selected = page?.querySelector('[name=variant_id] option:checked');
    const quantity = page?.querySelector('[data-product-quantity]');
    if (!quantity || selected?.value !== query.get('variant') || !validUnits(units)) return;
    quantity.value = units;
    quantity.dispatchEvent(new Event('input', {bubbles: true}));
  }

  document.addEventListener('click', event => {
    if (event.defaultPrevented || !event.target.closest) return;
    const promoToggle = event.target.closest('[data-promo-toggle]');
    if (promoToggle) {
      const bar = promoToggle.closest('.interface-promo');
      if (!bar) return;
      const paused = bar.dataset.promoPaused === 'true';
      bar.dataset.promoPaused = paused ? 'false' : 'true';
      promoToggle.textContent = paused ? '❚❚' : '▶';
      promoToggle.setAttribute('aria-label', paused ? 'Pausar texto en movimiento' : 'Reanudar texto en movimiento');
      return;
    }
    const favorite = event.target.closest('[data-interface-favorite]');
    if (favorite) {
      const {interfaceFavorite: handle, favoriteTitle: title, favoriteUrl: url} = favorite.dataset;
      if (localUrl(url)) toggleFavorite({handle, title: title || handle, url});
      return;
    }
    if (event.target.closest('[data-interface-favorites]')) {
      document.querySelector('[data-interface-favorites-dialog]')?.showModal();
      return;
    }
    if (event.target.closest('[data-cart-restore]')) {
      queueCart(async () => {
        const items = shopifyLines(readLocal(backupKey()) || []);
        await syncCart();
        if (items.length && !liveCart.item_count) {
          await cartRequest('add', {items});
          liveCart = await cartRequest();
          cartMessage('Carrito recuperado.');
        }
        saveCartBackup();
      }, {refreshOnError: true});
      return;
    }
    const openCart = event.target.closest('[data-interface-cart]');
    const modified = event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
    if (openCart && !modified && cartDialog()?.showModal) {
      event.preventDefault();
      openCartDrawer();
      return;
    }
    const cardAction = event.target.closest('[data-interface-card-add][data-available="true"]');
    if (cardAction && !modified) {
      event.preventDefault();
      const card = cardAction.closest('[data-interface-title]');
      const color = card.querySelector('[data-card-color][aria-current="true"]')?.dataset.colorName;
      addToCart({title: card.dataset.interfaceTitle + (color ? ' · ' + color : ''), url: cardAction.href, variant: cardAction.dataset.variant, units: 1});
      return;
    }
    const productAction = event.target.closest('[data-interface-product-add]');
    if (!productAction) return;
    const page = productAction.closest('[data-product-page]');
    const quantity = page.querySelector('[data-product-quantity]');
    const invalid = page.querySelector('[data-calc-result].error');
    if (invalid) { invalid.setAttribute('tabindex','-1'); invalid.focus(); return; }
    if (page.getAttribute('aria-busy') !== 'true' && quantity.reportValidity()) addProduct(page, Number(quantity.value));
  });

  function openCartDrawer() {
    if (!openCart() || isPreview()) return;
    cartMessage('Cargando carrito…');
    queueCart(async () => {
      cartMessage('');
      await syncCart();
      if (!accountId() || readLocal(backupKey()) === null) saveCartBackup();
    });
  }

  document.addEventListener('change', event => {
    const remember = event.target;
    if (!remember.matches?.('[data-cart-remember]')) return;
    const checked = remember.checked;
    if (!writeLocal(rememberKey, checked ? [] : null)) {
      remember.checked = !checked;
      cartMessage('El navegador no pudo guardar esta preferencia.');
      return;
    }
    if (checked) {
      queueCart(async () => {
        await syncCart();
        saveCartBackup(true);
        cartMessage('Tu carrito se recordará en este navegador.');
      });
    } else {
      cartMessage('Se eliminó el respaldo del carrito en este navegador.');
      renderCart();
    }
  });

  document.addEventListener('decokasa:card-variant', event => {
    const action = event.target.querySelector('[data-interface-card-add]');
    if (!action) return;
    action.dataset.available = event.detail.colorCart;
    action.dataset.variant = event.detail.colorVariant;
    setCardAction(action);
  });
  document.addEventListener('shopify:section:load', init);
  window.addEventListener('storage', event => {
    if (event.key === favoritesKey || event.key === null) {
      favorites = readFavorites(favoritesKey);
      refreshFavorites();
    }
    if (isPreview() && (event.key === previewKey || event.key === null)) {
      preview = readPreview();
      renderCart();
    }
    if (event.key === backupKey() || event.key === null) renderCart();
  });
  footerMobile.addEventListener('change', () => {
    document.querySelectorAll('[data-footer-disclosure]').forEach(details => {
      details.open = !footerMobile.matches || Boolean(details.querySelector('.decokasa-book-access'));
    });
  });
  document.addEventListener('DOMContentLoaded', () => {
    init();
    // Keep links with an explicit quantity usable without adding items twice.
    setTimeout(applyCartQuantity, 0);
  });
})();
