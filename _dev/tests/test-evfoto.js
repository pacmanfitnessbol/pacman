const { _electron: electron } = require('playwright');
// «Cargar evaluación»: lee el nombre, encuentra (o crea) a la clienta y llena la evaluación
(async () => {
  const app = await electron.launch({ args: ['--no-sandbox', '.'], cwd: __dirname, env: { ...process.env, PACMAN_SITIO: 'http://localhost:1/' } });
  const w = await app.firstWindow(); const errs = []; w.on('pageerror', e => errs.push(String(e))); await w.waitForTimeout(3000);
  await w.setViewportSize({ width: 412, height: 900 });
  await w.evaluate(async () => { for (const c of Object.values(__p.S.clientes)) if (/^zara prueba/i.test(c.nombre || '')) await __p.del('clientes', c.id); await __p.put('clientes', { id: 'evlau', nombre: 'Laura Pruebita Quispe', nom: 'Laura', ape: 'Pruebita Quispe', sexo: 'M', fnac: '1990-01-01' }); __p.ir('evaluacion'); });
  await w.waitForTimeout(800);
  // A) clienta que no existe: ofrece crearla con sus datos
  await w.setInputFiles('#er-ocr', '/home/claude/labtest/eval-nueva.txt'); await w.waitForTimeout(1500);
  await w.screenshot({ path: '/home/claude/canva/evfoto-nueva.png' });
  await w.click('[data-ce="+"]'); await w.waitForTimeout(400);
  const pre = await w.evaluate(() => [document.querySelector('#nc-nom').value, document.querySelector('#nc-ape').value, document.querySelector('#nc-fn').value, document.querySelector('#nc-sx .on')?.dataset.v, document.querySelector('#nc-d .on')?.dataset.v]);
  await w.screenshot({ path: '/home/claude/canva/evfoto-crear.png' });
  await w.click('#m-ok'); await w.waitForTimeout(2000);
  const a = await w.evaluate(() => { const c = Object.values(__p.S.clientes).find(c => c.nom === 'Zara'); return { c: c && [c.nombre, c.fnac, c.sexo, c.dias], er: __p.ER?.v ? [__p.ER.cid === c?.id, __p.ER.v.fecha, __p.ER.v.peso, __p.ER.v.pecho2, __p.ER.v.biceps2] : null }; });
  await w.screenshot({ path: '/home/claude/canva/evfoto-llena.png', fullPage: false });
  // B) clienta que ya existe: la elige sola
  await w.setInputFiles('#er-ocr', '/home/claude/labtest/eval-existe.txt'); await w.waitForTimeout(1500);
  const hayModal = await w.evaluate(() => !!document.querySelector('[data-ce]'));
  if (hayModal) await w.click('[data-ce="evlau"]').catch(() => {}); await w.waitForTimeout(800);
  const b = await w.evaluate(() => [__p.ER?.cid, __p.ER?.v?.fecha, __p.ER?.v?.peso]);
  // C) captura de WhatsApp con «Fecha de nacimiento» y sin fecha de evaluación: no debe tomar 1972 como fecha
  await w.setInputFiles('#er-ocr', '/home/claude/labtest/eval-nacimiento.txt'); await w.waitForTimeout(1500);
  if (await w.evaluate(() => !!document.querySelector('[data-ce]'))) await w.click('[data-ce="evlau"]').catch(() => {}); await w.waitForTimeout(800);
  const cc = await w.evaluate(() => [__p.ER?.cid, __p.ER?.v?.fecha, __p.ER?.v?.peso, __p.ER?.v?.muneca, __p.ER?.v?.biceps2, Object.keys(leerTextoEval(document.title + '\nFecha de nacimiento: 22/05/1972\nPeso: 53.2')).join(',')]);
  console.log('C', JSON.stringify(cc));
  if (cc[0] !== 'evlau' || /^1972/.test(cc[1] || '') || !cc[1] || String(cc[2]).replace(',', '.') !== '53.2' || String(cc[3]) !== '15' || String(cc[4]) !== '27' || cc[5] !== 'peso') errs.push('tomó la fecha de nacimiento como fecha de evaluación o no llenó las medidas');
  console.log('pre', JSON.stringify(pre), 'A', JSON.stringify(a), 'B', JSON.stringify(b), 'modalB', hayModal);
  if (!a.c || a.c[1] !== '1986-05-15' || a.c[2] !== 'M' || !a.er || !a.er[0] || a.er[1] !== '2026-12-20' || String(a.er[2]).replace(',', '.') !== '61.4') errs.push('no creó/llenó la clienta nueva');
  if (b[0] !== 'evlau' || b[1] !== '2026-12-21') errs.push('no eligió a la clienta existente');
  console.log('ERRS', errs); await app.close();
})().catch(e => { console.error('FALLO', e.message.split('\n')[0]); process.exit(1); });
