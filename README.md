# Entity Healthcare · Clínica Santa Ana

Demo navegable de un hospital con 21 perfiles, cuatro torres y un universo de datos sintéticos. La interfaz pública funciona como un sitio estático. Los roles representan capacidades del escenario, con filtros y validación de comandos, y pueden alternarse desde **Cambiar aplicación**.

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

`spatial/Santa-Ana.blend` y `web/public/media/santa-ana.glb` se versionan juntos. El modelo interpreta las imágenes adjuntas: frente curvo, carpintería azul y marquesina en el acceso principal, fachadas de ladrillo en las torres III y IV, núcleos acristalados, conexiones y acceso de emergencias. Las dimensiones y la topología son aproximadas.

```sh
./scripts/export-seed
blender -b -t 3 -P spatial/build.py
npm test
```

Cada ancla `extras.spatialId` corresponde a una entidad del catálogo. El visor permite ocultar o separar niveles y filtrar capas operativas. Las cámaras y sensores visualizan cobertura y generan series sintéticas de aforo, flujos y calor, vinculadas a intervenciones en el modelo.
