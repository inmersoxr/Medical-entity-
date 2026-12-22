# Entity Healthcare — Progreso

Referencias [Historia](HISTORIA-ANA-MARTINEZ.md) · [Plan](PLAN-DE-IMPLEMENTACION.md).

| Fase | Estado |
|---|---|
| 0 — Fundamentos y sincronización | Verificada con Workers y D1 locales · commit del bloque «Establish the shared demo session» |
| 1 — Reserva y pago | Verificada en Chromium y D1 locales |
| 2 — Recepción y consulta | Verificada en el modelo |
| 3–10 — Circuito integral | En ejecución progresiva |
| 11 — Entity Core real | Fuera del alcance actual |

## Fase 0

Se revisaron los tres documentos completos, el modelo, las capacidades, las aplicaciones, la persistencia, Blender, el GLB y el workflow de Pages. En CONECTA V2 se comprobó el adaptador por HTTP con sondeo de 2,2 segundos, tokens por actor, inventario remoto, persistencia local para las demás escenas y el servicio de transporte con escrituras condicionadas sobre R2. Healthcare reutiliza el patrón de transporte y concurrencia con un Worker propio y D1.

El modelo conserva el gemelo y las correcciones arquitectónicas de la copia de trabajo. Las sesiones compartidas tienen invitaciones de un uso, identidades asignadas, autoridad de comandos en D1, revisión de concurrencia, idempotencia, reloj y puntos de control. Las entradas por aplicación admiten `?app=`; la sesión compartida fija el actor desde el servidor. El escenario local de Pages sigue siendo un ensayo independiente. El universo inicial deriva de registros sintéticos que incluyen 160 consultorios, 180 profesionales, 128 camas, 8 quirófanos, 450 empleados, 8.000 pacientes y un año de actividad.

`npm test` pasó ocho verificaciones de modelo. `node tests/shared.mjs` pasó con Wrangler local y tres contextos separados de Chromium. Probó propagación sin recarga, invitación de un uso, acceso denegado, dos escrituras concurrentes, aislamiento, reloj y restauración de punto de control. Los teléfonos y tabletas físicas quedan pendientes. Wrangler confirmó falta de sesión autenticada en Cloudflare. Falta aprovisionar la base remota y verificar el Worker publicado desde Pages. La fase 11 queda excluida.

## Etapa 1 — Reserva y pago

Ana reserva cirugía general con la Dra. Vega en el consultorio 304 de la Torre I, paga y recibe un comprobante con QR. El modelo prueba pago rechazado, pago repetido, conflictos de horario, reprogramación y devolución. La reserva pagada se verificó en distintas sesiones Chromium con D1 local, y el consultorio tiene ancla en el GLB regenerado.

## Etapa 2 — Recepción y consulta

Recepción valida el código y registra la espera. La médica llama a Ana, abre la consulta, registra antecedentes privados y emite las dos órdenes. Se verificaron un código inválido, la notificación, los permisos y la entrega a diagnóstico con `node --test tests/ana.mjs`. La cámara física queda pendiente; el código escrito está disponible en la interfaz.
