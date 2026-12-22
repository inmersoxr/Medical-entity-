import React, {useState} from 'react';
import {profiles} from './model/profiles.js';
import {scenes} from './model/scenes.js';
import {sharedTransport} from './model/shared-transport.js';

const url = new URL(location.href);
export const startingApp = Object.hasOwn(profiles,url.searchParams.get('app')) ? url.searchParams.get('app') : null;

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

export function SessionPanel({membership,transport,connect,close,refresh}) {
  const fragment=new URLSearchParams(url.hash.slice(1));
  const [endpoint,setEndpoint]=useState(membership?.endpoint || url.searchParams.get('api') || import.meta.env.VITE_DEMO_API || '');
  const [credential,setCredential]=useState(fragment.get('join') ?? '');
  const [role,setRole]=useState(startingApp || 'paciente');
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
      <p>Aplicación conectada: {profiles[membership.actor]?.label}</p>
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

export function Presentation({clock,world,control,shared}) {
  const [label,setLabel]=useState('');
  const [points,setPoints]=useState([]);
  const [privateMode,setPrivate]=useState(false);
  const [notice,setNotice]=useState('');
  const index=clock?.scene??0;
  const [day,time,title,actor,operations,narration]=scenes[index];
  const complete=new Set(world.sceneProgress?.[index]??[]);
  async function perform(action,body) {
    try {
      await control(action,body);
      if (action==='checkpoint'||action==='list') setPoints(await control('list'));
      setNotice('');
    } catch(error) { setNotice(error.message); }
  }
  return <section className="panel">
    <div className="heading"><div><p>Día {day} · {time}</p><h2>{title}</h2></div></div>
    <div className="filters">
      <button className="outline" disabled={!index} onClick={()=>perform('chapter',{scene:index-1})}>Anterior</button>
      <select aria-label="Capítulo" value={index} onChange={event=>perform('chapter',{scene:Number(event.target.value)})}>
        {scenes.map(([d,_time,name],i)=><option key={name} value={i}>Día {d} — {name}</option>)}
      </select>
      <button className="primary" disabled={index===scenes.length-1} onClick={()=>perform('chapter',{scene:index+1})}>Siguiente</button>
    </div>
    <p>Aplicación protagonista: {profiles[actor]?.label}. Revisión del mundo: {world.revision}.</p>
    <button className="outline" aria-pressed={privateMode} onClick={()=>setPrivate(!privateMode)}>Teleprompter privado</button>
    {privateMode&&<section><p>{narration}</p><ul>{operations.map(operation=><li key={operation}>{operation.replaceAll('_',' ')} · {complete.has(operation)?'Completada':'Pendiente'}</li>)}</ul></section>}
    {shared&&<div className="filters">
      <input aria-label="Nombre del punto de control" value={label} onChange={event=>setLabel(event.target.value)}/>
      <button className="action" onClick={()=>perform('checkpoint',{label})}>Guardar punto de control</button>
      <button className="outline" onClick={()=>perform('list')}>Ver puntos de control</button>
      {points.map(point=><button key={point.id} className="outline" onClick={()=>perform('restore',{id:point.id})}>Recuperar {point.label}</button>)}
    </div>}
    {notice&&<p role="alert">{notice}</p>}
  </section>;
}
