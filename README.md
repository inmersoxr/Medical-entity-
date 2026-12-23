# Entity Healthcare · Clínica Santa Ana

Demo navegable de un hospital con 21 perfiles, cuatro torres y un universo de datos sintéticos. La interfaz pública funciona como un sitio estático. Los roles representan capacidades del escenario, con filtros y validación de comandos, y pueden abrirse desde el portal inicial o desde **Cambiar aplicación**. Cada aplicación tiene un enlace estable con el parámetro `app`; una invitación de ensayo compartido mantiene fija la identidad asignada.

## Arranque y verificación

```sh
npm ci
npm test
npm run build
npm run preview
SANTA_ANA_URL=http://127.0.0.1:4173/ node tests/browser.mjs
```

La prueba de navegador usa Chromium. Si está en otra ruta, exportar `CHROMIUM`. El workflow de GitHub Pages prueba el modelo, publica `web/dist` y ejecuta la prueba Chromium sobre la URL publicada tras comprobar el commit en `deployment.json`. El repositorio debe usar **GitHub Actions** como fuente de Pages.

## Recorridos del escenario

- **Atención.** En Mi Santa Ana, busca a la Dra. Vega, reserva y paga. Recepción llama el turno y confirma la llegada. La médica abre la consulta y firma una orden de laboratorio o imagenología. El servicio programa, procesa y valida el resultado, la médica lo revisa y emite una receta. Farmacia dispensa y el paciente recibe el estado. Cada operación tiene un evento y un perfil responsable.
- **Hospitalización.** Asigna una cama desde Admisiones. Enfermería registra la ronda y puede solicitar ropa a logística. Admisiones puede trasladar la estancia o dar el alta. Limpieza recibe la tarea y Calidad valida la apertura de la cama. Dirección y la capa de hospitalización muestran los cambios.
- **Quirófanos.** La médica solicita cirugía. Coordinación compara el quirófano ocupado con el libre, selecciona sala y asigna personal. Esterilización valida el kit y confirma la preparación. Coordinación controla el uso. Limpieza y Calidad devuelven disponibilidad. La agenda médica recibe los cambios de programación.
- **Inventario y servicios.** El consumo o la dispensación reducen existencias y generan reposición al cruzar el mínimo. Compras emite y recibe, Logística entrega y Finanzas registra el egreso. Logística también atiende lavandería, alimentación y solicitudes de enfermería.
- **Institución.** Dirección enlaza a las operaciones desde las métricas y el gemelo. Personal asigna turnos, Mantenimiento programa revisiones, y Seguridad puede capturar lecturas anónimas o resolver una incidencia simulada. **Restablecer ensayo** en Dirección vuelve al catálogo inicial.

## Modelo compartido

`web/model/world.js` y `commands.js` exponen el modelo y los comandos sin acceso al navegador. El adaptador estático confirma en IndexedDB una única transacción por comando, incluyendo entidades, relaciones, eventos, memoria y recibos de idempotencia. Las pestañas del mismo origen actualizan su lectura mediante BroadcastChannel. Cada navegador y dispositivo tiene su propia copia del escenario. El almacenamiento contiene exclusivamente datos ficticios y los perfiles se pueden seleccionar libremente para la demostración.

Los médicos tienen mundos propios y un catálogo de capacidades. Los intercambios requieren un permiso activo en los dos mundos y un tipo permitido. Se persisten mediante la misma transacción que la operación de origen. Las agendas privadas tienen eventos separados. Una operación expresa permite publicar solo disponibilidad para una segunda institución sintética. `web/model/transport.js` conserva un puerto API para una integración autenticada posterior. El backend Python de Entity Core permanece en el repositorio como referencia y puede probarse de manera independiente con `scripts/install`, `scripts/start` y `tests/smoke.py`.

## Gemelo editable

`spatial/Santa-Ana.blend` y `web/public/media/santa-ana.glb` se versionan juntos. El croquis adjunto proporciona el norte, la escala gráfica y las huellas relativas. La vista aérea orienta la relación entre volúmenes construidos. Las fotos de la fachada y de obra, junto con el render del proyecto, orientan los materiales y la composición vertical. El acceso público está junto al redondel José Peralta. La Torre II ocupa el extremo posterior de la misma manzana y tiene entrada independiente por la calle opuesta. El acceso secundario de Manuel J. Calle y la plaza se enlazan con ella por el patio longitudinal. La demarcación de estacionamiento en superficie es indicativa y el nombre de la calle posterior está pendiente de confirmar. Las huellas, alturas individuales e interiores son aproximaciones.

| Torre | Niveles modelados | Rasgos |
| --- | --- | --- |
| I | 5 sobre rasante | Predio esquinero irregular, cuerpos escalonados de hormigón y núcleo oscuro facetado. |
| II | Planta baja, 6 plantas altas y 1 sótano | Volumen posterior separado por un patio longitudinal, panel blanco y núcleo curvo de vidrio. |
| III | 7 plantas, 3 sótanos y azotea | Ladrillo, machones verticales, jardineras y terraza con cafetería representativa. |
| IV | 7 plantas, 3 sótanos y azotea | Volumen posterior retranqueado, paños horizontales, lamas y terraza con auditorio representativo. |

Los datos de programa y superficie corresponden al alcance facilitado para el conjunto de ampliación. Los interiores del gemelo representan usos y recorridos, con ejemplos de consultorios, habitaciones, cuidados intermedios, laboratorio, farmacia, elevadores, locales, aparcamiento y recarga. La asignación de amenidades a cada azotea es representativa. Las fuentes externas estaban bloqueadas por el proxy del entorno durante la reconstrucción, por lo que la implantación se registró al croquis adjunto y queda pendiente de contraste catastral.

Fuentes de referencia facilitadas [Guía de Arquitectura de Cuenca, p. 124](https://www.juntadeandalucia.es/fomentoyvivienda/estaticas/sites/consejeria/areas/arquitectura/fomento/guias_arquitectura/adjuntos_ga/Cuenca_e.pdf#page=124) · [Universidad de Cuenca, p. 38](https://rest-dspace.ucuenca.edu.ec/server/api/core/bitstreams/f3f08122-5bc7-4bc8-b8b1-d53563af8d2e/content#page=38) · [Resolución municipal](https://www.cuenca.gob.ec/node/6729) · [Proyecto de ampliación](https://elmercurio.com.ec/actualidad/2025/11/23/clinica-santa-ana-proyecto-ampliacion-cuenca/) · [Inauguración](https://elmercurio.com.ec/cuenca/2026/11/26/clinica-santa-ana-inauguracion-torres-3-4-cuenca-salud/) · [Universidad del Azuay, p. 26](https://dspace.uazuay.edu.ec/bitstream/datos/15640/1/21156.pdf#page=26) · [Geoportal](https://ide.cuenca.gob.ec/geoportal-web/viewer.jsf?map=53).

```sh
./scripts/export-seed
./scripts/build-twin
npm test
```

Cada ancla `extras.spatialId` corresponde a una entidad del catálogo. El visor permite una lectura aérea con norte arriba, ocultar o separar niveles, seleccionar sótanos y azoteas y filtrar capas operativas. Una migración del catálogo añade las anclas a las partidas existentes y conserva operaciones y recibos. El GLB agrupa las mallas por ancla y material, con visibilidad independiente de las fachadas y compresión Meshopt. Las cámaras y sensores visualizan cobertura y generan series sintéticas de aforo, flujos y calor, vinculadas a intervenciones en el modelo.

## Consulta y procedencia de las fuentes

`./scripts/collect-references` consulta los orígenes públicos y dos alternativas de descubrimiento, el índice de Internet Archive y el geocodificador OpenStreetMap, además de una búsqueda indexada. Tras recibir el sitio institucional, localiza enlaces publicados a directorios, especialidades, consultorios, torres y galerías. El registro distingue denegaciones en CONNECT, errores TLS, recursos rechazados por el origen y archivos recuperados para revisión. Conserva copias y sumas SHA-256 en `.runtime/referencias-santa-ana/`, fuera del sitio publicado.

Las observaciones de las imágenes y los datos de programa facilitados describen la referencia del campus. El directorio de la aplicación usa perfiles de demostración identificados como tales. La recuperación de una página constituye evidencia de procedencia para revisarla. La incorporación al sitio se limita a hechos comprobados y a materiales con permiso de reutilización.

## Ensayo de Ana y sincronización entre dispositivos

En el sitio estático, abre **Entity Presentation Controller** para avanzar el reloj y alterna las aplicaciones desde **Cambiar aplicación**. El circuito completo de Ana se verifica con `node tests/ana-browser.mjs`. El reloj y los perfiles comparten el estado de IndexedDB en ese navegador.

Para ensayar con dispositivos independientes, el Worker en `worker/index.js` comprueba la identidad y autoriza cada comando antes de guardar en D1. GitHub Pages sirve el cliente. El anfitrión crea la sesión desde Dirección y distribuye invitaciones individuales por aplicación. La versión compartida incluye puntos de control y restauración. El transporte local y el Worker usan las mismas reglas deterministas.

Para una ejecución local con D1, aplica las migraciones y arranca Wrangler con un código de creación de ensayo local.

```sh
npx wrangler d1 migrations apply entity-healthcare-demo --local --persist-to .runtime/demo-d1
npx wrangler dev --persist-to .runtime/demo-d1 --var SESSION_CREATE_KEY:local-only
node tests/shared.mjs
```

Para una instancia duradera, usa una cuenta de Cloudflare con acceso a Workers y D1. El identificador de D1 de `wrangler.toml` debe corresponder a la base remota. Aplica las migraciones remotas, publica el Worker y guarda `SESSION_CREATE_KEY` como secreto del Worker. Configura el origen de Pages en `ALLOWED_ORIGINS` y la URL del Worker en la variable `VITE_DEMO_API` de GitHub Actions. El secreto de creación se introduce en el panel de anfitrión y queda fuera de la compilación del sitio.

## Gemelo operativo y referencias

La envolvente y las anclas se sirven en `media/santa-ana.glb`. Los interiores se cargan por planta desde `media/interiores/`. El archivo editable `spatial/Santa-Ana.blend` conserva los montajes de cada nivel y `spatial/Components.blend` incluye la silla de ruedas y el escritorio de Poly Haven adaptados a escala, geometría y materiales de la demostración. Ambos recursos de origen tienen licencia CC0 1.0. [Silla de ruedas](https://polyhaven.com/a/wheelchair_01) · [Escritorio](https://polyhaven.com/a/metal_office_desk) · [Licencia](https://polyhaven.com/license)

La Torre II conserva farmacia y recepción en planta baja y consultorios en sus plantas altas. El tercer piso incorpora los espacios documentados 301, 302 y sala de espera. Las distribuciones restantes y la asignación de recursos representan el hospital demostrativo, manteniendo la implantación exterior y las ubicaciones del circuito de Ana. [Resolución municipal](https://www.cuenca.gob.ec/node/6729) · [Levantamiento de la tercera planta](https://dspace.uazuay.edu.ec/bitstream/datos/15640/1/21156.pdf#page=26)

En Seguridad, selecciona una torre, un piso y su cámara. La captura, las observaciones normalizadas y sus posiciones locales son sintéticas. Los recuadros, marcadores e incidencias se construyen sobre registros de Entity. Para verificar el sitio compilado ejecuta `node tests/twin-browser.mjs` y `node tests/ana-browser.mjs`. `tests/design-browser.mjs` guarda capturas en `.runtime/design`.


### Revisión visual y biblioteca de interiores

`node tests/design-browser.mjs` captura el portal y las trece aplicaciones principales en escritorio, tableta y móvil. Con `SANTA_ANA_CAPTURES=.runtime/design`, `node tests/ana-browser.mjs` también captura las aplicaciones con registros creados durante el ensayo. Para capturar las tipologías adicionales en el visor, ejecuta `SANTA_ANA_TYPOLOGIES=1 node tests/twin-browser.mjs`.

`spatial/Components.blend` incorpora además cinco mallas adaptadas de Poly Haven en CC0 1.0. Se simplificaron y se acabaron con materiales de la clínica. [Silla de consulta](https://polyhaven.com/a/dining_chair_02) · [Sillón de acompañamiento](https://polyhaven.com/a/modern_arm_chair_01) · [Armario](https://polyhaven.com/a/modern_wooden_cabinet) · [Maceta](https://polyhaven.com/a/potted_plant_01) · [Sofá de sala de espera](https://polyhaven.com/a/sofa_02)

### Aplicaciones y ensayos operativos

El portal abre las aplicaciones de trabajo. La gestión departamental se accede desde Dirección sin cambiar de identidad; el controlador de ensayo está disponible en `?app=presentador` para las pruebas. Se puede iniciar una consulta con otra identidad sintética mediante `?app=paciente-demo-50`. Emergencias comienza en `?app=urgencias` y enlaza sus puestos de triaje y atención. En una sesión compartida, el anfitrión asigna el puesto mediante una invitación.

`node --test tests/emergency.mjs` verifica Emergencias de principio a fin sin capítulos y la migración del universo. `node tests/consolidation-browser.mjs` verifica Dirección, checkout, QR, triaje y su relación con diagnóstico y el box 3D. Con `SANTA_ANA_CAPTURES` se guardan capturas de ambos recorridos web.
