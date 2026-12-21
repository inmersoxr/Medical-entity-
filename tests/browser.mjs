import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const profiles = JSON.parse(await readFile('.runtime/profiles.json', 'utf8'));
const url = process.env.SANTA_ANA_URL || 'http://127.0.0.1:3000';
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
});
const fault = [];
try {
  const desktop = await browser.newPage({ viewport:{width:1440,height:950} });
  desktop.on('pageerror', error => fault.push(error.message));
  const glb = desktop.waitForResponse(response => response.url().endsWith('/santa-ana.glb') && response.ok());
  await desktop.goto(url);
  await desktop.getByLabel('Código de acceso').fill(profiles.direccion);
  await desktop.getByRole('button',{name:'Abrir aplicación'}).click();
  await desktop.getByRole('heading',{name:'Hospital Operations Center'}).waitFor();
  await glb;
  await desktop.locator('canvas').waitFor();
  await desktop.getByLabel('Torre',{exact:true}).selectOption('torre3');
  await desktop.getByLabel('Piso',{exact:true}).selectOption('p3-1');
  await desktop.getByLabel('Seleccionar entidad').selectOption('qx2');
  await desktop.getByRole('heading',{name:'Quirófano 02'}).waitFor();
  assert.equal(await desktop.getByText('WebGL no disponible', { exact:false }).count(),0);
  await desktop.getByLabel('Cambiar aplicación').selectOption('quirofano');
  await desktop.getByRole('heading',{name:'Quirófano',exact:true}).waitFor();
  assert.equal(await desktop.getByText('Quirófano 01',{exact:true}).count(),1);

  const phone = await browser.newPage({ viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true });
  phone.on('pageerror', error => fault.push(error.message));
  await phone.goto(url);
  await phone.getByLabel('Código de acceso').fill(profiles.paciente);
  await phone.getByRole('button',{name:'Abrir aplicación'}).click();
  await phone.getByRole('heading',{name:'Mi Santa Ana'}).waitFor();
  await phone.getByRole('button',{name:'Reservar cita'}).first().click();
  await phone.getByRole('button',{name:'Simular pago'}).waitFor();
  assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth),true);
  await desktop.getByLabel('Cambiar aplicación').selectOption('direccion');
  await desktop.getByRole('button',{name:'Restablecer ensayo'}).click();
  await desktop.getByRole('status').filter({hasText:'Restablecer ensayo'}).waitFor();
  assert.deepEqual(fault,[]);
  console.log('PASS · chromium, GLB, selección de planta y quirófano, cambio de aplicación y reserva móvil');
} finally {
  await browser.close();
}
