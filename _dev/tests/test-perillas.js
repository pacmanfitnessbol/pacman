const { _electron: electron } = require('playwright');
// 🎚 perillas: llevan la dieta a su meta con redondeos reales y se puede deshacer
(async () => {
  const app = await electron.launch({ args: ['--no-sandbox', '.'], cwd: __dirname, env: { ...process.env, PACMAN_SITIO: 'http://localhost:1/' } });
  const w = await app.firstWindow(); const errs = []; w.on('pageerror', e => errs.push(String(e))); await w.waitForTimeout(3000);
  await w.setViewportSize({ width: 412, height: 900 });
  await w.evaluate(async () => { const P = __p; await P.put('clientes', { id: 'percli', nombre: 'Clienta Perillas', sexo: 'M', fnac: '1995-03-10', objetivo: 'subir', factor: 1.6, protKg: 2, comidas: 5, grasaKcal: 25, formula: 'iom' });
    await P.put('evals', { id: 'perev', cid: 'percli', fecha: '2026-12-20', peso: 58, est: 1.6, grasa: 24 }); P.ir('dietas'); });
  await w.waitForTimeout(600);
  await w.setInputFiles('#dt-cargar', '/home/claude/labtest/dieta-calculo.docx'); await w.waitForTimeout(2500);
  await w.selectOption('#cg-c', 'percli'); await w.click('#cg-tal'); await w.waitForTimeout(3000);
  for (let k = 0; k < 4; k++) { const c = await w.$('.modal button:has-text("Cerrar"), button:has-text("Ahora no"), button:has-text("Cancelar")'); if (c && await c.isVisible()) { await c.click().catch(() => {}); await w.waitForTimeout(500); } }
  const leer = () => w.evaluate(() => { const ED = __p.ED, d = ED.dias[0], F = __p.alimentos(); const tot = d.comidas.flatMap(c => c.items).reduce((s, it) => { const f = it.fid ? F.find(x => x.id === it.fid) : null; const q = f ? __p.C.gramosBase(it, f) / 100 : (+it.g || 0) / 100; const o = f || it; return { k: s.k + (o.k || 0) * q, p: s.p + (o.p || 0) * q }; }, { k: 0, p: 0 });
    const huevos = d.comidas.flatMap(c => c.items).filter(it => /huevo/i.test(it.n || '') && it.fid).map(it => { return it.g / 55; }); return { k: Math.round(tot.k), p: Math.round(tot.p), huevos, hay: !!document.querySelector('#ed-perillas [data-per="kcal"]'), meta: __p.metaClienta('percli') }; });
  await w.waitForTimeout(3000); await w.evaluate(() => [...document.querySelectorAll('button')].filter(b => /^(Cerrar|Ahora no|Cancelar)$/.test(b.textContent.trim()) && b.offsetParent).forEach(b => b.click())); await w.waitForTimeout(600);
  const a = await leer();
  await w.evaluate(() => document.querySelector('[data-pacc="todo"]').click()); await w.waitForTimeout(800);
  const b = await leer(); const aviso = await w.evaluate(() => /Sin pasarme/.test(document.querySelector('#ed-perillas').textContent));
  const el = await w.$('#ed-perillas'); if (el) await el.screenshot({ path: '/home/claude/canva/perillas.png' });
  await w.evaluate(() => document.querySelector('[data-pacc="undo"]').click()); await w.waitForTimeout(600);
  const c = await leer();
  await w.evaluate(() => document.querySelector('[data-pstep="kcal|-50"]').click()); await w.waitForTimeout(600); const d1 = await leer();
  await w.evaluate(() => { const r = document.querySelector('[data-per="ch"]'); r.value = String(+r.value + 40); r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); }); await w.waitForTimeout(600);
  const chNuevo = await w.evaluate(() => +document.querySelector('[data-per="ch"]').value);
  console.log('paso -50:', c.k, '->', d1.k, 'carbos +40 ->', chNuevo);
  if (!(d1.k < c.k)) errs.push('el botón − no bajó las calorías');
  console.log('antes', a.k, a.p, 'meta', Math.round(a.meta?.kcal), Math.round(a.meta?.p), 'despues', b.k, b.p, 'huevos', JSON.stringify(b.huevos), 'deshacer', c.k);
  if (!a.hay) errs.push('no aparecen las perillas');
  if (!a.meta || (Math.abs(b.k - a.meta.kcal) / a.meta.kcal > 0.06 && !aviso) || b.k <= a.k) errs.push('no se acercó a la meta ni avisó');
  if (b.huevos.some(x => Math.abs(x - Math.round(x)) > 0.01)) errs.push('huevos no enteros');
  if (c.k !== a.k) errs.push('deshacer no volvió');
  console.log('ERRS', errs); await app.close();
})().catch(e => { console.error('FALLO', e.message.split('\n')[0]); process.exit(1); });
