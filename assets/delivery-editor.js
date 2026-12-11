(function(){
  'use strict';
  const studio=document.getElementById('DkDeliveryStudio');
  if (!studio || studio.dataset.ready) return;
  studio.dataset.ready='true';
  const dialog=studio.querySelector('dialog'), frame=studio.querySelector('iframe');
  const copy=studio.querySelector('[data-copy-rates]'), field=studio.querySelector('textarea');
  studio.querySelector('[data-edit-rates]').onclick=()=>{
    dialog.showModal();
    if (!frame.srcdoc) {
      const template=studio.querySelector('[data-studio-body]');
      frame.srcdoc='<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body>'+template.innerHTML+'</body></html>';
    }
  };
  studio.querySelector('[data-close-rates]').onclick=()=>dialog.close();
  window.addEventListener('message',async e=>{
    if(e.source===frame.contentWindow && e.data?.type==='dk-load-areas'){
      const cfg=studio.querySelector('[data-studio-body]').content.querySelector('#dkData').dataset;
      try {
        const parts=await Promise.all([cfg.geo1,cfg.geo2,cfg.geo3].map(async src=>{
          const response=await fetch(src,{credentials:'omit',signal:AbortSignal.timeout(20000)});
          if (!response.ok) throw Error('Mapa no disponible');
          return (await response.json()).features;
        }));
        frame.contentWindow.postMessage({type:'dk-areas',features:parts.flat()},'*');
      } catch {
        frame.contentWindow.postMessage({type:'dk-areas'},'*');
        dialog.addEventListener('close',()=>frame.removeAttribute('srcdoc'),{once:true});
      }
      return;
    }
    if(e.source!==frame.contentWindow || e.data?.type!=='dk-rates' || typeof e.data.value!=='string')return;
    field.value=e.data.value;
    copy.disabled=false;copy.textContent='Copiar tarifario';field.hidden=true;
  });
  copy.onclick=async()=>{
    const value=field.value;
    try {
      await navigator.clipboard.writeText(value);
      if(value===field.value)copy.textContent='Copiado · pega y guarda';
    } catch {
      field.hidden=false;field.focus();field.select();copy.textContent='Copia el texto seleccionado';
    }
  };
})();
