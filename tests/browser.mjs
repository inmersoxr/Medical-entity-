import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { profiles,views } from '../web/model/profiles.js';

const url=process.env.SANTA_ANA_URL || 'http://127.0.0.1:4173/';
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM || '/usr/bin/chromium',
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']
});
const faults=[];
const context=await browser.newContext({ viewport:{width:1440,height:950} });
const page=await context.newPage();
page.setDefaultTimeout(30000);
page.on('pageerror',error => faults.push(error.message));
page.on('request',request => {
  if (request.url().includes('/v1/healthcare/')) faults.push('Unexpected backend request');
});
const row=key => page.locator(`[data-entity="${key}"]`).first();
const button=(name,root=page) => root.getByRole('button',{name,exact:true});
const section=name => button(name,page.getByRole('navigation')).click();
async function app(key,target=page) {
  if (key==='presentador') await target.goto(new URL('?app=presentador',url).href);
  else {
    await button('Cambiar aplicación',target).filter({visible:true}).click();
    await button(profiles[key].label,target.getByRole('dialog',{name:'Aplicaciones'})).click();
  }
  await target.getByRole('heading',{name:profiles[key].label,exact:true,level:1}).waitFor();
  if (!['direccion','presentador'].includes(key)) {
    const navigation=target.getByRole('navigation',{name:'Navegación de la aplicación'});
    if (key==='paciente' && await target.getByRole('navigation',{name:'Accesos desde el teléfono'}).isVisible()) {
      await button('Buscar médico o especialidad',target).click();
    } else await button(views[profiles[key].role][0][0],navigation).click();
  }
}
async function operate(name, root=page) {
  await button(name,root).and(root.locator('button:not([data-fixture] button)')).click();
  await page.getByRole('status').filter({hasText:'Operación confirmada · ' + name}).waitFor();
}
try {
  const response=await page.goto(url);
  assert.ok(response.ok());
  await page.getByRole('heading',{name:'Ecosistema hospitalario',level:1}).waitFor();
  const portalLinks=page.locator('.portal-entry');
  assert.equal(await portalLinks.count(),13);
  assert.equal(new Set(await portalLinks.evaluateAll(links=>links.map(link=>link.href))).size,13);
  await portalLinks.filter({hasText:'Hospital Operations Center'}).click();
  await page.getByRole('heading',{ name:'Hospital Operations Center',level:1 }).waitFor();
  if (process.env.SANTA_ANA_COMMIT) {
    const build=await context.request.get(new URL('deployment.json',url).href);
    assert.equal((await build.json()).commit,process.env.SANTA_ANA_COMMIT);
  }

  await app('paciente');
  await page.getByLabel('Buscar especialista').fill('cirugía general');
  assert.equal(await page.getByRole('button',{name:'Dr. Mateo Mora',exact:true}).count(),0);
  const secondTab=await context.newPage();
  await secondTab.goto(new URL('?app=recepcion',url).href);
  await app('recepcion',secondTab);
  await operate('Reservar cita',row('franja-vega'));
  await secondTab.getByText('Consulta · Dra. Elena Vega',{exact:true}).waitFor();
  await secondTab.close();
  await button('Pagar después desde Mis citas').click();
  await section('Mis citas');
  await operate('Simular pago');
  await page.reload();
  await section('Mis citas');
  await page.getByText('pagada',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Consulta · Dra. Elena Vega',exact:true}).click();
  const code=await page.getByRole('dialog',{name:'Detalle'}).locator('code').textContent();
  await button('Cerrar ficha').click();
  await app('recepcion');
  const consultation=page.locator('tr').filter({hasText:'Consulta · Dra. Elena Vega'});
  await consultation.getByLabel('Código de llegada').fill(code);
  await operate('Confirmar llegada',consultation);
  await app('vega');
  await operate('Llamar a paciente');
  await operate('Abrir consulta');
  await operate('Firmar orden de laboratorio');
  await operate('Solicitar cirugía programada');

  await app('laboratorio');
  for (const name of ['Programar examen','Registrar llegada al examen','Iniciar examen','Registrar resultado ficticio','Validar y publicar resultado']) await operate(name);
  await app('vega');
  await section('Resultados y recetas');
  await operate('Revisar resultado');
  await operate('Firmar receta ficticia');
  await app('farmacia');
  await operate('Dispensar receta ficticia');
  await app('paciente');
  await section('Mis recetas y documentos');
  await page.getByText('dispensada',{exact:true}).waitFor();

  await app('quirofano');
  const occupied=button('Quirófano 01 · ocupado');
  assert.equal(await occupied.isDisabled(),true);
  await operate('Asignar quirófano · Quirófano 02');
  await operate('Asignar equipo de turno');
  await app('esterilizacion');
  await section('Instrumental');
  await operate('Validar esterilización');
  await section('Preparación de sala');
  await operate('Confirmar preparación');
  await app('quirofano');
  await operate('Iniciar uso de quirófano');
  await section('Salas y franjas');
  await row('qx2').getByText('ocupado',{exact:true}).waitFor();
  await section('Agenda quirúrgica');
  await operate('Terminar y enviar a limpieza');
  await app('limpieza');
  await operate('Confirmar limpieza');
  await app('calidad');
  await operate('Liberar quirófano',row('qx2'));

  await app('admisiones');
  for (const location of ['Torre II','Piso 1','Hospitalización y enfermería']) {
    const prefix=page.locator('.capacity-grid').getByRole('button',{name:new RegExp('^'+location+' ')});
    await prefix.click();
  }
  await row('cama01').locator('.choice-list summary').click();
  await row('cama01').getByRole('searchbox').fill('ana martinez');
  await operate('Asignar cama · Ana Martínez',row('cama01'));
  await app('enfermeria');
  await operate('Registrar ronda',page.locator('article').filter({hasText:'Ronda · Cama H-01'}));
  await app('admisiones');
  await section('Estancias y traslados');
  await operate('Registrar alta',page.locator('tr').filter({hasText:'Ana Martínez · estancia'}));
  await app('limpieza');
  await operate('Confirmar limpieza');
  await app('calidad');
  await operate('Aprobar habitación',row('cama01'));

  await app('compras');
  const restock=page.locator('tr').filter({hasText:'Reposición · Suministro de farmacia'});
  await operate('Emitir orden de compra',restock);
  await operate('Recibir en bodega',restock);
  await app('logistica');
  await operate('Entregar al departamento');
  await app('finanzas');
  await page.getByLabel('Buscar registros').fill('Egreso · adquisición de materiales');
  await page.getByText('Egreso · adquisición de materiales',{exact:true}).waitFor();

  await app('seguridad');
  await page.getByLabel('Fuente espacial').selectOption('camara');
  await operate('Capturar conteo anónimo',page.locator('.spatial-panel'));
  await operate('Simular congestión',page.locator('.spatial-panel'));
  await section('Incidencias e intervenciones');
  await operate('Asignar intervención');
  await operate('Registrar intervención y cierre');

  await app('direccion');
  await button('Gemelo digital',page.getByRole('navigation',{name:'Navegación de la aplicación'})).click();
  await page.locator('canvas').waitFor();
  await page.locator('.canvas-message').waitFor({state:'hidden'});
  await button('Vista aérea').click();
  await page.getByText('Campus Santa Ana · Norte arriba',{exact:true}).waitFor();
  await page.getByLabel('Localizar entidad').selectOption('plaza-central');
  await page.getByRole('heading',{name:'Plaza central de conexión',exact:true}).waitFor();
  await button('Cerrar ficha').click();
  await page.getByLabel('Localizar entidad').selectOption('patio-longitudinal');
  await page.getByRole('heading',{name:'Patio longitudinal · enlace con Torre II',exact:true}).waitFor();
  await page.getByRole('dialog',{name:'Detalle'}).getByRole('button',{name:'Torre II',exact:true}).click();
  await page.getByText(/Acceso: Manuel J. Calle 1-104/).waitFor();
  await button('Cerrar ficha').click();
  await page.getByLabel('Torre',{exact:true}).selectOption('torre2');
  assert.equal(await page.getByLabel('Piso',{exact:true}).locator('option').count(),9);
  await page.getByLabel('Piso',{exact:true}).selectOption('p2--1');
  assert.equal(await page.getByLabel('Piso',{exact:true}).inputValue(),'p2--1');
  await page.getByLabel('Torre',{exact:true}).selectOption('torre4');
  await page.getByLabel('Piso',{exact:true}).selectOption('p4-azotea');
  await button('Vista en perspectiva').click();
  await page.getByLabel('Torre',{exact:true}).selectOption('torre3');
  await page.getByLabel('Piso',{exact:true}).selectOption('p3-1');
  await page.getByLabel('Localizar entidad').selectOption('qx2');
  await page.getByRole('heading',{name:'Quirófano 02',exact:true}).waitFor();
  await button('Cerrar ficha').click();
  await page.getByLabel('Separar niveles').check();
  await page.getByLabel('Capa',{exact:true}).selectOption('Cámaras y sensores');

  const mobile=await browser.newPage({ viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2 });
  await mobile.goto(new URL('?app=paciente',url).href);
  await app('paciente',mobile);
  assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth),true);
  await mobile.getByRole('button',{name:/^Cirugía general /}).click();
  await button('Reservar cita',mobile.locator('[data-entity="franja-vega"]')).click();
  await mobile.getByRole('status').filter({hasText:'Operación confirmada'}).waitFor();
  await mobile.close();

  for (const key of Object.keys(profiles).filter(key=>!profiles[key].directoryOnly)) await app(key);
  await app('direccion');
  await button('Restablecer ensayo').click();
  await button('Confirmar restablecimiento').click();
  await page.getByRole('status').filter({hasText:'Escenario restablecido'}).waitFor();
  await app('paciente');
  await page.getByRole('button',{name:/^Cirugía general /}).click();
  await page.locator('[data-entity="franja-vega"]').getByRole('button',{name:'Reservar cita'}).waitFor();
  assert.deepEqual(faults,[]);
  console.log('PASS · 21 perfiles, atención, quirófanos, hospitalización, abastecimiento, seguridad, GLB, móvil, persistencia, pestañas y reset');
} finally {
  await browser.close();
}
