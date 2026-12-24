const { _electron: electron } = require('playwright'); const fs = require('fs');
// «📤 Enviar tal cual»: el archivo sale idéntico y queda en el historial de la clienta
(async () => {
  const app = await electron.launch({ args: ['--no-sandbox', '.'], cwd: __dirname, env: { ...process.env, PACMAN_SITIO: 'http://localhost:1/' } });
  const w = await app.firstWindow(); const errs = []; w.on('pageerror', e => errs.push(String(e))); await w.waitForTimeout(3000);
  await w.setViewportSize({ width: 412, height: 900 });
  await w.evaluate(async () => { await __p.put('clientes', { id: 'envcli', nombre: 'Clienta Envio', sexo: 'M' }); __p.ir('dietas'); });
  await w.waitForTimeout(600);
  const F = '/home/claude/labtest/dieta-prueba.docx';
  await w.setInputFiles('#dt-cargar', F); await w.waitForTimeout(2500);
  await w.click('#cg-env'); await w.waitForTimeout(400); // sin clienta: solo avisa
  const sigue = await w.evaluate(() => !!document.querySelector('#cg-env'));
  await w.selectOption('#cg-c', 'envcli'); await w.screenshot({ path: '/home/claude/canva/envtal-modal.png' });
  const [dl] = await Promise.all([w.waitForEvent('download', { timeout: 8000 }).catch(() => null), w.click('#cg-env')]); await w.waitForTimeout(1500);
  let igual = 'sin-descarga'; if (dl) { const p = await dl.path(); igual = p && fs.readFileSync(p).equals(fs.readFileSync(F)) ? 'identico' : 'DISTINTO'; }
  const doc = await w.evaluate(() => Object.values(__p.S.documentos).filter(d => d.cid === 'envcli' && d.tipo === 'dieta').map(d => [d.titulo, d.archivo, !!d.enviado, d.talCual, /Desayuno/.test(d.texto)]));
  console.log('sigue', sigue, 'archivo', igual, JSON.stringify(doc));
  if (!sigue || !doc.length || !doc[0][2] || !doc[0][4] || igual === 'DISTINTO') errs.push('enviar tal cual no funcionó');
  console.log('ERRS', errs); await app.close();
})().catch(e => { console.error('FALLO', e.message.split('\n')[0]); process.exit(1); });
