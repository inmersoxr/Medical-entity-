import React,{useState} from 'react';
import {Activity,CalendarDays,ChevronRight,ClipboardList,MapPin,Users} from 'lucide-react';

export const departments={
  uci:['Cuidados intensivos',['intensivos'],['Admission','CareOrder','CareTask']],
  urgencias:['Emergencias',['urgencias','triaje','medicina-urgencias'],['EmergencyVisit','EmergencyBox']],
  enfermeria:['Enfermería',['enfermeria'],['NursingTask','CareTask','Admission']],
  admisiones:['Hospitalización y admisiones',['admisiones'],['Admission','Bed']],
  recepcion:['Recepción',['recepcion'],['Appointment','ReceptionTurn']],
  pacientes:['Atención al paciente',[],['Appointment','Invoice']],
  medico:['Consulta externa',['medico'],['Appointment','ConsultingOffice']],
  laboratorio:['Laboratorio',['laboratorio'],['DiagnosticOrder','DiagnosticResult']],
  imagenologia:['Imagenología',['imagenologia'],['DiagnosticOrder','DiagnosticResult','Equipment']],
  quirofano:['Cirugía',['quirofano','anestesia','esterilizacion'],['SurgerySchedule','OperatingRoom','SurgicalTeam']],
  farmacia:['Farmacia',['farmacia'],['Prescription','Inventory']],
  limpieza:['Limpieza hospitalaria',['limpieza'],['CleaningTask']],
  mantenimiento:['Mantenimiento biomédico',['mantenimiento'],['WorkOrder','Equipment']],
  seguridad:['Seguridad y accesos',['seguridad'],['Incident','AccessIncident','Camera']],
  logistica:['Logística',['logistica'],['ServiceRequest','StockMovement']],
  calidad:['Calidad',['calidad'],['Inspection']],
  finanzas:['Finanzas',['finanzas'],['Invoice','LedgerEntry']],
  abastecimiento:['Abastecimiento',['abastecimiento'],['Inventory','StockMovement']],
  compras:['Compras',['compras'],['Purchase']],
  personal:['Gestión de personal',[],['Shift']]
};

const departmentOf={paciente:'pacientes',vega:'medico',mora:'medico',intensivos:'uci','enfermeria-individual':'enfermeria',
  anestesia:'quirofano',esterilizacion:'quirofano',triaje:'urgencias','medicina-urgencias':'urgencias'};
export const departmentKey=actor=>departmentOf[actor]||actor;
const terminal=new Set(['alta','cerrada','resuelto','completada','dispensada','resultado publicado','publicado','finalizada','entregada','cancelada']);

export function Department({data,open,locate,back}) {
  const [tab,setTab]=useState('Resumen');
  const {label,staff,shifts,work,resources,measures}=data;
  const active=work.filter(item=>!terminal.has(item.state.status));
  const current=shifts.filter(item=>item.state.status==='activo');
  const planned=shifts.filter(item=>item.state.status==='programado');
  const renderRows=(items,Icon,action=open)=><div className="department-rows">{items.slice(0,10).map(item=>
    <button className="work-link" key={item.key} onClick={()=>action(item.key)}>
      <Icon size={17}/><span><strong>{item.attributes.name}</strong><small>{item.state.status}</small></span><ChevronRight size={16}/>
    </button>)}{!items.length&&<p className="empty">Sin registros en esta vista.</p>}</div>;
  return <section className="department-admin">
    <header><div><small>Dirección institucional</small><h2>{label}</h2></div><button className="outline" onClick={back}>Volver a Dirección</button></header>
    <div className="work-tabs" aria-label="Familias de gestión">{['Resumen','Personal y turnos','Actividad','Espacios y recursos'].map(name=>
      <button aria-pressed={tab===name} key={name} onClick={()=>setTab(name)}>{name}</button>)}</div>
    <div className="clinical-metrics app-metrics">{[
      ['Personas asignadas',staff.length,Users],['Turnos activos',current.length,CalendarDays],
      ['Turnos programados',planned.length,CalendarDays],['Registros activos',active.length,Activity]
    ].map(([name,count,Icon])=><div key={name}><Icon size={18}/><strong>{count}</strong><small>{name}</small></div>)}</div>
    {tab==='Resumen'&&<div className="doctor-body">
      <section className="panel work-list"><header><h2>Actividad del departamento</h2></header>{renderRows(active,ClipboardList)}</section>
      <section className="panel work-list"><header><h2>Recursos operativos</h2></header>
        {Object.entries(measures||{}).map(([name,value])=><div className="department-measure" key={name}><span>{name}</span><strong>{value}</strong></div>)}
        {renderRows(resources,MapPin,locate)}
      </section>
    </div>}
    {tab==='Personal y turnos'&&<div className="doctor-body"><section className="panel work-list">
      <header><h2>Asignaciones</h2></header>{renderRows(staff,Users)}</section><section className="panel work-list">
      <header><h2>Cobertura</h2></header>{renderRows([...current,...planned],CalendarDays)}</section></div>}
    {tab==='Actividad'&&<section className="panel work-list"><header><h2>Actividad reciente</h2></header>{renderRows(work,ClipboardList)}</section>}
    {tab==='Espacios y recursos'&&<section className="panel work-list"><header><h2>Espacios y recursos</h2></header>{renderRows(resources,MapPin,locate)}</section>}
  </section>;
}

export function departmentData(world,key) {
  const [label,units,types]=departments[key];
  const roles=new Set(units);
  const items=world.entities;
  const resources=items.filter(item=>{
    if (!['Room','Equipment','Inventory','OperatingRoom','EmergencyBox','ConsultingOffice'].includes(item.type)) return false;
    if (key==='urgencias') return item.type==='EmergencyBox'||['urgencias','emergencias-pb'].includes(item.key);
    return roles.has(item.attributes.unit)||roles.has(item.attributes.department)||
      (key==='quirofano'&&item.type==='OperatingRoom')||types.includes(item.type);
  });
  const locations=new Set(resources.map(item=>item.key));
  const staff=items.filter(item=>item.type==='Staff'&&roles.has(item.attributes.unit));
  const staffKeys=new Set(staff.map(item=>item.key));
  const shifts=items.filter(item=>item.type==='Shift'&&(roles.has(item.attributes.unit)||staffKeys.has(item.state.staffId)));
  const work=items.filter(item=>{
    if(!types.includes(item.type)||['Bed','Equipment','Camera','ConsultingOffice','EmergencyBox'].includes(item.type)) return false;
    if(['DiagnosticOrder','DiagnosticResult','CareTask'].includes(item.type)) return roles.has(item.attributes.department);
    if(item.type==='StockMovement'&&key==='logistica') return locations.has(item.attributes.parent);
    return true;
  }).reverse();
  const emergencies=work.filter(item=>item.type==='EmergencyVisit');
  const waits=emergencies.filter(item=>item.state.startedAt&&item.state.arrivedAt)
    .map(item=>Math.max(0,(Date.parse(item.state.startedAt)-Date.parse(item.state.arrivedAt))/60000));
  const emergency=key==='urgencias'?{
    'Capacidad de boxes':resources.filter(item=>item.type==='EmergencyBox').length,
    'Boxes ocupados':resources.filter(item=>item.type==='EmergencyBox'&&item.state.status==='ocupado').length,
    'Boxes disponibles':resources.filter(item=>item.type==='EmergencyBox'&&item.state.status==='disponible').length,
    'Pacientes en espera':emergencies.filter(item=>['registrada','en triaje','clasificada'].includes(item.state.status)).length,
    'Espera media registrada':waits.length?Math.round(waits.reduce((sum,value)=>sum+value,0)/waits.length)+' min':'Sin medición',
    'Atenciones registradas':emergencies.length
  }:null;
  return {label,staff,shifts,work,resources,measures:emergency};
}
