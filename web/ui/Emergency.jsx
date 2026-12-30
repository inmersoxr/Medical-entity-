import React,{useState} from 'react';
import {Activity,Ambulance,BedDouble,ChevronRight,Clock3,MapPin,Users} from 'lucide-react';

export function EmergencyHome({world,open,navigate,locate,actions,shared,chooseApp}) {
  const [route,setRoute]=useState('urg_registrar');
  const items=world.entities;
  const desk=items.find(item=>item.type==='EmergencyDesk');
  const bays=items.filter(item=>item.type==='EmergencyBox');
  const visits=items.filter(item=>item.type==='EmergencyVisit');
  const visible=visits.filter(item=>item.state.status!=='cerrada');
  const priority={'inmediata':0,prioritaria:1,'estándar':2};
  const rank=i=>priority[i.state.priority]??3;
  const sorted=[...visible].sort((a,b)=>rank(a)-rank(b)||(a.state.arrivedAt||'').localeCompare(b.state.arrivedAt||''));
  function context(item) {
    const bay=bays.find(i=>i.key===item.state.box);
    const elapsed=Math.floor((Date.parse(world.clock.at)-Date.parse(item.state.arrivedAt))/60000);
    const wait=elapsed>=0&&!item.state.startedAt?(elapsed>=60?Math.floor(elapsed/60)+' h ':'')+elapsed%60+' min de espera':'';
    return [item.state.status,bay?.attributes.name||item.attributes.channel,wait].filter(Boolean).join(' · ');
  }
  const actionable=sorted.filter(i=>i.actions.length);
  const rest=sorted.filter(i=>!i.actions.length);
  const present=visits.filter(item=>['asignada','en atención','en observación'].includes(item.state.status));
  return <div className="emergency-workbench">
    {!shared&&<div className="work-tabs" aria-label="Puestos de Emergencias">
      {[['urgencias','Llegadas'],['triaje','Triaje'],['medicina-urgencias','Atención médica']].map(([key,name])=>
        <button aria-pressed={world.key===key} key={key} onClick={()=>chooseApp(key)}>{name}</button>)}</div>}
    <div className="clinical-metrics app-metrics">
      {[[Users,sorted.length-present.length,'En espera'],[Activity,present.length,'En atención'],[BedDouble,bays.filter(item=>item.state.status==='disponible').length,'Boxes disponibles']].map(([Icon,count,label])=>
        <div key={label}><Icon size={20}/><strong>{count}</strong><small>{label}</small></div>)}
    </div>
    {desk&&world.role==='urgencias'&&<section className="panel work-list emergency-desk"><header><h2><Ambulance size={17}/> Registrar llegada</h2></header>
      <div><div className="work-tabs" role="group" aria-label="Vía de entrada">
        {desk.actions.map(a=><button key={a.command} aria-pressed={route===a.command} onClick={()=>setRoute(a.command)}>
          {a.command==='urg_registrar'?'Sin cita':'Ambulancia'}</button>)}
      </div>{actions({...desk,actions:desk.actions.filter(a=>a.command===route)})}</div></section>}
    <div className="doctor-body">
      <section className="panel work-list"><header><h2>{world.role==='triaje'?'Cola de valoración':'Atenciones activas'}</h2>
        <button className="outline" onClick={()=>navigate(0)}>Ver registros</button></header>
        {(!actionable.length?[rest]:[actionable,rest]).map((queue,index)=>queue.length>0&&<React.Fragment key={index}>
          {actionable.length>0&&<h3 className="queue-caption">{index?'En seguimiento':'Para atender'} · {queue.length}</h3>}
          {queue.map(item=><button className="work-link" key={item.key} onClick={()=>open(item.key)}>
          {item.attributes.channel==='ambulancia'?<Ambulance size={18}/>:<Users size={18}/>}
          <span><strong>{item.attributes.patientName}</strong><small>{context(item)}</small>{item.actions.length===1&&<small className="task-label">{item.actions[0].label}</small>}</span>
          {item.state.priority&&<span className={'chip '+(item.state.priority==='inmediata'?'alert':'warm')}>{item.state.priority}</span>}
          <ChevronRight size={16}/>
        </button>)}</React.Fragment>)}
        {!visible.length&&<p className="empty">Sin atenciones activas.</p>}
      </section>
      <section className="panel work-list"><header><h2>Boxes y circulación</h2></header>
        {bays.map(item=><button className="work-link" key={item.key} onClick={()=>locate(item.key)}>
          <MapPin size={17}/><span><strong>{item.attributes.name}</strong><small>{item.state.status}</small></span><ChevronRight size={16}/>
        </button>)}
      </section>
    </div>
  </div>;
}
