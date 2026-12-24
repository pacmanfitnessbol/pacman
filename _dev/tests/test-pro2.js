const { _electron: electron } = require('playwright'); const fs = require('fs');
(async () => {
  const app = await electron.launch({ args: ['--no-sandbox', '.'], cwd: __dirname, env: { ...process.env, PACMAN_SITIO: 'http://localhost:1/' } });
  const w = await app.firstWindow(); const errs = []; w.on('pageerror', e => errs.push(String(e))); await w.waitForTimeout(3000);
  await w.setViewportSize({ width: 412, height: 900 });
  const r = await w.evaluate(async () => {
    const P = __p, cid = 'gabi2'; await P.put('clientes', { id: cid, nombre: 'Atleta Test', sexo: 'M', tipo: 'comp', fcomp: '2027-03-14' });
    await P.put('evals', { id: 'evg2', cid, fecha: '2026-12-01', peso: 58 });
    await P.put('documentos', { id: 'mqprensa', tipo: 'maquina', nombre: 'Prensa 45', unidad: 'lb', paso: 10, carro: 40, uso: 5 });
    await P.put('documentos', { id: 'mqsmith', tipo: 'maquina', nombre: 'Sentadilla Smith', unidad: 'kg', paso: 5, carro: 15, uso: 3 });
    P.PRO.cid = cid; P.ir('pro'); await new Promise(r => setTimeout(r, 300)); document.querySelector('#pro-nueva').click(); await new Promise(r => setTimeout(r, 200));
    return P.leerLineaEj('Extension cuadriceps,: 20/18/15 · 40/80/120 lb').n + ' | ' + JSON.stringify(P.leerLineaEj('press banca 100 libras x 10, 120 libras x 8'));
  });
  console.log(r);
  await w.click('[data-maq="mqprensa"]'); await w.waitForTimeout(300);
  // 3 series rápidas en libras
  for (const kg of [90, 180, 270]) { await w.fill('[data-rb="0|kg"]', String(kg)); await w.dispatchEvent('[data-rb="0|kg"]', 'input'); await w.click('[data-sok="0"]'); await w.waitForTimeout(250); }
  await w.click('[data-rp="0|kg|1"]'); await w.waitForTimeout(100);
  await w.evaluate(() => document.getElementById('pro-desc')?.remove());
  await w.click('[data-maq="mqsmith"]'); await w.waitForTimeout(300);
  await w.fill('[data-rb="1|kg"]', '40'); await w.dispatchEvent('[data-rb="1|kg"]', 'input'); await w.click('[data-sok="1"]'); await w.waitForTimeout(300);
  await w.evaluate(() => document.getElementById('pro-desc')?.remove());
  const info = await w.evaluate(() => { const s = __p.PRO.ses; return { e0: s.ejs[0].s.map(x => [x.r, x.kg, x.d]), real: s.ejs[0].s.map(x => __p.kgReal(s.ejs[0], x)), trans: s.ejs[1].trans, kc: __p.kcalSes(s), bor: s.ejs[0].bor }; });
  console.log(JSON.stringify(info));
  await w.screenshot({ path: '/home/claude/canva/pro2-cel.png', fullPage: true });
  await w.click('#ps-fin'); await w.waitForTimeout(500); await w.screenshot({ path: '/home/claude/canva/pro2-fin.png' });
  console.log('ERRS', errs); await app.close();
})().catch(e => { console.error('FALLO', e.message.split('\n').slice(0, 4).join(' ')); process.exit(1); });
