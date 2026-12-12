(function () {
  'use strict';
  if (window.DecokasaDelivery) return;
  const core = window.DecokasaDeliveryCore;
  const money = cents => 'S/ ' + (cents/100).toFixed(2);
  const warnings = {
    outside:'Fuera de Lima Metropolitana y Callao. Verifica el punto de entrega.',
    border:'Estás en un límite entre distritos. Mueve el pin a la entrada del inmueble.',
    blocked:'Esta zona está fuera de cobertura. Elige otro punto.',
    pending:'Delivery por cotizar con un asesor.'
  };
  let library;
  function getMap(config) {
    if (library) return library;
    library = new Promise((resolve,reject) => {
      const style = document.createElement('link');
      const script = document.createElement('script');
      style.rel = 'stylesheet';
      style.href = config.mapCss;
      script.src = config.mapJs;
      const failed = () => { library = null; reject(Error('No se pudo cargar el mapa.')); };
      script.onerror = style.onerror = failed;
      style.onload = () => document.head.append(script);
      script.onload = () => window.L ? resolve(window.L.noConflict()) : failed();
      document.head.append(style);
    });
    return library;
  }
  let districts;
  async function coverage(config) {
    const base=config.service;
    if (!base) {
      if (!districts) districts=Promise.all([config.limaOne,config.limaTwo,config.limaThree].map(async src=>{
        const response=await fetch(src,{credentials:'omit',signal:AbortSignal.timeout(15000)});
        if (!response.ok) throw Error('Cartografía no disponible.');
        return (await response.json()).features;
      })).then(parts=>parts.flat()).catch(e=>{districts=null;throw e;});
      return core.themeRates(await districts,config.tariffs || '');
    }
    const url = new URL(base);
    const local = ['127.0.0.1','localhost'].includes(url.hostname) && url.origin === location.origin;
    if ((!local && url.protocol!=='https:') || url.username || url.password || url.pathname!=='/' || url.search || url.hash)
      throw Error('Revisa la configuración del servicio.');
    const response = await fetch(url.origin+'/v1/coverage',{
      credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)
    });
    if (!response.ok) throw Error('Tarifario no disponible.');
    const data = await response.json();
    if (!Number.isSafeInteger(data.revision) || data.features?.length!==50 || !data.bases || !Array.isArray(data.zones))
      throw Error('Tarifario incompleto.');
    return data;
  }

  function requestItems(form) {
    const items = form.decokasaRequestItems?.();
    if (Array.isArray(items)) return items.map(line => ({
      key:String(line.key || line.shopify_variant_id || line.variant_id || line.sku),
      title:line.title,quantity:line.quantity,sku:line.sku || '',
      price_cents:line.price_cents > 0 ? line.price_cents : null
    }));
    const option = form.querySelector('[name=variant_id]')?.selectedOptions?.[0];
    const quantity = Number(form.querySelector('[name=quantity]')?.value);
    const pricing = window.DecokasaFloorPricing;
    const base = Number(option?.dataset.price);
    const pending = form.closest('[data-price-pending="true"]') || !(base>0);
    const variant = option?.textContent.trim();
    return [{key:String(option?.value || ''),sku:option?.dataset.sku || '',
      title:[form.dataset.productTitle,variant!=='Default Title' && variant].filter(Boolean).join(' · '),
      quantity,price_cents:pending ? null : pricing ? pricing.unitPrice(quantity,base,pricing.read(form)) : base}];
  }

  function districtSearch(picker) {
    const root = picker.closest('[data-district-picker]');
    const widget = root?.querySelector?.('[data-district-widget]');
    if (!widget) return;
    const input = widget.querySelector('input');
    const list = widget.querySelector('ul');
    const empty = widget.querySelector('[data-district-empty]');
    const fold = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
    const options = [...picker.options];
    let active = -1;
    function close() {
      list.hidden = empty.hidden = true;
      input.setAttribute('aria-expanded','false');
      input.removeAttribute('aria-activedescendant');
      input.value = picker.value ? picker.selectedOptions[0].text : '';
      active = -1;
    }
    function render(query) {
      const term = fold(query);
      const matches = options.filter(option => !term || option.value && fold(option.text).includes(term));
      list.replaceChildren(...matches.map(option => {
        const item = document.createElement('li');
        item.id = list.id + '-' + (option.value || 'all');
        item.dataset.value = option.value;
        item.setAttribute('role','option');
        item.setAttribute('aria-selected',String(option.value === picker.value));
        item.textContent = option.text;
        return item;
      }));
      list.hidden = false;
      empty.hidden = matches.length > 0;
      input.setAttribute('aria-expanded','true');
      input.removeAttribute('aria-activedescendant');
      active = -1;
    }
    function choose(item) {
      if (!item) return;
      picker.value = item.dataset.value;
      picker.dispatchEvent(new Event('change',{bubbles:true}));
      close();
      input.blur();
    }
    input.addEventListener('focus',() => { input.select(); render(''); });
    input.addEventListener('input',() => render(input.value));
    input.addEventListener('blur',close);
    input.addEventListener('keydown',event => {
      if (event.isComposing) return;
      if (event.key === 'Escape' && !list.hidden) {
        event.preventDefault(); event.stopPropagation(); close(); return;
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        if (!list.hidden) choose(list.children[active] || (list.children.length === 1 ? list.firstElementChild : null));
        else render(input.value);
        return;
      }
      if (!['ArrowDown','ArrowUp'].includes(event.key)) return;
      event.preventDefault();
      if (list.hidden) render('');
      const items = [...list.children];
      if (!items.length) return;
      active = event.key === 'ArrowDown' ? Math.min(active+1,items.length-1) : (active < 0 ? items.length-1 : Math.max(0,active-1));
      items.forEach((item,i) => item.classList.toggle('is-active',i===active));
      input.setAttribute('aria-activedescendant',items[active].id);
      items[active].scrollIntoView({block:'nearest'});
    });
    list.addEventListener('mousedown',event => event.preventDefault());
    list.addEventListener('click',event => choose(event.target.closest('[role="option"]')));
    root.querySelector('[data-district-native]').hidden = true;
    widget.hidden = false;
    return {close,focus:() => input.focus()};
  }

  function mount(form) {
    const find = selector => form.querySelector(selector);
    const container = find('[data-dk-delivery]');
    if (!container || form.decokasaDelivery || !core) return form.decokasaDelivery;
    const config = container.dataset;
    const region = find('[data-region]');
    const panel = find('[data-delivery-panel]');
    const split = find('[data-delivery-split]');
    const error = find('[data-delivery-error]');
    const retry = find('[data-retry]');
    const total = find('[data-delivery-total]');
    const quote = find('[data-quote]');
    const picker = find('[data-district-search]');
    const add = find('[data-add-stop]');
    const confirm = find('[data-confirm-stop]');
    const plan = find('[name=delivery_plan]');
    const address = find('[data-delivery-address]');
    const fields = [...address.querySelectorAll('input')];
    const manual = () => region.value==='other' || region.value==='assisted';
    const field = name => find('[name='+name+']');
    const empty = () => ({point:null,quantities:items.map(()=>0),address:{}});
    const getAddress = () => Object.fromEntries(fields.map(f=>[f.name,f.value.trim()]));
    const setAddress = saved => fields.forEach(f=>{f.value=saved[f.name] || '';});
    const current = () => stops[active];
    let map, L, marker, outline, snapshot, search, loading=false, checking=false;
    let active=0, stops=[], items=[], other={}, signature, receipt, verified;
    function alertUser(message,focus=true) {
      error.textContent=message; error.hidden=false;
      if (focus) error.focus();
    }
    function invalidate() {
      receipt=null; verified=null; plan.disabled=true; plan.value='';
      error.hidden=true;
      const previous=find('[data-request-status]');
      if (previous) previous.hidden=true;
    }
    function syncItems() {
      const incoming=requestItems(form);
      const fingerprint=JSON.stringify(incoming);
      if (fingerprint===signature) return false;
      const changed=signature!==undefined;
      items=incoming; signature=fingerprint;
      if (!stops.length) stops.push(empty());
      stops.forEach((s,i)=>{s.quantities=items.map(item=>i===0 ? item.quantity : 0);});
      active=0; invalidate(); confirm.hidden=true;
      if (changed && stops.length>1) alertUser('Cambió el pedido. Revisa la distribución, las cantidades volvieron a la primera entrega.',false);
      return changed;
    }
    function updateGeo() {
      const point=current().point;
      const rate=point && snapshot ? core.quote(snapshot,point) : null;
      if (!manual()) {
        field('district').value=rate?.district || '';
        field('province').value=rate?.province || '';
        field('department').value=rate?.province || '';
      }
      if (!snapshot) return;
      quote.classList.toggle('dk-warning',Boolean(rate && rate.status!=='enabled' && rate.status!=='pending'));
      const agency = find('[data-agency-fallback]');
      if (agency && form.decokasaCartPricing) {
        agency.hidden = !rate || !['blocked','outside'].includes(rate.status);
        if (!agency.hidden) {
          const {subtotal} = form.decokasaCartPricing();
          const products = subtotal === null ? 'Productos por confirmar' : 'Productos a pagar antes del despacho · ' + money(subtotal);
          find('[data-agency-products]').textContent = products;
          const regionPicker=find('[data-agency-region]');
          const pointId=point.join(',');
          if (regionPicker.dataset.point !== pointId) {
            regionPicker.value=rate.province === 'Callao' ? 'PE-CAL' : 'PE-LMA';
            regionPicker.dataset.point=pointId;
          }
          quote.textContent = 'Este punto está fuera de la cobertura de reparto a domicilio.';
          return;
        }
      }
      quote.textContent=!rate ? 'Falta marcar la ubicación.' : warnings[rate.status] ||
        rate.district+' · Delivery '+money(rate.cents);
    }
    function cartAmounts(result) {
      if (!form.decokasaCartPricing || result.delivery === null) return result;
      const {subtotal,smallOrderEligible} = form.decokasaCartPricing();
      return {...result,...core.amounts(subtotal,result.delivery,smallOrderEligible)};
    }
    function totals() {
      if (!snapshot || manual()) {total.textContent='';form.decokasaShowQuote?.(null);return;}
      let paymentQuote = null;
      const rates=stops.map(s=>s.point && core.quote(snapshot,s.point));
      const labels=rates.map((r,i)=>'Entrega '+(i+1)+' · '+(r?.district || 'Ubicación pendiente')+' · '+
        (r?.status==='enabled' ? money(r.cents) : 'Sin cotización'));
      const activeAgency = form.decokasaCartPricing && ['outside','blocked'].includes(rates[active]?.status);
      if (activeAgency) {
        total.textContent='';
        form.decokasaShowQuote?.(null);
        return;
      }
      if (rates.some(r=>r?.status==='pending')) labels.push('Delivery total por cotizar con un asesor.');
      if (rates.every(r=>r?.status==='enabled')) {
        try {
          const result=cartAmounts(core.calculate(snapshot,items,stops));
          labels.push('Delivery total '+money(result.delivery));
          labels.push(result.total===null ? 'Productos por confirmar' : 'Total con delivery '+money(result.total));
          if (form.decokasaShowQuote && result.total !== null) paymentQuote = result;
          else if (form.decokasaCartPricing && result.total !== null) {
            if (result.advance === null) labels.push('Contraentrega por coordinar con un asesor.');
            else labels.push('Adelanto para contraentrega '+money(result.advance), 'Saldo al recibir '+money(result.balance));
          }
        } catch (e) { labels.push(e.message); }
      }
      total.textContent=labels.join('\n');
      form.decokasaShowQuote?.(paymentQuote);
    }
    function pin(point) {
      invalidate();
      current().point=point;
      if (picker.value && outline) {
        picker.value='';search?.close();outline.remove();outline=null;
      }
      const position=[point[1],point[0]];
      if (!marker) {
        const icon=L.divIcon({className:'dk-map-pin',iconSize:[24,24],iconAnchor:[12,24]});
        marker=L.marker(position,{icon,draggable:true,title:'Punto de recepción',autoPan:true}).addTo(map);
        marker.on('dragend',()=>{const p=marker.getLatLng();pin([p.lng,p.lat]);});
      } else marker.setLatLng(position);
      updateGeo(); totals();
    }
    function openMap() {
      if (map) {map.invalidateSize();return;}
      const target=find('[data-delivery-map]');
      map=L.map(target,{scrollWheelZoom:false,minZoom:8,maxZoom:19,attributionControl:false,
        maxBounds:[[-13.2,-78.3],[-11,-75.3]]}).setView([-12.049,-77.04],11);
      L.control.attribution({prefix:false}).addTo(map);
      const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
        attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
        maxZoom:19
      });
      const notice=find('[data-map-warning]');
      tiles.on('tileerror',()=>{notice.hidden=false;notice.textContent='No se cargaron todas las calles. Verifica tu conexión antes de marcar.';});
      tiles.on('tileload',()=>{notice.hidden=true;});
      tiles.addTo(map);
      map.on('click',ev=>pin([ev.latlng.lng,ev.latlng.lat]));
      find('[data-map-center]').onclick=()=>{const p=map.getCenter();pin([p.lng,p.lat]);};
      for (const area of [...snapshot.features].sort((a,b)=>a.properties.name.localeCompare(b.properties.name,'es'))) {
        picker.add(new Option(area.properties.name,String(area.properties.id)));
      }
      search=districtSearch(picker);
      picker.onchange=()=>{
        outline?.remove();outline=null;
        const area=snapshot.features.find(f=>f.properties.id===Number(picker.value));
        if (!area) {map.setView([-12.049,-77.04],11);return;}
        if (search && current().point && core.quote(snapshot,current().point).district !== area.properties.name) {
          invalidate();
          current().point=null;
          marker?.remove();marker=null;
          updateGeo();totals();
        }
        outline=L.geoJSON(area,{interactive:false,weight:2,color:'#225eb2',fillOpacity:0.05}).addTo(map);
        map.fitBounds(outline.getBounds(),{padding:[12,12],maxZoom:15});
      };
      if (typeof ResizeObserver!=='undefined') {
        const observer=new ResizeObserver(()=>map.invalidateSize({pan:false}));
        observer.observe(target);
        form.closest('dialog')?.addEventListener('close',()=>{if (!form.isConnected) observer.disconnect();});
      }
    }
    async function loadMap() {
      if (manual()) return;
      if (loading) return;
      loading=true;retry.hidden=true;quote.textContent='Cargando el mapa y las tarifas…';
      try {
        const [library,data]=await Promise.all([getMap(config),coverage(config)]);
        L=library; snapshot=data;
        if (manual()) return;
        openMap();
        if (current().point && !marker) {
          pin(current().point);
          map.setView(marker.getLatLng(),15,{animate:false});
        }
        updateGeo();totals();
      } catch {
        snapshot=null;totals();
        const agency=find('[data-agency-fallback]');
        if (agency) agency.hidden=true;
        quote.textContent='No se pudo cargar el mapa o la tarifa. Reintenta o consulta el envío con un asesor.';
        retry.hidden=false;
      } finally {loading=false;}
    }
    function assignments() {
      const list=find('[data-assignments]');
      list.replaceChildren();
      if (stops.length<2) return;
      const title=document.createElement('strong');
      title.textContent='Productos para la entrega '+(active+1);
      list.append(title);
      items.forEach((item,j)=>{
        const label=document.createElement('label');
        const input=document.createElement('input');
        label.textContent=item.title+' · de '+item.quantity;
        input.type='number';input.inputMode='numeric';input.min='0';input.max=String(item.quantity);
        input.step='1';input.required=true;input.value=current().quantities[j] ?? '';
        input.oninput=()=>{
          invalidate();current().quantities[j]=input.value==='' ? null : Number(input.value);
          totals();
        };
        label.append(input);list.append(label);
      });
    }
    function select(index,focus=false) {
      invalidate();
      active=index;
      const tabs=find('[data-stop-tabs]');
      tabs.replaceChildren();
      stops.forEach((s,i)=>{
        const tab=document.createElement('button');
        tab.type='button';tab.textContent='Entrega '+(i+1);
        tab.setAttribute('aria-pressed',String(i===index));
        tab.onclick=()=>{remember();select(i,true);};
        tabs.append(tab);
      });
      tabs.hidden=stops.length===1;
      region.disabled=stops.length>1;
      find('[data-stop-title]').textContent='Entrega '+(index+1);
      find('[data-stop-remove]').hidden=stops.length===1;
      add.hidden=stops.length>=items.reduce((sum,item)=>sum+item.quantity,0);
      confirm.hidden=true;
      setAddress(current().address);
      picker.value='';search?.close();outline?.remove();outline=null;
      marker?.remove();marker=null;
      if (map && current().point) {
        pin(current().point);
        map.setView(marker.getLatLng(),Math.max(map.getZoom(),15),{animate:false});
      } else if (map) map.setView([-12.049,-77.04],11,{animate:false});
      assignments();updateGeo();totals();
      if(focus) (search || picker).focus();
    }
    function remember() {
      if (manual()) other=getAddress();
      else if (current()) current().address=getAddress();
    }
    function switchRegion() {
      panel.hidden=split.hidden=manual();
      for (const name of ['department','province','district']) field(name).readOnly=!manual();
      if (manual()) {setAddress(other);return;}
      select(active);loadMap();
    }
    function enter() {
      if (stops.length) remember();
      invalidate();
      if (!stops.length && !manual()) other=getAddress();
      syncItems();switchRegion();
    }
    add.onclick=()=>{confirm.hidden=false;add.hidden=true;find('[data-cancel-stop]').focus();};
    find('[data-cancel-stop]').onclick=()=>{confirm.hidden=true;add.hidden=false;add.focus();};
    find('[data-accept-stop]').onclick=()=>{
      if (confirm.hidden || stops.length>=items.reduce((sum,item)=>sum+item.quantity,0)) return;
      remember();invalidate();stops.push(empty());select(stops.length-1,true);
    };
    find('[data-stop-remove]').onclick=()=>{
      if (stops.length<=1 || !window.confirm('¿Quitar esta entrega? Sus productos volverán a la primera dirección disponible.')) return;
      invalidate();
      const removed=stops.splice(active,1)[0];
      stops[0].quantities=items.map((item,j)=>stops.length===1 ? item.quantity :
        (stops[0].quantities[j] || 0) + (removed.quantities[j] || 0));
      select(0,true);
    };
    region.onchange=()=>{
      if (manual()) current().address=getAddress(); else other=getAddress();
      invalidate();switchRegion();
    };
    address.addEventListener('input',()=>{remember();invalidate();});
    retry.onclick=()=>{invalidate();loadMap();};
    function checkLocal() {
      remember();
      if (signature!==JSON.stringify(requestItems(form))) {
        syncItems();select(0);throw Error('El pedido cambió. Revisa el reparto antes de continuar.');
      }
      if (!snapshot || loading) throw Error('Espera a que se carguen las tarifas o vuelve a intentarlo.');
      if (!confirm.hidden) throw Error('Confirma o cancela la nueva entrega.');
      for (const [i,stop] of stops.entries()) {
        const rate=stop.point && core.quote(snapshot,stop.point);
        if (rate?.status!=='enabled' && !(snapshot.theme && rate?.status==='pending')) {
          select(i);throw Error('Entrega '+(i+1)+'. '+(warnings[rate?.status] || 'Marca un punto en el mapa.'));
        }
        if (!stop.address.street_address?.trim()) {
          select(i);throw Error('Indica la calle y el número de la entrega '+(i+1)+'.');
        }
      }
      return cartAmounts(core.estimate(snapshot,items,stops));
    }
    async function refresh(fingerprint) {
      checking=true;
      const submit=find('[data-enable-form]');
      submit.disabled=true;submit.setAttribute('aria-busy','true');
      let allowed=false;
      try {
        const fresh=await coverage(config);
        if (manual() || !form.isConnected || panel.closest('[data-request-step]').hidden) return;
        remember();
        if (fingerprint!==JSON.stringify([requestItems(form),stops])) {
          alertUser('Revisa los cambios y vuelve a confirmar.');return;
        }
        if (fresh.revision!==snapshot.revision) {
          snapshot=fresh;invalidate();updateGeo();totals();
          alertUser('Se actualizó el tarifario. Revisa los importes y vuelve a confirmar.');return;
        }
        allowed=true;
      } catch {alertUser('No pudimos verificar las tarifas. Inténtalo de nuevo.');}
      finally {checking=false;submit.disabled=false;submit.removeAttribute('aria-busy');}
      if (allowed) {
        verified=fingerprint;
        try { form.requestSubmit(submit); } finally {verified=null;}
      }
    }
    function beforeSubmit() {
      if (checking) return false;
      if (manual()) {
        invalidate();
        const province=field('province').value.toLowerCase().trim().replace(/\s+/g,' ');
        if (region.value==='other' && /^(lima|callao)( |$)/.test(province)) {
          alertUser('Para Lima Metropolitana o Callao, selecciona la entrega con mapa.'); return false;
        }
        return true;
      }
      try {
        const result=checkLocal();
        const fingerprint=JSON.stringify([items,stops]);
        if (!snapshot.theme && verified!==fingerprint) {refresh(fingerprint);return false;}
        error.hidden=true;
        receipt={...result,items,stops:result.stops.map((s,i)=>({...s,address:stops[i].address}))};
        plan.value=JSON.stringify(receipt);plan.disabled=false;
        return true;
      } catch (e) {alertUser(e.message);return false;}
    }
    function summary() {
      if (!receipt || manual()) return null;
      const lines=[];
      receipt.stops.forEach((s,i)=>{
        lines.push('Entrega '+(i+1)+' · '+s.district+', '+s.province+' · '+(s.cents===null ? 'Por cotizar' : money(s.cents)));
        const a=s.address;
        lines.push([a.street_address,a.address_details,a.address_reference].filter(Boolean).join(' · '));
        s.quantities.forEach((n,j)=>{if(n)lines.push(n+' × '+receipt.items[j].title);});
      });
      if (receipt.assisted) {lines.push('Delivery y total pendientes de cotización.');return lines;}
      lines.push('Delivery total '+money(receipt.delivery),receipt.total===null ?
        'Total por confirmar' : 'Total con delivery '+money(receipt.total));
      return lines;
    }
    function restore(destinations) {
      syncItems();
      core.distribute(items,destinations);
      stops=destinations.map(s=>({point:[...s.point],quantities:[...s.quantities],address:{...s.address}}));
      select(0);
    }
    function agencyReceipt() {
      if (!snapshot || loading || manual() || !current()?.point || !form.decokasaCartPricing) return null;
      const point=current().point;
      const rate=core.quote(snapshot,point);
      const products=form.decokasaCartPricing().subtotal;
      if (!Number.isSafeInteger(products) || !['outside','blocked'].includes(rate.status)) return null;
      return {revision:snapshot.revision,items,products,delivery:0,total:products,advance:null,balance:0,
        stops:[{point:[...point],district:rate.district || '',address:getAddress(),quantities:items.map(i=>i.quantity),cents:0}]};
    }
    form.decokasaDelivery={enter,beforeSubmit,summary,restore,agencyReceipt};
    return form.decokasaDelivery;
  }
  window.DecokasaDelivery={mount,requestItems};
  document.querySelectorAll('[data-request-form][data-request-step="2"]').forEach(form=>mount(form)?.enter());
})();
