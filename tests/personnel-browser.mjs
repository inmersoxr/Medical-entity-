import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright-core';

const base=process.env.SANTA_ANA_URL||'http://127.0.0.1:4173/';
const dest=process.env.SANTA_ANA_CAPTURES||'.runtime/design';
await mkdir(dest,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
const person='Valeria Santos';
const institutionalId='CSA-0001';
const dialog=()=>page.getByRole('dialog',{name:'Detalle'});
const profile=()=>dialog().getByRole('region',{name:'Ficha institucional'});
const open=async(actor,view)=>{
  const url=new URL(base);
  url.searchParams.set('app',actor);
  url.searchParams.set('vista',view);
  await page.goto(url.href);
};

try {
  await open('direccion','espacial');
  const tower=page.getByLabel('Torre',{exact:true});
  await tower.selectOption('torre3');
  await page.getByLabel('Piso',{exact:true}).selectOption('p3-1');
  await page.locator('.monitor-mosaic').getByRole('button',{name:/Cámara de vestíbulo de ascensores/}).click();
  await page.locator('.canvas[data-floor-detail="ready"]').waitFor({timeout:30000});
  await page.getByRole('button',{name:'Valeria Santos · Enfermera de hospitalización',exact:true}).click();
  await profile().getByText(new RegExp(institutionalId)).waitFor();
  await profile().getByText('Última observación simulada').waitFor();
  await page.screenshot({path:dest+'/deteccion-personal.png',animations:'disabled'});
  await profile().getByRole('button',{name:'Responsabilidades'}).click();
  await profile().getByRole('button',{name:/Ana Torres.*estancia/}).waitFor();
  await profile().getByRole('button',{name:'Hospitalización y enfermería',exact:true}).click();
  await page.locator('.canvas[data-floor-detail="ready"]').waitFor({timeout:30000});
  assert.match(await dialog().locator('.location-path').innerText(),/Torre II.*Piso 1/);
  await dialog().getByText('Personal responsable').waitFor();
  await dialog().getByRole('button',{name:new RegExp(person)}).first().waitFor();

  await page.getByRole('navigation',{name:'Navegación de la aplicación'}).getByRole('button',{name:'Personal hospitalario'}).click();
  await page.getByRole('button',{name:/^Enfermería y auxiliares/}).click();
  await page.getByLabel('Departamento de personal').selectOption('unidad-enfermeria');
  await page.getByLabel('Buscar persona').fill(person);
  await page.locator('[data-staff="enf-santos"]').click();
  await profile().getByText(new RegExp(institutionalId)).waitFor();
  await profile().getByRole('button',{name:'Acreditación'}).click();
  await profile().getByRole('button',{name:/Acreditación interna/}).waitFor();
  await page.getByRole('button',{name:'Cerrar ficha'}).click();
  await page.screenshot({path:dest+'/personal-enfermeria.png',animations:'disabled'});

  await open('seguridad','espacial');
  await page.getByLabel('Fuente espacial').selectOption('camara-ascensores');
  await page.getByRole('button',{name:'Valeria Santos · Enfermera de hospitalización',exact:true}).click();
  await profile().getByText(new RegExp(institutionalId)).waitFor();
  assert.equal(await profile().getByRole('button',{name:'Acreditación'}).count(),0);
  assert.equal(await profile().getByRole('button',{name:'Responsabilidades'}).count(),0);
  assert.equal(await profile().getByText('Contacto institucional').count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS · cámara, detección identificada, ficha, responsabilidades, habitación, directorio y permisos por perfil');
} finally {
  await browser.close();
}
