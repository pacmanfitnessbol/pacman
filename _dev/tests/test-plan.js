const { _electron: electron } = require('playwright');
// 📋 Evaluación: sus números, correcciones y 🎚 Su plan (se guarda en la clienta y lo usan las dietas)
(async () => {
  const app = await electron.launch({ args: ['--no-sandbox', '.'], cwd: __dirname, env: { ...process.env, PACMAN_SITIO: 'http://localhost:1/' } });
  const w = await app.firstWindow(); const errs = []; w.on('pageerror', e => errs.push(String(e))); await w.waitForTimeout(3000);
  await w.setViewportSize({ width: 412, height: 900 });
  await w.evaluate(async () => { const P = __p; await P.put('clientes', { id: 'plcli', nombre: 'Clienta Plan', sexo: 'M', fnac: '1986-05-15', objetivo: 'bajar', ajuste: -15, factor: 1.4, protKg: 1.6, grasaKcal: 25, comidas: 5, formula: 'iom' });
    await P.put('evals', { id: 'plev', cid: 'plcli', fecha: '2026-11-20', peso: 62, est: 1.615, grasa: 33 }); P.ir('evaluacion'); });
  await w.waitForTimeout(800);
  await w.setInputFiles('#er-ocr', '/home/claude/labtest/eval-nueva.txt'); await w.waitForTimeout(1500);
  const sel = await w.$('[data-ce="plcli"]'); // si pregunta, se elige a la clienta del test
  if (await w.$('[data-ce]')) { await w.evaluate(() => { const b = document.querySelector('[data-ce="+"]') ? null : document.querySelector('[data-ce]'); }); }
  await w.evaluate(() => [...document.querySelectorAll('[data-ce=""]')].forEach(b => b.click())); await w.waitForTimeout(300);
  await w.evaluate(() => { const s = document.querySelector('#er-cli'); s.value = 'plcli'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await w.waitForTimeout(600);
  await w.evaluate(() => { const set = (k, v) => { const i = document.querySelector(`[data-er="${k}"]`); if (i) { i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); } }; set('peso', '61,4'); set('grasa', '32,8'); set('cintura', '74,6'); set('abdomen', '83,8'); set('gluteo', '96,7'); set('cuello', '31'); set('pecho', '97'); set('pecho2', '94'); }); await w.waitForTimeout(600);
  const a = await w.evaluate(() => ({ hay: !!document.querySelector('[data-plan="factor"]'), nec: document.querySelector('#pl-res')?.innerText.replace(/\s+/g, ' '), kpi: /Metab\. basal/.test(document.querySelector('#er-res').innerText) && /61,4/.test(document.querySelector('#er-res').innerText), aviso: /inspirado es menor/.test(document.querySelector('#er-res').innerText), atajos: document.querySelectorAll('#atajos a').length }));
  await w.evaluate(() => document.querySelector('[data-plst="protKg|0.1"]').click()); await w.waitForTimeout(300);
  await w.evaluate(() => { const r = document.querySelector('[data-plan="ajuste"]'); r.value = '-20'; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); }); await w.waitForTimeout(400);
  const nec2 = await w.evaluate(() => document.querySelector('#pl-res')?.innerText.replace(/\s+/g, ' '));
  const plan = await w.$('#er-res'); if (plan) await plan.screenshot({ path: '/home/claude/canva/plan.png' });
  await w.evaluate(() => document.querySelector('[data-placc="ok"]').click()); await w.waitForTimeout(800);
  const cli = await w.evaluate(() => { const c = __p.S.clientes.plcli; return [c.protKg, c.ajuste, c.objetivo]; });
  await w.screenshot({ path: '/home/claude/canva/plan-top.png' });
  console.log(JSON.stringify(a), '|', nec2, '|', JSON.stringify(cli));
  if (!a.hay || !a.kpi || !a.aviso || a.atajos !== 3) errs.push('falta la tarjeta del plan, los números o los atajos');
  if (a.nec === nec2) errs.push('el plan no recalculó');
  if (Math.abs(cli[0] - 1.7) > 0.01 || cli[1] !== -20 || cli[2] !== 'bajar') errs.push('no guardó el plan en la clienta');
  console.log('ERRS', errs); await app.close();
})().catch(e => { console.error('FALLO', e.message.split('\n')[0]); process.exit(1); });
