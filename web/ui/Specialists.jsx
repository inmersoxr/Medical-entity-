import React,{useState} from 'react';
import {Activity,ArrowLeft,ArrowRight,Baby,Bone,Brain,CalendarDays,ChevronRight,HeartPulse,MapPin,Microscope,Search,Stethoscope,Flower2,X} from 'lucide-react';
import {spatialPath} from './locations.js';

const icons={'Cardiología':HeartPulse,'Neurología':Brain,'Traumatología':Bone,'Pediatría':Baby,
  'Cirugía general':Activity,'Medicina interna':Stethoscope,'Ginecología':Flower2,'Urología':Microscope};
const fold=text=>text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'');
const pageSize=6;

export function officeLabel(index,key) {
  const path=spatialPath(index,key);
  const name=path[0]?.attributes.name?.split(' · ')[0];
  return [path.find(i=>i.type==='Tower')?.attributes.name,path.find(i=>i.type==='Floor')?.attributes.name,name].filter(Boolean).join(' · ');
}

export function availableSlots(entities,doctor) {
  const when=slot=>(slot.attributes.date||'2026-12-02')+(slot.attributes.time||'09:30');
  return entities.filter(i=>i.type==='Slot'&&i.attributes.doctor===doctor&&i.actions.some(a=>a.command==='reservar'))
    .sort((a,b)=>when(a).localeCompare(when(b)));
}

export function Specialists({world,index,open,act,busy,checkout}) {
  const [specialty,pick]=useState('');
  const [query,search]=useState('');
  const [page,go]=useState(0);
  const [available,filter]=useState(false);
  const doctors=world.entities.filter(i=>i.type==='ProfessionalReference');
  const groups=Map.groupBy(doctors,i=>i.attributes.specialty);
  const terms=fold(query).trim().split(/\s+/).filter(Boolean);
  const browsing=specialty||terms.length>0;
  const results=browsing?doctors.filter(({attributes:a})=>(!specialty||specialty===a.specialty)&&
    terms.every(word=>fold(a.name+' '+a.specialty).includes(word)))
    .map(item=>({item,slots:availableSlots(world.entities,item.attributes.world)}))
    .filter(row=>!available||row.slots.length):[];
  const last=Math.max(0,Math.ceil(results.length/pageSize)-1);
  const current=Math.min(last,page);
  function reset(){search('');pick('');filter(false);go(0);}
  function turn(step){go(current+step);window.scrollTo(0,0);}
  return <section className="directory">
    <h2 className="accessible">Especialistas</h2>
    {browsing&&<button className="back-link" onClick={reset}><ArrowLeft size={16}/> Todas las especialidades</button>}
    <h3>{specialty||'Encuentra a tu especialista'}</h3>
    <label className="finder"><Search size={19}/><input type="search" value={query} aria-label="Buscar especialista"
      placeholder={specialty?'Buscar en '+specialty:'Buscar médico o especialidad'} onChange={e=>{search(e.target.value);go(0);if(!specialty)filter(false);}}/>
      {query&&<button aria-label="Borrar búsqueda" onClick={()=>{search('');go(0);}}><X size={18}/></button>}
    </label>
    {!browsing?<><p>Selecciona una especialidad médica</p>
      <div className="specialty-grid">{[...groups].sort(([a],[b])=>a.localeCompare(b,'es')).map(([name,list])=>{
        const Icon=icons[name]||Stethoscope;
        return <button key={name} onClick={()=>pick(name)}><Icon size={30} strokeWidth={1.7}/>
          <strong>{name}</strong><small>{list.length} profesionales</small></button>;
      })}</div></>:<>
      <div className="directory-tools"><strong role="status">{results.length} {results.length===1?'especialista':'especialistas'}</strong>
        <label><input type="checkbox" checked={available} onChange={e=>{filter(e.target.checked);go(0);}}/> Con horarios</label></div>
      {!results.length&&<p className="empty">Sin coincidencias. Prueba con otro nombre o <button className="back-link" onClick={reset}>ver todas las especialidades</button>.</p>}
      <div className="provider-results">{results.slice(current*pageSize,current*pageSize+pageSize).map(({item,slots})=>{
        const a=item.attributes;
        const next=slots[0];
        return <article key={item.key} data-entity={item.key}>
          <div className="provider-id"><span>{a.world==='vega'?<img src={import.meta.env.BASE_URL+'media/elena-vega.webp'} alt=""/>:
            a.name.replace(/^Dra?\. /,'').split(' ').slice(0,2).map(s=>s[0]).join('')}</span>
            <div><button onClick={()=>open(item.key)}>{a.name}<ChevronRight size={16}/></button><small>{a.specialty}</small></div></div>
          <p><MapPin size={15}/>{officeLabel(index,a.parent)||'Consultorio por asignar'}</p>
          {next?<div className="next-slot" data-entity={next.key}>
            <button title="Revisar horario y pago" onClick={()=>checkout({doctor:item.key,slot:next.key})}><CalendarDays size={16}/>
              {new Intl.DateTimeFormat('es-EC',{day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(next.attributes.date||'2026-12-02'))} · {next.attributes.time||'09:30'}</button>
            <button className="primary action" disabled={busy} onClick={async()=>{
              const result=await act(next,next.actions.find(a=>a.command==='reservar'));
              const appointment=result?.entities.find(i=>i.type==='Appointment'&&i.attributes.slot===next.key&&i.state.status==='reservada');
              if(appointment)checkout({appointment:appointment.key,doctor:item.key,slot:next.key});
            }}>Reservar cita</button>
          </div>:<small>Sin horarios disponibles</small>}
          {slots.length>1&&<button className="back-link" onClick={()=>open(item.key)}>Ver los {slots.length} horarios <ArrowRight size={14}/></button>}
        </article>;
      })}</div>
      {last>0&&<div className="directory-pages"><button className="outline" disabled={!current} onClick={()=>turn(-1)}>Anterior</button>
        {current+1} de {last+1}<button className="outline" disabled={current===last} onClick={()=>turn(1)}>Siguiente</button></div>}
    </>}
  </section>;
}
