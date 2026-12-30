# Santa Ana · Experiencias conectadas

Las imágenes de esta revisión proceden de Chromium con el hospital sintético. Los números y los códigos corresponden a los estados de cada ensayo. Las capturas enlazadas se pueden abrir a tamaño completo.

![Directorio, preparación para cirugía y recepción en habitación](ux/recorrido.webp)

## Encontrar el lugar de trabajo

El portal anterior daba el mismo peso a todas las entradas visibles. Ahora se puede buscar por aplicación o puesto, abrir las funciones menos frecuentes y reconocer Dirección de un vistazo. Al escribir «triaje» queda el acceso profesional correspondiente. En una sesión compartida la autorización sigue dependiendo de la identidad de la sesión.

| Portal anterior | Portal con búsqueda |
| --- | --- |
| ![Portal anterior](ux/antes-portal-desktop.webp) | ![Selector actualizado](ux/portal-desktop.webp) |

## De la especialidad a la consulta

En Mi Santa Ana el primer paso es elegir una especialidad o buscar un nombre. El número de profesionales de cada grupo se calcula sobre el directorio. La selección acota todas las páginas. La ficha muestra los horarios disponibles y la elección lleva a la revisión del pago simulado. La persona puede posponerlo y recuperar la reserva en Mis citas.

| Especialidades | Cardiología | Pago por transferencia |
| --- | --- | --- |
| ![Grupos disponibles](ux/especialidades-movil.webp) | ![Solo profesionales de Cardiología](ux/cardiologia-movil.webp) | ![Revisión y pago simulado](ux/reserva-transferencia-movil.webp) |

Al llegar a la clínica, el paciente necesita presentar el código. También se conservó [la portada original con cita](ux/antes-paciente-cita-movil.webp) para contrastar la jerarquía de los accesos. Durante la primera revisión las opciones de reprogramación empujaban el código fuera de la pantalla. Ahora las acciones secundarias se despliegan en **Gestionar cita**. La ficha conserva el comprobante y el acceso al consultorio.

| Primera iteración | Confirmación revisada | Inicio con cita pagada |
| --- | --- | --- |
| ![Demasiadas acciones antes del QR](ux/iteracion-reserva-confirmada-movil.webp) | ![QR y comprobante](ux/reserva-confirmada-movil.webp) | ![Acceso al turno y orientación](ux/paciente-cita-movil.webp) |

## Qué cambia para cada equipo

Recepción verifica la llegada. La médica abre la consulta, registra la atención y firma órdenes. Cada servicio recibe su propio trabajo. Un informe publicado queda accesible a los participantes autorizados. Las fichas enlazan los registros del episodio para evitar volver a buscar a la persona. El seguimiento del caso se actualiza cuando la médica abre la consulta y programa la revisión.

| Recepción | Agenda médica | Laboratorio | Imagenología |
| --- | --- | --- | --- |
| ![Sala de espera](ux/recepcion-activa-movil.webp) | ![Atención e indicaciones](ux/portal-medico-activo-movil.webp) | ![Muestras y resultados](ux/laboratorio-activo-movil.webp) | ![Órdenes y visor](ux/imagenologia-activo-movil.webp) |

Las capturas muestran distintos momentos. En Recepción, una persona pasa de la espera a consulta y deja de ocupar un puesto en la cola. Su médica ve el seguimiento asistencial. El alta posterior genera trabajo en Farmacia y Operaciones, cada uno con su alcance de acceso.

## Preparar el ingreso

Durante el ensayo persistía el aviso de una consulta anterior cuando ya se había coordinado la cirugía. Al corregir el estado, todavía quedaba una tarjeta vacía sobre el ingreso. La portada ahora prioriza la próxima cirugía, distingue la hora de ingreso del horario de intervención y abre el QR de ese episodio. Antes del ingreso, **Cómo llegar** apunta al acceso principal. La habitación reservada se vuelve un destino cuando se registra la llegada.

| Primera iteración | Próximo ingreso | Programación quirúrgica |
| --- | --- | --- |
| ![Aviso anterior aún visible](ux/iteracion-paciente-cirugia-movil.webp) | ![Hora de presentación en Admisiones](ux/paciente-cirugia-movil.webp) | ![Agenda de salas en móvil](ux/quirofano-activo-movil.webp) |

## Capacidad y espacio

Dirección conserva su identidad al consultar el personal y los turnos de Enfermería. El mapa de camas agrupa las camas reales del modelo por torre, piso y habitación. Las letras refuerzan el color de cada estado. Se puede filtrar, seleccionar una habitación, abrir su ficha y localizarla en 3D. El esquema de circulación es orientativo y se identifica como tal.

| Departamento desde Dirección | Capacidad y habitación |
| --- | --- |
| ![Gestión institucional](ux/direccion-enfermeria.webp) | ![Habitación de la torre elegida](ux/planta-desktop.webp) |

## Recorridos alternativos

* Una segunda identidad, `paciente-demo-100`, busca «santos alvaro» y reserva con `medico-178`. Se comprueban pago, QR, agenda del profesional y Recepción. La cita no aparece en la cuenta de Ana.
* En Emergencias se registra una llegada sin cita y se realiza el triaje. Tras asignar el box, la orden urgente se destaca en Imagenología y el box ocupado se puede localizar desde Dirección.

| Prioridad en Imagenología | Box de Emergencias |
| --- | --- |
| ![Orden urgente en primer lugar](ux/imagenologia-orden-urgente.webp) | ![Box ocupado y ficha en el gemelo](ux/emergencias-planta-y-box.webp) |

## Evidencia por tamaño

La revisión utiliza anchos de 390, 834 y 1400 o 1440 píxeles. Son ventanas de navegador emuladas con datos sintéticos. La prueba de sesión compartida utiliza un Worker y D1 locales. Las capturas por sí mismas no demuestran sincronización pública.

| Contexto | Móvil | Tableta | Escritorio |
| --- | --- | --- | --- |
| Portal | [Móvil](ux/portal-movil.webp) | [Tableta](ux/portal-tablet.webp) | [Escritorio](ux/portal-desktop.webp) |
| Directorio | [Móvil](ux/especialidades-movil.webp) | [Tableta](ux/especialidades-tablet.webp) | [Escritorio](ux/especialidades-desktop.webp) |
| Filtro de especialidad | [Móvil](ux/cardiologia-movil.webp) | [Tableta](ux/cardiologia-tablet.webp) | [Escritorio](ux/cardiologia-desktop.webp) |
| Cita pagada | [Móvil](ux/paciente-cita-movil.webp) | [Tableta](ux/paciente-cita-tablet.webp) | [Escritorio](ux/paciente-cita-desktop.webp) |
| Agenda y seguimiento | [Móvil](ux/portal-medico-activo-movil.webp) | [Tableta](ux/portal-medico-activo-tablet.webp) | [Escritorio](ux/portal-medico-activo-desktop.webp) |
| Recepción | [Móvil](ux/recepcion-activa-movil.webp) | [Tableta](ux/recepcion-activa-tablet.webp) | [Escritorio](ux/recepcion-activa-desktop.webp) |
| Laboratorio | [Móvil](ux/laboratorio-activo-movil.webp) | [Tableta](ux/laboratorio-activo-tablet.webp) | [Escritorio](ux/laboratorio-activo-desktop.webp) |
| Imagenología | [Móvil](ux/imagenologia-activo-movil.webp) | [Tableta](ux/imagenologia-activo-tablet.webp) | [Escritorio](ux/imagenologia-activo-desktop.webp) |
| Ingreso quirúrgico | [Móvil](ux/paciente-cirugia-movil.webp) | [Tableta](ux/paciente-cirugia-tablet.webp) | [Escritorio](ux/paciente-cirugia-desktop.webp) |
| Quirófanos | [Móvil](ux/quirofano-activo-movil.webp) | [Tableta](ux/quirofano-activo-tablet.webp) | [Escritorio](ux/quirofano-activo-desktop.webp) |
| Farmacia | [Móvil](ux/farmacia-activa-movil.webp) | [Tableta](ux/farmacia-activa-tablet.webp) | [Escritorio](ux/farmacia-activa-desktop.webp) |
| Operaciones | [Móvil](ux/operaciones-activas-movil.webp) | [Tableta](ux/operaciones-activas-tablet.webp) | [Escritorio](ux/operaciones-activas-desktop.webp) |
| Mapa de camas | [Móvil](ux/planta-movil.webp) | [Tableta](ux/planta-tablet.webp) | [Escritorio](ux/planta-desktop.webp) |
| Enfermería tras el traslado | [Móvil](ux/enfermeria-activa-movil.webp) | [Tableta](ux/enfermeria-activa-tablet.webp) | [Escritorio](ux/enfermeria-activa-desktop.webp) |

## De la intervención a la recuperación

Anestesiología tiene evaluaciones vinculadas a intervenciones programadas. Registrar la evaluación deja constancia en la agenda quirúrgica y en su historial. La actualización del universo conserva las reservas y los comprobantes existentes. UCI presenta su disponibilidad y los controles y traslados recientes, incluso cuando no hay un ingreso pendiente.

La vista de Enfermería llegó a identificar la cama de UCI después del traslado a sala. El episodio conserva ambas relaciones para el historial. El censo ahora comprueba qué cama ocupa en ese momento. Operaciones puede localizar la tarea de acondicionamiento sin acceder a la historia clínica.

| Anestesiología | Cuidados intensivos | Hospitalización | Operaciones |
| --- | --- | --- | --- |
| ![Evaluaciones](ux/inicio/anestesia-movil.webp) | ![Vigilancia](ux/inicio/intensivos-movil.webp) | ![Cama de hospitalización de Ana](ux/enfermeria-activa-movil.webp) | ![Asignación de limpieza](ux/operaciones-activas-movil.webp) |

## Seguridad y Personal

Desde la vista de monitoreo de Dirección se verifica la selección de la observación, la ficha permitida y las relaciones con habitación, equipo y responsabilidades. La observación sintética se vincula a la identidad institucional. La identidad no altera los permisos del observador. El mismo identificador permite recuperar a la profesional desde Personal.

| Observación simulada | Personal de Enfermería |
| --- | --- |
| ![Detección interactiva](ux/deteccion-personal.webp) | ![Ficha de personal](ux/personal-enfermeria.webp) |

## Inicio de cada perfil

Esta matriz incluye los puestos especializados y el controlador técnico. Las pantallas muestran los registros de partida. Las capturas de la primera sección corresponden a momentos posteriores del ensayo.

| Perfil | Móvil | Tableta | Escritorio |
| --- | --- | --- | --- |
| Abastecimiento e inventarios | [Móvil](ux/inicio/abastecimiento-movil.webp) | [Tableta](ux/inicio/abastecimiento-tablet.webp) | [Escritorio](ux/inicio/abastecimiento-desktop.webp) |
| Admisiones y hospitalización | [Móvil](ux/inicio/admisiones-movil.webp) | [Tableta](ux/inicio/admisiones-tablet.webp) | [Escritorio](ux/inicio/admisiones-desktop.webp) |
| Anestesiología | [Móvil](ux/inicio/anestesia-movil.webp) | [Tableta](ux/inicio/anestesia-tablet.webp) | [Escritorio](ux/inicio/anestesia-desktop.webp) |
| Calidad | [Móvil](ux/inicio/calidad-movil.webp) | [Tableta](ux/inicio/calidad-tablet.webp) | [Escritorio](ux/inicio/calidad-desktop.webp) |
| Compras | [Móvil](ux/inicio/compras-movil.webp) | [Tableta](ux/inicio/compras-tablet.webp) | [Escritorio](ux/inicio/compras-desktop.webp) |
| Coordinación de quirófanos | [Móvil](ux/inicio/quirofano-movil.webp) | [Tableta](ux/inicio/quirofano-tablet.webp) | [Escritorio](ux/inicio/quirofano-desktop.webp) |
| Cuidados intensivos | [Móvil](ux/inicio/intensivos-movil.webp) | [Tableta](ux/inicio/intensivos-tablet.webp) | [Escritorio](ux/inicio/intensivos-desktop.webp) |
| Dr. Mateo Mora | [Móvil](ux/inicio/mora-movil.webp) | [Tableta](ux/inicio/mora-tablet.webp) | [Escritorio](ux/inicio/mora-desktop.webp) |
| Dra. Elena Vega | [Móvil](ux/inicio/vega-movil.webp) | [Tableta](ux/inicio/vega-tablet.webp) | [Escritorio](ux/inicio/vega-desktop.webp) |
| Emergencias · Atención médica | [Móvil](ux/inicio/medicina-urgencias-movil.webp) | [Tableta](ux/inicio/medicina-urgencias-tablet.webp) | [Escritorio](ux/inicio/medicina-urgencias-desktop.webp) |
| Emergencias · Llegadas | [Móvil](ux/inicio/urgencias-movil.webp) | [Tableta](ux/inicio/urgencias-tablet.webp) | [Escritorio](ux/inicio/urgencias-desktop.webp) |
| Emergencias · Triaje | [Móvil](ux/inicio/triaje-movil.webp) | [Tableta](ux/inicio/triaje-tablet.webp) | [Escritorio](ux/inicio/triaje-desktop.webp) |
| Enfermería · Turno individual | [Móvil](ux/inicio/enfermeria-individual-movil.webp) | [Tableta](ux/inicio/enfermeria-individual-tablet.webp) | [Escritorio](ux/inicio/enfermeria-individual-desktop.webp) |
| Estación de enfermería | [Móvil](ux/inicio/enfermeria-movil.webp) | [Tableta](ux/inicio/enfermeria-tablet.webp) | [Escritorio](ux/inicio/enfermeria-desktop.webp) |
| Farmacia | [Móvil](ux/inicio/farmacia-movil.webp) | [Tableta](ux/inicio/farmacia-tablet.webp) | [Escritorio](ux/inicio/farmacia-desktop.webp) |
| Finanzas y administración | [Móvil](ux/inicio/finanzas-movil.webp) | [Tableta](ux/inicio/finanzas-tablet.webp) | [Escritorio](ux/inicio/finanzas-desktop.webp) |
| Hospital Operations Center | [Móvil](ux/inicio/direccion-movil.webp) | [Tableta](ux/inicio/direccion-tablet.webp) | [Escritorio](ux/inicio/direccion-desktop.webp) |
| Imagenología | [Móvil](ux/inicio/imagenologia-movil.webp) | [Tableta](ux/inicio/imagenologia-tablet.webp) | [Escritorio](ux/inicio/imagenologia-desktop.webp) |
| Laboratorio | [Móvil](ux/inicio/laboratorio-movil.webp) | [Tableta](ux/inicio/laboratorio-tablet.webp) | [Escritorio](ux/inicio/laboratorio-desktop.webp) |
| Limpieza hospitalaria | [Móvil](ux/inicio/limpieza-movil.webp) | [Tableta](ux/inicio/limpieza-tablet.webp) | [Escritorio](ux/inicio/limpieza-desktop.webp) |
| Mantenimiento biomédico | [Móvil](ux/inicio/mantenimiento-movil.webp) | [Tableta](ux/inicio/mantenimiento-tablet.webp) | [Escritorio](ux/inicio/mantenimiento-desktop.webp) |
| Mi Santa Ana | [Móvil](ux/inicio/paciente-movil.webp) | [Tableta](ux/inicio/paciente-tablet.webp) | [Escritorio](ux/inicio/paciente-desktop.webp) |
| Personal | [Móvil](ux/inicio/personal-movil.webp) | [Tableta](ux/inicio/personal-tablet.webp) | [Escritorio](ux/inicio/personal-desktop.webp) |
| Preparación y esterilización | [Móvil](ux/inicio/esterilizacion-movil.webp) | [Tableta](ux/inicio/esterilizacion-tablet.webp) | [Escritorio](ux/inicio/esterilizacion-desktop.webp) |
| Presentation Studio | [Móvil](ux/inicio/presentador-movil.webp) | [Tableta](ux/inicio/presentador-tablet.webp) | [Escritorio](ux/inicio/presentador-desktop.webp) |
| Recepción | [Móvil](ux/inicio/recepcion-movil.webp) | [Tableta](ux/inicio/recepcion-tablet.webp) | [Escritorio](ux/inicio/recepcion-desktop.webp) |
| Seguridad y Spatial Intelligence | [Móvil](ux/inicio/seguridad-movil.webp) | [Tableta](ux/inicio/seguridad-tablet.webp) | [Escritorio](ux/inicio/seguridad-desktop.webp) |
| Servicios generales y logística | [Móvil](ux/inicio/logistica-movil.webp) | [Tableta](ux/inicio/logistica-tablet.webp) | [Escritorio](ux/inicio/logistica-desktop.webp) |

Al reducir la ventana tras abrir el gemelo, la vista de Seguridad conservaba el ancho del lienzo de escritorio. Tras corregir la cuadrícula, se verificaron 1440, 834, 390 y [360 píxeles](ux/inicio/seguridad-compacto.webp) sobre la misma vista.

### Cómo reproducir la revisión

Con Node 24 y Chromium, ejecutar `npm ci`, `npm test` y `npm run build`. Dejar `npm run preview -- --strictPort` en otra terminal. Las suites usan contextos de prueba independientes. El ensayo local de Ana utiliza Presentation Studio para mover el reloj y ejecuta las operaciones con los participantes.

```sh
export SANTA_ANA_URL=http://127.0.0.1:4173/
export SANTA_ANA_CAPTURES=.runtime/revision
node tests/ux-browser.mjs
node tests/consolidation-browser.mjs
node tests/ana-browser.mjs
node tests/personnel-browser.mjs
node tests/twin-browser.mjs
node tests/browser.mjs
node tests/design-browser.mjs
```

Para revisar la sesión compartida local, iniciar Wrangler con una base de ensayo en otra terminal mediante `node_modules/.bin/wrangler dev --persist-to .runtime/demo-d1 --var SESSION_CREATE_KEY:local-only --port 8787` y ejecutar `node tests/shared.mjs` con la vista previa activa. Los contextos comparten esa instancia local del Worker.
