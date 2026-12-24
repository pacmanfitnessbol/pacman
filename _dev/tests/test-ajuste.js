const { _electron: electron } = require('playwright');
// 👀 «Revisa ahora con el ajuste» (formato de tu Word, cantidades nuevas en el texto) y ✏ «Modificar todo»
(async () => {
  const app = await electron.launch({ args: ['--no-sandbox', '.'], cwd: __dirname, env: { ...process.env, PACMAN_SITIO: 'http://localhost:1/' } });
  const w = await app.firstWindow(); const errs = []; w.on('pageerror', e => errs.push(String(e))); await w.waitForTimeout(3000);
  await w.setViewportSize({ width: 412, height: 900 });
  await w.evaluate(async () => { const P = __p; await P.put('clientes', { id: 'ajcli', nombre: 'Clienta Ajuste', sexo: 'M', fnac: '1995-03-10', objetivo: 'subir', factor: 1.6, protKg: 2, comidas: 5, grasaKcal: 25, formula: 'iom' });
    await P.put('evals', { id: 'ajev', cid: 'ajcli', fecha: '2026-12-20', peso: 58, est: 1.6, grasa: 24 }); P.ir('dietas'); });
  await w.waitForTimeout(600);
  await w.setInputFiles('#dt-cargar', '/home/claude/labtest/dieta-calculo.docx'); await w.waitForTimeout(2500);
  await w.selectOption('#cg-c', 'ajcli'); await w.click('#cg-tal'); await w.waitForTimeout(6000);
  const cerrarTodo = () => w.evaluate(() => [...document.querySelectorAll('button')].filter(b => /^(Cerrar|Ahora no|Cancelar)$/.test(b.textContent.trim()) && b.offsetParent).forEach(b => b.click()));
  await cerrarTodo(); await w.waitForTimeout(600);
  await w.evaluate(() => document.querySelector('[data-pacc="todo"]').click()); await w.waitForTimeout(1200);
  const hay = await w.evaluate(() => /Revisa ahora con el ajuste/.test(document.body.innerText) && !!document.querySelector('#va-ok'));
  await w.evaluate(() => { document.querySelectorAll('*').forEach(e => { if (e.scrollTop > 0) e.scrollTop = 0; }); }); await w.waitForTimeout(300); await w.screenshot({ path: '/home/claude/canva/ajuste-revisa.png' });
  const txt = await w.evaluate(() => __p.ED.dias[0].comidas.flatMap(c => c.items).filter(i => i.texto0).map(i => [i.texto0, i.texto]));
  console.log('modal', hay, JSON.stringify(txt.slice(0, 6)));
  if (!hay) errs.push('no abrió «Revisa ahora»');
  if (!txt.length || txt.some(([a, b]) => a === b)) errs.push('el texto no muestra la cantidad nueva');
  // ✏ Modificar todo
  await w.evaluate(() => document.querySelector('#va-mod').click()); await w.waitForTimeout(600);
  await w.evaluate(() => { const t = document.querySelector('#mt-tx'); t.value = t.value.replace(/Arroz blanco \d+ gr/, 'Arroz blanco 50 gr') + '\nCOMIDA 9: Cena extra\n- 2 huevos duros'; });
  await w.evaluate(() => document.querySelector('#mt-ok').click()); await w.waitForTimeout(1000);
  const mt = await w.evaluate(() => [__p.ED.dias.length, __p.ED.dias.flatMap(d => d.comidas.map(c => c.nombre)).join('|'), __p.ED.dias[0].comidas.flatMap(c => c.items).some(i => /Arroz blanco 50 gr/.test(i.texto))]);
  console.log('modificar', JSON.stringify(mt));
  if (!mt[2]) errs.push('Modificar todo no guardó el cambio');
  console.log('ERRS', errs); await app.close();
})().catch(e => { console.error('FALLO', e.message.split('\n')[0]); process.exit(1); });
