import React from 'react';
import {
  Activity, ArrowRight, BedDouble, Building2, CalendarDays, ClipboardCheck, Cross,
  FlaskConical, HeartPulse, Pill, Radio, ScanLine, Shield, Stethoscope, Users, Wrench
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
  return <main className="app-portal">
    <header className="portal-masthead">
      <div className="portal-brand"><Cross fill="currentColor" aria-hidden="true"/><span><strong>Clínica<br/>Santa Ana</strong><small>Entity Healthcare</small></span></div>
      <button className="outline" onClick={openSession}><Users size={17}/> Sesión compartida</button>
    </header>
    <div className="portal-content">
      <div className="portal-title"><div><h1>Ecosistema hospitalario</h1><p>Selecciona una aplicación para comenzar.</p></div></div>
      {groups.map(([title,apps])=><section className="portal-group" key={title} aria-label={title}>
        <h2>{title}</h2>
        <div className="portal-apps">{apps.map(([actor,label,description,Icon])=><a className="portal-entry" href={appHref(actor)} key={actor}>
          <span className="portal-icon"><Icon size={25} strokeWidth={1.75}/></span>
          <span><strong>{label}</strong><small>{description}</small></span>
          <ArrowRight size={17} className="portal-arrow" aria-hidden="true"/>
        </a>)}</div>
      </section>)}
      <footer><ClipboardCheck size={15}/> Entorno de demostración · Datos simulados</footer>
    </div>
  </main>;
}
