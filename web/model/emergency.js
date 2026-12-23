const role={reception:'urgencias',nurse:'triaje',doctor:'medicina-urgencias'};
const visit='EmergencyVisit';
const states=['en atención','en observación'];
const check=(condition,error)=>{if(!condition)throw Error(error);};
const rule=(role,kind,before,after,label,run,options,input)=>({role,kind,before,after,label,run,options,input});
const visitRule=(who,before,after,label,run,options,input)=>rule(who,visit,before,after,label,run,options,input);
const identity={label:'Nombre ficticio del paciente'};
const note={label:'Nota clínica de simulación'};
const priorities=['inmediata','prioritaria','estándar'];
const outcomes=['Alta','Hospitalización','Traslado','Cirugía','UCI'];
const details=ctx=>{const {patient,patientName,parent}=ctx.entity.attributes;return {patient,patientName,parent,subject:ctx.entity.key};};
function register(channel) {
  return ctx=>{
    const name=String(ctx.option??'').trim();
    check(name.length>=3&&name.length<=90,'Registra un nombre ficticio de 3 a 90 caracteres');
    const patient=ctx.add('Patient',name,'registrado',{synthetic:true,parent:'emergencias-pb'});
    ctx.add(visit,'Atención urgente · '+name,'registrada',
      {patient:patient.key,patientName:name,parent:'emergencias-pb',channel,synthetic:true},
      {arrivedAt:ctx.next.clock.at});
    if (channel==='ambulancia')
      ctx.add('Intervention','Aviso de llegada por acceso de ambulancias','registrada',
        {parent:'emergencias-pb',source:'camara-acceso',recordedAt:ctx.next.clock.at});

  };
}
function classify(ctx) {
  const priority=ctx.option;
  check(priorities.includes(priority),'Selecciona una prioridad registrada por Triaje');
  ctx.update(ctx.entity.key,{priority,triagedAt:ctx.next.clock.at,triagedBy:ctx.actor.key});
}
function listChoices(values) {
  return ()=>values.map(value=>({key:value,name:value,available:true}));
}
function boxChoices({entities}) {
  return Object.values(entities).filter(item=>item.type==='EmergencyBox').map(item=>
    ({key:item.key,name:item.attributes.name,status:item.state.status,available:item.state.status==='disponible'}));
}
function recordNote(kind) {
  return ctx=>{
    const summary=String(ctx.option??'').trim();
    check(summary.length>=8&&summary.length<=500,'Añade una nota ficticia de 8 a 500 caracteres');
    ctx.add('CareRecord',kind,'registrado',{...details(ctx),department:'urgencias',author:ctx.actor.key,summary});
  };
}
function order(department) {
  return ctx=>{
    check(!ctx.list('DiagnosticOrder').some(item=>item.attributes.encounter===ctx.entity.key&&item.attributes.department===department),
      'Ya existe una orden de este servicio para la atención actual');
    ctx.add('DiagnosticOrder','Orden urgente de '+department,'solicitada',{
      ...details(ctx),encounter:ctx.entity.key,department,parent:department==='laboratorio'?'laboratorio-t3':'diagnostico',
      emergency:true,priority:ctx.entity.state.priority
    });
  };
}
function finish(ctx) {
  const outcome=ctx.option;
  check(outcomes.includes(outcome),'Selecciona un destino asistencial');
  const {patient,patientName,subject}=details(ctx);
  const box=ctx.read(ctx.entity.state.box);
  check(box?.state.visit===subject,'El box debe estar asignado a esta atención');
  if (['Hospitalización','UCI'].includes(outcome)) {
    const critical=outcome==='UCI';
    const bed=ctx.list('Bed').find(item=>item.state.status==='disponible'&&
      (critical?item.attributes.parent==='uci':item.attributes.parent.startsWith('habitacion-demo-')));
    check(bed,'El servicio de destino tiene que contar con una cama disponible');
    ctx.update(bed.key,{status:'ocupada',patient},{});
    const admission=ctx.add('Admission','Ingreso desde Emergencias · '+patientName,'activa',
      {parent:bed.attributes.parent,bed:bed.key,patient,patientName,subject,department:critical?'intensivos':'enfermeria',
        staffId:'enf-santos',arrivedAt:ctx.next.clock.at},{bed:bed.key});
    ctx.add('NursingTask','Recepción y seguimiento desde Emergencias','pendiente',
      {parent:bed.attributes.parent,patient,patientName,bed:bed.key,admission:admission.key,staffId:'enf-santos'});
    ctx.update(ctx.entity.key,{destination:admission.key},{});
  }
  if (outcome==='Cirugía') ctx.add('SurgeryRequest','Valoración quirúrgica urgente · '+patientName,'solicitada',
    {parent:'cirugia',patient,patientName,subject,emergency:true,compatibility:'general',window:'09:30–10:30'});
  if (outcome==='Traslado') ctx.add('ServiceRequest','Coordinar traslado asistencial · '+patientName,'solicitada',
    {parent:'emergencias-pb',patient,subject,department:'logistica',service:'Traslado',quantity:1,priority:'urgente'});
  if (outcome==='Alta') ctx.add('ClinicalDocument','Alta de Emergencias · simulación','emitido',
    {patient,subject,parent:'emergencias-pb',summary:'Decisión registrada por el equipo médico en el entorno sintético.'});
  ctx.update(box.key,{status:'por limpiar',visit:null},{});
  ctx.add('CleaningTask','Acondicionar · '+box.attributes.name,'asignada',{subject:box.key,parent:box.key,priority:'urgente'});
  ctx.update(ctx.entity.key,{outcome,leftAt:ctx.next.clock.at},{parent:'emergencias-pb'});
}

export const emergencyRules={
  urg_registrar:rule(role.reception,'EmergencyDesk','operativo',null,'Registrar llegada sin cita',register('sin cita'),undefined,identity),
  urg_ambulancia:rule(role.reception,'EmergencyDesk','operativo',null,'Registrar llegada en ambulancia',register('ambulancia'),undefined,identity),
  urg_iniciar_triaje:visitRule(role.nurse,'registrada','en triaje','Iniciar triaje'),
  urg_priorizar:visitRule(role.nurse,'en triaje','clasificada','Registrar prioridad',classify,listChoices(priorities)),
  urg_asignar:visitRule(role.nurse,'clasificada','asignada','Asignar box y equipo',ctx=>{
    ctx.update(ctx.option,{status:'ocupado',visit:ctx.entity.key},{});
    ctx.update(ctx.entity.key,{box:ctx.option,staffId:ctx.actor.key,assignedAt:ctx.next.clock.at,physician:role.doctor},{parent:ctx.option});
  },boxChoices),
  urg_atender:visitRule(role.doctor,'asignada','en atención','Iniciar atención médica',ctx=>ctx.update(ctx.entity.key,{startedAt:ctx.next.clock.at})),
  urg_nota:visitRule(role.doctor,states,null,'Documentar atención',recordNote('Nota médica de Emergencias'),undefined,note),
  urg_enfermeria:visitRule(role.nurse,['asignada',...states],null,'Registrar cuidado',recordNote('Seguimiento de enfermería'),undefined,note),
  urg_laboratorio:visitRule(role.doctor,states,null,'Solicitar laboratorio urgente',order('laboratorio')),
  urg_imagenologia:visitRule(role.doctor,states,null,'Solicitar imagen urgente',order('imagenologia')),
  urg_receta:visitRule(role.doctor,states,null,'Enviar prescripción simulada a Farmacia',ctx=>{
    check(!ctx.list('Prescription').some(item=>item.attributes.subject===ctx.entity.key),'Ya existe una receta para esta atención');
    ctx.add('Prescription','Prescripción de Emergencias','prescrita',
      {...details(ctx),emergency:true,parent:'farmacia',medication:'Suministro demo',quantity:1,instructions:'Registro ficticio sin uso clínico.'});
  }),
  urg_observar:visitRule(role.doctor,'en atención','en observación','Pasar a observación'),
  urg_resolver:visitRule(role.doctor,states,'cerrada','Registrar destino asistencial',finish,listChoices(outcomes)),
  urg_liberar:rule('calidad','EmergencyBox','por inspeccionar','disponible','Liberar box tras inspección',ctx=>
    ctx.add('Inspection','Inspección de box · '+ctx.entity.attributes.name,'aprobada',{subject:ctx.entity.key,parent:ctx.entity.key}))
};
