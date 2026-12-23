import React,{useState} from 'react';
import {CalendarDays,CheckCircle2,CreditCard,MapPin,ShieldCheck} from 'lucide-react';

export function Checkout({value,busy,notice,world,close,book,pay,open,locate}) {
  const doctor=world.entities.find(item=>item.key===value.doctor);
  const slot=world.entities.find(item=>item.key===value.slot);
  const appointment=world.entities.find(item=>item.key===value.appointment);
  const [method,setMethod]=useState('tarjeta');
  const name=doctor?.attributes.name||appointment?.attributes.name;
  const date=appointment?.attributes.date||slot?.attributes.date||'2026-12-02';
  const time=appointment?.attributes.time||slot?.attributes.time||'09:30';
  const confirmed=appointment?.state.status==='pagada';
  const amount=slot?.attributes.price??45;
  return <div className="modal-backdrop" onClick={event=>{if(event.target===event.currentTarget&&!busy)close();}}>
    <section className="checkout panel" role="dialog" aria-modal="true" aria-label="Reserva de consulta">
      <header><div><small>Mi Santa Ana</small><h2>{confirmed?'Consulta confirmada':'Revisar y reservar consulta'}</h2></div>
        <button className="outline" disabled={busy} onClick={close}>Cerrar reserva</button></header>
      <div className="checkout-summary">
        <h3>{name}</h3>
        <span><CalendarDays size={17}/>{date} · {time}</span>
        <button className="work-link" disabled={busy} onClick={()=>{close();locate(doctor?.attributes.parent||appointment?.attributes.parent);}}><MapPin size={17}/> Ver consultorio</button>
        <p><strong>${amount.toFixed(2)} USD</strong></p><small>La cita queda confirmada al completar el pago simulado. Después podrás reprogramarla o cancelarla desde Mis citas.</small>
      </div>
      {confirmed?<div className="checkout-success"><CheckCircle2 size={24}/>
        <div><strong>Pago simulado registrado</strong><p>La cita y su comprobante están disponibles en Mi Santa Ana.</p></div>
        <button className="primary" onClick={()=>{close();open(appointment.key);}}>Ver confirmación y QR</button>
      </div>:<>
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
