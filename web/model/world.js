import catalog from './catalog.json' with { type: 'json' };
import {operationsRevision,populateOperations} from './operations-seed.js';
import { profileFor, spatialTypes, views } from './profiles.js';
import { rules, createActions, changeStock } from './commands.js';
import { personnelRevision,seedPersonnel } from './personnel.js';
import { detectionFor } from './spatial-observations.js';
import { census, physicianProfiles, seedUniverse } from './universe.js';
import { locationsForScenes,moment,scenes } from './scenes.js';

export const clinic = 'santaana';
export const schemaVersion = 1;
const at = () => new Date().toISOString();
const relationshipFields = {
  visit:'duranteEstancia',box:'asignadoA',
  parent: 'ubicadoEn', patient: 'concierneA', doctor: 'atiende', order: 'derivaDe', result: 'usaResultado',
  encounter: 'duranteConsulta', appointment: 'recuerda', bed: 'asignadoA', equipment: 'usaEquipo',
  professional:'representa', personnel:'identidadInstitucional', supervisor:'reportaA',
  team:'integraEquipo', departmentId:'perteneceA', responsible:'responsable', admission:'duranteEstancia',
  room: 'asignadoA', supplier: 'provee', subject: 'actúaSobre', unit: 'perteneceA', source: 'observadoPor', shift: 'asignadoAlTurno', staffId: 'operadoPor'
};
export function record(key, type, name, status, attrs = {}, state = {}) {
  return { key, type, attributes: { name, ...attrs }, state: { ...(status ? { status } : {}), ...state } };
}
export function event(snapshot, space, source, type, subject, payload = {}) {
  snapshot.worlds[space].events.push({
    id: crypto.randomUUID(), space, source, type, subject, payload, occurred_at: at(), simulated_at: snapshot.clock?.at, simulated: true
  });
}
function store(world, key, entity) {
  if (Object.hasOwn(world.entities,key)) world.relations = world.relations.filter(edge => edge.source !== key);
  world.entities[key] = entity;
  for (const target of entity.attributes.connects ?? []) {
    world.relations.push({ source:key, target, type:'conectaCon' });
  }
  for (const [field, type] of Object.entries(relationshipFields)) {
    const target = entity.state[field] ?? entity.attributes[field];
    if (target) world.relations.push({ source: key, target, type });
  }
}
function roomState(world,roomKey) {
  const entities=Object.values(world.entities);
  const beds=entities.filter(entity=>entity.type==='Bed'&&entity.attributes.parent===roomKey);
  const availableBeds=beds.filter(bed=>bed.state.status==='disponible').length;
  const reservedBeds=beds.filter(bed=>bed.state.status==='reservada').length;
  const occupiedBeds=beds.filter(bed=>['ocupada','atendida'].includes(bed.state.status)).length;
  const bedIds=new Set(beds.map(bed=>bed.key));
  const cleaning=entities.some(item=>item.type==='CleaningTask'&&bedIds.has(item.attributes.subject)&&item.state.status==='en limpieza');
  const phases=[
    [occupiedBeds>0,'ocupada'],[reservedBeds>0,'reservada'],[cleaning,'en limpieza'],
    [beds.some(bed=>bed.state.status==='sucia'),'por limpiar'],[beds.some(bed=>bed.state.status==='inspección'),'por inspeccionar'],
    [availableBeds>0,'disponible']
  ];
  return {status:phases.find(([present])=>present)?.[1]??'fuera de servicio',capacity:beds.length,availableBeds,occupiedBeds,reservedBeds};
}
function updateRoomCapacity(world) {
  for (const key of new Set(Object.values(world.entities)
    .filter(entity=>entity.type==='Bed').map(entity=>entity.attributes.parent))) {
    const room=world.entities[key];
    store(world,key,{...room,state:roomState(world,key)});
  }
}
function seedSecurityAgent(world) {
  if (world.entities['seg-silva']) return;
  store(world,'seg-silva',record('seg-silva','Staff','Lucía Silva · agente demo','disponible',{
    department:'Seguridad',unit:'seguridad',parent:'entrada'
  }));
}
function seedExtra(world) {
  const seed = [
    record('turno-enf', 'Shift', 'Turno de enfermería · 08:00–16:00', 'programado', { parent: 'sala', unit: 'enfermeria', staff: 'Enf. Valeria Santos' }),
    record('turno-qx', 'Shift', 'Turno quirúrgico · 08:00–16:00', 'programado', { parent: 'cirugia', unit: 'quirofano', staff: 'Enf. Marcos León' }),
    record('enf-santos', 'Staff', 'Valeria Santos', 'disponible', { department: 'Enfermería', unit:'enfermeria', responsibility: 'Rondas de piso', parent: 'sala' }),
    record('enf-leon', 'Staff', 'Marcos León', 'disponible', { department: 'Quirófano', unit:'quirofano', responsibility: 'Instrumentación', parent: 'cirugia' }),
    record('proveedor-c', 'Supplier', 'Suministros Andinos · ficticio', 'habilitado', { department: 'Consumibles y farmacia' }),
    record('proveedor-b', 'Supplier', 'Equipos Azuay · ficticio', 'habilitado', { department: 'Equipamiento clínico' }),
    record('lavanderia', 'ServiceRequest', 'Reposición de ropa hospitalaria', 'solicitada', { parent: 'habitacion2', service: 'Lavandería', quantity: 12 }),
    record('alimentacion', 'ServiceRequest', 'Entrega de bandejas de hospitalización', 'solicitada', { parent: 'sala', service: 'Alimentación', quantity: 8 }),
    record('pr-limpieza', 'Protocol', 'Liberación de habitación', 'vigente', { summary: 'Limpieza registrada, superficies verificadas y recursos repuestos.' }),
    record('pr-qx', 'Protocol', 'Liberación de quirófano', 'vigente', { summary: 'Verificar limpieza, instrumental y estado operativo de sala.' }),
    record('estancia-activa', 'Admission', 'Ana Torres · estancia de demostración', 'activa', { patient: 'ana', parent: 'sala',responsible:'enf-santos' }, { bed: 'cama02' }),
    record('ronda-activa', 'NursingTask', 'Ronda de cama H-02 · 10:00', 'pendiente', { bed: 'cama02', admission: 'estancia-activa', parent: 'sala',staffId:'enf-santos' }),
    record('stock-ropa', 'Inventory', 'Ropa hospitalaria limpia', 'abierto', { parent: 'gestion', minimum: 8, sku: 'LIN-01' }, { quantity: 18, warehouse: 0 }),
    record('cita-dia', 'Appointment', 'Consulta de seguimiento · Ana Torres', 'pagada', { patient: 'ana', doctor: 'mora', parent: 'consulta2', time: '11:20' }),
    record('turno-dia', 'ReceptionTurn', 'Turno A-015 · 11:20', 'pendiente', { appointment: 'cita-dia', parent: 'entrada' })
  ];
  for (const entity of seed) store(world, entity.key, entity);
  world.entities['prof-mora'].attributes.parent = 'consulta2';
  store(world, 'prof-mora', world.entities['prof-mora']);
  for (const [name, times] of Object.entries({ vega: ['10:15','14:30'], mora: ['10:45','15:15'] })) {
    for (const [i,time] of times.entries()) {
      const key = `franja-${name}-${i+2}`;
      store(world, key, record(key, 'Slot', time + ' · Consultorios', 'disponible',
        { doctor: name, time, parent: name === 'mora' ? 'consulta2' : 'consulta' }));
    }
  }
}
function ensurePersonnel(world) {
  seedPersonnel(world,store,record,['vega','mora',...Object.keys(physicianProfiles)]);
  const camera=world.entities['camara-ascensores'];
  if (camera&&!world.entities['observacion-demo-ascensores']) {
    store(world,'observacion-demo-ascensores',record('observacion-demo-ascensores','Observation',
      'Cruce por vestíbulo de ascensores · simulado','confirmada',{
        source:camera.key,parent:camera.attributes.parent,count:1,flow:1,threshold:18,samples:[0,1],
        observedAt:moment(0),tracks:detectionFor(camera)
      }));
  }
}

export function fresh() {
  const worlds = Object.fromEntries(Object.entries(catalog.worlds).map(([key, source]) => {
    const world = { key, entities: {}, relations: [], events: [], memory: {}, capabilities: {} };
    for (const entity of structuredClone(source)) store(world, entity.key, { ...entity, state: entity.state ?? {} });
    return [key, world];
  }));
  seedExtra(worlds[clinic]);
  seedSecurityAgent(worlds[clinic]);
  seedUniverse(worlds[clinic],store,record);
  worlds[clinic].entities.paciente.attributes.name = 'Ana Martínez';
  for (const key of ['prof-vega','franja-vega','franja-vega-2','franja-vega-3']) {
    const item=worlds[clinic].entities[key];
    store(worlds[clinic],key,{...item,attributes:{...item.attributes,parent:'consulta-304',...(key==='prof-vega'?{specialty:'Cirugía general'}:{})}});
  }
  updateRoomCapacity(worlds[clinic]);
  ensurePersonnel(worlds[clinic]);
  for (const doctor of ['vega', 'mora']) {
    store(worlds[doctor], 'grant-centro', record('grant-centro','WorldGrant','Centro Médico del Austro · ficticio','activo',
      { peer: 'centro', scope: 'Disponibilidad profesional' }));
  }
  worlds.centro = { key: 'centro', entities: {}, relations: [], events: [], memory: {}, capabilities: {} };
  store(worlds.centro, 'institucion', record('institucion', 'Institution', 'Centro Médico del Austro · ficticio'));
  store(worlds.centro, 'grant-vega', record('grant-vega', 'WorldGrant', 'Intercambio de disponibilidad con Dra. Vega', 'activo', { peer: 'vega' }));
  store(worlds.centro, 'grant-mora', record('grant-mora', 'WorldGrant', 'Intercambio de disponibilidad con Dr. Mora', 'activo', { peer: 'mora' }));
  const snapshot = { version: schemaVersion, topologyRevision: catalog.topologyRevision, universeRevision:1, generation: crypto.randomUUID(), revision: 0, clock:{scene:0,at:moment(0)}, worlds, receipts: {} };
  populateOperations(snapshot,store,record);
  snapshot.universeRevision=operationsRevision;
  snapshot.personnelRevision=personnelRevision;
  updateRoomCapacity(worlds[clinic]);
  publish(snapshot, clinic, 'mora', worlds[clinic].entities['cita-dia'], 'seed');
  for (const [space, world] of Object.entries(worlds)) {
    world.memory.createdAt = at();
    world.capabilities = Object.fromEntries(Object.entries(rules)
      .filter(([, rule]) => space === clinic ? rule.role !== 'medico' : space !== 'centro' && rule.role === 'medico')
      .map(([key, rule]) => [key, { role: rule.role, entityType: rule.kind, label: rule.label, simulated: true }]));
  }
  return snapshot;
}
// Add or update architectural records without resetting the rehearsal or its receipts.
export function upgradeTopology(snapshot) {
  if ((snapshot.topologyRevision ?? 0) >= catalog.topologyRevision && snapshot.universeRevision>=operationsRevision && snapshot.personnelRevision>=personnelRevision) return snapshot;
  const next = structuredClone(snapshot);
  const world = next.worlds[clinic];
  for (const item of catalog.worlds[clinic]) {
    if (!spatialTypes.includes(item.type)) continue;
    const existing = world.entities[item.key];
    store(world, item.key, {
      ...item, attributes: { ...existing?.attributes, ...item.attributes, ...(existing?.attributes.virtual ? {virtual:false} : {}) },
      state: { ...item.state, ...existing?.state }
    });
  }
  next.topologyRevision = catalog.topologyRevision;
  for (const key of ['prof-vega','franja-vega','franja-vega-2','franja-vega-3']) {
    const item=world.entities[key];
    if (item) store(world,key,{...item,attributes:{...item.attributes,parent:'consulta-304',...(key==='prof-vega'?{specialty:'Cirugía general'}:{})}});
  }
  if (!next.universeRevision) {
    seedUniverse(world,store,record);
    world.entities.paciente.attributes.name='Ana Martínez';
    world.entities['prof-vega'].attributes.specialty='Cirugía general';
  }
  if ((next.universeRevision??0)<operationsRevision) {
    populateOperations(next,store,record);
    next.universeRevision=operationsRevision;
  }
  updateRoomCapacity(world);
  seedSecurityAgent(world);
  if ((next.personnelRevision??0)<personnelRevision) {
    ensurePersonnel(world);
    next.personnelRevision=personnelRevision;
  }
  next.revision++;
  return next;
}
const exchanges = {
  [clinic]: ['CareOrder', 'CareRecord', 'Episode', 'Appointment', 'DiagnosticResult', 'SurgeryRequest'],
  professional: ['ClinicalDocument', 'CareOrder', 'Episode', 'Appointment', 'Notification', 'DiagnosticOrder', 'Prescription', 'SurgeryRequest', 'Followup'],
  centro: ['Availability']
};
function professionalWorld(snapshot,key) {
  if (Object.hasOwn(physicianProfiles,key) && !snapshot.worlds[key]) {
    const profile = physicianProfiles[key];
    const world = snapshot.worlds[key] = { key,entities:{},relations:[],events:[],memory:{},capabilities:{} };
    store(world,'profesional',record('profesional','Professional',profile.label,'activo'));
    store(world,'grant-santaana',record('grant-santaana','WorldGrant','Clínica Santa Ana','activo',{peer:clinic}));
    store(world,'agenda',record('agenda','PrivateAgenda','Agenda privada','disponible'));
    const clinicRecords=Object.values(snapshot.worlds[clinic].entities).filter(item=>
      item.attributes.doctor===key&&['Appointment','DiagnosticResult','ClinicalDocument'].includes(item.type));
    for (const item of clinicRecords) store(world,item.key,{...item,attributes:{...item.attributes,institution:'Clínica Santa Ana'}});

  }
  return snapshot.worlds[key];
}

export function publish(snapshot, source, target, entity, actor) {
  const local = snapshot.worlds[source];
  const remote = professionalWorld(snapshot,target);
  const allowed = target === 'centro' ? exchanges.centro : exchanges[source] ?? exchanges.professional;
  if (!allowed.includes(entity.type) || local?.entities['grant-' + target]?.state.status !== 'activo' ||
      remote?.entities['grant-' + source]?.state.status !== 'activo') throw Error('Intercambio no autorizado');
  const copy = structuredClone(entity);
  if (target!==clinic) delete copy.attributes.parent;
  else if (remote.entities[copy.key]?.attributes.parent) copy.attributes.parent=remote.entities[copy.key].attributes.parent;
  copy.attributes.institution = source === clinic ? 'Clínica Santa Ana' : copy.attributes.institution ?? 'Clínica Santa Ana';
  copy.attributes.sourceWorld = source;
  store(remote, copy.key, copy);
  const exchange = crypto.randomUUID();
  store(local, exchange, record(exchange, 'WorldExchange', 'Intercambio de ' + entity.attributes.name, 'entregado',
    { target, subject: entity.key }));
  event(snapshot, source, actor, 'intercambio.enviado', entity.key, { target, exchange });
  event(snapshot, target, actor, 'intercambio.recibido', entity.key, { source, exchange });
}
function actorFor(key) {
  const profile=profileFor(key);
  if (!profile) throw Error('Aplicación no reconocida');
  return { ...profile, key, space:profile.space??clinic };
}
function canSeeStaff(role,entity) {
  if (['direccion','personal'].includes(role)) return true;
  if (role==='seguridad') return entity.attributes.unit==='seguridad'||entity.attributes.monitoringEligible;
  return ['enfermeria','intensivos','quirofano','anestesia','limpieza','mantenimiento','logistica','recepcion','admisiones',
    'laboratorio','imagenologia','farmacia'].includes(role)&&entity.attributes.unit===role;
}

function visible(entity, actor) {
  const attr = entity.attributes;
  const type = entity.type;
  if (type==='Patient'&&actor.role==='paciente') return entity.key===actor.key;
  if (attr.historical) return false;
  if (actor.staffKey&&!actor.coordination) {
    if (type==='Staff') return entity.key===actor.staffKey;
    if (['Admission','CareTask','NursingTask','CareRecord','Episode','Shift','ServiceRequest'].includes(type)&&
        ![attr.staffId,attr.nursing,entity.state.staffId].includes(actor.staffKey)) return false;
  }
  if (type==='Staff') return canSeeStaff(actor.role,entity);
  if (type==='StaffDocument') return ['direccion','personal'].includes(actor.role);
  if (['Camera','Sensor'].includes(type)&&!['direccion','seguridad','mantenimiento'].includes(actor.role)) return false;
  if (!views[actor.role].some(([, types]) => types.includes(type)) && !spatialTypes.includes(type)) return false;
  if (['triaje','medicina-urgencias'].includes(actor.role)&&type==='CareRecord') return attr.department==='urgencias';
  if (actor.role==='medicina-urgencias'&&['DiagnosticOrder','DiagnosticResult','Prescription'].includes(type))
    return Boolean(attr.emergency);
  if (['CareTask','CareRecord'].includes(type) && actor.role!=='medico' && actor.role!=='direccion' && attr.department!==actor.role) return false;
  if (actor.role === 'paciente' && attr.patient && attr.patient !== actor.key) return false;
  if (['laboratorio','imagenologia'].includes(actor.role) && ['Equipment','DiagnosticOrder','DiagnosticResult'].includes(type))
    return attr.department === actor.role;
  return true;
}
function project(entity, actor) {
  const {code, ...state}=entity.state;
  if (code && actor.role!=='paciente') entity={...entity,state};
  if (['Bed','EmergencyBox'].includes(entity.type)&&!['direccion','admisiones','enfermeria','intensivos','triaje','medicina-urgencias'].includes(actor.role)) {
    const {patient,visit,episode,...resourceState}=entity.state;
    return {...entity,state:resourceState};
  }
  if (entity.type==='Staff'&&!['direccion','personal'].includes(actor.role)) {
    const {name,institutionalId,unit,department,departmentId,family,responsibility,parent,portrait}=entity.attributes;
    const allowed=actor.role==='seguridad'&&unit!=='seguridad'
      ? {name,institutionalId,department,responsibility,portrait}
      : {name,institutionalId,unit,department,departmentId,family,responsibility,parent,portrait};
    return {...entity,attributes:allowed,state:{status:'activo'}};
  }
  if (entity.type==='CleaningTask'&&actor.role==='limpieza') {
    const {patient,patientName,doctor,...attributes}=entity.attributes;
    return {...entity,attributes};
  }
  if (!['laboratorio','imagenologia'].includes(actor.role) && entity.type==='DiagnosticOrder') {
    const { draft, reference, ...state }=entity.state;
    return {...entity,state};
  }
  return entity;
}
function projectEvent(entry) {
  if (!entry.type.startsWith('healthcare.')) return entry;
  const { option, ...payload }=entry.payload;
  return {...entry,payload};
}

export function readWorld(snapshot, key) {
  const actor = actorFor(key);
  const local = professionalWorld(snapshot,actor.space);
  const projection={};
  const entities = Object.values(local.entities).filter(item => visible(item, actor)).map(item => ({
    ...project(item,actor), actions: createActions(snapshot, actor, item,projection)
  }));
  if (actor.role === 'medico') {
    const identity=entities.find(item=>item.type==='Professional');
    const reference=snapshot.worlds[clinic].entities['prof-'+actor.key]?.attributes;
    if (identity&&reference?.parent) identity.attributes={...identity.attributes,office:reference.parent,specialty:reference.specialty||identity.attributes.specialty};
    const availability = snapshot.worlds.centro.entities['availability-' + actor.key];
    if (availability) entities.push({ ...availability, type: 'WorldExchange', actions: [] });
  }
  const visibleKeys = new Set(entities.map(item => item.key));
  const output = { ...actor, generation:snapshot.generation, revision:snapshot.revision, clock:snapshot.clock,
    entities, spatial:catalog.rooms, activity:local.events.filter(e => visibleKeys.has(e.subject)).slice(-8).reverse().map(projectEvent) };
  if (actor.role==='presentador') {
    const operations=new Set(Object.values(snapshot.worlds).flatMap(world=>world.events.map(entry=>entry.type)));
    output.sceneLocations=locationsForScenes(local.entities);
    output.sceneProgress=scenes.map(([, , , , actions])=>actions.filter(action=>operations.has('healthcare.'+action)));
  }
  if (actor.role==='direccion') {
    const now = (snapshot.clock?.at || moment(0)).slice(0,10);
    output.census = Object.fromEntries(Object.entries(census).map(([key])=>{
      const type={offices:'ConsultingOffice',doctors:'ProfessionalReference',beds:'Bed',theaters:'OperatingRoom',staff:'Staff',patients:'Patient'}[key];
      return [key,Object.values(local.entities).filter(item=>item.type===type).length];
    }));
    const all=Object.values(local.entities);
    const count=(rows,predicate)=>rows.filter(predicate).length;
    const physicianByKey=new Map(all.filter(e=>e.type==='ProfessionalReference').map(e=>[e.attributes.world,e]));
    const dateOf=(item,field)=>item.state[field]?.slice(0,10) ?? item.attributes[field]?.slice(0,10);
    output.periods=Object.fromEntries([1,7,30,365].map(days=>{
      const since=new Date(Date.parse(now+'T00:00:00Z')-(days-1)*86400000).toISOString().slice(0,10);
      const within=date=>date&&date>=since&&date<=now;
      const history=all.filter(e=>e.type==='HistoricalActivity'&&within(e.attributes.date));
      const visits=all.filter(e=>e.type==='Appointment'&&within(dateOf(e,'date'))&&
        ['en consulta','consulta abierta','consulta completada','revisión programada','revisión completada','cirugía solicitada'].includes(e.state.status));
      const studies=all.filter(e=>e.type==='DiagnosticOrder'&&within(dateOf(e,'publishedAt')));
      const episodes=all.filter(e=>e.type==='Episode');
      const activeSurgeries=episodes.filter(e=>within(dateOf(e,'endedAt')));
      const historicalSurgeries=all.filter(e=>e.type==='SurgerySchedule'&&e.state.status==='finalizada'&&within(e.attributes.date));
      const waitTimes=visits.filter(e=>e.state.arrivedAt&&e.state.calledAt).map(e=>
        (Date.parse(e.state.calledAt)-Date.parse(e.state.arrivedAt))/60000);
      waitTimes.push(...history.filter(e=>e.attributes.kind==='consulta').map(e=>e.attributes.waitMinutes));
      const amounts=all.filter(e=>e.type==='LedgerEntry'&&within(dateOf(e,'recordedAt')));
      const specialties={};
      for (const visit of [...history.filter(e=>e.attributes.kind==='consulta'),...visits]) {
        const reference=physicianByKey.get(visit.attributes.doctor);
        const specialty=visit.attributes.specialty ?? reference?.attributes.specialty ?? 'Consulta general';
        specialties[specialty]=(specialties[specialty]??0)+1;
      }
      return [days,{
        patients:new Set([...history,...visits].map(e=>e.attributes.patient)).size,
        visits:count(history,e=>e.attributes.kind==='consulta')+visits.length,
        studies:count(history,e=>e.attributes.kind==='estudio')+studies.length,
        surgeries:count(history,e=>e.attributes.kind==='cirugía')+activeSurgeries.length+historicalSurgeries.length,
        admissions:count(episodes,e=>within(dateOf(e,'arrivedAt'))),
        discharges:count(episodes,e=>within(dateOf(e,'leftAt'))),
        wait:waitTimes.length ? Math.round(waitTimes.reduce((sum,value)=>sum+value,0)/waitTimes.length) : null,
        theaterMinutes:activeSurgeries.reduce((sum,e)=>sum+e.state.elapsedMinutes,0),
        revenue:history.reduce((sum,e)=>sum+e.attributes.charge,0)+amounts.reduce((sum,e)=>
          sum+e.attributes.amount*(e.attributes.classification==='egreso'?-1:1),0),
        specialties:Object.entries(specialties).sort((a,b)=>b[1]-a[1]).slice(0,5)
      }];
    }));
  }
  return output;
}
export function readEntity(snapshot, key, id) {
  const actor = actorFor(key);
  const local = professionalWorld(snapshot,actor.space);
  const entity = local.entities[id];
  if (!entity || !visible(entity, actor)) throw Error('Entidad no disponible para esta aplicación');
  const outgoing=local.relations.filter(edge=>edge.source===id&&local.entities[edge.target]&&visible(local.entities[edge.target],actor));
  const incoming=(spatialTypes.includes(entity.type)||entity.type==='Staff') ? local.relations.filter(edge=>edge.target===id&&
    ['ubicadoEn','asignadoA','usaEquipo','actúaSobre','operadoPor','responsable','duranteEstancia','identidadInstitucional'].includes(edge.type)&&visible(local.entities[edge.source],actor))
    .map(edge=>({source:id,target:edge.source,type:edge.type==='ubicadoEn'?'contiene':'vinculadoCon'})).slice(0,35) : [];
  return { entity:project(entity,actor), events: local.events.filter(e => e.subject === id && (['laboratorio','imagenologia'].includes(actor.role) || e.type !== 'entidad.actualizada' || entity.type !== 'DiagnosticOrder')).slice(-18).reverse().map(projectEvent),
    relations:[...outgoing,...incoming] };
}
export function setChapter(snapshot,scene) {
  if (!Number.isInteger(scene) || !scenes[scene]) throw Error('Capítulo inválido');
  const next=structuredClone(snapshot);
  next.clock={scene,at:moment(scene)};
  next.revision++;
  sendDueReminders(next);
  return next;
}
function sendDueReminders(next) {
  const world=next.worlds[clinic];
  for (const item of Object.values(world.entities)) {
    if (item.type!=='Reminder' || item.state.status!=='programado' || !item.attributes.due ||
        Date.parse(item.attributes.due)>Date.parse(next.clock.at)) continue;
    const associated=world.entities[item.attributes.subject];
    if (item.attributes.trigger==='preoperatorio' && !associated?.attributes.instructions) continue;
    const summary=item.attributes.summary ?? associated?.attributes.instructions;
    store(world,item.key,{...item,state:{...item.state,status:'enviado',sentAt:next.clock.at}});
    const key=crypto.randomUUID();
    store(world,key,record(key,'Notification',item.attributes.name,'nueva',{
      patient:item.attributes.patient,subject:item.attributes.subject,summary
    }));
    event(next,clinic,'reloj-operativo','recordatorio.enviado',key);
  }
}
export function applyCommand(snapshot, actorKey, command) {
  const actor = actorFor(actorKey);
  const { id, generation, action, key, option } = command;
  if (typeof id !== 'string' || !/^[a-zA-Z0-9-]{1,80}$/.test(id)) throw Error('Identificador de comando inválido');
  const fingerprint = JSON.stringify([actorKey, generation, action, key, option ?? null]);
  if (Object.hasOwn(snapshot.receipts,id)) {
    if (snapshot.receipts[id] !== fingerprint) throw Error('Este identificador ya corresponde a otra operación');
    return snapshot;
  }
  if (generation !== snapshot.generation) throw Error('El ensayo fue restablecido. Vuelve a abrir la operación.');
  const next = structuredClone(snapshot);
  const world = professionalWorld(next,actor.space);
  const entity = Object.hasOwn(world.entities, key) ? world.entities[key] : null;
  const rule = Object.hasOwn(rules, action) ? rules[action] : null;
  if (!entity || !rule || !visible(entity, actor)) throw Error('Operación fuera del alcance de esta aplicación');
  const permitted = createActions(next, actor, entity).find(item => item.command === action);
  if (!permitted) throw Error('La operación no está disponible para este perfil o estado');
  if (permitted.alternatives && !permitted.alternatives.some(alt => alt.key === option && alt.available))
    throw Error('Selecciona una alternativa compatible y disponible');
  if (action === 'reset') return fresh();
  const items = world.entities;
  const read = key => items[key];
  const update = (key, changes, attrs = {}) => {
    const before = items[key];
    store(world, key, { ...before, state: { ...before.state, ...changes }, attributes: { ...before.attributes, ...attrs } });
    if (key !== entity.key) event(next, actor.space, actor.key, 'entidad.actualizada', key, changes);
    const bed=before.type==='Bed'?before:before.type==='CleaningTask'?items[before.attributes.subject]:null;
    if (bed?.type==='Bed'&&changes.status) {
      const room=items[bed.attributes.parent];
      update(room.key,roomState(world,room.key));
    }
    return items[key];
  };
  const add = (kind, name, status, attrs = {}, state = {}) => {
    const item = record(crypto.randomUUID(), kind, name, status, attrs, state);
    store(world, item.key, item);
    event(next, actor.space, actor.key, 'entidad.creada', item.key, { kind, status });
    return item;
  };
  if (action==='ingreso_quirurgico'&&entity.attributes.date) {
    const scheduled=entity.attributes.date+'T'+(entity.attributes.arrival||'06:30')+':00-05:00';
    if (Date.parse(next.clock.at)<Date.parse(scheduled)) next.clock={...next.clock,at:scheduled};
  }
  if (rule.after) update(key, { status: rule.after });
  const context={
    next, world, entity, actor, option, read, update, add,
    list: type => Object.values(items).filter(item => item.type === type),
    send: (target, item) => publish(next, actor.space, target, item, actor.key)
  };
  rule.run?.({...context,changeStock:(...args)=>changeStock(context,...args)});
  event(next, actor.space, actor.key, 'healthcare.' + action, key, { commandId: id, ...(permitted.input?{}:{option:option??null}) });
  world.memory.lastCommand = { id, key, action, actor: actor.key, at: at() };
  next.receipts[id] = fingerprint;
  sendDueReminders(next);
  next.revision++;
  return next;
}
