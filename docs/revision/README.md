# Hospitalización · piloto de diseño

[Escena editable](../../spatial/Hospitalizacion.blend) · [Isométrico](hospitalizacion.png) · [Vista superior con todos los muros](planta.png)

El conjunto representa una distribución de prueba para los cuatro puestos de la habitación 301. No es un levantamiento ni sustituye el volumen de la planta en el campus. El archivo se abre en la cámara ortográfica. Para recorrerlo en Blender, salir de cámara con el 0 numérico y orbitar. Para ver la envolvente íntegra, activar el ojo y la cámara de la colección 03.

## Reproducción desde la raíz con Blender 4.3.2

```sh
SIZE=1600 SAMPLES=24 blender -b -t 4 --python-exit-code 1 -P spatial/build.py -- --ward-review
blender -b .runtime/ward/Hospitalizacion.blend --python-exit-code 1 -P spatial/check_ward.py
```

La revisión se detiene antes de la exportación. El PNG de Cycles sale con transparencia en .runtime/ward. Para presentar la vista sobre blanco se redujo el ruido con Open Image Denoise. El modelo conserva la biblioteca de componentes de Santa Ana y las agrupaciones editables por elemento. La altura libre de 2,85 m es un supuesto de diseño.

La prueba compara los identificadores y padres con el catálogo y busca solapamientos entre cajas envolventes de elementos de conjuntos distintos mayores de 12 mm en los tres ejes. Excluye encuentros entre muros y piezas del mismo conjunto. No verifica radios de giro, accesibilidad normativa ni adecuación clínica.

También se ensayó una ruta peatonal desde el acceso hasta un lateral de cada cama sobre una malla de 10 cm con obstáculo expandido 30 cm por lado. Se consideran abiertas las correderas. No modela el traslado de camillas.
