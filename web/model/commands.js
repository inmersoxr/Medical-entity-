import { detectionFor } from './spatial-observations.js';
import {emergencyRules} from './emergency.js';
import { episodeRules } from './episode.js';

function check(condition, message) {
  if (!condition) throw Error(message);
}
function step(role, kind, before, after, label, run, options) {
  return { role, kind, before, after, label, run, options };
}
const status = (entity, expected) => entity?.state.status === expected;
const candidates = (entities, type) => Object.values(entities).filter(e => e.type === type);
const option = (entity, available = true) => ({
  key: entity.key, name: entity.attributes.name, status: entity.state.status, available
});
const freeBeds = ({ entities, entity }) => candidates(entities, 'Bed')
  .filter(bed => bed.key !== entity.state.bed).map(bed => option(bed, status(bed, 'disponible')));
const availablePatients = ({ entities }) => {
  const admitted = candidates(entities, 'Admission').filter(e => status(e,'activa')).map(e => e.attributes.patient);
  return candidates(entities, 'Patient').filter(e=>!e.attributes.historical).map(e => option(e, !admitted.includes(e.key)));
};
function roomOptions({ entities, entity }) {
  return candidates(entities, 'OperatingRoom').filter(room =>
    room.attributes.compatibility === entity.attributes.compatibility && room.attributes.window === entity.attributes.window)
    .map(room => option(room, status(room, 'disponible')));
}
function publicClinicCase(ctx, key) {
  const local = ctx.read(key);
  ctx.send(local.attributes.doctor, local);
}
function appointmentCase(ctx, kind, name, state, fields = {}) {
  const { entity, actor, add } = ctx;
  return add(kind, name, state, { patient: entity.attributes.patient, patientName:entity.attributes.patientName, doctor: actor.key,
    encounter: entity.attributes.encounter || entity.key, ...fields });
}
function diagnostic(department) {
  return ctx => {
    check(!ctx.list('DiagnosticOrder').some(e => e.attributes.encounter === ctx.entity.key && e.attributes.department === department),
      'Este estudio ya fue solicitado durante la consulta');
    ctx.send('santaana', appointmentCase(ctx, 'DiagnosticOrder', 'Orden de ' + department, 'solicitada', { department,parent:department==='laboratorio'?'laboratorio-t3':'diagnostico',summary:department==='laboratorio' ? 'Panel sintético preoperatorio.' : 'Ecografía abdominal simulada.' }));
  };
}
function pay(ctx) {
  const { entity, add, send, read } = ctx;
  const { patient, doctor, time } = entity.attributes;
  const method=ctx.option??'tarjeta';
  check(['tarjeta','transferencia'].includes(method),'Selecciona tarjeta o transferencia simulada');
  const receipt = add('LedgerEntry', 'Ingreso · consulta simulada', 'registrado',
    { amount:45, currency:'USD', method, classification:'ingreso', parent:'entrada', patient, appointment:entity.key, recordedAt:ctx.next.clock.at });
  add('Invoice', 'Comprobante simulado de consulta', 'emitido', { patient, appointment:entity.key, subject:receipt.key, amount:45, currency:'USD', method });
  add('Reminder', 'Recordatorio · consulta a las ' + time, 'programado', { patient, appointment:entity.key, parent:entity.attributes.parent });
  ctx.update(entity.key,{ code:crypto.randomUUID(), payment:'aprobado',paymentMethod:method });
  add('Notification','Cita confirmada','nueva',{ patient,appointment:entity.key });
  add('ReceptionTurn', 'Turno de consulta · ' + time, 'pendiente', { patient, appointment:entity.key, parent:'entrada' });
  send(doctor, read(entity.key));
}
function closeTasks(ctx, reference) {
  for (const task of ctx.list('CleaningTask')) {
    if (task.attributes.subject === reference && ['asignada','en limpieza'].includes(task.state.status)) ctx.update(task.key, { status:'completada' });
  }
}
function assignCleaningWorker(ctx,task) {
  if (!task.state.staffId) {
    const worker=ctx.list('Staff').find(item=>item.attributes.unit==='limpieza'&&item.state.status!=='ausente');
    if (worker) ctx.update(task.key,{staffId:worker.key});
  }
}
function cleanResource(ctx) {
  if (ctx.entity.type==='CleaningTask') assignCleaningWorker(ctx,ctx.entity);
  const resource = ctx.entity.attributes.subject ? ctx.read(ctx.entity.attributes.subject) : ctx.entity;
  if (resource.type === 'Bed') {
    check(status(resource, 'sucia'), 'La cama no está pendiente de limpieza');
    ctx.update(resource.key, { status:'inspección' });
  } else {
    check(status(resource, 'por limpiar'), 'La sala no está pendiente de limpieza');
    ctx.update(resource.key, { status:'por inspeccionar' });
  }
  closeTasks(ctx, resource.key);
}
function inspect(ctx) {
  ctx.add('Inspection', 'Inspección · ' + ctx.entity.attributes.name, 'aprobada',
    { subject:ctx.entity.key, parent:ctx.entity.attributes.parent, protocol:ctx.entity.type === 'Bed' ? 'pr-limpieza' : 'pr-qx' });
}
function nursingAssignment(ctx, bed, patient, admission) {
  ctx.add('NursingTask', 'Ronda · ' + bed.attributes.name, 'pendiente',
    { bed:bed.key, admission, patient, parent:bed.attributes.parent,staffId:'enf-santos' });
}
export function changeStock(ctx, key, delta, source, description) {
  const item = ctx.read(key);
  const quantity = item.state.quantity + delta;
  check(quantity >= 0, 'El inventario disponible es insuficiente');
  ctx.update(key, { quantity });
  ctx.add('StockMovement', description, 'registrado',
    { sku:key, amount:delta, subject:source, parent:item.attributes.parent });
  if (quantity < item.attributes.minimum && status(ctx.read(key), 'abierto')) {
    ctx.update(key, { status:'solicitado' });
    ctx.add('Purchase', 'Reposición · ' + item.attributes.name, 'solicitada',
      { sku:key, quantity:Math.max(8, item.attributes.minimum * 2), supplier:'proveedor-c',
        unitCost:3, cost_center:item.attributes.parent, parent:item.attributes.parent });
  }
}
function surgery(ctx) {
  const entity = ctx.read(ctx.entity.key);
  const room = ctx.read(entity.state.room);
  if (!entity.attributes.doctor) return;
  ctx.send(entity.attributes.doctor, {
    ...entity, state:{ ...entity.state, roomLabel:room?.attributes.name }
  });
}
function requirePrepared(ctx) {
  check(status(ctx.read('kit'),'estéril'), 'Esterilización debe validar el instrumental primero');
  check(status(ctx.read('monitor'),'operativo'), 'Verifica que el equipo biomédico esté operativo');
  check(status(ctx.read('equipoqx'),'asignado'), 'Asigna personal a la cirugía');
}

export const rules = {
  ...episodeRules,
  ...emergencyRules,
  reset: step('direccion','Scenario',undefined,undefined,'Restablecer ensayo'),
  reservar: step('paciente','Slot','disponible','reservada','Reservar cita', ctx => {
    const { doctor, parent, time = '09:30', date = '2026-12-02' } = ctx.entity.attributes;
    check(!ctx.list('Appointment').some(item=>item.attributes.patient===ctx.actor.key && item.attributes.date===date && item.attributes.time===time && item.state.status!=='cancelada'),'Tienes otra cita en esa hora');
    const professional = ctx.read('prof-' + doctor);
    const patient=ctx.read(ctx.actor.key);
    if (patient.attributes.historical) ctx.update(patient.key,{}, { historical:false });
    const appointment = ctx.add('Appointment', 'Consulta · ' + professional.attributes.name, 'reservada',
      { patient:ctx.actor.key, patientName:ctx.read(ctx.actor.key).attributes.name, doctor, office:professional.attributes.parent ?? parent, slot:ctx.entity.key, parent:professional.attributes.parent ?? parent, time, date });
    ctx.send(doctor, appointment);
  }),
  pagar: step('paciente','Appointment','reservada','pagada','Simular pago', pay),
  rechazar_pago: step('paciente','Appointment','reservada',null,'Probar pago rechazado',ctx=>{
    ctx.update(ctx.entity.key,{payment:'rechazado'});
    ctx.add('PaymentAttempt','Intento simulado rechazado','rechazado',{patient:ctx.entity.attributes.patient,appointment:ctx.entity.key});
  }),
  cancelar_cita: step('paciente','Appointment',['reservada','pagada'],'cancelada','Cancelar cita',ctx=>{
    const {slot,patient}=ctx.entity.attributes;
    ctx.update(slot,{status:'disponible'});
    ctx.update(ctx.entity.key,{code:null});
    for (const e of [...ctx.list('Reminder'),...ctx.list('ReceptionTurn')]) {
      if (e.attributes.appointment===ctx.entity.key) ctx.update(e.key,{status:'cancelado'});
    }
    if (ctx.entity.state.status==='pagada')
      ctx.add('LedgerEntry','Reembolso simulado','registrado',{amount:45,currency:'USD',classification:'egreso',patient,appointment:ctx.entity.key});
    publicClinicCase(ctx,ctx.entity.key);
  }),
  reprogramar_cita: step('paciente','Appointment',['reservada','pagada'],null,'Reprogramar cita',ctx=>{
    const next=ctx.read(ctx.option);
    const time=next.attributes.time||'09:30';
    const date=next.attributes.date||'2026-12-02';
    check(!ctx.list('Appointment').some(e=>e.key!==ctx.entity.key&&e.attributes.patient===ctx.actor.key&&e.attributes.date===date&&e.attributes.time===time&&e.state.status!=='cancelada'),
      'Ya existe otra cita en ese horario');
    ctx.update(ctx.entity.attributes.slot,{status:'disponible'});
    ctx.update(next.key,{status:'reservada'});
    ctx.update(ctx.entity.key,ctx.entity.state.code?{code:crypto.randomUUID()}:{},{slot:next.key,time,date});
    for (const reminder of ctx.list('Reminder')) if (reminder.attributes.appointment===ctx.entity.key)
      ctx.update(reminder.key,{}, {name:'Recordatorio · consulta a las '+time});
    publicClinicCase(ctx,ctx.entity.key);
  },({entities,entity})=>candidates(entities,'Slot').filter(slot=>slot.attributes.doctor===entity.attributes.doctor&&slot.key!==entity.attributes.slot)
    .map(slot=>option(slot,status(slot,'disponible')))),
  cobrar: step('recepcion','Appointment','reservada','pagada','Confirmar pago simulado', pay),
  llegada: step('recepcion','Appointment','pagada','en espera','Confirmar llegada', ctx => {
    check(!ctx.entity.state.code || ctx.option === ctx.entity.state.code,'El código no corresponde a la cita');
    for (const item of [...ctx.list('Reminder'), ...ctx.list('ReceptionTurn')])
      if (item.attributes.appointment === ctx.entity.key) ctx.update(item.key, { status:'completado' });
    ctx.update(ctx.entity.key,{arrivedAt:ctx.next.clock.at});
    publicClinicCase(ctx, ctx.entity.key);
  }),
  llamar_turno: step('recepcion','ReceptionTurn','pendiente','llamado','Llamar turno'),
  confirmar_cita: step('recepcion','Appointment','pagada',null,'Enviar confirmación', ctx => {
    check(!ctx.entity.state.confirmed, 'La confirmación ya se envió');
    ctx.update(ctx.entity.key, { confirmed:true });
    publicClinicCase(ctx, ctx.entity.key);
  }),
  llamar_paciente: step('medico','Appointment','en espera','en consulta','Llamar a paciente',ctx=>{
    ctx.update(ctx.entity.key,{calledAt:ctx.next.clock.at});
    ctx.send('santaana',ctx.read(ctx.entity.key));
    ctx.send('santaana',appointmentCase(ctx,'Notification','Puedes pasar a consulta','nueva',{appointment:ctx.entity.key}));
  }),
  abrir_consulta: step('medico','Appointment','en consulta','consulta abierta','Abrir consulta',ctx=>ctx.send('santaana',ctx.read(ctx.entity.key))),
  registrar_clinica: step('medico','Appointment','consulta abierta',null,'Registrar antecedentes y síntomas',ctx=>{
    const text=String(ctx.option??'').trim();
    check(text.length>=12&&text.length<=500,'Registra entre 12 y 500 caracteres de información sintética');
    ctx.add('ClinicalNote','Anotación clínica de la consulta','registrada',{
      doctor:ctx.actor.key,patient:ctx.entity.attributes.patient,encounter:ctx.entity.key,summary:text
    });
  }),
  orden_lab: step('medico','Appointment',['en consulta','consulta abierta'],null,'Firmar orden de laboratorio', diagnostic('laboratorio')),
  orden_imagen: step('medico','Appointment',['en consulta','consulta abierta'],null,'Firmar orden de imagenología', diagnostic('imagenologia')),
  programar_estudio: step('diagnostico','DiagnosticOrder','solicitada','programada','Programar examen', ctx => {
    if (ctx.actor.role === 'imagenologia') {
      check(status(ctx.read('imagen'),'operativo'), 'El equipo de imagen debe estar operativo');
      check(!ctx.list('DiagnosticOrder').some(e => e.attributes.department === 'imagenologia' &&
        ['programada','presentada','en proceso'].includes(e.state.status) && e.key !== ctx.entity.key), 'El equipo ya está comprometido en esta franja');
    }
    const urgent=ctx.entity.attributes.emergency;
    ctx.update(ctx.entity.key,{
      date:urgent?ctx.next.clock.at.slice(0,10):'2026-12-02',
      time:urgent?ctx.next.clock.at.slice(11,16):ctx.actor.role === 'imagenologia' ? '11:00' : '10:45'
    });
  }),
  llegada_estudio: step('diagnostico','DiagnosticOrder','programada','presentada','Registrar llegada al examen',ctx=>{
    const reference=ctx.actor.role==='laboratorio' ? 'MUESTRA-'+ctx.entity.key.slice(0,8) : 'imagen';
    check(ctx.actor.role==='laboratorio'||status(ctx.read(reference),'operativo'),'El equipo no está operativo');
    ctx.update(ctx.entity.key,{reference,arrivedAt:ctx.next.clock.at});
  }),
  iniciar_examen: step('diagnostico','DiagnosticOrder','presentada','en proceso','Iniciar examen',ctx=>{
    ctx.update(ctx.entity.key,{startedAt:ctx.next.clock.at});
  }),
  registrar_resultado: step('diagnostico','DiagnosticOrder','en proceso','por validar','Registrar resultado ficticio', ctx => {
    ctx.update(ctx.entity.key,{ draft:'Estudio ficticio completado. Informe preparado para revisión.' });
  }),
  publicar_resultado: step('diagnostico','DiagnosticOrder','por validar','resultado publicado','Validar y publicar resultado', ctx => {
    const { patient, doctor, encounter, department, emergency } = ctx.entity.attributes;
    ctx.update(ctx.entity.key,{publishedAt:ctx.next.clock.at});
    const result = ctx.add('DiagnosticResult', 'Resultado de ' + department + ' · ficticio', 'publicado',
      { patient, patientName:ctx.entity.attributes.patientName, doctor, encounter, department, emergency, order:ctx.entity.key, parent:ctx.entity.attributes.parent, summary:department==='laboratorio' ? 'Panel sintético de control preparado para revisión por la médica.' :
        'Ejercicio de ecografía con hallazgo simulado para la segunda consulta.',
        evidence:department==='laboratorio' ? [['Marcador A','7.2 unidades demo'],['Marcador B','18 unidades demo']] :
          [['Estudio','Ecografía abdominal simulada'],['Hallazgo ficticio','Imagen de ejemplo para revisión profesional']],
        image:department==='imagenologia'?'eco-sintetica.png':undefined,reference:ctx.entity.state.reference });
    ctx.add('Notification','Resultado de '+department+' disponible','nueva',{patient,encounter});
    if (doctor) ctx.send(doctor,result);
  }),
  revisar_resultado: step('medico','DiagnosticResult','publicado','revisado','Revisar resultado'),
  recetar: step('medico','DiagnosticResult','revisado','receta emitida','Firmar receta ficticia', ctx => {
    ctx.send('santaana', appointmentCase(ctx, 'Prescription', 'Receta ficticia · suministro demo', 'prescrita',
      { result:ctx.entity.key, medication:'Suministro demo', quantity:1, instructions:'Ejemplo sin indicación clínica.' }));
  }),
  seguimiento: step('medico','Appointment','consulta abierta','seguimiento programado','Programar seguimiento', ctx => {
    ctx.send('santaana', appointmentCase(ctx, 'Followup', 'Seguimiento de consulta', 'programado', { time:'16:30' }));
  }),
  dispensar: step('farmacia','Prescription','prescrita','dispensada','Dispensar receta ficticia', ctx =>
    changeStock(ctx,'stock',-ctx.entity.attributes.quantity,ctx.entity.key,'Salida por dispensación')),
  citar_revision: step('medico','Appointment','consulta abierta','revisión programada','Programar segunda consulta',ctx=>{
    const results=ctx.list('DiagnosticResult').filter(item=>item.attributes.encounter===ctx.entity.key);
    check(new Set(results.map(item=>item.attributes.department)).size===2,'Espera los dos informes autorizados');
    const review=appointmentCase(ctx,'Appointment','Segunda consulta · revisión diagnóstica','revisión pendiente',
      {date:'2026-12-03',time:'15:00',parent:ctx.entity.attributes.office??'consulta-304',
        office:ctx.entity.attributes.office??'consulta-304',patientName:ctx.entity.attributes.patientName});
    ctx.send('santaana',ctx.read(ctx.entity.key));
    ctx.send('santaana',review);
  }),
  cerrar_agenda: step('medico','PrivateAgenda','disponible','bloqueada','Bloquear agenda privada'),
  abrir_agenda: step('medico','PrivateAgenda','bloqueada','disponible','Liberar agenda privada'),
  compartir_agenda: step('medico','PrivateAgenda',['disponible','bloqueada'],null,'Compartir disponibilidad con Centro del Austro', ctx => {
    const value = ctx.entity.state.status;
    const publication = ctx.add('Availability','Disponibilidad compartida · 16:00',value,{ time:'16:00' });
    ctx.send('centro',{ ...publication, key:'availability-' + ctx.actor.key });
  }),
  ingreso: step('admisiones','Bed','disponible','ocupada','Asignar cama', ctx => {
    const patient = ctx.read(ctx.option);
    const admission = ctx.add('Admission',patient.attributes.name + ' · estancia','activa',
      { patient:patient.key,patientName:patient.attributes.name,staffId:'enf-santos', parent:ctx.entity.attributes.parent,responsible:'enf-santos' },{ bed:ctx.entity.key,arrivedAt:ctx.next.clock.at });
    nursingAssignment(ctx,ctx.entity,patient.key,admission.key);
  }, availablePatients),
  traslado: step('admisiones','Admission','activa',null,'Trasladar estancia', ctx => {
    const bed = ctx.read(ctx.option);
    const previous = ctx.entity.state.bed;
    const { patient } = ctx.entity.attributes;
    ctx.update(ctx.entity.key,{ bed:bed.key },{ parent:bed.attributes.parent });
    ctx.update(bed.key,{ status:'ocupada' });
    ctx.update(previous,{ status:'sucia' });
    ctx.add('CleaningTask','Limpieza por traslado · ' + ctx.read(previous).attributes.name,'asignada',
      { subject:previous, parent:ctx.read(previous).attributes.parent });
    for (const task of ctx.list('NursingTask')) {
      if (task.attributes.admission === ctx.entity.key && status(task,'pendiente'))
        ctx.update(task.key,{ status:'reasignada' });
    }
    nursingAssignment(ctx,bed,patient,ctx.entity.key);
  }, freeBeds),
  ronda: step('enfermeria','NursingTask','pendiente','realizada','Registrar ronda', ctx => {
    const bed = ctx.entity.attributes.bed;
    check(status(ctx.read(bed),'ocupada'), 'La cama ya no está asignada');
    ctx.update(bed,{ status:'atendida' });
  }),
  servicio_enf: step('enfermeria','Admission','activa',null,'Solicitar ropa y preparación', ctx => {
    check(!ctx.list('ServiceRequest').some(item => item.attributes.subject === ctx.entity.key && item.state.status !== 'entregada'),
      'Ya existe una solicitud abierta para esta estancia');
    ctx.add('ServiceRequest','Ropa y preparación · ' + ctx.read(ctx.entity.state.bed).attributes.name,'solicitada',
      { parent:ctx.entity.attributes.parent, service:'Lavandería', quantity:2, subject:ctx.entity.key });
  }),
  alta: step('admisiones','Admission','activa','alta','Registrar alta', ctx => {
    const bed = ctx.read(ctx.entity.state.bed);
    check(status(bed,'atendida'), 'Enfermería debe cerrar la ronda antes del alta');
    ctx.update(bed.key,{ status:'sucia' });
    ctx.update(ctx.entity.key,{leftAt:ctx.next.clock.at});
    ctx.add('CleaningTask','Limpieza de ' + bed.attributes.name,'asignada',
      { subject:bed.key, parent:bed.attributes.parent });
  }),
  comenzar_limpieza: step('limpieza','CleaningTask','asignada','en limpieza','Iniciar acondicionamiento',ctx=>{
    assignCleaningWorker(ctx,ctx.entity);
    ctx.update(ctx.entity.key,{startedAt:ctx.next.clock.at});
  }),
  limpiar: step('limpieza','CleaningTask',['asignada','en limpieza'],null,'Confirmar limpieza',cleanResource),
  inspeccionar: step('calidad','Bed','inspección','disponible','Aprobar habitación',inspect),
  liberar_quirofano: step('calidad','OperatingRoom','por inspeccionar','disponible','Liberar quirófano',inspect),
  solicitar_cirugia: step('medico','Appointment',['en consulta','consulta abierta'],null,'Solicitar cirugía programada', ctx => {
    check(!ctx.list('SurgeryRequest').some(e => e.attributes.encounter === ctx.entity.key), 'Esta consulta ya tiene una solicitud quirúrgica');
    ctx.send('santaana',appointmentCase(ctx,'SurgeryRequest','Cirugía programada · caso ficticio','solicitada',
      { compatibility:'general', window:'09:30–10:30' }));
  }),
  programar: step('quirofano','SurgeryRequest','solicitada','programada','Asignar quirófano', ctx => {
    ctx.update(ctx.option,{ status:'reservado' });
    ctx.update(ctx.entity.key,{ room:ctx.option, window:ctx.entity.attributes.window },{ parent:ctx.option });
    surgery(ctx);
  }, roomOptions),
  asignar_equipo: step('quirofano','SurgeryRequest','programada','equipo asignado','Asignar equipo de turno', ctx => {
    check(status(ctx.read('equipoqx'),'disponible'), 'El equipo quirúrgico ya está asignado');
    ctx.update('equipoqx',{ status:'asignado' });
    ctx.update(ctx.entity.key,{ team:'Equipo quirúrgico de turno', kit:'kit' });
    surgery(ctx);
  }),
  esterilizar: step('esterilizacion','SterileKit','pendiente','estéril','Validar esterilización'),
  preparar: step('esterilizacion','SurgeryRequest','equipo asignado','preparada','Confirmar preparación', ctx => {
    requirePrepared(ctx); surgery(ctx);
  }),
  iniciar_cirugia: step('quirofano','SurgeryRequest','preparada','en curso','Iniciar uso de quirófano', ctx => {
    requirePrepared(ctx);
    check(status(ctx.read(ctx.entity.state.room),'reservado'), 'La sala ya no está reservada');
    ctx.update(ctx.entity.state.room,{ status:'ocupado' });
    surgery(ctx);
  }),
  terminar_cirugia: step('quirofano','SurgeryRequest','en curso','finalizada','Terminar y enviar a limpieza', ctx => {
    const room = ctx.read(ctx.entity.state.room);
    ctx.update(room.key,{ status:'por limpiar' });
    ctx.update('equipoqx',{ status:'disponible' });
    ctx.update('kit',{ status:'pendiente' });
    ctx.add('CleaningTask','Limpieza de ' + room.attributes.name,'asignada',{ subject:room.key, parent:room.key });
    surgery(ctx);
  }),
  consumir: step('abastecimiento','Inventory',['abierto','solicitado'],null,'Registrar consumo', ctx =>
    changeStock(ctx,ctx.entity.key,-1,ctx.entity.key,'Consumo departamental')),
  ordenar_compra: step('compras','Purchase','solicitada','ordenada','Emitir orden de compra'),
  recibir_compra: step('compras','Purchase','ordenada','recibida','Recibir en bodega', ctx => {
    const { sku, quantity, supplier, unitCost, cost_center } = ctx.entity.attributes;
    ctx.update(sku,{ warehouse:ctx.read(sku).state.warehouse + quantity });
    ctx.add('LedgerEntry','Egreso · adquisición de materiales','registrado',
      { amount:quantity * unitCost, currency:'USD', classification:'egreso', subject:ctx.entity.key, supplier, cost_center });
    ctx.add('StockMovement','Entrada a bodega','registrado',{ sku, amount:quantity, subject:ctx.entity.key, parent:'gestion' });
  }),
  distribuir: step('logistica','Purchase','recibida','distribuida','Entregar al departamento', ctx => {
    const { sku, quantity } = ctx.entity.attributes;
    const stock = ctx.read(sku);
    check(stock.state.warehouse >= quantity,'La recepción no tiene inventario suficiente');
    ctx.update(sku,{ warehouse:stock.state.warehouse - quantity, status:'abierto' });
    changeStock(ctx,sku,quantity,ctx.entity.key,'Entrega departamental desde bodega');
  }),
  asignar_servicio: step('logistica','ServiceRequest','solicitada','en reparto','Asignar ruta de servicio'),
  entregar_servicio: step('logistica','ServiceRequest','en reparto','entregada','Confirmar entrega', ctx => {
    if (ctx.entity.attributes.service === 'Lavandería')
      changeStock(ctx,'stock-ropa',-ctx.entity.attributes.quantity,ctx.entity.key,'Entrega de ropa hospitalaria');
  }),
  marcar_turno: step('personal','Shift','programado','activo','Iniciar turno'),
  cerrar_turno: step('personal','Shift','activo','cerrado','Cerrar turno'),
  asignar_personal: step('personal','Staff','disponible','asignado','Asignar a turno', ctx => {
    const shift = ctx.read(ctx.option);
    ctx.update(ctx.entity.key,{ shift:shift.key });
    ctx.update(shift.key,{ staffId:ctx.entity.key },{ staff:ctx.entity.attributes.name });
  }, ({ entities,entity }) => candidates(entities,'Shift')
    .filter(shift => shift.attributes.unit === entity.attributes.unit)
    .map(shift => option(shift,!shift.state.staffId && !status(shift,'cerrado')))),
  liberar_personal: step('personal','Staff','asignado','disponible','Liberar asignación', ctx => {
    const key = ctx.entity.state.shift;
    if (key) ctx.update(key,{ staffId:null },{ staff:null });
    ctx.update(ctx.entity.key,{ shift:null });
  }),
  preventivo: step('mantenimiento','Equipment','operativo','en mantenimiento','Programar mantenimiento preventivo', ctx => {
    ctx.add('WorkOrder','Preventivo · ' + ctx.entity.attributes.name,'abierta',{ equipment:ctx.entity.key, parent:ctx.entity.attributes.parent, category:'preventivo' });
  }),
  falla: step('mantenimiento','Equipment','operativo','fuera de servicio','Reportar falla', ctx => {
    ctx.add('WorkOrder','Correctivo · ' + ctx.entity.attributes.name,'abierta',{ equipment:ctx.entity.key, parent:ctx.entity.attributes.parent, category:'correctivo' });
  }),
  reparar: step('mantenimiento','WorkOrder','abierta','en validación','Registrar trabajo realizado'),
  validar: step('calidad','WorkOrder','en validación','cerrada','Validar equipo', ctx =>
    ctx.update(ctx.entity.attributes.equipment,{ status:'operativo' })),
  conteo: step('seguridad','Camera','activa',null,'Capturar conteo anónimo', ctx => {
    const baseline = ctx.entity.attributes.baseline ?? 11;
    ctx.add('Observation','Conteo de cámara · aforo normal','confirmada',
      { source:ctx.entity.key, parent:ctx.entity.attributes.parent, count:baseline, flow:baseline ? 4 : 0, samples:[Math.min(4,baseline),Math.min(7,baseline),baseline], threshold:18,
        observedAt:ctx.next.clock.at,tracks:detectionFor(ctx.entity) });
  }),
  lectura_sensor: step('seguridad','Sensor','activo',null,'Registrar lectura del sensor', ctx => {
    const baseline = ctx.entity.attributes.baseline || 9;
    ctx.add('Observation','Lectura de sensor · paso anónimo','confirmada',
      { source:ctx.entity.key, parent:ctx.entity.attributes.parent, count:baseline, flow:5, samples:[3,6,baseline], threshold:18 });
  }),
  congestion: step('seguridad','Camera','activa',null,'Simular congestión', ctx => {
    check(!ctx.list('Incident').some(e => e.attributes.source === ctx.entity.key && !status(e,'resuelto')), 'Esta cámara ya tiene una incidencia activa');
    const { parent } = ctx.entity.attributes;
    const observation = ctx.add('Observation','Conteo de cámara · aforo alto','confirmada',
      { source:ctx.entity.key, parent, count:27, flow:11, samples:[8,17,24,27], threshold:18,
        observedAt:ctx.next.clock.at,tracks:detectionFor(ctx.entity) });
    ctx.add('Incident','Congestión en sala de espera','abierto',{ source:ctx.entity.key, subject:observation.key, parent });
  }),
  asignar: step('seguridad','Incident','abierto','asignado','Asignar intervención'),
  resolver: step('seguridad','Incident','asignado','resuelto','Registrar intervención y cierre', ctx =>
    ctx.add('Intervention','Flujo redirigido al acceso alterno','registrada',{ subject:ctx.entity.key, parent:ctx.entity.attributes.parent }))
};

const rulesByType=Map.groupBy(Object.entries(rules),([,rule])=>rule.kind);
const studyDepartment={orden_lab:'laboratorio',orden_imagen:'imagenologia',urg_laboratorio:'laboratorio',urg_imagenologia:'imagenologia'};

export function createActions(snapshot, actor, entity, projection={}) {
  if (actor.role === 'paciente' && entity.attributes.patient && entity.attributes.patient !== actor.key) return [];
  if (actor.role === 'medico' && entity.attributes.doctor && entity.attributes.doctor !== actor.key) return [];
  const department = entity.attributes.department;
  const entities = snapshot.worlds[actor.space].entities;
  return (rulesByType.get(entity.type)??[]).flatMap(([command, rule]) => {
    const states = Array.isArray(rule.before) ? rule.before : [rule.before];
    const role = rule.role === 'diagnostico' ? department : rule.role;
    if (role !== actor.role || rule.kind !== entity.type || !states.includes(entity.state.status)) return [];
    if (rule.eligible && !rule.eligible(entity)) return [];
    if (command === 'confirmar_cita' && entity.state.confirmed) return [];
    // Only offer the next steps that the encounter can actually reach.
    if (studyDepartment[command]&&Object.values(entities).some(i=>i.type==='DiagnosticOrder'&&
      i.attributes.encounter===entity.key&&i.attributes.department===studyDepartment[command]))return [];
    if (command==='citar_revision') {
      const reports=Object.values(entities).filter(i=>i.type==='DiagnosticResult'&&i.attributes.encounter===entity.key);
      if (!['laboratorio','imagenologia'].every(d=>reports.some(i=>i.attributes.department===d)))return [];
    }
    // One immutable list per read. Commands always get a fresh projection.
    const alternatives=command==='ingreso'?(projection.patients??=availablePatients({entities})):rule.options?.({entities,entity});
    const input = rule.input ?? ((command==='llegada' && entity.state.code || ['ingreso_quirurgico','verificar_acceso','preparar_alta'].includes(command)) ? {label:command==='verificar_acceso'?'Código de visita':command==='preparar_alta'?'Código de la receta':'Código de llegada',camera:true} :
      ['registrar_clinica','nota_intervencion','autorizar_alta'].includes(command) ? {label:command==='autorizar_alta'?'Informe e instrucciones de recuperación':'Observaciones clínicas simuladas'} : undefined);
    return [{ command, label:rule.label, ...(alternatives ? { alternatives } : {}), ...(input ? {input} : {}) }];
  });
}
