import React,{useState} from 'react';
import {profiles} from '../model/profiles.js';
import {
  Activity, ArrowRight, BedDouble, Building2, CalendarDays, ClipboardCheck, Cross,
  FlaskConical, HeartPulse, Pill, Search, Radio, ScanLine, Shield, Stethoscope, Users, Wrench
} from 'lucide-react';

const groups = [
  ['Atención y diagnóstico', [
    ['paciente','Mi Santa Ana','Pacientes',HeartPulse],
    ['vega','Portal Médico','Médicos',Stethoscope],
    ['urgencias','Emergencias','Llegadas, triaje y boxes',Activity],
    ['recepcion','Recepción y Admisiones','Llegadas e ingresos',ScanLine],
    ['enfermeria','Enfermería','Cuidados y turnos',BedDouble],
    ['laboratorio','Laboratorio','Muestras y resultados',FlaskConical],
    ['imagenologia','Imagenología','Estudios e informes',Radio],
    ['quirofano','Quirófanos','Coordinación quirúrgica',CalendarDays],
    ['farmacia','Farmacia','Prescripciones y dispensación',Pill]
  ]],
  ['Operaciones y dirección', [
    ['limpieza','Operaciones','Limpieza y mantenimiento',Wrench],
    ['seguridad','Seguridad y Spatial Intelligence','Monitoreo e incidencias',Shield],
    ['personal','Personal','Equipos y cobertura',Users],
    ['direccion','Hospital Operations Center','Dirección',Building2]
  ]]
];

export function appHref(actor) {
  return actor ? '?app='+encodeURIComponent(actor) : import.meta.env.BASE_URL;
}

export function AppPortal({openSession}) {
  const [query,setQuery]=useState('');
  const fold=text=>text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'');
  const words=fold(query).trim().split(/\s+/).filter(Boolean);
  const main=new Set(groups.flatMap(([,apps])=>apps.map(([actor])=>actor)));
  const others=Object.entries(profiles).filter(([key,profile])=>!profile.directoryOnly&&key!=='presentador'&&!main.has(key))
    .map(([key,profile])=>[key,profile.label,profile.group,Cross]);
  const visible=(words.length?[...groups,['Otros puestos',others]]:groups).map(([title,apps])=>[title,
    apps.filter(([actor,label,description])=>words.every(word=>fold([actor,label,description,profiles[actor].label].join(' ')).includes(word)))
  ]).filter(([,apps])=>apps.length);
  return <main className="app-portal">
    <header className="portal-masthead">
      <div className="portal-brand"><Cross fill="currentColor" aria-hidden="true"/><span><strong>Clínica<br/>Santa Ana</strong><small>Entity Healthcare</small></span></div>
      <button className="outline" onClick={openSession}><Users size={17}/> Sesión compartida</button>
    </header>
    <div className="portal-content">
      <div className="portal-title" style={{'--campus':'url('+new URL(import.meta.env.BASE_URL+'media/portada-paciente.webp',document.baseURI).href+')'}}>
        <div><h1>Ecosistema hospitalario</h1><p>Elige tu aplicación para comenzar.</p>
          <label className="finder"><Search size={19}/><input aria-label="Buscar aplicación o puesto" type="search"
            value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar aplicación o puesto"/></label></div>
      </div>
      {!visible.length&&<p className="empty" role="status">Sin coincidencias. <button className="back-link" onClick={()=>setQuery('')}>Mostrar aplicaciones</button></p>}
      {visible.map(([title,apps])=><section className="portal-group" key={title} aria-label={title}>
        <h2>{title}</h2>
        <div className="portal-apps">{apps.map(([actor,label,description,Icon])=><a className="portal-entry" data-app={actor} href={appHref(actor)} key={actor}>
          <span className="portal-icon"><Icon size={25} strokeWidth={1.75}/></span>
          <span><strong>{label}</strong><small>{description}</small></span>
          <ArrowRight size={17} className="portal-arrow" aria-hidden="true"/>
        </a>)}</div>
      </section>)}
      {!words.length&&<details className="portal-roles"><summary>Más puestos y servicios</summary><div>{others.map(([key,name])=><a href={appHref(key)} key={key}>{name}<ArrowRight size={15}/></a>)}</div></details>}
      <footer><ClipboardCheck size={15}/> Entorno de demostración · Datos simulados</footer>
    </div>
  </main>;
}
