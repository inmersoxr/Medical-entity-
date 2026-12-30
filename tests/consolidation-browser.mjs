import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright-core';

const base=process.env.SANTA_ANA_URL||'http://127.0.0.1:4173/';
const captures=process.env.SANTA_ANA_CAPTURES;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
const page=await context.newPage();
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
const route=(actor,view,space)=>{
  const url=new URL(base);
  if (actor) url.searchParams.set('app',actor);
  if (view!==undefined) url.searchParams.set('vista',view);
  if (space) url.searchParams.set('ubicacion',space);
  return url.href;
};
const dialog=()=>page.getByRole('dialog',{name:'Detalle'});
const confirm=text=>page.getByRole('status').filter({hasText:'Operación confirmada · '+text}).waitFor();
const snap=async name=>{
  if (!captures) return;
  await mkdir(captures,{recursive:true});
  await page.screenshot({path:captures+'/'+name+'.png',animations:'disabled'});
};

try {
  await page.goto(route());
  await page.getByRole('heading',{name:'Ecosistema hospitalario'}).waitFor();
  assert.equal(await page.getByRole('link',{name:/Presentation Studio/}).count(),0);
  await page.getByRole('link',{name:/Hospital Operations Center/}).click();
  await page.getByRole('heading',{name:'Hospital Operations Center',level:1}).waitFor();
  await page.getByText('Hospitalización',{exact:true}).filter({visible:true}).first().click();
  await page.getByRole('button',{name:'Enfermería',exact:true}).click();
  await page.getByRole('heading',{name:'Enfermería',level:2,exact:true}).waitFor();
  assert.equal(new URL(page.url()).searchParams.get('app'),'direccion');
  await page.getByRole('button',{name:'Personal y turnos'}).click();
  await page.getByRole('button',{name:/Valeria Santos/}).first().waitFor();
  await snap('direccion-enfermeria');

  await page.setViewportSize({width:390,height:844});
  await page.goto(route('paciente',0));
  await page.getByRole('button',{name:/^Cirugía general /}).click();
  await page.getByRole('button',{name:'Dra. Elena Vega',exact:true}).click();
  await dialog().getByRole('button',{name:'2026-12-02 · 09:30',exact:true}).first().click();
  const checkout=page.getByRole('dialog',{name:'Reserva de consulta'});
  await checkout.getByRole('radio',{name:'Transferencia'}).check();
  await snap('reserva-transferencia-movil');
  await checkout.getByRole('button',{name:'Confirmar y simular pago'}).click();
  await checkout.getByRole('heading',{name:'Consulta confirmada'}).waitFor();
  await checkout.getByRole('button',{name:'Ver confirmación y QR'}).click();
  await dialog().getByRole('img',{name:'Código QR de llegada'}).waitFor();
  await snap('reserva-confirmada-movil');

  await page.setViewportSize({width:1360,height:900});
  await page.goto(route('urgencias'));
  await page.getByRole('heading',{name:'Emergencias · Llegadas',level:1}).waitFor();
  const arrival=page.locator('form').filter({hasText:'Registrar llegada sin cita'});
  await arrival.getByLabel('Nombre ficticio del paciente').fill('Paciente ficticia de prueba');
  await arrival.getByRole('button',{name:'Registrar llegada sin cita'}).click();
  await confirm('Registrar llegada sin cita');

  await page.getByRole('button',{name:'Triaje',exact:true}).click();
  await page.getByRole('button',{name:/Paciente ficticia de prueba/}).first().click();
  await dialog().getByRole('button',{name:'Iniciar triaje'}).click();
  await dialog().getByRole('button',{name:'Registrar prioridad · prioritaria'}).click();
  await dialog().getByRole('button',{name:'Asignar box y equipo · Box 01 · Valoración'}).click();
  await confirm('Asignar box y equipo');
  await dialog().getByRole('button',{name:'Cerrar ficha'}).click();
  await page.getByRole('button',{name:'Atención médica',exact:true}).click();
  await page.getByRole('button',{name:/Paciente ficticia de prueba/}).first().click();
  await dialog().getByRole('button',{name:'Iniciar atención médica'}).click();
  await dialog().getByRole('button',{name:'Solicitar imagen urgente'}).click();
  await confirm('Solicitar imagen urgente');
  await page.goto(route('imagenologia'));
  await page.getByRole('button',{name:/Paciente ficticia de prueba/}).waitFor();
  await snap('imagenologia-orden-urgente');

  await page.goto(route('direccion','gemelo','box-urg-1'));
  await dialog().getByRole('heading',{name:'Box 01 · Valoración'}).waitFor();
  await page.locator('.canvas[data-floor-detail="ready"]').waitFor({timeout:30000});
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  await snap('emergencias-planta-y-box');
  assert.deepEqual(errors,[]);
  console.log('PASS · gestión conserva identidad, reserva con transferencia y QR, triaje, orden urgente y box 3D');
} finally { await browser.close(); }
