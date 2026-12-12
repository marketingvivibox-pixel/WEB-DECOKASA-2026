(function (root) {
  'use strict';
  const cents = n => Number.isSafeInteger(n) && n >= 0;
  const units = n => Number.isSafeInteger(n) && n > 0;
  function check(ok, message) { if (!ok) throw new Error(message); }
  function pointKey(point) {
    check(Array.isArray(point) && point.length === 2 && point.every(Number.isFinite)
      && Math.abs(point[0]) <= 180 && Math.abs(point[1]) <= 90, 'Marca el punto de entrega en el mapa.');
    return point.map(n => n.toFixed(6)).join(',');
  }

  // Se incluyen los bordes exteriores y los de los huecos. Un límite compartido
  // por dos distritos requiere que el cliente ajuste el marcador.
  function ringLocation(ring, [x,y]) {
    let inside = false;
    for (let i=1; i<ring.length; i++) {
      const [a,b] = ring[i-1], [c,d] = ring[i];
      const cross = (x-a)*(d-b) - (y-b)*(c-a);
      if (Math.abs(cross) <= 1e-14 * Math.hypot(c-a,d-b)
          && x >= Math.min(a,c) && x <= Math.max(a,c) && y >= Math.min(b,d) && y <= Math.max(b,d)) return 0;
      if ((b>y) !== (d>y) && ((d>b) === (cross<0))) inside = !inside;
    }
    return inside ? 1 : -1;
  }
  function contains(feature, point) {
    const [x,y] = point;
    const [west,south,east,north] = feature.bbox;
    if (x<west || x>east || y<south || y>north) return false;
    const {type, coordinates} = feature.geometry;
    return (type === 'Polygon' ? [coordinates] : coordinates).some(polygon => {
      const outside = ringLocation(polygon[0], point);
      if (outside !== 1) return outside === 0;
      return !polygon.slice(1).some(hole => ringLocation(hole, point) === 1);
    });
  }

  function quote(snapshot, point) {
    pointKey(point);
    const matches = snapshot.features.filter(area => contains(area, point));
    if (!matches.length) return {status:'outside',cents:null};
    const ids = matches.map(area => area.properties.id);
    const zones = snapshot.zones.filter(zone => ids.includes(zone.district) && contains(zone.area, point));
    const blocked = zones.find(zone => zone.status === 'blocked');
    if (blocked) return {status:'blocked',cents:null};
    if (matches.length !== 1) return {status:'border',cents:null};
    const {id, name, province} = matches[0].properties;
    const base = snapshot.bases[id];
    const rate = base.status === 'blocked' ? base : zones[0] || base;
    const ready = rate.status === 'enabled' && cents(rate.cents);
    return {district:name, province, status:ready ? 'enabled' : rate.status === 'blocked' ? 'blocked' : 'pending',
      cents:ready ? rate.cents : null};
  }

  function amounts(products, delivery, smallOrderEligible = true) {
    check(cents(delivery), 'Falta confirmar el costo del delivery.');
    if (products === null) return {products:null,delivery,total:null,advance:null,balance:null};
    check(cents(products) && cents(products + delivery), 'Revisa el importe de los productos.');
    const total = products + delivery;
    if (products <= 50000 && !smallOrderEligible) return {products,delivery,total,advance:null,balance:null};
    const minimum = products > 50000 ? Math.round(products / 10) : 1000;
    const advance = Math.min(total, Math.max(minimum, delivery));
    return {products,delivery,total,advance,balance:total-advance};
  }
  function distribute(items, destinations) {
    check(items.length > 0 && items.every(item => units(item.quantity)), 'Revisa las cantidades del pedido.');
    check(destinations.length > 0, 'Agrega una dirección de entrega.');
    const left = items.map(item => item.quantity);
    const seen = new Set();
    for (const [i,stop] of destinations.entries()) {
      const key = pointKey(stop.point);
      check(!seen.has(key), 'Dos entregas tienen el mismo punto. Corrige el mapa o reúne las cantidades.');
      seen.add(key);
      check(Array.isArray(stop.quantities) && stop.quantities.length === items.length
        && stop.quantities.every(cents), 'Usa cantidades enteras desde cero.');
      check(stop.quantities.some(units), 'Asigna productos a la entrega ' + (i+1) + '.');
      stop.quantities.forEach((n,j) => { left[j] -= n; });
    }
    const missing = left.findIndex(n => n !== 0);
    check(missing < 0, missing < 0 ? '' : (left[missing]>0 ? 'Falta asignar ' : 'Asignaste de más ')
      + Math.abs(left[missing]) + ' de ' + items[missing].title + '.');
  }
  // El receptor de pagos debe aportar las líneas ya verificadas en Shopify.
  // Nunca se aceptan tarifas, totales o adelantos enviados por el navegador.
  function calculate(snapshot, items, destinations) {
    distribute(items, destinations);
    const stops = destinations.map(({point, quantities}, i) => {
      const rate = quote(snapshot,point);
      check(rate.status === 'enabled', 'Revisa la cobertura y la tarifa de la entrega ' + (i+1) + '.');
      return {point,quantities,...rate};
    });
    const products = items.some(item => item.price_cents === null) ? null : items.reduce((sum,item) => {
      check(cents(item.price_cents), 'Precio de producto inválido.');
      return sum + item.quantity * item.price_cents;
    }, 0);
    return {revision:snapshot.revision,stops,...amounts(products,stops.reduce((sum,s) => sum+s.cents,0))};
  }
  // El tarifario del tema se guarda en la configuración de Shopify. Una tarifa
  // pendiente permite una simulación asistida, nunca un cobro o envío gratuito.
  function themeRates(features,raw='') {
    check(features.length===50 && new Set(features.map(f=>f.properties.id)).size===50,'Mapa incompleto.');
    const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/\s+/g,' ');
    const ids=new Map(features.map(f=>[norm(f.properties.name),f.properties.id]));
    const bases=Object.fromEntries(features.map(f=>[f.properties.id,{status:'pending',cents:null}]));
    let zones=[], revision=0;
    const invalid='Revisa el tarifario de Lima y Callao.';
    const rate=(r,base)=>{
      if (r?.status==='blocked' || (base && r?.status==='pending')) return {status:r.status,cents:null};
      check(r?.status==='enabled' && cents(r.cents) && r.cents<=9999999,invalid);
      return {status:'enabled',cents:r.cents};
    };
    const source=raw.trim();
    if (source.startsWith('{')) {
      const data=JSON.parse(source);
      check(data.version===1 && data.bases && Array.isArray(data.zones) && data.zones.length<=500,invalid);
      if (data.revision !== undefined) {
        check(cents(data.revision),invalid);
        revision=data.revision;
      }
      for (const id of ids.values()) bases[id]=rate(data.bases[id],true);
      zones=data.zones.map(z=>{
        const ps=z.points;
        check(units(z.district) && bases[z.district] && Array.isArray(ps) && ps.length>=3 && ps.length<=600,invalid);
        const bbox=[Infinity,Infinity,-Infinity,-Infinity];
        const unique=new Set();
        for (const p of ps) {
          unique.add(pointKey(p));
          const [x,y]=p;
          check(x>-79 && x< -75 && y>-14 && y< -10,invalid);
          bbox[0]=Math.min(bbox[0],x);bbox[1]=Math.min(bbox[1],y);
          bbox[2]=Math.max(bbox[2],x);bbox[3]=Math.max(bbox[3],y);
        }
        check(unique.size===ps.length,invalid);
        // quote() filtra por distrito antes de evaluar el sector.
        return {district:z.district,...rate(z,false),area:{bbox,geometry:{type:'Polygon',coordinates:[[...ps,ps[0]]]}}};
      });
    } else {
      const seen=new Set();
      for (const line of source.split(/\r?\n/)) {
        if (!line.trim()) continue;
        const pair=line.split('=');
        const id=ids.get(norm(pair[0])), cost=pair[1]?.trim();
        check(pair.length===2 && id && !seen.has(id) && /^(?:x|\d{1,5}(?:[.,]\d{1,2})?)$/i.test(cost),invalid);
        seen.add(id);
        bases[id]=/^x$/i.test(cost) ? {status:'blocked',cents:null} : rate({status:'enabled',cents:Math.round(Number(cost.replace(',','.'))*100)},true);
      }
    }
    return {features,bases,zones,revision,theme:true};
  }
  function estimate(snapshot,items,destinations) {
    if (snapshot.theme) {
      distribute(items,destinations);
      const stops=destinations.map(({point,quantities})=>({point,quantities,...quote(snapshot,point)}));
      if (stops.some(s=>s.status==='pending') && stops.every(s=>['pending','enabled'].includes(s.status))) {
        return {revision:snapshot.revision,stops,assisted:true,products:null,delivery:null,total:null,advance:null,balance:null};
      }
    }
    return calculate(snapshot,items,destinations);
  }
  const api = {quote,calculate,amounts,distribute,themeRates,estimate};
  if (typeof module !== 'undefined' && module.exports) module.exports=api;
  if (root) root.DecokasaDeliveryCore=api;
})(typeof window === 'undefined' ? null : window);
