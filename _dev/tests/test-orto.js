const { _electron: electron } = require('playwright');
// 📝 ortografía: corrección automática y revisión con IA en rutina y dieta
(async () => {
  const app = await electron.launch({ args: ['--no-sandbox', '.'], cwd: __dirname, env: { ...process.env, PACMAN_SITIO: 'http://localhost:1/' } });
  const w = await app.firstWindow(); const errs = []; w.on('pageerror', e => errs.push(String(e))); await w.waitForTimeout(3000);
  const a = await w.evaluate(() => [__p.ortoTxt('Curl de bicps mancuerna'), __p.ortoTxt('Extesniones CUADRICEPS maquina'), __p.ortoTxt('Hip trusth · se puede aumetar peso'), __p.ortoTxt('Dia 1')]);
  if (a.join('|') !== 'Curl de bíceps mancuerna|Extensiones CUÁDRICEPS máquina|Hip thrust · se puede aumentar peso|Día 1') errs.push('ortoTxt: ' + a.join('|'));
  await w.evaluate(async () => { window.__iaFake = async t => ({ cambios: [{ de: 'Sofman 1 braso', a: 'Sofman 1 brazo' }] });
    await __p.put('rutinas', { id: 'ro1', cid: '', titulo: 'Rutina prueba', dias: [{ nombre: 'Dia 1', items: [{ tipo: 'ej', nombre: 'Curl de bicps', detalle: 'mancuerna · sentada', series: ['15', '15'] }, { tipo: 'ej', nombre: 'Sofman 1 braso', series: ['12'] }] }] }); __p.ir('r-ro1'); });
  await w.waitForTimeout(900);
  await w.evaluate(() => document.querySelector('#rt-orto').click()); await w.waitForTimeout(800);
  const t = await w.evaluate(() => document.querySelector('#modal-box')?.innerText || ''); if (!/bíceps/.test(t) || !/brazo/.test(t)) errs.push('revisión no propone: ' + t.slice(0, 200));
  await w.evaluate(() => document.querySelector('#oc-ok').click()); await w.waitForTimeout(1200);
  const r = await w.evaluate(() => __p.S.rutinas.ro1.dias[0].items.map(x => x.nombre).join('|') + '|' + __p.S.rutinas.ro1.dias[0].nombre);
  if (r !== 'Curl de bíceps|Sofman 1 brazo|Día 1') errs.push('no aplicó: ' + r);
  console.log('ERRS', errs); await app.close();
})().catch(e => { console.error('FALLO', e.message.split('\n').slice(0, 3).join(' ')); process.exit(1); });
