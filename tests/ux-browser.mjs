import {chromium} from 'playwright-core';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';

const base=process.env.SANTA_ANA_URL||'http://127.0.0.1:4173/';
const dir=process.env.SANTA_ANA_CAPTURES||'.runtime/ux';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const context=await browser.newContext();
const page=await context.newPage();
page.setDefaultTimeout(20000);
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
const button=(name,root=page)=>root.getByRole('button',{name,exact:true});
const visit=async(actor,view='inicio')=>{
  await page.goto(new URL(actor?'?app='+actor+'&vista='+view:'',base).href);
  await page.locator(actor?'.layout':'.app-portal').waitFor();
};
const capture=async name=>{
  await page.screenshot({path:dir+'/'+name+'.png',animations:'disabled'});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name);
};
try {
  for(const [mode,width,height] of [['desktop',1440,960],['movil',390,844],['tablet',834,1080]]){
    await page.setViewportSize({width,height});
    await visit();
    await capture('portal-'+mode);
    await page.getByLabel('Buscar aplicación o puesto').fill('triaje');
    assert.equal(await page.locator('.portal-entry[data-app=triaje]').count(),1);
    await visit('paciente',0);
    await capture('especialidades-'+mode);
    assert.equal(await page.locator('.provider-results article').count(),0);
    await page.getByRole('button',{name:/^Cardiología /}).click();
    await capture('cardiologia-'+mode);
    for(;;){
      const labels=await page.locator('.provider-id small').allTextContents();
      assert(labels.length&&labels.every(v=>v==='Cardiología'));
      if(await button('Siguiente').isDisabled())break;
      await button('Siguiente').click();
    }
    await button('Todas las especialidades').click();
    await page.getByLabel('Buscar especialista').fill('santos alvaro');
    await page.locator('[data-entity="prof-medico-178"]').waitFor();
    await visit('admisiones',0);
    await page.locator('.ward-tabs button').filter({hasText:'Torre I'}).first().click();
    await page.locator('.ward-bank button').first().click();
    await capture('planta-'+mode);
    const total=Number(await page.locator('.ward-counts strong').first().innerText());
    assert.equal(total,await page.locator('.ward-bank i').count());
    assert(total<128);
    await page.locator('.ward-legend button').filter({hasText:'Disponible'}).click();
    assert.equal(await page.locator('.ward-bank i:not(.faded)').count(),Number(await page.locator('.ward-counts [data-state="available"] strong').innerText()));
    console.log('PASS',mode);
  }
  await visit('direccion','capacidad');
  await page.locator('.ward-bank button').first().click();
  await button('Ver en 3D').click();
  await page.locator('.canvas canvas').waitFor();
  assert.equal(new URL(page.url()).searchParams.get('app'),'direccion');
  await visit('paciente-demo-100',0);
  await page.getByLabel('Buscar especialista').fill('alvaro santos arias');
  await button('Álvaro Santos Arias').click();
  await button('2026-12-02 · 15:00').click();
  await page.keyboard.press('Escape');
  await button('2026-12-02 · 15:00').click();
  await button('Confirmar y simular pago').click();
  await button('Ver confirmación y QR').click();
  await page.getByRole('img',{name:'Código QR de llegada'}).waitFor();
  for(const [actor,view] of [['medico-178',0],['recepcion',0],['paciente-demo-100',1]]){
    await visit(actor,view);
    await button('Consulta · Álvaro Santos Arias').first().waitFor();
  }
  await visit('paciente',1);
  assert.equal(await button('Consulta · Álvaro Santos Arias').count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS · otra identidad, otra práctica, cobro simulado, QR, recepción y privacidad');
}finally{await browser.close();}
