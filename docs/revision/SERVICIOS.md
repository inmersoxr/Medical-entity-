# Estudios arquitectónicos de servicios

Cada estudio está preparado como una escena editable de Blender, con una cámara isométrica y otra cenital. Para inspeccionar la envolvente íntegra, activar la colección de muros ocultos. En el isométrico se ocultan paños que impedirían ver el interior. Los muros tienen 2,85 m en el piloto de Hospitalización y 3,10 m en los estudios de servicios.

| Servicio | Isométrico | Planta | Blender | Desarrollo |
|---|---|---|---|---|
| Hospitalización | [Vista](hospitalizacion.png) | [Vista](planta.png) | [Modelo](../../spatial/Hospitalizacion.blend) | Unidad de cuatro habitaciones aprobada |
| Emergencias · Torre I | [Vista](emergencias/isometrico.webp) | [Vista](emergencias/planta.webp) | [Modelo](../../spatial/review/Emergencias.blend) | Vestíbulo público, triaje, transferencia, boxes, reanimación y observación |
| Bloque quirúrgico · Torre III | [Vista](quirofanos/isometrico.webp) | [Vista](quirofanos/planta.webp) | [Modelo](../../spatial/review/Quirofanos.blend) | Preparación, dos quirófanos, lavado, recuperación y corredor de retorno |
| UCI · Torre II | [Vista](uci/isometrico.webp) | [Vista](uci/planta.webp) | [Modelo](../../spatial/review/UCI.blend) | Tres recintos físicos, control, medicación, espera y antesala de aislamiento |
| Imagenología · Torre III | [Vista](imagenologia/isometrico.webp) | [Vista](imagenologia/planta.webp) | [Modelo](../../spatial/review/Imagenologia.blend) | RM, TC, radiografía, dos ecografías y salas de control e interpretación |
| Laboratorio clínico · Torre III | [Vista](laboratorio/isometrico.webp) | [Vista](laboratorio/planta.webp) | [Modelo](../../spatial/review/Laboratorio.blend) | Extracción, clasificación, hematología, química, microbiología, lavado y reactivos |
| Farmacia · Torre IV | [Vista](farmacia/isometrico.webp) | [Vista](farmacia/planta.webp) | [Modelo](../../spatial/review/Farmacia.blend) | Dispensación pública, reserva, preparación y cadena de frío |
| Consulta 304 · Torre I | [Vista](consulta-304/isometrico.webp) | [Vista](consulta-304/planta.webp) | [Modelo](../../spatial/review/Consulta-304.blend) | Entrevista, privacidad y exploración |
| Esterilización · Torre III | [Vista](esterilizacion/isometrico.webp) | [Vista](esterilizacion/planta.webp) | [Modelo](../../spatial/review/Esterilizacion.blend) | Lavado, inspección, empaque y almacenamiento estéril |
| Habitación 204 · Torre II | [Vista](habitacion-204/isometrico.webp) | [Vista](habitacion-204/planta.webp) | [Modelo](../../spatial/review/Habitacion-204.blend) | Cama H-03, infusión, baño y acompañantes |
| Recepción · Torre I | [Vista](recepcion/isometrico.webp) | [Vista](recepcion/planta.webp) | [Modelo](../../spatial/review/Recepcion.blend) | Llegadas, espera, orientación y admisión privada |
| Monitoreo · Torre II | [Vista](monitoreo/isometrico.webp) | [Vista](monitoreo/planta.webp) | [Modelo](../../spatial/review/Monitoreo.blend) | Acceso controlado, sala de operadores y coordinación |
| Logística · Torre IV | [Vista](logistica/isometrico.webp) | [Vista](logistica/planta.webp) | [Modelo](../../spatial/review/Logistica.blend) | Recepción, reserva, consolidación y despacho con carros |
| Planta diagnóstica integrada · Torre III PB | [Vista](diagnostico-t3/isometrico.webp) | [Vista](diagnostico-t3/planta.webp) | [Modelo](../../spatial/review/Planta-Diagnostica-T3.blend) | Imagenología, Laboratorio, acceso compartido, núcleos y local |
| Bloque quirúrgico · Torre IV | [Vista](quirofanos-t4/isometrico.webp) | [Vista](quirofanos-t4/planta.webp) | [Modelo](../../spatial/review/Bloque-Quirurgico-T4.blend) | Seis quirófanos, nueve puestos de recuperación, preoperatorio, control, lavado y apoyo |
| Cafetería · Torre III | [Vista](cafeteria-t3/isometrico.webp) | [Vista](cafeteria-t3/planta.webp) | [Modelo](../../spatial/review/Cafeteria-T3.blend) | Comedor, dispensación, preparación y lavado |
| Cafetería panorámica · Torre IV | [Vista](cafeteria-t4/isometrico.webp) | [Vista](cafeteria-t4/planta.webp) | [Modelo](../../spatial/review/Cafeteria-T4.blend) | Comedor interior, terraza, dispensación y retorno de vajilla |
| Administración y Dirección | [Vista](administracion/isometrico.webp) | [Vista](administracion/planta.webp) | [Modelo](../../spatial/review/Administracion.blend) | Recepción, oficinas, reuniones, archivo y Hospital Operations Center |
| Auditorio · Torre IV | [Vista](auditorio/isometrico.webp) | [Vista](auditorio/planta.webp) | [Modelo](../../spatial/review/Auditorio.blend) | Formación, escenario, cabina y puestos accesibles |
| Consulta externa · Torre III | [Vista](consulta-externa/isometrico.webp) | [Vista](consulta-externa/planta.webp) | [Modelo](../../spatial/review/Consulta-Externa.blend) | Medicina general, cardiología, ginecología, traumatología y fisioterapia |
| Hospitalización · Torre II | [Vista](hospitalizacion-t2/isometrico.webp) | [Vista](hospitalizacion-t2/planta.webp) | [Modelo](../../spatial/review/Hospitalizacion-T2.blend) | Tres camas registradas, habitaciones con baño, enfermería y apoyo |
| Área técnica · Torre II S1 | [Vista](area-tecnica/isometrico.webp) | [Vista](area-tecnica/planta.webp) | [Modelo](../../spatial/review/Area-Tecnica.blend) | Recepción de equipos, calibración, instalaciones, repuestos y limpieza técnica |

## Decisiones por servicio

- **Emergencias.** La ambulancia conecta con la galería asistencial, y el acceso público con espera y triaje. Se conservan las entidades de tres boxes y la camilla de triaje. [AusHFG B.0300](https://www.healthfacilityguidelines.com.au/hpu/emergency-unit-2)
- **Bloque quirúrgico.** Los dos quirófanos de Torre III abren al corredor asistencial y tienen salida posterior para instrumental utilizado. El monitor de Quirófano 02 y la cámara de circulación conservan sus identificadores. El bloque de Torre IV pone la anestesia en la cabecera, agrupa seis salas de unos 60 m² alrededor de una galería de 3,10 m y dispone nueve puestos de recuperación. Los depósitos limpio y usado se separan. El traslado en carros cerrados por el tramo común requiere programación. [AusHFG B.0520, secciones 2.3.8 y 2.4.6](https://www.healthfacilityguidelines.com.au/hpu/operating-suite)
- **UCI.** Se priorizó la visibilidad de las camas desde las estaciones y la aproximación a ambos lados. Se modelaron antecámara, tomas de gases, ventilación y bombas. El estudio representa un recurso de cama registrado y dos puestos físicos demostrativos. La antecámara expresa la separación de acceso. La instalación de presión diferencial requiere diseño técnico. [AusHFG B.0360](https://www.healthfacilityguidelines.com.au/hpu/intensive-care-unit-0)
- **Imagenología.** Cada modalidad tiene una envolvente, consola y acceso propios. El equipo operativo genérico del catálogo se ubicó en TC para este estudio. Los demás equipos son demostrativos. [AusHFG B.0440](https://www.healthfacilityguidelines.com.au/hpu/medical-imaging-unit-2)
- **Laboratorio.** Los dos puestos de extracción tienen acceso desde espera. La galería interior conecta recepción de muestras con los tres recintos analíticos. El analizador de química conserva su identificador de equipo. [AusHFG B.0550](https://www.healthfacilityguidelines.com.au/hpu/pathology-unit-1)
- **Cafeterías.** La atención pública, el retorno de vajilla y la recepción de insumos tienen puntos diferenciados. Se verifica paso libre desde la entrada hacia las mesas y, en Torre IV, hasta la terraza. La preparación demostrativa incluye regeneración y conservación local. [FDA Food Code 2022](https://www.fda.gov/food/fda-food-code/food-code-2022) · [US Access Board, secciones 206, 226 y 227](https://www.access-board.gov/ada/chapter/ch02/)
- **Consulta externa y rehabilitación.** Los consultorios combinan entrevista y exploración, con equipos distintos para cada especialidad. El recinto de fisioterapia reserva espacio libre hacia barras paralelas y camilla. [AusHFG B.0155](https://www.healthfacilityguidelines.com.au/hpu/ambulatory-care-and-community-health-0) · [AusHFG B.0610](https://www.healthfacilityguidelines.com.au/hpu/rehabilitation-allied-health-0)
- **Área técnica.** El traslado de equipos enlaza recepción, mesa de calibración, repuestos y salida de equipos verificados. Los gabinetes de instalaciones y el lavado de útiles se ubican en recintos propios. [AusHFG B.0360, sección 4.2.9](https://www.healthfacilityguidelines.com.au/hpu/intensive-care-unit-0)

## Comprobación

Los archivos `spatial/check_*_studio.py` y `spatial/check_expansion.py` verifican identificadores, relaciones y recorridos concretos. Los estudios de camilla usan una huella de 2,10 × 0,80 m y una envolvente de giro de 2,25 m donde se comprueba una maniobra. El ensayo de laboratorio verifica el paso de bandejas y de personal. La planta baja de Torre III comprueba además que su perímetro coincide con la envolvente del campus. Los demás estudios se vinculan al campus como interiores de detalle en su ubicación operativa.

La revisión se genera con `blender -b -t 4 --python-exit-code 1 -P spatial/build.py -- --emergency-review`. Para las demás escenas el último argumento es `--surgery-review`, `--icu-review`, `--imaging-review` o `--lab-review`. Cada escena guarda Blender, isométrico y planta en su subdirectorio de `.runtime`. Las imágenes de esta página se presentan sobre blanco con reducción de ruido.

### Encaje de Torre III

La planta común ocupa el contorno irregular de aproximadamente 941 m² que ya define el campus en `healthcare/site.py`. Se redibujó el interior para compartir acceso, recepción y espera, alojar ambos ascensores y el local del catálogo, y separar la circulación pública del traslado interno de muestras. La TC y el analizador se conservan a tamaño de modelo. El reparto interior y las dimensiones del campus son representativos. Los isométricos aprobados de cada servicio se conservan en el índice.


## Integración en el gemelo

Los interiores se abren al seleccionar el departamento o uno de sus recursos. El visor conserva la navegación **Campus → Torre → Planta → Departamento → Recurso**. «Planta» regresa a la ubicación general. «Vista aérea» muestra los cerramientos completos. La ficha del espacio se puede cerrar sin salir del interior.

El comando `scripts/build-spaces` genera los GLB a escala, con los identificadores del catálogo y su jerarquía. Torre III PB carga un solo GLB. El visor usa el origen, el giro y el desplazamiento de la planta para colocar ambos departamentos juntos. Al cambiar de departamento o seleccionar un equipo se encuadra la geometría correspondiente y se conserva la carga. El mosaico de Seguridad sigue usando la planta con la calibración de sus detecciones.

- **Farmacia.** La ventanilla de entrega separa espera y dispensación. Las dos funciones logísticas son preparación de pedidos y cadena de frío, accesibles desde el recorrido de personal. [AusHFG B.0560](https://www.healthfacilityguidelines.com.au/hpu/pharmacy-unit-2)
- **Consulta 304.** El tabique y la cortina resguardan la exploración. El recorrido desde el acceso deja libres el área de entrevista y la aproximación a la camilla. [AusHFG B.0155](https://www.healthfacilityguidelines.com.au/hpu/ambulatory-care-and-community-health-0)
- **Esterilización.** Una lavadora desinfectadora y un autoclave atraviesan las divisiones entre recepción contaminada, preparación y depósito estéril. Las entradas de personal son independientes. [AusHFG B.0190](https://www.healthfacilityguidelines.com.au/hpu/sterilizing-services-and-endoscope-reprocessing-units-0)

En los estudios nuevos, `spatial/check_support_studios.py` comprueba entidad, planta y relaciones de cada escena. También verifica pasos de acceso y circulación escogidos según el uso. En Monitoreo se comprueban los accesos a control y respuesta. En Logística se comprueba el eje continuo entre recepción y despacho.
