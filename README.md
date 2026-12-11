# DECOKASA · tema Shopify 0.1.0

**Regla inamovible:** un único tema Shopify, el oficial existente `WEB-DECOKASA-2026-ALFIN/main` (`188927803629`). No crear, duplicar ni reutilizar temas paralelos. Cada landing se integra dentro de ese tema. Las pruebas se hacen en una rama secundaria y vista previa local, sin borradores ni versiones de prueba en Shopify; después se integra en main y se actualiza el tema oficial según las autorizaciones vigentes. Ver [AGENTS.md](AGENTS.md).

Tema oficial conectado a GitHub/main. La compra usa el carrito y el checkout de Shopify. La disponibilidad de medios de pago depende de la configuración de la tienda. El Libro de Reclamaciones mantiene su receptor independiente.

## Libro de Reclamaciones

La [carpeta central del Libro de Reclamaciones](integrations/libro-reclamaciones/README.md) reúne el índice de sus componentes, la copia de seguridad, el programa de Google y las instrucciones para verificarlo o recuperarlo. El registro de clientes permanece privado en Google Drive; no se guarda en este repositorio público.


## Recorrido
Inicio → catálogo o ficha de producto → carrito de Shopify → datos de contacto, entrega y pago. Usar el carrito o abrir el checkout no confirma un pedido ni dispara un evento de compra.

SPC y PVC tienen dos accesos por producto (26–27/11/2026): `/products/piso-spc` y `/products/piso-pvc` abren la ficha convencional con calculadora; al añadir `/landing` conservan su landing para anuncios. Usar la ruta terminada en `/landing` en publicidad y la base en el catálogo. La ruta determina la vista; los parámetros de campaña no la cambian. Variantes, precios y existencias son compartidos. [Configuración SPC](docs/landing-spc.md) y [PVC](docs/landing-pvc.md).


## Archivos
- `templates/product.landing-spc.json`: sirve la ficha convencional con calculadora y la landing publicitaria según `snippets/flooring-route-view.liquid`. Conserva la composición del PSD y las calculadoras existentes. [Guía de configuración SPC](docs/landing-spc.md).
- `templates/product.landing-pvc.json`: sirve la ficha convencional con calculadora y la landing publicitaria según `snippets/flooring-route-view.liquid`. Mantiene un producto con 20 acabados, 36 planchas / 5 m² por caja. [Guía y estado PVC](docs/landing-pvc.md).
- `templates/index.json`: portada multimarcas editable; imagen principal y colección destacada.
- `templates/collection.json`: catálogo adaptable con marcas, filtros nativos vendor/type cuando estén configurados, ordenación, tarjetas y paginación.
- `templates/product.json` muestra la galería, las variantes y la cantidad. `sections/dk-cart.liquid` presenta el mismo resumen en la página del carrito y en el panel.
- `templates/page.pvc.json` + `sections/pvc-landing.liquid`: plantilla antigua de página PVC, conservada como alternativa independiente. El nuevo producto `piso-pvc` utiliza `product.landing-pvc`.
- `assets/decokasa-interface.js` gestiona el carrito y los favoritos. `assets/decokasa.js` mantiene las calculadoras y la navegación.
- `assets/product-detail.css` / `.js`: galería, variantes y cantidad de la ficha; se cargan solo donde se utiliza. [Guía para administrar la ficha](docs/product-detail.md).
- `assets/favicon.png`: símbolo DECOKASA transparente usado como favicon en todas las páginas del tema.
- `docs/request-contract.json`: propuesta de contrato para Odoo/CRM y medición; aún sin implementación de transporte.


## Configuración pendiente
Moneda de tienda PEN/Perú. Cargar catálogo real y fotos; precios y promociones por definir. Nunca inferir stock de Odoo a partir de disponibilidad Shopify.
Metacampos propuestos: `decokasa.coverage_m2` (decimal, producto o variante, m² por caja); `decokasa.landing_url` (URL relativa de landing, si usa página interna en lugar del producto). Para SPC y PVC, conservar `decokasa.landing_url` vacío: el catálogo debe enlazar la URL base del producto, mientras que los anuncios utilizan su ruta terminada en `/landing`.
Asignar SKU único por variante, unidad/almacén y mapeo Odoo tras validación. El calculador requiere rendimiento válido; no usa un rendimiento ficticio en el tema. La cobertura PVC debe corresponder a la presentación seleccionada.
El cliente completa el contacto y la dirección en Shopify. El mapa permite consultar una estimación y no modifica la tarifa de Shopify. Nunca guardar datos personales en enlaces, eventos o almacenamiento local del tema.


## Verificación
Ejecutar `npm run sync:preview` y `npm test` con las dependencias instaladas. Para la prueba aislada de Chrome, instalar playwright-core 1.55.0 en un directorio temporal y poner sus dependencias en NODE_PATH. Ejecutar `node tests/cart.chromium.cjs`. El navegador usa respuestas locales en tres tamaños de pantalla y termina al comprobar la intención de pago, sin iniciar una compra real.
27/11/2026: 102 pruebas del tema y 24 casos del Libro de Reclamaciones aprobados; respaldo íntegro y 13 archivos validados oficialmente. Once vistas locales y ZIP de 217 archivos actualizados. Ambas experiencias SPC/PVC se comprobaron a 320, 393 y 1440 px. PVC tiene 20 ambientes diferentes y SPC 11 variantes con sus ambientes; las miniaturas conservan la textura original. SPC aplica precios por cantidad: 12 m² sin cortes equivalen a 6 cajas y S/540; PVC conserva los tres precios pendientes. Estado de publicación en [avances](docs/progress.md).

Antecedente del 05/11/2026:
`npm test` aprueba 49 pruebas, entre lógica, navegación Liquid y pruebas DOM (filtros, variantes, galería por color, solicitud combinada, meta automática del regalo, formulario, consentimiento, ficha y landings SPC/PVC). Shopify Theme Check CLI 5.0.1 sin hallazgos; ocho HTML y ZIP de 166 archivos verificados. Ficha y landings SPC/PVC revisadas en escritorio y celular sin desbordamiento. SPC publicado conserva la geometría, imágenes y enlaces móviles; navegación, capas, acabados y calculadora de escritorio comprobados. Reintentos conservan referencia solo en la página actual. Pendiente: datos comerciales del catálogo y recepción idempotente en Odoo. PVC conserva los 20 acabados aprobados: SKU completos y 17 precios FD de S/ 99 por caja verificados el 05/11; tres tarifas LQ pendientes. Stock configurado por instrucción del usuario: 10 000 cajas por SKU, 200 000 en total, con seguimiento activado. [Datos aplicados a Shopify](docs/pvc-product-data.json). Producto activo y publicado: https://decokasaperu.myshopify.com/products/piso-pvc. Los 49 cambios de su landing están sincronizados desde `a61758a` en el tema oficial existente; corrección de instalación `a2b77bc` preservada en la integración SPC. URL pública verificada en móvil y escritorio; catálogo, cálculo y consulta por WhatsApp funcionan.


## Diseño según el mockup original

Cabecera con buscador, menú de categorías, banner negro/amarillo, cuatro marcas (DECOKASA, Xion, Biflex y Mundo Baby) y franja promocional adaptados a la imagen del 02/10/2026. Siete artes independientes regenerados con image_gen sustituyen los recortes del mockup y se entregan en WebP de alta resolución (1860–2172 px de ancho). Textos y botones siguen siendo HTML. DECOKASA muestra pisos PVC y SPC, paneles PVC, wall panel, alfombras y artículos para el hogar en una imagen propia con el logo integrado. Las tarjetas se distribuyen en cuatro columnas en escritorio, dos en tabletas y una en celular. Solo se mantiene el bloque mayorista inferior. La cabecera admite logo propio; la sección Inicio admite banner y cuatro tarjetas. Se adaptó el texto comercial al flujo con asesor y sin pagos en línea. Prompts en `docs/image-prompts.json`; dimensiones, peso y codificación en `docs/image-assets.json`.

Fuentes de arquitectura: https://shopify.dev/docs/storefronts/themes/architecture y https://shopify.dev/docs/api/liquid/filters/link_to_vendor .

La franja superior de servicios permanece fija al desplazarse. La portada incluye un botón flotante de WhatsApp que abre el chat con un mensaje prellenado para que el visitante lo revise y lo envíe manualmente. Número configurado: Perú, `+51 941 599 516`. No se envía nada automáticamente. La vista móvil local está en `preview/DECOKASA-movil.html` y muestra el inicio dentro de un marco de teléfono de 390 × 844 px.


## Registro del proyecto

- [Decisiones actuales y arquitectura](docs/project-context.md).
- [Avances, pruebas y pendientes](docs/progress.md).
- [Fuentes de SKU, imágenes y precios — solo lectura](docs/catalog-sources.md).
- [Documentos de planificación y esquemas](docs/planning/README.md).
- [Referencia visual inicial](docs/references/mockup-inicial-decokasa-2026-10-02.jpeg).
- [Demostración navegable](preview/DECOKASA-inicio.html): descargar el repositorio y abrir este HTML en el navegador; GitHub muestra su código.
- [Vista móvil de la portada](preview/DECOKASA-movil.html): abrir este HTML en el navegador para verla dentro de un marco de teléfono. Para la tienda conectada, usar la vista móvil del editor de temas Shopify.
- El ZIP de la versión 0.1.0 es histórico. Para generar el paquete actual comprimir assets, config, layout, locales, sections, snippets y templates desde la raíz. El destino oficial sigue siendo GitHub/main.


## Reproducir las verificaciones

Con Node.js 20 o superior: `npm ci` y `npm test`. Incluye pruebas de lógica, seis pruebas de navegación Liquid y la prueba DOM simulada; esta última no comprueba presentación visual ni validación nativa de formularios.

Con Python 3: `python scripts/verify_store.py` revisa las once páginas, enlaces, anclas, IDs, JSON y esquemas de secciones y regenera el ZIP del tema a partir del código actual.

Después de cambiar portada/cabecera/catálogo/estilos: `node scripts/sync_preview.cjs` regenera las vistas locales desde las secciones Liquid y copia los recursos; luego ejecutar el verificador y las pruebas. La demostración conserva su catálogo ficticio.

Shopify Theme Check: `npx @shopify/cli theme check --path . --output json`. La herramienta no requiere conexión a la tienda para esta revisión estática. `.shopifyignore` excluye documentos, pruebas, vistas y herramientas del tema.


## Catálogo — 09/10/2026

Estructura visual publicada en el tema activo conectado a GitHub/main mientras llegan los productos de Odoo. [Catálogo en Shopify](https://ruik4d-dn.myshopify.com/collections/all), verificado en escritorio y celular; colección real todavía vacía. Abrir `preview/catalogo.html` para explorar los cinco ejemplos ilustrados, filtros, búsqueda y fichas. Tres columnas en escritorio y dos en celular; precio a consultar. Shopify utiliza sus productos reales: los ejemplos no se importan. Los filtros y la ordenación reales usan Shopify y requieren configuración/pruebas con el catálogo final. El ZIP contiene la misma estructura del tema.


## Administrar marcas y categorías sin código

1. Tienda online > Temas > Editar tema > Configuración del tema > **Catálogo y navegación**: selecciona y ordena las colecciones de marcas y categorías. La misma selección alimenta cabecera y catálogo. Sin selección conserva las colecciones iniciales disponibles.
2. En **Inicio multimarcas**, cambia fotos y selecciona la colección de destino de cada tarjeta. No es necesario escribir URLs.
3. **Productos > Colecciones** administra nombres, imágenes y origen de productos. Las nueve colecciones creadas están vacías y todavía sin condiciones automáticas; confirmar los campos de Odoo antes de configurarlas. El registro de IDs y pendientes está en `docs/catalog-collections.json`.

El catálogo usa Liquid, ordenación, filtros y paginación de Shopify. No añade aplicaciones ni llamadas a Odoo al cargar. Rendimiento con productos y fotos reales pendiente de medición.



## SPC — mockup actualizado del 27/10/2026

Rediseño local proporcional de 1080 × 10004, once secciones y 66 cajas. Consultar `docs/progress.md` para estado y pendientes, `docs/landing-spc-layout.json` para geometría y `docs/landing-spc-assets-20261027.json` para recursos/fuente. Vista generada: `preview/landing-piso-spc.html`; paquete: `releases/DECOKASA-tema-0.1.0.zip`. La muestra activa sellos/testimonios identificados como pendientes; el tema los condiciona a contenido validado. Sin publicación de esta revisión.
