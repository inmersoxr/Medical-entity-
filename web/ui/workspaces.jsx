import React, {useState} from 'react';
import {
  Activity, ArrowLeft, ArrowRight, BedDouble, Boxes, Building2, CalendarDays, ChevronRight,
  ClipboardCheck, ClipboardList, Clock3, CreditCard, FileText, FlaskConical, HeartPulse, MapPin,
  Package, Pill, ScanLine, Shield, Stethoscope, Users, Wrench
} from 'lucide-react';
import {views} from '../model/profiles.js';

const titles = {
  Appointment:'Consultas', ReceptionTurn:'Turnos', Episode:'Episodios asistenciales', Admission:'Estancias',
  Patient:'Pacientes', DiagnosticOrder:'Órdenes', DiagnosticResult:'Resultados', ClinicalNote:'Notas clínicas',
  ConsultingOffice:'Consultorios', Invoice:'Comprobantes', LedgerEntry:'Movimientos', PaymentAttempt:'Intentos de pago',
  Prescription:'Recetas', ClinicalDocument:'Documentos', Reminder:'Recordatorios', Followup:'Controles',
  Notification:'Notificaciones', VisitGrant:'Autorizaciones', CareTask:'Tareas asistenciales',
  CareRecord:'Controles y notas', CareOrder:'Indicaciones', NursingTask:'Rondas', Bed:'Camas',
  SurgeryRequest:'Programación de cirugías', SurgerySchedule:'Cirugías agendadas', OperatingRoom:'Salas',
  SurgicalTeam:'Equipos quirúrgicos', SterileKit:'Instrumental', Equipment:'Equipamiento',
  Inventory:'Existencias', StockMovement:'Movimientos', Purchase:'Adquisiciones', Supplier:'Proveedores',
  Staff:'Personal', OrganizationUnit:'Departamentos', Shift:'Turnos', WorkOrder:'Órdenes de trabajo',
  CleaningTask:'Acondicionamiento', Inspection:'Inspecciones', Protocol:'Protocolos', ServiceRequest:'Servicios',
  Incident:'Incidencias', AccessIncident:'Accesos', Intervention:'Intervenciones',
  Camera:'Cámaras', Sensor:'Sensores', Observation:'Lecturas'
};

const workspaces = {
  paciente:['Mi atención','Cita y próximos pasos','Appointment',CalendarDays,'Pagar y gestionar citas','Mis documentos de salud'],
  medico:['Práctica clínica','Agenda del consultorio','Appointment',Stethoscope,'Atender consultas','Seguimiento asistencial'],
  recepcion:['Recepción de pacientes','Llegadas y sala de espera','Appointment',ScanLine,'Confirmar llegadas','Turnos de atención'],
  admisiones:['Gestión de estancias','Capacidad y ocupación','Bed',BedDouble,'Consultar capacidad','Ingresos y traslados'],
  enfermeria:['Estación de enfermería','Cuidados del turno','NursingTask',HeartPulse,'Abrir la ronda','Indicaciones y controles'],
  quirofano:['Bloque quirúrgico','Programación de salas','OperatingRoom',CalendarDays,'Abrir agenda quirúrgica','Equipo y preparación'],
  anestesia:['Anestesiología','Evaluaciones y controles','Episode',HeartPulse,'Abrir evaluaciones','Registro del episodio'],
  intensivos:['Vigilancia posoperatoria','Pacientes y monitorización','Episode',Activity,'Abrir vigilancia UCI','Controles e indicaciones'],
  esterilizacion:['Preparación quirúrgica','Preparación del instrumental','CareTask',ClipboardCheck,'Revisar solicitudes','Disponibilidad de instrumental'],
  laboratorio:['Procesamiento de muestras','Recepción y validación','DiagnosticOrder',FlaskConical,'Abrir órdenes','Resultados de laboratorio'],
  imagenologia:['Estudios de imagen','Agenda, estudios y equipos','DiagnosticOrder',ScanLine,'Abrir órdenes','Visor e informes'],
  farmacia:['Farmacia clínica','Prescripciones y retiro','Prescription',Pill,'Abrir dispensación','Inventario y reposición'],
  limpieza:['Acondicionamiento de espacios','Cola de limpieza','CleaningTask',ClipboardList,'Abrir tareas','Habitaciones y salas'],
  mantenimiento:['Ingeniería biomédica','Disponibilidad de equipos','Equipment',Wrench,'Revisar equipamiento','Mantenimiento programado'],
  abastecimiento:['Inventario institucional','Existencias y reposiciones','Inventory',Boxes,'Consultar inventario','Solicitudes de abastecimiento'],
  compras:['Gestión de adquisiciones','Compras y recepciones','Purchase',Package,'Abrir solicitudes','Proveedores'],
  personal:['Gestión de personal','Turnos y disponibilidad','Shift',Users,'Consultar personal','Asignación de turnos'],
  finanzas:['Administración financiera','Facturación y cobros','Invoice',CreditCard,'Consultar facturación','Compras y egresos'],
  seguridad:['Seguridad del campus','Cámaras, accesos e incidencias','AccessIncident',Shield,'Abrir centro espacial','Respuesta operativa'],
  logistica:['Logística interna','Distribución y servicios','ServiceRequest',Package,'Consultar distribución','Alimentación y lavandería'],
  calidad:['Calidad asistencial','Inspecciones y liberación','Inspection',ClipboardCheck,'Revisar inspecciones','Protocolos operativos']
};

export function sectionIcon(label) {
  if (/cama|estancia|hospitalización/i.test(label)) return BedDouble;
  if (/agenda|turno|cita/i.test(label)) return CalendarDays;
  if (/especialista|práctica/i.test(label)) return Stethoscope;
  if (/cámara|espacial|seguridad|inciden/i.test(label)) return Shield;
  if (/estudio|imagen|muestra|resultado/i.test(label)) return FlaskConical;
  if (/receta|dispensa/i.test(label)) return Pill;
  if (/caja|factura|finanza/i.test(label)) return CreditCard;
  if (/recurso|instrument|inventario|compra|distribución/i.test(label)) return Package;
  if (/equip|preventivo|mantenimiento/i.test(label)) return Wrench;
  if (/instituci/i.test(label)) return Building2;
  return ClipboardList;
}

function recordOrder(item) {
  const {date, time}=item.attributes;
  return (date || '9999')+'T'+(time || item.state.time || '23:59');
}

const asset = name => import.meta.env.BASE_URL+'media/'+name;
const isActive = item => !['cancelada','dispensada','resultado publicado','completada','finalizada','resuelto','cerrada','entregada'].includes(item.state.status);
const shortDate = date=>date && new Intl.DateTimeFormat('es-EC',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'));

function PatientHome({world,navigate,open,locate}) {
  const patient=world.key==='ana'?'Ana Torres':'Ana Martínez';
  const appointments=world.entities.filter(item=>item.type==='Appointment'&&isActive(item)).sort((a,b)=>recordOrder(a).localeCompare(recordOrder(b)));
  const appointment=appointments[0];
  const doctor=appointment && world.entities.find(item=>item.type==='ProfessionalReference'&&item.attributes.world===appointment.attributes.doctor);
  const episode=world.entities.findLast(item=>item.type==='Episode'&&item.state.status!=='en recuperación domiciliaria');
  const office=appointment?.attributes.office||appointment?.attributes.parent;
  const spatial=world.spatial.find(room=>room[2]===office);
  const place=spatial && (spatial[3].includes('Torre') ? spatial[3] : 'Torre '+['I','II','III','IV'][spatial[0]-1]+' · '+spatial[3]);
  const booked=appointment && appointment.state.code;
  return <div className="patient-home">
    <section className="patient-greeting">
      <div><h2>Hola, {patient.split(' ')[0]}</h2><p>Tu atención y recuperación</p></div>
      <img src={asset('campus-santa-ana.webp')} alt=""/>
    </section>
    <section className="panel next-appointment">
      <header><h2><CalendarDays size={19}/> Próxima cita</h2>{appointment&&<span className="chip good">{appointment.state.status==='pagada'?'Confirmada':appointment.state.status}</span>}</header>
      {appointment?<button className="appointment-card" onClick={()=>open(appointment.key)}>
        {appointment.attributes.doctor==='vega'?<img src={asset('elena-vega.webp')} alt=""/>:<span className="shortcut-icon"><Stethoscope size={22}/></span>}
        <span><strong>{doctor?.attributes.name||appointment.attributes.name}</strong>{doctor&&<small>{doctor.attributes.specialty}</small>}
          <small><CalendarDays size={15}/>{[shortDate(appointment.attributes.date),appointment.attributes.time].filter(Boolean).join(' · ')}</small>
          {place&&<small><MapPin size={15}/> {place}</small>}</span>
        <ChevronRight size={19}/>
      </button>:<div className="appointment-empty"><p>No tienes citas programadas.</p><button className="primary" onClick={()=>navigate(0)}>Buscar especialista<ArrowRight size={16}/></button></div>}
    </section>
    <div className="patient-visit">
      <button onClick={()=>booked?open(appointment.key):navigate(1)}><ScanLine size={26}/><strong>{booked?'Mi código de llegada':'Mis citas'}</strong><small>{booked?'Preséntalo en recepción':'Reservas y confirmaciones'}</small></button>
      <button onClick={()=>locate(office||'entrada')}><MapPin size={26}/><strong>Cómo llegar</strong><small>{office?'Ubicar el consultorio':'Acceso principal'}</small></button>
    </div>
    <button className="patient-search" onClick={()=>navigate(0)}><Stethoscope size={19}/>Buscar médico o especialidad<ChevronRight size={16}/></button>
    <div className="patient-actions">
      {[
        ['Citas',CalendarDays,()=>navigate(1)],['Resultados',FileText,()=>navigate(2)],
        ['Recetas',Pill,()=>navigate(3,'Prescription')],['Pagos',CreditCard,()=>navigate(1,'Invoice')],
        ['Documentos',ClipboardList,()=>navigate(3,'ClinicalDocument')],['Orientación',MapPin,()=>locate(office||'entrada')]
      ].map(([label,Icon,action])=><button key={label} onClick={action}><Icon size={23}/><strong>{label}</strong></button>)}
    </div>
    {episode&&<section className="panel patient-episode"><button className="appointment-card" onClick={()=>open(episode.key)}>
      <span className="shortcut-icon"><HeartPulse size={23}/></span><span><strong>Mi cirugía y recuperación</strong>
      <small>{[shortDate(episode.attributes.date),episode.state.status].filter(Boolean).join(' · ')}</small></span><ChevronRight size={19}/></button></section>}
  </div>;
}

function ClinicalSummary({world,open,navigate}) {
  const items=type=>world.entities.filter(item=>item.type===type);
  const count=(type,predicate=isActive)=>items(type).filter(predicate).length;
  const activeAppointments=items('Appointment').filter(isActive).sort((a,b)=>recordOrder(a).localeCompare(recordOrder(b)));
  const role=world.role;
  const cases=[...items('Episode'),...items('Admission')].filter(isActive);
  const tasks=[...items('CareTask'),...items('NursingTask')].filter(isActive);
  const controls=items('CareRecord').filter(item=>item.attributes.evidence).at(-1);
  const appointmentsRole=['medico','recepcion'].includes(role);
  const figures=role==='medico'
    ? [[CalendarDays,count('Appointment'),'Citas'],[BedDouble,cases.filter(item=>item.state.status.includes('habitación')||item.state.status==='hospitalizada').length,'Hospitalización'],[Activity,cases.length,'Cirugías'],[FlaskConical,count('DiagnosticOrder',item=>item.state.status!=='resultado publicado'),'Estudios pendientes']]
    : role==='recepcion' ? [[CalendarDays,count('Appointment'),'Consultas'],[ClipboardCheck,count('Appointment',item=>item.state.arrivedAt),'Llegadas'],[Clock3,count('Appointment',item=>item.state.status==='en espera'),'En espera']]
    : [[BedDouble,cases.length,'Episodios'],[ClipboardCheck,tasks.length,'Tareas abiertas'],[HeartPulse,items('CareRecord').length,'Controles']];
  const queue=role==='recepcion'
    ? [...activeAppointments.filter(item=>item.state.status==='en espera'),...activeAppointments.filter(item=>item.state.status!=='en espera')]
    : appointmentsRole ? activeAppointments : cases.length?cases:tasks;
  return <div className="clinical-home">
    {role==='medico'&&<section className="panel doctor-header">
      {world.key==='vega'?<img src={asset('elena-vega.webp')} alt=""/>:<span className="shortcut-icon"><Stethoscope size={24}/></span>}
      <div><strong>{world.label}</strong><small>{world.key==='vega'?'Cirugía general':'Práctica profesional'}</small></div>
      <span><CalendarDays size={17}/>{shortDate(world.clock?.at.slice(0,10))}</span>
    </section>}
    <div className="clinical-metrics">{figures.map(([Icon,total,name])=><div key={name}><Icon size={21}/><strong>{total}</strong><small>{name}</small></div>)}</div>
    <section className="panel clinical-queue">
      <header><h2>{role==='medico'?'Agenda clínica':role==='recepcion'?'Llegadas y sala de espera':'Pacientes y tareas del turno'}</h2>
        <button className="outline" onClick={()=>navigate(0)}>{role==='recepcion'?<ScanLine size={16}/>:<ClipboardList size={16}/>} {role==='recepcion'?'Abrir llegadas':'Ver área de trabajo'}</button></header>
      {queue.length ? queue.slice(0,6).map(item=><button key={item.key} onClick={()=>open(item.key)}>
        <span className="queue-time">{item.attributes.time||item.attributes.date?.slice(5)||'—'}</span>
        <span><strong>{item.attributes.patientName||item.attributes.name}</strong><small>{item.attributes.patientName?item.attributes.name:item.state.status}</small></span>
        <span className="chip">{item.state.status}</span><ChevronRight size={17}/>
      </button>) : <p className="empty">Todavía no hay actividades para este turno.</p>}
    </section>
    {controls&&!appointmentsRole&&<section className="panel latest-vitals"><header><h2>Últimos signos registrados</h2>
      <button className="outline" onClick={()=>open(controls.key)}>Ver registro</button></header>
      <dl>{controls.attributes.evidence.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    </section>}
    {!appointmentsRole&&cases.length>0&&tasks.length>0&&<section className="panel home-links"><header><h2>Tareas del turno</h2></header>{tasks.slice(0,4).map(item=>
      <button key={item.key} onClick={()=>open(item.key)}><span className="shortcut-icon"><ClipboardList size={19}/></span><strong>{item.attributes.name}</strong><ChevronRight size={17}/></button>)}</section>}
  </div>;
}

function DepartmentSummary({world,open,navigate,locate}) {
  const role=world.role;
  const diagnostic=['laboratorio','imagenologia'].includes(role);
  const type=diagnostic?'DiagnosticOrder':role==='farmacia'?'Prescription':role==='limpieza'?'CleaningTask':role==='mantenimiento'?'WorkOrder':'ServiceRequest';
  const list=world.entities.filter(item=>item.type===type);
  const pending=list.filter(isActive);
  const completed=list.filter(item=>!isActive(item));
  const title=diagnostic?(role==='laboratorio'?'Muestras a procesar':'Estudios de imagen'):role==='farmacia'?'Prescripciones':'Tareas operativas';
  const section=views[role].findIndex(([,types])=>types.includes(type));
  return <div className="department-home">
    <div className="clinical-metrics">
      {[[ClipboardList,list.length,title],[Clock3,pending.length,'En gestión'],[ClipboardCheck,completed.length,'Completadas']].map(([Icon,count,name])=><div key={name}><Icon size={22}/><strong>{count}</strong><small>{name}</small></div>)}
    </div>
    <section className="panel clinical-queue"><header><h2>{title}</h2>
      <button className="outline" onClick={()=>navigate(Math.max(0,section))}>Abrir {diagnostic?'órdenes':role==='farmacia'?'dispensación':'tareas'}<ArrowRight size={16}/></button></header>
      {list.length?[...pending,...completed].slice(0,5).map(item=><button key={item.key} onClick={()=>open(item.key)}>
        <span className="shortcut-icon">{diagnostic?<FlaskConical size={19}/>:role==='farmacia'?<Pill size={19}/>:<MapPin size={19}/>}</span>
        <span><strong>{item.attributes.name}</strong><small>{item.attributes.priority? 'Prioridad '+item.attributes.priority:item.attributes.time}</small></span><span className="chip">{item.state.status}</span><ChevronRight size={17}/>
      </button>):<p className="empty">No hay solicitudes asignadas al servicio.</p>}
    </section>
    {diagnostic&&<section className="panel home-links"><header><h2>{role==='imagenologia'?'Visor e informes':'Resultados validados'}</h2></header>
      <button onClick={()=>navigate(role==='imagenologia'?2:1)}><span className="shortcut-icon"><FileText size={20}/></span><strong>Resultados autorizados</strong><ChevronRight size={17}/></button>
    </section>}
    {role==='farmacia'&&<section className="panel home-links"><header><h2>Inventario de farmacia</h2></header><button onClick={()=>navigate(1)}><span className="shortcut-icon"><Boxes size={20}/></span><strong>Existencias y movimientos</strong><ChevronRight size={17}/></button></section>}
    {!diagnostic&&role!=='farmacia'&&<button className="outline" onClick={()=>locate('entrada')}><MapPin size={18}/> Abrir mapa del campus</button>}
  </div>;
}

export function SurgeryCalendar({world,open}) {
  const rooms=world.entities.filter(item=>item.type==='OperatingRoom'&&!item.attributes.virtual);
  const entries=world.entities.filter(item=>item.type==='SurgerySchedule');
  const dates=[...new Set([world.clock?.at.slice(0,10),...entries.map(item=>item.attributes.date)].filter(Boolean))].sort();
  const [date,setDate]=useState('');
  const current=date||dates[0];
  return <section className="panel operating-calendar">
    <header><h2><CalendarDays size={19}/> Calendario de quirófanos</h2>
      <select aria-label="Fecha de agenda quirúrgica" value={current||''} onChange={event=>setDate(event.target.value)}>
        {dates.map(day=><option key={day} value={day}>{shortDate(day)}</option>)}
      </select>
    </header>
    <div className="operating-calendar-grid">
      {rooms.map(room=><div key={room.key}>
        <button className="record-link" onClick={()=>open(room.key)}>{room.attributes.name}</button>
        <small>{room.state.status} · {room.attributes.window}</small>
        {entries.filter(item=>item.attributes.date===current&&item.attributes.room===room.key).map(item=>
          <button key={item.key} className="calendar-booking" onClick={()=>open(item.key)}>
            <strong>{item.attributes.time}</strong><span>{item.attributes.name}</span><small>{item.state.status}</small>
          </button>)}
      </div>)}
    </div>
  </section>;
}
export function WorkspaceHome({world,navigate,open,locate}) {
  if (world.role==='quirofano') return <><SurgeryCalendar {...{world,open}}/><div className="portal-shortcuts"><button className="primary" onClick={()=>navigate(0)}>Abrir agenda y solicitudes<ArrowRight size={16}/></button></div></>;
  if (world.role==='paciente') return <PatientHome {...{world,navigate,open,locate}}/>;
  if (['medico','recepcion','enfermeria','intensivos','anestesia'].includes(world.role)) return <ClinicalSummary {...{world,navigate,open}}/>;
  if (['laboratorio','imagenologia','farmacia','limpieza','mantenimiento','logistica'].includes(world.role)) return <DepartmentSummary {...{world,navigate,open,locate}}/>;

  const [eyebrow,title,type,Icon,primary,secondary]=workspaces[world.role];
  const sections=views[world.role];
  const mainRecords=world.entities.filter(item=>item.type===type);
  const active=mainRecords.filter(item=>item.actions?.length);
  const withActions=world.entities.filter(item=>item.actions?.length && item.type!=='Scenario');
  const mainSection=sections.findIndex(([,types])=>types.includes(type));
  const next = world.role==='paciente'
    ? mainRecords.filter(item=>!['cancelada','consulta completada','atendida'].includes(item.state.status)).sort((a,b)=>recordOrder(a).localeCompare(recordOrder(b))).slice(0,3)
    : [...active, ...mainRecords.filter(item=>!item.actions?.length)].slice(0,3);
  const role=world.role;
  const facilities = ['admisiones','quirofano','mantenimiento'].includes(role);

  return <div className="workspace-home">
    <section className={'workspace-feature feature-'+role}>
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h2>{title}</h2>
        {role==='paciente' && !next.length && <p>Reserva una cita para empezar tu atención.</p>}
        {facilities && <p>{mainRecords.filter(item=>['disponible','operativo'].includes(item.state.status)).length} disponibles de {mainRecords.length}</p>}
        {role==='recepcion' && <p>{mainRecords.filter(item=>item.state.status==='en espera').length} en sala de espera</p>}
        {role==='laboratorio' && <p>{mainRecords.filter(item=>item.state.status==='por validar').length} muestras por validar</p>}
        {role==='seguridad' && <p>{mainRecords.filter(item=>item.state.status!=='resuelto').length} avisos de acceso activos</p>}
        <button className="primary" onClick={()=>navigate(role==='seguridad'||role==='quirofano'||role==='personal' ? 0 : Math.max(0,mainSection))}>{primary}<ArrowRight size={17}/></button>
      </div>
      <div className="feature-symbol" aria-hidden="true"><Icon size={47} strokeWidth={1.4}/></div>
    </section>
    <div className="workspace-panels">
      <section className="panel home-links">
        <header><h2>{role==='paciente'?'Trámites y documentos':'Áreas de trabajo'}</h2></header>
        {sections.map(([label,types],index)=>{
          const SectionIcon=sectionIcon(label);
          const actionable=withActions.filter(item=>types.includes(item.type)).length;
          return <button key={label} onClick={()=>navigate(index)}>
            <span className="shortcut-icon"><SectionIcon size={20}/></span><span><strong>{label}</strong>
            {role!=='paciente' && actionable>0 && <small>{actionable} para gestionar</small>}</span><ChevronRight size={17}/>
          </button>;
        })}
        {role==='paciente' && <button onClick={()=>locate('entrada')}><span className="shortcut-icon"><MapPin size={20}/></span><strong>Orientación en la clínica</strong><ChevronRight size={17}/></button>}
      </section>
      <section className="panel home-links home-queue">
        <header><h2>{role==='paciente'?'Próximas consultas':secondary}</h2></header>
        {next.length ? next.map(item=><button key={item.key} onClick={()=>open(item.key)}>
          <span className="shortcut-icon"><Icon size={19}/></span><span><strong>{item.attributes.name}</strong>
          <small>{[item.attributes.date,item.attributes.time,item.state.status].filter(Boolean).join(' · ')}</small></span>
          <ChevronRight size={17}/>
        </button>) : <p className="empty">Sin {titles[type]?.toLowerCase() || 'registros'} para mostrar.</p>}
        {role==='paciente' && <button onClick={()=>navigate(1)}><Clock3 size={20}/> Ver toda mi agenda <ChevronRight size={17}/></button>}
      </section>
    </div>
  </div>;
}

export function BedCapacity({items,entities,renderBeds}) {
  const [path,setPath]=useState([]);
  const byId=new Map(entities.map(item=>[item.key,item]));
  const bedPaths=items.map(item=>{
    const room=byId.get(item.attributes.parent);
    const floor=byId.get(room?.attributes.parent);
    const tower=byId.get(floor?.attributes.parent);
    return {item,parents:[tower,floor,room].map((entry,index)=>entry ?? {key:'unknown-'+index,attributes:{name:'Sin ubicación asignada'}})};
  });
  const selected=bedPaths.filter(({parents})=>path.every((entry,index)=>entry.key===parents[index].key));
  const groups=Map.groupBy(selected,entry=>entry.parents[path.length]?.key);
  return <div className="capacity">
    <div className="capacity-summary">
      <div><strong>{items.length}</strong><small>Camas en la selección</small></div>
      <div><strong>{items.filter(item=>item.state.status==='disponible').length}</strong><small>Disponibles</small></div>
      <div><strong>{items.filter(item=>['ocupada','atendida'].includes(item.state.status)).length}</strong><small>Ocupadas</small></div>
    </div>
    {path.length>0 && <button className="outline capacity-back" onClick={()=>setPath(path.slice(0,-1))}>
      <ArrowLeft size={17}/> {path.map(entry=>entry.attributes.name).join(' / ')}
    </button>}
    {path.length===3 ? renderBeds(selected.map(entry=>entry.item)) :
      <div className="capacity-grid">{[...groups].map(([key,entries])=>{
        const group=entries[0].parents[path.length];
        const available=entries.filter(({item})=>item.state.status==='disponible').length;
        return <button key={key} onClick={()=>setPath([...path,group])}>
          <span className="shortcut-icon">{path.length===2?<BedDouble size={21}/>:<Building2 size={21}/>}</span>
          <span><strong>{group.attributes.name}</strong><small>{available} de {entries.length} disponibles</small></span><ChevronRight size={17}/>
        </button>;
      })}</div>}
  </div>;
}

export function RecordCollection({items,sectionKey,filter,query,onFilter,render}) {
  const [page,setPage]=useState(0);
  const pageSize=12;
  const types=[...new Set(items.map(item=>item.type))];
  if (filter&&!types.includes(filter)) types.push(filter);
  const filtered=filter ? items.filter(item=>item.type===filter) : items;
  const pages=Math.ceil(filtered.length/pageSize);
  const current=Math.min(page,Math.max(0,pages-1));
  return <>
    {types.length>1 && <div className="collection-controls"><label>Ver <select aria-label="Filtrar por categoría" value={filter} onChange={event=>{setPage(0);onFilter(event.target.value);}}>
      <option value="">Todas las categorías</option>{types.map(type=><option key={type} value={type}>{titles[type] || type}</option>)}
    </select></label></div>}
    <React.Fragment key={sectionKey+query}>{filtered.length ? render(filtered.slice(current*pageSize,(current+1)*pageSize)) :
      <p className="empty">No hay elementos que coincidan con la búsqueda.</p>}</React.Fragment>
    {pages>1 && <footer className="pagination" aria-label="Páginas de resultados">
      <button className="outline" disabled={!current} onClick={()=>setPage(current-1)}><ArrowLeft size={16}/> Anterior</button>
      <span>{current+1} de {pages}</span>
      <button className="outline" disabled={current>=pages-1} onClick={()=>setPage(current+1)}>Siguiente <ArrowRight size={16}/></button>
    </footer>}
  </>;
}

export function SurgeryAgenda({items,render}) {
  const groups=Map.groupBy(items,item=>item.attributes.date || 'Sin fecha registrada');
  return <div className="surgery-agenda">{[...groups].sort(([a],[b])=>a.localeCompare(b)).map(([date,entries])=>
    <section key={date}><h3><CalendarDays size={17}/>{date}</h3>{render(entries.sort((a,b)=>recordOrder(a).localeCompare(recordOrder(b))))}</section>
  )}</div>;
}
