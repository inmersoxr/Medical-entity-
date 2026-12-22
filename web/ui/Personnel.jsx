import React,{useState} from 'react';
import {
  Activity,ArrowLeft,CalendarDays,ChevronRight,ClipboardCheck,Clock3,Coffee,CreditCard,
  FlaskConical,HeartPulse,MapPin,Monitor,Package,Pill,Radio,ScanLine,Shield,Stethoscope,Users,Wrench
} from 'lucide-react';
import {staffFamilies} from '../model/personnel.js';
import {spatialPath} from './locations.js';

const icons=[Stethoscope,HeartPulse,Activity,FlaskConical,Radio,Pill,ScanLine,CreditCard,ClipboardCheck,Wrench,Shield,Package,Coffee,Monitor,Users];
const tidy=value=>String(value??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
const briefTime=value=>value?.slice(0,16).replace('T',' ');
const finalStates=['cerrado','resuelto','completada','ejecutada','realizada','cerrada','entregada','fin de turno'];
const tracksPerson=(item,key)=>item.attributes.tracks?.some(track=>track.association?.person===key);

function Avatar({person}) {
  if (person.attributes.portrait) return <img className="person-avatar" src={import.meta.env.BASE_URL+'media/'+person.attributes.portrait} alt=""/>;
  const initials=person.attributes.name.split(/\s+/).slice(0,2).map(word=>word[0]).join('');
  return <span className="person-avatar" aria-hidden="true">{initials}</span>;
}

export function PersonnelHome({world,open}) {
  const staff=world.entities.filter(item=>item.type==='Staff');
  const shifts=world.entities.filter(item=>item.type==='Shift');
  const [family,setFamily]=useState('');
  const [team,setTeam]=useState('');
  const [department,setDepartment]=useState('');
  const [query,setQuery]=useState('');
  const [state,setState]=useState('');
  const [tower,setTower]=useState('');
  const [floor,setFloor]=useState('');
  const [page,setPage]=useState(0);
  const locations=new Map(world.entities.map(item=>[item.key,item]));
  const towers=world.entities.filter(item=>item.type==='Tower');
  const floors=world.entities.filter(item=>item.type==='Floor'&&item.attributes.parent===tower);
  const departments=new Map(world.entities.filter(item=>item.type==='OrganizationUnit').map(item=>[item.key,item]));
  const teams=world.entities.filter(item=>item.type==='StaffTeam');
  const title=staffFamilies.find(entry=>entry[0]===family)?.[1]??'Personal hospitalario';
  const roster=new Set(shifts.filter(item=>item.state.status==='activo'&&item.state.staffId).map(item=>item.state.staffId));
  const scheduled=new Set(shifts.filter(item=>item.state.status==='programado'&&item.state.staffId).map(item=>item.state.staffId));
  const needs=shifts.filter(item=>item.state.status==='programado'&&!item.state.staffId).length;
  const catalogue=staff.filter(item=>!family||item.attributes.family===family);
  const groupUnits=[...new Set(catalogue.map(item=>item.attributes.departmentId))];
  const matches=catalogue.filter(item=>(!tower||spatialPath(locations,item.key).some(location=>location.key===(floor||tower)))&&(!department||item.attributes.departmentId===department)&&
    (!team||item.attributes.team===team)&&(!state||item.state.status===state)&&
    tidy([item.attributes.name,item.attributes.institutionalId,item.attributes.department,item.attributes.specialty].join(' ')).includes(tidy(query.trim())));
  const pageCount=Math.max(1,Math.ceil(matches.length/12));
  const current=Math.min(page,pageCount-1);
  function selectFamily(value) {
    setFamily(value);setDepartment('');setTeam('');setState('');setPage(0);
  }

  return <div className="personnel-home">
    <div className="clinical-metrics">
      {[
        [Users,staff.filter(item=>item.state.employment==='activo').length,'Personal activo'],
        [Activity,roster.size,'En servicio'],
        [CalendarDays,scheduled.size,'Personal programado'],
        [Clock3,staff.filter(item=>item.state.status==='ausente').length,'Ausencias'],
        [ClipboardCheck,needs,'Turnos por cubrir']
      ].map(([Icon,value,label])=><div key={label}><Icon size={20}/><strong>{value}</strong><small>{label}</small></div>)}
    </div>
    <section className="panel personnel-directory">
      <header><div><h2>{title}</h2><small>{!family&&!query?'Profesiones y servicios del campus':matches.length+' personas'}</small></div>
        <label><input type="search" aria-label="Buscar persona" placeholder="Nombre o identificador" value={query}
          onChange={event=>{setQuery(event.target.value);setPage(0);}}/></label>
      </header>
      <div className="personnel-filters">
        <label>Torre <select aria-label="Torre asignada al personal" value={tower} onChange={event=>{setTower(event.target.value);setFloor('');setPage(0);}}>
          <option value="">Todo el campus</option>{towers.map(item=><option value={item.key} key={item.key}>{item.attributes.name}</option>)}
        </select></label>
        {tower&&<label>Piso <select aria-label="Piso asignado al personal" value={floor} onChange={event=>{setFloor(event.target.value);setPage(0);}}>
          <option value="">Todos los pisos</option>{floors.map(item=><option value={item.key} key={item.key}>{item.attributes.name}</option>)}
        </select></label>}
      </div>
      {!family&&!query.trim()&&!tower?<div className="staff-family-grid">{staffFamilies.map(([key,label],index)=>{
        const Icon=icons[index];
        return <button key={key} onClick={()=>selectFamily(key)}><span className="shortcut-icon"><Icon size={21}/></span>
          <span><strong>{label}</strong><small>{staff.filter(item=>item.attributes.family===key).length} personas</small></span><ChevronRight size={16}/></button>;
      })}</div>:<>
        {family&&<div className="personnel-filters">
          <button className="outline" onClick={()=>{selectFamily('');setQuery('');}}><ArrowLeft size={16}/> Familias</button>
          <label>Departamento <select aria-label="Departamento de personal" value={department}
            onChange={event=>{setDepartment(event.target.value);setTeam('');setPage(0);}}>
            <option value="">Todos</option>{groupUnits.map(key=><option key={key} value={key}>{departments.get(key)?.attributes.name??key}</option>)}
          </select></label>
          <label>Equipo <select aria-label="Equipo de personal" value={team} onChange={event=>{setTeam(event.target.value);setPage(0);}}>
            <option value="">Todos</option>{teams.filter(item=>item.attributes.family===family&&(!department||item.attributes.departmentId===department))
              .map(item=><option key={item.key} value={item.key}>{item.attributes.name}</option>)}
          </select></label>
          <label>Estado <select aria-label="Estado de personal" value={state} onChange={event=>{setState(event.target.value);setPage(0);}}>
            <option value="">Todos</option><option value="disponible">Disponible</option><option value="asignado">Asignado</option><option value="ausente">Ausente</option>
          </select></label>
        </div>}
        <div className="personnel-rows">{matches.slice(current*12,current*12+12).map(item=><button key={item.key} data-staff={item.key} onClick={()=>open(item.key)}>
          <Avatar person={item}/><span><strong>{item.attributes.name}</strong><small>{item.attributes.responsibility} · {item.attributes.institutionalId}</small></span>
          <span className="chip">{roster.has(item.key)?'en servicio':item.state.status}</span><ChevronRight size={15}/>
        </button>)}</div>
        {!matches.length&&<p className="empty">Sin personas en esta selección.</p>}
        {pageCount>1&&<footer className="pagination"><button className="outline" disabled={!current} onClick={()=>setPage(current-1)}>Anterior</button>
          <span>{current+1} de {pageCount}</span><button className="outline" disabled={current>=pageCount-1} onClick={()=>setPage(current+1)}>Siguiente</button></footer>}
      </>}
    </section>
  </div>;
}

const responsibilityTypes={
  medicina:['ProfessionalReference','Appointment','Episode','DiagnosticOrder','CareOrder'],
  enfermeria:['Admission','Episode','CareTask','NursingTask','CareRecord','CareOrder','Room'],
  cirugia:['SurgerySchedule','Episode','SurgicalTeam','OperatingRoom'],
  servicios:['CleaningTask','Inspection','Room'],biomedica:['Equipment','WorkOrder','Inspection'],
  seguridad:['AccessIncident','Intervention','Camera'],laboratorio:['DiagnosticOrder','DiagnosticResult','Equipment'],
  imagenologia:['DiagnosticOrder','Equipment','WorkOrder'],farmacia:['Prescription','Inventory','CareOrder'],
  recepcion:['Appointment','ReceptionTurn','Room'],administracion:['Invoice','LedgerEntry','Purchase'],
  logistica:['ServiceRequest','Inventory','Purchase']
};

export function StaffProfile({staff,world,details,open,locate}) {
  const [tab,setTab]=useState('general');
  const attr=staff.attributes;
  const relatedIds=new Set(details?.relations?.map(item=>item.target)??[]);
  const entities=new Map(world.entities.map(item=>[item.key,item]));
  const professional=entities.get(attr.professional)?.attributes.world;
  const associates=world.entities.filter(item=>item.key!==staff.key&&(
    relatedIds.has(item.key)||[item.attributes.staffId,item.state.staffId,item.attributes.responsible,item.attributes.nursing].includes(staff.key)||
    attr.family==='medicina'&&professional&&item.attributes.doctor===professional
  ));
  const zones=[...new Set([attr.parent,...associates.flatMap(item=>{
    if (['Admission','Episode'].includes(item.type)&&!finalStates.includes(item.state.status)) {
      return spatialPath(entities,item.key).filter(location=>location.type==='Room').map(location=>location.key);
    }
    return [];
  })].filter(key=>entities.has(key)))];
  const schedules=associates.filter(item=>item.type==='Shift');
  const active=schedules.find(item=>item.state.status==='activo');
  const records=associates.filter(item=>(responsibilityTypes[attr.family]||[]).includes(item.type));
  const forms=associates.filter(item=>item.type==='StaffDocument');
  const recent=world.entities.filter(item=>item.type==='Observation'&&tracksPerson(item,staff.key)).at(-1);
  const tabs=[['general','Institucional'],
    ...(attr.parent||records.length?[['responsabilidades','Responsabilidades']]:[]),
    ...(schedules.length||details?.events.length?[['actividad','Turnos y actividad']]:[]),
    ...(attr.certification||forms.length?[['documentos','Acreditación']]:[])];
  return <section className="staff-profile" aria-label="Ficha institucional">
    <div className="staff-profile-id"><Avatar person={staff}/><div><strong>{attr.responsibility}</strong>
      <small>{attr.department} · {attr.institutionalId}</small></div></div>
    <div className="period-tabs" role="group" aria-label="Secciones del personal">
      {tabs.map(([key,label])=><button key={key} aria-pressed={tab===key} onClick={()=>setTab(key)}>{label}</button>)}
    </div>
    {tab==='general'&&<>
      {attr.specialty&&<p><strong>Especialidad</strong> · {attr.specialty}</p>}
      {attr.contact&&<p><strong>Contacto institucional</strong> · {attr.contact}</p>}
      {staff.state.employment&&<p><strong>Estado laboral</strong> · {staff.state.employment}</p>}
      {attr.supervisor&&entities.has(attr.supervisor)&&<button className="relation" onClick={()=>open(attr.supervisor)}>
        Supervisor · {entities.get(attr.supervisor).attributes.name}<ChevronRight size={15}/></button>}
      {active&&<p><strong>Turno en servicio</strong> · {active.attributes.start}–{active.attributes.end}</p>}
      {attr.parent&&entities.has(attr.parent)&&<button className="outline" onClick={()=>locate(attr.parent)}>
        <MapPin size={15}/> Ubicar puesto asignado
      </button>}
      {recent&&<p><strong>Última observación simulada</strong> · {entities.get(recent.attributes.parent)?.attributes.name} · {briefTime(recent.attributes.observedAt)}</p>}
    </>}
    {tab==='responsabilidades'&&<>
      {zones.map(key=><button key={key} className="relation" onClick={()=>locate(key)}>
        <MapPin size={15}/> {entities.get(key).attributes.name}<ChevronRight size={15}/></button>)}
      {records.filter(item=>!zones.includes(item.key)).map(item=><button className="relation" key={item.key} onClick={()=>open(item.key)}>
        {item.attributes.name}<small>{item.state.status}</small><ChevronRight size={15}/></button>)}
      {!zones.length&&!records.length&&<p className="empty">Sin asignaciones visibles.</p>}
    </>}
    {tab==='actividad'&&<>
      {schedules.map(item=><button className="relation" key={item.key} onClick={()=>open(item.key)}>
        {item.attributes.start}–{item.attributes.end}<small>{item.state.status}</small><ChevronRight size={15}/></button>)}
      {details?.events.map(event=><p key={event.id}>{event.type.replace(/^healthcare\./,'').replaceAll('_',' ')} · {briefTime(event.occurred_at)}</p>)}
    </>}
    {tab==='documentos'&&<>
      {attr.registry&&<p><strong>Registro profesional</strong> · {attr.registry}</p>}
      {attr.certification&&<p>{attr.certification}</p>}
      {forms.map(item=><button className="relation" key={item.key} onClick={()=>open(item.key)}>{item.attributes.name}<ChevronRight size={15}/></button>)}
    </>}
  </section>;
}
