import React,{useState} from 'react';
import {BedDouble,MapPin,Search} from 'lucide-react';

const states={occupied:['Ocupada','O'],available:['Disponible','D'],cleaning:['Limpieza','L'],reserved:['Reservada','R'],other:['Otro estado','•']};
function category({state:{status}}){
  if (status==='disponible') return 'available';
  if (['ocupada','atendida'].includes(status)) return 'occupied';
  if (status==='reservada') return 'reserved';
  return /sucia|limp|inspección|inspeccionar/.test(status)?'cleaning':'other';
}
function matches(bed,filter){
  if(filter==='attention')return !['occupied','available'].includes(category(bed));
  return !filter||filter==='total'||category(bed)===filter;
}
const count=(rows,key)=>rows.filter(row=>matches(row.bed,key)).length;
const options=(rows,level)=>[...new Set(rows.map(row=>row[level]))].sort((a,b)=>a.attributes.name.localeCompare(b.attributes.name,'es',{numeric:true}));

export function BedCapacity({entities,index,renderBeds,locate,initial}) {
  const [filter,setFilter]=useState(['attention','available','occupied'].includes(initial)?initial:'total');
  const [path,setPath]=useState([]);
  const [query,search]=useState('');
  const rows=entities.filter(i=>i.type==='Bed').map(bed=>{
    const room=index.get(bed.attributes.parent);
    const floor=index.get(room?.attributes.parent);
    const tower=index.get(floor?.attributes.parent);
    return {bed,room,floor,tower};
  });
  const userQuery=query.trim().toLowerCase();
  const targets=rows.filter(row=>!userQuery||[row.room,row.bed].some(i=>i?.attributes.name.toLowerCase().includes(userQuery)));
  const located=targets.filter(row=>row.tower);
  const towers=options(located,'tower');
  const tower=towers.find(i=>i.key===path[0])||located.find(row=>matches(row.bed,filter))?.tower||towers[0];
  const wing=located.filter(row=>row.tower===tower);
  const floors=options(wing,'floor');
  const floor=floors.find(i=>i.key===path[1])||wing.find(row=>matches(row.bed,filter))?.floor||floors[0];
  const level=wing.filter(row=>row.floor===floor);
  const rooms=options(level,'room');
  const room=rooms.find(item=>item.key===path[2]);
  const half=Math.ceil(rooms.length/2);
  const selected=level.filter(row=>row.room===room&&matches(row.bed,filter));
  function selectFilter(value){
    const next=value===filter?'total':value;
    if(tower&&floor)setPath([tower.key,floor.key,room?.key]);
    setFilter(next);
    const url=new URL(location.href);
    if(url.searchParams.get('vista')==='capacidad'){
      url.searchParams.set('estado',next);
      history.replaceState(null,'',url);
    }
  }
  function selector(list,parent){
    return <div className="ward-tabs" role="group" aria-label={parent?'Planta':'Torre'}>
      {list.map(entry=>{
        const subset=parent?wing.filter(r=>r.floor===entry):located.filter(r=>r.tower===entry);
        const label=entry.attributes.name;
        const number=count(subset,filter==='total'?'available':filter);
        return <button key={entry.key} aria-pressed={entry===(parent?floor:tower)}
          aria-label={label+' · '+number+(filter==='total'?' disponibles':' coinciden')}
          onClick={()=>setPath(parent?[tower.key,entry.key]:[entry.key])}>{label}<small>{number}</small></button>;
      })}
    </div>;
  }
  function bank(entries){
    if(!entries.length)return null;
    return <div className="ward-bank">{entries.map(entry=>{
      const beds=level.filter(r=>r.room===entry).map(r=>r.bed);
      const label=entry.attributes.name.split(' · ')[0];
      return <button key={entry.key} aria-pressed={room===entry} disabled={!beds.some(b=>matches(b,filter))}
        aria-label={entry.attributes.name+' · '+beds.map(b=>b.attributes.name+' '+b.state.status).join(', ')}
        onClick={()=>setPath([tower.key,floor.key,entry.key])}>
        <strong>{label.replace('Habitación ','')}</strong><span>{beds.map(bed=>
          <i key={bed.key} title={bed.attributes.name+' · '+bed.state.status} data-state={category(bed)}
            className={matches(bed,filter)?'':'faded'}>{states[category(bed)][1]}</i>)}</span>
      </button>;
    })}</div>;
  }
  return <section className="ward">
    <header><div><h2>Mapa de camas</h2><p>{rows.length} camas en el hospital · {count(rows,'available')} disponibles</p></div>
      <label className="finder"><Search size={17}/><input type="search" aria-label="Buscar habitación o cama" placeholder="Habitación o cama" value={query}
        onChange={event=>{search(event.target.value);setPath([]);}}/></label></header>
    <div className="capacity-grid">
      <small>{filter==='total'?'Camas disponibles':filter==='attention'?'Camas en preparación o reservadas':'Filtro · '+states[filter][0]} por torre y planta</small>
      {selector(towers,false)}
      {selector(floors,true)}
      {level.length>0&&<>
        <div className="ward-counts">
          {Object.entries({total:'Capacidad',occupied:'Ocupadas',available:'Disponibles',attention:'Otras'}).map(([key,label])=>
            <button data-state={key} key={key} aria-pressed={filter===key} onClick={()=>selectFilter(key)}>
              <strong>{count(level,key)}</strong>{label}</button>)}
        </div>
        <div className="ward-plan" aria-label="Esquema de ocupación">
          {bank(rooms.slice(0,half))}
          <p>Circulación principal</p>
          {bank(rooms.slice(half))}
        </div>
        <div className="ward-legend">{Object.entries(states).filter(([key])=>key!=='other'||count(level,key)).map(([key,[name,letter]])=>
          <button key={key} data-state={key} onClick={()=>selectFilter(key)} aria-pressed={filter===key}><i>{letter}</i>{name}</button>)}</div>
        <small role="status">{count(level,filter)} de {level.length} camas · {tower.attributes.name}, {floor.attributes.name} · Esquema sin escala</small>
      </>}
    </div>
    {!level.length&&<p className="empty">No hay habitaciones que coincidan.</p>}
    {room&&<div className="room-detail"><header><h3><BedDouble size={19}/> {room.attributes.name}</h3>
      <button className="outline" onClick={()=>locate(room.key)}><MapPin size={16}/> Ver en 3D</button></header>
      {selected.length?renderBeds(selected.map(r=>r.bed)):<p>No hay camas con este estado en la habitación.</p>}</div>}
    {targets.length>located.length&&<details><summary>Sin ubicación completa</summary>{renderBeds(targets.filter(r=>!r.tower).map(r=>r.bed))}</details>}
  </section>;
}
