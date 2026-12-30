import assert from 'node:assert/strict';
import test from 'node:test';
import {applyCommand,fresh,readEntity,readWorld,upgradeTopology} from '../web/model/world.js';

function driver() {
  let snapshot=fresh();
  return {
    read:()=>snapshot,
    run(actor,action,key,option) {
      snapshot=applyCommand(snapshot,actor,{generation:snapshot.generation,id:crypto.randomUUID(),action,key,option});
    },
    visible:(actor,type)=>readWorld(snapshot,actor).entities.filter(item=>item.type===type),
    entity:key=>snapshot.worlds.santaana.entities[key]
  };
}
test('emergencias funciona sin citas, pagos ni capítulos',()=>{
  const env=driver();
  const {run,entity,visible}=env;
  assert.ok(visible('urgencias','EmergencyVisit').length>=2);
  const clock=env.read().clock.at;
  run('urgencias','urg_ambulancia','emergencias-registro','Gabriela Navas · paciente sintética');
  const arrived=visible('triaje','EmergencyVisit').find(item=>item.attributes.patientName.startsWith('Gabriela'));
  assert.equal(arrived.attributes.channel,'ambulancia');
  const alert=visible('seguridad','Intervention').find(item=>item.attributes.name.includes('ambulancias'));
  assert.ok(alert);
  assert.equal(alert.attributes.patient,undefined);

  assert.throws(()=>run('urgencias','urg_iniciar_triaje',arrived.key),/perfil|alcance/);
  run('triaje','urg_iniciar_triaje',arrived.key);
  assert.throws(()=>run('triaje','urg_priorizar',arrived.key,'sin clasificación'),/compatible/);
  run('triaje','urg_priorizar',arrived.key,'prioritaria');
  assert.throws(()=>run('triaje','urg_asignar',arrived.key,'box-urg-3'),/compatible/);
  run('triaje','urg_asignar',arrived.key,'box-urg-1');
  assert.equal(entity('box-urg-1').state.visit,arrived.key);
  run('medicina-urgencias','urg_atender',arrived.key);
  run('triaje','urg_enfermeria',arrived.key,'Control sintético registrado por enfermería.');
  run('medicina-urgencias','urg_observar',arrived.key);
  run('medicina-urgencias','urg_laboratorio',arrived.key);
  const order=visible('laboratorio','DiagnosticOrder').find(item=>item.attributes.encounter===arrived.key);
  assert.equal(order.attributes.priority,'prioritaria');
  for (const action of ['programar_estudio','llegada_estudio','iniciar_examen','registrar_resultado','publicar_resultado']) run('laboratorio',action,order.key);
  assert.equal(visible('medicina-urgencias','DiagnosticResult').find(item=>item.attributes.order===order.key)?.state.status,'publicado');
  run('medicina-urgencias','urg_receta',arrived.key);
  assert.ok(visible('farmacia','Prescription').some(item=>item.attributes.subject===arrived.key));
  run('medicina-urgencias','urg_resolver',arrived.key,'Hospitalización');
  assert.equal(entity('box-urg-1').state.status,'por limpiar');
  assert.ok(visible('admisiones','Admission').some(item=>item.attributes.subject===arrived.key));
  const task=visible('limpieza','CleaningTask').find(item=>item.attributes.subject==='box-urg-1');
  run('limpieza','limpiar',task.key);
  assert.equal(entity('box-urg-1').state.status,'por inspeccionar');
  run('calidad','urg_liberar','box-urg-1');
  assert.equal(entity('box-urg-1').state.status,'disponible');
  assert.equal(env.read().clock.at,clock);
  assert.ok(!visible('enfermeria-individual','Admission').some(item=>item.attributes.staffId==='enf-santos'));
});
test('universo inicial operativo y migración sin destruir citas ni recibos',()=>{
  const env=driver();
  const initial=env.read();
  for (const actor of ['laboratorio','imagenologia']) {
    assert.ok(env.visible(actor,'DiagnosticOrder').some(item=>item.state.status==='solicitada'));
    assert.ok(env.visible(actor,'DiagnosticResult').some(item=>item.state.status==='publicado'));
  }
  assert.ok(env.visible('direccion','SurgerySchedule').length>2);
  env.run('paciente','reservar','franja-vega');
  const appointment=env.visible('paciente','Appointment').find(item=>item.attributes.slot==='franja-vega');
  env.run('paciente','pagar',appointment.key,'transferencia');
  assert.equal(env.entity(appointment.key).state.paymentMethod,'transferencia');
  const archived=structuredClone(env.read());
  delete archived.worlds.santaana.entities['actividad-orden-25'];
  archived.universeRevision=2;
  const migrated=upgradeTopology(archived);
  assert.equal(migrated.generation,initial.generation);
  assert.deepEqual(migrated.receipts,archived.receipts);
  assert.equal(migrated.worlds.santaana.entities[appointment.key].state.code,env.entity(appointment.key).state.code);
  assert.ok(readEntity(migrated,'laboratorio','actividad-orden-25'));
});

test('un paciente sintético del universo puede reservar por identidad propia',()=>{
  const env=driver();
  const identity='paciente-demo-50';
  env.run(identity,'reservar','franja-publicada-vega-2026-12-04-0900');
  const appointment=env.visible(identity,'Appointment')[0];
  assert.equal(appointment.attributes.patient,identity);
  assert.ok(!env.visible('paciente','Appointment').some(item=>item.key===appointment.key));
  env.run(identity,'pagar',appointment.key,'tarjeta');
  assert.equal(env.entity(appointment.key).state.status,'pagada');
  assert.ok(env.visible('recepcion','Appointment').some(item=>item.key===appointment.key));
  assert.ok(env.visible('vega','Appointment').some(item=>item.key===appointment.key));
});

test('evaluación de agenda, control de acceso y último traslado de UCI',()=>{
  const env=driver();
  const task=env.visible('anestesia','CareTask').find(item=>item.state.status==='por evaluar');
  const schedule=task.attributes.subject;
  assert.equal(env.entity(schedule).attributes.patient,task.attributes.patient);
  assert.throws(()=>env.run('limpieza','evaluar_agenda',task.key));
  env.run('anestesia','evaluar_agenda',task.key);
  assert.equal(env.entity(schedule).state.anesthesia,true);
  assert.ok(env.visible('anestesia','CareRecord').some(item=>item.attributes.subject===schedule));
  assert.throws(()=>env.run('anestesia','evaluar_agenda',task.key));
  assert.ok(env.visible('intensivos','CareRecord').some(item=>env.entity(item.attributes.subject).state.status==='finalizada'));
  assert.equal(env.entity('cama03').state.status,'disponible');
});
