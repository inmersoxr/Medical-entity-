import React, {useEffect,useState} from 'react';
import {ArrowLeft,ArrowRight,Bookmark,CheckCircle2,ChevronRight,Clock3,Film,RotateCcw} from 'lucide-react';
import {rules} from './model/commands.js';
import {profileFor,profiles,views} from './model/profiles.js';
import {scenes} from './model/scenes.js';
import {sharedTransport} from './model/shared-transport.js';

const url = new URL(location.href);
export const startingApp = profileFor(url.searchParams.get('app')) ? url.searchParams.get('app') : null;

export function activeMembership() {
  try { return JSON.parse(sessionStorage.getItem('santa-ana.membership')); }
  catch { return null; }
}

function publicEndpoint(value) {
  const endpoint=new URL(value);
  const localhost=['127.0.0.1','localhost'].includes(endpoint.hostname);
  if (endpoint.protocol!=='https:' && !(localhost&&endpoint.protocol==='http:')) throw Error('La API requiere HTTPS');
  return new URL('/',endpoint).href;
}

export function SessionPanel({membership,transport,connect,close,refresh,inviteFor}) {
  const fragment=new URLSearchParams(url.hash.slice(1));
  const [endpoint,setEndpoint]=useState(membership?.endpoint || url.searchParams.get('api') || import.meta.env.VITE_DEMO_API || '');
  const [credential,setCredential]=useState(fragment.get('join') ?? '');
  const [role,setRole]=useState(inviteFor || startingApp || 'paciente');
  const [invite,setInvite]=useState('');
  const [notice,setNotice]=useState('');
  async function run(task) {
    setNotice('');
    try { await task(); }
    catch(error) { setNotice(error.message); }
  }
  function session(method) {
    run(async()=>{
      const base=publicEndpoint(endpoint);
      const reply=await sharedTransport(base)[method](credential.trim());
      connect({...reply,endpoint:base});
    });
  }
  return <div className="modal-backdrop"><section className="switcher" role="dialog" aria-modal="true" aria-label="Sesión compartida">
    <header><div><h2>Sesión compartida</h2><p>Conecta cada dispositivo a la misma institución de demostración.</p></div>
      <button className="outline" onClick={close}>Cerrar</button></header>
    {membership ? <>
      <p>Aplicación conectada: {profileFor(membership.actor)?.label}</p>
      {membership.host && <>
        <label>Aplicación invitada <select value={role} onChange={event=>setRole(event.target.value)}>
          {Object.entries(profiles).filter(([,p])=>!p.directoryOnly).map(([id,p])=><option key={id} value={id}>{p.label}</option>)}
        </select></label>
        <button className="action" onClick={()=>run(async()=>{
          const result=await transport.invite(role);
          const link=new URL(location.pathname,location.origin);
          link.searchParams.set('app',role);
          link.searchParams.set('api',membership.endpoint);
          link.hash=new URLSearchParams({join:result.code}).toString();
          setInvite(link.href);
        })}>Generar invitación</button>
        {invite&&<label>Enlace de un solo uso <input readOnly value={invite} onFocus={event=>event.target.select()}/></label>}
        <button className="outline" onClick={()=>{refresh();close();}}>Volver al ensayo</button>
      </>}
      <button className="outline" onClick={()=>connect(null)}>Salir de la sesión compartida</button>
    </> : <div className="session-form">
      <label>Dirección de API <input value={endpoint} onChange={event=>setEndpoint(event.target.value)} type="url"/></label>
      <label>Código de invitación o creación <input type="password" value={credential} onChange={event=>setCredential(event.target.value)}/></label>
      <button className="primary" onClick={()=>session('join')}>Unirse</button>
      <button className="outline" onClick={()=>session('create')}>Crear ensayo</button>
    </div>}
    {notice&&<p role="alert">{notice}</p>}
  </section></div>;
}

function appsForScene(protagonist,operations) {
  const roles=new Set(operations.flatMap(operation=>{
    const role=rules[operation]?.role;
    if (role==='medico') return ['vega'];
    if (role==='diagnostico') return ['laboratorio','imagenologia'];
    return role && profiles[role] ? [role] : [];
  }));
  return [...new Set([protagonist,...roles])];
}

export function Presentation({clock,world,control,shared,canReset,openApp}) {
  const [label,setLabel]=useState('');
  const [points,setPoints]=useState([]);
  const [privateMode,setPrivate]=useState(false);
  const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState(false);
  const [reset,setReset]=useState(false);
  const index=clock?.scene??0;
  const [day,time,title,actor,operations,narration]=scenes[index];
  const complete=new Set(world.sceneProgress?.[index]??[]);
  const participants=appsForScene(actor,operations);
  const destinations=world.sceneLocations?.[index]??[];
  function openParticipant(key) {
    const role=profiles[key].role;
    const operation=operations.find(item=>rules[item]?.role===role ||
      rules[item]?.role==='diagnostico'&&['laboratorio','imagenologia'].includes(role));
    const section=views[role].findIndex(([,types])=>types.includes(rules[operation]?.kind));
    openApp(key,section<0?'inicio':section);
  }
  useEffect(()=>{
    let active=true;
    control('list').then(result=>{if(active)setPoints(result);}).catch(()=>{});
    return ()=>{active=false;};
  },[shared]);
  async function perform(action,body={}) {
    setBusy(true);
    try {
      const result=await control(action,body);
      if (action==='checkpoint') {
        setPoints(current=>[...current,result]);
        setLabel('');
      }
      setReset(false);
      setNotice('');
    } catch(error) { setNotice(error.message); }
    finally {setBusy(false);}
  }
  return <div className="presentation">
    <section className="studio-banner"><span className="shortcut-icon"><Film size={24}/></span><div>
      <p>Historia de Ana Martínez</p><h2>{title}</h2>
      <small>{index+1} de {scenes.length} capítulos · Día {day} a las {time}</small>
    </div><span className="studio-clock"><Clock3 size={17}/> {clock?.at.slice(11,16)??time}</span></section>
    <div className="studio-layout">
      <section className="panel studio-chapters">
        <header><h2>Capítulos</h2></header>
        <div>{scenes.map(([date,_time,name],chapter)=>{
          const done=world.sceneProgress?.[chapter]?.length===scenes[chapter][4].length;
          return <button key={name} disabled={busy} aria-current={chapter===index?'step':undefined} onClick={()=>perform('chapter',{scene:chapter})}>
            <span>{done?<CheckCircle2 size={17}/>:chapter+1}</span><strong>{name}<small>Día {date}</small></strong><ChevronRight size={15}/>
          </button>;
        })}</div>
      </section>
      <div className="studio-work">
        <section className="panel studio-transport">
          <div className="filters">
            <button className="outline" disabled={!index||busy} onClick={()=>perform('chapter',{scene:index-1})}><ArrowLeft size={16}/>Anterior</button>
            <select aria-label="Capítulo" value={index} disabled={busy} onChange={event=>perform('chapter',{scene:Number(event.target.value)})}>
              {scenes.map(([d,_time,name],i)=><option key={name} value={i}>Día {d} — {name}</option>)}
            </select>
            <button className="primary" disabled={index===scenes.length-1||busy} onClick={()=>perform('chapter',{scene:index+1})}>Siguiente<ArrowRight size={16}/></button>
          </div>
        </section>
        <section className="panel studio-run">
          <header><h2>Acciones del capítulo</h2><small>{complete.size} de {operations.length} completadas</small></header>
          <ol>{operations.map(operation=><li key={operation} data-complete={complete.has(operation)}>
            {complete.has(operation)?<CheckCircle2 size={18}/>:<Clock3 size={18}/>}
            <span>{rules[operation]?.label ?? operation.replaceAll('_',' ')}</span><small>{complete.has(operation)?'Completada':'Pendiente'}</small>
          </li>)}</ol>
          <div className="studio-narration"><button className="outline" aria-expanded={privateMode} onClick={()=>setPrivate(!privateMode)}>Teleprompter privado</button>
            {privateMode&&<p>{narration}</p>}</div>
        </section>
        <section className="panel studio-apps"><header><h2>Aplicaciones del capítulo</h2></header>
          <div>{participants.map(key=><button className={key===actor?'primary':'outline'} key={key} onClick={()=>openParticipant(key)}>{profiles[key]?.label}<ArrowRight size={15}/></button>)}</div>
          {shared&&!canReset&&<p className="empty">El anfitrión comparte las invitaciones de acceso.</p>}
        </section>
        {destinations.length>0&&<section className="panel studio-apps"><header><h2>Espacios del capítulo</h2></header>
          <div>{destinations.map(({actor,key,name})=><button className="outline" key={actor+'-'+key}
            onClick={()=>openApp(actor,actor==='seguridad'?'espacial':'gemelo',key)}>{name}<ArrowRight size={15}/></button>)}</div>
        </section>}
        <section className="panel studio-points"><header><h2>Puntos de control</h2></header>
          <div className="filters">
            <input aria-label="Nombre del punto de control" placeholder="Nombrar punto de control" maxLength={100} value={label} onChange={event=>setLabel(event.target.value)}/>
            <button className="action" disabled={busy||!label.trim()} onClick={()=>perform('checkpoint',{label})}><Bookmark size={16}/>Guardar punto de control</button>
            {points.map(point=><button key={point.id} className="outline" disabled={busy} onClick={()=>perform('restore',{id:point.id})}>Recuperar {point.label}</button>)}
          </div>
          {canReset&&<div className="studio-restart">{reset?
            <><span>Se restablecerá la sesión actual.</span><button className="outline" onClick={()=>setReset(false)}>Cancelar</button>
            <button className="primary" disabled={busy} onClick={()=>perform('reset')}>Confirmar reinicio</button></>:
            <button className="outline" onClick={()=>setReset(true)}><RotateCcw size={16}/> Reiniciar ensayo</button>}</div>}
        </section>
      </div>
    </div>
    {notice&&<p role="alert">{notice}</p>}
  </div>;
}
