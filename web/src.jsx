import QRCode from 'qrcode';
import React, { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Activity, ArrowLeft, ArrowRight, ArrowUpRight, BedDouble, Bell, Building2, CalendarDays, ChevronRight, CircleDot,
  ClipboardCheck, Cross, Film, Grid2X2, Heart, House, Layers, MapPin, Menu, Package, Radio, Search, Shield, Stethoscope, UserRound, Users } from 'lucide-react';
import { localTransport } from './model/transport.js';
import { sharedTransport } from './model/shared-transport.js';
import { activeMembership, startingApp, SessionPanel, Presentation } from './Session.jsx';
import { profileFor, profiles, spatialTypes, views } from './model/profiles.js';
import { layers } from './layers.js';
import {BedCapacity} from './ui/BedCapacity.jsx';
import {Specialists,availableSlots,officeLabel} from './ui/Specialists.jsx';
import { RecordCollection, SurgeryAgenda, SurgeryCalendar, WorkspaceHome, sectionIcon } from './ui/workspaces.jsx';
import { PersonnelHome,StaffProfile } from './ui/Personnel.jsx';
import { SecurityMonitor } from './ui/SpatialFeeds.jsx';
import { SpatialContext } from './ui/SpatialContext.jsx';
import { relatedAt, spatialAnchor, spatialPath, spatialWorld } from './ui/locations.js';
import { modelForSpace, spaceModels } from './ui/spaceModels.js';
import {EmergencyHome} from './ui/Emergency.jsx';
import {CareLinks} from './ui/CareLinks.jsx';
import {Checkout} from './ui/Checkout.jsx';
import {Department, departmentData, departmentKey, departments} from './ui/Department.jsx';
import {AppPortal, appHref} from './ui/AppPortal.jsx';
import './style.css';
import './product.css';
import './experience.css';

const Twin = lazy(() => import('./Twin.jsx').then(module => ({ default:module.Twin })));
const types = {
  EmergencyDesk:'Puesto de Emergencias', EmergencyVisit:'Atención urgente', EmergencyBox:'Box de Emergencias',
  Room:'Espacio', Floor:'Piso', Tower:'Torre', SiteFeature:'Campus y accesos', Bed:'Cama', Equipment:'Equipo', Camera:'Cámara', Sensor:'Sensor',
  Appointment:'Consulta', Slot:'Horario disponible', ProfessionalReference:'Especialista', Professional:'Profesional',
  DiagnosticOrder:'Orden diagnóstica', DiagnosticResult:'Resultado', Prescription:'Receta', PrivateAgenda:'Agenda privada',
  WorkOrder:'Orden de trabajo', CleaningTask:'Limpieza', Incident:'Incidencia', AccessIncident:'Acceso restringido', Inventory:'Inventario', Purchase:'Compra',
  LedgerEntry:'Movimiento financiero', Shift:'Turno', SterileKit:'Kit estéril', Reminder:'Recordatorio', Invoice:'Comprobante',
  Observation:'Lectura', OperatingRoom:'Quirófano', SurgeryRequest:'Cirugía programada', SurgerySchedule:'Agenda quirúrgica',
  SurgicalTeam:'Equipo de turno', Scenario:'Ensayo', WorldGrant:'Institución vinculada', WorldExchange:'Intercambio',
  Intervention:'Intervención', Admission:'Estancia', NursingTask:'Tarea de enfermería', StockMovement:'Movimiento de stock',
  OrganizationUnit:'Unidad', Campus:'Campus', Institution:'Institución', Followup:'Seguimiento', ReceptionTurn:'Turno de recepción',
  Episode:'Episodio asistencial', CareTask:'Tarea asistencial', CareOrder:'Orden de cuidado', CareRecord:'Registro asistencial',
  ClinicalDocument:'Informe clínico', StaffDocument:'Documento de personal', StaffTeam:'Equipo profesional', VisitGrant:'Autorización de visita', Staff:'Personal', Supplier:'Proveedor', ServiceRequest:'Servicio interno', Protocol:'Protocolo', Inspection:'Inspección', Patient:'Paciente'
};
const roleCopy = {
  direccion:'Operación, recursos y servicios del campus', paciente:'Tu salud, siempre contigo',
  presentador:'Entity Presentation Controller',
  medico:'Agenda propia y atención compartida con instituciones autorizadas', recepcion:'Confirmaciones, caja y llegada de pacientes',
  admisiones:'Asigna camas, traslada estancias y confirma altas', enfermeria:'Rondas, coordinación y solicitudes de piso',
  quirofano:'Programa salas compatibles, personal y uso quirúrgico', esterilizacion:'Instrumental listo y preparación de sala',
  laboratorio:'Agenda, procesamiento y validación de resultados de laboratorio', imagenologia:'Agenda y recursos para estudios de imagen',
  farmacia:'Recetas pendientes, dispensación y existencias', limpieza:'Cola de espacios y cierre de tareas de limpieza',
  mantenimiento:'Disponibilidad, órdenes de trabajo y mantenimiento preventivo', abastecimiento:'Consumos y reposición por servicio',
  compras:'Adquisiciones, proveedores y recepción en bodega', personal:'Disponibilidad, asignaciones y turnos',
  finanzas:'Comprobantes y movimientos conciliados de la simulación', seguridad:'Aforo anónimo e intervenciones vinculadas a espacios',
  logistica:'Distribución interna, alimentación y lavandería', calidad:'Inspecciones, protocolos y liberación de espacios'
};
const number = value => new Intl.NumberFormat('es-EC').format(value);
const cash = value => new Intl.NumberFormat('es-EC',{ style:'currency',currency:'USD' }).format(value);
const roleIcons = { presentador:Film, anestesia:Activity, intensivos:Activity, direccion:Activity, paciente:Cross, medico:Stethoscope, recepcion:CalendarDays, admisiones:BedDouble,
  enfermeria:Users, quirofano:Activity, esterilizacion:Shield, laboratorio:ClipboardCheck, imagenologia:Radio,
  farmacia:Package, limpieza:ClipboardCheck, mantenimiento:Layers, abastecimiento:Package, compras:Package, personal:Users,
  finanzas:Activity, seguridad:Shield, logistica:Package, calidad:ClipboardCheck };
const categories = [...new Set(Object.values(profiles).map(profile => profile.group))];
const hospitalNav=[
  ['Atención clínica',Stethoscope,['paciente','vega','recepcion','urgencias']],
  ['Diagnóstico',Radio,['laboratorio','imagenologia']],
  ['Cirugía',Activity,['quirofano','anestesia','esterilizacion']],
  ['Hospitalización',BedDouble,['admisiones','enfermeria','intensivos']],
  ['Operaciones',ClipboardCheck,['limpieza','mantenimiento','logistica','seguridad','calidad']],
  ['Gestión institucional',Layers,['farmacia','finanzas','abastecimiento','compras','personal']]
];
const statusColors = {
  disponible:'good', operativa:'good', operativo:'good', estéril:'good', aprobada:'good', dispensada:'good', finalizada:'good',
  ocupado:'warm', ocupada:'warm', reservada:'warm', reservado:'warm', sucia:'alert', 'fuera de servicio':'alert',
  'por limpiar':'alert', abierto:'alert', inspección:'warm', 'por inspeccionar':'warm', activa:'good', activo:'good'
};

function QrCode({ code, title }) {
  const [image,setImage]=useState('');
  useEffect(()=>{
    if (!code) return;
    let active=true;
    QRCode.toDataURL(code,{width:184,margin:3}).then(value=>{if(active)setImage(value);}).catch(()=>{});
    return ()=>{active=false;};
  },[code]);
  return <div className="arrival-code"><h3>{title}</h3>{image&&<img src={image} alt={title}/>}<p><code>{code}</code></p></div>;
}

function Mark({size=22}) { return <Cross size={size} fill="currentColor" strokeWidth={2.5} aria-hidden="true"/>; }

function Status({ value }) {
  return value && <span className={'chip ' + (statusColors[value] || '')}>{value}</span>;
}
function recordMeta(item, world) {
  const a = item.attributes;
  const s = item.state;
  const name = key => world.entities.find(e => e.key === key)?.attributes.name;
  if (item.type === 'Room' && s.capacity) return `${s.availableBeds} camas disponibles · ${s.occupiedBeds} ocupadas · ${s.reservedBeds??0} reservadas · ${s.capacity} total`;
  if (item.type === 'Inventory') return `${s.quantity} disponibles · ${s.warehouse} en bodega · mínimo ${a.minimum}`;
  if (item.type === 'Purchase') return `${a.quantity} unidades · ${name(a.supplier) || 'Proveedor local'} · ${cash(a.quantity * a.unitCost)}`;
  if (item.type === 'LedgerEntry' || item.type === 'Invoice')
    return [cash(a.amount), a.classification, a.cost_center && 'Centro de costo: ' + (name(a.cost_center) ?? a.cost_center)].filter(Boolean).join(' · ');
  if (item.type === 'StockMovement') return `${a.amount > 0 ? '+' : ''}${a.amount} unidades · ${name(a.sku) ?? a.sku}`;
  if (item.type==='AccessIncident') return [s.resolution,s.elapsedMinutes!==undefined ? s.elapsedMinutes+' min' : null].filter(Boolean).join(' · ');
  if (item.type==='Observation' && a.dwellMinutes) return a.dwellMinutes+' min de permanencia simulada';
  if (item.type === 'Observation') return `${a.count} personas · flujo ${a.flow} · umbral ${a.threshold}`;
  if (['SurgeryRequest','Episode'].includes(item.type)) return [s.window || a.window, s.roomLabel || name(s.room), s.team && (name(s.team) || s.team)].filter(Boolean).join(' · ');
  return [a.specialty, s.time || a.time || a.window, name(s.bed), a.service, a.staff, a.responsibility, a.institution,
    a.date, a.category, a.department && !['DiagnosticOrder','DiagnosticResult'].includes(item.type) ? a.department : null].filter(Boolean).join(' · ');
}
function Tile({ item, world, open, act, busy }) {
  return <article className="tile" data-entity={item.key} data-fixture={item.attributes.operationalFixture||undefined}>
    <div className="tile-head"><span className="tile-type">{types[item.type] || item.type}</span><Status value={item.state.status}/></div>
    <button className="record-link" onClick={() => open(item.key)}>{item.attributes.name}<ArrowUpRight size={15}/></button>
    {recordMeta(item,world) && <p>{recordMeta(item,world)}</p>}
    <Actions item={item} act={act} busy={busy}/>
  </article>;
}
function ActionInput({item, action, act, busy}) {
  const [value,setValue]=useState('');
  const [scanning,setScanning]=useState(false);
  const [mediaError,setMediaError]=useState('');
  useEffect(()=>{
    if (!scanning) return;
    let stream, stopped=false, timer;
    const video=document.createElement('video');
    video.setAttribute('playsinline','');
    async function begin() {
      if (!globalThis.BarcodeDetector) throw Error('Usa el código escrito en este dispositivo.');
      const detector=new BarcodeDetector({formats:['qr_code']});
      stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}}});
      if (stopped) return stream.getTracks().forEach(track=>track.stop());
      video.srcObject=stream;
      await video.play();
      timer=setInterval(async()=>{
        try {
          const [found]=await detector.detect(video);
          if (found&&!stopped) { setValue(found.rawValue);setScanning(false); }
        } catch {}
      },400);
    }
    begin().catch(error=>{if(!stopped){setMediaError(error.message);setScanning(false);}});
    return ()=>{stopped=true;clearInterval(timer);stream?.getTracks().forEach(track=>track.stop());};
  },[scanning]);
  return <form onSubmit={event=>{event.preventDefault();act(item,action,value.trim()).then(result=>{if(result)setValue('');});}}>
    <label>{action.input.label} <input required maxLength={500} value={value} onChange={event=>setValue(event.target.value)}/></label>
    {action.input.camera&&globalThis.BarcodeDetector&&<button type="button" className="outline" onClick={()=>setScanning(!scanning)}>{scanning?'Detener cámara':'Escanear QR'}</button>}
    <button className="action" disabled={busy}>{action.label}</button>
    {mediaError&&<p role="alert">{mediaError}</p>}
  </form>;
}

function ChoiceList({item,action,act,busy}) {
  const [query,search]=useState('');
  const [limit,more]=useState(6);
  const choices=action.alternatives.filter(a=>a.name.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'')
    .includes(query.trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,''))).sort((a,b)=>Number(b.available)-Number(a.available));
  return <details className="choice-list"><summary>{action.label} · {action.alternatives.filter(a=>a.available).length} disponibles</summary>
    <label className="finder"><Search size={15}/><input type="search" value={query} aria-label={'Buscar para '+action.label} placeholder="Buscar por nombre o número"
      onChange={e=>{search(e.target.value);more(6);}}/></label>
    {choices.slice(0,limit).map(alt=><button key={alt.key} className="action" disabled={busy||!alt.available}
      onClick={()=>act(item,action,alt.key)}>{alt.available ? action.label+' · ' : ''}{alt.name}{!alt.available&&' · '+alt.status}</button>)}
    {!choices.length&&<p>Sin coincidencias.</p>}
    {limit<choices.length&&<button className="back-link" onClick={()=>more(limit+6)}>Mostrar más opciones</button>}
  </details>;
}
function Actions({ item, act, busy }) {
  if (!item.actions?.length) return null;
  return <div className="action-list">{item.actions.flatMap(action => action.alternatives?.length>8 ? <ChoiceList key={action.command} {...{action,item,act,busy}}/> : action.alternatives ? action.alternatives.map(alt =>
    <button key={action.command + alt.key} className={alt.available ? 'action' : 'action unavailable'} disabled={busy || !alt.available}
      onClick={() => act(item,action,alt.key)}>{alt.available ? action.label + ' · ' : ''}{alt.name}{!alt.available && ' · ' + alt.status}</button>)
    : action.input ? <ActionInput key={action.command} {...{item,action,act,busy}}/>
    : <button className="action" key={action.command} disabled={busy} onClick={() => act(item,action)}>{action.label}</button>)}</div>;
}
function Table({ items, world, open, act, busy }) {
  return <div className="table-wrap"><table><thead><tr><th>Registro</th><th>Detalle</th><th>Estado</th><th>Operación</th></tr></thead>
    <tbody>{items.map(item => <tr key={item.key} data-entity={item.key} data-fixture={item.attributes.operationalFixture||undefined}>
      <td><button className="record-link" onClick={() => open(item.key)}>{item.attributes.name}<ArrowUpRight size={14}/></button>
        <small>{types[item.type] || item.type}</small></td>
      <td>{recordMeta(item,world) || '—'}</td><td><Status value={item.state.status}/></td><td><Actions item={item} act={act} busy={busy}/></td>
    </tr>)}</tbody></table></div>;
}
function TaskBoard(props) {
  const pending = props.items.filter(item => item.actions?.length);
  const history = props.items.filter(item => !item.actions?.length);
  return <div className="task-board">{[['Por gestionar',pending],['Actividad reciente',history]].map(([label,items]) =>
    <section key={label}><h3>{label} <span>{items.length}</span></h3>{items.map(item => <Tile key={item.key} item={item} {...props}/>)}
      {!items.length && <p className="empty">Sin tareas en esta columna.</p>}</section>)}</div>;
}
function useWideLayout() {
  const [wide,setWide]=useState(()=>window.matchMedia('(min-width: 1050px)').matches);
  useEffect(()=>{
    const query=window.matchMedia('(min-width: 1050px)');
    const update=()=>setWide(query.matches);
    query.addEventListener('change',update);
    return ()=>query.removeEventListener('change',update);
  },[]);
  return wide;
}
function Dashboard({world,navigate,open,locate,manage,indicators}) {
  const [days,setDays]=useState(1);
  const [selection,setSelection]=useState('');
  const [tower,setTower]=useState('');
  const [floor,setFloor]=useState('');
  const [layer,setLayer]=useState('Ocupación');
  const wide=useWideLayout();
  const data=type=>world.entities.filter(item=>item.type===type);
  const beds=data('Bed');
  const availability=beds.filter(item=>item.state.status==='disponible').length;
  const occupied=beds.filter(item=>['ocupada','atendida'].includes(item.state.status)).length;
  const capacity=beds.length;
  const percent=total=>capacity?Math.round(total/capacity*100):0;
  const others=capacity-occupied-availability;
  const rooms=new Map(data('Room').map(item=>[item.key,item]));
  const critical=beds.filter(item=>/intensiv|intermedi/i.test(rooms.get(item.attributes.parent)?.attributes.name||''));
  const ward=beds.filter(item=>!critical.includes(item));
  const theaters=data('OperatingRoom').filter(item=>!item.attributes.virtual);
  const imaging=data('Equipment').filter(item=>item.attributes.department==='imagenologia');
  const officeKeys=new Set(data('Appointment').filter(item=>['en consulta','consulta abierta'].includes(item.state.status)).map(item=>item.attributes.parent));
  const units=[
    ['Hospitalización','sala',ward,item=>['ocupada','atendida'].includes(item.state.status)],
    ['Cuidados intensivos','uci',critical,item=>['ocupada','atendida'].includes(item.state.status)],
    ['Quirófanos','cirugia',theaters,item=>['ocupado','ocupada','en uso','en curso'].includes(item.state.status)],
    ['Consulta externa','consulta-304',data('ConsultingOffice'),item=>officeKeys.has(item.key)],
    ['Imagenología','diagnostico',imaging,item=>['ocupado','en uso','en estudio'].includes(item.state.status)]
  ];
  const unitStats=units.map(([label,id,items,used])=>[label,id,items.length?Math.round(items.filter(used).length/items.length*100):0]);
  const period=world.periods?.[days];
  const currentDate=world.clock?.at.slice(0,10);
  const spatialIndex=new Map(world.entities.map(item=>[item.key,item]));
  const selected=spatialIndex.get(selection);
  const related=relatedAt(spatialIndex,selection).filter(item=>
    ['Bed','CareTask','NursingTask','CleaningTask','Equipment','OperatingRoom','SurgerySchedule','EmergencyBox','EmergencyVisit'].includes(item.type));
  const openIssues=[...data('Incident'),...data('AccessIncident'),...data('CleaningTask'),...data('WorkOrder')]
    .filter(item=>!['resuelto','completada','cerrada','realizada'].includes(item.state.status)).slice(-4).reverse();
  const staff=data('Staff');
  const staffByTower=Map.groupBy(staff,item=>spatialPath(spatialIndex,item.key).find(location=>location.type==='Tower')?.key??'');
  const shifts=data('Shift');
  const activeStaff=new Set(shifts.filter(item=>item.state.status==='activo'&&item.state.staffId).map(item=>item.state.staffId));
  const [allSpaces,showSpaces]=useState(false);
  const shortcuts=[
    ['Emergencias','emergencias-pb',Activity],['Hospitalización','habitacion-demo-1-3-1',BedDouble],
    ['Quirófanos','cirugia',Cross],['UCI','uci',Heart],['Imagenología','diagnostico',Layers],
    ['Laboratorio','laboratorio-t3',ClipboardCheck],['Farmacia','farmacia',Package],
    ['Consultorios','consulta-304',Stethoscope],['Recepción','entrada',MapPin],
    ['Esterilización','esterilizacion-t3',ClipboardCheck],['Monitoreo','seguridad-t2',Shield],['Logística','almacen-t4',Package],
    ['Quirófanos · Torre IV','bloque-quirurgico-t4',Cross],['Cafetería','cafeteria-panoramica',Users],
    ['Administración','gestion',Building2],['Auditorio','auditorio',Users],
  ].filter(([,key])=>spatialIndex.has(key));
  const surgeries=data('SurgerySchedule').filter(item=>item.state.status==='programada').sort((a,b)=>
    ((a.attributes.date??'')+(a.attributes.time??'')).localeCompare((b.attributes.date??'')+(b.attributes.time??''))).slice(0,4);

  function preview(key,selectedLayer) {
    const path=spatialPath(spatialIndex,key);
    setTower(path.find(item=>item.type==='Tower')?.key??'');
    setFloor(path.find(item=>item.type==='Floor')?.key??'');
    setSelection(key);
    if (selectedLayer) setLayer(selectedLayer);
  }

  return <div className="hoc">
    <div className="hoc-toolbar">
      <div className="period-tabs" role="group" aria-label="Período de indicadores">
        {[[1,'Hoy'],[7,'Semana'],[30,'Mes'],[365,'Año']].map(([value,name])=><button key={value} aria-pressed={days===value} onClick={()=>setDays(value)}>{name}</button>)}
      </div>
      {currentDate&&<span className="hoc-date"><CalendarDays size={17}/>{new Intl.DateTimeFormat('es-EC',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(currentDate+'T12:00:00Z'))}</span>}
    </div>
    <div className="hoc-metrics">
      {[
        ['total',BedDouble,capacity,'Camas totales','Capacidad del campus'],
        ['occupied',BedDouble,occupied,'Ocupadas',percent(occupied)+' %'],
        ['available',BedDouble,availability,'Disponibles',percent(availability)+' %'],
        ['attention',Layers,others,'No disponibles','Reservas y preparación']
      ].map(([tone,Icon,count,label,detail])=><button key={label} data-tone={tone} onClick={()=>navigate('capacidad',tone)}>
        <Icon size={26}/><span><strong>{count}</strong><span>{label}</span><small>{detail}</small></span>
      </button>)}
    </div>
    {(!wide||indicators)&&<section className="panel unit-capacity">
      <header><h2>Ocupación por unidad</h2></header>
      {unitStats.map(([label,id,percent])=><div key={id} className="unit-meter">
        <button onClick={()=>locate(id)}>{label}</button><strong>{percent} %</strong>
        <meter min="0" max="100" value={percent} aria-label={'Ocupación de '+label}/>
      </div>)}
    </section>}
    {indicators&&<section className="panel hoc-destinations"><header><h2>Consultar actividad</h2></header>
      <nav>{[['Appointment','Consultas',CalendarDays],['EmergencyVisit','Emergencias',Activity],['SurgeryRequest','Solicitudes de cirugía',Cross],['Episode','Episodios',ClipboardCheck]].map(([type,label,Glyph])=>
        <button key={type} onClick={()=>navigate(0,type)}><Glyph size={18}/>{label}<ChevronRight size={16}/></button>)}</nav>
    </section>}
    {!indicators&&<><div className="hoc-spatial">
      {wide?<Campus compact {...{world,tower,setTower,floor,setFloor,layer,setLayer,selection}} locate={preview} choose={setSelection}/> :
        <button className="campus-poster" onClick={()=>navigate('gemelo')}><img src={import.meta.env.BASE_URL+'media/campus-santa-ana.webp'} alt="Complejo de las cuatro torres"/><span><Building2 size={20}/> Gemelo digital <ChevronRight size={18}/></span></button>}
      <section className="panel hoc-context">
        <header><span className="shortcut-icon"><Building2 size={19}/></span><div><small>{spatialPath(spatialIndex,selection).filter(item=>['Tower','Floor'].includes(item.type)).reverse().map(item=>item.attributes.name).join(' · ')||'Contexto del campus'}</small><h2>{selected?.attributes.name||'Clínica Santa Ana'}</h2></div></header>
        <div className="hoc-context-body">
          {selected?.state.status&&<Status value={selected.state.status}/>}
          {!selected&&<><div className="hoc-campus-summary">
            <span><strong>{data('Tower').length}</strong> torres</span>
            <span><strong>{percent(occupied)} %</strong> ocupación</span>
          </div>
          <div className="hoc-context-priority">
            <h3>Requiere atención</h3>
            {openIssues.length?openIssues.slice(0,3).map(item=>
              <button className="relation" key={item.key} onClick={()=>open(item.key)}>
                <span>{item.attributes.name}<small>{item.state.status}</small></span><ChevronRight size={14}/>
              </button>):<p>Sin avisos activos.</p>}
          </div></>}
          {selected?.state.capacity>0&&<p><strong>{selected.state.occupiedBeds}</strong> camas ocupadas de {selected.state.capacity}</p>}
          {related.length>0&&<><h3>Recursos y tareas</h3>{related.slice(0,4).map(item=><button className="relation" key={item.key} onClick={()=>open(item.key)}>
            {item.attributes.name}<Status value={item.state.status}/><ChevronRight size={15}/>
          </button>)}</>}
          <button className="primary" onClick={()=>locate(selection||'campus')}><Building2 size={17}/> Abrir gemelo digital</button>
          {selected&&<button className="outline" onClick={()=>open(selected.key)}>Consultar espacio<ArrowUpRight size={16}/></button>}
        </div>
      </section>
    </div>
    <section className="panel hoc-destinations">
      <header><h2>Departamentos</h2><button className="outline" onClick={()=>navigate('gemelo')}><MapPin size={15}/> Explorar campus</button></header>
      <nav aria-label="Departamentos en el mapa">
        {shortcuts.slice(0,allSpaces?shortcuts.length:8).map(([label,key,Glyph])=><button key={key} onClick={()=>locate(key)}>
          <span className="shortcut-icon"><Glyph size={20}/></span><span>{label}</span><ChevronRight size={15}/>
        </button>)}
      </nav>
      {shortcuts.length>8&&<button className="back-link" aria-expanded={allSpaces} onClick={()=>showSpaces(!allSpaces)}>
        {allSpaces?'Ver menos':'Ver los '+shortcuts.length+' destinos'} <ChevronRight size={16}/></button>}
    </section>
    </>}
    <div className="hoc-lower">
      {period&&<section className="panel hoc-list"><header><h2><Activity size={18}/> Actividad del período</h2></header>
        {[
          ['Pacientes atendidos',period.patients],['Consultas realizadas',period.visits],['Estudios diagnósticos',period.studies],
          ['Cirugías completadas',period.surgeries],['Ingresos hospitalarios',period.admissions],['Altas médicas',period.discharges]
        ].map(([label,value])=><div key={label}><span>{label}</span><strong>{number(value)}</strong></div>)}
      </section>}
      <section className="panel hoc-list"><header><h2><Shield size={18}/> Alertas y novedades</h2></header>
        {openIssues.length?openIssues.map(item=><button key={item.key} onClick={()=>open(item.key)}><span>{item.attributes.name}<small>{item.state.status}</small></span><ChevronRight size={16}/></button>) :
          <p className="empty">Sin avisos activos.</p>}
      </section>
      <section className="panel hoc-list"><header><h2><CalendarDays size={18}/> Próximas intervenciones</h2></header>
        {surgeries.length?surgeries.map(item=><button key={item.key} onClick={()=>open(item.key)}><span>{item.attributes.name}<small>{item.attributes.date} · {item.attributes.time}</small></span><ChevronRight size={16}/></button>) :
          <p className="empty">Sin intervenciones programadas.</p>}
        {<button onClick={()=>manage('quirofano')}><span>Abrir gestión quirúrgica</span><ArrowRight size={16}/></button>}
      </section>
    </div>
    <section className="panel staffing-overview">
      <header><div><h2><Users size={18}/> Personal y cobertura</h2><small>{activeStaff.size} en servicio · {staff.length} personas registradas</small></div>
        <button className="outline" onClick={()=>navigate('personal')}>Explorar personal<ArrowRight size={16}/></button></header>
      <div>{[...staffByTower].map(([key,entries])=><button key={key}
        onClick={()=>key?locate(key,'Personal'):navigate('personal')}>
        <strong>{entries.length}</strong><small>{spatialIndex.get(key)?.attributes.name||'Sin torre asignada'}</small>
      </button>)}</div>
    </section>
  </div>;
}
function FinanceSummary({ world }) {
  const ledger = world.entities.filter(e => e.type === 'LedgerEntry');
  const total = kind => ledger.filter(e => e.attributes.classification === kind).reduce((sum,e) => sum+e.attributes.amount,0);
  return <div className="stats finance-stats">
    {[['Ingresos',cash(total('ingreso'))],['Egresos',cash(total('egreso'))],['Saldo simulado',cash(total('ingreso')-total('egreso'))]]
      .map(([label,value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}
  </div>;
}
function Campus({ world, locate, selection, choose, tower, setTower, floor, setFloor, layer, setLayer, observation, observations, onObservation, compact=false }) {
  const [separate,setSeparate] = useState(false);
  const [aerial,setAerial] = useState(false);
  const [projection,setProjection] = useState('auto');
  const isometric=projection==='auto'?Boolean(floor):projection==='isometrica';
  const [department,setDepartment]=useState('');
  const [overlays,setOverlays]=useState([]);
  const [spaceQuery,setSpaceQuery]=useState('');
  const [mapOptions,showMapOptions]=useState(false);
  const entities=new Map(world.entities.map(item=>[item.key,item]));
  const spaceModel=!onObservation&&!separate?modelForSpace(entities,selection,floor):'';
  const commonSections=spaceModels[floor]?.sections;
  const activeSectionKey=commonSections?.find(key=>spatialPath(entities,selection).some(item=>item.key===key));
  const interiors=onObservation?[]:Object.entries(spaceModels)
    .filter(([,entry])=>entry.floor===floor)
    .flatMap(([key,entry])=>entry.sections??[key]).filter(key=>entities.has(key));
  const departments=Map.groupBy(world.spatial,room=>room[4]);
  const isCampusAnchor=item=>['Tower','Floor','SiteFeature'].includes(item.type);
  const spaces=world.entities.filter(item=>{
    if (!spatialTypes.includes(item.type) && item.type!=='ConsultingOffice') return false;
    if ((item.attributes.virtual || item.type==='ConsultingOffice'&&item.attributes.synthetic) && !spaceQuery) return false;
    const path=spatialPath(entities,item.key);
    if (department && !path.some(entry=>departments.get(department)?.some(room=>room[2]===entry.key))) return false;
    if (floor && !isCampusAnchor(item) && !path.some(entry=>entry.key===floor)) return false;
    if (tower && !isCampusAnchor(item) && !path.some(entry=>entry.key===tower)) return false;
    return item.attributes.name.toLowerCase().includes(spaceQuery.trim().toLowerCase());
  });
  const towerChoices=world.entities.filter(item=>item.type==='Tower');
  const floorChoices=world.entities.filter(item=>item.type==='Floor'&&item.attributes.parent===tower).sort((a,b)=>b.attributes.elevation-a.attributes.elevation);
  return <section className={'panel twin-panel'+(compact?' twin-compact':'')}>
    <header><div><h2>Gemelo digital</h2><small>{spaceModel?(commonSections?'Planta integrada · Escala en metros':'Interior representativo · Escala en metros'):'Cuenca · Cuatro torres · Implantación referencial'}</small></div><button className="outline" aria-pressed={aerial} onClick={() => setAerial(!aerial)}>{!aerial?'Vista aérea':spaceModel?'Vista isométrica':'Vista en perspectiva'}</button></header>
    {compact&&<div className="twin-compact-tools">
      <label><span>Torre</span><select aria-label="Torre" value={tower} onChange={event=>{setTower(event.target.value);setFloor('');choose(event.target.value);}}>
        <option value="">Campus</option>{towerChoices.map(item=><option value={item.key} key={item.key}>{item.attributes.name}</option>)}
      </select></label>
      {tower&&<label><span>Piso</span><select aria-label="Piso" value={floor} onChange={event=>{setFloor(event.target.value);choose(event.target.value||tower);}}>
        <option value="">Edificio</option>{floorChoices.map(item=><option value={item.key} key={item.key}>{item.attributes.name}</option>)}
      </select></label>}
      <div aria-label="Capas rápidas">{['Ocupación','Actividad clínica','Equipamiento','Mantenimiento','Seguridad'].filter(name=>Object.hasOwn(layers,name)).map(name=>
        <button key={name} aria-pressed={layer===name} onClick={()=>setLayer(name)}><span>{layer===name?'✓':''}</span>{name}</button>)}</div>
    </div>}
    {!compact&&<><nav className="spatial-breadcrumb" aria-label="Ubicación actual">
      <button onClick={()=>{setTower('');setFloor('');choose('');}}>Campus</button>
      {tower&&<><ChevronRight size={14}/><button onClick={()=>{setFloor('');choose(tower);}}>{entities.get(tower)?.attributes.name}</button></>}
      {floor&&<><ChevronRight size={14}/><button onClick={()=>choose(floor)}>{entities.get(floor)?.attributes.name}</button></>}
      {spaceModel&&spaceModel!==floor&&spaceModel!==selection&&<><ChevronRight size={14}/>
        <button onClick={()=>locate(spaceModel)}>{entities.get(spaceModel)?.attributes.name}</button>
      </>}
      {floor&&selection&&floor!==selection&&<><ChevronRight size={14}/><strong>{entities.get(selection)?.attributes.name}</strong></>}
    </nav>
    <button className="outline map-options" aria-expanded={mapOptions} onClick={()=>showMapOptions(!mapOptions)}>
      <Layers size={16}/> Opciones del mapa</button>
    <div className={'filters map-filters'+(mapOptions?' expanded':'')}>
      <label>Torre<select aria-label="Torre" value={tower} onChange={event => {setTower(event.target.value);setFloor('');choose('');}}>
        <option value="">Campus completo</option>{world.entities.filter(e => e.type === 'Tower').map(e => <option key={e.key} value={e.key}>{e.attributes.name}</option>)}</select></label>
      <label>Piso<select aria-label="Piso" value={floor} disabled={!tower} onChange={event => {setFloor(event.target.value);choose('');}}>
        <option value="">Todos los pisos</option>{world.entities.filter(e => e.type === 'Floor' && e.attributes.parent === tower).sort((a,b) => b.attributes.elevation - a.attributes.elevation).map(e => <option key={e.key} value={e.key}>{e.attributes.name}</option>)}</select></label>
      <label>Departamento<select aria-label="Departamento" value={department} onChange={event=>setDepartment(event.target.value)}>
        <option value="">Todos los departamentos</option>
        {[...departments].map(([key])=><option value={key} key={key}>{profiles[key]?.label ?? key}</option>)}
      </select></label>
      <label>Capa<select aria-label="Capa" value={layer} onChange={e => setLayer(e.target.value)}>
        {Object.keys(layers).map(name => <option key={name}>{name}</option>)}</select></label>
      <label>Proyección<select value={projection} onChange={event=>setProjection(event.target.value)} aria-label="Proyección">
        <option value="auto">Automática</option><option value="isometrica">Isométrica</option><option value="perspectiva">Perspectiva</option>
      </select></label>
      <label className="check"><input type="checkbox" checked={separate} onChange={event => setSeparate(event.target.checked)}/>Separar niveles</label>
    </div>
    <details className="layer-options"><summary>Combinar capas</summary><div>
      {Object.keys(layers).map(name=><label key={name}><input type="checkbox" disabled={name===layer}
        checked={name===layer||overlays.includes(name)} onChange={()=>setOverlays(current=>current.includes(name)?current.filter(item=>item!==name):[...current,name])}/>{name}</label>)}
    </div></details></>}
    {interiors.length>0&&<nav className="map-interiors" aria-label="Interiores 3D de la planta">
      <button aria-pressed={commonSections?!activeSectionKey:!spaceModel} onClick={()=>choose(floor)}><Layers size={14}/> Planta</button>
      {interiors.map(key=><button key={key} aria-pressed={key===(activeSectionKey??spaceModel)} onClick={()=>locate(key)}>
        <Building2 size={14}/>{entities.get(key).attributes.name}
      </button>)}
    </nav>}
    <Suspense fallback={<div className="canvas"><p className="empty">Cargando visor…</p></div>}>
      <Twin world={world} selected={selection} select={key => {
        const item = world.entities.find(e => e.key === key);
        if (!item) { onObservation?.(key);return; }
        if (item.type==='Tower') {setTower(key);setFloor('');choose(key);return;}
        if (item.type==='Floor') {setTower(item.attributes.parent);setFloor(key);choose(key);return;}
        if (floor) choose(key);
        else locate(key);
      }} tower={tower} floor={floor} layer={layer} overlays={overlays} separate={separate} aerial={aerial} isometric={isometric} {...{observation,observations,spaceModel}}/>
    </Suspense>
    {!compact&&<><div className="spatial-legend" aria-label="Estados del mapa">
      <span><i data-tone="active"/>Disponible</span><span><i data-tone="reserved"/>Reservado</span>
      <span><i data-tone="occupied"/>Ocupado</span><span><i data-tone="attention"/>Requiere atención</span>
    </div>
    <footer><span><MapPin size={15}/> Campus Santa Ana{aerial && ' · Norte arriba'}</span>
      <input aria-label="Buscar espacio o equipo" placeholder="Buscar espacio o equipo" value={spaceQuery} onChange={event=>setSpaceQuery(event.target.value)}/>
      <select aria-label="Localizar entidad" value={spaces.some(item=>item.key===selection)?selection:''} onChange={e => { if(e.target.value) locate(e.target.value); }}>
        <option value="">Seleccionar espacio o equipo</option>{spaces.map(e => <option key={e.key} value={e.key}>{e.attributes.name}</option>)}</select></footer></>}
  </section>;
}
function AppMenu({ current, choose, close }) {
  const [filter,setFilter]=useState('');
  return <div className="modal-backdrop" onClick={event => {if(event.target === event.currentTarget) close();}}><section className="switcher" role="dialog" aria-modal="true" aria-label="Aplicaciones">
    <header><div><h2>Aplicaciones de Santa Ana</h2><p>Elige quién opera en el escenario compartido.</p></div><button className="outline" onClick={close}>Cerrar</button></header>
    <label className="search"><Search size={18}/><input aria-label="Buscar aplicación" placeholder="Buscar aplicación" value={filter} onChange={event=>setFilter(event.target.value)}/></label>
    {categories.map(group => {
      const apps=Object.entries(profiles).filter(([key,p])=>p.group===group && key!=='presentador' && !p.directoryOnly && p.label.toLowerCase().includes(filter.trim().toLowerCase()));
      return apps.length>0 && <section key={group}><h3>{group}</h3><div className="app-grid">
      {apps.map(([key,p]) => {
        const Icon = roleIcons[p.role] || Activity;
        return <button key={key} className={current === key ? 'app-active' : ''} onClick={() => choose(key)}><Icon size={18}/>{p.label}<ChevronRight size={14}/></button>;
      })}</div></section>;
    })}</section></div>;
}

function App() {
  const [membership,setMembership] = useState(activeMembership);
  const [localActor,setActor] = useState(() => startingApp || (profileFor(sessionStorage.getItem('santa-ana.actor')) ? sessionStorage.getItem('santa-ana.actor') : 'direccion'));
  const [atPortal,setAtPortal]=useState(()=>!startingApp && !location.search && !location.hash);
  const [sessionPanel,showSession] = useState(() => new URLSearchParams(location.hash.slice(1)).has('join'));
  const actor = membership?.actor || localActor;
  const transport = useMemo(() => membership ? sharedTransport(membership.endpoint,membership) : localTransport,[membership]);
  const [world,setWorld] = useState(null);
  const [view,setView] = useState(()=>{
    const value=new URLSearchParams(location.search).get('vista');
    if (['gemelo','espacial','personal','gestion','capacidad'].includes(value)) return value;
    return /^\d+$/.test(value??'') ? Number(value) : 'inicio';
  });
  const [department,setDepartment]=useState(()=>new URLSearchParams(location.search).get('departamento')||'');
  const [kind,setKind]=useState(()=>new URLSearchParams(location.search).get('vista')==='capacidad'?
    new URLSearchParams(location.search).get('estado')||'total':'');
  const [pendingLocation,setPendingLocation]=useState(()=>new URLSearchParams(location.search).get('ubicacion') || '');
  const [monitorSource,setMonitorSource]=useState('');
  const [selection,setSelection] = useState('');
  const [spatialSheetClosed,setSpatialSheetClosed] = useState(false);
  function choose(key) {
    setSpatialSheetClosed(false);
    setSelection(key);
  }
  function closeRecord() {
    if (view==='gemelo') setSpatialSheetClosed(true);
    else choose('');
  }
  const [details,setDetails] = useState(null);
  const [tower,setTower] = useState('');
  const [floor,setFloor] = useState('');
  const [layer,setLayer] = useState('Ocupación');
  const [query,setQuery] = useState('');
  const [notice,announce] = useState(null);
  const [busy,setBusy] = useState(false);
  const [checkout,openCheckout]=useState(null);
  const [applications,showApps] = useState(false);
  const [resetDialog,showReset] = useState(false);
  const [sidebar,setSidebar] = useState(false);
  const [inviteFor,setInviteFor]=useState();
  const campus=useMemo(()=>world?spatialWorld(world):null,[world]);
  const spatialIndex=useMemo(()=>new Map(campus?.entities.map(item=>[item.key,item])??[]),[campus]);
  useEffect(() => {
    if (atPortal&&!membership) return;
    let current = true;
    const refresh = () => transport.world(actor).then(data => { if(current) setWorld(data); })
      .catch(error => { if(current) announce({ error:true,text:error.message }); });
    refresh();
    const unsubscribe = transport.subscribe(refresh);
    return () => { current=false;unsubscribe(); };
  },[actor,transport,atPortal,membership]);
  useEffect(() => {
    let current = true;
    if (selection) transport.entity(actor,selection).then(data => { if(current) setDetails(data); })
      .catch(() => { if(current) setDetails(null); });
    return () => { current=false; };
  },[actor,selection,world?.revision,transport]);
  useEffect(() => {
    const close = event => {
      if(event.defaultPrevented||event.key!=='Escape')return;
      if(checkout){if(!busy)openCheckout(null);}
      else if(resetDialog)showReset(false);
      else if(applications)showApps(false);
      else if(sessionPanel)showSession(false);
      else if(sidebar)setSidebar(false);
      else choose('');
    };
    window.addEventListener('keydown',close);
    return () => window.removeEventListener('keydown',close);
  },[checkout,busy,resetDialog,applications,sessionPanel,sidebar]);
  useEffect(()=>{
    if (!world||world.key!==actor||!pendingLocation) return;
    const candidate=spatialIndex.get(pendingLocation);
    if (view==='espacial'&&candidate?.type==='Camera') {
      setMonitorSource(candidate.key);
    } else if (candidate) {
      locate(candidate.key);
    }
    setPendingLocation('');
  },[world,actor,pendingLocation,view,spatialIndex]);

  function navigate(next, type='') {
    const target=new URL(location.href);
    target.searchParams.delete('ubicacion');
    target.searchParams.delete('estado');
    if(next==='capacidad'&&type)target.searchParams.set('estado',type);
    target.searchParams.delete('departamento');
    setDepartment('');
    if (next==='inicio') target.searchParams.delete('vista');
    else target.searchParams.set('vista',next);
    history.replaceState(null,'',target);
    setView(next);setQuery('');setKind(type);choose('');setSidebar(false);
    window.scrollTo(0,0);
  }
  function manage(name) {
    if (!Object.hasOwn(departments,name)||actor!=='direccion') return;
    navigate('gestion');
    const target=new URL(location.href);
    target.searchParams.set('departamento',name);
    history.replaceState(null,'',target);
    setDepartment(name);
  }
  function connect(value) {
    if (value) sessionStorage.setItem('santa-ana.membership',JSON.stringify(value));
    else sessionStorage.removeItem('santa-ana.membership');
    const target = new URL(location.href);
    target.hash='';
    target.searchParams.set('app',value?.actor || localActor);
    history.replaceState(null,'',target);
    setAtPortal(false);setWorld(null);setMembership(value);showSession(false);navigate('inicio');
  }
  function chooseApp(next, destination='inicio', locationKey='') {
    if (membership) { setInviteFor(next);showSession(true); return; }
    const target=new URL(location.href);
    target.searchParams.set('app',next);
    history.replaceState(null,'',target);
    sessionStorage.setItem('santa-ana.actor',next);
    if (next !== actor) {
      setActor(next);
      setWorld(null);
    }
    navigate(destination);
    setMonitorSource('');
    if (locationKey) {
      const route=new URL(location.href);
      route.searchParams.set('ubicacion',locationKey);
      history.replaceState(null,'',route);
      setPendingLocation(locationKey);
    }
    showApps(false);
    announce(null);
  }
  function locate(key, nextLayer) {
    if (!key) return;
    const path=spatialPath(spatialIndex,key);
    if (!spatialAnchor(spatialIndex,key)) return;
    setTower(path.find(item=>item.type==='Tower')?.key??'');
    setFloor(path.find(item=>item.type==='Floor')?.key??'');
    navigate('gemelo');choose(key);
    const route=new URL(location.href);
    route.searchParams.set('ubicacion',key);
    history.replaceState(null,'',route);
    if (nextLayer) setLayer(nextLayer);
  }
  async function act(item, action, option = null) {
    setBusy(true);
    announce(null);
    try {
      const confirmed=await transport.command(actor,{ id:crypto.randomUUID(), generation:world.generation, action:action.command,key:item.key,option });
      const latest=confirmed ?? await transport.world(actor);
      setWorld(latest);
      if (action.command === 'reset') { navigate('inicio');showReset(false); }
      const selectionName = action.alternatives?.find(item => item.key === option)?.name;
      const label = selectionName ? action.label + ' · ' + selectionName : action.label;
      announce({text:action.command === 'reset' ? 'Escenario restablecido' : 'Operación confirmada · ' + label});
      return latest;
    } catch(error) {
      announce({error:true,text:error.message});
      transport.world(actor).then(setWorld).catch(()=>{});
    } finally { setBusy(false); }
  }

  useEffect(()=>{
    const dialog=[...document.querySelectorAll('[role="dialog"][aria-modal="true"]')].at(-1);
    if(!dialog)return;
    const previous=document.activeElement;
    const focusable=()=>[...dialog.querySelectorAll('a[href],button:not(:disabled),input:not(:disabled),summary,select,textarea')].filter(el=>el.getClientRects().length);
    if(!dialog.contains(previous))focusable()[0]?.focus({preventScroll:true});
    const trap=event=>{
      if(event.key!=='Tab')return;
      const fields=focusable();
      const edge=event.shiftKey?fields[0]:fields.at(-1);
      if(!fields.includes(document.activeElement)||document.activeElement===edge){
        event.preventDefault();
        (event.shiftKey?fields.at(-1):fields[0])?.focus();
      }
    };
    document.addEventListener('keydown',trap);
    return ()=>{document.removeEventListener('keydown',trap);if(previous?.isConnected)previous.focus({preventScroll:true});};
  },[selection,checkout,applications,sessionPanel,resetDialog]);
  const session = sessionPanel && <SessionPanel {...{membership,transport,connect,inviteFor}} close={()=>showSession(false)} refresh={()=>transport.world(actor).then(setWorld)}/>;
  if (atPortal&&!membership) return <><AppPortal openSession={()=>showSession(true)}/>{session}</>;
  if (!world) return <main className="loading"><Activity size={26}/><h1>Clínica Santa Ana</h1><p>{notice?.text || 'Abriendo el escenario institucional…'}</p>
    <button className="outline" onClick={()=>showSession(true)}>Sesión compartida</button>{session}</main>;
  const role = world.role;
  const sections = views[role];
  const activeSection = typeof view === 'number' ? sections[view] : null;
  const [sectionName, sectionTypes] = activeSection || [];
  const selected = spatialIndex.get(selection);
  const spatialRelationships=selected&&view==='gemelo' ? relatedAt(spatialIndex,selection) : [];
  const linkedResources=spatialRelationships.filter(item=>item.type==='Episode').flatMap(({state})=>
    [state.team,state.kit,state.equipment].map(key=>spatialIndex.get(key)).filter(Boolean));
  const related=[...new Map([...spatialRelationships,...linkedResources].map(item=>[item.key,item])).values()]
    .filter(item=>!['Floor','Tower','SiteFeature'].includes(item.type) && !item.attributes.virtual);
  const q = query.trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'');
  const matches = (value) => value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').includes(q);
  const directory=role==='paciente'&&view===0;
  const beds=role==='admisiones'&&[0,'inicio'].includes(view)||role==='direccion'&&view==='capacidad';
  const rows = sectionTypes && !directory && !beds && !(role==='direccion'&&view===0&&!kind) ? world.entities.filter(item => item.type !== 'Scenario' && sectionTypes.includes(item.type) && matches(
    [item.attributes.name,item.attributes.specialty,item.state.status,recordMeta(item,world)].filter(Boolean).join(' ')))
    .sort((a,b)=>Number(Boolean(b.actions?.length))-Number(Boolean(a.actions?.length))) : [];
  const useBoard = ['limpieza','enfermeria','esterilizacion','mantenimiento','logistica','calidad'].includes(role) && view === 0;
  const dashboard = role === 'direccion' && (view==='inicio'||view===0&&!kind);
  const emergency=['urgencias','triaje','medicina-urgencias'].includes(role);
  const Icon = roleIcons[role] || Activity;
  const expansion = selected?.attributes.expansion;
  const selectedLocation = selected && spatialAnchor(spatialIndex,selected.key);
  const locationPath=selectedLocation ? spatialPath(spatialIndex,selected.key).filter(item=>['Room','Floor','Tower'].includes(item.type)).reverse() : [];
  const primaryNav=sections.slice(0,2);
  const mobileKeys={medico:[0,0],enfermeria:[0,0],direccion:[0,3],limpieza:[0,'gemelo']};
  const tabNames={admisiones:['Camas','Estancias'],intensivos:['Vigilancia'],anestesia:['Evaluación'],urgencias:['Llegadas','Boxes'],
    triaje:['Triaje','Cuidados'],'medicina-urgencias':['Atención','Órdenes'],mantenimiento:['Equipos','Órdenes'],calidad:['Inspección','Protocolos'],
    esterilizacion:['Salas','Material'],logistica:['Rutas','Servicios'],abastecimiento:['Stock','Reposición'],compras:['Pedidos','Proveedores'],finanzas:['Ingresos','Egresos'],medico:['Agenda','Pacientes'],recepcion:['Llegadas','Caja'],enfermeria:['Pacientes','Tareas'],
    laboratorio:['Muestras','Resultados'],imagenologia:['Órdenes','Equipos'],quirofano:['Agenda','Salas'],
    farmacia:['Recetas','Inventario'],limpieza:['Tareas','Mapa'],seguridad:['Monitoreo','Incidencias'],
    personal:['Directorio','Turnos'],direccion:['Indicadores','Alertas']};
  const mobileNav=role==='presentador' ? [] : primaryNav;
  const persona=role==='paciente'&&world.entities.find(item=>item.type==='Patient'&&item.key===actor);
  const profileStaff=role==='enfermeria'?world.entities.find(item=>item.key===world.staffKey):null;
  const avatar=actor==='paciente'?'ana-martinez':actor==='vega'?'elena-vega':profileStaff?.attributes?.portrait?.replace(/\.webp$/,'');
  const roleCaption={paciente:'Mi Santa Ana',medico:'Portal Médico',enfermeria:'Enfermería',limpieza:'Operaciones',
    mantenimiento:'Operaciones',logistica:'Operaciones',direccion:'HOC · Dirección'}[role]||world.label;
  const notifications=world.entities.some(item=>['Notification','Reminder'].includes(item.type)&&['nueva','programado'].includes(item.state.status));
  const listProps = { items:rows,world,open:choose,act,busy };
  const recordDetail = selected && !(view==='gemelo'&&spatialSheetClosed) && <div className={view==='gemelo'?'drawer-backdrop spatial-detail':'drawer-backdrop'} onClick={event => {if(event.target === event.currentTarget) closeRecord();}}>
      <aside key={selection} className="drawer" role="dialog" aria-modal={view!=='gemelo'} aria-label="Detalle">
        <button className="outline" onClick={closeRecord}><ArrowLeft size={16}/> Cerrar ficha</button>
        <span className="eyebrow">{selected.type === 'ProfessionalReference' || selected.type === 'Professional' ? 'Perfil de demostración' : types[selected.type] || selected.type}</span><h2>{selected.attributes.name}</h2><Status value={selected.state.status}/>
        {selected.type==='Patient'&&selected.key==='paciente'&&<img className="record-portrait" src={import.meta.env.BASE_URL+'media/ana-martinez.webp'} alt="Retrato ficticio de Ana Martínez"/>}
        {['Professional','ProfessionalReference'].includes(selected.type)&&['vega','prof-vega'].includes(selected.attributes.world||selected.key)&&
          <img className="record-portrait" src={import.meta.env.BASE_URL+'media/elena-vega.webp'} alt="Retrato ficticio de Elena Vega"/>}
        <p>{recordMeta(selected,world) || selected.attributes.summary}</p>
        {role==='paciente'&&selected.type==='Patient'&&<><button className="outline" onClick={()=>navigate(3)}><ClipboardCheck size={16}/> Mis documentos</button>
          <button className="outline" onClick={()=>setSidebar(!sidebar)}><Menu size={16}/> Navegación y sesión</button></>}
        {selected.attributes.patientName&&role!=='paciente'&&!selected.attributes.name.includes(selected.attributes.patientName)&&<p><strong>{selected.attributes.patientName}</strong></p>}
        {selected.attributes.emergency&&<p className="chip alert">Urgente · {selected.attributes.priority||'Emergencias'}</p>}
        {selected.type==='EmergencyVisit'&&<p>{[selected.attributes.channel,selected.state.priority,spatialIndex.get(selected.state.box)?.attributes.name].filter(Boolean).join(' · ')}</p>}
        {selected.type==='CleaningTask'&&<p>{locationPath.map(i=>i.attributes.name).join(' · ')}</p>}
        {!(role==='paciente'&&selected.type==='Appointment')&&<Actions item={selected} act={act} busy={busy}/>}
        {role==='paciente'&&selected.type==='ProfessionalReference'&&<section className="panel booking-times"><h3>Fechas y horarios disponibles</h3>
          <p>{officeLabel(spatialIndex,selected.attributes.parent)}</p>
          {!availableSlots(world.entities,selected.attributes.world).length&&<p>Sin horarios disponibles.</p>}
          {availableSlots(world.entities,selected.attributes.world).map(item=>
            <button className="work-link" key={item.key} onClick={()=>openCheckout({doctor:selected.key,slot:item.key})}>
              <CalendarDays size={16}/>{item.attributes.date||'2026-12-02'} · {item.attributes.time||'09:30'}<ChevronRight size={16}/>
            </button>)}</section>}
        {role==='paciente'&&selected.type==='Appointment'&&selected.state.status==='reservada'&&<button className="outline"
          onClick={()=>openCheckout({appointment:selected.key,doctor:'prof-'+selected.attributes.doctor,slot:selected.attributes.slot})}><CalendarDays size={16}/> Revisar y pagar</button>}
        {role==='paciente'&&selected.state.code&&(!['Appointment','Episode'].includes(selected.type)||['pagada','confirmado','programado','confirmada'].includes(selected.state.status))&&<QrCode code={selected.state.code} title={{Prescription:'Código QR de retiro',VisitGrant:'Código QR de visita'}[selected.type] || 'Código QR de llegada'}/>}
        <CareLinks world={world} item={selected} open={choose}/>
        {role==='paciente'&&selected.type==='Appointment'&&selected.actions.length>0&&
          <details className="appointment-options"><summary>Gestionar cita</summary><Actions item={selected} act={act} busy={busy}/></details>}
        {selected.state.payment==='rechazado'&&<p>El intento simulado fue rechazado. Puedes volver a pagar.</p>}
        {role === 'paciente' && ['Appointment','ProfessionalReference'].includes(selected.type) && <>
          <h3>Orientación al consultorio</h3><p>{officeLabel(spatialIndex,selected.attributes.office||selected.attributes.parent)}</p>
          <button className="outline" onClick={() => locate(selected.attributes.parent || selected.attributes.office || 'consulta')}><MapPin size={16}/> Ver consultorio digital</button>
        </>}
        {['direccion','seguridad'].includes(role) && (
          selected.type==='Camera'||spatialIndex.get(selected.attributes.source)?.type==='Camera'
        )&&<button className="outline" onClick={()=>{
          setMonitorSource(selected.type==='Camera'?selected.key:selected.attributes.source);
          navigate('espacial');
        }}><Radio size={16}/> Ver captura y cobertura</button>}
        {selectedLocation && view!=='gemelo' && !(role==='paciente'&&['Appointment','ProfessionalReference'].includes(selected.type)) && <button className="outline" onClick={() => locate(selected.key)}>
          <MapPin size={16}/> Ubicar en el gemelo</button>}
        {role === 'direccion' && ['Bed','OperatingRoom','Equipment','Camera','Sensor'].includes(selected.type) &&
          <button className="outline" onClick={() => manage(({Bed:'admisiones',OperatingRoom:'quirofano',Equipment:'mantenimiento'})[selected.type] || 'seguridad')}>
            Consultar gestión responsable <ArrowUpRight size={15}/></button>}
        {selected.attributes.access && <p>Acceso: {selected.attributes.access}</p>}
        {selected.type === 'Tower' && <p>{selected.attributes.levels} plantas sobre rasante · {selected.attributes.basements} sótanos</p>}
        {selected.attributes.plotAreaM2 && <p>Terreno: {selected.attributes.plotAreaM2.toLocaleString('es-EC')} m² · Construcción registrada: {selected.attributes.registeredBuiltAreaM2.toLocaleString('es-EC')} m²</p>}
        {expansion && <><h3>Programa de ampliación</h3>
          <p>{number(expansion.builtAreaM2)} m² de construcción · {expansion.consultorios} consultorios · {expansion.habitaciones} habitaciones · {expansion.cuidadosIntermedios} espacios de cuidados intermedios</p>
          <p>{expansion.ascensores} ascensores · {expansion.parqueaderos} plazas automatizadas · {expansion.cargadoresVE} cargadores eléctricos · {number(expansion.areasVerdesM2)} m² de áreas verdes</p></>}
        {selected.attributes.documentedAreaM2 && <p>Superficie documentada: {number(selected.attributes.documentedAreaM2)} m².</p>}
        {selected.attributes.representative && <p>Distribución interior representativa.</p>}
        {selected.attributes.summary && <p>{selected.attributes.summary}</p>}
        {selected.type==='Episode' && selected.attributes.arrival && <p>Ingreso el {selected.attributes.date} a las {selected.attributes.arrival}. {selected.attributes.documents}.</p>}
        {selected.attributes.instructions && <p>{selected.attributes.instructions}</p>}
        {selected.type==='Episode' && role==='medico' && <section>
          <h3>Evolución en cuidados intensivos</h3>
          {world.entities.filter(item=>item.type==='CareRecord' && item.attributes.subject===selected.key && item.attributes.department==='intensivos').map(item=>{
            const pulse=item.attributes.evidence?.find(([metric])=>metric==='pulso')?.[1];
            return <div key={item.key}><button className="record-link" onClick={()=>choose(item.key)}>{item.attributes.name}</button>
              {pulse && <><span>{pulse} lpm · </span><meter min="40" max="130" value={pulse} aria-label="Pulso simulado"/></>}
            </div>;
          })}
        </section>}
        {selected.attributes.image==='eco-sintetica.png' && <figure className="diagnostic-evidence">
          <img src={import.meta.env.BASE_URL+'media/eco-sintetica.png'} alt="Ecografía generada con geometría y textura sintéticas"/>
          <figcaption>Ilustración del estudio de demostración</figcaption>
        </figure>}
        {selected.attributes.evidence && <section className="panel">
          <h3>{selected.type==='Invoice'?'Detalle de la liquidación':selected.type==='CareRecord'?'Registro sintético':'Informe sintético'}</h3>
          <dl>{selected.attributes.evidence.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          <small>Documento de demostración sin uso clínico.</small>
        </section>}
        {selected.type==='Staff'&&<StaffProfile key={selected.key} staff={selected} {...{world,details,locate}} open={choose}/>}
        {view==='gemelo' && selected.type!=='Staff' && <SpatialContext item={selected} {...{world,related}} path={locationPath} open={choose}/>}
        {selected.type!=='Staff'&&details?.entity.key === selected.key && <><h3>Información relacionada</h3>
          {details.relations.length ? details.relations.map(edge => <button className="relation" key={edge.type+edge.target} onClick={() => choose(edge.target)}>
            {spatialIndex.get(edge.target)?.attributes.name || edge.target}<ChevronRight size={14}/></button>)
            : <p className="empty">Sin relaciones visibles para este perfil.</p>}
          <details><summary>Historial de operaciones</summary>{details.events.length ? <div className="timeline">{details.events.map(event => <div key={event.id}>
            <strong>{event.type.replace(/^healthcare\./,'').replaceAll('_',' ')}</strong><small>{event.source} · {new Date(event.occurred_at).toLocaleTimeString('es-EC',{hour:'2-digit',minute:'2-digit'})}</small>
          </div>)}</div> : <p className="empty">Registro inicial del escenario.</p>}</details></>}
      </aside></div>;
  return <div className={'layout role-'+role} data-view={view}>
    <aside className={'sidebar ' + (sidebar ? 'open' : '')}>
      {membership?<button className="brand" onClick={()=>navigate('inicio')}><Mark size={30}/><span>Clínica Santa Ana<small>Entity Healthcare</small></span></button>:
        <a className="brand" href={appHref()} aria-label="Portal Santa Ana"><Mark size={34}/><span>Clínica<br/>Santa Ana<small>Entity Healthcare</small></span></a>}
      {!membership && <button className="switch-button" onClick={() => showApps(true)}><Grid2X2 size={17}/> Cambiar aplicación <ChevronRight size={15}/></button>}
      <button className="switch-button" onClick={()=>{setInviteFor(undefined);showSession(true);}}>Sesión compartida <ChevronRight size={15}/></button>
      <div className="workspace-name"><Icon size={17}/>{world.label}</div>
      <nav className="nav-group" aria-label="Navegación de la aplicación">
        {role!=='presentador' && <button className={view==='inicio'?'nav-active':''} aria-current={view==='inicio'?'page':undefined} onClick={()=>navigate('inicio')}><House size={16}/> Inicio</button>}
        {sections.map(([label],index)=>{
          const NavIcon=sectionIcon(label);
          return <button className={view===index?'nav-active':''} aria-current={view===index?'page':undefined} key={label} onClick={()=>navigate(index)}><NavIcon size={16}/>{role==='direccion'&&index===0?'Indicadores':label}</button>;
        })}
        {!membership&&role==='recepcion'&&<a className="cross-app-link" href={appHref('admisiones')}><BedDouble size={16}/> Admisiones y estancias</a>}
        {!membership&&role==='admisiones'&&<a className="cross-app-link" href={appHref('recepcion')}><CalendarDays size={16}/> Recepción y llegadas</a>}
        {role==='direccion'&&<button className={view==='capacidad'?'nav-active':''} onClick={()=>navigate('capacidad')}><BedDouble size={16}/> Mapa de camas</button>}
        {role==='direccion' && <button className={view==='personal'?'nav-active':''} onClick={()=>navigate('personal')}><Users size={16}/> Personal hospitalario</button>}
        {role!=='presentador' && <button className={view==='gemelo'?'nav-active':''} aria-current={view==='gemelo'?'page':undefined} onClick={()=>navigate('gemelo')}><Building2 size={16}/> Gemelo digital</button>}
        {['direccion','seguridad'].includes(role) && <button className={view === 'espacial' ? 'nav-active' : ''} onClick={() => navigate('espacial')}><Radio size={16}/> Spatial Intelligence</button>}
      </nav>
      {role==='direccion' && <div className="hospital-nav">
        {hospitalNav.map(([name,Icon,keys])=><details key={name}><summary><Icon size={16}/>{name}<ChevronRight size={13}/></summary>
          {[...new Set(keys.map(departmentKey))].map(key=><button key={key} onClick={()=>manage(key)}>{departments[key]?.[0]}</button>)}
        </details>)}
      </div>}
      <div className="sidebar-bottom"><span><i/> {membership ? world.connected ? 'Sincronización activa' : 'Desconectado · lectura de última versión' : 'Ensayo local'}</span><small>{role === 'medico' ? 'Mundo profesional · ' + world.space : 'Mundo institucional · Santa Ana'}</small></div>
    </aside>
    <main className={'main main-'+role}>
      <div className="topbar"><button className="mobile-menu" aria-label="Abrir menú" onClick={() => setSidebar(!sidebar)}><Menu size={21}/></button>
        <span className="desktop-context">Clínica Santa Ana</span><ChevronRight className="desktop-context" size={14}/><span className="mobile-identity"><Mark/><span><strong>Clínica<br/>Santa Ana</strong><small>{roleCaption}</small></span></span><span className="desktop-context">{role==='direccion'&&view===0?'Indicadores':sectionName || (view === 'gemelo' ? 'Gemelo digital' : view==='espacial'?'Spatial Intelligence':view==='personal'?'Personal':view==='capacidad'?'Mapa de camas':'Inicio')}</span>
        {['paciente','medico','enfermeria','limpieza','direccion'].includes(role)&&
          <button className="header-icon notifications" aria-label={role==='paciente'?'Recordatorios':'Avisos'}
            onClick={()=>role==='direccion'?navigate(3,'Incident'):role==='paciente'?navigate(1,'Notification'):role==='medico'?navigate(0,'Notification'):navigate(0)}>
            <Bell size={19}/>{notifications&&<i/>}</button>}
        {avatar&&<button className="header-avatar" aria-label={actor==='paciente'?'Perfil de Ana Martínez':actor==='vega'?'Mi práctica':'Personal del turno'}
          onClick={()=>role==='paciente'?(persona?choose(persona.key):navigate(3)):role==='medico'?navigate(1):profileStaff&&choose(profileStaff.key)}>
          <img src={import.meta.env.BASE_URL+'media/'+avatar+'.webp'} alt=""/>
        </button>}
        <button className="mobile-switch" aria-label={membership?'Sesión compartida':'Cambiar aplicación'} onClick={() => membership ? showSession(true) : showApps(true)}><Grid2X2 size={20}/></button>
        <span className="demo-label">Datos simulados</span></div>
      <div className="heading"><div><span className="eyebrow"><i/>{role === 'medico' ? 'PRÁCTICA PROFESIONAL' : world.group.toUpperCase()}</span>
        <h1>{world.label}</h1><p>{roleCopy[role]}</p></div>
        {role==='direccion' && (!membership||membership.host) && <div className="heading-tools">
          <button className="outline" onClick={()=>showReset(true)}>Restablecer ensayo</button>
        </div>}</div>
      {notice && <div className={'notice ' + (notice.error ? 'error' : 'success')} role={notice.error ? 'alert' : 'status'}>{notice.text}</div>}
      {dashboard && <Dashboard indicators={view===0} {...{world,navigate,locate,manage}} open={choose}/>}
      {role==='direccion'&&view==='gestion'&&Object.hasOwn(departments,department)&&<Department key={department}
        data={departmentData(world,department)} open={choose} locate={locate} back={()=>navigate('inicio')}/>}
      {(role==='direccion'&&view==='personal'||role==='personal'&&['inicio',0].includes(view)) && <PersonnelHome world={world} open={choose}/>}
      {view==='inicio'&&emergency&&<EmergencyHome {...{world,navigate,locate,chooseApp}} shared={Boolean(membership)} open={choose}
        actions={item=><Actions {...{item,act,busy}}/>}/>}
      {view==='inicio' && !emergency && !beds && !['direccion','presentador','seguridad','personal'].includes(role) && <WorkspaceHome {...{world,navigate,locate,chooseApp}} shared={Boolean(membership)} open={choose}/>}
      {role === 'finanzas' && view === 0 && <FinanceSummary world={world}/>}
      {view === 'gemelo' && <div className={'spatial-layout'+(recordDetail?' with-context':'')}>
        <Campus world={campus} locate={locate} selection={selection} choose={choose} {...{tower,setTower,floor,setFloor,layer,setLayer}}/>
        {recordDetail}
      </div>}
      {(view==='espacial'||role==='seguridad'&&['inicio',0].includes(view)) &&
        <SecurityMonitor key={monitorSource||actor} initialKey={monitorSource} world={world} renderMap={props=><Campus {...props}/>}
          actions={item=><Actions {...{item,act,busy}}/>} open={choose}/>}
      {role==='presentador' && <Presentation shared={Boolean(membership)} canReset={!membership||membership.host} openApp={chooseApp} world={world} clock={world.clock} control={async(action,body)=>{
        const result=await transport.control(action,body);
        setWorld(await transport.world(actor));
        return result;
      }}/>}
      {world.clock&&role==='presentador'&&<p className="demo-label">Reloj del ensayo · {world.clock.at.slice(0,16).replace('T',' ')}</p>}
      {role==='quirofano'&&view===0&&<SurgeryCalendar world={world} open={choose}/>}
      {directory&&<Specialists {...listProps} index={spatialIndex} checkout={openCheckout}/>}
      {beds&&<BedCapacity key={actor+':'+view} index={spatialIndex} entities={world.entities} initial={kind} locate={locate}
        renderBeds={items=><RecordCollection key={items[0]?.attributes.parent} items={items} filter="" query="" sectionKey="camas"
          render={group=><div className="tile-grid">{group.map(item=><Tile key={item.key} {...listProps} item={item}/>)}</div>}/>}/>}
      {activeSection && !dashboard && !directory && !beds && role!=='presentador' && !(view===0&&['seguridad','personal'].includes(role)) && <section className="panel records">
        <header><div><h2>{sectionName}</h2><small>{rows.length} {rows.length === 1 ? 'registro' : 'registros'}</small></div>
          <label className="search"><Search size={16}/><input value={query} onChange={e => setQuery(e.target.value)}
            aria-label="Buscar registros" placeholder="Buscar registros"/></label></header>
        {rows.length===0 ? <p className="empty">No hay elementos que coincidan con la búsqueda.</p>
          : <RecordCollection key={actor+':'+view+':'+q} items={rows} onFilter={setKind} filter={kind} query={q} sectionKey={sectionName}
              render={items=>useBoard ? <TaskBoard {...listProps} items={items}/>
                : role==='quirofano' && view===0 ? <SurgeryAgenda items={items} render={group=><Table {...listProps} items={group}/>}/>
                : role==='paciente'||role==='quirofano'&&view===1 ? <div className="tile-grid">{items.map(item=><Tile key={item.key} {...listProps} item={item}/>)}</div>
                : <Table {...listProps} items={items}/>}/>}
      </section>}
    </main>
    <nav className="mobile-tabs" aria-label="Accesos desde el teléfono">
      <button aria-current={view==='inicio'?'page':undefined} onClick={()=>navigate('inicio')}><House size={20}/> Inicio</button>
      {role==='paciente'&&<><button aria-current={view===1?'page':undefined} onClick={()=>navigate(1)}><CalendarDays size={20}/> Citas</button><button aria-current={[2,3].includes(view)?'page':undefined} onClick={()=>navigate(2)}><Heart size={20}/> Mi salud</button></>}
      {role!=='paciente'&&mobileNav.map(([name],index)=>{
        const TabIcon=sectionIcon(name);
        const destination=mobileKeys[role]?.[index]??index;
        const filter=role==='medico'&&index===1?'Episode':role==='enfermeria'&&index===0?'Admission':'';
        const selectedTab=destination===view&&(!['medico','enfermeria'].includes(role)||kind===filter);
        return <button key={name} aria-current={selectedTab?'page':undefined} onClick={()=>navigate(destination,role==='direccion'&&index===1?'Incident':filter)}><TabIcon size={20}/>{tabNames[role]?.[index]||name}</button>;
      })}
      {!['presentador','paciente','medico','enfermeria','limpieza','direccion'].includes(role) && <button aria-current={view==='gemelo'?'page':undefined} onClick={()=>navigate('gemelo')}><MapPin size={20}/> Campus</button>}
      <button aria-expanded={sidebar} onClick={()=>role==='paciente'&&persona?choose(persona.key):setSidebar(!sidebar)}>{role==='paciente'?<UserRound size={20}/>:<Menu size={20}/>} {role==='paciente'?'Perfil':'Más'}</button>
    </nav>
    {session}
    {applications && <AppMenu current={actor} choose={chooseApp} close={() => showApps(false)}/>}
    {view!=='gemelo' && recordDetail}
    {checkout&&<Checkout value={checkout} {...{world,busy,notice,locate}} close={()=>openCheckout(null)} open={choose}
      pay={(item,method)=>act(item,{command:'pagar',label:'Simular pago'},method)}
      book={async(slot,method)=>{
        if (!slot) return;
        const latest=await act(slot,{command:'reservar',label:'Reservar cita'});
        const appointment=latest?.entities.find(item=>item.type==='Appointment'&&item.attributes.slot===slot.key&&item.state.status==='reservada');
        if (appointment) {
          openCheckout({...checkout,appointment:appointment.key});
          await act(appointment,{command:'pagar',label:'Simular pago'},method);
        }
      }}/>}
    {resetDialog && <div className="modal-backdrop"><section className="reset-dialog panel" role="dialog" aria-modal="true" aria-label="Restablecer escenario">
      <h2>Restablecer escenario</h2><p>Se cargarán de nuevo los datos ficticios iniciales de esta demostración en el navegador.</p>
      <div><button className="outline" onClick={() => showReset(false)}>Cancelar</button>
        <button className="primary" disabled={busy} onClick={() => act(world.entities.find(item => item.key==='demo'),{command:'reset',label:'Restablecer ensayo'})}>Confirmar restablecimiento</button></div></section></div>}
  </div>;
}
export default App;
