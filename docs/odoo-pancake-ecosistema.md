# Odoo y Pancake: opciones de integración (nota de investigación)

Fecha: 01/12/2026. **Solo investigación**: no se instaló, compró, conectó ni probó nada. Ninguna opción está aprobada; se conserva como referencia para integrar Odoo y Pancake al ecosistema en fases posteriores. Fuentes públicas consultadas: GitHub, Odoo Apps Store y documentación de Pancake.

## Conclusión

No existe una integración oficial entre Odoo y Pancake. Hay módulos comerciales de terceros en Odoo Apps y repositorios abiertos, casi todos de desarrolladores vietnamitas. Pancake ofrece dos APIs distintas, con credenciales separadas:

- **Pancake POS**: pedidos, inventario, clientes y envíos. Base `https://pos.pages.fm/api/v1`. La clave se genera en POS → Configuración → API. Documentación: [api-docs.pancake.vn](https://api-docs.pancake.vn/en).
- **Pancake inbox / CRM (pages.fm)**: páginas, conversaciones, mensajes, etiquetas y clientes. Documentación: [developer.pancake.biz](https://developer.pancake.biz/) y [webhook](https://developer.pancake.biz/webhook).

Activar el webhook de una página consume una conexión de la suscripción de Pancake (ver `docs/pancake-botcake-integration.md`).

## Módulos de Odoo Apps (licencia OPL-1, de pago)

Publicados **solo para Odoo 19.0** al 01/12/2026: las fichas 17.0 y 18.0 devuelven 404. La instancia prevista de DECOKASA es Odoo.sh **18.0+e**, así que ninguno sirve tal cual sin migrar de versión o pedir un port al autor. Precios no verificados.

| Módulo | Autor | Alcance |
|---|---|---|
| [Pancake POS Integration](https://apps.odoo.com/apps/modules/19.0/biz_pancake_pos) `biz_pancake_pos` | bizapps.vn | Mapeo de productos/variantes, almacenes, estados de pedido, métodos y estados de pago y transportistas. Inventario bidireccional, pedidos por webhook, creación y conciliación de pagos, devoluciones y entregas, sincronización programada y multiempresa. Depende de Inventario, Facturación y Discuss. |
| [Pancake Base](https://apps.odoo.com/apps/modules/19.0/biz_pancake_base) `biz_pancake_base` | bizapps.vn | Base del anterior: cola de eventos con reintentos y registro de cada solicitud con Pancake. |
| [Pancake Connector](https://apps.odoo.com/apps/modules/19.0/pancake_connector) `pancake_connector` | UncleCat | Inbox/CRM: páginas, conversaciones, comentarios, clientes, etiquetas y estadísticas por página; responder desde Odoo; sincronización cada 15 min o por webhook; multiempresa. Según su ficha, **no** sincroniza pedidos, POS ni llamadas. |

**Riesgo para DECOKASA**: el contrato vigente prohíbe que una solicitud web cree pedidos, reserve o modifique inventario. Un conector POS bidireccional como `biz_pancake_pos` toca stock y pedidos. Antes de evaluarlo hay que definir qué sistema manda en inventario (Odoo, según las decisiones actuales) y probarlo en el entorno de pruebas de Odoo.

## Repositorios abiertos de referencia

Odoo + Pancake:

- [VikaKhang286/crm-duyan-v6](https://github.com/VikaKhang286/crm-duyan-v6): CRM sobre **Odoo 18.0**. El módulo `CRM_DAC` sincroniza conversaciones de Pancake (Facebook, Instagram, Zalo) con los modelos `page.fm.page/conversation/message/tag`. Vincula clientes con `res.partner`, guarda tokens por usuario y mide KPI diarios por vendedor. Incluye sincronización masiva y continua, mapeo de personal y pruebas. Es la referencia abierta más útil para la versión 18. Versiones previas: [AnHuynh1103/DuyAn_CRM](https://github.com/AnHuynh1103/DuyAn_CRM) y [TysonNg/Odoo_CRM_addons](https://github.com/TysonNg/Odoo_CRM_addons). Licencia por revisar antes de reutilizar código.
- [bneuronofficial-rgb/performance-marketing-app-v2](https://github.com/bneuronofficial-rgb/performance-marketing-app-v2): Next.js que cruza Meta Ads con ventas de Odoo y Pancake para atribuir ingresos.
- [jhojaliz-cloud/sportstore_api](https://github.com/jhojaliz-cloud/sportstore_api): API mínima en Python entre Botcake y Odoo SaaS (experimental).

Ecosistema Pancake (API, MCP, webhooks):

- [nguyennguyenit/pancake-pos-mcp](https://github.com/nguyennguyenit/pancake-pos-mcp): MCP de Pancake POS, 23 herramientas (pedidos, inventario, CRM).
- [tranquan2206/pancake-chat-mcp](https://github.com/tranquan2206/pancake-chat-mcp) y [tranquan2206/pancake-pos-mcp](https://github.com/tranquan2206/pancake-pos-mcp): inbox y POS por separado.
- [minitaisama/pancake-mcp](https://github.com/minitaisama/pancake-mcp): MCP, CLI y skill para Pancake y diagnóstico de chat.
- [aiecosvietnam/aiecos-social-crm](https://github.com/aiecosvietnam/aiecos-social-crm): plantilla de Pancake a Supabase, con panel y MCP.
- [epoxyteam/pancake-client-sdk](https://github.com/epoxyteam/pancake-client-sdk): SDK JavaScript de la API POS.
- [trananhhh/pancake-webhook-relay](https://github.com/trananhhh/pancake-webhook-relay): reenvío de mensajes en tiempo real a un webhook.
- [nguyenlanh282/mcp-getfly-sync](https://github.com/nguyenlanh282/mcp-getfly-sync): sincroniza Pancake POS y Chat con otro CRM. Sirve como patrón para Odoo.
- [VuHongVi/ecommerce-analytics-pipeline](https://github.com/VuHongVi/ecommerce-analytics-pipeline): Pancake POS + Meta Ads con n8n y SQL Server.
- Nodos n8n: [nguyenthieutoan/n8n-nodes-pancake-official](https://github.com/nguyenthieutoan/n8n-nodes-pancake-official) y [xuantan97/n8n-nodes-pancake.vn](https://github.com/xuantan97/n8n-nodes-pancake.vn).
- En español: [laestrategiamd/plugins-botcake](https://github.com/laestrategiamd/plugins-botcake), plugin de Claude Code para Botcake, Webcake, CRM y POS.

Intermediarios citados en la web, sin evaluar: AntBuddy (tiene páginas de integración con Pancake POS y con Odoo por separado) y woku (conector Pancake orientado al recorrido del cliente, no a Odoo).

## Rutas posibles (por decidir)

1. **Conversaciones y clientes en Odoo**: tomar como base `pancake_connector` (requiere Odoo 19) o un módulo propio en Odoo.sh 18 inspirado en `CRM_DAC`.
2. **Pedidos e inventario POS ↔ Odoo**: `biz_pancake_pos` (Odoo 19) o un servicio propio. Solo después de fijar la autoridad de inventario y sin romper la regla de no crear pedidos desde la web.
3. **Servicio intermedio** (Firebase, n8n u otro) que reciba webhooks de Pancake y escriba en Odoo por su API externa. Credenciales en el servidor, eventos idempotentes y conciliación.

## Antes de elegir

- Confirmar la versión real de Odoo de producción y pruebas, y si se planea migrar a la 19.
- Pedir precio, soporte y compatibilidad 18.0 a bizapps.vn y UncleCat.
- Revisar licencias antes de reutilizar código abierto.
- Decidir qué equipo, página y número de Pancake se integran primero y su relación con los CRM internos (detalle en la memoria privada del proyecto, no en este repositorio).
- Probar en el entorno de pruebas de Odoo, nunca en producción.
