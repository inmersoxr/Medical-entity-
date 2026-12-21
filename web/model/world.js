import catalog from './catalog.json' with { type: 'json' };
import { profiles, spatialTypes, views } from './profiles.js';
import { rules, createActions } from './commands.js';

export const clinic = 'santaana';
export const schemaVersion = 1;
const at = () => new Date().toISOString();
const relationshipFields = {
  parent: 'ubicadoEn', patient: 'concierneA', doctor: 'atiende', order: 'derivaDe', result: 'usaResultado',
  encounter: 'duranteConsulta', appointment: 'recuerda', bed: 'asignadoA', equipment: 'usaEquipo',
  room: 'asignadoA', supplier: 'provee', subject: 'actúaSobre', unit: 'perteneceA', source: 'observadoPor', shift: 'asignadoAlTurno', staffId: 'operadoPor'
};
export function record(key, type, name, status, attrs = {}, state = {}) {
  return { key, type, attributes: { name, ...attrs }, state: { ...(status ? { status } : {}), ...state } };
}
export function event(snapshot, space, source, type, subject, payload = {}) {
  snapshot.worlds[space].events.push({
    id: crypto.randomUUID(), space, source, type, subject, payload, occurred_at: at(), simulated: true
  });
}
function store(world, key, entity) {
  world.entities[key] = entity;
  world.relations = world.relations.filter(edge => edge.source !== key);
  for (const target of entity.attributes.connects ?? []) {
    world.relations.push({ source:key, target, type:'conectaCon' });
  }
  for (const [field, type] of Object.entries(relationshipFields)) {
    const target = entity.state[field] ?? entity.attributes[field];
    if (target) world.relations.push({ source: key, target, type });
  }
}
function roomState(world, roomKey) {
  const beds = Object.values(world.entities).filter(entity => entity.type === 'Bed' && entity.attributes.parent === roomKey);
  const availableBeds = beds.filter(bed => bed.state.status === 'disponible').length;
  const occupiedBeds = beds.filter(bed => ['ocupada','atendida'].includes(bed.state.status)).length;
  return { status:availableBeds ? 'disponible' : occupiedBeds ? 'ocupada' : 'en preparación',
    capacity:beds.length, availableBeds, occupiedBeds };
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
    record('estancia-activa', 'Admission', 'Ana Torres · estancia de demostración', 'activa', { patient: 'ana', parent: 'sala' }, { bed: 'cama02' }),
    record('ronda-activa', 'NursingTask', 'Ronda de cama H-02 · 10:00', 'pendiente', { bed: 'cama02', admission: 'estancia-activa', parent: 'sala' }),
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
export function fresh() {
  const worlds = Object.fromEntries(Object.entries(catalog.worlds).map(([key, source]) => {
    const world = { key, entities: {}, relations: [], events: [], memory: {}, capabilities: {} };
    for (const entity of structuredClone(source)) store(world, entity.key, { ...entity, state: entity.state ?? {} });
    return [key, world];
  }));
  seedExtra(worlds[clinic]);
  for (const key of new Set(Object.values(worlds[clinic].entities)
    .filter(entity => entity.type === 'Bed').map(entity => entity.attributes.parent))) {
    const room = worlds[clinic].entities[key];
    store(worlds[clinic],key,{ ...room,state:roomState(worlds[clinic],key) });
  }
  for (const doctor of ['vega', 'mora']) {
    store(worlds[doctor], 'grant-centro', record('grant-centro','WorldGrant','Centro Médico del Austro · ficticio','activo',
      { peer: 'centro', scope: 'Disponibilidad profesional' }));
  }
  worlds.centro = { key: 'centro', entities: {}, relations: [], events: [], memory: {}, capabilities: {} };
  store(worlds.centro, 'institucion', record('institucion', 'Institution', 'Centro Médico del Austro · ficticio'));
  store(worlds.centro, 'grant-vega', record('grant-vega', 'WorldGrant', 'Intercambio de disponibilidad con Dra. Vega', 'activo', { peer: 'vega' }));
  store(worlds.centro, 'grant-mora', record('grant-mora', 'WorldGrant', 'Intercambio de disponibilidad con Dr. Mora', 'activo', { peer: 'mora' }));
  const snapshot = { version: schemaVersion, topologyRevision: catalog.topologyRevision, generation: crypto.randomUUID(), revision: 0, worlds, receipts: {} };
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
  if ((snapshot.topologyRevision ?? 0) >= catalog.topologyRevision) return snapshot;
  const next = structuredClone(snapshot);
  const world = next.worlds[clinic];
  for (const item of catalog.worlds[clinic]) {
    if (!spatialTypes.includes(item.type)) continue;
    const existing = world.entities[item.key];
    store(world, item.key, {
      ...item, attributes: { ...existing?.attributes, ...item.attributes },
      state: { ...item.state, ...existing?.state }
    });
  }
  next.topologyRevision = catalog.topologyRevision;
  next.revision++;
  return next;
}
const exchanges = {
  [clinic]: ['Appointment', 'DiagnosticResult', 'SurgeryRequest'],
  professional: ['DiagnosticOrder', 'Prescription', 'SurgeryRequest', 'Followup'],
  centro: ['Availability']
};
export function publish(snapshot, source, target, entity, actor) {
  const local = snapshot.worlds[source];
  const remote = snapshot.worlds[target];
  const allowed = target === 'centro' ? exchanges.centro : exchanges[source] ?? exchanges.professional;
  if (!allowed.includes(entity.type) || local?.entities['grant-' + target]?.state.status !== 'activo' ||
      remote?.entities['grant-' + source]?.state.status !== 'activo') throw Error('Intercambio no autorizado');
  const copy = structuredClone(entity);
  delete copy.attributes.parent;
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
  if (!Object.hasOwn(profiles, key)) throw Error('Aplicación no reconocida');
  return { ...profiles[key], key, space: profiles[key].space ?? clinic };
}
function visible(entity, actor) {
  const attr = entity.attributes;
  const type = entity.type;
  if (!views[actor.role].some(([, types]) => types.includes(type)) && !spatialTypes.includes(type)) return false;
  if (actor.role === 'paciente' && attr.patient && attr.patient !== actor.key) return false;
  if (['laboratorio','imagenologia'].includes(actor.role) && ['Equipment','DiagnosticOrder','DiagnosticResult'].includes(type))
    return attr.department === actor.role;
  return true;
}
export function readWorld(snapshot, key) {
  const actor = actorFor(key);
  const local = snapshot.worlds[actor.space];
  const entities = Object.values(local.entities).filter(item => visible(item, actor)).map(item => ({
    ...item, actions: createActions(snapshot, actor, item)
  }));
  if (actor.role === 'medico') {
    const availability = snapshot.worlds.centro.entities['availability-' + actor.key];
    if (availability) entities.push({ ...availability, type: 'WorldExchange', actions: [] });
  }
  return { ...actor, generation: snapshot.generation, revision: snapshot.revision,
    entities, spatial: catalog.rooms, activity: local.events.filter(e => entities.some(item => item.key === e.subject)).slice(-8).reverse() };
}
export function readEntity(snapshot, key, id) {
  const actor = actorFor(key);
  const local = snapshot.worlds[actor.space];
  const entity = local.entities[id];
  if (!entity || !visible(entity, actor)) throw Error('Entidad no disponible para esta aplicación');
  return { entity, events: local.events.filter(e => e.subject === id).slice(-18).reverse(),
    relations: local.relations.filter(e => e.source === id && local.entities[e.target] && visible(local.entities[e.target], actor)) };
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
  const world = next.worlds[actor.space];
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
    if (before.type === 'Bed' && changes.status) {
      const room = items[before.attributes.parent];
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
  if (rule.after) update(key, { status: rule.after });
  rule.run?.({
    next, world, entity, actor, option, read, update, add,
    list: type => Object.values(items).filter(item => item.type === type),
    send: (target, item) => publish(next, actor.space, target, item, actor.key)
  });
  event(next, actor.space, actor.key, 'healthcare.' + action, key, { commandId: id, option: option ?? null });
  world.memory.lastCommand = { id, key, action, actor: actor.key, at: at() };
  next.receipts[id] = fingerprint;
  next.revision++;
  return next;
}
