// Hojas de evaluación: hoja de hoy vs anterior (con pie mejoró/por mejorar + frase), registro de las últimas 4 y el informe anual. Datos inventados.
const { _electron: electron } = require('playwright'); const fs = require('fs');
(async () => {
  const app = await electron.launch({ args: ['--no-sandbox', '.'], cwd: __dirname, env: { ...process.env, PACMAN_SITIO: 'http://localhost:1/' } });
  const w = await app.firstWindow(); const errs = []; w.on('pageerror', e => errs.push(String(e))); await w.waitForTimeout(3000);
  const r = await w.evaluate(async () => {
    const P = __p, u = Date.now().toString(36), cid = 'cli-test-hojas-' + u;
    await P.put('clientes', { id: cid, nombre: 'Clienta Demo', nom: 'Clienta', ape: 'Demo', sexo: 'M', objetivo: 'bajar', tel: '' });
    const fechas = ['2025-10-05', '2025-11-20', '2026-01-10', '2026-02-07', '2026-03-07', '2026-04-04', '2026-06-20', '2026-08-01', '2026-09-12', '2026-11-07', '2026-12-28'];
    let k = 0; for (const f of fechas) { await P.put('evals', { id: 'ev-h-' + u + k, cid, fecha: f, peso: 74 - k * 0.7, grasa: 34 - k * 0.7, cintura: 84 - k * 1.1, gluteo: 102 - k * 0.2, abdomen: 90 - k, cuello: 33, pecho: 92 - k * 0.3, biceps: 28 + (k % 3 ? 0.2 : -0.3), est: 1.6 }); k++; }
    const im = await new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.src = 'platos/torso_mujer.png'; });
    const foto = t => { const c = document.createElement('canvas'); c.width = 600; c.height = 800; const x = c.getContext('2d'); x.fillStyle = '#ccc'; x.fillRect(0, 0, 600, 800); x.filter = `brightness(${0.7 + t * 0.05})`; x.drawImage(im, 50, 100, 500, 600); return c.toDataURL('image/jpeg', 0.8); };
    for (let i = 0; i < 5; i++) { const fotos = {}; for (const p of ['frente', 'espalda']) { const id = 'fo-h-' + u + i + p; const d = foto(i); await P.putFoto({ id, data: d }); fotos[p] = { id, thumb: d, kb: 50 }; } await P.put('sesiones', { id: 'se-h-' + u + i, cid, fecha: fechas[2 + i * 2], fotos }); }
    const c = P.S.clientes[cid];
    const hoja = await P.planillaEvaluacion(c, { cid, fecha: '2026-12-28', peso: 67, grasa: 27, cintura: 73, gluteo: 100, abdomen: 80, cuello: 33, pecho: 89, biceps: 28.5, est: 1.6 });
    const prim = await P.planillaEvaluacion({ ...c, id: 'otra' }, { fecha: '2026-12-28', peso: 70, est: 1.6 });
    const reg = await P.imagenRegistro(cid, 4);
    const o = await P.datosInforme(cid, false, { anio: '2026', analisis: true, frase: false });
    const anual = await P.paginasInforme(cid, { anio: '2026', analisis: true });
    const fr = Array.from({ length: 40 }, () => P.fraseNueva());
    return { hoja: hoja.toDataURL('image/jpeg', .85), prim: prim.toDataURL('image/jpeg', .8), reg: reg.toDataURL('image/jpeg', .85), anual: anual.map(c => c.toDataURL('image/jpeg', .8)), n: o.n, fechas: o.fechas.length, analisis: o.analisis, frasesDistintas: new Set(fr).size, regAlto: reg.height };
  });
  const sv = (n, u) => fs.writeFileSync(`/home/claude/canva/${n}.jpg`, Buffer.from(u.split(',')[1], 'base64'));
  sv('hoja-hoy', r.hoja); sv('hoja-primera', r.prim); sv('registro4', r.reg); r.anual.forEach((u, i) => sv('anual-' + (i + 1), u));
  if (r.n !== 9 || r.fechas !== 9) errs.push('anual: esperaba 9 evaluaciones de 2026, salieron ' + r.n + '/' + r.fechas);
  if (r.frasesDistintas !== 40) errs.push('frases repetidas: ' + r.frasesDistintas + ' de 40');
  if (!r.analisis.length || r.analisis.some(t => /undefined|NaN|null/.test(t))) errs.push('análisis vacío o con NaN: ' + r.analisis.join(' | '));
  console.log('hojas: anual paginas', r.anual.length, '| analisis', r.analisis.length, 'párrafos | registro alto', r.regAlto);
  console.log(r.analisis.join('\n'));
  console.log('ERRS', errs); await app.close();
})().catch(e => { console.error('FALLO', e.message.split('\n').slice(0, 3).join(' ')); process.exit(1); });
