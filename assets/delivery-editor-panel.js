'use strict';
const ICONS={"map-pin":"<path d=\"M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0\" />\n  <circle cx=\"12\" cy=\"10\" r=\"3\" />","chevron-right":"<path d=\"m9 18 6-6-6-6\" />","search":"<path d=\"m21 21-4.34-4.34\" />\n  <circle cx=\"11\" cy=\"11\" r=\"8\" />","check":"<path d=\"M20 6 9 17l-5-5\" />","plus":"<path d=\"M5 12h14\" />\n  <path d=\"M12 5v14\" />","minus":"<path d=\"M5 12h14\" />","chevron-down":"<path d=\"m6 9 6 6 6-6\" />","chevron-up":"<path d=\"m18 15-6-6-6 6\" />","map-pin-check":"<path d=\"M19.43 12.935c.357-.967.57-1.955.57-2.935a8 8 0 0 0-16 0c0 4.993 5.539 10.193 7.399 11.799a1 1 0 0 0 1.202 0 32 32 0 0 0 .813-.728\" />\n  <circle cx=\"12\" cy=\"10\" r=\"3\" />\n  <path d=\"m16 18 2 2 4-4\" />","undo-2":"<path d=\"M9 14 4 9l5-5\" />\n  <path d=\"M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5 5.5 5.5 0 0 1-5.5 5.5H11\" />","crosshair":"<circle cx=\"12\" cy=\"12\" r=\"10\" />\n  <line x1=\"22\" x2=\"18\" y1=\"12\" y2=\"12\" />\n  <line x1=\"6\" x2=\"2\" y1=\"12\" y2=\"12\" />\n  <line x1=\"12\" x2=\"12\" y1=\"6\" y2=\"2\" />\n  <line x1=\"12\" x2=\"12\" y1=\"22\" y2=\"18\" />","map-pinned":"<path d=\"M18 8c0 3.613-3.869 7.429-5.393 8.795a1 1 0 0 1-1.214 0C9.87 15.429 6 11.613 6 8a6 6 0 0 1 12 0\" />\n  <path d=\"M4.474 15h-.197a1 1 0 0 0-.969.753l-1.097 4.35a1.5 1.5 0 0 0 1.444 1.898L20.344 22a1.5 1.5 0 0 0 1.446-1.897l-1.098-4.35a1 1 0 0 0-.969-.753h-.197\" />\n  <circle cx=\"12\" cy=\"8\" r=\"2\" />","x":"<path d=\"M18 6 6 18\" />\n  <path d=\"m6 6 12 12\" />","pencil-ruler":"<path d=\"M13 7 8.7 2.7a2.41 2.41 0 0 0-3.4 0L2.7 5.3a2.41 2.41 0 0 0 0 3.4L7 13\" />\n  <path d=\"m8 6 2-2\" />\n  <path d=\"m18 16 2-2\" />\n  <path d=\"m17 11 4.3 4.3c.94.94.94 2.46 0 3.4l-2.6 2.6c-.94.94-2.46.94-3.4 0L11 17\" />\n  <path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\" />\n  <path d=\"m15 5 4 4\" />","download":"<path d=\"M12 15V3\" />\n  <path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\" />\n  <path d=\"m7 10 5 5 5-5\" />","upload":"<path d=\"M12 3v12\" />\n  <path d=\"m17 8-5-5-5 5\" />\n  <path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\" />","layers":"<path d=\"M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z\" />\n  <path d=\"M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12\" />\n  <path d=\"M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17\" />","circle-check":"<circle cx=\"12\" cy=\"12\" r=\"10\" />\n  <path d=\"m16 9-5.5 5.5L8 12\" />","hard-drive":"<path d=\"M10 16h.01\" />\n  <path d=\"M2.212 11.577a2 2 0 0 0-.212.896V18a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5.527a2 2 0 0 0-.212-.896L18.55 5.11A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z\" />\n  <path d=\"M21.946 12.013H2.054\" />\n  <path d=\"M6 16h.01\" />","scan":"<path d=\"M3 7V5a2 2 0 0 1 2-2h2\" />\n  <path d=\"M17 3h2a2 2 0 0 1 2 2v2\" />\n  <path d=\"M21 17v2a2 2 0 0 1-2 2h-2\" />\n  <path d=\"M7 21H5a2 2 0 0 1-2-2v-2\" />","settings-2":"<path d=\"M14 17H5\" />\n  <path d=\"M19 7h-9\" />\n  <circle cx=\"17\" cy=\"17\" r=\"3\" />\n  <circle cx=\"7\" cy=\"7\" r=\"3\" />","mouse-pointer-2":"<path d=\"M13.97 15.76a3 3 0 0 1 1.8-1.8l5.71-2.08a1 1 0 0 0-.1-1.8l-17-7a1 1 0 0 0-1.3 1.3l7 17a1 1 0 0 0 1.86-.04z\" />","pencil":"<path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\" />\n  <path d=\"m15 5 4 4\" />","check-check":"<path d=\"M18 6 7 17l-5-5\" />\n  <path d=\"m22 10-7.5 7.5L13 16\" />","list":"<path d=\"M3 5h.01\" />\n  <path d=\"M3 12h.01\" />\n  <path d=\"M3 19h.01\" />\n  <path d=\"M8 5h13\" />\n  <path d=\"M8 12h13\" />\n  <path d=\"M8 19h13\" />","grip-vertical":"<circle cx=\"9\" cy=\"12\" r=\"1\" />\n  <circle cx=\"9\" cy=\"5\" r=\"1\" />\n  <circle cx=\"9\" cy=\"19\" r=\"1\" />\n  <circle cx=\"15\" cy=\"12\" r=\"1\" />\n  <circle cx=\"15\" cy=\"5\" r=\"1\" />\n  <circle cx=\"15\" cy=\"19\" r=\"1\" />","ban":"<circle cx=\"12\" cy=\"12\" r=\"10\" />\n  <path d=\"M4.929 4.929 19.07 19.071\" />","square-dashed-mouse-pointer":"<path d=\"M12.034 12.681a.498.498 0 0 1 .647-.647l9 3.5a.5.5 0 0 1-.033.943l-3.444 1.068a1 1 0 0 0-.66.66l-1.067 3.443a.5.5 0 0 1-.943.033z\" />\n  <path d=\"M5 3a2 2 0 0 0-2 2\" />\n  <path d=\"M19 3a2 2 0 0 1 2 2\" />\n  <path d=\"M5 21a2 2 0 0 1-2-2\" />\n  <path d=\"M9 3h1\" />\n  <path d=\"M9 21h2\" />\n  <path d=\"M14 3h1\" />\n  <path d=\"M3 9v1\" />\n  <path d=\"M21 9v2\" />\n  <path d=\"M3 14v1\" />","eye-off":"<path d=\"M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.8 10.8 0 0 1-1.444 2.49\" />\n  <path d=\"M14.084 14.158a3 3 0 0 1-4.242-4.242\" />\n  <path d=\"M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143\" />\n  <path d=\"m2 2 20 20\" />","locate-fixed":"<line x1=\"2\" x2=\"5\" y1=\"12\" y2=\"12\" />\n  <line x1=\"19\" x2=\"22\" y1=\"12\" y2=\"12\" />\n  <line x1=\"12\" x2=\"12\" y1=\"2\" y2=\"5\" />\n  <line x1=\"12\" x2=\"12\" y1=\"19\" y2=\"22\" />\n  <circle cx=\"12\" cy=\"12\" r=\"7\" />\n  <circle cx=\"12\" cy=\"12\" r=\"3\" />","map":"<path d=\"M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z\" />\n  <path d=\"M15 5.764v15\" />\n  <path d=\"M9 3.236v15\" />","eye":"<path d=\"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0\" />\n  <circle cx=\"12\" cy=\"12\" r=\"3\" />","navigation":"<path d=\"M10.03 15.76a3 3 0 0 0-1.8-1.8l-5.71-2.08a1 1 0 0 1 .1-1.8l17-7a1 1 0 0 1 1.3 1.3l-7 17a1 1 0 0 1-1.86-.04z\" />","info":"<circle cx=\"12\" cy=\"12\" r=\"10\" />\n  <path d=\"M12 16v-4\" />\n  <path d=\"M12 8h.01\" />","pentagon":"<path d=\"M10.83 2.38a2 2 0 0 1 2.34 0l8 5.74a2 2 0 0 1 .73 2.25l-3.04 9.26a2 2 0 0 1-1.9 1.37H7.04a2 2 0 0 1-1.9-1.37L2.1 10.37a2 2 0 0 1 .73-2.25z\" />","pencil-line":"<path d=\"M13 21h8\" />\n  <path d=\"m15 5 4 4\" />\n  <path d=\"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z\" />","zoom-in":"<circle cx=\"11\" cy=\"11\" r=\"8\" />\n  <line x1=\"21\" x2=\"16.65\" y1=\"21\" y2=\"16.65\" />\n  <line x1=\"11\" x2=\"11\" y1=\"8\" y2=\"14\" />\n  <line x1=\"8\" x2=\"14\" y1=\"11\" y2=\"11\" />","shield-off":"<path d=\"m2 2 20 20\" />\n  <path d=\"M5 5a1 1 0 0 0-1 1v7c0 5 3.5 7.5 7.67 8.94a1 1 0 0 0 .67.01c2.35-.82 4.48-1.97 5.9-3.71\" />\n  <path d=\"M9.309 3.652A12.3 12.3 0 0 0 11.24 2.28a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1v7a10 10 0 0 1-.08 1.264\" />","vector-square":"<path d=\"M17.055 4.533a24 24 0 0 0-10.11 0\" />\n  <path d=\"M19.467 17.055a24 24 0 0 0 0-10.11\" />\n  <path d=\"M4.533 6.945a24 24 0 0 0 0 10.11\" />\n  <path d=\"M6.945 19.467a24 24 0 0 0 10.11 0\" />\n  <circle cx=\"19\" cy=\"19\" r=\"2\" />\n  <circle cx=\"19\" cy=\"5\" r=\"2\" />\n  <circle cx=\"5\" cy=\"19\" r=\"2\" />\n  <circle cx=\"5\" cy=\"5\" r=\"2\" />","cloud-check":"<path d=\"m17 15-5.5 5.5L9 18\" />\n  <path d=\"M5.516 16.07A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 3.501 7.327\" />","refresh-cw":"<path d=\"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8\" />\n  <path d=\"M21 3v5h-5\" />\n  <path d=\"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16\" />\n  <path d=\"M8 16H3v5\" />","landmark":"<path d=\"M10 18v-7\" />\n  <path d=\"M11.119 2.205a2 2 0 0 1 1.762 0l7.84 3.846A.5.5 0 0 1 20.5 7h-17a.5.5 0 0 1-.22-.949z\" />\n  <path d=\"M14 18v-7\" />\n  <path d=\"M18 18v-7\" />\n  <path d=\"M3 22h18\" />\n  <path d=\"M6 18v-7\" />","save":"<path d=\"M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z\" />\n  <path d=\"M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7\" />\n  <path d=\"M7 3v4a1 1 0 0 0 1 1h7\" />","circle-dollar-sign":"<circle cx=\"12\" cy=\"12\" r=\"10\" />\n  <path d=\"M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8\" />\n  <path d=\"M12 18V6\" />","move":"<path d=\"M12 2v20\" />\n  <path d=\"m15 19-3 3-3-3\" />\n  <path d=\"m19 9 3 3-3 3\" />\n  <path d=\"M2 12h20\" />\n  <path d=\"m5 9-3 3 3 3\" />\n  <path d=\"m9 5 3-3 3 3\" />","expand":"<path d=\"m15 15 6 6\" />\n  <path d=\"m15 9 6-6\" />\n  <path d=\"M21 16v5h-5\" />\n  <path d=\"M21 8V3h-5\" />\n  <path d=\"M3 16v5h5\" />\n  <path d=\"m3 21 6-6\" />\n  <path d=\"M3 8V3h5\" />\n  <path d=\"M9 9 3 3\" />","eraser":"<path d=\"M21 21H8a2 2 0 0 1-1.42-.587l-3.994-3.999a2 2 0 0 1 0-2.828l10-10a2 2 0 0 1 2.829 0l5.999 6a2 2 0 0 1 0 2.828L12.834 21\" />\n  <path d=\"m5.082 11.09 8.828 8.828\" />","chevron-left":"<path d=\"m15 18-6-6 6-6\" />","route":"<path d=\"M9 5h8.5a1 1 0 0 1 0 7h-11a1 1 0 0 0 0 7H15\" />\n  <circle cx=\"18\" cy=\"19\" r=\"3\" />\n  <circle cx=\"6\" cy=\"5\" r=\"3\" />"};
const $=id=>document.getElementById(id);
const el=sel=>document.querySelector(sel);
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=(n,cls='')=>'<svg class="ic '+cls+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICONS[n]+'</svg>';
document.querySelectorAll('[data-i]').forEach(x=>x.outerHTML=icon(x.dataset.i));
const mini=(a,n,title,extra='')=>'<button type="button" class="iconbtn" data-act="'+a+'" title="'+title+'" aria-label="'+title+'" '+extra+'>'+icon(n)+'</button>';
const btn=(act,label,cls='secondary',ic='',attrs='')=>'<button type="button" class="'+cls+'" data-act="'+act+'" '+attrs+'>'+(ic?icon(ic):'')+label+'</button>';
const slim=()=>matchMedia('(max-width:830px)').matches;
let toastTimer;
function say(msg,error=false){
  clearTimeout(toastTimer);$('toast').hidden=false;$('toast').className=error?'error':'';$('toast').textContent=msg;
  toastTimer=setTimeout(()=>$('toast').hidden=true,error?5100:2900);
}
function modal(title,body,ok='',confirm=()=>{},danger=false){
  const d=$('dialog');
  d.innerHTML='<div class="line"><h2 id="dialogTitle">'+esc(title)+'</h2>'+mini('dismiss','x','Cerrar')+'</div>'+body+
    '<div class="fields">'+btn('dismiss',ok?'Cancelar':'Entendido',ok?'secondary':'solid')+(ok?btn('confirm',ok,danger?'danger':'solid'):'')+'</div>';
  d.querySelectorAll('[data-act=dismiss]').forEach(b=>b.onclick=()=>d.close());
  if(ok)d.querySelector('[data-act=confirm]').onclick=()=>{d.close();confirm()};
  d.showModal();
}
async function start(){
  const config=$('dkData').dataset;
  const features=await new Promise((resolve,reject)=>{
    function receive(event) {
      if(event.source!==window.parent || event.data?.type!=='dk-areas') return;
      window.removeEventListener('message',receive);
      if(Array.isArray(event.data.features)) resolve(event.data.features);
      else reject(Error('No se pudo cargar la cartografía del tema. Vuelve a abrir el editor.'));
    }
    window.addEventListener('message',receive);
    window.parent.postMessage({type:'dk-load-areas'},'*');
  });
  const raw=config.rates.trim();
  const theme=window.DecokasaDeliveryCore.themeRates(features,raw);
  const data={revision:0,model:raw.startsWith('{') ? JSON.parse(raw) : {version:1,bases:theme.bases,zones:[]}};
  const engine=motor(turf,features);
  const {districts,money,nameKey,ordered,quote,pack,validate}=engine;
  let state=validate(data.model),revision=data.revision,saving=false;
  let district=46,view='admin',screen='district',editing=null,draft=null,unsaved=false,draw=null,guide=null,handles=[],path=null,pin=null,xy=null;
  const panel=$('panel'),area=id=>districts.get(id),props=id=>area(id).properties,base=()=>state.bases[district];
  const rateClass=r=>r.status!=='enabled'?r.status:r.cents<=1000?'low':r.cents<=1500?'mid':r.cents<=2000?'high':'topfee';
  const label=r=>r.status==='blocked'?'Sin cobertura':r.status==='pending'?'Sin tarifa':money(r.cents);
  const colors={low:'#18b498',mid:'#448eeb',high:'#f6a52c',topfee:'#9868da',blocked:'#ed445a',pending:'#9aaebf'};
  const color=r=>colors[rateClass(r)];
  const byName=(a,b)=>a.name.localeCompare(b.name,'es');
  const zoneByUid=uid=>state.zones.find(z=>z.uid===uid);
  function localStatus(){
    $('local').innerHTML=icon('circle-check')+'Borrador · v'+revision;
    $('local').title='Copia el tarifario al editor y guarda el tema para aplicarlo.';
  }
  async function save(next,msg){
    if(saving)return false;
    saving=true;
    try{
      const clean=validate(next);
      document.querySelector('main').inert=true;
      document.querySelector('header').inert=true;
      $('local').textContent='Guardando…';
      window.parent.postMessage({type:'dk-rates',value:JSON.stringify(pack(clean))},'*');
      revision++;
      state=clean;unsaved=false;say('Borrador actualizado. Copia el tarifario y guárdalo en el tema.');return true;
    }catch(e){
      say(e instanceof TypeError||e.name==='TimeoutError'?'No se confirmó el guardado. Revisa la conexión y vuelve a abrir el panel.':e.message,true);
      return false;
    }finally{
      saving=false;localStatus();
      document.querySelector('main').inert=false;
      document.querySelector('header').inert=false;
    }
  }
  function withGuard(fn){
    if(!unsaved){fn();return}
    modal('¿Descartar cambios?','<p>Hay cambios sin guardar. Si continúas, volverás a la última versión guardada.</p>','Descartar',()=>{unsaved=false;fn()},true);
  }
  window.addEventListener('beforeunload',e=>{if(unsaved||saving){e.preventDefault();e.returnValue=''}});
  function closePop(){
    ['results','backup','layers'].forEach(id=>$(id).hidden=true);
    ['layers','more'].forEach(a=>el('[data-act='+a+']').setAttribute('aria-expanded','false'));
    $('search').value='';el('[data-act=closeSearch]').hidden=true;
  }
  localStatus();

  // El mapa base solo pide las calles visibles. Los límites y el cálculo vienen incluidos.
  const map=L.map('map',{zoomControl:false,preferCanvas:false,zoomSnap:.1,zoomDelta:1,zoomAnimation:false,fadeAnimation:false,markerZoomAnimation:false,maxZoom:19,minZoom:8,
    maxBounds:[[-13.15,-78.22],[-11.02,-75.36]],maxBoundsViscosity:.88,attributionControl:false});
  const allBounds=L.latLngBounds(features.map(f=>[[f.bbox[1],f.bbox[0]],[f.bbox[3],f.bbox[2]]]).flat());
  const fitHome=()=>map.setView(slim()?[-12.003,-77.006]:[-12.035,-77.023],Math.max(9.4,Math.min(12.5,Math.log2(Math.min(map.getSize().y/(slim() ? 0.265:.346),map.getSize().x/(slim() ? 0.32:.388))*360/256))),{animate:false});
  fitHome();
  L.control.attribution({prefix:false}).addTo(map).addAttribution('<a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a> · <a target="_blank" rel="noopener" href="https://github.com/joseluisq/peru-geojson-datasets">Distritos</a>');
  const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,keepBuffer:2,updateWhenIdle:true});
  let anyTile=false;
  tiles.on('tileload',()=>{anyTile=true;$('offline').hidden=true});
  tiles.on('tileerror',()=>{if(!anyTile&&$('streets').checked)$('offline').hidden=false});
  tiles.addTo(map);
  const districtsLayer=L.layerGroup().addTo(map),zonesLayer=L.layerGroup().addTo(map),labels=L.layerGroup().addTo(map);
  const svgRenderer=L.svg({padding:.42}).addTo(map);
  const svg=$('map').querySelector('.leaflet-overlay-pane svg');
  svg.insertAdjacentHTML('afterbegin','<defs><pattern id="striped" patternUnits="userSpaceOnUse" height="9" width="9" patternTransform="rotate(40)"><rect width="9" height="9" fill="#ffd3d9"/><path d="M0 0V9" stroke="#ed465b" stroke-width="4"/></pattern></defs>');
  const layers=new Map(),zonePaths=new Map();
  const outline=(r,isSelected=false,isZone=false)=>{
    const c=color(r),muted=screen==='sector'&&!isSelected&&isZone;
    return {fillColor:r.status==='blocked'?'url(#striped)':c,
      color:isSelected?'#102742':r.status==='blocked'?'#ce304a':isZone?c:'#ffffff',
      fillOpacity:r.status==='blocked' ? 0.81:muted ? 0.19:isZone ? 0.66:screen==='sector' ? 0.13:r.status==='pending' ? 0.17:(map.getZoom()>=14 ? 0.18:.40),
      weight:isSelected?3:isZone?2:1.65,opacity:1,lineJoin:'round',lineCap:'round',dashArray:r.status==='pending'&&!isSelected?'5 4':undefined};
  };
  const effective=z=>state.bases[z.district].status==='blocked'?state.bases[z.district]:z;
  const zoneStyle=z=>outline(effective(z),screen==='sector'&&z.uid===editing,true);
  const selectedId=()=>view==='test'?(xy?quote(state,xy).district:null):district;
  for(const f of features){
    const id=f.properties.id;
    // El archivo de origen usa MultiPolygon incluso para una sola superficie.
    const layer=L.polygon(L.GeoJSON.coordsToLatLngs(f.geometry.coordinates,2),{renderer:svgRenderer,pmIgnore:true,snapIgnore:true,interactive:true,smoothFactor:.35}).addTo(districtsLayer);
    layers.set(id,layer);
    layer.on('mouseover',()=>{if(view==='admin'&&screen!=='sector'&&id!==district)layer.setStyle({weight:2.2,color:'#5b728a'})});
    layer.on('mouseout',()=>layer.setStyle(outline(state.bases[id],id===selectedId())));
    layer.on('click',e=>{if(screen!=='sector'&&view==='admin'){L.DomEvent.stopPropagation(e);withGuard(()=>openDistrict(id))}});
  }
  const centerOf=(f)=>{
    const bb=f.bbox||turf.bbox(f),p=[(bb[0]+bb[2])/2,(bb[1]+bb[3])/2];
    return engine.contains(f,p)?p:turf.pointOnFeature(f).geometry.coordinates;
  };
  const anchors={34:[-77.035,-12.047],39:[-77.121,-12.025],46:[-76.977,-11.982],42:[-77.087,-12.005],32:[-76.978,-12.138],15:[-77.011,-11.856],26:[-77.014,-12.183],38:[-76.907,-12.036],43:[-76.872,-11.976],28:[-76.923,-12.175],30:[-77.030,-12.120],45:[-77.137,-11.894],27:[-76.963,-12.157],44:[-77.042,-11.933],8:[-77.097,-12.079],50:[-77.036,-12.098],7:[-76.864,-12.172]};
  const centers=new Map(features.map(f=>[f.properties.id,anchors[f.properties.id]&&engine.contains(f,anchors[f.properties.id])?anchors[f.properties.id]:centerOf(f)]));
  const important=[34,39,46,30,32,12,44,26,38,42,8,17,45,48,41,28,50,2,43,20,15,27,7,18,35,33,9,25,13,21,40,23,24,19,22,47,31];
  const priority=[...important,...[...districts.keys()].filter(i=>!important.includes(i))];
  function paintLabels(){
    labels.clearLayers();
    if(!$('names').checked||screen==='sector')return;
    const scale=map.getZoom(),size=map.getSize(),placed=[],focus=selectedId();
    const avoid=['.searchbar','.mapzoom','.layers','#legend','#tip'].map(s=>el(s)).filter(x=>x.offsetHeight).map(x=>{
      const b=x.getBoundingClientRect(),m=$('map').getBoundingClientRect();return [b.left-m.left-5,b.top-m.top-5,b.right-m.left+5,b.bottom-m.top+5];
    });
    if(pin&&xy){const p=map.latLngToContainerPoint([xy[1],xy[0]]);avoid.push([p.x-24,p.y-52,p.x+24,p.y+10])}
    function put(pt,name,rate,mode='',rateOnly=false){
      const ll=L.latLng(pt[1],pt[0]),p=map.latLngToContainerPoint(ll);
      let title=rateOnly?'':name;
      if(name.length>34)title=name.slice(0,32)+'…';
      const hasRate=!!mode||scale>=11.0;
      const width=Math.max(hasRate?(rate.status==='enabled'?62:106):0,Math.min(122,title.length*7.3))+ (mode?20:6);
      const height=(title?(title.length>15?32:16):0)+(mode==='sector'?26:((hasRate?23:0)+(mode?12:0)));
      const box=[p.x-width/2,p.y-height/2,p.x+width/2,p.y+height/2];
      if(box[0]<4||box[1]<4||box[2]>size.x-5||box[3]>size.y-16||[...placed,...avoid].some(r=>r[2]+4>box[0]&&r[0]-4<box[2]&&r[3]+4>box[1]&&r[1]-4<box[3]))return false;
      placed.push(box);
      const content='<div class="placard '+mode+' '+rateClass(rate)+'">'+(title?'<strong>'+esc(title)+'</strong>':'')+(hasRate?'<b>'+esc(label(rate))+'</b>':'')+'</div>';
      L.marker(ll,{icon:L.divIcon({className:'nameplate',iconAnchor:[0,0],iconSize:[0,0],html:content}),interactive:false,keyboard:false,pmIgnore:true,snapIgnore:true}).addTo(labels);return true;
    }
    const detailed=$('sectors').checked&&scale>=11.75;
    function putSector(z){
      const origin=centerOf(z.area),p=map.latLngToContainerPoint([origin[1],origin[0]]);
      for(const dy of [0,-12,12,-24,24]){
        const loc=map.containerPointToLatLng([p.x,p.y+dy]),pt=[loc.lng,loc.lat];
        if(engine.contains(z.area,pt)&&put(pt,z.name,effective(z),'sector'))break;
      }
    }
    if(detailed)for(const z of ordered(state,focus))putSector(z);
    for(const id of new Set([focus,...priority])){
      if(!id)continue;
      if(scale<10.8&&id!==focus&&!important.slice(0,30).includes(id))continue;
      const name=props(id).name;
      const display=scale<12.3?({34:'Lima',32:'Surco',43:'Lurigancho',42:'S. M. de Porres',27:'S. J. de Miraflores',28:'V. M. del Triunfo',46:'San Juan de Lurigancho'}[id]||name):name;
      if(id!==focus&&scale<11.45&&![...important.slice(0,22),13,21,19,23,24].includes(id))continue;
      put(centers.get(id),display,state.bases[id],id===focus?'selected':'');
    }
    if(detailed)for(const z of state.zones.filter(z=>z.district!==focus))putSector(z);
  }
  function styles(){
    const focus=selectedId();
    for(const [id,l] of layers)l.setStyle(outline(state.bases[id],id===focus));
    if(focus)layers.get(focus).bringToFront();
    for(const [uid,l] of zonePaths){const z=zoneByUid(uid);if(z)l.setStyle(zoneStyle(z)).bringToFront()}
    if(draw)draw.bringToFront();
    $('map').classList.toggle('detail',map.getZoom()>=13||screen==='sector');
    paintLabels();
  }
  function redraw(){
    zonesLayer.clearLayers();zonePaths.clear();
    if($('sectors').checked){
      const all=state.zones.slice().sort((a,b)=>Number(b.status==='blocked')-Number(a.status==='blocked')).reverse();
      for(const z of all){
        if(z.uid===editing)continue;
        const coords=L.GeoJSON.coordsToLatLngs(z.area.geometry.coordinates,z.area.geometry.type==='MultiPolygon'?2:1);
        const l=L.polygon(coords,{...zoneStyle(z),renderer:svgRenderer,smoothFactor:.35,pmIgnore:true,snapIgnore:true,interactive:screen!=='sector'&&view==='admin'}).addTo(zonesLayer);
        if(screen!=='sector'&&view==='admin'){
          l.bindTooltip(esc(z.name)+' · '+label(effective(z)),{sticky:true,opacity:1});
          l.on('click',e=>{L.DomEvent.stopPropagation(e);withGuard(()=>openSector(z.uid))});
        }
        zonePaths.set(z.uid,l);
      }
    }
    styles();
  }
  const fit=(bounds,limit=15)=>map.fitBounds(bounds,{paddingTopLeft:[slim()?20:64,slim()?60:86],paddingBottomRight:[slim()?45:80,slim()?26:55],maxZoom:limit,animate:false});
  function tip(s,ic='info'){
    $('tip').hidden=!s;$('tip').innerHTML=s?icon(ic)+esc(s):'';
  }
  function crumb(title,action='list',parent='Distritos'){
    return '<div class="crumb">'+btn(action,esc(parent),'',action==='list'?'list':'chevron-left')+icon('chevron-right')+'<span>'+esc(title)+'</span></div>';
  }
  const footer=()=>'<div class="foot">'+btn('info','Ayuda y fuentes','','info')+'<span class="badge demo">Administración</span></div>';
  const note=s=>'<div class="bottomnote">'+icon('info')+'<span>'+s+'</span></div>';
  const period=r=>'<span class="amount '+rateClass(r)+'">'+label(r)+'</span>';
  const statusSelector=(r,isBase)=>'<div class="choose '+r.status+'"><select id="status" aria-label="Estado de la cobertura">'+[['enabled','Con tarifa'],...(isBase?[['pending','Sin tarifa']]:[]),['blocked','Sin cobertura']].map(([v,n])=>'<option value="'+v+'" '+(v===r.status?'selected':'')+'>'+n+'</option>').join('')+'</select>'+icon('chevron-down')+'</div>';
  const rateBox=(r,isBase)=>'<div class="line"><h3>'+(isBase?'Tarifa base':'Tarifa del sector')+'</h3>'+statusSelector(r,isBase)+'</div><div class="fields"><label class="rateinput"><span>S/</span><input type="text" inputmode="decimal" autocomplete="off" id="amount" aria-label="Tarifa en soles" maxlength="8" value="'+(r.status==='enabled'&&r.cents!=null?(r.cents/100).toFixed(2):'')+'" placeholder="0.00"></label>'+(isBase?btn('saveBase','Guardar','solid','','disabled'):'')+'</div><p class="hint" id="ratehint"></p>';
  function bindRate(isBase){
    const status=$('status'),amt=$('amount');
    function sync(mark){
      const v=status.value;
      status.parentElement.className='choose '+v;amt.disabled=v!=='enabled';
      amt.parentElement.hidden=v!=='enabled';
      $('ratehint').textContent=isBase?(v==='pending'?'Solo se podrá cotizar en los sectores con tarifa.':v==='blocked'?'Se bloquea todo el distrito, incluidos sus sectores.':'Se aplica fuera de los sectores personalizados.'):(v==='blocked'?'No se harán entregas dentro de este sector.':'Reemplaza la tarifa base dentro del sector.');
      if(!mark)return;
      unsaved=true;
      if(isBase)el('[data-act=saveBase]').disabled=false;
      else if(draw)draw.setStyle(editStyle());
    }
    status.onchange=()=>sync(true);amt.oninput=()=>sync(true);sync(false);
    amt.onkeydown=e=>{if(e.key==='Enter'&&isBase&&unsaved)saveBase()};
  }
  function currentRate(){
    const status=$('status').value;
    return {status,cents:status==='enabled'?engine.parseCents($('amount').value):null};
  }
  async function saveBase(){
    try{
      const next=pack(state);next.bases={...state.bases,[district]:currentRate()};
      if(await save(next,'Tarifa de '+props(district).name+' guardada'))openDistrict(district);
    }catch(e){say(e.message,true);$('amount').focus()}
  }

  function clearDrawing(){
    if(draw){draw.pm?.disable();draw.remove();draw=null}
    if(guide){guide.remove();guide=null}
    if(path){path.remove();path=null}
    handles.forEach(h=>h.remove());handles=[];
    draft=null;editing=null;
    map.doubleClickZoom.enable();$('map').classList.remove('placing');
  }
  function setView(v,s){
    clearDrawing();screen=s;view=v;closePop();tip('');panel.scrollTop=0;
    if(pin){pin.remove();pin=null}xy=null;
    for(const a of ['admin','test'])el('[data-act='+a+']').setAttribute('aria-pressed',String(view===a));
    $('sectors').disabled=s==='sector';
  }
  function openDistrict(id,focus=false){
    setView('admin','district');district=id;
    const d=props(id),zones=ordered(state,id),b=base();
    panel.innerHTML='<section class="block heading"><div class="line">'+crumb(d.province)+mini('center','locate-fixed','Acercar al distrito')+'</div><h2>'+esc(d.name)+'</h2></section>'+
      '<section class="block">'+rateBox(b,true)+'</section>'+
      '<section class="block sectorlist"><div class="line"><div class="group"><h3>Sectores</h3><span class="count">'+zones.length+'</span></div>'+(zones.filter(z=>z.status!=='blocked').length>1?btn('sort','Ordenar','link'):'')+'</div>'+
      '<div class="rows">'+(zones.length?zones.map(z=>'<button class="row" data-act="zone" data-uid="'+z.uid+'"><i class="sw '+rateClass(z)+'"></i><span class="txt">'+esc(z.name)+'</span>'+period(z)+icon('chevron-right','end')+'</button>').join(''):'<p class="empty">Aún no hay sectores en este distrito.</p>')+'</div>'+
      btn('new','Dibujar sector','primary full','plus')+'</section>'+
      note(b.status==='blocked'?'Los sectores se conservan, pero el distrito está sin cobertura.':zones.length?'Las zonas sin cobertura tienen prioridad. Si dos sectores con tarifa coinciden, se aplica el primero de la lista.':'Dibuja un área para asignarle una tarifa distinta o dejarla sin cobertura.')+footer();
    bindRate(true);redraw();
    if(focus)fit(layers.get(id).getBounds());
    else if(!map.getBounds().intersects(layers.get(id).getBounds()))fit(layers.get(id).getBounds());
  }
  let sortModel;
  function sortScreen(start=true){
    if(start){setView('admin','sort');sortModel=pack(state);sortModel.zones=[...sortModel.zones]}
    const zs=sortModel.zones.filter(z=>z.district===district&&z.status!=='blocked');
    panel.innerHTML='<div class="block heading">'+crumb('Prioridad','back',props(district).name)+'<h2>Ordenar sectores</h2><p class="desc">En un cruce se cobra la tarifa que aparece primero. Las restricciones siempre tienen prioridad.</p></div>'+
    '<div class="block">'+zs.map((z,i)=>'<div class="row"><span class="count">'+(i+1)+'</span><span class="txt">'+esc(z.name)+'</span>'+period(z)+'<div class="reorder">'+mini('up','chevron-up','Subir '+esc(z.name),'data-uid="'+z.uid+'" '+(!i?'disabled':''))+mini('down','chevron-down','Bajar '+esc(z.name),'data-uid="'+z.uid+'" '+(i===zs.length-1?'disabled':''))+'</div></div>').join('')+
    '<div class="stack">'+btn('saveSort','Guardar orden','primary full')+btn('cancel','Cancelar','secondary full')+'</div></div>'+footer();
  }
  function reorder(uid,d){
    const zs=sortModel.zones,arr=zs.filter(z=>z.district===district&&z.status!=='blocked'),i=arr.findIndex(z=>z.uid===uid),j=zs.indexOf(arr[i]),k=zs.indexOf(arr[i+d]);
    if(k<0||j<0)return;
    [zs[j],zs[k]]=[zs[k],zs[j]];unsaved=true;sortScreen(false);
  }
  function listScreen(filter='all'){
    setView('admin','list');
    const sorted=features.map(f=>f.properties).sort(byName),withPrice=sorted.filter(d=>state.bases[d.id].status==='enabled').length;
    panel.innerHTML='<div class="block heading"><div class="line">'+btn('back','Volver al distrito','link','chevron-left')+'<span class="count">50 distritos</span></div><h2>Lima y Callao</h2><p class="desc">'+withPrice+' distritos con tarifa base</p></div>'+
      '<div class="block"><div class="line"><h3>Distritos</h3><div class="choose"><select id="filter" aria-label="Filtrar por cobertura">'+[['all','Todos'],['enabled','Con tarifa'],['pending','Sin tarifa'],['blocked','Sin cobertura']].map(([v,n])=>'<option value="'+v+'" '+(v===filter?'selected':'')+'>'+n+'</option>').join('')+'</select>'+icon('chevron-down')+'</div></div><div class="rows">'+
      (sorted.filter(d=>filter==='all'||state.bases[d.id].status===filter).map(d=>'<button data-act="district" class="row" data-id="'+d.id+'"><i class="sw '+rateClass(state.bases[d.id])+'"></i><span class="txt">'+esc(d.name)+'</span>'+period(state.bases[d.id])+icon('chevron-right','end')+'</button>').join('')||'<p class="empty">No hay distritos en este estado.</p>')+'</div></div>'+footer();
    $('filter').onchange=e=>listScreen(e.target.value);redraw();
  }
  const pointsFromDraw=()=>draw.getLatLngs()[0].map(p=>[+p.lng.toFixed(7),+p.lat.toFixed(7)]);
  function editStyle(){
    let r;try{r=currentRate()}catch{r={status:'enabled',cents:1500}}
    return {color:'#102742',fillColor:r.status==='blocked'?'url(#striped)':color(r),weight:2.5,fillOpacity:.5};
  }
  function showCounts(){
    const n=draw?draw.getLatLngs()[0].length:draft.points.length;
    $('points').textContent=n+(n===1?' punto':' puntos');
    $('drawingButtons').hidden=!!draw;
    $('editButtons').hidden=!draw;
    el('[data-act=finish]').disabled=n<3;el('[data-act=undo]').disabled=!n;
    el('[data-act=saveZone]').disabled=!draw;
    $('map').classList.toggle('placing',!draw);
    tip(draw?'Arrastra los puntos para ajustar el contorno':n<3?'Marca al menos 3 puntos en el mapa':'Toca el primer punto para cerrar el sector',draw?'move':'pencil-ruler');
    $('drawHint').textContent=draw?'Arrastra los puntos blancos. Usa los amarillos para añadir vértices.':'Los límites se recortarán al borde del distrito.';
    $('clipHint').hidden=true;
    if(draw){
      try{
        const part=engine.shape(district,pointsFromDraw());
        const matches=ordered(state,district).filter(z=>z.uid!==editing&&turf.intersect(z.area,part.area));
        const msg=[part.trimmed?'Se recortará la parte que sale del distrito.':'',matches.length?'Se cruza con '+matches.map(z=>z.name).join(', ')+'. Se respetará el orden de prioridad.':''].filter(Boolean).join(' ');
        $('clipHint').textContent=msg;$('clipHint').hidden=!msg;
      }catch(e){$('clipHint').hidden=false;$('clipHint').textContent=e.message;el('[data-act=saveZone]').disabled=true}
    }
  }
  function showPath(){
    handles.forEach(l=>l.remove());handles=[];
    if(path)path.remove();if(guide){guide.remove();guide=null}
    let pts=draft.points.map(p=>[p[1],p[0]]);
    path=(pts.length>2?L.polygon:L.polyline)(pts,{...editStyle(),renderer:svgRenderer,interactive:false,pmIgnore:true,dashArray:'7 5'}).addTo(map);
    pts.forEach((pt,i)=>{
      const handle=L.circleMarker(pt,{radius:!i?8:5.5,color:'#102742',weight:2.5,fillColor:i?'white':'#ffce14',fillOpacity:1,renderer:svgRenderer,bubblingMouseEvents:false,pmIgnore:true}).addTo(map);
      handle.on('click',e=>{L.DomEvent.stopPropagation(e);if(!i&&pts.length>=3)finishShape()});
      handles.push(handle);
    });
    showCounts();
  }
  function beginEdit(pts){
    if(path){path.remove();path=null}handles.forEach(l=>l.remove());handles=[];
    if(guide){guide.remove();guide=null}
    draw=L.polygon(pts.map(p=>[p[1],p[0]]),{renderer:svgRenderer,...editStyle(),pmIgnore:false,smoothFactor:0}).addTo(map);
    draw.pm.enable({snappable:false,allowSelfIntersection:false,preventMarkerRemoval:false,removeLayerBelowMinVertexCount:false,allowCutting:false,hideMiddleMarkers:false});
    draw.on('pm:edit pm:vertexadded pm:vertexremoved pm:markerdragend',()=>{unsaved=true;if(draw)showCounts()});
    showCounts();
  }
  function finishShape(){
    if(!draft||draw||draft.points.length<3)return;
    try{engine.shape(district,draft.points);beginEdit(draft.points)}catch(e){say(e.message,true)}
  }
  function openSector(uid){
    const zone=uid?zoneByUid(uid):null;
    setView('admin','sector');editing=uid||null;if(zone)district=zone.district;
    draft=zone?{...zone,points:zone.points.map(p=>[...p])}:{uid:typeof crypto?.randomUUID==='function'?crypto.randomUUID():'zon-'+Date.now(),district,name:'',points:[],status:'enabled',cents:base().cents};
    $('sectors').checked=true;
    panel.innerHTML='<div class="block heading">'+crumb(zone?'Editar sector':'Nuevo sector','back',props(district).name)+'<h2>'+(zone?'Editar sector':'Dibujar sector')+'</h2></div>'+
      '<div class="block"><label class="field">Nombre del sector<input id="zoneName" autocomplete="off" maxlength="56" placeholder="Ej. Zona norte" value="'+esc(draft.name)+'"></label>'+rateBox(draft,false)+'</div>'+
      '<div class="block"><div class="line"><h3>Contorno</h3><span id="points" class="count"></span></div><p class="hint" id="drawHint"></p><div id="drawingButtons" class="fields">'+btn('undo','Deshacer','secondary','undo-2')+btn('finish','Cerrar sector','solid','check')+'</div><div class="fields" id="editButtons">'+btn('redraw','Volver a dibujar','secondary full','pencil-ruler')+'</div><p class="warn" id="clipHint" hidden></p>'+
      (base().status==='blocked'?'<p class="warn">El distrito está sin cobertura. Para aplicar tarifas deberás habilitarlo.</p>':'')+
      '<div class="stack">'+btn('saveZone','Guardar sector','primary full','check')+'<div class="line">'+btn('cancel','Cancelar','plain')+(zone?btn('remove','Eliminar sector','plain red','eraser'):'')+'</div></div></div>';
    bindRate(false);$('zoneName').oninput=()=>unsaved=true;
    map.doubleClickZoom.disable();redraw();
    if(zone){beginEdit(zone.points);fit(draw.getBounds(),17.5)}
    else{showPath();const bounds=layers.get(district).getBounds();if(!bounds.intersects(map.getBounds())||map.getZoom()<13||!engine.contains(area(district),[map.getCenter().lng,map.getCenter().lat]))fit(bounds,14.5)}
  }
  async function saveZone(){
    if(!draw)return;
    try{
      const name=$('zoneName').value.trim();
      if(!name){$('zoneName').focus();throw new Error('Ingresa un nombre para este sector.')}
      const z={uid:draft.uid,district,name,...currentRate(),points:pointsFromDraw()};
      const next=pack(state);if(editing)next.zones[next.zones.findIndex(a=>a.uid===editing)]=z;else next.zones.push(z);
      if(await save(next,'Sector guardado en '+props(district).name))openDistrict(district);
    }catch(e){say(e.message,true)}
  }
  function resetDraw(){
    if(draw){draw.pm.disable();draw.remove();draw=null}
    draft.points=[];unsaved=true;showPath();fit(layers.get(district).getBounds());
  }
  map.on('mousemove',e=>{
    if(!draft||draw||!draft.points.length)return;
    const p=draft.points.at(-1);
    if(!guide)guide=L.polyline([],{color:'#14253c',weight:2,dashArray:'5 6',interactive:false,pmIgnore:true,renderer:svgRenderer}).addTo(map);
    guide.setLatLngs([[p[1],p[0]],e.latlng]);
  });
  map.on('click',e=>{
    const pt=[+e.latlng.lng.toFixed(7),+e.latlng.lat.toFixed(7)];
    if(screen==='sector'){
      if(draw)return;
      if(draft.points.length===600){say('Llegaste a 600 puntos. Cierra el sector.',true);return}
      if(draft.points.length>=3&&map.latLngToContainerPoint([draft.points[0][1],draft.points[0][0]]).distanceTo(e.containerPoint)<12){finishShape();return}
      if(draft.points.some(p=>p[0]===pt[0]&&p[1]===pt[1]))return;
      draft.points.push(pt);unsaved=true;showPath();
    }else if(view==='test')simulate(pt);
    else if(!engine.findDistricts(pt).length)say('Fuera del mapa de Lima y Callao');
  });
  map.on('moveend',()=>{styles()});
  new ResizeObserver(()=>{map.invalidateSize({pan:false});paintLabels()}).observe($('map'));

  function testScreen(){
    setView('test','test');$('map').classList.add('placing');tip('Marca un punto para cotizar','map-pin');redraw();
    panel.innerHTML='<div class="block heading"><span class="badge demo">Simulador</span><h2>Probar tarifa</h2><p class="desc">Marca la ubicación de entrega en el mapa. Verás qué zona determina el costo.</p><div id="result" aria-live="polite"></div></div>'+
    '<div class="block">'+btn('admin','Volver a editar','secondary full','pencil-line')+'</div>'+footer();
  }
  function simulate(point,center=false){
    if(view!=='test')testScreen();
    xy=point;const r=quote(state,point),ll=[point[1],point[0]];
    if(!pin)pin=L.marker(ll,{draggable:true,autoPan:true,pmIgnore:true,keyboard:true,title:'Ubicación de entrega',icon:L.divIcon({className:'pinbox',html:'<div class="pin"></div>',iconSize:[34,40],iconAnchor:[17,40]})}).addTo(map)
      .on('dragend',()=>{const p=pin.getLatLng();simulate([p.lng,p.lat])});
    else pin.setLatLng(ll);
    if(center)map.setView(ll,Math.max(12.8,Math.min(15,map.getZoom())),{animate:false});
    tip('Mueve el pin o marca otro punto','map-pin');
    const messages={outside:['Fuera del área','El punto está fuera de los 50 distritos del mapa.'],border:['Revisar límite','La ubicación coincide con dos distritos. Mueve el pin a la entrada del inmueble.'],blocked:['Sin cobertura','Esta zona no admite entregas.'],pending:['Sin tarifa','Falta configurar el precio. No se cotiza como envío gratuito.']};
    const info=messages[r.status];
    const name=r.district?props(r.district).name:'';
    const line=(a,b)=>'<div class="line"><span>'+a+'</span><b>'+esc(b)+'</b></div>';
    $('result').innerHTML='<div class="sim"><span class="badge '+(info?(r.status==='pending'?'pending':'blocked'):'enabled')+'">'+(info?'Sin cotización':'Con cobertura')+'</span>'+
      (info?'<h3 style="margin:13px 0 4px">'+info[0]+'</h3><p>'+info[1]+'</p>':'<h2>'+money(r.cents)+'</h2><p>Costo de delivery</p>')+
      (name?line('Distrito',name):'')+(r.zone?line('Sector',r.zone.name):'')+
      (!info?line('Tarifa aplicada',r.zone?'Sector':'Base del distrito'):'')+
      (r.matchCount>1?'<p class="hint">Coinciden '+r.matchCount+' sectores. Se aplicó el primero según su prioridad.</p>':'')+
      (r.district?'<div class="fields">'+btn(r.zone?'zone':'district','Editar esta tarifa','link','pencil',r.zone?'data-uid="'+r.zone.uid+'"':'data-id="'+r.district+'"')+'</div>':'')+'</div>';
    panel.scrollTop=0;styles();
  }
  function search(){
    const q=nameKey($('search').value);
    const hits=features.map(f=>({...f.properties,rate:state.bases[f.properties.id]})).sort(byName)
      .concat(state.zones.map(z=>({...z,rate:z,province:props(z.district).name})))
      .filter(a=>nameKey(a.name+' '+a.province+' '+({46:'sjl',34:'lima centro',42:'smp',27:'sjm',28:'vmt',17:'ves',43:'chosica'}[a.id||a.district]||'')).includes(q))
      .sort((a,b)=>Number(nameKey(b.name).startsWith(q))-Number(nameKey(a.name).startsWith(q)));
    $('results').innerHTML='<b>'+hits.length+' resultados</b>'+ (hits.map(a=>'<button data-act="find" '+(a.uid?'data-uid="'+a.uid+'"':'data-id="'+a.id+'"')+'><i class="sw '+rateClass(a.rate)+'"></i><span style="overflow-wrap:anywhere">'+esc(a.name)+(a.uid?'<br><small>Sector · '+esc(a.province)+'</small>':'')+'</span><small style="white-space:nowrap">'+label(a.rate)+'</small></button>').join('')||'<p class="empty">Sin coincidencias</p>');
    $('results').hidden=false;el('[data-act=closeSearch]').hidden=false;
  }
  $('search').onfocus=search;$('search').oninput=search;
  $('search').onkeydown=e=>{if(e.key==='Enter')$('results').querySelector('button')?.click();if(e.key==='ArrowDown'){e.preventDefault();$('results').querySelector('button')?.focus()}};
  $('streets').onchange=e=>{if(e.target.checked)tiles.addTo(map);else{tiles.remove();$('offline').hidden=true}};
  $('names').onchange=paintLabels;
  $('sectors').onchange=()=>{redraw();if(!$('sectors').checked)say('Sectores ocultos. Sus tarifas siguen activas en el simulador.')};
  function backup(){
    const link=document.createElement('a');
    const url=URL.createObjectURL(new Blob([JSON.stringify(pack(state),null,2)],{type:'application/json'}));
    link.href=url;link.download='Decokasa-tarifas-'+new Date().toISOString().slice(0,10)+'.json';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1600);
  }
  $('file').onchange=async e=>{
    const file=e.target.files[0];e.target.value='';if(!file)return;
    try{
      if(file.size>5000000)throw new Error('El respaldo supera 5 MB.');
      const incoming=validate(JSON.parse(await file.text()));
      modal('Importar tarifas','<p>Se reemplazarán las tarifas del borrador con los 50 distritos y '+incoming.zones.length+' sectores del respaldo.</p>','Importar',async()=>{if(await save(pack(incoming),'Respaldo importado'))openDistrict(district,true)});
    }catch(err){say(err instanceof SyntaxError?'El archivo no contiene un respaldo JSON válido.':err.message,true)}
  };
  function info(){
    modal('Tarifas de delivery','<p>Las ediciones son temporales hasta copiar el tarifario al campo de configuración y guardar el tema. Antes de importar un respaldo, verifica sus importes.</p><p><b>Editar zonas.</b> Elige un distrito en el mapa o el buscador. Guarda su tarifa en soles. Para crear un sector, dibuja tres puntos o más, cierra el contorno y ajusta los vértices.</p><p><b>Prioridad.</b> Una zona sin cobertura bloquea el envío. Después se consulta el primer sector aplicable y al final la tarifa base. Un distrito sin tarifa puede tener sectores con precio.</p><p><b>Probar tarifa.</b> Mueve el pin para verificar el precio guardado. La prueba no genera cobros.</p><p>Los límites son referenciales. Cartografía de <a href="https://github.com/joseluisq/peru-geojson-datasets" target="_blank" rel="noopener">Perú GeoJSON</a> y calles de <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>. Al mostrar calles, el navegador solicita al proveedor las imágenes del área visible.</p><details><summary>Créditos y licencias</summary>'+$('license').innerHTML+'</details>');
  }
  function toggleMenu(name,button){
    const show=$(name).hidden;closePop();$(name).hidden=!show;button.setAttribute('aria-expanded',String(show));
  }
  function toggleLegend(){
    const fold=$('legend').classList.toggle('fold');el('[data-act=legend]').setAttribute('aria-expanded',String(!fold));paintLabels();
  }
  if(slim())toggleLegend();
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('.search, .layers, .storage'))closePop()});
  document.addEventListener('keydown',e=>{
    if(saving||$('dialog').open)return;
    if(e.key==='Escape'){
      if(!$('results').hidden||!$('backup').hidden||!$('layers').hidden){$('search').blur();closePop();return}
      if(screen!=='district')withGuard(()=>openDistrict(district));
    }
    if(screen==='sector'&&!draw&&!e.target.closest('input,select,button')&&e.key==='Enter')finishShape();
  });
  document.addEventListener('click',async e=>{
    if(saving)return;
    const b=e.target.closest('button[data-act]');if(!b||b.disabled)return;
    const {act,uid,id}=b.dataset;
    switch(act){
      case 'admin':case 'back':case 'cancel':withGuard(()=>openDistrict(district));break;
      case 'test':withGuard(testScreen);break;
      case 'district':withGuard(()=>openDistrict(+id,true));break;
      case 'zone':withGuard(()=>openSector(uid));break;
      case 'new':withGuard(()=>openSector(null));break;
      case 'list':withGuard(()=>listScreen());break;
      case 'sort':withGuard(()=>sortScreen());break;
      case 'up':case 'down':reorder(uid,act==='up'?-1:1);break;
      case 'saveSort':if(await save(sortModel,'Prioridades guardadas'))openDistrict(district);break;
      case 'center':fit(layers.get(district).getBounds());break;
      case 'fit':fit(allBounds);break;
      case 'in':map.zoomIn();break;
      case 'out':map.zoomOut();break;
      case 'more':toggleMenu('backup',b);break;
      case 'layers':toggleMenu('layers',b);break;
      case 'legend':toggleLegend();break;
      case 'info':closePop();info();break;
      case 'export':closePop();backup();break;
      case 'import':closePop();withGuard(()=>$('file').click());break;
      case 'find':{
        const z=zoneByUid(uid);closePop();
        if(view==='test'){
          const target=z?zonePaths.get(uid)?.getBounds():layers.get(+id).getBounds();
          if(target)fit(target);else if(z)fit(L.latLngBounds(z.points.map(p=>[p[1],p[0]])));
          if(pin){pin.remove();pin=null;xy=null;$('result').innerHTML=''}
          tip('Marca la ubicación de entrega','map-pin');styles();
        }else withGuard(()=>z?openSector(uid):openDistrict(+id,true));break;
      }
      case 'closeSearch':closePop();break;
      case 'saveBase':saveBase();break;
      case 'finish':finishShape();break;
      case 'undo':if(draft&&!draw){draft.points.pop();showPath()}break;
      case 'saveZone':saveZone();break;
      case 'redraw':modal('¿Volver a dibujar?','<p>Se quitará el contorno actual del editor. La versión guardada se conserva hasta que guardes los cambios.</p>','Volver a dibujar',resetDraw);break;
      case 'remove':modal('¿Eliminar el sector?','<p>Se retirará <b>'+esc(draft.name)+'</b> del borrador. Se aplicará la siguiente zona disponible.</p>','Eliminar',async()=>{
        const next=pack(state);next.zones=next.zones.filter(z=>z.uid!==editing);if(await save(next,'Sector eliminado'))openDistrict(district);
      },true);break;
    }
  });
  openDistrict(46);
  window.parent.postMessage({type:'dk-rates',value:JSON.stringify(pack(state))},'*');
}
start().catch(e=>{console.error(e);$('panel').innerHTML='<div class="block"><h2>No se pudo abrir el mapa</h2><p class="desc">Usa una versión reciente de Chrome, Edge o Firefox.</p><p class="hint">'+esc(e.message)+'</p></div>'});
