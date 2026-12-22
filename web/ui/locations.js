import catalog from '../model/catalog.json' with {type:'json'};

const base = catalog.worlds.santaana.filter(item=>['Campus','Tower','Floor','Room','SiteFeature'].includes(item.type));
const geometry = new Set([...base.map(item=>item.key),
  ...catalog.worlds.santaana.filter(item=>['Bed','OperatingRoom','Equipment','Camera','Sensor'].includes(item.type)).map(item=>item.key)]);
const references = base.map(({key,type,attributes})=>({
  key,type,attributes,state:{},actions:[]
}));

export function spatialWorld(world) {
  if (world.role!=='medico') return world;
  const ids=new Set(world.entities.map(item=>item.key));
  return {...world,entities:[...world.entities,...references.filter(item=>!ids.has(item.key))]};
}

export function spatialPath(byId,key) {
  const path=[];
  const visited=new Set();
  let item=byId.get(key);
  while (item && !visited.has(item.key)) {
    visited.add(item.key);
    path.push(item);
    const links=[item.state.bed,item.state.room,item.attributes.office,item.attributes.parent,
      item.attributes.bed,item.attributes.room,item.attributes.equipment,item.attributes.source,item.attributes.subject];
    item=links.map(id=>byId.get(id)).find(entity=>entity&&!visited.has(entity.key));
  }
  return path;
}

export function spatialAnchor(byId,key) {
  return spatialPath(byId,key).find(item=>geometry.has(item.key));
}

export function relatedAt(byId,location) {
  return [...byId.values()].filter(item=>item.key!==location && spatialPath(byId,item.key).some(entry=>entry.key===location));
}

export function spatialStatus(status) {
  if (['sucia','fuera de servicio','abierto','por limpiar','por inspeccionar','inspección'].includes(status)) return 'attention';
  if (['ocupado','ocupada','atendida','en intervención'].includes(status)) return 'occupied';
  if (['reservada','reservado','asignado','programado','programada'].includes(status)) return 'reserved';
  return 'active';
}
