# Hospitalización · piloto de diseño

[Escena editable](../../spatial/Hospitalizacion.blend) · [Isométrico](hospitalizacion.png) · [Vista superior con todos los muros](planta.png)

El conjunto representa una distribución de prueba para los cuatro puestos de la habitación 301. No es un levantamiento ni sustituye el volumen de la planta en el campus. El archivo se abre en la cámara ortográfica. Para recorrerlo en Blender, salir de cámara con el 0 numérico y orbitar. Para ver la envolvente íntegra, activar el ojo y la cámara de la colección 03.

## Reproducción desde la raíz con Blender 4.3.2

```sh
SIZE=1500 SAMPLES=12 blender -b -t 4 --python-exit-code 1 -P spatial/build.py -- --ward-review
blender -b .runtime/ward/Hospitalizacion.blend --python-exit-code 1 -P spatial/check_ward.py
```

La revisión se detiene antes de la exportación. El PNG de Cycles sale con transparencia en .runtime/ward. Para presentar la vista sobre blanco se redujo el ruido con Open Image Denoise. El modelo conserva la biblioteca de componentes de Santa Ana y las agrupaciones editables por elemento. La altura libre de 2,85 m es un supuesto de diseño.

La prueba compara los identificadores y padres con el catálogo y busca solapamientos entre cajas envolventes de elementos de conjuntos distintos mayores de 12 mm en los tres ejes. Excluye encuentros entre muros y piezas del mismo conjunto. No verifica radios de giro, accesibilidad normativa ni adecuación clínica.

## Uso de la unidad

Cuatro recintos con baño propio abren al distribuidor central. Los familiares esperan junto a la entrada. El personal recibe en el extremo curvo, trabaja en dos terminales y dispone de preparación limpia y apoyo sanitario en recintos separados al este. El modelo mantiene el padre lógico 301 y las camas 6 a 9. Los cuartos físicos no añaden camas ni identidades al catálogo.

La [sección 805 de la guía de accesibilidad estadounidense](https://www.access-board.gov/ada/chapter/ch08/) orientó la comprobación de ambos laterales. Sobre malla de 10 cm, un cuadrado de 90 cm alcanza ocho puntos de atención y cuatro baños desde la entrada. El segundo ensayo barre rectángulos para una camilla de 2,10 × 0,80 m y cuadrados de 2,26 m para sus giros hasta los pies de las camas. Se consideran abiertas las correderas. No incluye acompañantes, maniobras de transferencia ni certificación de accesibilidad de baños.
