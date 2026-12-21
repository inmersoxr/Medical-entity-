# Entity Healthcare · Clínica Santa Ana

Demo web con aplicaciones por participante y un gemelo Blender de cuatro torres. Todos los casos, cobros y datos de percepción espacial son sintéticos.

## Instalación y arranque

Requiere Python 3.12, Git, Node.js 22 o posterior y acceso de lectura a [ENTITY_CORE](https://github.com/drbrownlabs-afk/ENTITY_CORE). La instalación fija el Core original por revisión y lo conserva en el directorio local ignorado de runtime.

```sh
./scripts/install
./scripts/start
```

El servidor escucha en loopback en el puerto 3000. Para una red de presentación autorizada, configurar `SANTA_ANA_HOST` y `SANTA_ANA_PORT`. Abrir la interfaz con el código del perfil correspondiente desde `.runtime/profiles.json`. El presentador usa el perfil `direccion` y puede cambiar aplicaciones desde el selector. Si se comparte la demo, publicar detrás de HTTPS con acceso restringido. Los códigos de presentación permiten operar datos sintéticos y nunca deben publicarse.

## Qué demostrar

1. En **Mi Santa Ana**, abrir el perfil de la Dra. Vega, reservar su horario y realizar el pago simulado. En **Admisiones y recepción**, registrar la llegada.
2. En el mundo de la **Dra. Vega**, abrir la cita y solicitar cirugía programada. En **Quirófano** aparece la solicitud para las 09:30–10:30. El quirófano 01 está ocupado. Seleccionar el quirófano 02, compatible y disponible, y asignar el equipo de turno.
3. En **Esterilización**, validar el kit. Volver a **Quirófano** para confirmar preparación e iniciar el uso. Hospital Operations Center y la planta 1 de la torre 3 ahora muestran la ocupación. El médico ve la confirmación en su propia agenda.
4. Terminar el procedimiento. **Limpieza** recibe la sala y **Calidad** valida su reapertura. La dirección puede seguir la traza desde la ficha del quirófano.
5. Alternar con el circuito consulta → orden de laboratorio o imagenología → resultado → receta → farmacia. Probar también admisión, ronda, alta con limpieza e inspección, y reposición por consumo. Spatial Intelligence permite inyectar una congestión secundaria, abrir la fuente simulada y registrar la intervención.

**Restablecer ensayo** inicia una nueva generación hospitalaria. Los profesionales conservan su agenda privada y su mundo. El selector de presentación está disponible con la sesión de Dirección.

## Persistencia y gobernanza

La aplicación extiende el runtime de Entity Core con comandos Healthcare. Las transiciones, eventos y recibos de idempotencia confirman en la misma transacción de Core que guarda la entidad. El almacenamiento es SQLite de Core, un archivo por mundo. Los intercambios entre espacios son entidades durables en el mundo emisor y se aplican por Entidadizador en el mundo receptor con identidad de entrega estable. Los permisos de ambos mundos y los tipos admitidos se verifican al entregar. Clínica, Dra. Vega y Dr. Mora tienen espacios y credenciales distintos. Las agendas privadas nunca se publican en el espacio clínico.

Núcleo ejecuta la confirmación simulada del pago y el evento queda en Core. Scorpio es una proyección opcional para futuras consultas NGSI-LD. Este arranque usa el grafo de Core y no requiere una base de datos externa. El frontend refresca estados compartidos automáticamente.

## Gemelo

`spatial/Santa-Ana.blend` contiene el campus editable, pisos y anclas. Para regenerar fuentes y exportación web:

```sh
blender -b -t 3 -P spatial/build.py
npm run build
```

El GLB se vincula al World Model mediante `extras.spatialId`. La geometría es preliminar y necesita una revisión contra fotos y material institucional autorizado. La cámara muestra una animación sintética de conteos, flujos y calor con origen en el escenario.

## Verificación

Ejecutar las pruebas contra una instancia de ensayo. Los dos recorridos restablecen datos del escenario.

```sh
.runtime/venv/bin/python tests/smoke.py
node tests/browser.mjs
```

`SANTA_ANA_URL` cambia la instancia. La prueba de interfaz usa Chromium y acepta una ruta alternativa en `CHROMIUM`.
