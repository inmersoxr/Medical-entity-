# Emergencias · Torre I

[Vista isométrica](isometrico.webp) · [Planta completa](planta.webp) · [Modelo editable](../../../spatial/review/Emergencias.blend)

La espera y el triaje comparten el vestíbulo. El acceso de ambulancias desemboca en una galería clínica con conexión a reanimación, box de atención y observación. El lado técnico alberga preparación, reserva y un box de apoyo. Se conservan los tres boxes operativos y la camilla de triaje de Entity. Las camas físicas adicionales son parte de la composición demostrativa.

La distribución se contrastó con las relaciones de acceso, triaje y reanimación de [AusHFG B.0300](https://www.healthfacilityguidelines.com.au/hpu/emergency-unit-2). Los 26 × 18 m corresponden a un estudio, pendiente de su encaje con la planta de la torre. Los muros completos de 3,10 m se pueden activar en la colección de corte.

```sh
SIZE=1550 SAMPLES=20 blender -b -t 4 --python-exit-code 1 -P spatial/build.py -- --emergency-review
blender -b spatial/review/Emergencias.blend --python-exit-code 1 -P spatial/check_emergency_studio.py
```

El ensayo barre una camilla de 2,10 × 0,80 m con un cuadrado de 2,25 m en cada giro. Los renders web se presentan sobre fondo blanco con reducción de ruido. La comprobación se limita a la maqueta y no cubre certificación ni transferencia asistida alrededor de cada puesto.
