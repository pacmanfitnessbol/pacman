const { _electron: electron } = require('playwright');
// 📚 Boletín informativo en la dieta + 🚦 avisos de «Su plan» en la evaluación
(async () => {
  const app = await electron.launch({ args: ['--no-sandbox', '.'], cwd: __dirname, env: { ...process.env, PACMAN_SITIO: 'http://localhost:1/' } });
  const w = await app.firstWindow(); const errs = []; w.on('pageerror', e => errs.push(String(e))); await w.waitForTimeout(3000);
  await w.setViewportSize({ width: 412, height: 900 });
  await w.evaluate(async () => { const P = __p, F = P.alimentos(), f = id => F.find(x => x.id === id);
    await P.put('clientes', { id: 'bocli', nombre: 'Clienta Boletin', sexo: 'M', fnac: '1990-01-01', objetivo: 'bajar', ajuste: -15, factor: 1.4, protKg: 1.6, grasaKcal: 25, comidas: 5, dias: 3, formula: 'iom' });
    await P.put('evals', { id: 'boe', cid: 'bocli', fecha: '2026-12-20', peso: 60, est: 1.6, grasa: 28 });
    await P.put('dietas', { id: 'bod', cid: 'bocli', titulo: 'Dieta', fecha: '2026-12-20', dias: [{ nombre: 'Lunes a sábado', comidas: [{ nombre: 'Almuerzo', items: [P.nuevoItem(f('bcl01'), 150, 'g')] }] }], mod: new Date().toISOString() });
    P.ir('d-bod'); });
  await w.waitForTimeout(1200);
  await w.evaluate(() => document.querySelector('#ed-bol').click()); await w.waitForTimeout(500);
  const t0 = await w.evaluate(() => document.querySelector('#bol-box').innerText); if (!/Proteína/.test(t0) || !/Rango/.test(t0)) errs.push('revisar dieta no muestra el semáforo');
  await w.evaluate(() => document.querySelector('[data-bol="dep"]').click()); await w.waitForTimeout(300);
  const t1 = await w.evaluate(() => document.querySelector('#bol-box').innerText);
  const md = await w.$('#modal-box'); if (md) await md.screenshot({ path: '/home/claude/canva/boletin-dep.png' }).catch(() => {});
  // buscador y tabla de todos los deportes
  await w.fill('#bol-q', 'nataci'); await w.waitForTimeout(200);
  const vis = await w.evaluate(() => [...document.querySelectorAll('#bol-box .card')].filter(x => x.offsetParent).map(x => x.querySelector('b').textContent));
  if (vis.length !== 1 || !/Natación/.test(vis[0])) errs.push('el buscador de deportes no filtra: ' + vis.join(','));
  await w.evaluate(() => document.querySelector('[data-bol="tab"]').click()); await w.waitForTimeout(300);
  const tt = await w.evaluate(() => document.querySelector('#bol-box').innerText);
  if (!/Fútbol/.test(tt) || !/MMA/.test(tt) || !/Tenis/.test(tt) || !/Clienta: P \d/.test(tt) || (tt.match(/\n/g) || []).length < 35) errs.push('la tabla de todos los deportes está incompleta');
  if (md) await md.screenshot({ path: '/home/claude/canva/boletin-tabla.png' }).catch(() => {});
  await w.evaluate(() => document.querySelector('[data-bol="die"]').click()); await w.waitForTimeout(300);
  const t2 = await w.evaluate(() => document.querySelector('#bol-box').innerText);
  if (md) await md.screenshot({ path: '/home/claude/canva/boletin-dietas.png' }).catch(() => {});
  await w.evaluate(() => document.querySelector('[data-bol="mic"]').click()); await w.waitForTimeout(300);
  const t3 = await w.evaluate(() => document.querySelector('#bol-box').innerText);
  await w.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.textContent.trim() === 'Cerrar' && b.offsetParent).forEach(b => b.click()));
  // avisos del plan
  await w.evaluate(() => __p.ir('evaluacion')); await w.waitForTimeout(600);
  await w.evaluate(() => { const s = document.querySelector('#er-cli'); s.value = 'bocli'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await w.waitForTimeout(600);
  await w.evaluate(() => { const set = (k, v) => { const i = document.querySelector(`[data-er="${k}"]`); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); }; set('peso', '60'); }); await w.waitForTimeout(300);
  await w.evaluate(() => { const r = document.querySelector('[data-plan="ajuste"]'); r.value = '-25'; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); }); await w.waitForTimeout(400);
  await w.evaluate(() => { const r = document.querySelector('[data-plan="grasaKcal"]'); r.value = '20'; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); }); await w.waitForTimeout(400);
  const av = await w.evaluate(() => [...document.querySelectorAll('[data-plav]')].map(x => x.textContent).join(' | '));
  const er = await w.$('#er-res'); if (er) await er.screenshot({ path: '/home/claude/canva/plan-avisos.png' }).catch(() => {});
  console.log('dep', /Boxeo/.test(t1) && /Para Clienta/.test(t1), 'dietas', /Keto/.test(t2), 'micro', /Hierro/.test(t3), '| avisos:', av.slice(0, 300));
  if (!/Boxeo/.test(t1) || !/Para Clienta/.test(t1) || !/Keto/.test(t2) || !/Hierro/.test(t3)) errs.push('el boletín no muestra todo');
  if (!/🟡|🔴/.test(av)) errs.push('el plan no avisa riesgos');
  // también desde Evaluación (botón 📚 Boletín informativo), con los gramos de la clienta abierta
  await w.evaluate(() => { document.querySelectorAll('[data-cerrar]').forEach(b => b.click()); __p.ir('evaluacion'); }); await w.waitForTimeout(800);
  await w.evaluate(() => { erCambiarCliente('bocli'); }); await w.waitForTimeout(600);
  await w.evaluate(() => document.querySelector('#er-bol').click()); await w.waitForTimeout(500);
  await w.evaluate(() => document.querySelector('[data-bol="dep"]').click()); await w.waitForTimeout(300);
  const te = await w.evaluate(() => document.querySelector('#modal')?.innerText || document.body.innerText);
  if (!/Boletín informativo/.test(te) || !/Para Clienta/.test(te)) errs.push('el boletín no abre desde Evaluación con los datos de la clienta');
  console.log('ERRS', errs); await app.close();
})().catch(e => { console.error('FALLO', e.message.split('\n')[0]); process.exit(1); });
