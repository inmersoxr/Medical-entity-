# Entity Healthcare — Progreso

Referencias [Historia](HISTORIA-ANA-MARTINEZ.md) · [Plan](PLAN-DE-IMPLEMENTACION.md).

| Fase | Estado |
|---|---|
| 0 — Fundamentos y sincronización | Verificada con Workers y D1 locales · commit del bloque «Establish the shared demo session» |
| 1 — Reserva y pago | Verificada en Chromium y D1 locales |
| 2 — Recepción y consulta | Verificada en el modelo |
| 3 — Estudios diagnósticos | Verificada en el modelo |
| 4 — Planificación quirúrgica | Verificada en el modelo |
| 5 — Preparación y admisión quirúrgica | Verificada en el modelo |
| 6 — Intervención y liberación de sala | Verificada en el modelo |
| 7 — Cuidados intensivos | Verificada en el modelo |
| 8 — Traslado y hospitalización | Verificada en el modelo |
| 9 — Operaciones y seguridad espacial | Verificada en el modelo |
| 10 — Alta y continuidad | Verificada en el modelo |
| 11 — Entity Core real | Fuera del alcance actual |

## Fase 0

Se revisaron los tres documentos completos, el modelo, las capacidades, las aplicaciones, la persistencia, Blender, el GLB y el workflow de Pages. En CONECTA V2 se comprobó el adaptador por HTTP con sondeo de 2,2 segundos, tokens por actor, inventario remoto, persistencia local para las demás escenas y el servicio de transporte con escrituras condicionadas sobre R2. Healthcare reutiliza el patrón de transporte y concurrencia con un Worker propio y D1.

El modelo conserva el gemelo y las correcciones arquitectónicas de la copia de trabajo. Las sesiones compartidas tienen invitaciones de un uso, identidades asignadas, autoridad de comandos en D1, revisión de concurrencia, idempotencia, reloj y puntos de control. Las entradas por aplicación admiten `?app=`; la sesión compartida fija el actor desde el servidor. El escenario local de Pages sigue siendo un ensayo independiente. El universo inicial deriva de registros sintéticos que incluyen 160 consultorios, 180 profesionales, 128 camas, 8 quirófanos, 450 empleados, 8.000 pacientes y un año de actividad.

`npm test` pasó ocho verificaciones de modelo. `node tests/shared.mjs` pasó con Wrangler local y tres contextos separados de Chromium. Probó propagación sin recarga, invitación de un uso, acceso denegado, dos escrituras concurrentes, aislamiento, reloj y restauración de punto de control. Los teléfonos y tabletas físicas quedan pendientes. Wrangler confirmó falta de sesión autenticada en Cloudflare. Falta aprovisionar la base remota y verificar el Worker publicado desde Pages. La fase 11 queda excluida.

## Etapa 1 — Reserva y pago

Ana reserva cirugía general con la Dra. Vega en el consultorio 304 de la Torre I, paga y recibe un comprobante con QR. El modelo prueba pago rechazado, pago repetido, conflictos de horario, reprogramación y devolución. La reserva pagada se verificó en distintas sesiones Chromium con D1 local, y el consultorio tiene ancla en el GLB regenerado.

## Etapa 2 — Recepción y consulta

Recepción valida el código y registra la espera. La médica llama a Ana, abre la consulta, registra antecedentes privados y emite las dos órdenes. Se verificaron un código inválido, la notificación, los permisos y la entrega a diagnóstico con `node --test tests/ana.mjs`. La cámara física queda pendiente; el código escrito está disponible en la interfaz.


## Etapa 3 — Estudios diagnósticos

Laboratorio e imagenología programan, registran llegada, identifican muestra o equipo, procesan y publican. Los borradores quedan en el servicio correspondiente. Ana y su médica acceden al informe sintético tras publicación y pueden consultar la segunda cita. Pasaron 11 pruebas con `npm test` y la compilación web. El informe tiene datos sintéticos consultables; queda pendiente una imagen ecográfica de demostración.

## Etapa 4 — Planificación quirúrgica

La segunda consulta requiere los dos informes. Coordinación descarta QX-01 ocupado, reserva QX-02 con monitor, equipo, instrumental y cama UCI, y entrega tareas a Anestesiología, Esterilización y Enfermería. Se verificó el estado desde la médica, la paciente y Dirección, y el aislamiento del otro modelo profesional con la prueba de etapa 4.


## Etapa 5 — Preparación y admisión quirúrgica

Anestesiología valida indicaciones, Esterilización confirma lote y sala, y Enfermería verifica las dos camas reservadas. Avanzar el reloj al día 7 envía un recordatorio. Admisiones valida el QR y la fecha antes de ocupar la habitación; los controles de enfermería desbloquean el traslado. La prueba verificó rechazo de QR incorrecto, bloqueo por verificaciones incompletas, privacidad y envío único del recordatorio. El controlador local permite avanzar el reloj del ensayo individual.


## Etapa 6 — Intervención y liberación de sala

Enfermería traslada a Ana, Coordinación confirma presencia y ocupa QX-02, y la médica firma el registro simulado. El cierre registra duración, autoriza el traslado UCI, devuelve personal e instrumental y genera limpieza. Se verificó que Calidad no puede liberar la sala antes de confirmar la limpieza. Pasó la prueba de etapa 6.


## Etapa 7 — Cuidados intensivos

UCI recibe a Ana y ocupa la cama. Los controles sintéticos quedan fechados y la médica puede consultarlos. La orden firmada se entrega desde Farmacia, registra una salida de inventario y requiere confirmación de administración por UCI. Pasó la prueba de etapa 7 con verificación de permisos y del estado final de la orden.


## Etapa 8 — Traslado y hospitalización

La médica autoriza el traslado tras revisar UCI y cerrar las órdenes activas. Admisiones verifica la reserva y Enfermería ocupa la habitación, registra la ronda y genera el acondicionamiento de la cama UCI. Alimentación y Lavandería reciben solicitudes separadas. La prueba completó el traslado, la liberación de UCI y ambas entregas.


## Etapa 9 — Operaciones y seguridad espacial

La cámara del corredor genera una observación anónima por permanencia prolongada. Seguridad asigna un agente y registra la verificación presencial de una visita familiar, con hora, resultado y cierre. Se probaron el permiso vigente y la orientación hacia una zona pública cuando la credencial carece de autorización. Dirección ve dónde ocurrió y el resultado operativo.


## Etapa 10 — Alta y continuidad

El alta firmada entrega a Ana el informe, la receta y la próxima cita. Farmacia exige autorización familiar y valida el QR antes de preparar y dispensar. Finanzas consolida y cobra la liquidación simulada. El egreso actualiza habitación, limpieza e inspección. La prueba de etapa 10 pasó desde la reserva hasta la recuperación domiciliaria, con comprobación de recorrido, QR inválido, reposición y recordatorios activados por el reloj.

## Validación transversal

El modelo de Dirección calcula actividad por período y muestra agenda quirúrgica según registros; los enlaces espaciales incluyen las relaciones inversas a los recursos y las tareas visibles. El informe de imagenología incorpora una ilustración ecográfica sintética, servida desde el sitio. Se verificó la cronología completa de Ana en Chromium local, incluyendo cambio de aplicaciones, reloj, persistencia tras recarga, código de retiro, informes y recordatorios. Las pruebas de navegador existentes verificaron además los circuitos generales, el GLB y el tamaño móvil emulado.

La publicación está configurada en GitHub Pages. El ensayo compartido usa el Worker y D1 locales en las pruebas. Wrangler confirmó que esta sesión carece de autenticación en Cloudflare, y la integración de GitHub devuelve HTTP 403 al consultar o configurar la infraestructura mediante variables o secretos. Se necesita una cuenta de Cloudflare autorizada para publicar un Worker persistente con D1. Sigue pendiente la verificación en dispositivos físicos.

Se corrigieron el censo de personal de los ensayos nuevos y la etiqueta accesible del QR, y se incorporaron la confirmación quirúrgica de la médica y el control intraoperatorio de Anestesiología. El controlador muestra qué operaciones del capítulo ya ocurrieron basándose en eventos del modelo. El navegador puede ejecutar el mismo recorrido completo usando IndexedDB o una sesión Worker con un contexto por participante mediante `DEMO_API`.

Durante el recorrido de navegador con D1 se detectó que una operación podía persistir antes de que apareciera la confirmación. El cliente compartido usa ahora la proyección devuelta por el comando confirmado, sin esperar una segunda lectura. La prueba integral conserva un contexto aislado por participante y cierra las pestañas inactivas mientras alterna aplicaciones. La prueba de sincronización simultánea sigue verificando varios contextos abiertos sin recargar.

## Rediseño de aplicaciones

Las aplicaciones tienen entradas por perfil y vista. La portada del paciente prioriza la cita, el QR y la orientación. Los perfiles asistenciales parten de la agenda y las tareas asignadas. Dirección reúne capacidad, actividad, novedades y gemelo con detalle contextual. Admisiones abre capacidad por torre, piso y habitación, y las búsquedas y colecciones paginadas mantienen accesible el resto de la operación.

El gemelo conserva el Blender y el GLB del campus. El mapa admite búsqueda de espacios, capas combinables y operaciones desde el detalle según las capacidades del perfil. Presentation Studio abre desde Dirección y conserva los once capítulos con reloj, narración, aplicaciones protagonistas, seguimiento de acciones, puntos de control y reinicio. El ensayo local usa IndexedDB y el compartido conserva Worker y D1.

Se compararon capturas reales con las tres referencias de interfaz. La verificación de navegador recorrió las aplicaciones a 1440, 834 y 390 píxeles y comprobó QR móvil, navegación de camas y restauración desde Studio. Pasaron las 19 pruebas del modelo, la regresión institucional y la verificación de sincronización con D1 local. El despliegue de un Worker público requiere acceso autorizado a Cloudflare.

## Gemelo digital operativo

Se conservan las cuatro envolventes y niveles del campus. El fit-out demostrativo incorpora consultorios, hospitalización, quirófanos, UCI, imagenología, laboratorio, triaje, farmacia, enfermería, administración, esterilización, logística, subsuelos y terrazas. La planta baja de la Torre II conserva farmacia y recepción conforme a la resolución municipal. Los consultorios 301 y 302 y la sala de espera de su tercer piso proceden de un levantamiento académico. Se conservaron las ubicaciones del recorrido de Ana y los usos sin plano confirmado son representativos.

El archivo Blender editable contiene anclas estables para 160 consultorios, 128 camas, ocho quirófanos, equipos y dispositivos espaciales. El visor carga la envolvente y un GLB de detalle por planta, con proyección isométrica, navegación de la torre al espacio y capacidades autorizadas en contexto. Se adaptaron el escritorio metálico y la silla de ruedas de Poly Haven con licencia CC0 y se incorporó una biblioteca editable de componentes.

Seguridad muestra seis capturas sintéticas asociadas a sus cámaras. Los recuadros y marcadores se dibujan desde observaciones de Entity; la permanencia en el pasillo activa una incidencia que se asigna, verifica y resuelve en las aplicaciones existentes. El estudio de Ana enlaza los espacios a sus capítulos y las pruebas verifican ubicaciones de consulta, quirófano, UCI y seguridad dentro del mismo recorrido.

## Personal y observaciones vinculadas

Personal agrupa 450 identidades persistentes en 15 familias y admite búsqueda por nombre o identificador, filtros de departamento, equipo, torre, piso y estado. La cobertura y los indicadores de Dirección se calculan desde turnos y asignaciones. Las fichas usan pestañas de información institucional, responsabilidades, turnos y acreditación según el perfil. Las fotografías de ejemplo son sintéticas; el resto del directorio usa iniciales.

El registro simulado del vestíbulo enlaza un recuadro y un indicador espacial con la ficha de Valeria Santos. La ubicación observada y su hora se muestran por separado del puesto asignado. Dirección puede seguir sus asignaciones hasta la habitación y encontrar la misma entidad en Personal. Seguridad obtiene la ficha de identificación institucional, con información asistencial y laboral reservada. No se ejecuta reconocimiento facial. La detección en el pasillo quirúrgico conserva su identificador anónimo y el circuito funcional de verificación de acceso.

## Fidelidad de las aplicaciones y nuevas plantas del gemelo

La raíz de Pages abre el portal con trece enlaces independientes. Los perfiles adicionales siguen disponibles en el selector y las invitaciones siguen identificando a cada participante. Las pantallas de Mi Santa Ana, Portal Médico, Recepción, Enfermería, Laboratorio, Imagenología, Quirófanos, Farmacia, Operaciones y Dirección tienen secuencias visuales específicas. El portal móvil de paciente mantiene los seis accesos, el retrato usado en las fichas y la cita vinculada al QR. Dirección muestra cinco indicadores operativos agregados en móvil y conserva el gemelo, la selección espacial y el contexto simultáneos en escritorio. Los estados y contadores proceden de Entity; una reproducción inicial puede mostrar colas vacías hasta que el ensayo produzca los registros.

El archivo Blender conserva las torres y sus anclas. El nuevo trazado distingue galerías de consulta, corredores con núcleos de enfermería y alas de atención alrededor de áreas públicas o clínicas de proporciones distintas. El equipamiento incorpora perfiles articulados, barandas curvas y luminarias quirúrgicas; la biblioteca añade cinco muebles de Poly Haven con licencia CC0. Se mantienen los lotes de detalle por piso, con un único modelo compartido por Dirección, Seguridad y demás aplicaciones. Las capturas de cámara y la identificación continúan siendo sintéticas. Las plantas sin levantamiento se mantienen como distribuciones demostrativas.

La comparación utiliza capturas de las trece aplicaciones en tres formatos y capturas adicionales con citas, órdenes y tareas producidas en el ensayo. En el gemelo se comprueban la vista isométrica, los anclajes de recursos, la carga por piso y el recorrido operativo desde la cámara hasta Personal. Las pruebas de navegador de Ana y las pruebas de sincronización siguen ejecutándose sobre el modelo original.

## Consolidación operativa de Santa Ana

Se inspeccionó la rama `mockup-v2` de CONECTA en la revisión `1d5af7e`. Se aplicaron sus patrones de espacios por participante, navegación contextual, revisión de precio, pago, comprobante QR y propagación transaccional. Se mantuvo un checkout propio de Santa Ana y se retiró Presentation Studio del portal y de la navegación ordinaria. El controlador técnico sigue disponible por enlace directo para pruebas del reloj y del caso Ana.

Dirección mantiene su identidad cuando consulta departamentos. Cada departamento dispone de perspectivas de resumen, personal y turnos, actividad y espacios. La aplicación de enfermería diferencia coordinación de una cuenta individual con asignaciones, y el modelo filtra registros personales y acciones. La migración versionada suma actividad inicial sin sustituir estados, citas ni recibos existentes. Laboratorio e Imagenología parten con órdenes en varias fases y resultados consultables, incluida una imagen ficticia. Persisten registros enlazados de consultas, hospitalización, farmacia, quirófano, operaciones y seguridad.

El circuito de Emergencias tiene puestos de llegada, triaje y atención médica. Registra llegadas a pie y en ambulancia, prioridad decidida por personal, asignación de box, observación, órdenes urgentes, enlace a Farmacia, destinos asistenciales, limpieza e inspección antes de liberar el box. Dirección obtiene capacidad, espera y actividad desde los mismos registros. El circuito se probó sin cita, pago ni capítulos.

Emergencias, Imagenología y Laboratorio tienen pilotos de distribución demostrativa en Blender. Se modelaron accesos, galería, estación, boxes de tamaños distintos, sala de control, cámaras diagnósticas y zonas de trabajo, con geometrías referenciadas a Entity. Las instalaciones existentes y las distribuciones verificadas se documentan por separado. El resto de las plantas conserva la base demostrativa previa.

Cloudflare sigue fuera de publicación compartida. Wrangler confirmó que el entorno carece de autenticación y GitHub respondió HTTP 403 al intentar consultar las variables de Actions. Se conserva el Worker con D1 para pruebas en una instancia local.

La primera entrega de consolidación corresponde a `fb788d2`. La revisión posterior incorpora pacientes sintéticos por identidad, corrige la asociación a una cama en la migración y refina el piloto de Imagenología con áreas de espera, preparación y control. El registro de procedimientos y las imágenes usan únicamente datos simulados. La diferencia más visible respecto del objetivo gráfico sigue siendo el nivel de acabado arquitectónico de las plantas ajenas a los pilotos y la menor densidad de detalle constructivo.

La última revisión de la planta diagnóstica sitúa la espera y los locales, las salas de imagen y el laboratorio frente a una galería común. En el laboratorio, toma de muestras, química, hematología y apoyo se organizan a ambos lados de una circulación propia. Se compararon los renderizados nativos con las referencias y se conservaron los identificadores de sala y equipo para la selección en Three.js.

## Revisión de los cortes clínicos

Emergencias diferencia la mesa de exploración de triaje, la camilla de traslado y el lecho de observación. Se modelaron ruedas y frenos, bastidores, barandas, monitores, soportes de infusión, cabeceros de gases, cortinas y carro de reanimación. El laboratorio utiliza mobiliario y equipos distintos por puesto, con analizadores, microscopios, centrífuga, tubos en gradillas, micropipetas, lavamanos y butacas de extracción.

La exportación transforma las subpiezas de mobiliario al sistema de coordenadas de su ancla espacial más cercana. Así las piezas agrupadas en Blender aparecen también en el visor. Una prueba verifica que los dos archivos de planta contienen equipamiento conectado a anclas del campus. El visor encuadra el espacio seleccionado con las dimensiones de su geometría y orienta la cámara hacia su frente. Los cortes muestran una distribución representativa.

En pantallas estrechas la ficha del espacio aparece debajo del lienzo. Los enlaces directos conservan el encuadre y dejan visible el corte en vez de cubrirlo con un panel. Las capturas publicadas en `media/isometricos/` proceden del archivo Blender y se renderizaron sin rótulos para revisar si el mobiliario distinguía los usos.

## Revisión en Blender de Hospitalización · fa92c53

[Render isométrico](revision/hospitalizacion.png) · [Planta completa](revision/planta.png) · [Modelo y verificación](revision/README.md)

Piloto de la habitación 301, Torre I. Distribución demostrativa de cuatro camas con vínculos al catálogo. Se revisaron el encuentro del mostrador con el tabique, una cabecera sobre vidrio, la orientación de las sillas, las puertas, los pasamanos y la visibilidad del mobiliario al ocultar la fachada. La vista cenital conserva todos los muros.

Blender 4.3.2, Cycles, 1600 × 1600. La comprobación de 1275 objetos geométricos pasó con los límites descritos en la revisión. Se verificó acceso peatonal a cuatro camas y npm test pasó 24 pruebas. La comparación visual con la imagen del chat aún muestra diferencias en el perfil exterior, el control central, las mamparas y el detalle del equipamiento. No se generó una lámina lado a lado con el original. Pendiente de aceptación visual y extensión a los demás servicios. Sin exportación GLB ni cambio en la aplicación publicada.

### Hospitalización · segunda revisión funcional

[Isométrico y planta](revision/README.md). Cuatro dormitorios con baño privado, dos puestos de control, espera, preparación y apoyo separados. Se corrigieron interferencias de la aproximación lateral y el giro de camilla junto al control. Blender verificó 1265 objetos, seis vínculos de catálogo y recorridos con correderas abiertas. El piloto conserva el padre lógico de las cuatro camas. Sin exportación web ni validación de los restantes departamentos.

## Estudios de Emergencias, Quirófanos, UCI e instalaciones diagnósticas

[Índice de renders, plantas, archivos Blender y pruebas](revision/SERVICIOS.md). Se revisaron cinco escenas representativas. Cada escena conserva los identificadores de sus recursos existentes y el equipamiento adicional se mantiene como geometría. La planta quirúrgica corresponde a los dos quirófanos de Torre III. Las comprobaciones geométricas incluyen recorridos de camillas, maniobras en tramos cubiertos, acceso lateral en UCI, y distribución de bandejas en Laboratorio. Las 24 pruebas del modelo de Entity pasaron.

En esta etapa los dos estudios diagnósticos se desarrollaron por separado. El encaje conjunto se describe en la actualización de planta baja.

## Interiores interactivos y operación de Dirección

El gemelo carga trece interiores detallados en el mismo visor. Se integraron los seis estudios aprobados y se añadieron Recepción, Consulta 304, Habitación 204, Farmacia, Esterilización, Monitoreo y Logística. Cada escena conserva su jerarquía de Entity. Para seleccionar recursos y consultar acciones se usa el mismo contexto operativo del gemelo. Dirección abre los servicios directamente y conserva la perspectiva por torre y planta.

Los GLB se generan con `scripts/build-spaces`. La prueba de modelo verifica jerarquía, geometrías seleccionables y muros de corte. Se verificaron los pasos críticos de los siete estudios nuevos en Blender y se recorrieron los trece interiores en Chromium sobre la compilación de producción. Las acciones clínicas, diagnósticas y de seguridad espacial permanecen en las aplicaciones de Entity.

[Escenas, plantas y pruebas](revision/SERVICIOS.md) · [Capturas de la aplicación](revision/INTERFAZ.md)

### Planta común de Torre III y ampliación de servicios

Imagenología, Laboratorio, ascensores y local comparten la planta baja. Su GLB se coloca sobre la huella de Torre III con el origen, la orientación y el desplazamiento del modelo de campus. Se conservan los anclajes del equipo de imagen y del analizador. La escena usa una recepción y espera comunes y una galería interna para muestras. Los antiguos estudios detallados siguen accesibles en el índice. El reparto interior es representativo.

Se integraron además el bloque de seis quirófanos de Torre IV, las dos cafeterías, Administración y Dirección, Auditorio, Consulta Externa, Hospitalización y el Área Técnica de Torre II. El bloque quirúrgico abre desde su propia planta como interior de detalle. Los renders isométricos y cenitales de las nueve escenas están junto a los archivos editables. Blender comprueba anclajes y los pasos críticos definidos para cada escena. Las pruebas del modelo recorren también Ana Martínez y Emergencias. [Renders, archivos y fuentes](revision/SERVICIOS.md)

La compilación y las suites de modelo, Ana Martínez y Emergencias pasaron. En Chromium se comprobó el retorno a planta, la consulta de equipos y el uso en tamaños de escritorio, tableta y móvil emulados. Coinciden en una geometría común los departamentos de Torre III PB. Los demás estudios tienen su ubicación operativa y su propia escala. Continúa pendiente la sincronización mediante un Worker público de Cloudflare y D1 remoto.

### 30 de diciembre de 2026 · Continuidad asistencial y revisión de interfaces

[Galería comparativa, recorridos y capturas por perfil](revision/UX.md) · [Directorio, ingreso y hospitalización](revision/ux/recorrido.webp)

* [8cb0606](https://github.com/inmersoxr/Medical-entity-/commit/8cb060669dfdc223c040a2ae089b2482cadbc90b) conecta el directorio por especialidad, la reserva y el QR con las colas de trabajo. El mapa de camas se calcula desde las entidades y conserva el contexto de Dirección o Admisiones. Las fichas exponen los enlaces del episodio que puede consultar cada participante.
* [21faad5](https://github.com/inmersoxr/Medical-entity-/commit/21faad5be62d374b2ccafdbb09bd7c1fe653e7d1) prioriza la hora de presentación y el QR de cirugía cuando ya no hay una consulta pendiente. Se comprobó que el código abierto coincide con el del episodio.
* [5481f1c](https://github.com/inmersoxr/Medical-entity-/commit/5481f1c1961ce47887ffb507fbdbda3e90a38602) corrige la ubicación mostrada al trasladar de UCI a sala, añade evaluaciones de agenda para Anestesiología y actividad reciente en UCI, y corrige el ancho del gemelo en Seguridad. La revisión 5 del universo añade registros relacionados sin restablecer la sesión.

**Comprobaciones locales.** Compilación Vite y `npm test` con los tres archivos de modelo, Ana y Emergencias. En Chromium se recorrieron la consulta, el diagnóstico, la intervención, el traslado, el alta y la recuperación. Otra identidad reservó y pagó con otro médico. También se probaron el ingreso urgente sin cita, la orden urgente en Imagenología, la ocupación del box, las vistas de personal y la selección bidireccional de observaciones. La revisión por tamaños incluyó las portadas de 28 perfiles, con Presentation Studio separado. Se observaron y corrigieron incidencias en el orden del QR, la información preoperatoria, la cama del censo y el cambio de ancho de Seguridad. La prueba de esta última se repitió a 1440, 834, 390 y 360 píxeles. Las pruebas se realizaron en contextos de navegador y tamaños emulados.

**Publicación.** La comprobación con `tests/shared.mjs` usa un Worker de desarrollo y D1 local. Se verificaron concurrencia, aislamiento, permisos y sincronización entre contextos sin recargar. No se ha acreditado la sincronización en dispositivos físicos mediante Cloudflare remoto. Wrangler no dispone de sesión autenticada y el identificador D1 configurado es provisional. [GitHub Actions para 5481f1c](https://github.com/inmersoxr/Medical-entity-/actions/runs/52832094116) estaba en cola sin ejecutor asignado en el momento de la revisión. La URL pública devolvía `73746c8` en `deployment.json`.
