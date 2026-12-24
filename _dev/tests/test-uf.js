const { _electron: electron } = require('playwright'); const fs = require('fs');
(async () => {
  const app = await electron.launch({ args: ['--no-sandbox', '.'], cwd: __dirname, env: { ...process.env, PACMAN_SITIO: 'http://localhost:1/' } });
  const w = await app.firstWindow(); const errs = []; w.on('pageerror', e => errs.push(String(e))); await w.waitForTimeout(3000);
  await w.evaluate(() => __p.ir('rutinas')); await w.waitForTimeout(600);
  const XL = '/mnt/user-data/uploads/c8d33dfc-rutina-prueba.xlsx';
  if (fs.existsSync(XL)) { await w.setInputFiles('#ru-importar', XL); await w.waitForTimeout(2500); }
  else { // sin el Excel (en la nube no está): rutina de prueba inventada, sin datos de clientas
    await w.evaluate(async () => { const P = __p; await P.put('clientes', { id: 'ufcli', nombre: 'Clienta Prueba', sexo: 'M' });
      const ej = (n, d) => ({ tipo: 'ej', nombre: n, detalle: d, series: ['15', '12', '10'] });
      await P.put('rutinas', { id: 'ufrut', cid: 'ufcli', titulo: 'Rutina prueba', inicio: '2026-12-01', duracion: 30, objetivo: 'Tonificar', dias: [{ nombre: 'Día 1', items: [{ tipo: 'cardio', nombre: 'Calentamiento 5 minutos bici' }, ej('Sentadilla', 'Barra'), ej('Prensa', 'Máquina')] }, { nombre: 'Día 2', items: [ej('Remo', 'Polea'), ej('Press de hombro', 'Mancuernas')] }], mod: new Date().toISOString() });
      P.ir('r-ufrut'); }); await w.waitForTimeout(800); }
  const u = await w.evaluate(async () => { const r = __p.S.rutinas[location.hash.slice(3)]; __p.S.clientes[r.cid].sexo = 'M'; const cv = await __p.fotoUnica(r); return [cv.width, cv.height, cv.toDataURL('image/jpeg', .88)]; });
  console.log(u[0], u[1]); fs.writeFileSync('/home/claude/canva/una-foto.jpg', Buffer.from(u[2].split(',')[1], 'base64'));
  console.log('ERRS', errs); await app.close();
})().catch(e => { console.error('FALLO', e.message.split('\n')[0]); process.exit(1); });
