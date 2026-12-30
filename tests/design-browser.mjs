import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright-core';
import {profiles} from '../web/model/profiles.js';

const url=process.env.SANTA_ANA_URL||'http://127.0.0.1:4173/';
const directory=process.env.SANTA_ANA_CAPTURES||'.runtime/design';
await mkdir(directory,{recursive:true});
const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']
});
const modes=[
  ['desktop',{width:1440,height:1024}],
  ['tablet',{width:834,height:1080}],
  ['movil',{width:390,height:844}]
];
const errors=[];
const appURL=(actor,view)=>{
  const target=new URL(url);
  target.searchParams.set('app',actor);
  if (view!==undefined) target.searchParams.set('vista',view);
  return target.href;
};
async function open(page,actor,view) {
  await page.goto(appURL(actor,view));
  await page.getByRole('heading',{name:profiles[actor].label,level:1,exact:true}).waitFor();
}
async function shot(page,name) {
  await page.screenshot({path:directory+'/'+name+'.png',animations:'disabled',timeout:90000});
}
try {
  for (const [mode,viewport] of modes) {
    const context=await browser.newContext({viewport,isMobile:mode==='movil',hasTouch:mode!=='desktop'});
    const page=await context.newPage();
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(url);
    await page.getByRole('heading',{name:'Ecosistema hospitalario',level:1}).waitFor();
    await shot(page,'portal-'+mode);
    for (const [actor,profile] of Object.entries(profiles).filter(([,profile])=>!profile.directoryOnly)) {
      await open(page,actor);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),mode+' · '+profile.label);
      if (actor==='direccion'&&mode==='desktop') {
        await page.locator('.canvas canvas').waitFor();
        await page.locator('.canvas-message').waitFor({state:'hidden'});
        await shot(page,'direccion-desktop');
      }
      await shot(page,actor+'-'+mode);
      if (actor==='seguridad') {
        for(const width of [834,390,360,viewport.width]) {
          await page.setViewportSize({width,height:viewport.height});
          await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
          assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Monitoreo a '+width+' px');
        }
      }
    }
    if (mode==='movil') {
      await open(page,'paciente',0);
      await page.getByRole('button',{name:/^Cirugía general /}).click();
      await page.locator('[data-entity="franja-vega"]').getByRole('button',{name:'Reservar cita'}).click();
      await page.getByText('Operación confirmada · Reservar cita').waitFor();
      await open(page,'paciente',1);
      await page.getByRole('button',{name:'Simular pago',exact:true}).click();
      await page.getByText('Operación confirmada · Simular pago').waitFor();
      await open(page,'paciente');
      await page.getByRole('button',{name:'Mi código de llegada'}).waitFor();
      await shot(page,'paciente-cita-movil');
      await page.getByRole('button',{name:'Mi código de llegada'}).click();
      await page.getByRole('img',{name:'Código QR de llegada'}).waitFor();
    }
    if (mode==='desktop') {
      await open(page,'presentador');
      await page.getByRole('heading',{name:'Presentation Studio',level:1}).waitFor();
      assert.equal(await page.locator('.studio-chapters button').count(),11);
      await page.getByLabel('Nombre del punto de control').fill('Comienzo del ensayo');
      await page.getByRole('button',{name:'Guardar punto de control'}).click();
      await page.getByRole('button',{name:'Recuperar Comienzo del ensayo'}).waitFor();
      await page.getByLabel('Capítulo').selectOption('4');
      await page.getByRole('heading',{name:'Preparación preoperatoria',level:2}).waitFor();
      await shot(page,'studio-desktop');
      await page.getByRole('button',{name:'Recuperar Comienzo del ensayo'}).click();
      await page.getByRole('heading',{name:'Reserva médica',level:2}).waitFor();
      await page.locator('.studio-apps').getByRole('button',{name:'Mi Santa Ana'}).click();
      await page.getByRole('heading',{name:'Especialistas',level:2}).waitFor();
      await open(page,'admisiones',0);
      assert.equal(await page.locator('[data-entity="cama01"]').count(),0);
      const capacity=page.locator('.capacity-grid');
      await capacity.getByRole('button',{name:/^Torre II /}).click();
      await capacity.getByRole('button',{name:/^Piso 1 /}).click();
      await capacity.getByRole('button',{name:/^Hospitalización y enfermería /}).click();
      await page.locator('[data-entity="cama01"]').waitFor();
    }
    await context.close();
  }
  assert.deepEqual(errors,[]);
  console.log('PASS · vistas de todos los perfiles en escritorio, tableta y móvil, capacidad jerárquica, Studio y QR');
} finally {
  await browser.close();
}
