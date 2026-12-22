# ENTITY HEALTHCARE — DESARROLLO DEL CIRCUITO HOSPITALARIO INTEGRAL

## 1. Objetivo
Transformar la implementación actual en una demostración hospitalaria integral, funcional, coherente y sincronizada entre múltiples aplicaciones y dispositivos. No construir una colección de dashboards, tarjetas, estadísticas y botones independientes. Demostrar una institución completa operando sobre un mismo modelo del mundo.

Leer íntegramente [HISTORIA-ANA-MARTINEZ.md](HISTORIA-ANA-MARTINEZ.md) antes de modificar código. Es la referencia narrativa y funcional obligatoria. Repositorio: https://github.com/inmersoxr/Medical-entity-

## 2. Inspección y aprovechamiento
Inspeccionar modelo del mundo, catálogo, capacidades y ejecutores, eventos, aplicaciones y perfiles, persistencia, transporte, sincronización, gemelo digital, Blender, pruebas e infraestructura de publicación. Identificar componentes reutilizables y cambios necesarios. No reconstruir lo que funciona. Conservar las cuatro torres, recursos arquitectónicos y aplicaciones institucionales existentes. Priorizar el circuito profundo de Ana; las demás áreas pueden permanecer representadas sin desarrollar todos sus procesos.

## 3. Referencia CONECTA Mockup V2
Inspeccionar https://github.com/inmersoxr/Trasporte_interprovincial, rama mockup-v2, y comprobar su arquitectura real de Cloudflare, separación de aplicaciones, persistencia y sincronización. Reutilizar patrones compatibles, no su interfaz ni modelo de negocio.

## 4. Fase cero
### 4.1 Sincronización multidispositivo
Implementar infraestructura compartida Cloudflare Workers, D1 y mecanismo de sincronización adecuado tras inspeccionar CONECTA. GitHub Pages puede seguir alojando las aplicaciones. IndexedDB puede ser caché, no fuente de verdad única. Teléfono paciente, tablet médico, otros dispositivos recepción/imagenología/enfermería, computador dirección y pantalla gemelo digital deben compartir estado. Una reserva debe aparecer automáticamente en los demás dispositivos sin recargar. Persistencia, concurrencia, idempotencia, reconexión y sincronización. No conectar todavía Redmi ni Entity Core real. Definir contrato sustituible por Entity Core sin reconstruir interfaces.
### 4.2 Aplicaciones independientes
Direcciones de acceso independientes, identidad, contexto, permisos y navegación propios. No depender del selector de roles; conservarlo opcionalmente como herramienta administrativa.
### 4.3 Universo hospitalario
Escala sintética inicial: 160 consultorios, 180 médicos, 128 camas, 8 quirófanos, 450 integrantes del personal, 8.000 pacientes y un año de actividad histórica. No son cifras oficiales; ajustar distribución para coherencia arquitectónica y operativa. Médicos con identidad, especialidad, fotografía representativa, consultorio, horarios, agenda y actividad. Habitaciones con ubicación, camas, capacidad, equipamiento y estado. Departamentos con personal, recursos, horarios, espacios y actividad. Generar registros coherentes de consultas, pacientes, estudios, intervenciones, hospitalización, facturación, inventarios, mantenimiento y operaciones. Indicadores derivados de registros. Ana es una paciente más. Datos clínicos exclusivamente ficticios; distinguir información institucional verificada.
### 4.4 Modelo del mundo
Conservar y ampliar entidades con identidad, estado, relaciones, capacidades, eventos, historial, ubicación y permisos. Aplicaciones consultan y modifican mediante capacidades autorizadas. Una operación modifica el modelo compartido, no múltiples estados visuales independientes.
### 4.5 Entity Demo Session
Sesiones independientes con estado hospitalario, reloj, participantes, acontecimientos y progreso narrativo propios. Incorporar dispositivos mediante código o QR y asignar identidades. Reiniciar una sesión no afecta otras.

## 5. Entity Presentation Controller
Aplicación independiente para pitch presencial y producción audiovisual. Una persona narra la historia mientras se ejecutan operaciones reales en diferentes dispositivos.
Capítulos:
1. Día 1, 18:00 — Reserva médica.
2. Día 2, 09:30 — Primera consulta.
3. Día 2, 11:00 — Estudios diagnósticos.
4. Día 3, 15:00 — Evaluación y planificación quirúrgica.
5. Día 7, 18:00 — Preparación preoperatoria.
6. Día 8, 06:30 — Ingreso hospitalario.
7. Día 8, 08:00 — Intervención quirúrgica.
8. Día 8, 11:00 — Cuidados intensivos.
9. Día 9, 10:00 — Hospitalización.
10. Día 11, 14:00 — Alta médica.
11. Día 12, 08:00 — Recuperación domiciliaria.

Cada capítulo incluye título, fecha/hora simuladas, fragmento de narración original, aplicación protagonista, participantes, operaciones, aplicaciones donde se reflejan consecuencias y cumplimiento. Controles anterior/siguiente, selección, reinicio, guardar y recuperar puntos de control. Teleprompter privado con narración y acciones. Reloj sincronizado. Avanzar tiempo no falsifica operaciones humanas; activar únicamente acontecimientos temporales programados, como recordatorios. Recuperar puntos de control preparados para ensayos, presentación y grabación.

## 6. Metodología
Circuitos completos, no departamentos aislados. Para cada etapa definir participantes, interfaces, entidades, capacidades, eventos, consecuencias y pruebas de aceptación. No cerrar una etapa sin comprobar consecuencias en todos los participantes correspondientes. Desarrollar simultáneamente experiencia humana, operativa, espacial y directiva. Gemelo y Hospital Operations Center evolucionan con cada etapa.

## 7. Etapa 1 — Búsqueda, reserva y pago
Mi Santa Ana: buscar por nombre, especialidad y disponibilidad; fotografías, perfiles, horarios, consultorios y ubicaciones. Ana selecciona a Elena Vega, cirugía general, reserva y paga de forma simulada. Verificar disponibilidad, impedir reservas incompatibles, registrar cita y pago, generar comprobante y QR funcional, actualizar agenda médica, recepción, finanzas, dirección y notificaciones, vincular y localizar consultorio en gemelo. Agenda médica completa con otros pacientes. Recepción muestra citas previstas, confirmadas, canceladas y registradas. Probar cancelaciones, reprogramaciones, pagos rechazados simulados y duplicados. Prueba obligatoria entre dispositivos sin recarga.

## 8. Etapa 2 — Llegada y consulta
Escanear QR con cámara o introducir código alternativo. Actualizar cita y sala de espera, notificar médico. Médico llama a Ana, inicia consulta, consulta expediente, registra antecedentes, síntomas y observaciones y emite órdenes. Paciente recibe llamado. Órdenes de laboratorio e imagenología aparecen inmediatamente en departamentos responsables.

## 9. Etapa 3 — Laboratorio e imagenología
Estaciones especializadas con bandejas, prioridades, pacientes, recursos y estados. Recepción de órdenes, llegada, asignación de equipos, identificación de muestras, inicio y fin, resultados, carga y visualización de documentos e imágenes, validación profesional y publicación autorizada. Documentos sintéticos e imágenes demostrativas sin datos privados reales, realmente consultables. Resultados validados en expediente y portal médico; notificación y publicación autorizada al paciente. Reserva de consulta de revisión.

## 10. Etapa 4 — Planificación quirúrgica
Segunda consulta: revisión de resultados y diagnóstico ficticio de patología de vesícula biliar con vigilancia posoperatoria especializada indicada. Consultar disponibilidad de quirófanos, cirujanos, anestesiólogos, enfermería, asistentes, instrumental, equipos, cuidados intensivos, habitaciones y camas. Proponer combinación compatible y reservar coordinadamente tras confirmación médica. Evitar conflictos. Generar tareas para coordinación, anestesiología, esterilización, enfermería, admisiones y UCI. Actualizar agendas autorizadas y portal paciente.

## 11. Etapa 5 — Preparación e ingreso
Evaluaciones, tareas y verificaciones preoperatorias. Anestesiólogo registra evaluación, esterilización confirma instrumental, enfermería/admisiones verifican habitación. Instrucciones aprobadas por equipo médico y recordatorio un día antes mediante reloj simulado. Check-in quirúrgico, admisión, tarea de acompañamiento, signos vitales, observaciones y verificaciones. Registros visibles inmediatamente para profesionales autorizados. No iniciar intervención hasta confirmar condiciones necesarias.

## 12. Etapa 6 — Intervención
Traslado, ingreso a quirófano, presencia del equipo, verificaciones, inicio, acontecimientos, observaciones y procedimientos demostrativos. Profesional autorizado confirma finalización y traslado a UCI. Actualizar episodio, quirófano, agenda, ubicación, recursos, indicadores y tareas UCI. Generar limpieza automáticamente. No liberar quirófano hasta completar acondicionamiento y verificaciones.

## 13. Etapa 7 — Cuidados intensivos
Estación UCI con información necesaria para admitir paciente, signos vitales periódicos, observaciones, cuidados, indicaciones y medicamentos administrados. Médico consulta evolución remota con gráficos derivados de registros. Nuevas indicaciones llegan a enfermería y farmacia según corresponda. Registrar recepción, ejecución y resultado. Decisiones clínicas exclusivamente de profesionales autorizados dentro del escenario, no autónomas.

## 14. Etapa 8 — Hospitalización
Autorizar traslado UCI a habitación, verificar disponibilidad efectiva, actualizar camas y ubicación, generar limpieza del espacio liberado. Enfermería: pacientes asignados, agenda de cuidados, signos vitales, medicación, indicaciones, rondas, observaciones, tareas por turno y novedades. Integrar alimentación, farmacia interna, suministros y servicios generales. Médico dispone de visión continua de pacientes asignados.

## 15. Etapa 9 — Operaciones y seguridad
Desarrollo transversal desde primeras etapas. Limpieza, mantenimiento, logística y acondicionamiento: tareas con ubicación, prioridad, responsable, protocolo, estado e historial; aceptar, iniciar, registrar observaciones, finalizar e inspeccionar cuando corresponda. Distinguir disponible, reservado, ocupado, pendiente de limpieza, en acondicionamiento y fuera de servicio.
Spatial Intelligence: cámara simulada detecta permanencia en zona restringida, genera evento localizado, notifica seguridad. Consultar cámara, localizar incidencia, asignar agente, verificar presencialmente familiar y autorización de visita, resolver y registrar historial e indicadores. Sin biometría ni cámaras físicas.

## 16. Etapa 10 — Alta y continuidad
Médico autoriza alta, informe consultable, recetas, instrucciones domiciliarias y seguimiento. Activar enfermería, admisiones, administración y farmacia. Liquidación demostrativa. Familiar autorizado presenta QR; farmacéutico verifica receta, existencias, prepara y dispensa. Actualizar inventario y reposición cuando corresponda. Paciente recibe informe, recetas, medicamentos, horarios, duración, recordatorios, instrucciones, cita, documentos autorizados y comprobantes. Recordatorios responden al reloj simulado. Salida activa limpieza e inspección de habitación antes de liberarla. Episodio íntegramente registrado.

## 17. Gemelo digital transversal
Conservar arquitectura y ampliar conexión al modelo. Navegación bidireccional: médico a consultorio; consultorio a médicos, horarios y disponibilidad; habitación a estado, camas, recursos y tareas autorizadas; quirófano a agenda, preparación y recursos; incidencia a posición; cámara a transmisión simulada y eventos. Capas independientes: arquitectura/orientación, consultorios/profesionales, ocupación, actividad quirúrgica, equipamiento, limpieza/mantenimiento, seguridad/accesos, cámaras/sensores y flujos/actividad espacial. Cambios del modelo reflejados en gemelo. Identificadores espaciales persistentes Blender/web. Interiores no verificados son demostrativos.

## 18. Hospital Operations Center
Aplicación directiva especializada: pasado, presente y futuro planificado. Indicadores derivados del universo sintético: pacientes atendidos, consultas, ingresos, altas, ocupación, camas disponibles, utilización de quirófanos, intervenciones programadas, estudios, esperas, actividad por especialidad/departamento, facturación, inventarios, tareas, mantenimiento e incidencias. Períodos diarios, semanales, mensuales y anuales. Drill-down a registros y espacios correspondientes. Sin valores estáticos para simular cambios. Actualización automática tras operaciones de Ana.

## 19. Diseño
Identidad visual institucional común, experiencias distintas. Mi Santa Ana móvil visual y sencilla; portal médico espacio clínico profesional; recepción citas/llegadas/identificación/espera; enfermería tablet y cuidados; imagenología órdenes/imágenes/informes; laboratorio muestras/procesamiento/resultados; farmacia prescripciones/dispensación/inventario; coordinación quirúrgica agendas/recursos/preparación; operaciones móviles tareas/ubicaciones; seguridad cámaras/incidencias/accesos; dirección escritorio y gran formato. No usar la misma plantilla de dashboard.

## 20. Privacidad
Permisos efectivos en backend demostrativo, no solo filtros visuales. Paciente: información propia autorizada; médico: pacientes bajo responsabilidad; enfermería: asignados e indicaciones; diagnóstico: órdenes y contexto necesario; farmacia: prescripciones; limpieza: espacios/tareas sin diagnósticos; seguridad: accesos/incidencias sin expedientes; dirección: agregados y registros autorizados. Auditar actor, momento y entidad de cada operación. Exclusivamente datos sintéticos. No presentar como infraestructura certificada para expedientes reales.

## 21. Fase 11 — Fuera del alcance actual
Integración posterior con Entity Core real y Redmi Note 12S como servidor experimental. Separar aplicaciones, transporte, modelo, persistencia y capacidades; documentar contratos sustituibles. No configurar servidor personal, instalar IA ni introducir dependencias LLM. Inteligencia estructural mediante relaciones, capacidades, eventos y reglas deterministas.

## 22. Validación
Pruebas unitarias, integración y navegador por etapa: persistencia, sincronización entre contextos independientes, aislamiento de sesiones, concurrencia, duplicados, permisos, documentos, QR, notificaciones, estados, consecuencias interdepartamentales, indicadores, relaciones espaciales, reconexión, reloj, capítulos, reinicio y puntos de control. Recorrer toda la historia y repetir con otros pacientes y médicos sin cambiar código. Probar versión publicada. Distinguir pruebas automatizadas de físicas; agrupar estas últimas al final sin bloquear desarrollo.

## 23. Autorización y ejecución
Autorizado a inspeccionar, modificar, ampliar, implementar, probar y autocorregir. Ejecutar fase cero a etapa 10 progresivamente. Documentar progreso, pruebas y decisiones en [PROGRESO.md](PROGRESO.md), commits identificables por etapa. Conservar íntegra la historia original. No limitarse a otro plan. Si hay impedimentos reales de acceso, credenciales o infraestructura, documentarlos y continuar tareas independientes. No inventar pruebas ni despliegues.

## 24. Resultado
Demostración hospitalaria integral con aplicaciones independientes sincronizadas y modelo compartido. Presentador narra mientras se utilizan aplicaciones reales; público observa consecuencias inmediatas entre dispositivos y departamentos, dirección y gemelo. Controlador de capítulos, tiempo y recuperación de escenas para presentación y video. No una presentación que simula un hospital inteligente, sino un hospital demostrativo funcional presentado mediante una historia.

La historia de Ana es la demostración. El hospital entero es el producto.
