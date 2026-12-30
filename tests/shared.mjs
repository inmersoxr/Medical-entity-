import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const endpoint=process.env.DEMO_API ?? 'http://127.0.0.1:8787/';
const site=process.env.SANTA_ANA_URL ?? 'http://127.0.0.1:4173/';
const key=process.env.DEMO_CREATE_KEY ?? 'local-only';
const request=async(path, options={})=>{
  const {body,credential,expected=200}=options;
  const response=await fetch(new URL('v1/demo/'+path,endpoint),{
    method:body===undefined?'GET':'POST',
    headers:{...(credential?{Authorization:'Bearer '+credential}:{}),...(body===undefined?{}:{'Content-Type':'application/json'})},
    body:body===undefined?undefined:JSON.stringify(body)
  });
  const data=await response.json();
  assert.equal(response.status,expected,JSON.stringify(data));
  return data;
};
const create=()=>request('create',{credential:key,body:{}});
const host=await create();
const separate=await create();
const invite=async actor=>{
  const {code}=await request('invite',{body:{actor},credential:host.token});
  await request('world',{credential:code,expected:403});
  const member=await request('join',{credential:code,body:{}});
  await request('join',{credential:code,body:{},expected:401});
  return member;
};
const [patient,doctor,reception,presenter]=await Promise.all(['paciente','vega','recepcion','presentador'].map(invite));
const clinic=await request('world',{credential:host.token});
assert.deepEqual(clinic.census,{offices:160,doctors:180,beds:128,theaters:8,staff:450,patients:8000});
assert.ok(clinic.periods[365].visits>1000);
await request('world',{expected:401});
await request('invite',{credential:patient.token,body:{actor:'direccion'},expected:403});
await request('entity/estancia-activa',{credential:patient.token,expected:404});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try {
  async function open(membership, heading) {
    const context=await browser.newContext();
    await context.addInitScript(value=>sessionStorage.setItem('santa-ana.membership',JSON.stringify(value)),{...membership,endpoint});
    const page=await context.newPage();
    await page.goto(site);
    await page.getByRole('heading',{name:heading,level:1}).waitFor();
    return page;
  }
  const [patientPage,doctorPage,receptionPage]=await Promise.all([
    open(patient,'Mi Santa Ana'),open(doctor,'Dra. Elena Vega'),open(reception,'Recepción')
  ]);
  await Promise.all([
    patientPage.getByRole('navigation',{name:'Navegación de la aplicación'}).getByRole('button',{name:'Especialistas',exact:true}).click(),
    doctorPage.getByRole('navigation',{name:'Navegación de la aplicación'}).getByRole('button',{name:'Agenda clínica',exact:true}).click(),
    receptionPage.getByRole('navigation',{name:'Navegación de la aplicación'}).getByRole('button',{name:'Llegadas y turnos',exact:true}).click()
  ]);
  await patientPage.getByRole('button',{name:/^Cirugía general /}).click();
  await patientPage.locator('[data-entity="franja-vega"]').getByRole('button',{name:'Reservar cita'}).click();
  await doctorPage.getByText('Consulta · Dra. Elena Vega',{exact:true}).waitFor();
  await receptionPage.getByText('Consulta · Dra. Elena Vega',{exact:true}).waitFor();
  await patientPage.getByRole('button',{name:'Pagar después desde Mis citas'}).click();
  await patientPage.getByRole('button',{name:'Mis citas',exact:true}).click();
  await patientPage.getByRole('button',{name:'Simular pago',exact:true}).click();
  const sharedVisit='Consulta · Dra. Elena Vega';
  for (const participant of [receptionPage,doctorPage])
    await participant.locator('tr').filter({hasText:sharedVisit}).getByText('pagada',{exact:true}).waitFor();
  await patientPage.getByRole('button',{name:'Consulta · Dra. Elena Vega',exact:true}).click();
  await patientPage.getByRole('img',{name:'Código QR de llegada'}).waitFor();
  assert.equal((await request('world',{credential:separate.token})).entities.filter(e=>e.type==='Appointment'&&!e.attributes.operationalFixture).length,1);

  const current=await request('world',{credential:patient.token});
  const body={id:'phase0-competing-slot',generation:current.generation,action:'reservar',key:'franja-mora-2'};
  const same=await Promise.all([request('command',{credential:patient.token,body}),request('command',{credential:patient.token,body})]);
  assert.ok(same.every(world=>world.entities.filter(e=>e.type==='Appointment').length===2));
  await request('command',{credential:patient.token,body:{...body,key:'franja-vega'},expected:409});
  await request('command',{credential:patient.token,body:{...body,id:'different-id'},expected:409});

  const clock=await request('control/chapter',{credential:presenter.token,body:{scene:4}});
  assert.equal(clock.clock.scene,4);
  assert.equal((await request('world',{credential:patient.token})).clock.scene,4);
  assert.equal((await request('world',{credential:doctor.token})).entities.find(e=>e.type==='Appointment'&&e.attributes.patient==='paciente').state.status,'pagada');
  const checkpoint=await request('control/checkpoint',{credential:presenter.token,body:{label:'Antes de reset'}});
  await request('command',{credential:host.token,body:{id:'reset-test',generation:current.generation,key:'demo',action:'reset'}});
  assert.equal((await request('world',{credential:patient.token})).entities.filter(e=>e.type==='Appointment').length,0);
  const back=await request('control/restore',{credential:presenter.token,body:{id:checkpoint.id}});
  assert.notEqual(back.generation,current.generation);
  assert.equal((await request('world',{credential:patient.token})).entities.filter(e=>e.type==='Appointment').length,2);
  assert.equal((await request('world',{credential:separate.token})).clock.scene,0);
  console.log('PASS · D1, contextos de navegador sin recarga, permisos, concurrencia, aislamiento, reloj y puntos de control');
} finally { await browser.close(); }
