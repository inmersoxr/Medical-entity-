import test from 'node:test';
import assert from 'node:assert/strict';
import {applyCommand,fresh,readEntity,readWorld,setChapter} from '../web/model/world.js';

function circuit() {
  let snapshot=fresh();
  const act=(actor,action,key,option)=>{
    snapshot=applyCommand(snapshot,actor,{id:crypto.randomUUID(),generation:snapshot.generation,action,key,option});
  };
  const read=(actor,id)=>readEntity(snapshot,actor,id).entity;
  const list=(actor,type)=>readWorld(snapshot,actor).entities.filter(e=>e.type===type&&!e.attributes.operationalFixture);
  return {act,read,list,advance:scene=>{snapshot=setChapter(snapshot,scene);},snapshot:()=>snapshot};
}
function reserve(h) {
  h.act('paciente','reservar','franja-vega');
  return h.list('paciente','Appointment').at(-1).key;
}
test('etapa 1: reserva, rechazo, pago, comprobante, QR, agendas y reprogramación',()=>{
  const h=circuit();
  const appointment=reserve(h);
  h.act('paciente','rechazar_pago',appointment);
  assert.equal(h.list('finanzas','Invoice').length,0);
  assert.throws(()=>h.act('paciente','reservar','franja-mora'),/otra cita/);
  h.act('paciente','pagar',appointment);
  const confirmed=h.read('paciente',appointment);
  assert.equal(confirmed.attributes.parent,'consulta-304');
  assert.equal(confirmed.attributes.date,'2026-12-02');
  assert.equal(confirmed.attributes.time,'09:30');
  assert.ok(confirmed.state.code);
  assert.equal(h.read('recepcion',appointment).state.status,'pagada');
  assert.equal(h.read('vega',appointment).state.status,'pagada');
  assert.equal(h.read('direccion',appointment).state.status,'pagada');
  assert.equal(h.list('finanzas','LedgerEntry').length,1);
  assert.equal(h.list('paciente','Invoice').length,1);
  assert.throws(()=>h.act('paciente','pagar',appointment));
  h.act('paciente','reprogramar_cita',appointment,'franja-vega-2');
  assert.notEqual(h.read('paciente',appointment).state.code,confirmed.state.code);
  assert.equal(h.read('vega',appointment).attributes.time,'10:15');
  h.act('paciente','cancelar_cita',appointment);
  assert.equal(h.read('recepcion',appointment).state.status,'cancelada');
  assert.equal(h.list('finanzas','LedgerEntry').at(-1).attributes.classification,'egreso');
});

function arrive(h) {
  const appointment=reserve(h);
  h.act('paciente','pagar',appointment);
  const code=h.read('paciente',appointment).state.code;
  h.act('recepcion','llegada',appointment,code);
  h.act('vega','llamar_paciente',appointment);
  h.act('vega','abrir_consulta',appointment);
  return appointment;
}
test('etapa 2: validación del código, llamado, anotación privada y órdenes',()=>{
  const h=circuit(), appointment=reserve(h);
  h.act('paciente','pagar',appointment);
  assert.throws(()=>h.act('recepcion','llegada',appointment,'inválido'),/código/);
  h.act('recepcion','llegada',appointment,h.read('paciente',appointment).state.code);
  assert.equal(h.read('vega',appointment).state.status,'en espera');
  h.act('vega','llamar_paciente',appointment);
  assert.ok(h.list('paciente','Notification').some(e=>e.attributes.name==='Puedes pasar a consulta'));
  h.act('vega','abrir_consulta',appointment);
  h.act('vega','registrar_clinica',appointment,'Síntomas y antecedentes ficticios para demostración.');
  const note=h.list('vega','ClinicalNote').at(-1).key;
  assert.throws(()=>h.read('recepcion',note));
  assert.throws(()=>h.read('mora',note));
  h.act('vega','orden_lab',appointment);
  h.act('vega','orden_imagen',appointment);
  assert.equal(h.list('laboratorio','DiagnosticOrder').length,1);
  assert.equal(h.list('imagenologia','DiagnosticOrder').length,1);
  assert.equal(h.list('paciente','DiagnosticOrder').length,2);
  const controls=h.list('vega','Appointment').find(i=>i.key===appointment).actions;
  assert.equal(controls.some(i=>['orden_lab','orden_imagen','citar_revision'].includes(i.command)),false);
  assert.throws(()=>h.act('vega','orden_lab',appointment));
});

function diagnose(h) {
  const appointment=arrive(h);
  for (const [actor,action] of [['laboratorio','orden_lab'],['imagenologia','orden_imagen']]) {
    h.act('vega',action,appointment);
    const order=h.list(actor,'DiagnosticOrder').at(-1).key;
    h.act(actor,'programar_estudio',order);
    assert.throws(()=>h.act(actor,'iniciar_examen',order));
    h.act(actor,'llegada_estudio',order);
    assert.ok(h.read(actor,order).state.reference);
    h.act(actor,'iniciar_examen',order);
    h.act(actor,'registrar_resultado',order);
    assert.ok(h.read(actor,order).state.draft);
    assert.equal(h.read('paciente',order).state.draft,undefined);
    h.act(actor,'publicar_resultado',order);
    const result=h.list(actor,'DiagnosticResult').at(-1).key;
    assert.ok(h.read('paciente',result).attributes.evidence.length);
    assert.throws(()=>h.read('mora',result));
  }
  h.act('vega','citar_revision',appointment);
  assert.equal(h.read('paciente',appointment).state.status,'revisión programada');
  assert.equal(h.read('recepcion',appointment).state.status,'revisión programada');
  return h.list('paciente','Appointment').at(-1).key;
}
test('etapa 3: agenda, llegada, procesamiento, publicación autorizada y segunda cita',()=>{
  const h=circuit(), review=diagnose(h);
  assert.equal(h.read('vega',review).state.status,'revisión pendiente');
  assert.equal(h.read('recepcion',review).attributes.time,'15:00');
  assert.equal(h.list('paciente','DiagnosticResult').length,2);
});

function schedule(h) {
  const review=diagnose(h);
  h.act('vega','completar_revision',review);
  h.act('vega','abrir_episodio',review);
  const episode=h.list('quirofano','Episode').at(-1).key;
  assert.throws(()=>h.act('quirofano','reservar_sala_episodio',episode,'qx1'),/compatible y disponible/);
  h.act('quirofano','reservar_sala_episodio',episode,'qx2');
  h.act('quirofano','reservar_recursos_episodio',episode,'cama03');
  h.act('vega','confirmar_plan_quirurgico',episode);
  return episode;
}
test('etapa 4: segunda consulta, solicitud, sala alternativa y coordinación de recursos',()=>{
  const h=circuit(), episode=schedule(h);
  assert.equal(h.read('direccion','qx2').state.status,'reservado');
  assert.equal(h.read('direccion','cama03').state.status,'reservada');
  assert.equal(h.read('vega',episode).state.status,'programado');
  assert.equal(h.read('paciente',episode).state.room,'qx2');
  assert.equal(h.list('anestesia','CareTask').length,1);
  assert.equal(h.list('esterilizacion','CareTask').length,1);
  assert.equal(h.list('enfermeria','CareTask').length,1);
  assert.throws(()=>h.read('mora',episode));
});

function prepare(h) {
  const episode=schedule(h);
  const getTask=actor=>h.list(actor,'CareTask').at(-1).key;
  h.act('anestesia','evaluar_anestesia',getTask('anestesia'));
  h.act('esterilizacion','esterilizar_episodio',getTask('esterilizacion'));
  h.act('enfermeria','verificar_cama_episodio',getTask('enfermeria'));
  h.advance(4);
  assert.equal(h.list('paciente','Reminder').find(e=>e.attributes.trigger==='preoperatorio').state.status,'enviado');
  h.advance(5);
  const {state}=h.read('paciente',episode);
  assert.throws(()=>h.act('admisiones','ingreso_quirurgico',episode,'otro'),/código QR/);
  h.act('admisiones','ingreso_quirurgico',episode,state.code);
  assert.throws(()=>h.act('quirofano','aprobar_preparacion_episodio',episode),/Faltan verificaciones/);
  h.act('enfermeria','completar_preoperatorio',getTask('enfermeria'));
  h.act('quirofano','aprobar_preparacion_episodio',episode);
  return episode;
}
test('etapa 5: preparación, reloj, recordatorio, check-in con QR y puerta clínica',()=>{
  const h=circuit(), episode=prepare(h);
  assert.equal(h.read('vega',episode).state.status,'preparado');
  assert.equal(h.list('vega','CareRecord').length,1);
  assert.equal(h.list('direccion','CareRecord').length,0);
  assert.ok(h.read('paciente',episode).attributes.instructions);
  assert.equal(h.list('paciente','Notification').filter(item=>item.attributes.name==='Indicaciones preoperatorias').length,1);
});

function operate(h) {
  const episode=prepare(h);
  h.advance(6);
  assert.throws(()=>h.act('quirofano','iniciar_episodio',episode));
  const transfer=h.list('enfermeria','CareTask').find(task=>task.state.status==='para traslado');
  h.act('enfermeria','traslado_quirofano',transfer.key);
  h.act('quirofano','iniciar_episodio',episode);
  assert.equal(h.read('direccion','qx2').state.status,'ocupado');
  assert.throws(()=>h.act('quirofano','terminar_episodio',episode));
  h.act('anestesia','registrar_control_intraoperatorio',episode);
  h.act('vega','nota_intervencion',episode,'Se completa el procedimiento ficticio y se registra evolución para UCI.');
  h.advance(7);
  h.act('quirofano','terminar_episodio',episode);
  return episode;
}
test('etapa 6: transferencia, procedimiento documentado, duración, limpieza e inspección',()=>{
  const h=circuit(), episode=operate(h);
  assert.equal(h.read('vega',episode).state.status,'traslado UCI autorizado');
  assert.equal(h.read('direccion',episode).state.elapsedMinutes,90);
  assert.equal(h.read('direccion','qx2').state.status,'por limpiar');
  const task=h.list('limpieza','CleaningTask').at(-1).key;
  h.act('limpieza','comenzar_limpieza',task);
  assert.throws(()=>h.act('calidad','liberar_quirofano','qx2'));
  h.act('limpieza','limpiar',task);
  h.act('calidad','liberar_quirofano','qx2');
  assert.equal(h.read('quirofano','qx2').state.status,'disponible');
  assert.equal(h.list('intensivos','CareTask').length,1);
});

function intensiveCare(h) {
  const episode=operate(h);
  const task=h.list('intensivos','CareTask').at(-1).key;
  h.act('intensivos','recibir_uci',task);
  h.act('intensivos','control_vital',episode,'inicial');
  h.act('vega','indicar_cuidado',episode);
  const order=h.list('farmacia','CareOrder').at(-1).key;
  assert.throws(()=>h.act('intensivos','administrar_cuidado',order));
  h.act('farmacia','preparar_cuidado',order);
  h.act('intensivos','administrar_cuidado',order);
  h.act('intensivos','control_vital',episode,'estable');
  return {episode,order};
}
test('etapa 7: UCI, controles autorizados y ejecución cerrada de una orden',()=>{
  const h=circuit(), {episode,order}=intensiveCare(h);
  assert.equal(h.read('direccion','cama03').state.status,'ocupada');
  assert.equal(h.read('vega',episode).state.vitals,2);
  assert.equal(h.read('vega',order).state.status,'ejecutada');
  assert.ok(h.read('vega',order).state.executedAt);
  const readings=h.list('vega','CareRecord').filter(item=>item.attributes.department==='intensivos'&&item.attributes.evidence);
  assert.equal(readings.length,2);
  assert.throws(()=>h.read('mora',readings[0].key));
  assert.throws(()=>h.read('direccion',readings[0].key));
  assert.equal(h.list('farmacia','StockMovement').length,1);
});

function hospitalize(h) {
  const {episode}=intensiveCare(h);
  h.advance(8);
  h.act('vega','autorizar_traslado_sala',episode);
  h.act('admisiones','confirmar_habitacion',episode);
  const task=h.list('enfermeria','CareTask').find(item=>item.state.status==='traslado de sala');
  h.act('enfermeria','recibir_habitacion',task.key);
  h.act('enfermeria','documentar_ronda_sala',h.list('enfermeria','CareTask').find(item=>item.state.status==='ronda de sala').key);
  return episode;
}
test('etapa 8: autorización, traslado, acondicionamiento UCI, ronda y servicios',()=>{
  const h=circuit(), episode=hospitalize(h);
  const {state}=h.read('direccion',episode);
  assert.equal(h.read('direccion',state.ward).state.status,'ocupada');
  assert.equal(h.read('direccion','cama03').state.status,'sucia');
  const task=h.list('limpieza','CleaningTask').find(item=>item.attributes.subject==='cama03');
  h.act('limpieza','limpiar',task.key);
  h.act('calidad','inspeccionar','cama03');
  assert.equal(h.read('direccion','cama03').state.status,'disponible');
  assert.equal(h.read('vega',episode).state.wardRounds,1);
  for (const order of h.list('logistica','ServiceRequest').filter(item=>item.attributes.subject===episode)) {
    h.act('logistica','asignar_servicio',order.key);
    h.act('logistica','entregar_servicio',order.key);
    assert.equal(h.read('logistica',order.key).state.status,'entregada');
  }
});

test('etapa 9: detección anónima, asignación y dos desenlaces de verificación humana',()=>{
  const h=circuit(), episode=hospitalize(h);
  h.act('paciente','autorizar_visita',episode);
  const code=h.list('paciente','VisitGrant').at(-1).state.code;
  const handle=option=>{
    h.act('seguridad','permanencia_restringida','camaraqx');
    const incident=h.list('seguridad','AccessIncident').at(-1).key;
    assert.throws(()=>h.act('seguridad','cerrar_acceso',incident));
    h.act('seguridad','asignar_acceso',incident,'seg-silva');
    h.act('seguridad','verificar_acceso',incident,option);
    h.act('seguridad','cerrar_acceso',incident);
    assert.equal(h.read('direccion',incident).state.status,'resuelto');
    assert.equal(h.read('direccion',incident).attributes.parent,'cirugia');
    assert.throws(()=>h.read('paciente',incident));
    return h.read('direccion',incident).state.resolution;
  };
  assert.equal(handle(code),'visita autorizada');
  assert.equal(handle('credencial-inválida'),'acompañamiento a zona pública');
  assert.equal(h.list('seguridad','Observation').at(-1).attributes.dwellMinutes,12);
});

test('etapa 10: alta, retiro autorizado, pago, reloj domiciliario y liberación de habitación',()=>{
  const h=circuit(), episode=hospitalize(h);
  h.advance(9);
  h.act('vega','autorizar_alta',episode,'Informe sintético: consultar las indicaciones y acudir al control acordado.');
  assert.equal(h.list('paciente','ClinicalDocument').length,1);
  h.act('enfermeria','preparar_salida',episode);
  assert.throws(()=>h.act('admisiones','salida_hospitalaria',episode),/liquidación/);
  h.act('finanzas','emitir_liquidacion',episode);
  const invoice=h.list('paciente','Invoice').at(-1).key;
  h.act('paciente','pagar_liquidacion',invoice);
  assert.equal(h.read('finanzas',invoice).state.status,'pagada');
  const prescription=h.list('paciente','Prescription').at(-1);
  assert.throws(()=>h.act('farmacia','preparar_alta',prescription.key,prescription.state.code));
  h.act('paciente','autorizar_retiro_alta',prescription.key);
  assert.throws(()=>h.act('farmacia','preparar_alta',prescription.key,'incorrecto'),/código QR/);
  h.act('farmacia','preparar_alta',prescription.key,prescription.state.code);
  h.act('farmacia','dispensar_alta',prescription.key);
  assert.equal(h.read('paciente',prescription.key).state.status,'dispensada');
  assert.equal(h.list('abastecimiento','Purchase').at(-1).state.status,'solicitada');
  h.act('admisiones','salida_hospitalaria',episode);
  const ward=h.read('direccion',episode).state.ward;
  assert.equal(h.read('direccion',ward).state.status,'sucia');
  h.act('limpieza','limpiar',h.list('limpieza','CleaningTask').find(item=>item.attributes.subject===ward).key);
  h.act('calidad','inspeccionar',ward);
  assert.equal(h.read('direccion',ward).state.status,'disponible');
  h.advance(10);
  assert.equal(h.list('paciente','Reminder').filter(item=>item.state.status==='enviado').length,2);
  assert.equal(h.read('paciente',episode).state.status,'en recuperación domiciliaria');
  assert.equal(h.list('paciente','Followup').at(-1).attributes.date,'2026-12-15');
  const summary=readWorld(h.snapshot(),'direccion').periods[7];
  assert.equal(summary.surgeries,1);
  assert.equal(summary.theaterMinutes,90);
  assert.equal(summary.admissions,1);
  assert.equal(summary.discharges,1);
});


test('una paciente y un profesional distintos recorren sus propios estados y permisos',()=>{
  const h=circuit();
  h.act('ana','reservar','franja-mora-2');
  const appointment=h.list('ana','Appointment').at(-1).key;
  assert.throws(()=>h.read('paciente',appointment));
  assert.throws(()=>h.read('vega',appointment));
  h.act('ana','pagar',appointment);
  h.act('recepcion','llegada',appointment,h.read('ana',appointment).state.code);
  h.act('mora','llamar_paciente',appointment);
  h.act('mora','abrir_consulta',appointment);
  h.act('mora','orden_lab',appointment);
  assert.equal(h.list('ana','DiagnosticOrder').length,1);
  assert.equal(h.list('paciente','DiagnosticOrder').length,0);
  assert.equal(h.read('mora',appointment).attributes.office,'consulta2');
});
