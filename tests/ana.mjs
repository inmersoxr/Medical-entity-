import test from 'node:test';
import assert from 'node:assert/strict';
import {applyCommand,fresh,readEntity,readWorld} from '../web/model/world.js';

function circuit() {
  let snapshot=fresh();
  const act=(actor,action,key,option)=>{
    snapshot=applyCommand(snapshot,actor,{id:crypto.randomUUID(),generation:snapshot.generation,action,key,option});
  };
  const read=(actor,id)=>readEntity(snapshot,actor,id).entity;
  const list=(actor,type)=>readWorld(snapshot,actor).entities.filter(e=>e.type===type);
  return {act,read,list,snapshot:()=>snapshot};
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
  return h.list('paciente','Appointment').at(-1).key;
}
test('etapa 3: agenda, llegada, procesamiento, publicación autorizada y segunda cita',()=>{
  const h=circuit(), review=diagnose(h);
  assert.equal(h.read('vega',review).state.status,'revisión pendiente');
  assert.equal(h.read('recepcion',review).attributes.time,'09:30');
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
