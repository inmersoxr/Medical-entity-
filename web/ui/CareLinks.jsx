import React from 'react';
import {ChevronRight,ClipboardCheck,FileText} from 'lucide-react';

// Resolve the care context strictly from this participant's authorized projection.
export function CareLinks({world,item,open}) {
  const {attributes:a,type,key}=item;
  const encounter=['Appointment','EmergencyVisit'].includes(type)?key:a.encounter;
  const links=[];
  function link(target,name,detail){
    if(target&&target.key!==key)links.push({target,name,detail});
  }
  if(encounter&&['Appointment','EmergencyVisit','DiagnosticOrder','DiagnosticResult'].includes(type)){
    const related=world.entities.filter(i=>i.attributes.encounter===encounter&&i.attributes.patient===a.patient);
    const encounterItem=world.entities.find(i=>i.key===encounter&&i.attributes.patient===a.patient);
    if(['DiagnosticOrder','DiagnosticResult'].includes(type))
      link(encounterItem,encounterItem?.attributes.name,encounterItem?.state.status);
    for(const [department,title] of [['laboratorio','Laboratorio'],['imagenologia','Imagenología']]){
      const order=related.find(i=>i.type==='DiagnosticOrder'&&i.attributes.department===department);
      const result=related.find(i=>i.type==='DiagnosticResult'&&i.attributes.department===department);
      if(result)link(result,title,'Informe · '+result.state.status);
      else if(order)link(order,title,world.role==='medico'?'Informe pendiente':order.state.status);
    }
  }
  if(type==='Appointment'&&world.role==='paciente'){
    const receipt=world.entities.find(i=>i.type==='Invoice'&&i.attributes.appointment===key);
    link(receipt,'Comprobante de consulta',receipt&&'$'+receipt.attributes.amount.toFixed(2)+' USD');
  }
  if(['Episode','Admission'].includes(type)){
    for(const task of world.entities.filter(i=>['NursingTask','CareTask','CareOrder','Invoice','ClinicalDocument','Prescription'].includes(i.type)&&
      [i.attributes.subject,i.attributes.admission].includes(key)&&i.actions.length)){
      link(task,task.attributes.name,task.actions[0].label);
    }
  }
  if(type==='CareTask'||type==='NursingTask'){
    const parent=world.entities.find(i=>i.key===(a.admission||a.subject)&&['Episode','Admission'].includes(i.type));
    link(parent,parent?.attributes.name,parent?.state.status);
  }
  if(!links.length)return null;
  return <div className="care-links">{links.map(({target,name,detail})=>
    <button className="work-link" key={target.key} onClick={()=>open(target.key)}>
      {target.type==='DiagnosticResult'||target.type==='Invoice'?<FileText size={17}/>:<ClipboardCheck size={17}/>}
      <span><strong>{name}</strong><small>{detail}</small></span><ChevronRight size={16}/>
    </button>)}</div>;
}
