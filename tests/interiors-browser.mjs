import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';

const base=process.env.SANTA_ANA_URL||'http://127.0.0.1:4173/';
const dest=process.env.SANTA_ANA_CAPTURES||'.runtime/detalle-interiores';
const models=JSON.parse(await readFile(new URL('../web/model/space-models.json',import.meta.url)));
await mkdir(dest,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:1010},reducedMotion:'reduce'});
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
const route=(view,key)=>new URL('?app=direccion&vista='+view+(key?'&ubicacion='+key:''),base).href;
const canvas=page.locator('.canvas');
const at=key=>page.locator('.canvas[data-space-model="'+key+'"][data-space-status="ready"]');
async function capture(name) {
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  await page.screenshot({path:dest+'/'+name+'.png',animations:'disabled',timeout:90000});
}
try {
  await page.goto(route('inicio'));
  await canvas.locator('canvas').waitFor();
  await page.getByRole('navigation',{name:'Departamentos en el mapa'}).waitFor();
  await capture('direccion');
  await page.getByRole('navigation',{name:'Departamentos en el mapa'}).getByRole('button',{name:'Quirófanos',exact:true}).click();
  await at('cirugia').waitFor();
  await page.getByRole('navigation',{name:'Interiores 3D de la planta'}).getByRole('button',{name:'Planta',exact:true}).click();
  await page.locator('.canvas[data-floor-detail="ready"]:not([data-space-model])').waitFor();
  await page.getByLabel('Localizar entidad').selectOption('qx2');
  await at('cirugia').waitFor();
  await page.getByRole('dialog',{name:'Detalle'}).getByRole('heading',{name:'Quirófano 02',exact:true}).waitFor();
  // The same department remains active while the operational context focuses a nested resource.
  await capture('quirofano-02');
  await page.getByRole('button',{name:'Cerrar ficha'}).click();
  await page.getByRole('dialog',{name:'Detalle'}).waitFor({state:'hidden'});
  await at('cirugia').waitFor();
  await page.getByRole('button',{name:'Vista aérea',exact:true}).click();
  await capture('quirofano-planta');
  await page.getByRole('button',{name:'Vista isométrica',exact:true}).click();
  let diagnosticLoads=0;
  page.on('request',request=>{if(new URL(request.url()).pathname.endsWith('/media/espacios/p3-0.glb')) diagnosticLoads++;});
  await page.goto(route('gemelo','p3-0'));
  await at('p3-0').waitFor();
  await capture('diagnostico-t3-planta-comun');
  const diagnosticNav=page.getByRole('navigation',{name:'Interiores 3D de la planta'});
  for(const section of ['Laboratorio clínico','Laboratorio e imagenología']) {
    await diagnosticNav.getByRole('button',{name:section,exact:true}).click();
    await page.getByRole('dialog',{name:'Detalle'}).getByRole('heading',{name:section,exact:true}).waitFor();
    await at('p3-0').waitFor();
  }
  await page.getByLabel('Localizar entidad').selectOption('imagen');
  await page.getByRole('dialog',{name:'Detalle'}).getByRole('heading',{name:'Equipo de estudios de imagen',exact:true}).waitFor();
  await capture('diagnostico-t3-equipo');
  await diagnosticNav.getByRole('button',{name:'Planta',exact:true}).click();
  await at('p3-0').waitFor();
  assert.equal(diagnosticLoads,1,'La planta, sus departamentos y sus recursos deben compartir la misma carga 3D');
  await page.setViewportSize({width:1100,height:840});
  for (const key of Object.keys(models)) {
    await page.goto(route('gemelo',key));
    await at(key).waitFor({timeout:30000});
    await capture(key);
  }
  await page.setViewportSize({width:834,height:1080});
  await page.goto(route('gemelo','farmacia'));
  await at('farmacia').waitFor();
  await capture('farmacia-tablet');
  await page.setViewportSize({width:390,height:844});
  await page.goto(route('inicio'));
  await page.getByRole('button',{name:'Gemelo digital',exact:false}).last().waitFor();
  await capture('direccion-movil');
  await page.goto(route('gemelo','emergencias-pb'));
  await at('emergencias-pb').waitFor();
  const map=await at('emergencias-pb').boundingBox();
  const sheet=await page.getByRole('dialog',{name:'Detalle'}).boundingBox();
  assert.ok(map&&sheet&&sheet.y>=map.y+map.height,'La ficha del espacio debe estar debajo del lienzo en móvil');
  await capture('emergencias-movil');
  assert.deepEqual(errors,[]);
  console.log('PASS · Dirección, retorno a planta, recursos anidados, interiores 3D y ficha móvil');
} finally {
  await browser.close();
}
