# Checkout de entregas de Lima

El servidor vuelve a consultar las variantes, el tarifario de la tienda y los precios que calcula Shopify. En el pago total usa un solo pedido preliminar con todos los productos y una línea de envío que suma los destinos. La factura abre el checkout de Shopify y sus medios de pago configurados. La integración crea el borrador únicamente después de comprobar el total y los importes pagaderos ahora y después.

Para el adelanto, el código comprueba la disponibilidad de los productos, la suma de las tarifas del mapa y el importe que devuelve Shopify con términos de pago. Si Shopify rechaza depósitos o calcula una diferencia, la petición termina antes de entregar un enlace de pago. La tienda con plan Basic requiere resolver esta limitación para habilitar el adelanto automático.

## Configuración del servidor de la empresa

Usar Node 22.13 o posterior, HTTPS y almacenamiento persistente con permisos restringidos para SQLite. Configurar la aplicación privada con acceso a los productos, inventario y pedidos preliminares, el metacampo de tienda y los permisos de datos de cliente que correspondan. Registrar el proxy de tienda en `/apps/entregas-web` y dirigirlo al servicio. El servidor comprueba la firma y la antigüedad de cada petición. Las credenciales se guardan en el gestor de secretos del servidor.

Configurar `SHOPIFY_SHOP`, `STOREFRONT_HOST`, `SHOPIFY_APP_SECRET`, `SHOPIFY_ADMIN_TOKEN` y `CHECKOUT_DB`. La renovación del token depende del método de autenticación de la aplicación. El servidor escucha por defecto en la interfaz local, puerto 4177. Ejecutar `node integrations/checkout-lima/server.cjs`. Las variables opcionales `LISTEN_HOST` y `PORT` cambian la dirección de escucha. La base de datos guarda una huella y un identificador por intento. Respaldarla junto con el servicio. Cuando se pierde una respuesta, un reintento con el mismo identificador busca el borrador existente. Una operación incierta queda pendiente de conciliación.

El metacampo booleano de tienda `decokasa.checkout_lima_activo` habilita el pago desde el formulario. Activarlo después de comprobar una compra completa con Culqi de integración y su recepción en PosCake. `decokasa.contraentrega_lima_activa` controla la opción de adelanto y exige la comprobación adicional de saldo y abono. Ambos indicadores están apagados por defecto.

Ejecutar `node --test integrations/checkout-lima/checkout.test.cjs` para verificar los cálculos, los reintentos y el rechazo de importes incompatibles. Los datos de esas pruebas son ficticios.


### Ensayo de Culqi en Shopify Basic

La ruta firmada `POST /apps/entregas-web/adelanto` calcula todo el pedido con Shopify y el mapa vigente. Solo procesa el adelanto en Culqi Integración. La primera llamada devuelve el importe y la llave pública. La segunda recibe el token de Yape o tarjeta del formulario oficial, verifica el importe y registra la referencia del cargo. La referencia solo se muestra después de una confirmación del proveedor. Una operación incierta queda reservada para conciliación. Un ensayo no crea un pedido comercial ni una orden de despacho.

Habilitar `decokasa.contraentrega_culqi_test` únicamente después de instalar el proxy firmado y configurar en el servidor las llaves de prueba del comercio web (`CULQI_TEST_PUBLIC_KEY` y `CULQI_TEST_SECRET_KEY`). Este indicador es independiente del checkout nativo y de sus depósitos. Con el indicador apagado, el cliente puede revisar el desglose y seleccionar la contraentrega. El formulario informa que el cobro está pendiente de habilitación.
