const { _electron: electron } = require('playwright'); const fs = require('fs');
(async () => {
  const app = await electron.launch({ args: ['--no-sandbox', '.'], cwd: __dirname, env: { ...process.env, PACMAN_SITIO: 'http://localhost:1/' } });
  const w = await app.firstWindow(); const errs = []; w.on('pageerror', e => errs.push(String(e))); await w.waitForTimeout(3000);
  await w.setViewportSize({ width: 1180, height: 900 });
  const r = await w.evaluate(async () => {
    const P = __p, hoy = P.C.hoy(), dd = n => new Date(+new Date(hoy + 'T12:00') + n * 864e5).toISOString().slice(0, 10);
    await P.put('clientes', { id: 'demo1', nombre: 'Atleta Demo', sexo: 'M', tipo: 'comp', fnac: '1998-05-10', etapa: 'definicion', fcomp: dd(40), salud: { protocolo: 'Desde 01/11: producto A en fase final', cada: 8 } });
    await P.put('evals', { id: 'egm', cid: 'demo1', fecha: dd(-6), peso: 58, grasa: 16 });
    await P.put('dietas', { id: 'dg1m', cid: 'demo1', fecha: dd(-60), kcal: 2000, dias: [] }); await P.put('dietas', { id: 'dg2m', cid: 'demo1', fecha: dd(-20), kcal: 1650, dias: [] });
    await P.put('documentos', { id: 'entgm', tipo: 'entreno', cid: 'demo1', fecha: '2026-12-17', sens: 8, dur: 80, ejs: [{ n: 'Prensa 45', s: [{ r: 10, kg: 200 }] }] });
    await P.put('documentos', { id: 'anprev', tipo: 'analisis', cid: 'demo1', fecha: '2026-09-20', valores: [{ k: 'hto', v: 44 }, { k: 'hdl', v: 52 }, { k: 'alt', v: 24 }, { k: 'ferr', v: 41 }, { k: 'crea', v: 0.95 }] });
    return 'ok';
  });
  // leer el PDF como lo haría el botón
  const lect = await w.evaluate(async (b64) => { const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); const f = new File([bin], 'analisis.pdf', { type: 'application/pdf' }); await __p.subirAnalisis?.('demo1', f); return 1; }, fs.readFileSync('/home/claude/labtest/analisis.pdf').toString('base64')).catch(e => 'ERR ' + e.message);
  await w.waitForTimeout(1500); await w.screenshot({ path: '/home/claude/canva/s-editor.png' });
  const txt = await w.evaluate(() => [...document.querySelectorAll('#an-rows tr')].map(tr => [...tr.querySelectorAll('td')].map(td => td.querySelector('input') ? [...td.querySelectorAll('input')].map(i => i.value).join('-') : td.textContent).slice(0, 4).join(' | ')).join('\n') + '\nFECHA ' + document.querySelector('#an-f')?.value);
  console.log(txt);
  await w.click('#an-ok'); await w.waitForTimeout(500);
  await w.evaluate(() => { __p.CUR = 'demo1'; __p.ir('c-demo1'); }); await w.waitForTimeout(500); await w.click('#f-tabs [data-t="salud"]'); await w.waitForTimeout(600);
  await w.screenshot({ path: '/home/claude/canva/s-ficha.png', fullPage: true });
  const pg = await w.evaluate(async () => { const an = __p.analisisDe('demo1').pop(); const a = (await __p.informeSalud(an, 'canvas', 'coach')).map(c => c.toDataURL('image/jpeg', .85)); const b = (await __p.informeSalud(an, 'canvas', 'cliente')).map(c => c.toDataURL('image/jpeg', .85)); return [a, b]; });
  pg[0].forEach((u, i) => fs.writeFileSync(`/home/claude/canva/sc-${i + 1}.jpg`, Buffer.from(u.split(',')[1], 'base64')));
  pg[1].forEach((u, i) => fs.writeFileSync(`/home/claude/canva/sk-${i + 1}.jpg`, Buffer.from(u.split(',')[1], 'base64')));
  await w.evaluate(async () => { await __p.put('documentos', { id: 'ptx', tipo: 'protocolo', cid: 'demo1', fecha: __p.C.hoy(), titulo: 'Ciclo definición', productos: ['Producto A'], texto: 'producto a', desde: '2026-11-01' }); });
  const gg = await w.evaluate(async () => { const d = await __p.hacerGeneral('demo1', false); const a = (await __p.pdfGeneral(d, 'canvas', 'coach')).map(c => c.toDataURL('image/jpeg', .85)); const b = (await __p.pdfGeneral(d, 'canvas', 'cliente')).map(c => c.toDataURL('image/jpeg', .85)); return [a, b]; });
  gg[0].forEach((u, i) => fs.writeFileSync(`/home/claude/canva/gc-${i + 1}.jpg`, Buffer.from(u.split(',')[1], 'base64')));
  gg[1].forEach((u, i) => fs.writeFileSync(`/home/claude/canva/ga-${i + 1}.jpg`, Buffer.from(u.split(',')[1], 'base64')));
  console.log('general', gg[0].length, gg[1].length);
  await w.evaluate(() => { __p.PRO.cid = 'demo1'; __p.PRO.tab = 'sal'; __p.ir('pro'); }); await w.waitForTimeout(600); await w.screenshot({ path: '/home/claude/canva/s-pro.png', fullPage: true });
  console.log('paginas', pg[0].length, pg[1].length, 'ERRS', errs); await app.close();
})().catch(e => { console.error('FALLO', e.message.split('\n').slice(0, 4).join(' ')); process.exit(1); });
