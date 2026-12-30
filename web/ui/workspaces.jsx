import React, {useEffect,useState} from 'react';
import {spatialAnchor,spatialPath} from './locations.js';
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
const isActive = item => !['alta','cancelada','cancelado','reasignada','realizada','cerrado','completado','revisión programada','revisión completada','cirugía solicitada','en recuperación domiciliaria','consulta completada','atendida','dispensada','resultado publicado','completada','finalizada','resuelto','cerrada','entregada'].includes(item.state.status);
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
  const superseded=new Set(world.entities.filter(i=>i.type==='Appointment'&&i.attributes.encounter).map(i=>i.attributes.encounter));
  const appointments=world.entities.filter(item=>item.type==='Appointment'&&isActive(item)&&!superseded.has(item.key)).sort((a,b)=>recordOrder(a).localeCompare(recordOrder(b)));
  const appointment=appointments[0];
  const doctor=appointment && world.entities.find(item=>item.type==='ProfessionalReference'&&item.attributes.world===appointment.attributes.doctor);
  const episode=world.entities.findLast(item=>item.type==='Episode');
  const surgicalArrival=episode?.state.status==='programado'&&episode.state.code;
  const office=appointment?.attributes.office||appointment?.attributes.parent;
  const spatial=world.spatial.find(room=>room[2]===office);
  const place=spatial && (spatial[3].includes('Torre') ? spatial[3] : 'Torre '+['I','II','III','IV'][spatial[0]-1]+' · '+spatial[3]);
  const booked=appointment?.state.status==='pagada'&&appointment.state.code;
  const instructions={
    reservada:'Completa el pago para confirmar la cita',pagada:'Presenta tu código en recepción',
    'en espera':'Llegada registrada. Espera la llamada del consultorio.',
    'en consulta':'Puedes pasar a consulta','consulta abierta':'Tu consulta está en curso'
  };
  const payment=world.entities.find(i=>i.type==='Invoice'&&i.state.status==='pendiente de pago');
  const prescription=world.entities.find(i=>i.type==='Prescription'&&i.state.status==='prescrita para alta');
  const pending=payment||prescription;
  const stage=appointment?.state.status;
  const atHome=episode?.state.status==='en recuperación domiciliaria';
  const activeWard=episode?.state.arrivedAt&&!atHome&&(!episode.state.transferredAt||episode.state.wardAt)&&episode.state.ward;
  const visitTarget=booked?office:surgicalArrival?'entrada':activeWard||office;
  const episodePanel=episode&&<section className={'panel '+(appointment?'patient-episode':'next-appointment')}>
    <header><h2><CalendarDays size={19}/>{surgicalArrival?'Mi próxima cirugía':atHome?'Mi recuperación':'Mi atención quirúrgica'}</h2></header>
    <button className="appointment-card" onClick={()=>open(episode.key)}>
      <img src={asset('recuperacion.webp')} alt=""/>
      <span><strong>{surgicalArrival&&episode.attributes.arrival?'Ingreso a las '+episode.attributes.arrival:episode.state.status}</strong>
        {!atHome&&<small>{[shortDate(episode.attributes.date),episode.attributes.window,episode.state.roomLabel].filter(Boolean).join(' · ')}</small>}
        {surgicalArrival&&<small>Presenta tu código en Admisiones</small>}
      </span><ChevronRight size={19}/>
    </button>
  </section>;
  return <div className="patient-home">
    <section className="patient-greeting">
      <div><h2>Hola, {patient.split(' ')[0]}</h2><p>Tu salud, siempre contigo</p></div>
      <img src={asset('portada-paciente.webp')} alt=""/>
    </section>
    {pending&&<button className="care-alert" onClick={()=>open(pending.key)}><ClipboardCheck size={20}/>{payment?'Revisar liquidación pendiente':'Autorizar retiro de la receta'}<ChevronRight size={17}/></button>}
    {!appointment&&episode?episodePanel:<section className="panel next-appointment">
      <header><h2><CalendarDays size={19}/> {['en espera','en consulta','consulta abierta'].includes(stage)?'Atención actual':'Próxima cita'}</h2>{appointment&&<span className="chip good">{appointment.state.status==='pagada'?'Confirmada':appointment.state.status}</span>}</header>
      {appointment?<button className="appointment-card" onClick={()=>open(appointment.key)}>
        {appointment.attributes.doctor==='vega'?<img src={asset('elena-vega.webp')} alt=""/>:<span className="shortcut-icon"><Stethoscope size={22}/></span>}
        <span><strong>{doctor?.attributes.name||appointment.attributes.name}</strong>{doctor&&<small>{doctor.attributes.specialty}</small>}
          <small><CalendarDays size={15}/>{[shortDate(appointment.attributes.date),appointment.attributes.time].filter(Boolean).join(' · ')}</small>
          {place&&<small><MapPin size={15}/> {place}</small>}</span>
        <ChevronRight size={19}/>
      </button>:<div className="appointment-empty"><p>No tienes citas programadas.</p></div>}
      {instructions[stage]&&<button className="work-link" onClick={()=>open(appointment.key)}><Clock3 size={16}/>{instructions[stage]}<ChevronRight size={14}/></button>}
    </section>}
    <div className="patient-visit">
      {booked||surgicalArrival?<button onClick={()=>open(booked?appointment.key:episode.key)}><CheckInIcon code={booked||surgicalArrival}/><strong>Mi código de llegada</strong><small>{booked?'Ampliar QR':'Ingreso quirúrgico'}</small></button>:
        <button onClick={()=>navigate(1,'Appointment')}><CalendarDays size={25}/><strong>Mis citas</strong><small>Reservas e historial</small></button>}
      <button onClick={()=>locate(visitTarget||'entrada')}><MapPin size={26}/><strong>Cómo llegar</strong><small>{visitTarget===office&&office?'Ubicar el consultorio':visitTarget===activeWard&&activeWard?'Ubicar habitación':'Acceso principal'}</small></button>
    </div>
    <button className="patient-search" onClick={()=>navigate(0)}><Search size={19}/>Buscar médico o especialidad<ChevronRight size={16}/></button>
    <div className="patient-actions">
      {[
        ['Controles',CalendarDays,()=>navigate(1,'Followup')],['Resultados',FileText,()=>navigate(2)],
        ['Recetas',Pill,()=>navigate(3,'Prescription')],['Pagos',CreditCard,()=>navigate(1,'Invoice')],
        ['Documentos',ClipboardList,()=>navigate(3,'ClinicalDocument')],['Avisos',Activity,()=>navigate(1,'Notification')]
      ].map(([label,Icon,action])=><button key={label} onClick={action}><Icon size={23}/><strong>{label}</strong></button>)}
    </div>
    {appointment&&episodePanel}
  </div>;
}

const byType=(world,type)=>world.entities.filter(item=>item.type===type);
const actionable=item=>Boolean(item.actions?.length);
const activeItems=(world,type)=>byType(world,type).filter(isActive);
const label=item=>item.attributes.patientName||item.attributes.name;
const statusText=item=>item.state.status;


function Metrics({figures}) {
  return <div className="clinical-metrics app-metrics">{figures.map(([Icon,total,name,tone])=>
    <div data-tone={tone} key={name}><Icon size={20}/><strong>{total}</strong><small>{name}</small></div>)}</div>;
}

function PatientFace({record}) {
  const name=record.attributes.patientName||record.attributes.name;
  return record.attributes.patient==='paciente'?<img className="profile-photo" src={asset('ana-martinez.webp')} alt=""/>:
    <span className="profile-photo avatar-initials" aria-hidden="true">{name.split(' ').slice(0,2).map(part=>part[0]).join('')}</span>;
}

function QueueRow({item,open,icon:Icon,meta,patient=false,time=false}) {
  const urgent=item.attributes.emergency||['alta','urgente','inmediata'].includes(item.attributes.priority);
  const description=(meta||item.attributes.name).replace(' · '+label(item),'');
  const secondary=description!==label(item)?description:item.actions?.[0]?.label;
  return <button className={'work-row'+(urgent?' urgent':item.state.status==='en espera'?' highlighted':'')}
    onClick={()=>open(item.key)} data-tone={item.state.status==='en curso'?'warm':undefined}>
    {patient?<PatientFace record={item}/>:time?<time>{item.attributes.time||item.state.time||'—'}</time>:Icon&&<span className="shortcut-icon"><Icon size={18}/></span>}
    <span><strong>{label(item)}</strong><small>{urgent&&<b>{item.attributes.priority==='alta'?'Prioridad alta':'Urgente'} · </b>}{secondary||titles[item.type]}</small></span>
    <span className="chip">{statusText(item)}</span><ChevronRight size={16}/>
  </button>;
}

function DoctorHome({world,open,navigate,locate}) {
  const appointments=activeItems(world,'Appointment').sort((a,b)=>recordOrder(a).localeCompare(recordOrder(b)));
  const admissions=activeItems(world,'Admission');
  const surgeries=activeItems(world,'Episode');
  const studies=activeItems(world,'DiagnosticOrder').filter(order=>!world.entities.some(i=>i.type==='DiagnosticResult'&&i.attributes.order===order.key));
  const day=world.clock?.at.slice(0,10);
  const today=appointments.filter(item=>!item.attributes.date||item.attributes.date===day);
  const [selectedDay,setDay]=useState('');
  const dates=[...new Set([day,...appointments.map(item=>item.attributes.date)].filter(Boolean))].sort();
  const chosen=dates.includes(selectedDay)?selectedDay:today.length?day:appointments[0]?.attributes.date||day;
  const agenda=appointments.filter(i=>(i.attributes.date||day)===chosen);
  const professional=byType(world,'Professional')[0];
  const office=professional?.attributes.office;
  const reviews=byType(world,'DiagnosticResult').filter(item=>item.state.status==='publicado');
  const revision=appointments.find(item=>item.actions.some(a=>a.command==='citar_revision'));
  const orderVisit=agenda.find(item=>item.actions?.some(action=>['orden_lab','orden_imagen'].includes(action.command)));
  return <div className="doctor-workbench">
    <section className="doctor-header">
      {world.key==='vega'?<img src={asset('elena-vega.webp')} alt=""/>:<span className="shortcut-icon"><Stethoscope size={24}/></span>}
      <div><strong>{world.label}</strong><small>{byType(world,'Professional')[0]?.attributes.specialty||'Práctica profesional'}</small></div>
      <label className="clinic-date"><CalendarDays size={17}/><select value={chosen||''} aria-label="Día de consultas" onChange={e=>setDay(e.target.value)}>
        {dates.map(date=><option key={date} value={date}>{date===day?'Hoy · ':''}{shortDate(date)}</option>)}</select></label>
    </section>
    <Metrics figures={[[CalendarDays,today.length,'Citas hoy'],[BedDouble,admissions.length,'Hospitalizados'],[HeartPulse,surgeries.length,'Cirugías','alert'],[FileText,studies.length,'Estudios pendientes','desktop-extra']]}/>
    {revision&&<button className="care-alert" onClick={()=>open(revision.key)}><FileText size={17}/>
      {label(revision)} · Informes listos para la segunda consulta <ChevronRight size={17}/></button>}
    <div className="doctor-body">
      <section className="panel work-list doctor-agenda">
        <header><h2>{chosen===day?'Agenda del día':'Agenda de consultas'}</h2><button className="outline" onClick={()=>navigate(0)}>Ver agenda</button></header>
        <div className="work-tabs" aria-label="Accesos clínicos">
          <button className="selected" onClick={()=>navigate(0)}>Agenda</button><button onClick={()=>navigate(0,'Episode')}>Pacientes</button><button onClick={()=>navigate(2,'DiagnosticOrder')}>Órdenes</button>
        </div>
        {agenda.length?agenda.slice(0,8).map(item=><QueueRow key={item.key} {...{item,open}} time meta={item.actions[0]?.label||'Consulta'}/>):<p className="empty">No hay consultas programadas.</p>}
      </section>
      <section className="panel work-list doctor-followup"><header><h2>Seguimiento asistencial</h2>
        {reviews.length>0&&<span className="chip warm">{reviews.length} por revisar</span>}</header>
        {[...reviews,...surgeries,...admissions,...studies].slice(0,5).map(item=><QueueRow key={item.key} {...{item,open}} icon={HeartPulse}/>)}
        <button className="work-link" onClick={()=>navigate(2)}><FileText size={17}/> Resultados y recetas <ChevronRight size={16}/></button>
        <button className="work-link" onClick={()=>navigate(1)}><Stethoscope size={17}/> Práctica privada <ChevronRight size={16}/></button>
        {office&&<button className="work-link" onClick={()=>locate(office)}><MapPin size={17}/> Localizar consultorio <ChevronRight size={16}/></button>}
      </section>
    </div>
    <button className="primary work-primary" onClick={()=>orderVisit?open(orderVisit.key):navigate(2,'DiagnosticOrder')}>
      <FileText size={18}/> {orderVisit?'Nueva orden':'Consultar órdenes'}</button>
  </div>;
}

function ReceptionHome({world,open,navigate,locate,chooseApp,shared}) {
  const appointments=activeItems(world,'Appointment').sort((a,b)=>recordOrder(a).localeCompare(recordOrder(b)));
  const waiting=appointments.filter(item=>item.state.status==='en espera');
  const arrived=appointments.filter(item=>item.state.arrivedAt);
  return <div className="reception-workbench">
    <div className="work-toolbar"><button className="primary" onClick={()=>navigate(0)}><ScanLine size={17}/> Validar QR</button>
      {!shared&&<button className="outline" onClick={()=>chooseApp('admisiones')}><BedDouble size={17}/> Admisiones</button>}</div>
    <Metrics figures={[[CalendarDays,appointments.length,'Citas'],[ClipboardCheck,arrived.length,'Llegadas'],[Clock3,waiting.length,'En espera'],[Users,byType(world,'ReceptionTurn').length,'Turnos']]}/>
    <section className="panel work-list arrivals"><header><h2>Sala de espera <span className="chip good">{waiting.length}</span></h2></header>
      {waiting.map(item=><QueueRow key={item.key} {...{item,open}} patient meta={[shortDate(item.attributes.date),item.attributes.time,item.attributes.name.split(' · ')[1]!==label(item)&&item.attributes.name.split(' · ')[1]].filter(Boolean).join(' · ')}/>)}
      {!waiting.length&&<p className="empty">Aún no hay pacientes en sala de espera.</p>}
    </section>
    <section className="panel work-list"><header><h2>Próximas llegadas</h2></header>
      {appointments.filter(item=>['reservada','pagada'].includes(item.state.status)).slice(0,5).map(item=><QueueRow key={item.key} {...{item,open}} patient meta={[shortDate(item.attributes.date),item.attributes.time,item.attributes.name.split(' · ')[1]!==label(item)&&item.attributes.name.split(' · ')[1]].filter(Boolean).join(' · ')}/>)}
      <button className="work-link" onClick={()=>navigate(1)}><CreditCard size={17}/> Confirmaciones y caja <ChevronRight size={16}/></button>
      {world.entities.some(item=>item.key==='entrada')&&<button className="work-link" onClick={()=>locate('entrada')}><MapPin size={17}/> Acceso y salas de espera <ChevronRight size={16}/></button>}
    </section>
  </div>;
}

// An episode can hold both reservations. Only the occupied bed is the current location.
function currentBed(world,item) {
  if(!item)return;
  const keys=[item.state.ward,item.state.bed||item.attributes.bed];
  return world.entities.find(i=>i.type==='Bed'&&keys.includes(i.key)&&i.state.status==='ocupada'&&
    (item.type!=='Episode'||i.state.episode===item.key));
}

function NursingHome({world,open,navigate}) {
  const cases=[...activeItems(world,'Admission'),...activeItems(world,'Episode')];
  const [focus,select]=useState('');
  const tasks=[...activeItems(world,'NursingTask'),...activeItems(world,'CareTask')];
  const records=byType(world,'CareRecord').filter(item=>item.attributes.evidence);
  const [tab,setTab]=useState('patients');
  const first=cases.find(item=>item.key===focus)||cases.find(item=>tasks.some(task=>actionable(task)&&
    [task.attributes.admission,task.attributes.subject].includes(item.key)))||cases.find(actionable)||cases[0];
  const controls=records.findLast(item=>first&&item.attributes.subject===first.key);
  const selectedBed=currentBed(world,first);
  const place=world.entities.find(i=>i.key===first?.attributes.parent);
  const shift=byType(world,'Shift').find(item=>item.attributes.unit==='enfermeria'&&item.state.status==='activo');
  const related=tasks.filter(i=>first&&[i.attributes.admission,i.attributes.subject].includes(first.key));
  return <div className="nursing-workbench">
    <button className="nursing-shift" onClick={()=>shift?open(shift.key):navigate(1)}><Clock3 size={17}/>{shift?'Turno · '+shift.attributes.start+'–'+shift.attributes.end:'Camas y turnos'} <ChevronRight size={16}/></button>
    <Metrics figures={[[BedDouble,cases.length,'Pacientes'],[ClipboardCheck,tasks.length,'Tareas'],[Activity,activeItems(world,'ServiceRequest').length,'Solicitudes','alert']]}/>
    <div className="work-tabs" aria-label="Turno de enfermería">
      <button aria-pressed={tab==='patients'} onClick={()=>setTab('patients')}>{world.coordination?'Pacientes de la unidad':'Mis pacientes'}</button>
      <button aria-pressed={tab==='tasks'} onClick={()=>setTab('tasks')}>Tareas del turno</button>
    </div>
    {tab==='patients'?<>
      {first&&<section className="panel work-list nursing-patient">
        <QueueRow item={first} open={open} patient meta={[place?.attributes.name,selectedBed?.attributes.name].filter(Boolean).join(' · ')}/>
        {related.map(task=><button className="work-link" key={task.key} onClick={()=>open(task.key)}><ClipboardCheck size={15}/>{task.actions[0]?.label||task.attributes.name}<ChevronRight size={16}/></button>)}
        {controls&&<div className="vital-strip">{controls.attributes.evidence.slice(0,4).map(([name,value])=>
          <button key={name} onClick={()=>open(controls.key)}><HeartPulse size={16}/><strong>{value}</strong><small>{name}</small></button>)}</div>}
      </section>}
      <section className="panel work-list nursing-roster">
        {cases.filter(item=>item!==first).slice(0,5).map(item=><QueueRow key={item.key} item={item} open={select} patient
          meta={(currentBed(world,item)||world.entities.find(i=>i.key===item.attributes.parent))?.attributes.name}/>)}
        {cases.length>6&&<button className="work-link" onClick={()=>navigate(0)}>Ver el censo completo <ChevronRight size={16}/></button>}
        {!cases.length&&<p className="empty">Sin pacientes asignados.</p>}
      </section>
    </>:<section className="panel work-list nursing-roster">
      {tasks.slice(0,8).map(item=><QueueRow key={item.key} {...{item,open}} icon={ClipboardCheck}/>)}
      {!tasks.length&&<p className="empty">Sin tareas asistenciales pendientes.</p>}
    </section>}
    <div className="nursing-actions">
      <button className="primary" onClick={()=>navigate(0,'CareRecord')}><HeartPulse size={19}/> Controles registrados</button>
      <button className="primary" onClick={()=>navigate(0)}><Pill size={19}/> Rondas y cuidados</button>
    </div>
  </div>;
}

function CriticalCare({world,open,navigate,locate}) {
  const intensive=world.role==='intensivos';
  const beds=byType(world,'Bed').filter(i=>i.attributes.parent==='uci');
  const admissions=intensive?activeItems(world,'Admission').filter(i=>i.attributes.parent==='uci'||i.attributes.department==='intensivos'):[];
  const cases=admissions.concat(byType(world,'Episode').filter(i=>actionable(i)||(intensive?
    ['traslado UCI autorizado','vigilancia UCI','traslado a habitación autorizado','habitación confirmada'].includes(i.state.status):
    ['programado','ingresado','preparado','trasladado','en intervención'].includes(i.state.status))));
  const pending=[...activeItems(world,'CareTask'),...byType(world,'CareOrder').filter(actionable)];
  const records=byType(world,'CareRecord').sort((a,b)=>(b.attributes.recordedAt||'').localeCompare(a.attributes.recordedAt||''));
  return <div className="nursing-workbench">
    <Metrics figures={[[HeartPulse,cases.length,'Episodios'],[ClipboardCheck,pending.length,'Tareas'],[Activity,records.length,'Registros']]}/>
    <div className="doctor-body">
      <section className="panel work-list"><header><h2>{intensive?'Vigilancia y traslados':'Evaluación y seguimiento'}</h2></header>
        {pending.map(i=><QueueRow key={i.key} item={i} open={open} icon={ClipboardCheck} meta={world.entities.find(r=>r.key===i.attributes.subject)?.attributes.name||[shortDate(i.attributes.date),i.attributes.time].filter(Boolean).join(' · ')}/>)}
        {cases.map(i=><QueueRow key={i.key} item={i} open={open} patient meta={i.actions[0]?.label||i.state.roomLabel}/>)}
        {!pending.length&&!cases.length&&<p className="empty">Sin evaluaciones o traslados pendientes.</p>}
        <button className="work-link" onClick={()=>navigate(0)}>Ver actividad del servicio <ChevronRight size={16}/></button>
      </section>
      <section className="panel work-list"><header><h2>{intensive?'Camas de UCI':'Registros de anestesia'}</h2></header>
        {intensive&&beds.map(item=><QueueRow key={item.key} {...{item,open}} icon={BedDouble}/>)}
        {intensive&&records.length>0&&<header><h2>Últimos controles y traslados</h2></header>}
        {records.slice(0,5).map(item=><QueueRow key={item.key} {...{item,open}} icon={FileText}
          meta={[item.attributes.name.split(' · ')[0],shortDate(item.attributes.recordedAt?.slice(0,10))].filter(Boolean).join(' · ')}/>)}
        <button className="work-link" onClick={()=>locate(intensive?'uci':'cirugia')}><MapPin size={16}/> {intensive?'Localizar UCI':'Localizar quirófanos'}</button>
      </section>
    </div>
  </div>;
}

function priority(item) {
  if(item.attributes.emergency||item.attributes.priority==='urgente')return 0;
  if(item.attributes.priority==='alta')return 1;
  return actionable(item)?2:3;
}
const byPriority=(a,b)=>priority(a)-priority(b);

function LaboratoryHome({world,open,navigate,locate}) {
  const orders=byType(world,'DiagnosticOrder').sort(byPriority);
  const results=byType(world,'DiagnosticResult');
  const queued=orders.filter(isActive).sort(byPriority);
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
  const orders=byType(world,'DiagnosticOrder').sort(byPriority);
  const results=byType(world,'DiagnosticResult');
  return <div className="imaging-workbench">
    <Metrics figures={[[ClipboardList,orders.length,'Órdenes'],[Clock3,orders.filter(isActive).length,'En estudio'],[ClipboardCheck,results.length,'Completados']]}/>
    <div className="imaging-split">
      <section className="panel work-list image-orders"><header><h2>Órdenes pendientes</h2><button className="outline" onClick={()=>navigate(0)}>Abrir agenda</button></header>
        {orders.filter(isActive).slice(0,6).map(item=><QueueRow key={item.key} {...{item,open}} icon={Radio}/>)}
        {!orders.some(isActive)&&<p className="empty">No hay estudios de imagen programados.</p>}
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
  const pending=prescriptions.filter(isActive).sort(byPriority);
  const next=pending.find(actionable)||pending[0];
  const inventory=byType(world,'Inventory');
  return <div className="pharmacy-workbench">
    <Metrics figures={[[ClipboardList,prescriptions.length,'Recetas'],[ClipboardCheck,prescriptions.length-pending.length,'Dispensadas'],[Clock3,pending.length,'Pendientes']]}/>
    {byType(world,'CareOrder').filter(actionable).map(i=><button className="care-alert" key={i.key} onClick={()=>open(i.key)}>
      <Pill size={17}/> {i.actions[0].label} · {i.attributes.name}<ChevronRight size={16}/></button>)}
    <section className="panel work-list dispensing-station">
      <header><h2>{next?label(next):'Dispensación'}</h2>{next&&<span className="chip good">{statusText(next)}</span>}</header>
      {next?<><div className="dispense-body">{next.attributes.emergency&&<strong className="chip alert">Emergencias</strong>}{next.attributes.evidence?.map(([key,value])=><p key={key}><Pill size={16}/><strong>{key}</strong> {value}</p>)}
        <button className="primary work-primary" onClick={()=>open(next.key)}><ScanLine size={18}/> {next.actions[0]?.label||'Consultar receta'}</button></div>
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
  const current=tasks.filter(isActive).sort(byPriority);
  const index=new Map(world.entities.map(i=>[i.key,i]));
  const [history,setHistory]=useState(false);
  const visible=history?tasks.filter(item=>!isActive(item)):current;
  const target=visible.map(i=>spatialAnchor(index,i.key)).find(Boolean);
  const destination=()=>target?locate(target.key):navigate('gemelo');
  return <div className="operations-workbench">
    <div className="work-tabs" aria-label="Trabajo operativo">
      <button aria-pressed={!history} onClick={()=>setHistory(false)}>Mis tareas</button><button onClick={destination}>Mapa</button><button aria-pressed={history} onClick={()=>setHistory(true)}>Historial</button>
    </div>
    <Metrics figures={[[ClipboardList,current.length,'Tareas abiertas'],[Clock3,current.filter(item=>/en curso|ejecución/.test(item.state.status)).length,'En curso'],[ClipboardCheck,tasks.length-current.length,'Completadas']]}/>
    <section className="panel work-list operation-queue"><header><h2>{history?'Actividad completada':'Prioridades operativas'}</h2></header>
      {visible.slice(0,8).map(item=>{
        const anchor=spatialAnchor(index,item.key);
        const path=spatialPath(index,item.key).filter(i=>['Room','Tower','Floor'].includes(i.type)).reverse();
        return <div key={item.key} className="job-place">
          <QueueRow {...{item,open}} icon={Wrench} meta={path.map(i=>i.attributes.name.split(' · Torre')[0]).join(' · ')||item.attributes.priority}/>
          {anchor&&<button className="outline" onClick={()=>locate(anchor.key)} aria-label={'Ubicar '+item.attributes.name}><MapPin size={18}/></button>}
        </div>;
      })}
      {!((history?tasks.length-current.length:current.length))&&<p className="empty">Sin tareas en esta vista.</p>}
    </section>
    {!shared&&<div className="operation-services">{[['limpieza','Limpieza'],['mantenimiento','Mantenimiento'],['logistica','Logística']].filter(([role])=>world.role!==role).map(([role,name])=><button className="outline" key={role} onClick={()=>chooseApp(role)}><Wrench size={17}/>{name}</button>)}</div>}
    <button className="primary work-primary" onClick={()=>navigate(world.role==='limpieza'?0:1)}><ClipboardCheck size={18}/> Ver trabajo del servicio</button>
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
  const firstDay=entries.filter(i=>i.state.status==='programada').map(i=>i.attributes.date).filter(d=>d>=today).sort()[0];
  const current=date||firstDay||today||dates[0];
  const last=current&&new Date(Date.parse(current)+(span-1)*86400000).toISOString().slice(0,10);
  const starts=item=>item.attributes.time||item.attributes.name.match(/\b\d{2}:\d{2}/)?.[0]||'08:00';
  const bookings=entries.filter(item=>{
    const day=item.attributes.date||today;
    return day>=current&&day<=last;
  });
  const selectedRooms=showAll?rooms:rooms.filter((room,index)=>index<4||bookings.some(i=>(i.attributes.room||i.attributes.parent)===room.key));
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
    <div className="theatre-mobile">
      {[...bookings].sort((a,b)=>recordOrder(a).localeCompare(recordOrder(b))).map(item=>{
        const room=rooms.find(i=>i.key===(item.attributes.room||item.attributes.parent));
        return <button className="work-link" key={item.key} onClick={()=>open(item.key)}>
          <time>{starts(item)}</time><span><strong>{label(item)}</strong><small>{span>1&&shortDate(item.attributes.date)+' · '}{room?.attributes.name} · {item.state.status}</small></span><ChevronRight size={16}/>
        </button>;
      })}
      {!bookings.length&&<p className="empty">Sin intervenciones para estas fechas.</p>}
      <div>{selectedRooms.map(room=><button key={room.key} onClick={()=>open(room.key)}>{room.attributes.name}<small>{room.state.status}</small></button>)}</div>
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
  if (world.role==='quirofano') return <>
    {world.entities.filter(i=>['Episode','SurgeryRequest'].includes(i.type)&&actionable(i)).sort(byPriority).slice(0,4).map(item=>
      <button className="care-alert" key={item.key} onClick={()=>open(item.key)}><ClipboardCheck size={17}/>{item.attributes.name} · {item.actions[0].label}<ChevronRight size={16}/></button>)}
    <SurgeryCalendar {...{world,open}}/><div className="portal-shortcuts"><button className="primary" onClick={()=>navigate(0)}>Abrir agenda y solicitudes<ArrowRight size={16}/></button></div></>;
  if (world.role==='paciente') return <PatientHome {...{world,navigate,open,locate}}/>;
  if (world.role==='medico') return <DoctorHome {...{world,navigate,open,locate}}/>;
  if (world.role==='recepcion') return <ReceptionHome {...{world,navigate,open,locate,chooseApp,shared}}/>;
  if (['intensivos','anestesia'].includes(world.role)) return <CriticalCare {...{world,navigate,open,locate}}/>;
  if (world.role==='enfermeria') return <NursingHome {...{world,navigate,open}}/>;
  if (world.role==='laboratorio') return <LaboratoryHome {...{world,navigate,open,locate}}/>;
  if (world.role==='imagenologia') return <ImagingHome {...{world,navigate,open,locate}}/>;
  if (world.role==='farmacia') return <PharmacyHome {...{world,navigate,open,locate}}/>;
  if (['limpieza','mantenimiento','logistica'].includes(world.role)) return <OperationsHome {...{world,navigate,open,locate,chooseApp,shared}}/>;

  return <SupportDesk {...{world,navigate,open}}/>;
}

function SupportDesk({world,navigate,open}) {
  const {role,entities}=world;
  const sections=views[role];
  const [title,empty,Icon]={
    calidad:['Inspecciones por liberar','No hay espacios pendientes de inspección.',ClipboardCheck],
    compras:['Órdenes por gestionar','Sin órdenes pendientes de emisión o recepción.',Package],
    finanzas:['Liquidaciones de estancia','Sin liquidaciones pendientes de emisión.',CreditCard],
    esterilizacion:['Preparación quirúrgica','No hay lotes ni salas pendientes.',ClipboardList],
    abastecimiento:['Reposición de insumos','Inventario sin reposiciones pendientes.',Boxes]
  }[role];
  const actionableItems=entities.filter(i=>actionable(i)&&sections.some(([,types])=>types.includes(i.type)));
  const low=byType(world,'Inventory').filter(i=>i.state.quantity<i.attributes.minimum);
  const queue=[...new Set([...low,...actionableItems])].sort(byPriority);
  const [limit,more]=useState(6);
  return <div className="doctor-body support-desk">
    <section className="panel work-list"><header><h2><Icon size={18}/> {title}</h2><span className="chip">{queue.length}</span></header>
      {queue.slice(0,limit).map(item=><QueueRow key={item.key} {...{item,open}} icon={Icon}
        meta={item.type==='Inventory'?item.state.quantity+' disponibles · mínimo '+item.attributes.minimum:item.actions[0]?.label}/>)}
      {limit<queue.length&&<button className="work-link" onClick={()=>more(limit+6)}>Ver más pendientes <ChevronRight size={16}/></button>}
      {!queue.length&&<p className="empty">{empty}</p>}
    </section>
    <section className="panel home-links"><header><h2>Áreas de trabajo</h2></header>
      {sections.map(([label,types],index)=>{
        const SectionIcon=sectionIcon(label);
        const pending=queue.filter(item=>types.includes(item.type)).length;
        return <button key={label} onClick={()=>navigate(index)}>
          <span className="shortcut-icon"><SectionIcon size={20}/></span><span><strong>{label}</strong>
          <small>{pending?pending+' para gestionar':'Consultar actividad'}</small></span><ChevronRight size={17}/>
        </button>;
      })}
    </section>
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
