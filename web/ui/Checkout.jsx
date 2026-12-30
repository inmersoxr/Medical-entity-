import React,{useState,useEffect,useRef} from 'react';
import {CalendarDays,CheckCircle2,CreditCard,MapPin,ShieldCheck} from 'lucide-react';

import {officeLabel} from './Specialists.jsx';

export function Checkout({value,busy,notice,world,close,book,pay,open,locate}) {
  const panel=useRef(null);
  useEffect(()=>{
    const previous=document.activeElement;
    panel.current.focus();
    return ()=>previous?.focus();
  },[]);
  const doctor=world.entities.find(item=>item.key===value.doctor);
  const slot=world.entities.find(item=>item.key===value.slot);
  const appointment=world.entities.find(item=>item.key===value.appointment);
  const [method,setMethod]=useState('tarjeta');
  const name=doctor?.attributes.name||appointment?.attributes.name;
  const date=appointment?.attributes.date||slot?.attributes.date||'2026-12-02';
  const time=appointment?.attributes.time||slot?.attributes.time||'09:30';
  const confirmed=appointment?.state.status==='pagada';
  const location=doctor?.attributes.parent||appointment?.attributes.office||appointment?.attributes.parent;
  const place=officeLabel(new Map(world.entities.map(i=>[i.key,i])),location);
  const amount=slot?.attributes.price??45;
  return <div className="modal-backdrop" onClick={event=>{if(event.target===event.currentTarget&&!busy)close();}}>
    <section ref={panel} tabIndex={-1} className="checkout panel" role="dialog" aria-modal="true" aria-label="Reserva de consulta">
      <header><div><small>Mi Santa Ana</small><h2>{confirmed?'Consulta confirmada':appointment?'Reserva pendiente de pago':'Revisar y reservar consulta'}</h2></div>
        <button className="outline" disabled={busy} onClick={close}>Cerrar reserva</button></header>
      <div className="checkout-summary">
        <h3>{name}</h3><small>{doctor?.attributes.specialty}</small>
        <span><CalendarDays size={17}/>{date} · {time}</span>
        <button className="work-link" disabled={busy} onClick={()=>{close();locate(location);}}><MapPin size={17}/> {place||'Ver consultorio'}</button>
        <p><strong>${amount.toFixed(2)} USD</strong></p>{!confirmed&&<small>La cita se confirma con el pago simulado. Puedes reprogramarla o cancelarla desde Mis citas.</small>}
      </div>
      {confirmed?<div className="checkout-success"><CheckCircle2 size={24}/>
        <div><strong>Pago simulado registrado</strong><p>La cita y su comprobante están disponibles en Mi Santa Ana.</p></div>
        <button className="primary" onClick={()=>{close();open(appointment.key);}}>Ver confirmación y QR</button>
      </div>:<>
        {appointment&&<button className="back-link" onClick={close} disabled={busy}>Pagar después desde Mis citas</button>}
        <fieldset><legend>Forma de pago simulada</legend>
          {[['tarjeta','Tarjeta'],['transferencia','Transferencia']].map(([key,label])=><label key={key}>
            <input type="radio" name="payment" checked={method===key} onChange={()=>setMethod(key)}/>{label}</label>)}
        </fieldset>
        <p className="checkout-notice"><ShieldCheck size={17}/> No hay cargos ni se solicitan datos bancarios.</p>
        {notice?.error&&<p className="checkout-notice" role="alert">{notice.text}</p>}
        <button className="primary" disabled={busy} onClick={()=>appointment?pay(appointment,method):book(slot,method)}>
          <CreditCard size={18}/>{busy?'Procesando…':'Confirmar y simular pago'}
        </button>
      </>}
    </section>
  </div>;
}
