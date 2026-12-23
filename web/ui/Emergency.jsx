import React from 'react';
import {Activity,Ambulance,BedDouble,ChevronRight,Clock3,MapPin,Users} from 'lucide-react';

export function EmergencyHome({world,open,navigate,locate,actions,shared,chooseApp}) {
  const items=world.entities;
  const desk=items.find(item=>item.type==='EmergencyDesk');
  const bays=items.filter(item=>item.type==='EmergencyBox');
  const visits=items.filter(item=>item.type==='EmergencyVisit');
  const visible=visits.filter(item=>item.state.status!=='cerrada');
  const priority={'inmediata':0,prioritaria:1,'estándar':2};
  const sorted=[...visible].sort((a,b)=>(priority[a.state.priority]??3)-(priority[b.state.priority]??3));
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
      <div>{actions(desk)}</div></section>}
    <div className="doctor-body">
      <section className="panel work-list"><header><h2>{world.role==='triaje'?'Cola de valoración':'Atenciones activas'}</h2>
        <button className="outline" onClick={()=>navigate(0)}>Ver registros</button></header>
        {sorted.map(item=><button className="work-link" key={item.key} onClick={()=>open(item.key)}>
          {item.attributes.channel==='ambulancia'?<Ambulance size={18}/>:<Users size={18}/>}
          <span><strong>{item.attributes.patientName}</strong><small>{item.state.status} · {item.attributes.channel}</small></span>
          {item.state.priority&&<span className={'chip '+(item.state.priority==='inmediata'?'alert':'warm')}>{item.state.priority}</span>}
          <ChevronRight size={16}/>
        </button>)}
      </section>
      <section className="panel work-list"><header><h2>Boxes y circulación</h2></header>
        {bays.map(item=><button className="work-link" key={item.key} onClick={()=>locate(item.key)}>
          <MapPin size={17}/><span><strong>{item.attributes.name}</strong><small>{item.state.status}</small></span><ChevronRight size={16}/>
        </button>)}
      </section>
    </div>
  </div>;
}
