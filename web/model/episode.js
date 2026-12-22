// Transitions for Ana's continuous episode. The institutional copy coordinates resources.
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
        summary:'En el caso ficticio de Ana se explica el hallazgo simulado de vesícula y se propone cirugía programada.'
      });
    }),
  abrir_episodio: step('medico','Appointment','revisión completada','cirugía solicitada',
    'Solicitar cirugía del episodio',ctx=>{
      course(ctx);
      const item=ctx.add('Episode','Episodio quirúrgico · Ana Martínez','solicitado',{
        ...details(ctx),encounter:ctx.entity.key,date:'2026-12-08',window:'09:30–10:30',compatibility:'general'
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
    const equipment=ctx.list('Equipment').find(item=>item.attributes.parent===room && requireState(item,'operativo'));
    const team=ctx.list('SurgicalTeam').find(item=>requireState(item,'disponible') &&
      item.attributes.window===ctx.entity.attributes.window);
    const kit=ctx.read('kit');
    const bed=ctx.read(ctx.option);
    check(equipment&&team&&kit&&!kit.state.episode,'Verifica el monitor, el equipo de turno y el instrumental');
    ctx.update(team.key,{status:'asignado',episode:ctx.entity.key});
    ctx.update(kit.key,{episode:ctx.entity.key});
    ctx.update(bed.key,{status:'reservada',episode:ctx.entity.key});
    ctx.update(ctx.entity.key,{bed:bed.key,team:team.key,kit:kit.key,equipment:equipment.key});
    const current=active(ctx);
    for (const [department,name,parent] of [
      ['anestesia','Evaluación preanestésica',room],['esterilizacion','Preparación de instrumental',room],
      ['enfermeria','Verificación de cama posoperatoria',bed.attributes.parent]
    ]) ctx.add('CareTask',name,'pendiente',{...details(ctx),department,parent});
    ctx.add('SurgerySchedule','Cirugía programada · 09:30','programada',{
      ...details(ctx),parent:room,date:current.attributes.date,time:'09:30',room,bed:bed.key,equipment:equipment.key
    });
    notify(ctx,'Cirugía programada para el 8 de diciembre');
    echo(ctx);
  },({entities})=>alternatives(beds(entities,'uci'))),
};
