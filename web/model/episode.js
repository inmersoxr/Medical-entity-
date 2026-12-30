import { detectionFor } from './spatial-observations.js';

// Shared surgical pathway. The institutional copy coordinates resources.
const step = (role, kind, before, after, label, run, options) => ({role, kind, before, after, label, run, options});
const episode = (role, before, after, label, run, options) => step(role,'Episode',before,after,label,run,options);
const requireState = (item, value) => item?.state.status === value;
function check(condition, message) {
  if (!condition) throw Error(message);
}
const stamp = ctx => ctx.next.clock.at;
const active = ctx => ctx.read(ctx.entity.key);
const details = ctx => {
  const {patient,doctor}=ctx.entity.attributes;
  return {patient,doctor,subject:ctx.entity.key,parent:ctx.entity.attributes.parent};
};
const notify = (ctx,name) => ctx.add('Notification',name,'nueva',details(ctx));
const echo = ctx => ctx.send(ctx.entity.attributes.doctor,active(ctx));
const course = ctx => ctx.send('santaana',active(ctx));
const beds = (entities, unit) => Object.values(entities).filter(item=>item.type==='Bed' &&
  (unit==='uci' ? item.attributes.parent==='uci' : ['habitacion2','sala'].includes(item.attributes.parent)));
function alternatives(items) {
  return items.map(item=>({key:item.key,name:item.attributes.name,status:item.state.status,available:requireState(item,'disponible')}));
}

export const episodeRules = {
  completar_revision: step('medico','Appointment','revisión pendiente','revisión completada',
    'Completar revisión diagnóstica',ctx=>{
      const reports=ctx.list('DiagnosticResult').filter(e=>e.attributes.encounter===ctx.entity.attributes.encounter);
      check(new Set(reports.map(report=>report.attributes.department)).size===2,'Faltan los dos informes autorizados');
      course(ctx);
      ctx.add('ClinicalNote','Conclusión de la segunda consulta','registrada',{
        ...details(ctx),encounter:ctx.entity.key,
        summary:'En la revisión se explica el hallazgo simulado de vesícula y se propone cirugía programada.'
      });
    }),
  abrir_episodio: step('medico','Appointment','revisión completada','cirugía solicitada',
    'Solicitar cirugía del episodio',ctx=>{
      course(ctx);
      const item=ctx.add('Episode','Episodio quirúrgico · '+(ctx.entity.attributes.patientName??'Paciente demo'),'solicitado',{
        ...details(ctx),patientName:ctx.entity.attributes.patientName,encounter:ctx.entity.key,office:ctx.entity.attributes.office,date:'2026-12-08',window:'09:30–10:30',compatibility:'general'
      });
      ctx.send('santaana',item);
    }),
  reservar_sala_episodio: episode('quirofano','solicitado','sala reservada','Reservar sala compatible',ctx=>{
    ctx.update(ctx.option,{status:'reservado',episode:ctx.entity.key});
    ctx.update(ctx.entity.key,{room:ctx.option,roomLabel:ctx.read(ctx.option).attributes.name},{parent:ctx.option});
    echo(ctx);
  },({entities,entity})=>alternatives(Object.values(entities).filter(item=>item.type==='OperatingRoom' &&
    item.attributes.compatibility===entity.attributes.compatibility && item.attributes.window===entity.attributes.window))),
  reservar_recursos_episodio: episode('quirofano','sala reservada','programado','Coordinar personal, instrumental y cama UCI',ctx=>{
    const {room}=ctx.entity.state;
    const discharge=new Date(ctx.entity.attributes.date+'T12:00:00Z');
    discharge.setUTCDate(discharge.getUTCDate()+3);
    const equipment=ctx.list('Equipment').find(item=>item.attributes.parent===room && requireState(item,'operativo'));
    const team=ctx.list('SurgicalTeam').find(item=>requireState(item,'disponible') &&
      item.attributes.window===ctx.entity.attributes.window);
    const kit=ctx.read('kit');
    const bed=ctx.read(ctx.option);
    const ward=beds(ctx.world.entities,'sala').find(item=>requireState(item,'disponible'));
    check(ward,'Selecciona una fecha con habitación disponible');
    check(equipment&&team&&kit&&!kit.state.episode,'Verifica el monitor, el equipo de turno y el instrumental');
    ctx.update(team.key,{status:'asignado',episode:ctx.entity.key});
    ctx.update(kit.key,{episode:ctx.entity.key});
    ctx.update(bed.key,{status:'reservada',episode:ctx.entity.key});
    ctx.update(ward.key,{status:'reservada',episode:ctx.entity.key});
    ctx.update(ctx.entity.key,{bed:bed.key,ward:ward.key,team:team.key,kit:kit.key,equipment:equipment.key,
      code:crypto.randomUUID()}, {arrival:'06:30',documents:'Identificación y confirmación de ingreso',
        expectedDischarge:discharge.toISOString().slice(0,10),nursing:'enf-santos'});
    ctx.add('Reminder','Indicaciones preoperatorias','programado',{
      ...details(ctx),due:'2026-12-07T18:00:00-05:00',department:'paciente',trigger:'preoperatorio'
    });
    const current=active(ctx);
    for (const [department,name,parent] of [
      ['anestesia','Evaluación preanestésica',room],['esterilizacion','Preparación de instrumental',room],
      ['enfermeria','Verificación de cama posoperatoria',bed.attributes.parent]
    ]) ctx.add('CareTask',name,'pendiente',{...details(ctx),department,parent,...(department==='enfermeria'?{staffId:'enf-santos'}:{})});
    ctx.add('SurgerySchedule','Cirugía programada · 09:30','programada',{
      ...details(ctx),parent:room,date:current.attributes.date,time:'09:30',room,bed:bed.key,equipment:equipment.key
    });
    echo(ctx);
  },({entities})=>alternatives(beds(entities,'uci'))),
  confirmar_plan_quirurgico: {
    ...episode('medico','programado',null,'Confirmar fecha y recursos quirúrgicos',ctx=>{
      ctx.update(ctx.entity.key,{physicianConfirmedAt:stamp(ctx)});
      course(ctx);
      ctx.send('santaana',ctx.add('Notification','Cirugía confirmada por la médica','nueva',{
        ...details(ctx),summary:'Fecha programada '+ctx.entity.attributes.date+' · ingreso '+ctx.entity.attributes.arrival
      }));
    }),
    eligible:entity=>!entity.state.physicianConfirmedAt
  },
  evaluar_agenda: step('anestesia','CareTask','por evaluar','completada','Registrar evaluación preanestésica',ctx=>{
    const {subject,department,patient}=ctx.entity.attributes;
    const schedule=ctx.read(subject);
    check(department==='anestesia'&&schedule?.type==='SurgerySchedule'&&schedule.attributes.patient===patient&&
      requireState(schedule,'programada')&&!schedule.state.anesthesia,'Revisa la programación de la intervención');
    ctx.update(subject,{anesthesia:true,assessedAt:stamp(ctx)});
    ctx.add('CareRecord','Evaluación previa registrada · '+ctx.entity.attributes.patientName,'registrado',{
      ...ctx.entity.attributes,recordedAt:stamp(ctx)
    });
  }),
  evaluar_anestesia: step('anestesia','CareTask','pendiente','completada','Validar evaluación preanestésica',ctx=>{
    const target=ctx.read(ctx.entity.attributes.subject);
    check(requireState(target,'programado'),'El episodio ya pasó la evaluación inicial');
    ctx.update(target.key,{anesthesia:true},{
      instructions:'Demostración. Confirma con Anestesiología el ayuno y la medicación habitual. Presenta tu identificación a las 06:30.'
    });
    ctx.add('CareRecord','Evaluación preanestésica · simulada','registrado',{
      ...target.attributes,subject:target.key,department:'anestesia',recordedAt:stamp(ctx)
    });
    ctx.send(target.attributes.doctor,ctx.read(target.key));
  }),
  esterilizar_episodio: step('esterilizacion','CareTask','pendiente','completada','Liberar lote estéril y verificar sala',ctx=>{
    const target=ctx.read(ctx.entity.attributes.subject);
    check(requireState(ctx.read(target.state.room),'reservado'),'La sala debe estar reservada');
    check(ctx.read(target.state.kit)?.state.episode===target.key,'El instrumental debe estar asignado al episodio');
    ctx.update(target.state.kit,{status:'estéril',validatedAt:stamp(ctx)});
    ctx.update(target.key,{sterile:true});
    ctx.send(target.attributes.doctor,ctx.read(target.key));
  }),
  verificar_cama_episodio: step('enfermeria','CareTask','pendiente','completada','Verificar cama UCI y habitación',ctx=>{
    const target=ctx.read(ctx.entity.attributes.subject);
    check(requireState(ctx.read(target.state.bed),'reservada')&&requireState(ctx.read(target.state.ward),'reservada'),
      'Confirma primero que ambas camas estén reservadas');
    ctx.update(target.key,{bedsChecked:true});
    ctx.send(target.attributes.doctor,ctx.read(target.key));
  }),
  ingreso_quirurgico: episode('admisiones','programado','ingresado','Confirmar ingreso quirúrgico',ctx=>{
    const {state,attributes}=ctx.entity;
    check(ctx.option===state.code,'Comprueba el código QR quirúrgico');
    check(state.physicianConfirmedAt,'La médica debe confirmar la programación');
    check(stamp(ctx).slice(0,10)>=attributes.date,'El ingreso corresponde a la fecha programada');
    const ward=ctx.read(state.ward);
    check(requireState(ward,'reservada'),'La habitación debe estar reservada');
    ctx.update(ward.key,{status:'ocupada'});
    ctx.update(ctx.entity.key,{arrivedAt:stamp(ctx)},{parent:ward.attributes.parent});
    ctx.add('CareTask','Acompañamiento y preparación preoperatoria','asignada',{
      ...details(ctx),department:'enfermeria',staffId:'enf-santos',parent:ward.attributes.parent
    });
    notify(ctx,'Ingreso quirúrgico confirmado');
    echo(ctx);
  }),
  completar_preoperatorio: step('enfermeria','CareTask','asignada','completada','Acompañar y registrar controles preoperatorios',ctx=>{
    const target=ctx.read(ctx.entity.attributes.subject);
    check(requireState(target,'ingresado'),'Admisiones debe confirmar el ingreso');
    const values={temperatura:36.6,presion:'118/76',pulso:76,saturacion:98};
    ctx.update(target.key,{preop:true});
    const record=ctx.add('CareRecord','Controles preoperatorios · simulados','registrado',{
      patient:target.attributes.patient,doctor:target.attributes.doctor,subject:target.key,department:'enfermeria',
      staff:ctx.actor.key,recordedAt:stamp(ctx),evidence:Object.entries(values)
    });
    ctx.send(target.attributes.doctor,record);
    ctx.send(target.attributes.doctor,ctx.read(target.key));
  }),
  aprobar_preparacion_episodio: episode('quirofano','ingresado','preparado','Autorizar traslado al quirófano',ctx=>{
    const {state}=ctx.entity;
    check(state.anesthesia&&state.sterile&&state.bedsChecked&&state.preop,'Faltan verificaciones preoperatorias');
    check(requireState(ctx.read(state.equipment),'operativo')&&requireState(ctx.read(state.team),'asignado'),
      'Confirma equipo biomédico y personal disponible');
    ctx.add('CareTask','Trasladar al quirófano','para traslado',{
      ...details(ctx),department:'enfermeria',staffId:'enf-santos',parent:state.room
    });
    echo(ctx);
  }),
  traslado_quirofano: step('enfermeria','CareTask','para traslado','completada','Trasladar al quirófano',ctx=>{
    const target=ctx.read(ctx.entity.attributes.subject);
    check(requireState(target,'preparado'),'Coordinación debe autorizar el traslado');
    ctx.update(target.state.ward,{status:'reservada'});
    ctx.update(target.key,{status:'trasladado',transferredAt:stamp(ctx)},{parent:target.state.room});
    ctx.send(target.attributes.doctor,ctx.read(target.key));
  }),
  iniciar_episodio: episode('quirofano','trasladado','en intervención','Confirmar equipo presente e iniciar intervención',ctx=>{
    const {state}=ctx.entity;
    check(requireState(ctx.read(state.room),'reservado')&&requireState(ctx.read(state.team),'asignado')&&
      requireState(ctx.read(state.kit),'estéril')&&requireState(ctx.read(state.equipment),'operativo'),
      'Verifica recursos asignados antes de ocupar la sala');
    ctx.update(state.room,{status:'ocupado',inUseSince:stamp(ctx)});
    ctx.update(ctx.entity.key,{startedAt:stamp(ctx),teamPresentAt:stamp(ctx)});
    echo(ctx);
  }),
  registrar_control_intraoperatorio: {
    ...episode('anestesia','en intervención',null,'Registrar observación intraoperatoria simulada',ctx=>{
      const record=ctx.add('CareRecord','Control intraoperatorio · simulado','registrado',{
        ...details(ctx),department:'anestesia',staff:ctx.actor.key,recordedAt:stamp(ctx),
        evidence:[['Pulso',72],['Saturación',98]],summary:'Registro simulado para el episodio.'
      });
      ctx.update(ctx.entity.key,{intraopAt:stamp(ctx)});
      ctx.send(ctx.entity.attributes.doctor,record);
      echo(ctx);
    }),
    eligible:entity=>!entity.state.intraopAt
  },
  nota_intervencion: episode('medico','en intervención','intervención documentada','Firmar registro de intervención',ctx=>{
    const text=String(ctx.option??'').trim();
    check(text.length>=12&&text.length<=500,'Registra entre 12 y 500 caracteres de información sintética');
    ctx.add('CareRecord','Registro de intervención · simulado','registrado',{
      ...details(ctx),department:'quirofano',staff:ctx.actor.key,recordedAt:stamp(ctx),summary:text
    });
    course(ctx);
  }),
  terminar_episodio: episode('quirofano','intervención documentada','traslado UCI autorizado','Concluir y autorizar traslado a UCI',ctx=>{
    const {state}=ctx.entity;
    check(state.intraopAt,'Anestesiología debe registrar el control de la intervención');
    check(requireState(ctx.read(state.bed),'reservada'),'La cama UCI debe estar reservada');
    const elapsedMinutes=Math.max(0,(Date.parse(stamp(ctx))-Date.parse(state.startedAt))/60000);
    ctx.update(ctx.entity.key,{endedAt:stamp(ctx),elapsedMinutes});
    ctx.update(state.room,{status:'por limpiar',lastUseMinutes:elapsedMinutes});
    ctx.update(state.team,{status:'disponible',episode:null});
    ctx.update(state.kit,{status:'pendiente',episode:null});
    ctx.add('CleaningTask','Acondicionar sala tras intervención','asignada',{
      ...details(ctx),subject:state.room,parent:state.room,protocol:'pr-qx',priority:'alta'
    });
    ctx.add('CareTask','Recibir en UCI','recepción UCI',{...details(ctx),department:'intensivos',
      parent:ctx.read(state.bed).attributes.parent});
    for (const entry of ctx.list('SurgerySchedule')) {
      if (entry.attributes.subject===ctx.entity.key) ctx.update(entry.key,{status:'completada'});
    }
    echo(ctx);
  }),
  recibir_uci: step('intensivos','CareTask','recepción UCI','completada','Recibir en UCI',ctx=>{
    const target=ctx.read(ctx.entity.attributes.subject);
    const bed=ctx.read(target.state.bed);
    check(requireState(target,'traslado UCI autorizado')&&requireState(bed,'reservada'),'Confirma traslado y cama reservada');
    ctx.update(bed.key,{status:'ocupada'});
    ctx.update(target.key,{status:'vigilancia UCI',admittedUciAt:stamp(ctx)},{parent:bed.attributes.parent});
    ctx.send(target.attributes.doctor,ctx.read(target.key));
  }),
  control_vital: episode('intensivos','vigilancia UCI',null,'Registrar control de signos simulados',ctx=>{
    const observation=ctx.option;
    const values=observation==='estable' ?
      {temperatura:36.7,presion:'117/75',pulso:74,saturacion:98} :
      {temperatura:36.8,presion:'121/78',pulso:81,saturacion:97};
    const record=ctx.add('CareRecord','Control vital en UCI · simulado','registrado',{
      ...details(ctx),department:'intensivos',staff:ctx.actor.key,recordedAt:stamp(ctx),
      summary:observation==='estable'?'Control simulado estable.':'Control simulado inicial.',
      evidence:Object.entries(values)
    });
    ctx.update(ctx.entity.key,{vitals:(ctx.entity.state.vitals??0)+1});
    ctx.send(ctx.entity.attributes.doctor,record);
    echo(ctx);
  },()=>[
    {key:'inicial',name:'Control inicial',available:true},
    {key:'estable',name:'Control estable',available:true}
  ]),
  indicar_cuidado: episode('medico','vigilancia UCI',null,'Firmar orden de cuidado y farmacia',ctx=>{
    check(!ctx.list('CareOrder').some(item=>item.attributes.subject===ctx.entity.key && item.state.status!=='ejecutada'),
      'Ya hay una orden pendiente para este episodio');
    const item=ctx.add('CareOrder','Suministro posoperatorio · simulado','ordenada',{
      ...details(ctx),recordedAt:stamp(ctx),quantity:1,summary:'Insumo ficticio para registrar entrega y administración.'
    });
    ctx.send('santaana',item);
  }),
  preparar_cuidado: step('farmacia','CareOrder','ordenada','entregada','Entregar suministro a UCI',ctx=>{
    ctx.changeStock('stock',-ctx.entity.attributes.quantity,ctx.entity.key,'Salida a UCI');
    ctx.update(ctx.entity.key,{deliveredAt:stamp(ctx),deliveredBy:ctx.actor.key});
    echo(ctx);
  }),
  administrar_cuidado: step('intensivos','CareOrder','entregada','ejecutada','Confirmar administración simulada',ctx=>{
    ctx.update(ctx.entity.key,{executedAt:stamp(ctx),executedBy:ctx.actor.key});
    const record=ctx.add('CareRecord','Administración posoperatoria · simulada','registrado',{
      ...details(ctx),department:'intensivos',staff:ctx.actor.key,recordedAt:stamp(ctx),subject:ctx.entity.attributes.subject
    });
    ctx.send(ctx.entity.attributes.doctor,record);
    echo(ctx);
  }),
  autorizar_traslado_sala: episode('medico','vigilancia UCI','traslado a habitación autorizado','Autorizar traslado a habitación',ctx=>{
    check(ctx.entity.state.vitals>=2,'Registra al menos dos controles para revisar la evolución simulada');
    check(ctx.list('CareOrder').every(item=>item.attributes.subject!==ctx.entity.key || requireState(item,'ejecutada')),
      'Cierra la orden asistencial antes del traslado');
    course(ctx);
  }),
  confirmar_habitacion: episode('admisiones','traslado a habitación autorizado','habitación confirmada','Confirmar disponibilidad de habitación',ctx=>{
    const ward=ctx.read(ctx.entity.state.ward);
    check(requireState(ward,'reservada')&&ward.state.episode===ctx.entity.key,'La habitación debe estar reservada para este episodio');
    ctx.add('CareTask','Coordinar traslado a habitación','traslado de sala',{
      ...details(ctx),department:'enfermeria',staffId:'enf-santos',parent:ward.attributes.parent
    });
    echo(ctx);
  }),
  recibir_habitacion: step('enfermeria','CareTask','traslado de sala','completada','Registrar traslado y recepción en habitación',ctx=>{
    const target=ctx.read(ctx.entity.attributes.subject);
    const {ward,bed}=target.state;
    const destination=ctx.read(ward);
    check(requireState(target,'habitación confirmada')&&requireState(destination,'reservada')&&
      requireState(ctx.read(bed),'ocupada'),'Confirma la habitación y el origen del traslado');
    ctx.update(ward,{status:'ocupada'});
    ctx.update(bed,{status:'sucia',episode:null});
    ctx.update(target.key,{status:'hospitalizada',wardAt:stamp(ctx)},{parent:destination.attributes.parent});
    ctx.add('CleaningTask','Acondicionar cama UCI tras el traslado','asignada',{
      subject:bed,parent:ctx.read(bed).attributes.parent,protocol:'pr-limpieza',priority:'normal'
    });
    ctx.add('CareTask','Ronda de convalecencia','ronda de sala',{
      ...details(ctx),subject:target.key,department:'enfermeria',staffId:'enf-santos',parent:destination.attributes.parent
    });
    for (const [service,summary] of [
      ['Alimentación','Entregar bandeja de dieta aprobada por el equipo para el escenario.'],
      ['Lavandería','Entregar ropa limpia para la habitación asignada.']
    ]) ctx.add('ServiceRequest',service+' · habitación','solicitada',{
      subject:target.key,parent:destination.attributes.parent,service,quantity:1,summary
    });
    ctx.send(target.attributes.doctor,ctx.read(target.key));
  }),
  documentar_ronda_sala: step('enfermeria','CareTask','ronda de sala','completada','Registrar ronda de recuperación',ctx=>{
    const target=ctx.read(ctx.entity.attributes.subject);
    check(requireState(target,'hospitalizada'),'Confirma primero el traslado');
    const item=ctx.add('CareRecord','Ronda en habitación · simulada','registrado',{
      patient:target.attributes.patient,doctor:target.attributes.doctor,subject:target.key,
      parent:target.attributes.parent,department:'enfermeria',recordedAt:stamp(ctx),staff:ctx.actor.key,
      summary:'Se completa el control rutinario y se registra recuperación estable en la demostración.'
    });
    ctx.update(target.key,{wardRounds:(target.state.wardRounds??0)+1});
    ctx.send(target.attributes.doctor,item);
    ctx.send(target.attributes.doctor,ctx.read(target.key));
  }),
  autorizar_visita: episode('paciente','hospitalizada',null,'Autorizar visita de un familiar',ctx=>{
    check(!ctx.list('VisitGrant').some(item=>item.attributes.subject===ctx.entity.key&&requireState(item,'vigente')),
      'Ya existe una autorización vigente para este episodio');
    const date=stamp(ctx).slice(0,10);
    ctx.add('VisitGrant','Visita autorizada · familiar','vigente',{
      ...details(ctx),category:'familiar',start:date+'T10:00:00-05:00',end:date+'T12:00:00-05:00'
    },{code:crypto.randomUUID()});
  }),
  permanencia_restringida: {
    ...step('seguridad','Camera','activa',null,'Simular permanencia en acceso restringido',ctx=>{
      check(!ctx.list('AccessIncident').some(item=>item.attributes.source===ctx.entity.key && !requireState(item,'resuelto')),
        'Ya existe una intervención activa para esta cámara');
      const parent=ctx.entity.attributes.parent;
      const observation=ctx.add('Observation','Permanencia anónima en accesos restringidos','confirmada',{
        source:ctx.entity.key,parent,count:1,flow:0,samples:[1,1,1],threshold:10,dwellMinutes:12,observedAt:stamp(ctx),tracks:detectionFor(ctx.entity,true)
      });
      ctx.add('AccessIncident','Verificación presencial de acceso','abierto',{
        source:ctx.entity.key,parent,subject:observation.key,protocol:'Acceso a corredor asistencial'
      },{detectedAt:stamp(ctx)});
    }),
    eligible:entity=>entity.key==='camaraqx'
  },
  asignar_acceso: step('seguridad','AccessIncident','abierto','asignado','Asignar agente de seguridad',ctx=>{
    ctx.update(ctx.entity.key,{assignedAt:stamp(ctx),staffId:ctx.option});
  },({entities})=>Object.values(entities).filter(item=>item.type==='Staff'&&item.attributes.department==='Seguridad')
    .slice(0,6).map(item=>({key:item.key,name:item.attributes.name,available:true}))),
  verificar_acceso: step('seguridad','AccessIncident','asignado','verificado','Verificar visita presencialmente',ctx=>{
    const pass=ctx.list('VisitGrant').find(item=>item.state.code===ctx.option&&requireState(item,'vigente'));
    const now=Date.parse(stamp(ctx));
    const authorized=Boolean(pass&&now>=Date.parse(pass.attributes.start)&&now<=Date.parse(pass.attributes.end));
    ctx.update(ctx.entity.key,{verifiedAt:stamp(ctx),resolution:authorized?'visita autorizada':'acompañamiento a zona pública'});
    ctx.add('Intervention','Verificación humana de acceso','registrada',{
      subject:ctx.entity.key,parent:ctx.entity.attributes.parent,recordedAt:stamp(ctx),
      summary:authorized?'Se comprobó presencialmente el vínculo familiar y la vigencia de la visita.' :
        'La visita no pudo validarse en el horario. Se orientó a la persona hacia la zona pública.'
    });
  }),
  cerrar_acceso: step('seguridad','AccessIncident','verificado','resuelto','Cerrar intervención de acceso',ctx=>{
    const elapsedMinutes=Math.max(0,(Date.parse(stamp(ctx))-Date.parse(ctx.entity.state.detectedAt))/60000);
    ctx.update(ctx.entity.key,{closedAt:stamp(ctx),elapsedMinutes});
  }),
  autorizar_alta: episode('medico','hospitalizada','alta médica autorizada','Firmar alta y continuidad de cuidados',ctx=>{
    check(ctx.entity.state.wardRounds>=1,'Enfermería debe registrar la recuperación en habitación');
    const summary=String(ctx.option??'').trim();
    check(summary.length>=12&&summary.length<=500,'Escribe entre 12 y 500 caracteres para el informe sintético');
    const common=details(ctx);
    const document=ctx.add('ClinicalDocument','Informe de alta · demostración','firmado',{
      ...common,summary,recordedAt:stamp(ctx),staff:ctx.actor.key
    });
    ctx.send('santaana',document);
    ctx.send('santaana',ctx.add('Prescription','Receta de recuperación · simulada','prescrita para alta',{
      ...common,quantity:1,medication:'Suministro demo',instructions:'Horario ilustrativo 08:00 por dos días. Sin uso clínico.'
    },{code:crypto.randomUUID()}));
    ctx.send('santaana',ctx.add('Followup','Control posoperatorio con el profesional tratante','programado',{
      ...common,parent:ctx.entity.attributes.office??'consulta-304',date:'2026-12-15',time:'09:30'
    }));
    course(ctx);
  }),
  preparar_salida: episode('enfermeria','alta médica autorizada','salida preparada','Completar preparación para la salida',ctx=>{
    ctx.update(ctx.entity.key,{preparedAt:stamp(ctx)});
    notify(ctx,'Enfermería confirmó la preparación para la salida');
    echo(ctx);
  }),
  emitir_liquidacion: episode('finanzas',['alta médica autorizada','salida preparada'],null,'Consolidar y emitir liquidación',ctx=>{
    check(!ctx.list('Invoice').some(item=>item.attributes.subject===ctx.entity.key),'Ya existe la liquidación del episodio');
    const studies=ctx.list('DiagnosticResult').filter(item=>item.attributes.patient===ctx.entity.attributes.patient);
    const lines=[['Estudios autorizados',studies.length*18],['Uso de quirófano',165],['Vigilancia y habitación',95]];
    const amount=lines.reduce((total,[,price])=>total+price,0);
    ctx.add('Invoice','Liquidación de estancia · simulada','pendiente de pago',{
      ...details(ctx),amount,currency:'USD',evidence:lines,cost_center:'cirugia'
    });
    notify(ctx,'Liquidación de estancia disponible');
  }),
  pagar_liquidacion: step('paciente','Invoice','pendiente de pago','pagada','Pagar liquidación simulada',ctx=>{
    const {patient,amount,currency,cost_center,subject}=ctx.entity.attributes;
    ctx.update(ctx.entity.key,{paidAt:stamp(ctx)});
    ctx.add('LedgerEntry','Ingreso · estancia simulada','registrado',{
      patient,amount,currency,cost_center,subject,classification:'ingreso',recordedAt:stamp(ctx)
    });
  }),
  autorizar_retiro_alta: step('paciente','Prescription','prescrita para alta','retiro autorizado',
    'Autorizar retiro por un familiar',ctx=>{
      ctx.update(ctx.entity.key,{authorizedAt:stamp(ctx)});
    }),
  preparar_alta: step('farmacia','Prescription','retiro autorizado','preparada para entrega','Validar QR y preparar entrega',ctx=>{
    check(ctx.entity.state.code===ctx.option,'Comprueba el código QR de la receta');
    check(ctx.read('stock').state.quantity>=ctx.entity.attributes.quantity,'No hay existencias suficientes');
    ctx.update(ctx.entity.key,{preparedAt:stamp(ctx),preparedBy:ctx.actor.key});
  }),
  dispensar_alta: step('farmacia','Prescription','preparada para entrega','dispensada','Confirmar entrega al familiar',ctx=>{
    const {patient,subject,quantity}=ctx.entity.attributes;
    ctx.changeStock('stock',-quantity,ctx.entity.key,'Dispensación de alta simulada');
    ctx.update(ctx.entity.key,{dispensedAt:stamp(ctx),dispensedBy:ctx.actor.key});
    for (const day of [12,13]) ctx.add('Reminder','Horario de la receta simulada','programado',{
      patient,subject,due:'2026-12-'+day+'T08:00:00-05:00',summary:'Consulta en tu receta el horario de demostración.'
    });
  }),
  salida_hospitalaria: episode('admisiones','salida preparada','en recuperación domiciliaria','Registrar salida de la habitación',ctx=>{
    const ward=ctx.read(ctx.entity.state.ward);
    check(requireState(ward,'ocupada'),'Verifica la ocupación antes de registrar la salida');
    check(ctx.list('Invoice').some(item=>item.attributes.subject===ctx.entity.key&&requireState(item,'pagada')),
      'La liquidación simulada está pendiente');
    ctx.update(ward.key,{status:'sucia',episode:null});
    ctx.update(ctx.entity.key,{leftAt:stamp(ctx)},{parent:'entrada'});
    ctx.add('CleaningTask','Acondicionar habitación tras el alta','asignada',{
      subject:ward.key,parent:ward.attributes.parent,protocol:'pr-limpieza',priority:'normal'
    });
    notify(ctx,'Alta registrada. Ya puedes consultar tus documentos y seguimiento.');
    echo(ctx);
  }),
};
