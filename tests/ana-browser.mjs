import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { profiles,views } from '../web/model/profiles.js';
import { moment } from '../web/model/scenes.js';

const url=process.env.SANTA_ANA_URL || 'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const sharedEndpoint=process.env.DEMO_API;
const testViewport={width:1400,height:950};
const context=await browser.newContext({viewport:testViewport});
const participantContexts=new Map();
const errors=[];
function observe(page) {
  page.setDefaultTimeout(30000);
  page.on('pageerror',error=>errors.push(error.message));
  return page;
}
let page=observe(await context.newPage());
let pageActor;

async function sessionRequest(operation,data,token) {
  const response=await fetch(new URL('v1/demo/'+operation,sharedEndpoint),{
    method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
    body:JSON.stringify(data)
  });
  const body=await response.json();
  assert.ok(response.ok,operation+': '+(body.error??response.status));
  return body;
}
let host;
async function connectActor(actor) {
  if (pageActor===actor) return page;
  await page.close();
  let isolated=participantContexts.get(actor);
  if (!isolated) {
    host ??= await sessionRequest('create',{},process.env.DEMO_CREATE_KEY||'local-only');
    let member=host;
    if (actor!=='direccion') {
      const invitation=await sessionRequest('invite',{actor},host.token);
      member=await sessionRequest('join',{},invitation.code);
    }
    isolated=await browser.newContext({viewport:testViewport});
    await isolated.addInitScript(membership=>{
      if (!sessionStorage.getItem('santa-ana.membership')) {
        sessionStorage.setItem('santa-ana.membership',JSON.stringify(membership));
      }
    },{...member,endpoint:sharedEndpoint});
    participantContexts.set(actor,isolated);
  }
  const target=observe(await isolated.newPage());
  const route=new URL(url);
  route.searchParams.set('app',actor);
  await target.goto(route.href);
  pageActor=actor;
  return target;
}
const button=(name,root=page)=>root.getByRole('button',{name,exact:true});
const status=name=>page.getByRole('status').filter({hasText:'Operación confirmada · '+name});
const detail=()=>page.getByRole('dialog',{name:'Detalle'});
async function spatialDetail(name,location,buttonName='Ubicar en el gemelo') {
  await button(name).first().click();
  await detail().getByRole('button',{name:buttonName,exact:true}).click();
  await page.locator('.canvas[data-floor-detail="ready"]').waitFor({timeout:30000});
  assert.match(await detail().locator('.location-path').innerText(),new RegExp(location));
  await button('Cerrar ficha').click();
}
async function app(actor,section) {
  if (sharedEndpoint) page=await connectActor(actor);
  else if (actor==='presentador') await page.goto(new URL('?app=presentador',url).href);
  else {
    await button('Cambiar aplicación').filter({visible:true}).click();
    await button(profiles[actor].label,page.getByRole('dialog',{name:'Aplicaciones'})).click();
  }
  await page.getByRole('heading',{name:profiles[actor].label,exact:true,level:1}).waitFor();
  const destination=section??(!['presentador','direccion'].includes(actor) ? views[profiles[actor].role][0][0] : undefined);
  if (destination) await button(destination,page.getByRole('navigation',{name:'Navegación de la aplicación'})).click();
}
async function captureHome(actor,tag) {
  const directory=process.env.SANTA_ANA_CAPTURES;
  const checkHandoff=['paciente-cirugia','enfermeria-activa'].includes(tag);
  if (sharedEndpoint||(!directory&&!checkHandoff)) return;
  if (directory) await mkdir(directory,{recursive:true});
  const preview=observe(await context.newPage());
  const route=new URL(url);
  route.searchParams.set('app',actor);
  try {
    for (const [device,viewport] of [['desktop',testViewport],['tablet',{width:834,height:1080}],['movil',{width:390,height:844}]]) {
      await preview.setViewportSize(viewport);
      await preview.goto(route.href);
      await preview.getByRole('heading',{name:profiles[actor].label,level:1,exact:true}).waitFor();
      if (tag==='paciente-cirugia') {
        await preview.getByRole('heading',{name:'Mi próxima cirugía'}).waitFor();
        await preview.getByText('Ingreso a las 06:30').waitFor();
        assert.equal(await preview.getByText('No tienes citas programadas.').count(),0);
        await preview.getByRole('button',{name:/Mi código de llegada.*Ingreso quirúrgico/}).waitFor();
      }
      if (tag==='enfermeria-activa') {
        const row=preview.locator('.nursing-workbench .work-row').filter({hasText:'Ana Martínez'}).first();
        assert.match(await row.innerText(),/Cama H-/);
        assert.doesNotMatch(await row.innerText(),/UCI/);
      }
      if (!directory) break;
      await preview.evaluate(()=>document.fonts.ready);
      await preview.screenshot({path:directory+'/'+tag+'-'+device+'.png',animations:'disabled'});
    }
  } finally {await preview.close();}
}
async function run(name,{root=page,label,value}={}) {
  if (label) await root.getByLabel(label).fill(value);
  await button(name,root).and(root.locator("button.action").filter({visible:true}).and(root.locator("button.action:not([data-fixture] button)"))).click();
  try { await status(name).waitFor(); }
  catch (error) {
    const alerts=await page.getByRole('alert').allTextContents();
    if (alerts.length) error.message+=' · '+alerts.join(' · ');
    throw error;
  }
}
async function code(name) {
  const search=page.getByRole('searchbox').or(page.getByLabel('Buscar registros',{exact:true}));
  if (await search.count()) await search.fill(name);
  await button(name).click();
  const value=await detail().locator('code').textContent();
  assert.ok(value?.length>=30);
  await button('Cerrar ficha').click();
  if (await search.count()) await search.clear();
  return value;
}
async function chapter(index) {
  await app('presentador');
  await page.getByLabel('Capítulo').selectOption(String(index));
  await page.locator('.demo-label').filter({hasText: moment(index).slice(0,16).replace('T',' ')}).waitFor();
}
const episode='Episodio quirúrgico · Ana Martínez';
const visit='Consulta · Dra. Elena Vega';

try {
  const response=await page.goto(new URL('?app=direccion',url).href);
  assert.ok(response.ok());
  await page.getByRole('heading',{name:profiles.direccion.label,level:1}).waitFor();
  if (process.env.SANTA_ANA_COMMIT) {
    const published=await context.request.get(new URL('deployment.json',url).href);
    assert.equal((await published.json()).commit,process.env.SANTA_ANA_COMMIT);
  }
  await app('paciente');
  await page.getByRole('button',{name:/^Cirugía general /}).click();
  await run('Reservar cita',{root:page.locator('[data-entity="franja-vega"]')});
  await button('Pagar después desde Mis citas').click();
  await button('Mis citas',page.getByRole('navigation')).click();
  await run('Simular pago');
  const appointmentCode=await code(visit);
  await captureHome('paciente','paciente-cita');
  await spatialDetail(visit,'Torre I.*Piso 3','Ver consultorio digital');

  await chapter(1);
  await app('recepcion');
  await run('Confirmar llegada',{root:page.locator('tr').filter({hasText:visit}),label:'Código de llegada',value:appointmentCode});
  await app('vega');
  for (const action of ['Llamar a paciente','Abrir consulta','Firmar orden de laboratorio','Firmar orden de imagenología']) await run(action);
  await captureHome('vega','portal-medico-activo');
  await captureHome('recepcion','recepcion-activa');
  await run('Registrar antecedentes y síntomas',{label:'Observaciones clínicas simuladas',value:'Caso completamente sintético para la demostración.'});

  await chapter(2);
  for (const role of ['laboratorio','imagenologia']) {
    await app(role);
    for (const action of ['Programar examen','Registrar llegada al examen','Iniciar examen','Registrar resultado ficticio','Validar y publicar resultado']) await run(action);
    await captureHome(role,role+'-activo');
  }
  await app('paciente','Mis estudios');
  await button('Resultado de imagenologia · ficticio').click();
  await detail().getByText('Ecografía abdominal simulada',{exact:true}).waitFor();
  const image=detail().getByRole('img',{name:'Ecografía generada con geometría y textura sintéticas'});
  assert.ok(await image.evaluate(element=>element.decode().then(()=>element.naturalWidth>0)));
  await button('Cerrar ficha').click();
  await app('vega');
  await run('Programar segunda consulta');

  await chapter(3);
  await app('vega');
  await run('Completar revisión diagnóstica');
  await run('Solicitar cirugía del episodio');
  await app('quirofano');
  assert.equal(await button('Quirófano 01 · ocupado').isDisabled(),true);
  await run('Reservar sala compatible · Quirófano 02');
  await run('Coordinar personal, instrumental y cama UCI · Cama UCI-01');
  await app('vega');
  await run('Confirmar fecha y recursos quirúrgicos');
  await app('anestesia');
  await run('Validar evaluación preanestésica');
  await app('esterilizacion');
  await run('Liberar lote estéril y verificar sala');
  await app('enfermeria');
  await run('Verificar cama UCI y habitación');

  await chapter(4);
  await app('paciente','Mis citas');
  await page.getByText('Indicaciones preoperatorias',{exact:true}).first().waitFor();
  const surgeryCode=await code(episode);
  await captureHome('paciente','paciente-cirugia');
  await captureHome('quirofano','quirofano-activo');
  await chapter(5);
  await app('admisiones','Estancias y traslados');
  await run('Confirmar ingreso quirúrgico',{label:'Código de llegada',value:surgeryCode});
  await app('enfermeria');
  await run('Acompañar y registrar controles preoperatorios');
  await app('quirofano');
  await run('Autorizar traslado al quirófano');

  await chapter(6);
  await app('enfermeria');
  await run('Trasladar al quirófano');
  await app('quirofano');
  await run('Confirmar equipo presente e iniciar intervención');
  await spatialDetail(episode,'Torre III.*Piso 1');
  await app('anestesia');
  await run('Registrar observación intraoperatoria simulada');
  await app('vega');
  await run('Firmar registro de intervención',{label:'Observaciones clínicas simuladas',value:'Intervención sintética concluida. Corresponde observación en UCI.'});
  await chapter(7);
  await app('quirofano');
  await run('Concluir y autorizar traslado a UCI');
  await captureHome('limpieza','operaciones-activas');
  await app('limpieza');
  await run('Iniciar acondicionamiento');
  await run('Confirmar limpieza');
  await app('calidad');
  await run('Liberar quirófano');
  await app('intensivos');
  await run('Recibir en UCI');
  await run('Registrar control de signos simulados · Control inicial');
  await spatialDetail(episode,'Cuidados intensivos');
  await app('vega');
  await run('Firmar orden de cuidado y farmacia');
  await captureHome('farmacia','farmacia-activa');
  await app('farmacia');
  await run('Entregar suministro a UCI');
  await app('intensivos');
  await run('Confirmar administración simulada');
  await run('Registrar control de signos simulados · Control estable');

  await chapter(8);
  await app('vega');
  await run('Autorizar traslado a habitación');
  await app('admisiones','Estancias y traslados');
  await run('Confirmar disponibilidad de habitación');
  await app('enfermeria');
  await run('Registrar traslado y recepción en habitación');
  await run('Registrar ronda de recuperación');
  await app('paciente','Mis citas');
  await run('Autorizar visita de un familiar');
  const familyVisit=await code('Visita autorizada · familiar');
  await app('seguridad','Centro espacial');
  await page.getByLabel('Fuente espacial',{exact:true}).selectOption('camaraqx');
  await run('Simular permanencia en acceso restringido',{root:page.locator('.spatial-panel')});
  const detection=page.getByRole('button',{name:'P-01 · 12 min de permanencia',exact:true});
  await detection.click();
  assert.equal(await detection.getAttribute('aria-pressed'),'true');
  await page.locator('.canvas[data-floor-detail="ready"]').waitFor({timeout:30000});
  await page.getByRole('button',{name:/P-01.*Cámara de pasillo quirúrgico/}).click();
  assert.equal(await detection.getAttribute('aria-pressed'),'true');
  await button('Incidencias e intervenciones',page.getByRole('navigation')).click();
  await run('Asignar agente de seguridad · Lucía Silva · agente demo');
  await run('Verificar visita presencialmente',{label:'Código de visita',value:familyVisit});
  await run('Cerrar intervención de acceso');

  await captureHome('enfermeria','enfermeria-activa');
  await chapter(9);
  await app('vega');
  await run('Firmar alta y continuidad de cuidados',{
    label:'Informe e instrucciones de recuperación',value:'Informe sintético de alta. Consultar indicaciones y acudir a la cita de seguimiento.'
  });
  await app('enfermeria');
  await run('Completar preparación para la salida');
  await app('finanzas');
  await run('Consolidar y emitir liquidación');
  await app('paciente','Mis citas');
  await run('Pagar liquidación simulada');
  await button('Mis recetas y documentos',page.getByRole('navigation')).click();
  await run('Autorizar retiro por un familiar');
  const prescription=await code('Receta de recuperación · simulada');
  await app('farmacia');
  await run('Validar QR y preparar entrega',{label:'Código de la receta',value:prescription});
  await run('Confirmar entrega al familiar');
  await app('admisiones','Estancias y traslados');
  await run('Registrar salida de la habitación');
  await app('limpieza');
  await run('Confirmar limpieza',{root:page.locator('[data-entity]').filter({hasText:'Acondicionar habitación tras el alta'})});
  await app('calidad');
  await run('Aprobar habitación',{root:page.locator('[data-entity]').filter({hasText:'Cama H-01'})});

  await chapter(10);
  await app('paciente','Mis citas');
  await page.reload();
  await button('Mis citas',page.getByRole('navigation')).click();
  await page.getByText('en recuperación domiciliaria',{exact:true}).waitFor();
  await page.getByLabel('Filtrar por categoría',{exact:true}).selectOption('Reminder');
  await button('Horario de la receta simulada').first().waitFor();
  await button('Mis recetas y documentos',page.getByRole('navigation')).click();
  await button('Informe de alta · demostración').waitFor();
  await page.getByText('dispensada',{exact:true}).waitFor();
  assert.deepEqual(errors,[]);
  console.log('PASS · episodio completo de Ana, reloj, documentos y persistencia · '+
    (sharedEndpoint?'contextos independientes con Worker y D1':'navegador con IndexedDB'));
} finally {
  await browser.close();
}
