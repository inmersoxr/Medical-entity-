import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { applyCommand, fresh, readEntity, readWorld, upgradeTopology } from '../web/model/world.js';
import { profiles, spatialTypes } from '../web/model/profiles.js';

function harness() {
  let world = fresh();
  const act = (actor,action,key,option) => {
    world = applyCommand(world,actor,{ id:crypto.randomUUID(), generation:world.generation, action,key,option });
  };
  const read = (actor,key) => readEntity(world,actor,key).entity;
  const list = (actor,type) => readWorld(world,actor).entities.filter(item => item.type === type && !item.attributes.operationalFixture);
  function consultation() {
    act('paciente','reservar','franja-vega');
    const appointment = list('paciente','Appointment')[0].key;
    assert.equal(read('vega',appointment).state.status,'reservada');
    assert.equal(read('recepcion',appointment).state.status,'reservada');
    assert.throws(() => act('paciente','reservar','franja-vega'));
    act('paciente','pagar',appointment);
    act('recepcion','llamar_turno',list('recepcion','ReceptionTurn').at(-1).key);
    act('recepcion','confirmar_cita',appointment);
    act('recepcion','llegada',appointment,read('paciente',appointment).state.code);
    act('vega','llamar_paciente',appointment);
    act('vega','abrir_consulta',appointment);
    return appointment;
  }
  return { get world() { return world; }, act,read,list,consultation };
}

test('cita, pago, ambas especialidades diagnósticas, receta y farmacia',() => {
  const h=harness();
  const appointment=h.consultation();
  for (const [actor,action] of [['laboratorio','orden_lab'],['imagenologia','orden_imagen']]) {
    h.act('vega',action,appointment);
    const order=h.list(actor,'DiagnosticOrder')[0].key;
    const other=actor==='laboratorio' ? 'imagenologia' : 'laboratorio';
    assert.throws(() => h.read(other,order));
    h.act(actor,'programar_estudio',order);
    h.act(actor,'llegada_estudio',order);
    h.act(actor,'iniciar_examen',order);
    h.act(actor,'registrar_resultado',order);
    assert.equal(h.list('paciente','DiagnosticResult').length,actor==='laboratorio' ? 0 : 1);
    h.act(actor,'publicar_resultado',order);
    const result=h.list(actor,'DiagnosticResult')[0].key;
    assert.equal(h.read('paciente',result).state.status,'publicado');
    assert.throws(() => h.read('mora',result));
    h.act('vega','revisar_resultado',result);
    h.act('vega','recetar',result);
    h.act('farmacia','dispensar',h.list('farmacia','Prescription').at(-1).key);
  }
  assert.equal(h.list('paciente','Prescription').every(e => e.state.status==='dispensada'),true);
  assert.equal(h.list('paciente','Invoice').length,1);
  assert.equal(h.read('farmacia','stock').state.quantity,1);
  h.act('vega','seguimiento',appointment);
  assert.equal(h.list('paciente','Followup').length,1);
});

test('admisiones, traslado, ronda, alta, limpieza e inspección',() => {
  const h=harness();
  const occupiedBefore=h.read("direccion","sala").state.occupiedBeds;
  h.act('admisiones','ingreso','cama01','paciente');
  assert.equal(h.read('direccion','sala').state.occupiedBeds,occupiedBefore+1);
  const admission=h.list('admisiones','Admission').find(e => e.attributes.patient === 'paciente').key;
  h.act('admisiones','traslado',admission,'cama04');
  assert.equal(h.read('direccion','cama01').state.status,'sucia');
  const round=h.list('enfermeria','NursingTask').at(-1).key;
  h.act('enfermeria','ronda',round);
  h.act('enfermeria','servicio_enf',admission);
  h.act('admisiones','alta',admission);
  assert.equal(h.read('direccion','cama04').state.status,'sucia');
  assert.throws(() => h.act('calidad','inspeccionar','cama04'));
  for (const task of h.list('limpieza','CleaningTask')) {
    h.act('limpieza','limpiar',task.key);
    h.act('calidad','inspeccionar',task.attributes.subject);
  }
  assert.equal(h.read('direccion','cama04').state.status,'disponible');
  const service=h.list('logistica','ServiceRequest').at(-1).key;
  h.act('logistica','asignar_servicio',service);
  h.act('logistica','entregar_servicio',service);
  assert.equal(h.read('enfermeria',service).state.status,'entregada');
});

test('rechaza quirófano ocupado, agenda alternativa, esteriliza y libera después de limpieza',() => {
  const h=harness();
  h.act('vega','solicitar_cirugia',h.consultation());
  const request=h.list('quirofano','SurgeryRequest')[0];
  assert.deepEqual(request.actions[0].alternatives.map(({ key,available }) => [key,available]),[['qx1',false],['qx2',true]]);
  assert.throws(() => h.act('quirofano','programar',request.key,'qx1'));
  h.act('quirofano','programar',request.key,'qx2');
  assert.equal(h.read('vega',request.key).state.roomLabel,'Quirófano 02');
  h.act('quirofano','asignar_equipo',request.key);
  assert.throws(() => h.act('esterilizacion','preparar',request.key));
  h.act('esterilizacion','esterilizar','kit');
  h.act('esterilizacion','preparar',request.key);
  h.act('quirofano','iniciar_cirugia',request.key);
  assert.equal(h.read('direccion','qx2').state.status,'ocupado');
  h.act('quirofano','terminar_cirugia',request.key);
  h.act('limpieza','limpiar',h.list('limpieza','CleaningTask')[0].key);
  h.act('calidad','liberar_quirofano','qx2');
  assert.equal(h.read('direccion','qx2').state.status,'disponible');
  assert.equal(h.read('vega',request.key).state.status,'finalizada');
});

test('consumo genera reposición, compra, entrega y egreso; servicios y seguridad comparten el modelo',() => {
  const h=harness();
  h.act('abastecimiento','consumir','stock');
  const purchase=h.list('compras','Purchase')[0].key;
  h.act('compras','ordenar_compra',purchase);
  h.act('compras','recibir_compra',purchase);
  assert.equal(h.read('abastecimiento','stock').state.warehouse,8);
  h.act('logistica','distribuir',purchase);
  assert.equal(h.read('farmacia','stock').state.quantity,10);
  assert.equal(h.list('finanzas','LedgerEntry')[0].attributes.amount,24);
  h.act('personal','asignar_personal','enf-santos','turno-enf');
  h.act('personal','marcar_turno','turno-enf');
  assert.equal(h.read('enfermeria','turno-enf').state.status,'activo');
  h.act('mantenimiento','preventivo','infusion');
  const work=h.list('mantenimiento','WorkOrder')[0].key;
  h.act('mantenimiento','reparar',work);
  h.act('calidad','validar',work);
  assert.equal(h.read('direccion','infusion').state.status,'operativo');
  h.act('seguridad','lectura_sensor','sensorfarm');
  h.act('seguridad','congestion','camara');
  const incident=h.list('direccion','Incident')[0].key;
  h.act('seguridad','asignar',incident);
  h.act('seguridad','resolver',incident);
  assert.equal(h.read('direccion',incident).state.status,'resuelto');
});

test('permisos, identidad de comando, espacios profesionales y reset',() => {
  const h=harness();
  assert.throws(() => h.act('paciente','reset','demo'));
  h.act('vega','cerrar_agenda','agenda');
  assert.equal(h.read('mora','agenda').state.status,'disponible');
  h.act('vega','compartir_agenda','agenda');
  assert.equal(h.world.worlds.centro.entities['availability-vega'].state.status,'bloqueada');
  assert.equal(h.world.worlds.centro.entities.agenda,undefined);
  const command={ id:crypto.randomUUID(), generation:h.world.generation, action:'abrir_agenda', key:'agenda' };
  const serialized=JSON.parse(JSON.stringify(applyCommand(h.world,'vega',command)));
  assert.equal(applyCommand(serialized,'vega',command),serialized);
  assert.throws(() => applyCommand(serialized,'mora',command));
  h.act('direccion','reset','demo');
  assert.throws(() => applyCommand(h.world,'vega',command));
  for (const key of Object.keys(profiles)) assert.ok(readWorld(h.world,key).entities.length,key);
});

test('todas las entidades espaciales tienen ancla en el GLB',() => {
  const glb=readFileSync(new URL('../web/public/media/santa-ana.glb',import.meta.url));
  const metadata=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)));
  const actual=metadata.nodes.flatMap(node => node.extras?.spatialId ? [node.extras.spatialId] : []).sort();
  const expected=readWorld(fresh(),'direccion').entities.filter(e => spatialTypes.includes(e.type) && !e.attributes.virtual).map(e => e.key).sort();
  assert.deepEqual(actual,expected);
});


test('el mobiliario clínico de ambos cortes conserva un ancla utilizable por el visor',() => {
  const metadata=asset=>{
    const glb=readFileSync(new URL('../web/public/media/'+asset,import.meta.url));
    return JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)));
  };
  const campusIds=new Set(metadata('santa-ana.glb').nodes.map(node=>node.extras?.spatialId).filter(Boolean));
  for (const [floor,unitIds] of [
    ['p1-0',['emergencias-pb','box-urg-2','camilla-triaje']],
    ['p3-0',['laboratorio-t3','analizador-lab']]
  ]) {
    const {nodes}=metadata('interiores/'+floor+'.glb');
    const parents=new Map(nodes.flatMap(node=>(node.children||[]).map(index=>[index,node])));
    const clinicalIds=new Set();
    nodes.forEach((node,index)=>{
      if (node.extras?.interiorFloor!==floor) return;
      const id=parents.get(index)?.extras?.spatialId;
      assert.ok(campusIds.has(id),`${floor}: ${node.name}`);
      if (node.name.includes('Equipamiento clínico')) clinicalIds.add(id);
    });
    for (const id of unitIds) assert.ok(clinicalIds.has(id),`Falta el equipo de ${id}`);
  }
});

test('los interiores detallados preservan geometría seleccionable y padres de Entity',() => {
  const manifest=JSON.parse(readFileSync(new URL('../web/model/space-models.json',import.meta.url)));
  const world=new Map(readWorld(fresh(),'direccion').entities.map(item=>[item.key,item]));
  for (const [key,{floor,anchors}] of Object.entries(manifest)) {
    const glb=readFileSync(new URL('../web/public/media/espacios/'+key+'.glb',import.meta.url));
    const {nodes}=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)));
    const parents=new Map(nodes.flatMap(node=>(node.children||[]).map(index=>[nodes[index],node])));
    const ids=nodes.filter(node=>node.extras?.spatialId);
    assert.deepEqual(ids.map(node=>node.extras.spatialId).sort(),[floor,...anchors].sort());
    assert.ok(nodes.some(node=>node.extras?.cutWall&&Number.isInteger(node.mesh)),key);
    for (const node of ids) {
      const id=node.extras.spatialId;
      if (id===floor) continue;
      assert.equal(parents.get(node)?.extras?.spatialId,world.get(id)?.attributes.parent,id);
      assert.ok((node.children||[]).some(index=>Number.isInteger(nodes[index].mesh)),id);
    }
  }
});

test('la actualización geométrica conserva citas, eventos y recibos del ensayo',() => {
  const h = harness();
  h.act('paciente','reservar','franja-vega');
  const before = structuredClone(h.world);
  before.topologyRevision = 2;
  const clinic = before.worlds.santaana;
  delete clinic.entities['p4--3'];
  delete clinic.entities['plaza-central'];
  clinic.entities.torre2.attributes.levels = 5;
  clinic.entities.torre2.attributes.access = 'Av. Manuel J. Calle';
  const after = upgradeTopology(before);
  assert.equal(after.generation, before.generation);
  assert.deepEqual(after.receipts, before.receipts);
  assert.deepEqual(after.worlds.santaana.events, clinic.events);
  assert.equal(after.worlds.santaana.entities['franja-vega'].state.status, 'reservada');
  assert.equal(after.worlds.santaana.entities.torre2.attributes.levels, 7);
  assert.equal(after.worlds.santaana.entities['p4--3'].attributes.underground, true);
  assert.equal(after.worlds.santaana.entities['plaza-central'].type, 'SiteFeature');
  assert.match(after.worlds.santaana.entities.torre2.attributes.access, /calle posterior/i);
  assert.ok(readEntity(after, 'direccion', 'patio-longitudinal').relations.some(edge => edge.target === 'torre2' && edge.type === 'conectaCon'));
  assert.equal(upgradeTopology(after), after);
});

test('implantación, niveles y jerarquía exportada de las cuatro torres',() => {
  const glb = readFileSync(new URL('../web/public/media/santa-ana.glb',import.meta.url));
  const { nodes, meshes, extensionsUsed } = JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)));
  const byId = Object.fromEntries(nodes.filter(n => n.extras?.spatialId).map(n => [n.extras.spatialId,n]));
  const expected = [[5,0,false],[7,1,false],[7,3,true],[7,3,true]];
  for (const [index,[above,below,roof]] of expected.entries()) {
    const tower = byId['torre' + (index+1)];
    const levels = tower.children.map(child => nodes[child]).filter(node => node.extras?.kind === 'Floor');
    assert.equal(levels.filter(node => !node.extras.underground && !node.extras.rooftop).length,above);
    assert.equal(levels.filter(node => node.extras.underground).length,below);
    assert.equal(levels.some(node => node.extras.rooftop),roof);
    assert.ok(levels.every(node => Math.abs((node.translation?.[1] ?? 0)-node.extras.elevation)<.001));
  }
  // Child positions use the aerial drawing axes. The campus root turns them to cartographic north.
  assert.ok(Math.abs(byId.campus.rotation[1])>.999);
  assert.ok(byId.torre1.translation[2] > byId.torre4.translation[2]);
  assert.ok(byId.torre3.translation[2] > byId.torre2.translation[2]);
  assert.ok(byId.torre1.translation[0] > byId.torre3.translation[0]);
  assert.ok(byId.torre4.translation[0] > byId.torre2.translation[0]);
  assert.ok(byId.torre4.translation[2] - byId.torre2.translation[2] > 27);
  assert.ok(byId['acceso-torre-ii'].translation[2] < byId.torre2.translation[2]);
  assert.ok(byId['patio-longitudinal'].translation[2] > byId.torre2.translation[2]);
  assert.ok(byId['patio-longitudinal'].translation[2] < byId['plaza-central'].translation[2]);
  assert.ok(glb.byteLength < 2_500_000, 'GLB fuera del presupuesto de descarga');
  assert.ok(extensionsUsed.some(name => name.endsWith('_meshopt_compression')));
  assert.ok(meshes.length < 1200, 'Las mallas de fachada deben estar agrupadas');
});

test('personal y visión preservan identidad, permisos y vínculos asistenciales',()=>{
  const snapshot=fresh();
  const owner=readEntity(snapshot,'direccion','enf-santos');
  const hr=readEntity(snapshot,'personal','enf-santos');
  const security=readEntity(snapshot,'seguridad','enf-santos');
  const detection=readEntity(snapshot,'seguridad','observacion-demo-ascensores').entity.attributes.tracks[0];
  assert.equal(detection.association.person,owner.entity.key);
  assert.equal(hr.entity.attributes.institutionalId,security.entity.attributes.institutionalId);
  assert.equal(hr.entity.attributes.parent,'sala');
  assert.equal(hr.entity.attributes.certification!==undefined,true);
  assert.equal(security.entity.attributes.certification,undefined);
  assert.equal(security.entity.attributes.parent,undefined);
  assert.ok(owner.relations.some(edge=>edge.target==='estancia-activa'));
  assert.throws(()=>readEntity(snapshot,'seguridad','estancia-activa'));
  assert.throws(()=>readEntity(snapshot,'seguridad','documento-enf-santos'));
  assert.throws(()=>readEntity(snapshot,'paciente','enf-santos'));
  assert.ok(readEntity(snapshot,'personal','documento-enf-santos').entity.attributes.summary);
});
