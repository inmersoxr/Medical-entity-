import React from 'react';
import {ChevronRight,ClipboardList,MapPin} from 'lucide-react';

const spaces={
  ward:['Camas y estancias',['Bed','Admission','Episode','Patient','Staff'],'Acondicionamiento',['CleaningTask','Inspection']],
  nursing:['Pacientes y camas',['Admission','Episode','Patient','Bed'],'Tareas e indicaciones',['CareTask','NursingTask','CareRecord','CareOrder','Staff']],
  icu:['Cuidados y camas',['Bed','Episode','Patient','Staff'],'Controles',['CareTask','CareRecord','CareOrder','Staff']],
  consulting:['Profesionales y horarios',['ProfessionalReference','Slot','Appointment'],'Actividad de consulta',['ConsultingOffice']],
  theatre:['Agenda y preparación',['OperatingRoom','SurgerySchedule','SurgeryRequest','Episode','SurgicalTeam','CareTask','SterileKit','Staff','StaffTeam'],'Recursos y acondicionamiento',['Equipment','CleaningTask','Inspection']],
  pharmacy:['Inventario y reposición',['Inventory','StockMovement','Purchase'],'Dispensación y aforo',['Prescription','Sensor','Observation']],
  lab:['Órdenes y muestras',['DiagnosticOrder','LabSample','Equipment'],'Resultados y validación',['DiagnosticResult']],
  sterile:['Instrumental y recursos',['SterileKit','Equipment'],'Preparación quirúrgica',['CareTask','SurgerySchedule']],
  emergency:['Boxes y recursos',['EmergencyBox','Equipment'],'Atención y traslados',['EmergencyVisit','Admission','CareTask']],
  imaging:['Equipos y estudios',['Equipment','DiagnosticOrder','DiagnosticResult'],'Disponibilidad y mantenimiento',['WorkOrder','Inspection']],
  equipment:['Equipo y mantenimiento',['Equipment','WorkOrder','Inspection'],'Estudios asociados',['DiagnosticOrder','DiagnosticResult']],
  general:['Espacios y recursos',['Room','Bed','OperatingRoom','ConsultingOffice','Elevator','Equipment','Camera','Sensor','Staff'],
    'Actividad y tareas',['Episode','Admission','Appointment','SurgerySchedule','CleaningTask','CareTask','WorkOrder','AccessIncident']]
};

const labels={
  'ocupada':'Ocupada','por limpiar':'Pendiente de limpieza','sucia':'Pendiente de limpieza',
  'en limpieza':'En limpieza','por inspeccionar':'Pendiente de inspección','inspección':'Pendiente de inspección',
  'fuera de servicio':'Fuera de servicio','reservada':'Reservada','disponible':'Disponible'
};
const dateTime=value=>value&&value.slice(0,16).replace('T',' ');

export function SpatialContext({item,related,path,world,open}) {
  const variant=item.type==='OperatingRoom'?'theatre':item.type==='Equipment'?'equipment':
    item.type==='ConsultingOffice'?'consulting':item.type==='Bed'?'ward':item.attributes.layout;
  const [first,firstTypes,second,secondTypes]=spaces[variant]||spaces.general;
  const clinicians=['medico','enfermeria','intensivos','anestesia','admisiones'].includes(world.role);
  const caseRecord=clinicians ? related.find(record=>['Episode','Admission'].includes(record.type) &&
    ['activa','ingresado','vigilancia UCI','hospitalizada','habitación confirmada'].includes(record.state.status)) : undefined;
  const patient=caseRecord&&world.entities.find(record=>record.type==='Patient'&&record.key===caseRecord.attributes.patient);
  const byType=(types)=>related.filter(record=>types.includes(record.type))
    .sort((a,b)=>Number(Boolean(b.actions?.length))-Number(Boolean(a.actions?.length)));
  const current=item.state;
  const responsible=related.filter(record=>record.type==='Staff');
  return <div className="space-dashboard">
    {path.length>0&&<p className="location-path"><MapPin size={15}/>{path.map(record=>record.attributes.name).join(' · ')}</p>}
    {current.capacity!==undefined&&<dl className="space-metrics">
      <div><dt>Disponibles</dt><dd>{current.availableBeds}</dd></div>
      <div><dt>Ocupadas</dt><dd>{current.occupiedBeds}</dd></div>
      <div><dt>Reservadas</dt><dd>{current.reservedBeds}</dd></div>
    </dl>}
    {caseRecord&&<div className="space-case">
      <button className="record-link" onClick={()=>open(patient?.key||caseRecord.key)}>{patient?.attributes.name||
        caseRecord.attributes.patientName||caseRecord.attributes.name}<ChevronRight size={16}/></button>
      {caseRecord.state.arrivedAt&&<p>Ingreso el {dateTime(caseRecord.state.arrivedAt)}</p>}
      {caseRecord.attributes.doctor&&<p>Profesional tratante · {caseRecord.attributes.doctor==='vega'?'Dra. Elena Vega':caseRecord.attributes.doctor}</p>}
      {(caseRecord.attributes.nursing||caseRecord.attributes.responsible)&&(()=>{
        const key=caseRecord.attributes.nursing||caseRecord.attributes.responsible;
        const who=world.entities.find(record=>record.key===key);
        return who?<button className="relation" onClick={()=>open(key)}>Enfermería · {who.attributes.name}<ChevronRight size={15}/></button>:<p>Enfermería · Estación responsable</p>;
      })()}
      {caseRecord.attributes.expectedDischarge&&<p>Alta estimada · {caseRecord.attributes.expectedDischarge}</p>}
      {caseRecord.attributes.instructions&&<p>{caseRecord.attributes.instructions}</p>}
    </div>}
    {responsible.length>0&&<details open className="related-space">
      <summary>Personal responsable</summary>
      {responsible.slice(0,4).map(record=><button key={record.key} className="relation" onClick={()=>open(record.key)}>
        <span>{record.attributes.name}<small>{record.attributes.responsibility}</small></span><ChevronRight size={14}/>
      </button>)}
    </details>}
    {[[first,byType(firstTypes).filter(record=>record.type!=='Staff')],[second,byType(secondTypes).filter(record=>record.type!=='Staff')]].filter(([,entries])=>entries.length).map(([title,entries])=>
      <details open className="related-space" key={title}>
        <summary>{title} <small>{entries.length}</small></summary>
        {entries.slice(0,7).map(record=><button key={record.key} className="relation" onClick={()=>open(record.key)}>
          <span>{record.attributes.name}{record.attributes.time&&<small>{record.attributes.time}</small>}</span>
          {(record.state.status||record.actions?.length>0)&&<small>{labels[record.state.status]||record.state.status||'Acción disponible'}</small>}
          <ChevronRight size={14}/>
        </button>)}
        {entries.length>7&&<details><summary>Ver otros {entries.length-7}</summary>{entries.slice(7).map(record=>
          <button className="relation" key={record.key} onClick={()=>open(record.key)}>{record.attributes.name}<ChevronRight size={14}/></button>)}
        </details>}
      </details>)}
    {!related.length&&<p className="empty"><ClipboardList size={16}/> Sin actividad relacionada para este perfil.</p>}
  </div>;
}
