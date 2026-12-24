# Estudios arquitectónicos de servicios

Cada estudio está preparado como una escena editable de Blender, con una cámara isométrica y otra cenital. Para inspeccionar la envolvente íntegra, activar la colección de muros ocultos. En el isométrico se ocultan paños que impedirían ver el interior. Los muros conservan 3,10 m de altura.

| Servicio | Isométrico | Planta | Blender | Desarrollo |
|---|---|---|---|---|
| Hospitalización | [Vista](hospitalizacion.png) | [Vista](planta.png) | [Modelo](../../spatial/Hospitalizacion.blend) | Unidad de cuatro habitaciones aprobada |
| Emergencias · Torre I | [Vista](emergencias/isometrico.webp) | [Vista](emergencias/planta.webp) | [Modelo](../../spatial/review/Emergencias.blend) | Vestíbulo público, triaje, transferencia, boxes, reanimación y observación |
| Bloque quirúrgico · Torre III | [Vista](quirofanos/isometrico.webp) | [Vista](quirofanos/planta.webp) | [Modelo](../../spatial/review/Quirofanos.blend) | Preparación, dos quirófanos, lavado, recuperación y corredor de retorno |
| UCI · Torre II | [Vista](uci/isometrico.webp) | [Vista](uci/planta.webp) | [Modelo](../../spatial/review/UCI.blend) | Tres recintos físicos, control, medicación, espera y antesala de aislamiento |
| Imagenología · Torre III | [Vista](imagenologia/isometrico.webp) | [Vista](imagenologia/planta.webp) | [Modelo](../../spatial/review/Imagenologia.blend) | RM, TC, radiografía, dos ecografías y salas de control e interpretación |
| Laboratorio clínico · Torre III | [Vista](laboratorio/isometrico.webp) | [Vista](laboratorio/planta.webp) | [Modelo](../../spatial/review/Laboratorio.blend) | Extracción, clasificación, hematología, química, microbiología, lavado y reactivos |

## Decisiones por servicio

- **Emergencias.** La ambulancia conecta con la galería asistencial, y el acceso público con espera y triaje. Se conservan las entidades de tres boxes y la camilla de triaje. [AusHFG B.0300](https://www.healthfacilityguidelines.com.au/hpu/emergency-unit-2)
- **Bloque quirúrgico.** Los dos quirófanos de Torre III abren al corredor asistencial y tienen salida posterior para instrumental utilizado. El monitor de Quirófano 02 y la cámara de circulación conservan sus identificadores. Los seis quirófanos de Torre IV requieren otro estudio. [AusHFG B.0520](https://www.healthfacilityguidelines.com.au/hpu/operating-suite)
- **UCI.** Se priorizó la visibilidad de las camas desde las estaciones y la aproximación a ambos lados. Se modelaron antecámara, tomas de gases, ventilación y bombas. El estudio representa un recurso de cama registrado y dos puestos físicos demostrativos. La antecámara expresa la separación de acceso. La instalación de presión diferencial requiere diseño técnico. [AusHFG B.0360](https://www.healthfacilityguidelines.com.au/hpu/intensive-care-unit-0)
- **Imagenología.** Cada modalidad tiene una envolvente, consola y acceso propios. El equipo operativo genérico del catálogo se ubicó en TC para este estudio. Los demás equipos son demostrativos. [AusHFG B.0440](https://www.healthfacilityguidelines.com.au/hpu/medical-imaging-unit-2)
- **Laboratorio.** Los dos puestos de extracción tienen acceso desde espera. La galería interior conecta recepción de muestras con los tres recintos analíticos. El analizador de química conserva su identificador de equipo. [AusHFG B.0550](https://www.healthfacilityguidelines.com.au/hpu/pathology-unit-1)

## Comprobación

Los archivos `spatial/check_*_studio.py` verifican los identificadores y relaciones con el catálogo de Entity. Los recorridos están acotados a los tramos específicos de cada prueba. Los estudios de camilla usan una huella de 2,10 × 0,80 m y una envolvente de giro de 2,25 m. El ensayo de laboratorio verifica el paso de bandejas y de personal. Las plantas son representativas y su encaje con la envolvente del campus sigue pendiente.

La revisión se genera con `blender -b -t 4 --python-exit-code 1 -P spatial/build.py -- --emergency-review`. Para las demás escenas el último argumento es `--surgery-review`, `--icu-review`, `--imaging-review` o `--lab-review`. Cada escena guarda Blender, isométrico y planta en su subdirectorio de `.runtime`. Las imágenes de esta página se presentan sobre blanco con reducción de ruido.

### Encaje de Torre III

Los dos estudios de planta baja ocupan 1.022 m² en conjunto, calculados como 29 × 20 m para Imagenología y 26 × 17 m para Laboratorio. El contorno de Torre III en `healthcare/site.py` encierra unos 941 m² antes de descontar muros, ascensores y locales. Por ello se revisan como modelos independientes. La planta común requiere un anteproyecto conjunto con circulación y espera compartidas, además de verificar el ajuste del instrumental con la envolvente existente. Las dimensiones del campus siguen siendo las del modelo representativo.
