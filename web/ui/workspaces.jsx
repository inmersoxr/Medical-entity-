import React, {useEffect,useState} from 'react';
import QRCode from 'qrcode';
import {
  Activity, ArrowLeft, ArrowRight, BedDouble, Boxes, Building2, CalendarDays, ChevronRight,
  ClipboardCheck, ClipboardList, Clock3, CreditCard, FileText, FlaskConical, HeartPulse, MapPin,
  Package, Pill, Radio, ScanLine, Search, Shield, Stethoscope, Users, Wrench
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
const isActive = item => !['cancelada','consulta completada','atendida','dispensada','resultado publicado','completada','finalizada','resuelto','cerrada','entregada'].includes(item.state.status);
const shortDate = date=>date && new Intl.DateTimeFormat('es-EC',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'));

function CheckInIcon({code}) {
  const [image,setImage]=useState('');
  useEffect(()=>{
    if (!code) { setImage(''); return; }
    let current=true;
    QRCode.toDataURL(code,{width:116,margin:1}).then(result=>{if(current)setImage(result);}).catch(()=>{});
    return ()=>{current=false;};
  },[code]);
  return image?<img className="home-qr" src={image} alt=""/>:<ScanLine size={32}/>;
}

function PatientHome({world,navigate,open,locate}) {
  const patient=world.entities.find(item=>item.type==='Patient'&&item.key===world.key)?.attributes.name || 'Paciente';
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
      <div><h2>Hola, {patient.split(' ')[0]}</h2><p>Tu salud, siempre contigo</p></div>
      <img src={asset('portada-paciente.webp')} alt=""/>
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
      <button onClick={()=>booked?open(appointment.key):navigate(1)}><CheckInIcon code={booked}/><strong>{booked?'Mi código de llegada':'Mis citas'}</strong><small>{booked?'Preséntalo en recepción':'Reservas y confirmaciones'}</small></button>
      <button onClick={()=>locate(office||'entrada')}><MapPin size={26}/><strong>Cómo llegar</strong><small>{office?'Ubicar el consultorio':'Acceso principal'}</small></button>
    </div>
    <button className="patient-search" onClick={()=>navigate(0)}><Search size={19}/>Buscar médico o especialidad<ChevronRight size={16}/></button>
    <div className="patient-actions">
      {[
        ['Citas',CalendarDays,()=>navigate(1)],['Resultados',FileText,()=>navigate(2)],
        ['Recetas',Pill,()=>navigate(3,'Prescription')],['Pagos',CreditCard,()=>navigate(1,'Invoice')],
        ['Documentos',ClipboardList,()=>navigate(3,'ClinicalDocument')],['Orientación',MapPin,()=>locate(office||'entrada')]
      ].map(([label,Icon,action])=><button key={label} onClick={action}><Icon size={23}/><strong>{label}</strong></button>)}
    </div>
    {episode&&<section className="panel patient-episode"><button className="appointment-card" onClick={()=>open(episode.key)}>
      <img src={asset('recuperacion.webp')} alt=""/><span><strong>Mi próxima cirugía</strong>
      <small>{[shortDate(episode.attributes.date),episode.attributes.window,episode.state.roomLabel].filter(Boolean).join(' · ')}</small></span><ChevronRight size={19}/></button></section>}
  </div>;
}

const byType=(world,type)=>world.entities.filter(item=>item.type===type);
const actionable=item=>Boolean(item.actions?.length);
const activeItems=(world,type)=>byType(world,type).filter(isActive);
const label=item=>item.attributes.patientName||item.attributes.name;
const statusText=item=>item.state.status;
const dateLabel=world=>shortDate(world.clock?.at.slice(0,10));

function Metrics({figures}) {
  return <div className="clinical-metrics app-metrics">{figures.map(([Icon,total,name,tone])=>
    <div data-tone={tone} key={name}><Icon size={20}/><strong>{total}</strong><small>{name}</small></div>)}</div>;
}

function PatientFace({record}) {
  const name=record.attributes.patientName||record.attributes.name;
  return name.includes('Ana Martínez')?<img className="profile-photo" src={asset('ana-martinez.webp')} alt=""/>:
    <span className="profile-photo avatar-initials" aria-hidden="true">{name.split(' ').slice(0,2).map(part=>part[0]).join('')}</span>;
}

function QueueRow({item,open,icon:Icon,meta,patient=false,time=false}) {
  return <button className={'work-row'+(item.attributes.patientName==='Ana Martínez'?' highlighted':'')}
    onClick={()=>open(item.key)} data-tone={item.state.status==='en curso'?'warm':undefined}>
    {patient?<PatientFace record={item}/>:time?<time>{item.attributes.time||item.state.time||'—'}</time>:Icon&&<span className="shortcut-icon"><Icon size={18}/></span>}
    <span><strong>{label(item)}</strong><small>{meta||item.attributes.name}</small></span>
    <span className="chip">{statusText(item)}</span><ChevronRight size={16}/>
  </button>;
}

function DoctorHome({world,open,navigate,locate}) {
  const appointments=activeItems(world,'Appointment').sort((a,b)=>recordOrder(a).localeCompare(recordOrder(b)));
  const admissions=activeItems(world,'Admission');
  const surgeries=activeItems(world,'Episode');
  const studies=activeItems(world,'DiagnosticOrder');
  const day=world.clock?.at.slice(0,10);
  const today=appointments.filter(item=>!item.attributes.date||item.attributes.date===day);
  const agenda=today.length?today:appointments;
  const orderVisit=today.find(item=>item.actions?.some(action=>/orden de (laboratorio|imagenología)/i.test(action.label)));
  return <div className="doctor-workbench">
    <section className="doctor-header">
      {world.key==='vega'?<img src={asset('elena-vega.webp')} alt=""/>:<span className="shortcut-icon"><Stethoscope size={24}/></span>}
      <div><strong>{world.label}</strong><small>{byType(world,'Professional')[0]?.attributes.specialty||'Práctica profesional'}</small></div>
      <span><CalendarDays size={17}/>{dateLabel(world)}</span>
    </section>
    <Metrics figures={[[CalendarDays,today.length,'Citas hoy'],[BedDouble,admissions.length,'Hospitalizados'],[HeartPulse,surgeries.length,'Cirugías','alert'],[FileText,studies.length,'Estudios pendientes','desktop-extra']]}/>
    <div className="doctor-body">
      <section className="panel work-list doctor-agenda">
        <header><h2>{today.length?'Agenda del día':'Próximas citas'}</h2><button className="outline" onClick={()=>navigate(0)}>Ver agenda</button></header>
        <div className="work-tabs" aria-label="Accesos clínicos">
          <button className="selected" onClick={()=>navigate(0)}>Agenda</button><button onClick={()=>navigate(0,'Episode')}>Pacientes</button><button onClick={()=>navigate(2,'DiagnosticOrder')}>Órdenes</button>
        </div>
        {agenda.length?agenda.slice(0,8).map(item=><QueueRow key={item.key} {...{item,open}} time meta={today.length?item.attributes.name:[shortDate(item.attributes.date),item.attributes.name].filter(Boolean).join(' · ')}/>):<p className="empty">No hay consultas programadas.</p>}
      </section>
      <section className="panel work-list doctor-followup"><header><h2>Seguimiento asistencial</h2></header>
        {[...admissions,...surgeries,...studies].slice(0,5).map(item=><QueueRow key={item.key} {...{item,open}} icon={HeartPulse}/>)}
        <button className="work-link" onClick={()=>navigate(2)}><FileText size={17}/> Resultados y recetas <ChevronRight size={16}/></button>
        <button className="work-link" onClick={()=>navigate(1)}><Stethoscope size={17}/> Práctica privada <ChevronRight size={16}/></button>
        {world.key==='vega'&&<button className="work-link" onClick={()=>locate('consulta-304')}><MapPin size={17}/> Consultorio 304 en el gemelo <ChevronRight size={16}/></button>}
      </section>
    </div>
    <button className="primary work-primary" onClick={()=>orderVisit?open(orderVisit.key):navigate(2,'DiagnosticOrder')}>
      <FileText size={18}/> {orderVisit?'Nueva orden':'Consultar órdenes'}</button>
  </div>;
}

function ReceptionHome({world,open,navigate,locate,chooseApp,shared}) {
  const appointments=activeItems(world,'Appointment').sort((a,b)=>recordOrder(a).localeCompare(recordOrder(b)));
  const waiting=appointments.filter(item=>['en espera','llamada'].includes(item.state.status));
  const arrived=appointments.filter(item=>item.state.arrivedAt);
  return <div className="reception-workbench">
    <div className="work-toolbar"><button className="primary" onClick={()=>navigate(0)}><ScanLine size={17}/> Validar QR</button>
      {!shared&&<button className="outline" onClick={()=>chooseApp('admisiones')}><BedDouble size={17}/> Admisiones</button>}</div>
    <Metrics figures={[[CalendarDays,appointments.length,'Citas'],[ClipboardCheck,arrived.length,'Llegadas'],[Clock3,waiting.length,'En espera'],[Users,byType(world,'ReceptionTurn').length,'Turnos']]}/>
    <section className="panel work-list arrivals"><header><h2>Sala de espera <span className="chip good">{waiting.length}</span></h2></header>
      {waiting.map(item=><QueueRow key={item.key} {...{item,open}} patient meta={item.attributes.time}/>)}
      {!waiting.length&&<p className="empty">Aún no hay pacientes en sala de espera.</p>}
    </section>
    <section className="panel work-list"><header><h2>Próximas llegadas</h2></header>
      {appointments.filter(item=>!waiting.includes(item)).slice(0,5).map(item=><QueueRow key={item.key} {...{item,open}} patient meta={item.attributes.time}/>)}
      <button className="work-link" onClick={()=>navigate(1)}><CreditCard size={17}/> Confirmaciones y caja <ChevronRight size={16}/></button>
      {world.entities.some(item=>item.key==='entrada')&&<button className="work-link" onClick={()=>locate('entrada')}><MapPin size={17}/> Acceso y salas de espera <ChevronRight size={16}/></button>}
    </section>
  </div>;
}

function NursingHome({world,open,navigate}) {
  const cases=[...activeItems(world,'Admission'),...activeItems(world,'Episode')];
  const tasks=[...activeItems(world,'NursingTask'),...activeItems(world,'CareTask')];
  const records=byType(world,'CareRecord').filter(item=>item.attributes.evidence);
  const [tab,setTab]=useState('patients');
  const controlTask=[...tasks,...cases].find(item=>item.actions?.some(action=>/registrar (control|signos)/i.test(action.label)));
  const medicationTask=[...tasks,...cases].find(item=>item.actions?.some(action=>/medicaci|dosis|administrar/i.test(action.label)));
  const shift=byType(world,'Shift').find(item=>item.attributes.unit==='enfermeria'&&item.state.status==='activo');
  const first=cases.find(item=>item.attributes.patientName==='Ana Martínez')||
    cases.find(item=>records.some(record=>record.attributes.patient===item.attributes.patient))||cases[0];
  const controls=first?.attributes.patient&&records.findLast(item=>item.attributes.patient===first.attributes.patient);
  return <div className="nursing-workbench">
    <button className="nursing-shift" onClick={()=>navigate(1)}><Clock3 size={17}/>{shift?'Turno: '+shift.attributes.start+'–'+shift.attributes.end:'Turno de enfermería'} <ChevronRight size={16}/></button>
    <Metrics figures={[[BedDouble,cases.length,'Pacientes'],[ClipboardCheck,tasks.length,'Tareas'],[Activity,activeItems(world,'ServiceRequest').length,'Solicitudes','alert']]}/>
    <div className="work-tabs" aria-label="Turno de enfermería">
      <button aria-pressed={tab==='patients'} onClick={()=>setTab('patients')}>Mis pacientes</button>
      <button aria-pressed={tab==='tasks'} onClick={()=>setTab('tasks')}>Tareas del turno</button>
    </div>
    {tab==='patients'?<>
      {first&&<section className="panel work-list nursing-patient">
        <QueueRow item={first} open={open} patient meta={first.attributes.name}/>
        {controls&&<div className="vital-strip">{controls.attributes.evidence.slice(0,4).map(([name,value])=>
          <button key={name} onClick={()=>open(controls.key)}><HeartPulse size={16}/><strong>{value}</strong><small>{name}</small></button>)}</div>}
      </section>}
      <section className="panel work-list nursing-roster">
        {cases.filter(item=>item!==first).slice(0,5).map(item=><QueueRow key={item.key} {...{item,open}} patient/>)}
        {!cases.length&&<p className="empty">Sin pacientes asignados.</p>}
      </section>
    </>:<section className="panel work-list nursing-roster">
      {tasks.slice(0,8).map(item=><QueueRow key={item.key} {...{item,open}} icon={ClipboardCheck}/>)}
      {!tasks.length&&<p className="empty">Sin tareas asistenciales pendientes.</p>}
    </section>}
    <div className="nursing-actions">
      <button className="primary" onClick={()=>controlTask?open(controlTask.key):navigate(0,'CareRecord')}><HeartPulse size={19}/> {controlTask?'Registrar signos':'Controles'}</button>
      <button className="primary" onClick={()=>medicationTask?open(medicationTask.key):navigate(0,'NursingTask')}><Pill size={19}/> {medicationTask?'Administrar medicación':'Tareas asistenciales'}</button>
    </div>
  </div>;
}

function LaboratoryHome({world,open,navigate,locate}) {
  const orders=byType(world,'DiagnosticOrder');
  const results=byType(world,'DiagnosticResult');
  const queued=orders.filter(isActive);
  return <div className="lab-workbench">
    <Metrics figures={[[FlaskConical,orders.length,'Muestras'],[Clock3,queued.length,'En proceso'],[ClipboardCheck,results.length,'Resultados listos']]}/>
    <section className="panel work-list lab-results"><header><h2>Resultados recientes</h2><button className="outline" onClick={()=>navigate(1)}>Ver resultados</button></header>
      {results.slice(-6).reverse().map(item=><QueueRow key={item.key} {...{item,open}} patient/>)}
      {!results.length&&<p className="empty">Sin resultados validados.</p>}
    </section>
    <section className="panel work-list lab-pending"><header><h2>Muestras por procesar</h2></header>
      {queued.slice(0,6).map(item=><QueueRow key={item.key} {...{item,open}} icon={FlaskConical}/>)}
      <button className="work-link" onClick={()=>navigate(0)}><FlaskConical size={17}/> Recepción y procesamiento <ChevronRight size={16}/></button>
      {world.entities.some(item=>item.key==='laboratorio-t3')&&<button className="work-link" onClick={()=>locate('laboratorio-t3','Equipamiento')}><MapPin size={17}/> Laboratorio en el gemelo <ChevronRight size={16}/></button>}
    </section>
  </div>;
}

function ImagingHome({world,open,navigate,locate}) {
  const orders=byType(world,'DiagnosticOrder');
  const results=byType(world,'DiagnosticResult');
  return <div className="imaging-workbench">
    <Metrics figures={[[ClipboardList,orders.length,'Órdenes'],[Clock3,orders.filter(isActive).length,'En estudio'],[ClipboardCheck,results.length,'Completados']]}/>
    <div className="imaging-split">
      <section className="panel work-list image-orders"><header><h2>Órdenes de hoy</h2><button className="outline" onClick={()=>navigate(0)}>Abrir agenda</button></header>
        {orders.slice(0,6).map(item=><QueueRow key={item.key} {...{item,open}} icon={Radio}/>)}
        {!orders.length&&<p className="empty">No hay estudios de imagen programados.</p>}
      </section>
      <section className="panel work-list image-resources"><header><h2>Visor y equipos</h2></header>
        {results.slice(-2).map(item=><QueueRow key={item.key} {...{item,open}} icon={FileText}/>)}
        {byType(world,'Equipment').map(item=><button className="work-link" key={item.key} onClick={()=>locate(item.key)}><Radio size={17}/>{item.attributes.name}<MapPin size={16}/></button>)}
        <button className="work-link" onClick={()=>navigate(2)}><FileText size={17}/> Informes de imagen <ChevronRight size={16}/></button>
      </section>
    </div>
  </div>;
}

function PharmacyHome({world,open,navigate,locate}) {
  const prescriptions=byType(world,'Prescription');
  const pending=prescriptions.filter(isActive);
  const next=pending.find(actionable)||pending[0];
  const inventory=byType(world,'Inventory');
  return <div className="pharmacy-workbench">
    <Metrics figures={[[ClipboardList,prescriptions.length,'Recetas'],[ClipboardCheck,prescriptions.length-pending.length,'Dispensadas'],[Clock3,pending.length,'Pendientes']]}/>
    <section className="panel work-list dispensing-station">
      <header><h2>{next?label(next):'Dispensación'}</h2>{next&&<span className="chip good">{statusText(next)}</span>}</header>
      {next?<><div className="dispense-body">{next.attributes.evidence?.map(([key,value])=><p key={key}><Pill size={16}/><strong>{key}</strong> {value}</p>)}
        <button className="primary work-primary" onClick={()=>open(next.key)}><ScanLine size={18}/> Abrir receta y validar QR</button></div>
        {pending.filter(item=>item!==next).slice(0,3).map(item=><QueueRow key={item.key} {...{item,open}} icon={Pill}/>)}</>:
        <p className="empty">No hay recetas pendientes de dispensación.</p>}
    </section>
    <section className="panel work-list pharmacy-stock"><header><h2>Inventario</h2><button className="outline" onClick={()=>navigate(1)}>Ver existencias</button></header>
      {inventory.slice(0,3).map(item=><QueueRow key={item.key} {...{item,open}} icon={Package} meta={item.state.quantity+' unidades disponibles'}/>)}
      {world.entities.some(item=>item.key==='farmacia')&&<button className="work-link" onClick={()=>locate('farmacia')}><MapPin size={17}/> Dispensación y bodega en el gemelo <ChevronRight size={16}/></button>}
    </section>
  </div>;
}

function OperationsHome({world,open,navigate,locate,chooseApp,shared}) {
  const taskType={limpieza:'CleaningTask',mantenimiento:'WorkOrder',logistica:'ServiceRequest'}[world.role];
  const tasks=byType(world,taskType);
  const current=tasks.filter(isActive);
  const [history,setHistory]=useState(false);
  return <div className="operations-workbench">
    <div className="work-tabs" aria-label="Trabajo operativo">
      <button aria-pressed={!history} onClick={()=>setHistory(false)}>Mis tareas</button><button onClick={()=>locate('entrada')}>Mapa</button><button aria-pressed={history} onClick={()=>setHistory(true)}>Historial</button>
    </div>
    <Metrics figures={[[ClipboardList,current.length,'Tareas abiertas'],[Clock3,current.filter(item=>/en curso|ejecución/.test(item.state.status)).length,'En curso'],[ClipboardCheck,tasks.length-current.length,'Completadas']]}/>
    <section className="panel work-list operation-queue"><header><h2>{history?'Actividad completada':'Prioridades operativas'}</h2></header>
      {(history?tasks.filter(item=>!isActive(item)):current).slice(0,8).map(item=><QueueRow key={item.key} {...{item,open}} icon={Wrench} meta={item.attributes.priority?'Prioridad: '+item.attributes.priority:item.attributes.name}/>)}
      {!((history?tasks.length-current.length:current.length))&&<p className="empty">Sin tareas en esta vista.</p>}
    </section>
    {!shared&&<div className="operation-services">{[['limpieza','Limpieza'],['mantenimiento','Mantenimiento'],['logistica','Logística']].filter(([role])=>world.role!==role).map(([role,name])=><button className="outline" key={role} onClick={()=>chooseApp(role)}><Wrench size={17}/>{name}</button>)}</div>}
    <button className="primary work-primary" onClick={()=>locate('entrada')}><MapPin size={18}/> Localizar espacio</button>
  </div>;
}

export function SurgeryCalendar({world,open}) {
  const rooms=byType(world,'OperatingRoom').filter(item=>!item.attributes.virtual);
  const entries=byType(world,'SurgerySchedule');
  const today=world.clock?.at.slice(0,10);
  const dates=[...new Set([today,...entries.map(item=>item.attributes.date)].filter(Boolean))].sort();
  const [date,setDate]=useState('');
  const [showAll,setShowAll]=useState(false);
  const [span,setSpan]=useState(1);
  const current=date||today||dates[0];
  const last=current&&new Date(Date.parse(current)+(span-1)*86400000).toISOString().slice(0,10);
  const starts=item=>item.attributes.time||item.attributes.name.match(/\b\d{2}:\d{2}/)?.[0]||'08:00';
  const bookings=entries.filter(item=>{
    const day=item.attributes.date||today;
    return day>=current&&day<=last;
  });
  const selectedRooms=showAll?rooms:rooms.slice(0,4);
  const hours=[8,10,12,14,16,18];
  const atHour=(item,hour)=>{
    const time=Number(starts(item).slice(0,2));
    return hour===Math.max(8,Math.min(18,Math.floor(time/2)*2));
  };
  return <section className="panel theatre-planner">
    <header><h2><CalendarDays size={19}/> Calendario de quirófanos</h2>
      <select aria-label="Fecha de agenda quirúrgica" value={current||''} onChange={event=>setDate(event.target.value)}>
        {dates.map(day=><option key={day} value={day}>{shortDate(day)}</option>)}
      </select>
    </header>
    <div className="theatre-toolbar">
      <div className="period-tabs" aria-label="Vista de agenda">{[[1,'Día'],[7,'Semana'],[31,'Mes']].map(([value,name])=>
        <button key={value} aria-pressed={span===value} onClick={()=>setSpan(value)}>{name}</button>)}</div>
      {rooms.length>4&&<button className="outline" onClick={()=>setShowAll(!showAll)}>{showAll?'Primeras salas':'Todas las salas'}</button>}
    </div>
    <div className="theatre-scroll"><div className="theatre-grid" style={{'--rooms':selectedRooms.length}}>
      <span className="theatre-time">Hora</span>
      {selectedRooms.map(room=><button className="theatre-room" key={room.key} onClick={()=>open(room.key)}>{room.attributes.name}<small>{room.state.status}</small></button>)}
      {hours.map(hour=><React.Fragment key={hour}><time className="theatre-time">{String(hour).padStart(2,'0')}:00</time>
        {selectedRooms.map(room=><div className="theatre-slot" key={room.key}>
          {bookings.filter(item=>(item.attributes.room||item.attributes.parent)===room.key&&atHour(item,hour)).map(item=>
            <button className="theatre-booking" key={item.key} onClick={()=>open(item.key)}>
              <strong>{label(item)}</strong><small>{span>1&&shortDate(item.attributes.date||today)+' · '}{starts(item)}</small>
            </button>)}
        </div>)}
      </React.Fragment>)}
    </div></div>
  </section>;
}
export function WorkspaceHome({world,navigate,open,locate,chooseApp,shared}) {
  if (world.role==='quirofano') return <><SurgeryCalendar {...{world,open}}/><div className="portal-shortcuts"><button className="primary" onClick={()=>navigate(0)}>Abrir agenda y solicitudes<ArrowRight size={16}/></button></div></>;
  if (world.role==='paciente') return <PatientHome {...{world,navigate,open,locate}}/>;
  if (world.role==='medico') return <DoctorHome {...{world,navigate,open,locate}}/>;
  if (world.role==='recepcion') return <ReceptionHome {...{world,navigate,open,locate,chooseApp,shared}}/>;
  if (['enfermeria','intensivos','anestesia'].includes(world.role)) return <NursingHome {...{world,navigate,open}}/>;
  if (world.role==='laboratorio') return <LaboratoryHome {...{world,navigate,open,locate}}/>;
  if (world.role==='imagenologia') return <ImagingHome {...{world,navigate,open,locate}}/>;
  if (world.role==='farmacia') return <PharmacyHome {...{world,navigate,open,locate}}/>;
  if (['limpieza','mantenimiento','logistica'].includes(world.role)) return <OperationsHome {...{world,navigate,open,locate,chooseApp,shared}}/>;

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
