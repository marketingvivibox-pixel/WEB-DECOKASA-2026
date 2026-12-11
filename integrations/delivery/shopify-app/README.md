# Delivery Decokasa

App privada de Shopify para editar las tarifas de Lima Metropolitana y Callao. Usa el mapa y las validaciones de `integrations/delivery`. «Guardar» escribe el tarifario en Shopify. Los cambios se reflejan al recargar el mapa del carrito. El checkout nativo usa su perfil de envíos independiente.

## Instalación

1. En el Dev Dashboard de la organización propietaria de Decokasa, crea la app **Delivery Decokasa**. Anota su Client ID público. La app usa App Bridge con acceso directo en modo online. La autorización de cada usuario proviene de Shopify. El único permiso solicitado en la configuración es `read_themes`, para leer el tarifario anterior y detectar el servicio externo.
2. Asigna un sitio dedicado de Firebase Hosting al destino `delivery-decokasa`. Desde esta carpeta usa `firebase target:apply hosting delivery-decokasa SITE_ID --project PROJECT_ID`, sustituyendo los identificadores por los del sitio y proyecto seleccionados. El sitio debe servir por HTTPS y admitir los encabezados de `firebase.json`.
3. Define `SHOPIFY_CLIENT_ID` y `APP_ORIGIN` en el entorno. El origen es la dirección HTTPS del sitio, sin barra final. Ejecuta `node --test app.test.cjs` y `node build.cjs`. El build genera el contenido en `dist/` y `shopify.app.toml` con esos datos. La distribución solo incluye los límites públicos, licencias y recursos del mapa.
4. Ejecuta `firebase deploy --only hosting:delivery-decokasa --project PROJECT_ID`. Revisa que la página devuelva la política `frame-ancestors` para el administrador de Shopify y la tienda Decokasa. Despliega la configuración generada con `shopify app deploy` desde esta carpeta y comprueba su versión en el Dev Dashboard.
5. Instala la app en `ruik4d-dn.myshopify.com` desde el Dev Dashboard. Abre **Apps → Delivery Decokasa** y usa la chincheta para fijarla en la barra lateral de tu cuenta.

## Uso y datos

Selecciona un distrito y edita su tarifa o dibuja un sector. Usa **Probar tarifa** para ubicar un punto. Para recuperar una versión anterior, exporta una copia antes de modificar las tarifas y utiliza **Importar respaldo** cuando corresponda.

La app escribe el metacampo de tienda `decokasa.delivery_rates` de tipo JSON, que también lee el tema oficial. La definición tiene acceso público de lectura para el mapa. La primera apertura conserva los precios anteriores del editor del tema, y un campo vacío deja los 50 distritos pendientes. Una edición concurrente provoca un aviso de recarga. El tarifario solo contiene geometría, nombres y tarifas. El cobro de envíos, la forma de pago y los pedidos se gestionan por separado en Shopify.
