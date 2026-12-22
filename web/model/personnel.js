export const staffFamilies=[
  ['medicina','Personal médico','medico','consulta-304','Médico especialista'],
  ['enfermeria','Enfermería y auxiliares','enfermeria','sala','Profesional de enfermería'],
  ['cirugia','Cirugía, anestesiología e instrumentación','quirofano','cirugia','Instrumentación quirúrgica'],
  ['laboratorio','Laboratorio clínico','laboratorio','laboratorio-t3','Profesional de laboratorio'],
  ['imagenologia','Imagenología','imagenologia','diagnostico','Técnico de imagenología'],
  ['farmacia','Farmacia','farmacia','farmacia','Profesional de farmacia'],
  ['recepcion','Recepción y admisiones','recepcion','entrada','Agente de atención'],
  ['administracion','Administración y finanzas','finanzas','gestion','Analista administrativo'],
  ['servicios','Limpieza y servicios generales','limpieza','estacion-enfermeria-t4','Auxiliar de acondicionamiento'],
  ['biomedica','Mantenimiento e ingeniería biomédica','mantenimiento','tecnica-t2','Técnico biomédico'],
  ['seguridad','Seguridad','seguridad','seguridad-t2','Agente de seguridad'],
  ['logistica','Logística y almacenamiento','logistica','almacen-t4','Técnico de logística'],
  ['alimentacion','Alimentación y cafetería','alimentacion','cafeteria-panoramica','Auxiliar de cafetería'],
  ['tecnologia','Tecnología e infraestructura digital','tecnologia','tecnica-t2','Técnico de infraestructura digital'],
  ['direccion','Dirección y gestión institucional','direccion','gestion','Coordinación institucional']
];

const demoLeads={
  'enf-santos':{family:'enfermeria',title:'Enfermera de hospitalización',portrait:'valeria-santos.webp',monitoringEligible:true},
  'enf-leon':{family:'cirugia',title:'Instrumentista quirúrgico'},
  'seg-silva':{family:'seguridad',title:'Agente de seguridad del campus'}
};
const certificates={
  medicina:'Habilitación y práctica clínica',
  enfermeria:'Cuidados hospitalarios y seguridad del paciente',
  cirugia:'Preparación e instrumentación quirúrgica',
  laboratorio:'Trazabilidad de muestras y control de calidad',
  imagenologia:'Preparación y operación de equipos de imagen',
  farmacia:'Dispensación institucional y control de existencias',
  servicios:'Acondicionamiento e inspección de espacios',
  biomedica:'Verificación de equipos y mantenimiento preventivo',
  seguridad:'Verificación de accesos y coordinación de incidencias'
};
export const personnelRevision=1;
export function seedPersonnel(world,store,record,physicianKeys) {
  const workers=Object.values(world.entities).filter(item=>item.type==='Staff');
  const leaders=new Map();
  for (const [index,staff] of workers.entries()) {
    const number=Number(staff.key.match(/\d+$/)?.[0]);
    const doctor=number>=4&&number<=183?physicianKeys[number-4]:undefined;
    const profile=doctor&&world.entities['prof-'+doctor];
    const prepared=demoLeads[staff.key];
    const [family,description,unit,parent,title]=prepared?staffFamilies.find(group=>group[0]===prepared.family):
      profile?staffFamilies[0]:staffFamilies[1+(Math.max(0,number-184)%(staffFamilies.length-1))];
    if (!leaders.has(family)) leaders.set(family,staff.key);
    const lead=family==='enfermeria'?'personal-demo-184':leaders.get(family);
    const departmentId='unidad-'+unit;
    const team='equipo-personal-'+family;
    if (!world.entities[departmentId]) store(world,departmentId,record(departmentId,'OrganizationUnit',description,'activo',{parent:'institucion'}));
    if (!world.entities[team]) store(world,team,record(team,'StaffTeam','Equipo de '+description,'activo',{
      departmentId,parent,unit,family,supervisor:lead
    }));
    const institutionalId='CSA-'+String(index+1).padStart(4,'0');
    store(world,staff.key,{
      ...staff,
      attributes:{
        ...staff.attributes, name:profile?.attributes.name??staff.attributes.name, institutionalId, family,unit,departmentId,team,
        department:description,parent:profile?.attributes.parent??parent,professional:profile?.key,
        supervisor:lead===staff.key?undefined:lead,
        responsibility:prepared?.title??(staff.key==='personal-demo-184'?'Supervisión de Enfermería':title),
        contact:'Ext. '+String(1000+index),
        certification:(certificates[family]??'Inducción institucional')+' · registro sintético',
        registry:['medicina','enfermeria','cirugia'].includes(family)?'REG-DEMO-'+String(index+1).padStart(4,'0'):null,
        specialty:profile?.attributes.specialty??(staff.key==='enf-santos'?'Atención de hospitalización':undefined),
        portrait:doctor==='vega'?'elena-vega.webp':prepared?.portrait,
        monitoringEligible:prepared?.monitoringEligible??false
      },
      state:{...staff.state,employment:'activo',status:staff.state.status==='disponible'&&number>184&&number%37===0?'ausente':staff.state.status}
    });
    if (profile) store(world,profile.key,{...profile,attributes:{...profile.attributes,personnel:staff.key}});
    if ((!(number>0) || number%5===0) && world.entities[staff.key].state.status!=='ausente') {
      const key='turno-personal-'+staff.key;
      const assigned=world.entities[staff.key];
      const initialShift=record(key,'Shift','Turno · '+assigned.attributes.name,number%10===0?'activo':'programado',{
        staffId:staff.key,team,staff:assigned.attributes.name,unit,parent:assigned.attributes.parent,start:'08:00',end:'16:00'
      },{staffId:staff.key});
      store(world,key,initialShift);
      if (!assigned.state.shift) store(world,staff.key,{...assigned,state:{...assigned.state,shift:key}});
    }
    if (prepared || doctor==='vega') {
      const key='documento-'+staff.key;
      store(world,key,record(key,'StaffDocument','Acreditación interna · demostración','vigente',{
        subject:staff.key,departmentId,summary:'Documento ficticio de habilitación interna para la demostración.'
      }));
    }
  }
  for (const [family,label,unit,parent] of staffFamilies.filter((_,index)=>index%3===0)) {
    const key='cobertura-'+family;
    store(world,key,record(key,'Shift','Cobertura pendiente · '+label,'programado',{
      unit,parent,team:'equipo-personal-'+family,start:'16:00',end:'00:00'
    }));
  }
}
