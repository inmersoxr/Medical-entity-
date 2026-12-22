import QRCode from 'qrcode';
import React, { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Activity, ArrowLeft, ArrowUpRight, BedDouble, Building2, CalendarDays, ChevronRight, CircleDot,
  ClipboardCheck, Cross, Grid2X2, Layers, MapPin, Menu, Package, Radio, Search, Shield, Stethoscope, Users } from 'lucide-react';
import { localTransport } from './model/transport.js';
import { sharedTransport } from './model/shared-transport.js';
import { activeMembership, startingApp, SessionPanel, Presentation } from './Session.jsx';
import { profiles, spatialTypes, views } from './model/profiles.js';
import { layers } from './layers.js';
import './style.css';

const Twin = lazy(() => import('./Twin.jsx').then(module => ({ default:module.Twin })));
const types = {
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
  ClinicalDocument:'Informe clínico', VisitGrant:'Autorización de visita', Staff:'Personal', Supplier:'Proveedor', ServiceRequest:'Servicio interno', Protocol:'Protocolo', Inspection:'Inspección', Patient:'Paciente'
};
const roleCopy = {
  direccion:'Ocupación, actividad asistencial y recursos del campus', paciente:'Encuentra a tu especialista y sigue tu atención',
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
const roleIcons = { direccion:Activity, paciente:Cross, medico:Stethoscope, recepcion:CalendarDays, admisiones:BedDouble,
  enfermeria:Users, quirofano:Activity, esterilizacion:Shield, laboratorio:ClipboardCheck, imagenologia:Radio,
  farmacia:Package, limpieza:ClipboardCheck, mantenimiento:Layers, abastecimiento:Package, compras:Package, personal:Users,
  finanzas:Activity, seguridad:Shield, logistica:Package, calidad:ClipboardCheck };
const categories = [...new Set(Object.values(profiles).map(profile => profile.group))];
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
  return <div><h3>{title}</h3>{image&&<img src={image} alt={title}/>}<p><code>{code}</code></p></div>;
}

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
  return <article className="tile" data-entity={item.key}>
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
  return <form onSubmit={event=>{event.preventDefault();act(item,action,value.trim());}}>
    <label>{action.input.label} <input required maxLength={500} value={value} onChange={event=>setValue(event.target.value)}/></label>
    {action.input.camera&&globalThis.BarcodeDetector&&<button type="button" className="outline" onClick={()=>setScanning(!scanning)}>{scanning?'Detener cámara':'Escanear QR'}</button>}
    <button className="action" disabled={busy}>{action.label}</button>
    {mediaError&&<p role="alert">{mediaError}</p>}
  </form>;
}

function Actions({ item, act, busy }) {
  if (!item.actions?.length) return null;
  return <div className="action-list">{item.actions.flatMap(action => action.alternatives ? action.alternatives.map(alt =>
    <button key={action.command + alt.key} className={alt.available ? 'action' : 'action unavailable'} disabled={busy || !alt.available}
      onClick={() => act(item,action,alt.key)}>{alt.available ? action.label + ' · ' : ''}{alt.name}{!alt.available && ' · ' + alt.status}</button>)
    : action.input ? <ActionInput key={action.command} {...{item,action,act,busy}}/>
    : <button className="action" key={action.command} disabled={busy} onClick={() => act(item,action)}>{action.label}</button>)}</div>;
}
function Table({ items, world, open, act, busy }) {
  return <div className="table-wrap"><table><thead><tr><th>Registro</th><th>Detalle</th><th>Estado</th><th>Operación</th></tr></thead>
    <tbody>{items.map(item => <tr key={item.key} data-entity={item.key}>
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
function Specialists({ items, world, open, act, busy }) {
  const professionals = items.filter(item => item.type === 'ProfessionalReference').slice(0,12);
  return <div className="doctor-grid">{professionals.map(item => <article className="doctor-card" key={item.key} data-entity={item.key}>
    <div className="doctor-icon"><Stethoscope size={25}/></div>
    <span className="tile-type">Perfil de demostración</span>
    <button className="record-link" onClick={() => open(item.key)}>{item.attributes.name}<ArrowUpRight size={16}/></button>
    <p>{item.attributes.specialty} · Consultorios, Torre I</p>
    <h3>Próximos horarios</h3>
    {world.entities.filter(slot => slot.type === 'Slot' && slot.attributes.doctor === item.attributes.world).map(slot =>
      <div className="slot-line" key={slot.key} data-entity={slot.key}><span>{slot.attributes.time || '09:30'}</span>
        {slot.actions.length ? <Actions item={slot} act={act} busy={busy}/> : <Status value={slot.state.status}/>}</div>)}
  </article>)}</div>;
}
function Dashboard({ world, chooseApp, navigate, open }) {
  const [days,setDays]=useState(7);
  const period=world.periods?.[days];
  const signedIn=Boolean(activeMembership());
  const data = type => world.entities.filter(e => e.type === type);
  const beds = data('Bed');
  const rooms = data('OperatingRoom');
  const appointments = data('Appointment');
  const active = [...data('Incident'),...data('AccessIncident')].filter(e => e.state.status !== 'resuelto');
  const metrics = [
    [BedDouble,'Camas disponibles',beds.filter(e => e.state.status === 'disponible').length + ' / ' + beds.length,'admisiones'],
    [CalendarDays,'Citas en agenda',appointments.length,'recepcion'],
    [Activity,'Quirófanos disponibles',rooms.filter(e => e.state.status === 'disponible').length + ' / ' + rooms.length,'quirofano'],
    [Shield,'Incidencias abiertas',active.length,'seguridad']
  ];
  return <>
    <div className="stats">{metrics.map(([Icon,label,value,app]) =>
      <button key={app} onClick={() => signedIn ? navigate('gemelo') : chooseApp(app)}><span><Icon size={19}/>{label}<ArrowUpRight size={14}/></span><strong>{value}</strong></button>)}</div>
    <div className="operation-banner">
      <div><span className="tag"><CircleDot size={13}/> Modelo institucional activo</span><h2>Campus y operaciones</h2>
        <p>Explora las cuatro torres y consulta el estado de camas, quirófanos y equipos en cada planta.</p>
        <button className="primary" onClick={() => navigate('gemelo')}><Building2 size={17}/> Abrir gemelo digital</button></div>
      <div className="building-glyph" aria-hidden="true"><i/><i/><i/><i/></div>
    </div>
    {period && <div className="overview-grid"><section className="panel activity">
      <header><h2>Actividad por período</h2><label>Período <select value={days} onChange={event=>setDays(Number(event.target.value))}>
        {[['Hoy',1],['Semana',7],['Mes',30],['Año',365]].map(([name,days])=><option key={days} value={days}>{name}</option>)}
      </select></label></header>
      {[
        ['Pacientes atendidos',period.patients,'recepcion'],['Consultas',period.visits,'recepcion'],
        ['Estudios publicados',period.studies,'laboratorio'],['Cirugías completadas',period.surgeries,'quirofano'],
        ['Ingresos y altas',period.admissions+' / '+period.discharges,'admisiones'],
        ['Uso de sala registrado',period.theaterMinutes+' min','quirofano'],
        ['Espera media registrada',period.wait===null?'Sin registros':period.wait+' min','recepcion'],
        ['Saldo del período',cash(period.revenue),'finanzas']
      ].map(([label,value,actor])=><button key={label} onClick={()=>signedIn?navigate('gemelo'):chooseApp(actor)}><strong>{label}</strong><small>{value}</small></button>)}
    </section><section className="panel activity">
      <header><h2>Demanda por especialidad</h2></header>
      {period.specialties.map(([name,total])=><div key={name}><strong>{name}</strong><small>{total} consultas</small></div>)}
      <header><h2>Cirugías programadas</h2></header>
      {data('SurgerySchedule').filter(item=>item.state.status==='programada').slice(0,5).map(item=>
        <button key={item.key} onClick={()=>open(item.key)}><strong>{item.attributes.name}</strong><small>{item.attributes.date}</small></button>)}
    </section></div>}
    <div className="overview-grid">
      <section className="panel activity"><header><h2>Circuitos institucionales</h2></header>
        {[['Atención clínica','Reserva, consulta y receta','paciente'],['Hospitalización','Camas, rondas y alta','admisiones'],
          ['Bloque quirúrgico','Programación, preparación y liberación','quirofano'],['Abastecimiento','Consumo, compra y entrega','abastecimiento']]
          .map(([name,detail,app]) => <button key={app} onClick={() => chooseApp(app)}><strong>{name}</strong><small>{detail}</small><ChevronRight size={16}/></button>)}</section>
      <section className="panel activity"><header><h2>Actividad del modelo</h2><small>Revisión {world.revision}</small></header>
        {world.activity.length ? world.activity.map(event => <div key={event.id}><strong>{world.entities.find(e => e.key === event.subject)?.attributes.name || 'Institución'}</strong>
          <small>{event.type.replace(/^healthcare\./,'').replaceAll('_',' ')} · {event.source}</small></div>)
          : <p className="empty">Las operaciones confirmadas aparecerán aquí.</p>}</section>
    </div>
  </>;
}
function FinanceSummary({ world }) {
  const ledger = world.entities.filter(e => e.type === 'LedgerEntry');
  const total = kind => ledger.filter(e => e.attributes.classification === kind).reduce((sum,e) => sum+e.attributes.amount,0);
  return <div className="stats finance-stats">
    {[['Ingresos',cash(total('ingreso'))],['Egresos',cash(total('egreso'))],['Saldo simulado',cash(total('ingreso')-total('egreso'))]]
      .map(([label,value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}
  </div>;
}
function Campus({ world, locate, selection, choose, tower, setTower, floor, setFloor, layer, setLayer }) {
  const [separate,setSeparate] = useState(false);
  const [aerial,setAerial] = useState(false);
  return <section className="panel twin-panel">
    <header><div><h2>Gemelo digital</h2><small>Cuenca · Cuatro torres · Implantación referencial</small></div><button className="outline" aria-pressed={aerial} onClick={() => setAerial(!aerial)}>{aerial ? 'Vista en perspectiva' : 'Vista aérea'}</button></header>
    <div className="filters">
      <label>Torre<select aria-label="Torre" value={tower} onChange={event => {setTower(event.target.value);setFloor('');}}>
        <option value="">Campus completo</option>{world.entities.filter(e => e.type === 'Tower').map(e => <option key={e.key} value={e.key}>{e.attributes.name}</option>)}</select></label>
      <label>Piso<select aria-label="Piso" value={floor} disabled={!tower} onChange={event => setFloor(event.target.value)}>
        <option value="">Todos los pisos</option>{world.entities.filter(e => e.type === 'Floor' && e.attributes.parent === tower).sort((a,b) => b.attributes.elevation - a.attributes.elevation).map(e => <option key={e.key} value={e.key}>{e.attributes.name}</option>)}</select></label>
      <label>Capa<select aria-label="Capa" value={layer} onChange={e => setLayer(e.target.value)}>
        {Object.keys(layers).map(name => <option key={name}>{name}</option>)}</select></label>
      <label className="check"><input type="checkbox" checked={separate} onChange={event => {setSeparate(event.target.checked);setFloor('');}}/>Separar niveles</label>
    </div>
    <Suspense fallback={<div className="canvas"><p className="empty">Cargando visor…</p></div>}>
      <Twin world={world} selected={selection} select={key => {
        const item = world.entities.find(e => e.key === key);
        if (item?.type === 'Tower') { setTower(key); setFloor(''); }
        if (item?.type === 'Floor') { setTower(item.attributes.parent); setFloor(key); }
        choose(key);
      }} tower={tower} floor={floor} layer={layer} separate={separate} aerial={aerial}/>
    </Suspense>
    <footer><span><MapPin size={15}/> Campus Santa Ana{aerial && ' · Norte arriba'}</span>
      <select aria-label="Localizar entidad" value={selection} onChange={e => { if(e.target.value) locate(e.target.value); }}>
        <option value="">Localizar entidad</option>{world.entities.filter(e => spatialTypes.includes(e.type)).map(e => <option key={e.key} value={e.key}>{e.attributes.name}</option>)}</select></footer>
  </section>;
}
function Spatial({ world, locate, act, busy, chooseApp }) {
  const [cameraKey,setCamera] = useState('camara');
  const cameras = world.entities.filter(e => e.type === 'Camera' || e.type === 'Sensor');
  const camera = cameras.find(e => e.key === cameraKey) ?? cameras[0];
  const latest = world.entities.findLast(e => e.type === 'Observation' && e.attributes.source === camera?.key);
  const pose = camera?.attributes.pose;
  const count = latest?.attributes.count ?? camera?.attributes.baseline ?? 8;
  const flow = latest?.attributes.flow ?? 4;
  return <section className="panel spatial-panel"><header><div><h2>Centro espacial</h2><small>Cobertura y aforo · Datos simulados</small></div>
    <select aria-label="Fuente espacial" value={camera?.key || ''} onChange={e => setCamera(e.target.value)}>{cameras.map(e => <option value={e.key} key={e.key}>{e.attributes.name}</option>)}</select></header>
    <div className="camera"><div className="camera-room">{Array.from({ length:6 },(_,i) => <i key={i}/>)}</div>
      <div className="hotspot" style={{ opacity:count>18?.84:.27 }}/><div className="flow"/>
      {Array.from({ length:count },(_,i) => <i className="person" key={i} aria-hidden="true" style={{left:(12+i*23%73)+'%',top:(18+i*31%65)+'%',animationDelay:(-i*.31)+'s'}}/>)}
      <div className="feed"><span>● SIMULACIÓN · {camera?.attributes.name}</span><strong>{count} personas</strong></div>
    </div>
    <div className="spatial-metrics"><div><small>Aforo calculado</small><strong>{count}</strong></div><div><small>Flujo por intervalo</small><strong>{flow}</strong></div>
      <div><small>Campo de visión</small><strong>{pose?.fov ?? 65}°</strong></div><div><small>Orientación / cobertura</small><strong>{pose?.yaw ?? 40}° · {pose?.range ?? 8} m</strong></div></div>
    <footer>{pose?.position && <small>Posición local: {pose.position.join(' · ')} m</small>}
      {camera && <><button className="outline" onClick={() => locate(camera.key,'Cámaras y sensores')}><MapPin size={16}/> Localizar fuente</button>
      <Actions item={camera} act={act} busy={busy}/></>}
      {world.role === 'direccion' && <button className="outline" onClick={() => chooseApp('seguridad')}>Coordinar seguridad</button>}</footer>
  </section>;
}
function AppMenu({ current, choose, close }) {
  return <div className="modal-backdrop" onClick={event => {if(event.target === event.currentTarget) close();}}><section className="switcher" role="dialog" aria-modal="true" aria-label="Aplicaciones">
    <header><div><h2>Aplicaciones de Santa Ana</h2><p>Elige quién opera en el escenario compartido.</p></div><button className="outline" onClick={close}>Cerrar</button></header>
    {categories.map(group => <section key={group}><h3>{group}</h3><div className="app-grid">
      {Object.entries(profiles).filter(([,p]) => p.group === group && !p.directoryOnly).map(([key,p]) => {
        const Icon = roleIcons[p.role] || Activity;
        return <button key={key} className={current === key ? 'app-active' : ''} onClick={() => choose(key)}><Icon size={18}/>{p.label}<ChevronRight size={14}/></button>;
      })}</div></section>)}</section></div>;
}

function App() {
  const [membership,setMembership] = useState(activeMembership);
  const [localActor,setActor] = useState(() => startingApp || (Object.hasOwn(profiles,sessionStorage.getItem('santa-ana.actor')) ? sessionStorage.getItem('santa-ana.actor') : 'direccion'));
  const [sessionPanel,showSession] = useState(() => new URLSearchParams(location.hash.slice(1)).has('join'));
  const actor = membership?.actor || localActor;
  const transport = useMemo(() => membership ? sharedTransport(membership.endpoint,membership) : localTransport,[membership]);
  const [world,setWorld] = useState(null);
  const [view,setView] = useState(0);
  const [selection,choose] = useState('');
  const [details,setDetails] = useState(null);
  const [tower,setTower] = useState('');
  const [floor,setFloor] = useState('');
  const [layer,setLayer] = useState('Ocupación');
  const [query,setQuery] = useState('');
  const [notice,announce] = useState(null);
  const [busy,setBusy] = useState(false);
  const [applications,showApps] = useState(false);
  const [resetDialog,showReset] = useState(false);
  const [sidebar,setSidebar] = useState(false);
  useEffect(() => {
    let current = true;
    const refresh = () => transport.world(actor).then(data => { if(current) setWorld(data); })
      .catch(error => { if(current) announce({ error:true,text:error.message }); });
    refresh();
    const unsubscribe = transport.subscribe(refresh);
    return () => { current=false;unsubscribe(); };
  },[actor,transport]);
  useEffect(() => {
    let current = true;
    if (selection) transport.entity(actor,selection).then(data => { if(current) setDetails(data); })
      .catch(() => { if(current) setDetails(null); });
    return () => { current=false; };
  },[actor,selection,world?.revision,transport]);
  useEffect(() => {
    const close = event => { if(event.key === 'Escape') { showApps(false);showReset(false);choose(''); } };
    window.addEventListener('keydown',close);
    return () => window.removeEventListener('keydown',close);
  },[]);
  function navigate(next) {
    setView(next);setQuery('');choose('');setSidebar(false);
  }
  function connect(value) {
    if (value) sessionStorage.setItem('santa-ana.membership',JSON.stringify(value));
    else sessionStorage.removeItem('santa-ana.membership');
    const target = new URL(location.href);
    target.hash='';
    target.searchParams.set('app',value?.actor || localActor);
    history.replaceState(null,'',target);
    setWorld(null);setMembership(value);showSession(false);navigate(0);
  }
  function chooseApp(next) {
    if (membership) { showSession(true); return; }
    const target=new URL(location.href);
    target.searchParams.set('app',next);
    history.replaceState(null,'',target);
    sessionStorage.setItem('santa-ana.actor',next);
    if (next !== actor) {
      setActor(next);
      setWorld(null);
    }
    navigate(0);
    showApps(false);
    announce(null);
  }
  function locate(key, nextLayer) {
    if (!key) return;
    let item = world.entities.find(e => e.key === key);
    let newFloor = '';
    let newTower = '';
    while (item) {
      if (item.type === 'Floor') newFloor = item.key;
      if (item.type === 'Tower') newTower = item.key;
      const parent = item.state.room || item.attributes.parent;
      item = world.entities.find(e => e.key === parent);
    }
    setTower(newTower);setFloor(newFloor);navigate('gemelo');choose(key);
    if (nextLayer) setLayer(nextLayer);
  }
  async function act(item, action, option = null) {
    setBusy(true);
    announce(null);
    try {
      const confirmed=await transport.command(actor,{ id:crypto.randomUUID(), generation:world.generation, action:action.command,key:item.key,option });
      setWorld(confirmed ?? await transport.world(actor));
      if (action.command === 'reset') { navigate(0);showReset(false); }
      const selectionName = action.alternatives?.find(item => item.key === option)?.name;
      const label = selectionName ? action.label + ' · ' + selectionName : action.label;
      announce({text:action.command === 'reset' ? 'Escenario restablecido' : 'Operación confirmada · ' + label});
    } catch(error) {
      announce({error:true,text:error.message});
      transport.world(actor).then(setWorld).catch(()=>{});
    } finally { setBusy(false); }
  }

  const session = sessionPanel && <SessionPanel {...{membership,transport,connect}} close={()=>showSession(false)} refresh={()=>transport.world(actor).then(setWorld)}/>;
  if (!world) return <main className="loading"><Activity size={26}/><h1>Clínica Santa Ana</h1><p>{notice?.text || 'Abriendo el escenario institucional…'}</p>
    <button className="outline" onClick={()=>showSession(true)}>Sesión compartida</button>{session}</main>;
  const role = world.role;
  const sections = views[role];
  const activeSection = typeof view === 'number' ? sections[view] : null;
  const [sectionName, sectionTypes] = activeSection || [];
  const selected = world.entities.find(item => item.key === selection);
  const q = query.trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'');
  const matches = (value) => value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').includes(q);
  const rows = sectionTypes ? world.entities.filter(item => item.type !== 'Scenario' && sectionTypes.includes(item.type) && matches(
    [item.attributes.name,item.attributes.specialty,item.state.status,recordMeta(item,world)].filter(Boolean).join(' '))) : [];
  const useBoard = ['limpieza','enfermeria','esterilizacion','mantenimiento','logistica','calidad'].includes(role) && view === 0;
  const dashboard = role === 'direccion' && view === 0;
  const Icon = roleIcons[role] || Activity;
  const expansion = selected?.attributes.expansion;
  const selectedLocation = selected && (selected.attributes.parent || selected.state.room || spatialTypes.includes(selected.type));
  const listProps = { items:rows,world,open:choose,act,busy };
  return <div className="layout">
    <aside className={'sidebar ' + (sidebar ? 'open' : '')}>
      <div className="brand"><div className="logo"><Activity size={23}/></div><span>Entity Healthcare<small>CLÍNICA SANTA ANA</small></span></div>
      {!membership && <button className="switch-button" onClick={() => showApps(true)}><Grid2X2 size={17}/> Cambiar aplicación <ChevronRight size={15}/></button>}
      <button className="switch-button" onClick={()=>showSession(true)}>Sesión compartida <ChevronRight size={15}/></button>
      <div className="workspace-name"><Icon size={17}/>{world.label}</div>
      <nav className="nav-group" aria-label="Navegación de la aplicación">
        {sections.map(([label],index) => <button className={view === index ? 'nav-active' : ''} key={label} onClick={() => navigate(index)}>
          <CircleDot size={13}/>{label}</button>)}
        {role !== 'medico' && <button className={view === 'gemelo' ? 'nav-active' : ''} onClick={() => navigate('gemelo')}><Building2 size={16}/> Gemelo digital</button>}
        {['direccion','seguridad'].includes(role) && <button className={view === 'espacial' ? 'nav-active' : ''} onClick={() => navigate('espacial')}><Radio size={16}/> Spatial Intelligence</button>}
      </nav>
      <div className="sidebar-bottom"><span><i/> {membership ? world.connected ? 'Sincronización activa' : 'Desconectado · lectura de última versión' : 'Ensayo local'}</span><small>{role === 'medico' ? 'Mundo profesional · ' + world.space : 'Mundo institucional · Santa Ana'}</small></div>
    </aside>
    <main className="main">
      <div className="topbar"><button className="mobile-menu" aria-label="Abrir menú" onClick={() => setSidebar(!sidebar)}><Menu size={21}/></button>
        <span>Clínica Santa Ana</span><ChevronRight size={14}/><span>{sectionName || (view === 'gemelo' ? 'Gemelo digital' : 'Spatial Intelligence')}</span>
        <button className="mobile-switch" aria-label={membership?'Sesión compartida':'Cambiar aplicación'} onClick={() => membership ? showSession(true) : showApps(true)}><Grid2X2 size={20}/></button>
        <span className="demo-label">Datos simulados</span></div>
      <div className="heading"><div><span className="eyebrow"><i/>{role === 'medico' ? 'PRÁCTICA PROFESIONAL' : profiles[actor].group.toUpperCase()}</span>
        <h1>{world.label}</h1><p>{roleCopy[role]}</p></div>
        {role === 'direccion' && (!membership || membership.host) && <button className="outline" onClick={() => showReset(true)}>Restablecer ensayo</button>}</div>
      {notice && <div className={'notice ' + (notice.error ? 'error' : 'success')} role={notice.error ? 'alert' : 'status'}>{notice.text}</div>}
      {dashboard && <Dashboard world={world} chooseApp={chooseApp} navigate={navigate} open={choose}/>}
      {role === 'finanzas' && view === 0 && <FinanceSummary world={world}/>}
      {view === 'gemelo' && <Campus world={world} locate={locate} selection={selection} choose={choose} {...{tower,setTower,floor,setFloor,layer,setLayer}}/>}
      {(view === 'espacial' || role === 'seguridad' && view === 0) && <Spatial {...{world,locate,act,busy,chooseApp}}/>}
      {role==='presentador' && <Presentation shared={Boolean(membership)} world={world} clock={world.clock} control={async(action,body)=>{
        const result=await transport.control(action,body);
        setWorld(await transport.world(actor));
        return result;
      }}/>}
      {world.clock&&<p className="demo-label">Reloj del ensayo · {world.clock.at.slice(0,16).replace('T',' ')}</p>}
      {activeSection && role!=='presentador' && <section className="panel records">
        <header><div><h2>{dashboard ? 'Control de operaciones' : sectionName}</h2><small>{rows.length} {rows.length === 1 ? 'registro' : 'registros'}{role==='paciente'&&view===0 ? ' · busca por nombre o especialidad para acotar' : ''}</small></div>
          <label className="search"><Search size={16}/><input value={query} onChange={e => setQuery(e.target.value)}
            aria-label={role==='paciente' && view===0 ? 'Buscar especialista' : 'Buscar registros'} placeholder={role==='paciente' && view===0 ? 'Especialidad o nombre' : 'Buscar registros'}/></label></header>
        {rows.length === 0 ? <p className="empty">Aún no hay registros que coincidan.</p>
          : role==='paciente' && view===0 ? <Specialists {...listProps}/>
          : useBoard ? <TaskBoard {...listProps}/>
          : role==='paciente' || role==='admisiones' && view===0 || role==='quirofano' && view===1
            ? <div className="tile-grid">{rows.map(item => <Tile key={item.key} item={item} {...listProps}/>)}</div>
            : <Table {...listProps}/>}
      </section>}
    </main>
    {session}
    {applications && <AppMenu current={actor} choose={chooseApp} close={() => showApps(false)}/>}
    {selected && <div className="drawer-backdrop" onClick={event => {if(event.target === event.currentTarget) choose('');}}>
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="Ficha del World Model">
        <button className="outline" onClick={() => choose('')}><ArrowLeft size={16}/> Cerrar ficha</button>
        <span className="eyebrow">{selected.type === 'ProfessionalReference' || selected.type === 'Professional' ? 'Perfil de demostración' : types[selected.type] || selected.type}</span><h2>{selected.attributes.name}</h2><Status value={selected.state.status}/>
        <p>{recordMeta(selected,world) || selected.attributes.summary}</p>
        <Actions item={selected} act={act} busy={busy}/>
        {role==='paciente'&&selected.state.code&&<QrCode code={selected.state.code} title={{Prescription:'Código QR de retiro',VisitGrant:'Código QR de visita'}[selected.type] || 'Código QR de llegada'}/>}
        {selected.state.payment==='rechazado'&&<p>El intento simulado fue rechazado. Puedes volver a pagar.</p>}
        {role === 'paciente' && ['Appointment','ProfessionalReference'].includes(selected.type) && <>
          <h3>Orientación al consultorio</h3><ol><li>Entra por Paucarbamba, junto al redondel José Peralta, y pasa por recepción.</li><li>Consulta la torre y el piso asignados en el gemelo.</li><li>Sigue el pasillo de consultorios.</li></ol>
          <button className="outline" onClick={() => locate(selected.attributes.parent || selected.attributes.office || 'consulta')}><MapPin size={16}/> Ver consultorio digital</button>
        </>}
        {selectedLocation && role !== 'medico' && <button className="outline" onClick={() => locate(selected.key)}>
          <MapPin size={16}/> Ubicar en el gemelo</button>}
        {role === 'direccion' && ['Bed','OperatingRoom','Equipment','Camera','Sensor'].includes(selected.type) &&
          <button className="outline" onClick={() => chooseApp(({Bed:'admisiones',OperatingRoom:'quirofano',Equipment:'mantenimiento'})[selected.type] || 'seguridad')}>
            Abrir aplicación responsable <ArrowUpRight size={15}/></button>}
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
        {details?.entity.key === selected.key && <><h3>Relaciones</h3>
          {details.relations.length ? details.relations.map(edge => <button className="relation" key={edge.type+edge.target} onClick={() => choose(edge.target)}>
            <span>{edge.type}</span>{world.entities.find(e => e.key === edge.target)?.attributes.name || edge.target}<ChevronRight size={14}/></button>)
            : <p className="empty">Sin relaciones visibles para este perfil.</p>}
          <h3>Historial de operaciones</h3>{details.events.length ? <div className="timeline">{details.events.map(event => <div key={event.id}>
            <strong>{event.type.replace(/^healthcare\./,'').replaceAll('_',' ')}</strong><small>{event.source} · {new Date(event.occurred_at).toLocaleTimeString('es-EC',{hour:'2-digit',minute:'2-digit'})}</small>
          </div>)}</div> : <p className="empty">Registro inicial del escenario.</p>}</>}
      </aside></div>}
    {resetDialog && <div className="modal-backdrop"><section className="reset-dialog panel" role="dialog" aria-modal="true" aria-label="Restablecer escenario">
      <h2>Restablecer escenario</h2><p>Se cargarán de nuevo los datos ficticios iniciales de esta demostración en el navegador.</p>
      <div><button className="outline" onClick={() => showReset(false)}>Cancelar</button>
        <button className="primary" disabled={busy} onClick={() => act(world.entities.find(item => item.key==='demo'),{command:'reset',label:'Restablecer ensayo'})}>Confirmar restablecimiento</button></div></section></div>}
  </div>;
}
export default App;
