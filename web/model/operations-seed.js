export const operationsRevision=5;

export function populateOperations(snapshot,store,record) {
  const hospital=snapshot.worlds.santaana;
  let count=0;
  const add=(key,type,name,status,attributes={},state={},world=hospital)=>{
    if (world.entities[key]) return;
    store(world,key,record(key,type,name,status,{synthetic:true,operationalFixture:true,...attributes},state));
    count++;
  };
  const person=index=>{
    const key='paciente-demo-'+index;
    const item=hospital.entities[key];
    if (item?.attributes.historical) store(hospital,key,{...item,attributes:{...item.attributes,historical:false}});
    return {patient:key,patientName:item?.attributes.name};
  };
  add('emergencias-registro','EmergencyDesk','Puesto de registro de Emergencias','operativo',{parent:'emergencias-pb'});
  add('actividad-urgencia-1','EmergencyVisit','Atención urgente · '+person(42).patientName,'en observación',
    {...person(42),parent:'box-urg-3',channel:'ambulancia'},
    {arrivedAt:'2026-12-01T16:30:00-05:00',startedAt:'2026-12-01T17:00:00-05:00',priority:'prioritaria',
      box:'box-urg-3',staffId:'triaje',physician:'medicina-urgencias'});
  if (hospital.entities['box-urg-3']?.state.status==='disponible'&&
      hospital.entities['actividad-urgencia-1']?.state.status==='en observación') {
    const box=hospital.entities['box-urg-3'];
    store(hospital,box.key,{...box,state:{...box.state,status:'ocupado',visit:'actividad-urgencia-1'}});
  }
  add('actividad-urgencia-2','EmergencyVisit','Atención urgente · '+person(43).patientName,'clasificada',
    {...person(43),parent:'emergencias-pb',channel:'sin cita'},
    {arrivedAt:'2026-12-01T17:35:00-05:00',triagedAt:'2026-12-01T17:50:00-05:00',priority:'estándar'});
  const today='2026-12-01';
  const tomorrow='2026-12-02';
  const historical='2026-11-30';
  for (const [doctor,date,hour] of [
    ['vega','2026-12-04','09:00'],['vega','2026-12-04','14:00'],
    ['vega','2026-12-07','10:30'],['mora','2026-12-03','08:30']
  ]) {
    const reference=hospital.entities['prof-'+doctor];
    add(`franja-publicada-${doctor}-${date}-${hour.replace(':','')}`,'Slot',hour+' · '+date,'disponible',
        {doctor,date,time:hour,parent:reference.attributes.parent});
  }
  for (const [index,doctor,time,status,date] of [
    [16,'vega','08:00','consulta completada',today],[17,'vega','11:40','pagada',tomorrow],
    [18,'vega','12:15','pagada','2026-12-04'],[19,'mora','08:30','consulta completada',historical],
    [20,'medico-1','16:20','en espera',today],[21,'mora','13:45','pagada',today]
  ]) {
    const professional=hospital.entities['prof-'+doctor];
    const info={doctor,...person(index),date,time,parent:professional.attributes.parent,office:professional.attributes.parent};
    const key='actividad-cita-'+index;
    const state={payment:'aprobado',code:'DEMO-QR-'+index,...(status==='consulta completada'?{arrivedAt:date+'T'+time+':00-05:00'}:{})};
    add(key,'Appointment','Consulta · '+info.patientName,status,info,state);
    const physician=snapshot.worlds[doctor];
    if (physician) add(key,'Appointment','Consulta · '+info.patientName,status,{...info,institution:'Clínica Santa Ana'},state,physician);
    add('actividad-turno-'+index,'ReceptionTurn','Turno · '+info.patientName,status==='consulta completada'?'completado':'pendiente',
      {...info,appointment:key,parent:'entrada'});
    add('actividad-factura-'+index,'Invoice','Comprobante · '+info.patientName,'emitido',
      {...info,appointment:key,parent:'entrada',amount:45,currency:'USD'});
    add('actividad-ingreso-'+index,'LedgerEntry','Ingreso · '+info.patientName,'registrado',
      {...info,appointment:key,parent:'entrada',classification:'ingreso',amount:45,currency:'USD',recordedAt:today+'T08:00:00-05:00'});
  }

  for (const [index,parent,staffId] of [[22,'habitacion-demo-4-4-2','enf-santos'],[23,'habitacion-demo-4-6-1','personal-demo-198'],[24,'habitacion-demo-4-3-2','enf-santos']]) {
    const patient=person(index);
    const attrs={...patient,bed:null,parent,staffId,doctor:'medico-2',date:historical,expectedDischarge:'2026-12-04'};
    const bed=Object.values(hospital.entities).find(item=>item.type==='Bed'&&item.attributes.parent===parent&&
      item.state.status==='disponible');
    const oldAdmission=hospital.entities['actividad-estancia-'+index];
    const repair=oldAdmission?.state.status==='activa'&&!oldAdmission.state.bed;
    if (bed&&(!oldAdmission||repair)) {
      store(hospital,bed.key,{...bed,state:{...bed.state,status:'ocupada',patient:patient.patient}});
      attrs.bed=bed.key;
      if (repair) {
        store(hospital,oldAdmission.key,{...oldAdmission,attributes:{...oldAdmission.attributes,...attrs},state:{...oldAdmission.state,bed:bed.key}});
        for (const related of ['actividad-ronda-','actividad-control-']) {
          const item=hospital.entities[related+index];
          if (item) store(hospital,item.key,{...item,attributes:{...item.attributes,...attrs}});
        }
      }
    }
    if (!attrs.bed&&!oldAdmission) continue;
    add('actividad-estancia-'+index,'Admission','Estancia · '+patient.patientName,'activa',attrs,{bed:attrs.bed});
    add('actividad-ronda-'+index,'NursingTask','Ronda de seguimiento · '+patient.patientName,'pendiente',
      {...attrs,admission:'actividad-estancia-'+index});
    add('actividad-control-'+index,'CareRecord','Control asistencial · '+patient.patientName,'registrado',
      {...attrs,subject:'actividad-estancia-'+index,department:'enfermeria',
        evidence:[['Frecuencia','74 lpm'],['Saturación','98 %'],['Temperatura','36,5 °C']]});
  }
  for (const [department,start,parent] of [['laboratorio',25,'laboratorio-t3'],['imagenologia',29,'diagnostico']]) {
    for(const [offset,status] of ['solicitada','por validar','resultado publicado'].entries()) {
      const index=start+offset;
      const patient=person(index);
      const attrs={...patient,doctor:'medico-3',department,parent,date:today,
        encounter:'actividad-consulta-'+index,summary:'Documento e indicación sintéticos de demostración.'};
      add('actividad-orden-'+index,'DiagnosticOrder',(department==='laboratorio'?'Hemograma':'Ecografía')+' · '+patient.patientName,status,attrs,
        {draft:status==='por validar'?'Informe sintético listo para revisión.':undefined,publishedAt:offset===2?today+'T10:30:00-05:00':undefined});
      if(offset===2) add('actividad-estudio-'+index,'DiagnosticResult','Informe publicado · '+patient.patientName,'publicado',
        {...attrs,subject:'actividad-orden-'+index,
          image:department==='imagenologia'?'eco-sintetica.png':undefined,
          evidence:department==='laboratorio'?[['Muestra','Muestra sintética '+index],['Informe','Validado por Laboratorio']]:[['Estudio','Ecografía sintética'],['Informe','Validado por Imagenología']]});
    }
  }
  for (const [index,status] of [[33,'prescrita'],[34,'preparada'],[35,'dispensada']]) {
    const patient=person(index);
    add('actividad-receta-'+index,'Prescription','Receta · '+patient.patientName,status,
      {...patient,doctor:'medico-3',department:'farmacia',parent:'farmacia',sku:'stock',quantity:1,
        evidence:[['Registro','Prescripción simulada'],['Estado de entrega',status]]});
  }
  for (const [index,room,date,time,status] of [[36,'qx-demo-3',tomorrow,'10:00','programada'],[37,'qx-demo-4','2026-12-04','12:00','programada'],[38,'qx-demo-5',historical,'10:30','finalizada']]) {
    const p=person(index);
    add('actividad-cirugia-'+index,'SurgerySchedule','Intervención · '+p.patientName,status,
      {...p,doctor:'medico-3',parent:room,room,date,time});
    const surgery=hospital.entities['actividad-cirugia-'+index];
    const context={...p,doctor:surgery.attributes.doctor,subject:surgery.key,parent:room,date,time};
    if(surgery.state.status==='programada'&&!surgery.state.anesthesia) {
      add('actividad-evaluacion-'+index,'CareTask','Evaluación previa · '+p.patientName,'por evaluar',
        {...context,department:'anestesia'});
    } else if(surgery.state.status==='finalizada') {
      add('actividad-anestesia-'+index,'CareRecord','Evaluación registrada · '+p.patientName,'registrado',
        {...context,department:'anestesia',recordedAt:date+'T09:00:00-05:00'});
      add('actividad-uci-'+index,'CareRecord','Traslado desde UCI · '+p.patientName,'registrado',
        {...context,department:'intensivos',parent:'uci',recordedAt:date+'T19:00:00-05:00',
          evidence:[['Vigilancia','Finalizada'],['Destino','Hospitalización']]});
    }
  }
  add('actividad-incidencia-1','Incident','Verificación de acceso · Torre III','abierto',
    {parent:'vestibulo-ascensores-t3',source:'camara-ascensores',severity:'normal'});
  add('actividad-mantenimiento-1','WorkOrder','Revisión preventiva · equipo de laboratorio','abierta',
    {parent:'laboratorio-t3',subject:'analizador-lab',department:'mantenimiento',priority:'programada'});
  add('actividad-movimiento-1','StockMovement','Salida de material clínico hacia hospitalización','registrado',
    {parent:'gestion',sku:'stock-ropa',amount:-3});
  add('actividad-logistica-1','ServiceRequest','Suministro de ropa para hospitalización · Torre IV','solicitada',
    {parent:'estacion-enfermeria-t4',department:'logistica',priority:'normal'});
  const pendingBed=hospital.entities['cama-demo-110'];
  if (pendingBed?.state.status==='disponible'&&!hospital.entities['actividad-aseo-1']) {
    store(hospital,pendingBed.key,{...pendingBed,state:{...pendingBed.state,status:'sucia'}});
    add('actividad-aseo-1','CleaningTask','Acondicionar cama de hospitalización','asignada',
      {parent:pendingBed.attributes.parent,subject:pendingBed.key,priority:'normal',department:'limpieza'});
  }
  add('actividad-ambulatorio-1','ClinicalDocument','Informe de control ambulatorio','emitido',
    {...person(16),appointment:'actividad-cita-16',doctor:'vega',parent:'consulta-304',
      evidence:[['Documento','Seguimiento ambulatorio ficticio']]});
  return count;
}
