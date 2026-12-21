import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, Building2, CalendarDays, ChevronRight, CircleDot, Layers, LayoutGrid,
  LogOut, MapPin, Menu, Radio, Shield } from 'lucide-react';
import { layers } from './layers.js';
const Twin = lazy(() => import('./Twin.jsx').then(module => ({ default:module.Twin })));
import './style.css';

const labels = {
  direccion: 'Hospital Operations Center', recepcion: 'Admisiones y recepción', enfermeria: 'Enfermería',
  quirofano: 'Quirófano', laboratorio: 'Laboratorio', imagenologia: 'Imagenología', farmacia: 'Farmacia',
  esterilizacion: 'Esterilización', limpieza: 'Limpieza', mantenimiento: 'Mantenimiento biomédico',
  seguridad: 'Spatial Intelligence y seguridad', abastecimiento: 'Abastecimiento', finanzas: 'Finanzas',
  personal: 'Personal', calidad: 'Calidad', paciente: 'Mi Santa Ana', vega: 'Dra. Elena Vega',
  mora: 'Dr. Mateo Mora', medico: 'Mi práctica médica'
};
const types = {
  Room:'Espacio', Floor:'Piso', Tower:'Torre', Bed:'Cama', Equipment:'Equipo', Camera:'Cámara', Sensor:'Sensor',
  Appointment:'Cita', Slot:'Horario', ProfessionalReference:'Especialista', Professional:'Profesional',
  DiagnosticOrder:'Orden diagnóstica', DiagnosticResult:'Resultado', Prescription:'Receta', PrivateAgenda:'Agenda privada',
  WorkOrder:'Orden de trabajo', CleaningTask:'Limpieza', Incident:'Incidencia', Inventory:'Inventario', Purchase:'Compra',
  LedgerEntry:'Movimiento financiero', Shift:'Turno', Procedure:'Procedimiento', SterileKit:'Kit estéril',
  Observation:'Lectura', Reminder:'Recordatorio', OperatingRoom:'Quirófano', SurgeryRequest:'Cirugía programada', SurgerySchedule:'Agenda quirúrgica', SurgicalTeam:'Equipo de turno', Scenario:'Ensayo', WorldGrant:'Conexión de mundos', WorldExchange:'Intercambio',
  Intervention:'Intervención', Admission:'Estancia', NursingTask:'Tarea de enfermería', StockMovement:'Movimiento de stock',
  OrganizationUnit:'Unidad', Campus:'Campus', Institution:'Institución'
};
const spatialTypes = ['Campus','Tower','Floor','Room','Bed','Equipment','Camera','Sensor','OperatingRoom'];
const copy = {
  direccion: 'Actividad institucional y operaciones del campus',
  paciente: 'Especialistas, citas, resultados y farmacia en un solo lugar',
  medico: 'Agenda privada y casos compartidos por instituciones autorizadas',
  seguridad: 'Lecturas anónimas y respuesta operativa por ubicación'
};

async function api(path, token, options = {}) {
  const response = await fetch('/v1/healthcare/' + path, { ...options, headers: {
    Authorization: 'Bearer ' + token, ...(options.body ? { 'Content-Type': 'application/json' } : {})
  }});
  const body = await response.json();
  if (!response.ok) throw new Error(typeof body.detail === 'string' ? body.detail : 'La operación no pudo completarse');
  return body;
}

function App() {
  const [owner, setOwner] = useState(() => sessionStorage.getItem('owner') || '');
  const [token, setToken] = useState(() => sessionStorage.getItem('token') || '');
  const [profiles, setProfiles] = useState({});
  const [world, setWorld] = useState(null);
  const [fault, setFault] = useState('');
  const [view, setView] = useState('inicio');
  const [chosen, setChosen] = useState('');
  const [tower, setTower] = useState('');
  const [floor, setFloor] = useState('');
  const [layer, setLayer] = useState('Ocupación');
  const [timeline, setTimeline] = useState(null);
  const [busy, setBusy] = useState(false);
  const [navigation, setNavigation] = useState(false);
  const [query, setQuery] = useState('');
  const [access, setAccess] = useState('');
  const [announcement, setAnnouncement] = useState('');

  const changeToken = next => {
    sessionStorage.setItem('token', next);
    setToken(next);
    setWorld(null);
    setChosen('');
    setTimeline(null);
    setQuery('');
    setFault('');
    setView('inicio');
    setNavigation(false);
  };

  const refresh = useCallback(async () => api('world', token), [token]);
  useEffect(() => {
    if (!token) return;
    let alive = true;
    const update = () => refresh().then(data => { if (alive) setWorld(data); })
      .catch(error => { if (alive) setFault(error.message); });
    update();
    const timer = setInterval(update, 2200);
    return () => { alive = false; clearInterval(timer); };
  }, [token, refresh]);
  useEffect(() => {
    if (!owner) return;
    let alive = true;
    api('profiles', owner).then(data => { if (alive) setProfiles(data); }).catch(() => {});
    return () => { alive = false; };
  }, [owner]);
  useEffect(() => {
    if (!chosen || !token) return;
    let alive = true;
    api('entity/' + encodeURIComponent(chosen), token).then(data => { if (alive) setTimeline(data); })
      .catch(() => { if (alive) setTimeline(null); });
    return () => { alive = false; };
  }, [chosen, token]);

  async function login(event) {
    event.preventDefault();
    try {
      const data = await api('world', access.trim());
      if (data.role === 'direccion') {
        sessionStorage.setItem('owner', access.trim());
        setOwner(access.trim());
      }
      changeToken(access.trim());
      setAccess('');
    } catch (error) { setFault(error.message); }
  }

  async function command(item, action) {
    setBusy(true);
    setFault('');
    try {
      await api('command', token, { method:'POST', body:JSON.stringify({
        id:crypto.randomUUID(), generation:world.generation, action:action.command, key:item.key, option:action.option
      })});
      setWorld(await refresh());
      setAnnouncement(action.label + ' · operación confirmada');
      if (chosen === item.key) setTimeline(await api('entity/' + encodeURIComponent(chosen), token));
    } catch (error) { setFault(error.message); }
    finally { setBusy(false); }
  }

  if (!world) return <main className="access"><div className="login">
    <div className="logo"><Activity size={23}/></div><h1>Clínica Santa Ana</h1>
    <p>Entity Healthcare · Demo institucional</p>
    <form onSubmit={login}><label htmlFor="access">Código de acceso</label>
      <input id="access" type="password" value={access} onChange={e => setAccess(e.target.value)} autoComplete="current-password" required />
      <button className="primary" type="submit">Abrir aplicación <ChevronRight size={16}/></button>
    </form>{fault && <p role="alert">{fault}</p>}</div></main>;

  const {entities, role} = world;
  const selected = entities.find(e => e.key === chosen);
  const beds = entities.filter(e => e.type === 'Bed');
  const active = entities.filter(e => e.type === 'Incident' && e.state.status !== 'resuelto');
  const queued = entities.filter(e => e.type === 'Appointment' && e.state.status !== 'reservada');
  const operational = ['Bed','Procedure','Equipment','Inventory','Incident','Appointment','WorkOrder','Purchase','SurgeryRequest','OperatingRoom','SurgerySchedule'];
  const shown = entities.filter(e => !['Campus','Floor','Tower','Room','Institution','OrganizationUnit','Scenario'].includes(e.type))
    .filter(e => role !== 'direccion' || view !== 'inicio' || operational.includes(e.type))
    .filter(e => (e.attributes.name + ' ' + types[e.type]).toLowerCase().includes(query.toLowerCase()));
  const twinEnabled = role !== 'medico';
  const choose = key => { setChosen(key); setTimeline(null); };
  const locate = item => {
    choose(item.key);
    let cursor = item;
    let currentFloor = '';
    let currentTower = '';
    while (cursor) {
      if (cursor.type === 'Floor') currentFloor = cursor.key;
      if (cursor.type === 'Tower') currentTower = cursor.key;
      cursor = entities.find(e => e.key === cursor.attributes.parent);
    }
    setTower(currentTower); setFloor(currentFloor); setView('gemelo');
  };
  const nav = [[LayoutGrid, 'inicio', 'Resumen'], [CalendarDays, 'operaciones', 'Operaciones'],
    ...(twinEnabled ? [[Building2, 'gemelo', 'Gemelo digital']] : []),
    ...(role === 'seguridad' || role === 'direccion' ? [[Radio, 'espacial', 'Spatial Intelligence']] : [])];
  function entityRow(item) {
    return <article className="entity-row" key={item.key}>
      <button className="entity-name" onClick={() => choose(item.key)}>
        <span className="entity-symbol">{item.type === 'Appointment' ? <CalendarDays size={17}/> : <CircleDot size={16}/>}</span>
        <span><strong>{item.attributes.name}</strong><small>{types[item.type] || item.type}{item.attributes.specialty ? ' · ' + item.attributes.specialty : ''}</small></span>
      </button>
      {item.state.status && <span className={'status '+ (['sucia','fuera de servicio','abierto'].includes(item.state.status) ? 'attention' : '')}>{item.state.status}</span>}
      {item.state.window && <span className="status">{item.state.window}</span>}
      {item.attributes.window && !item.state.window && <span className="status">{item.attributes.window}</span>}
      {item.actions.flatMap(action => action.alternatives ? action.alternatives.map(room =>
        <button key={room.key} className={room.available ? 'small' : 'outline'} disabled={busy || !room.available}
          onClick={() => command(item,{...action, label:'Asignar ' + room.name, option:room.key})}>
          {room.available ? 'Asignar ' : ''}{room.name} · {room.status}</button>) : <button key={action.command} className="small" disabled={busy} onClick={() => command(item,action)}>{action.label}</button>)}
    </article>;
  }

  return <div className="layout">
    <aside className={navigation ? 'sidebar open' : 'sidebar'}>
      <div className="brand"><div className="logo"><Activity size={22}/></div><span>Entity Healthcare<small>CLÍNICA SANTA ANA</small></span></div>
      <div className="nav-group">{nav.map(([Icon,id,name]) => <button key={id} className={view === id ? 'nav-active' : ''} onClick={() => { setView(id); setNavigation(false); }}><Icon size={17}/>{name}</button>)}</div>
      {Object.keys(profiles).length > 0 && <label className="app-select">Cambiar aplicación<select aria-label="Cambiar aplicación" value={world.actor} onChange={e => changeToken(profiles[e.target.value])}>
        {Object.entries(profiles).map(([key]) => <option value={key} key={key}>{labels[key]}</option>)}
      </select></label>}
      <div className="sidebar-bottom"><span><i/>Entity Core · {world.space}</span><button onClick={() => {changeToken(''); sessionStorage.removeItem('owner'); setOwner(''); setProfiles({});}}><LogOut size={16}/> Cerrar sesión</button></div>
    </aside>
    <main className="main">
      <div className="topbar"><button className="mobile-menu" aria-label="Abrir menú" onClick={() => setNavigation(!navigation)}><Menu size={20}/></button><span>Clínica Santa Ana</span><ChevronRight size={14}/><span>{nav.find(item => item[1] === view)?.[2]}</span><span className="demo-label">Entorno de demostración</span></div>
      <header className="heading">
        <div><span className="eyebrow"><span />{role === 'medico' ? 'MUNDO PROFESIONAL' : 'CUENCA · ECUADOR'}</span>
          <h1>{labels[role]}</h1><p>{copy[role] || 'Bandeja operativa conectada al modelo de la institución'}</p></div>
        {role === 'direccion' && <button className="outline" disabled={busy} onClick={() => command(entities.find(e => e.type === 'Scenario'), {command:'reset',label:'Restablecer ensayo'})}>Restablecer ensayo</button>}
      </header>
      {fault && <p className="notice error" role="alert">{fault}</p>}
      {announcement && <p className="notice success" role="status">{announcement}</p>}
      {view === 'inicio' && role === 'direccion' && <section className="stats">
        {[[Building2,'Camas disponibles',beds.filter(e => e.state.status === 'disponible').length + ' / ' + beds.length],
          [CalendarDays,'Citas activas',queued.length],[Activity,'Quirófanos disponibles',entities.filter(e => e.type === 'OperatingRoom' && e.state.status === 'disponible').length],[Shield,'Incidentes abiertos',active.length]].map(([Icon,name,value]) =>
          <article key={name}><div><Icon size={20}/><span>{name}</span></div><strong>{value}</strong></article>)}
      </section>}
      {(view === 'gemelo' || (view === 'inicio' && role === 'direccion')) && <section className="panel twin">
        <div className="panel-heading"><div><h2>Gemelo digital</h2><p>Cuatro torres · reconstrucción preliminar</p></div><Layers size={21}/></div>
        <div className="filters">
          <label>Torre<select aria-label="Torre" value={tower} onChange={e => {setTower(e.target.value);setFloor('');}}><option value="">Campus completo</option>{entities.filter(e => e.type === 'Tower').map(e => <option value={e.key} key={e.key}>{e.attributes.name}</option>)}</select></label>
          <label>Piso<select aria-label="Piso" value={floor} disabled={!tower} onChange={e => setFloor(e.target.value)}><option value="">Todos los pisos</option>{entities.filter(e => e.type === 'Floor' && e.attributes.parent === tower).map(e => <option value={e.key} key={e.key}>{e.attributes.name}</option>)}</select></label>
          <label>Capa<select aria-label="Capa" value={layer} onChange={e => setLayer(e.target.value)}>{Object.keys(layers).map(name => <option key={name}>{name}</option>)}</select></label>
        </div>
        <Suspense fallback={<div className="canvas">Cargando visor…</div>}><Twin world={world} selected={chosen} select={key => {
          const item = entities.find(e => e.key === key);
          if (item?.type === 'Tower') setTower(item.key);
          if (item?.type === 'Floor') {setTower(item.attributes.parent);setFloor(item.key);}
          choose(key);
        }} tower={tower} floor={floor} layer={layer}/></Suspense>
        <div className="twin-footer"><span><MapPin size={15}/> Campus Santa Ana</span><label><span className="sr-only">Seleccionar entidad</span><select aria-label="Seleccionar entidad" value={chosen} onChange={e => {
          const item = entities.find(i => i.key === e.target.value); if (item) locate(item);
        }}><option value="">Localizar entidad</option>{entities.filter(e => spatialTypes.includes(e.type)).map(e => <option value={e.key} key={e.key}>{e.attributes.name}</option>)}</select></label></div>
      </section>}
      {view === 'espacial' && <Spatial entities={entities} command={command} busy={busy} locate={locate}/>}
      {view !== 'gemelo' && <section className="panel">
        <div className="panel-heading"><div><h2>{role === 'paciente' ? 'Atención y especialistas' : 'Bandeja operativa'}</h2><p>Estados actualizados desde el modelo del mundo</p></div>
          <input aria-label="Buscar en la bandeja" placeholder="Buscar…" value={query} onChange={e => setQuery(e.target.value)}/></div>
        {shown.length ? shown.map(entityRow) : <p className="empty">No hay registros para esta vista.</p>}
      </section>}
      {selected && <section className="panel details">
        <div className="panel-heading"><div><h2>{selected.attributes.name}</h2><p>{types[selected.type]} · {selected.state.status || 'Entidad vinculada'}</p></div><button className="outline" onClick={() => setChosen('')}>Cerrar</button></div>
        {entityRow(selected)}
        {role === 'paciente' && ['ProfessionalReference','Appointment','Slot'].includes(selected.type) &&
          <div className="orientation"><h3>Cómo llegar al consultorio</h3><ol>
            <li>Entra por el acceso principal y pasa por recepción.</li>
            <li>Dirígete a la Torre 1 y sube al piso 1.</li>
            <li>Sigue el pasillo de consultorios hasta el área de atención.</li>
          </ol><button className="outline" onClick={() => locate(entities.find(e => e.key === 'consulta'))}><MapPin size={16}/> Ver consultorios en el gemelo</button></div>}
        {selected.attributes.parent && twinEnabled && <button className="outline" onClick={() => locate(selected)}><MapPin size={16}/> Ubicar en el gemelo</button>}
        {selected.type === 'Camera' && <button className="outline" onClick={() => setView('espacial')}><Radio size={16}/> Abrir cámara simulada</button>}
        {selected.state.room && <p>Quirófano {entities.find(e => e.key === selected.state.room)?.attributes.name || selected.state.room} · {selected.state.team || 'Equipo pendiente'}</p>}
        {selected.state.quantity !== undefined && <p>Farmacia: {selected.state.quantity} · Bodega: {selected.state.warehouse}</p>}
        {selected.attributes.amount !== undefined && <p>Importe simulado · {new Intl.NumberFormat('es-EC',{style:'currency',currency:selected.attributes.currency || 'USD'}).format(selected.attributes.amount)}</p>}
        {selected.attributes.summary && <p>{selected.attributes.summary}</p>}
        {timeline?.entity.key === selected.key && <div className="timeline"><h3>Historial de Entity Core</h3>{timeline.events.slice(0,6).map((event,index) => <div key={index}><span>{event.type}</span><time>{new Date(event.occurred_at).toLocaleString('es-EC')}</time></div>)}</div>}
      </section>}
    </main>
  </div>;
}

function Spatial({entities, command, busy, locate}) {
  const camera = entities.find(e => e.type === 'Camera');
  const observation = entities.findLast(e => e.type === 'Observation');
  const count = observation?.attributes.count || 8;
  return <section className="panel spatial">
    <div className="panel-heading"><div><h2>Sala de espera · Cámara 01</h2><p>Flujo simulado · Conteo anónimo</p></div><Radio size={21}/></div>
    <div className="camera" aria-label="Transmisión sintética de conteos de la sala de espera">
      <div className="camera-room"><i/><i/><i/><i/><i/><i/></div><div className="hotspot" style={{opacity:count>18?.8:.28}}/>
      <div className="flow"/>{Array.from({length:count}, (_,i) => <div className="person" aria-hidden="true" key={i} style={{left:(12+i*23%73)+'%',top:(18+i*31%65)+'%',animationDelay:(-i*.31)+'s'}}/>)}
      <div className="feed"><span>● CAM 01 · SIMULACIÓN</span><strong>{count} personas</strong></div>
    </div><div className="spatial-actions">
      {camera && <button className="outline" onClick={() => locate(camera)}><MapPin size={15}/> Abrir ubicación</button>}
      {camera?.actions.map(action => <button className="small" key={action.command} disabled={busy} onClick={() => command(camera,action)}>{action.label}</button>)}
      {observation && <span>Flujo {observation.attributes.flow} · Umbral {observation.attributes.threshold}</span>}
    </div>
  </section>;
}

createRoot(document.getElementById('root')).render(<App />);
