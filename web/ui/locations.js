import catalog from '../model/catalog.json' with {type:'json'};

const spatialTypes=['Campus','Tower','Floor','Room','ConsultingOffice','Elevator','SiteFeature','Bed','OperatingRoom','Equipment','Camera','Sensor','EmergencyBox'];
const catalogue=new Map(catalog.worlds.santaana.filter(item=>spatialTypes.includes(item.type)).map(item=>[item.key,item]));
const buildings=[...catalogue.values()].filter(item=>!['Bed','OperatingRoom','Equipment','Camera','Sensor'].includes(item.type));

function reference({key,type,attributes}) {
  return {key,type,attributes,state:{},actions:[]};
}

export function spatialWorld(world) {
  if (world.role!=='medico') return world;
  const ids=new Set(world.entities.map(item=>item.key));
  const locations=new Set(world.entities.flatMap(item=>[item.state.room,item.state.bed,item.state.ward,item.attributes.office]).filter(Boolean));
  const assets=[...locations].map(key=>catalogue.get(key)).filter(Boolean);
  return {...world,entities:[...world.entities,...[...new Map([...buildings,...assets].map(item=>[item.key,item])).values()]
    .filter(item=>!ids.has(item.key)).map(reference)]};
}

const wardStages=new Set(['ingresado','preparado','hospitalizada','alta médica autorizada','salida preparada']);
const uciStages=new Set(['vigilancia UCI','traslado a habitación autorizado','habitación confirmada']);

function links(item,byId) {
  const {attributes,state,type}=item;
  if(type==='Episode') {
    if (wardStages.has(state.status)) return [state.ward,attributes.parent];
    if (uciStages.has(state.status)) return [state.bed,attributes.parent];
    if (state.status==='en recuperación domiciliaria') return [attributes.parent];
    return [state.room,attributes.parent,attributes.office];
  }
  if(type==='Patient') {
    const admission=[...byId.values()].find(record=>record.attributes.patient===item.key &&
      ((record.type==='Admission'&&record.state.status==='activa') ||
      (record.type==='Episode'&&(wardStages.has(record.state.status)||uciStages.has(record.state.status)))));
    return [admission?.key,attributes.parent];
  }
  return [state.bed,state.room,attributes.office,attributes.bed,attributes.room,attributes.equipment,
    attributes.source,attributes.parent,attributes.subject];
}

export function spatialPath(byId,key) {
  const path=[];
  const visited=new Set();
  let item=byId.get(key);
  while (item&&!visited.has(item.key)) {
    visited.add(item.key);
    path.push(item);
    item=links(item,byId).map(id=>byId.get(id)).find(entity=>entity&&!visited.has(entity.key));
  }
  return path;
}

export function spatialAnchor(byId,key) {
  return spatialPath(byId,key).find(item=>catalogue.has(item.key));
}

export function relatedAt(byId,location) {
  return [...byId.values()].filter(item=>item.key!==location && spatialPath(byId,item.key).some(entry=>entry.key===location));
}

export function spatialStatus(status) {
  if (['sucia','fuera de servicio','abierto','por limpiar','por inspeccionar','inspección','en limpieza'].includes(status)) return 'attention';
  if (['ocupado','ocupada','atendida','en intervención'].includes(status)) return 'occupied';
  if (['reservada','reservado','asignado','programado','programada'].includes(status)) return 'reserved';
  return 'active';
}
