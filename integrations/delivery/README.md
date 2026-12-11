# Delivery de Decokasa

El paso Entrega del formulario de Shopify muestra el mapa de Lima Metropolitana y Callao. En «Configuración del tema → Delivery de Lima y Callao» el administrador puede activar el mapa, guardar las tarifas o vincular el servicio privado. Todo sigue en simulación. Este módulo no crea pedidos, reserva stock, envía direcciones, cobra con Culqi ni genera eventos de compra.

## Uso

Desde Personalizar tema, abre una ficha de producto y elige «Editar mapa de delivery». Prueba los puntos y tarifas, guarda los cambios en el borrador del mapa y elige «Copiar tarifario». Pega el contenido en Configuración del tema → Delivery de Lima y Callao → Tarifario de distritos y sectores y guarda el tema. El borrador se pierde al recargar sin guardar. Conserva una exportación si necesitas volver a una tarifa anterior. Solo aparece en el editor de productos y cuando la URL del servicio está vacía.

Sin servidor externo, el editor de Shopify conserva el tarifario en un campo de texto. Escribe una línea por distrito con el formato `Nombre del distrito = importe en soles`. Para excluir un distrito usa X, para envío gratuito usa 0. El campo también acepta el archivo JSON exportado por el panel de sectores en lugar de las líneas de texto. El tarifario usado para cotizar es visible para los visitantes. Nunca incluyas claves o datos personales. Al cambiar las tarifas, recarga el producto. En este modo los precios pendientes permiten solicitar cotización sin calcular adelanto ni saldo.

En el panel, elige un distrito, guarda su tarifa y agrega sectores si corresponde. Los bloqueos prevalecen, seguidos del primer sector por prioridad y de la tarifa distrital. Una tarifa pendiente exige revisión. Solo un cero guardado expresamente habilita el envío gratuito. Los 50 distritos empiezan sin precio hasta cargar las tarifas reales. Los límites son referenciales y requieren validación de despacho. Los archivos JSON de la maqueta anterior se pueden importar tras revisar sus importes.

El cliente elige una ubicación en el mapa y escribe la dirección exacta. Para dividir el pedido utiliza «Agregar otra entrega» y una segunda confirmación. Cada destino tiene una pestaña y su propia distribución por variante. Se controlan las cantidades enteras, los destinos vacíos y los puntos repetidos. Si cambia la composición del pedido se devuelve la asignación a la primera entrega para revisarla. Las demás provincias conservan la solicitud con asesor.

## Prueba del servicio

Se requiere Node.js 20.10 o posterior. El servicio usa los módulos de Node y las dependencias cartográficas incluidas. Desde la raíz del proyecto, en una sesión de PowerShell para desarrollo, asignar una clave aleatoria temporal y un archivo separado de prueba. El usuario de la autenticación HTTP es `admin`.

```powershell
$env:DELIVERY_ADMIN_PASSWORD = node -p "require('node:crypto').randomBytes(32).toString('hex')"
$env:DELIVERY_FILE = Join-Path $env:TEMP 'decokasa-delivery-prueba.json'
$env:DELIVERY_PREVIEW = '1'
npm run test:delivery
npm run sync:preview
npm run delivery
```

El panel abre en [Administración](http://127.0.0.1:4176/admin). La [vista de producto](http://127.0.0.1:4176/preview/landing-audifonos.html) usa las tarifas guardadas en el panel. Las vistas locales requieren las dependencias habituales del tema. El modo de prueba solo admite una dirección local y debe quedar desactivado fuera de desarrollo. La clave no se imprime, no se guarda en el tema y se consulta solo dentro del entorno de desarrollo.

## Servicio externo opcional

1. Alojar el servicio en un solo proceso con un volumen persistente y copias de seguridad. El servicio escucha en la interfaz local del servidor. Usar un proxy HTTPS que preserve Host y Origin. Restringir el acceso administrativo, limitar intentos y proteger la clave con un gestor de secretos. No activar la vista local. Para varios procesos hace falta sustituir el archivo por una base con control de concurrencia.
2. Configurar `DELIVERY_ORIGIN` con el origen HTTPS exacto del servicio, `DELIVERY_STORES` con los orígenes permitidos del escaparate separados por comas, `DELIVERY_ADMIN_PASSWORD` con una clave aleatoria larga, `DELIVERY_FILE` fuera del repositorio y `DELIVERY_PORT` si se cambia 4176. No publicar valores privados. El acceso del panel usa una credencial administrativa del servicio, independiente de las cuentas de Shopify.
3. Cargar y aprobar las tarifas, restricciones y límites. Verificar con reparto las ubicaciones en límites compartidos. No importar en producción las tarifas ilustrativas del prototipo.
4. Tras la autorización de publicación, indicar solo el origen HTTPS en la configuración del tema, en «Delivery de Lima y Callao». Si el campo URL queda vacío se usa el tarifario de Shopify. La lectura de `GET /v1/coverage` es pública y contiene únicamente geometrías, tarifas, estados y versión. La interfaz no envía el pedido ni las coordenadas al servicio. La capa de calles consulta las teselas de OpenStreetMap según el área visible. Confirmar el proveedor de mapas y la capacidad necesaria antes del lanzamiento.
5. Verificar en el tema de pruebas local las fichas, landings, navegación móvil, reintentos y Libro de Reclamaciones. Regenerar vistas y paquete antes de integrar. No se crea otro tema.

## Contrato con carrito y pagos

El formulario usa `form.decokasaRequestItems()` cuando el carrito le entrega líneas con `key` o `shopify_variant_id`, `sku`, `title`, `quantity` y `price_cents`. Mantener el orden de las líneas y los precios de volumen ya calculados. El formulario individual toma el precio de la opción y aplica la escala de cajas cuando existe. El carrito unificado completo se trabaja por separado.

Cada destino aporta `point` en longitud y latitud, `quantities` en el mismo orden que las líneas y su dirección. Al confirmar se revisa la versión del tarifario. Se calcula el costo por destino y se suman los envíos. En contraentrega, hasta S/ 500 de productos se toman S/ 10. Por encima se toma el 10 % de la mercadería, redondeado al céntimo. Se usa el mayor de ese valor y el delivery total, con el total de la compra como tope. El detalle del adelanto no se muestra en el mapa.

En el futuro receptor de pago, reconstruir y validar las líneas contra Shopify, comprobar la moneda, SKU, existencias, precio y descuentos. Volver a calcular con `createDeliveryServer(...).calculate(lineasVerificadas, destinos)` en el proceso que posee el tarifario. El resultado devuelve `revision`, `stops`, `products`, `delivery`, `total`, `advance` y `balance` en céntimos. Bloquear el cobro si hay importes pendientes o cambios por confirmar. Ignorar cualquier precio o adelanto que llegue con el formulario. La integración con Culqi queda pendiente.

## Fuentes y controles

Se usa la cartografía pública detallada de joseluisq/peru-geojson-datasets en GeoJSON legible, con nombres normalizados, Leaflet, Geoman, Turf, Lucide e Inter. Ver [créditos y licencias](LICENSES.txt). Las pruebas de delivery cubren la cartografía, la tarifa por sector, las restricciones, las distribuciones, la vigencia del importe y el acceso administrativo. El servicio externo utiliza una revisión por escritura y rechaza guardar cambios sobre una versión antigua.
