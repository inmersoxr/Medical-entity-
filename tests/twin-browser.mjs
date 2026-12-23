import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright-core';

const base=process.env.SANTA_ANA_URL||'http://127.0.0.1:4173/';
const dest=process.env.SANTA_ANA_CAPTURES||'.runtime/design';
await mkdir(dest,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:1070},reducedMotion:'reduce'});
const failures=[];
const loaded=[];
page.on('pageerror',error=>failures.push(error.message));
page.on('response',response=>{
  if (response.ok()&&response.url().includes('/media/interiores/')) loaded.push(new URL(response.url()).pathname.split('/').at(-1));
});
const detail=()=>page.getByRole('dialog',{name:'Detalle'});
const tree=()=>page.getByRole('navigation',{name:'Ubicación actual'});
async function open(actor,view) {
  const url=new URL(base);
  url.searchParams.set('app',actor);
  url.searchParams.set('vista',view);
  await page.goto(url.href);
  await page.locator('main h1').waitFor();
}
async function floorReady() {
  await page.locator('.canvas[data-floor-detail="ready"]').waitFor({timeout:30000});
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
}
try {
  await open('direccion','gemelo');
  await page.locator('.canvas canvas').waitFor();
  assert.equal(loaded.length,0);
  await page.getByLabel('Torre',{exact:true}).selectOption('torre3');
  await page.getByLabel('Piso',{exact:true}).selectOption('p3-1');
  await floorReady();
  assert.deepEqual(loaded,['p3-1.glb']);
  await page.screenshot({path:dest+'/gemelo-planta-quirurgica.png',animations:'disabled'});
  await page.getByLabel('Localizar entidad').selectOption('qx2');
  await detail().getByRole('heading',{name:'Quirófano 02',exact:true}).waitFor();
  await floorReady();
  await page.screenshot({path:dest+'/gemelo-quirofano-02.png',animations:'disabled'});
  await tree().getByRole('button',{name:'Campus',exact:true}).click();
  await page.getByLabel('Torre',{exact:true}).selectOption('torre4');
  await page.getByLabel('Piso',{exact:true}).selectOption('p4-3');
  await floorReady();
  await page.screenshot({path:dest+'/gemelo-hospitalizacion.png',animations:'disabled'});
  assert.deepEqual(loaded,['p3-1.glb','p4-3.glb']);

  if (process.env.SANTA_ANA_TYPOLOGIES) {
    const views=[
      ['recepcion','entrada'],['consultorio','consulta-304'],['hospitalizacion','habitacion-demo-4-4-1'],
      ['cuidados-intensivos','uci'],['imagenologia','diagnostico'],['laboratorio','laboratorio-t3'],
      ['emergencias','emergencias-pb'],
      ['farmacia','farmacia-t2'],['administracion','gestion'],['cafeteria','cafeteria-panoramica'],
      ['estacionamiento','parqueo-b1']
    ];
    for (const [name,key] of views) {
      const route=new URL(base);
      route.searchParams.set('app','direccion');
      route.searchParams.set('vista','gemelo');
      route.searchParams.set('ubicacion',key);
      await page.goto(route.href);
      await detail().waitFor();
      await floorReady();
      await page.screenshot({path:dest+'/gemelo-'+name+'.png',animations:'disabled'});
    }
  }

  await open('seguridad','espacial');
  await page.getByLabel('Fuente espacial').selectOption('camaraqx');
  await floorReady();
  assert.equal(await page.locator('.monitor-mosaic button').count(),2);
  await page.getByRole('button',{name:'Simular permanencia en acceso restringido',exact:true}).click();
  const box=page.getByRole('button',{name:'P-01 · 12 min de permanencia',exact:true});
  await box.waitFor();
  await box.click();
  assert.equal(await box.getAttribute('aria-pressed'),'true');
  await page.getByRole('button',{name:/^P-01.*Cámara de pasillo quirúrgico/}).click();
  assert.equal(await box.getAttribute('aria-pressed'),'true');
  await page.screenshot({path:dest+'/monitoreo-deteccion.png',animations:'disabled'});
  await page.getByRole('button',{name:'Verificación presencial de acceso',exact:false}).last().click();
  await detail().getByRole('heading',{name:'Verificación presencial de acceso',exact:true}).waitFor();
  await page.setViewportSize({width:390,height:844});
  for (const [id,title] of [['emergencias-pb','Triaje y emergencias'],['laboratorio-t3','Laboratorio clínico']]) {
    const route=new URL(base);
    route.searchParams.set('app','direccion');
    route.searchParams.set('vista','gemelo');
    route.searchParams.set('ubicacion',id);
    await page.goto(route.href);
    await detail().getByRole('heading',{name:title,exact:true}).waitFor();
    await floorReady();
    const canvas=await page.locator('.canvas').boundingBox();
    const sheet=await detail().boundingBox();
    assert.ok(canvas&&sheet&&sheet.y>=canvas.y+canvas.height,'El detalle móvil no tapa el corte 3D');
  }

  assert.deepEqual(failures,[]);
  console.log('PASS · carga por planta, selección de quirófano, cámaras del piso y detección anónima vinculada');
} finally {
  await browser.close();
}
