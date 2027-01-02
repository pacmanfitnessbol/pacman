// Enviar evaluación y fotos: hoy con la anterior, con las últimas 4 y con todas (registro total). Datos inventados.
const { _electron: electron } = require('playwright'); const fs = require('fs');
(async () => {
  const app = await electron.launch({ args: ['--no-sandbox', '.'], cwd: __dirname, env: { ...process.env, PACMAN_SITIO: 'http://localhost:1/' } });
  const w = await app.firstWindow(); const errs = []; w.on('pageerror', e => errs.push(String(e))); await w.waitForTimeout(3000);
  const r = await w.evaluate(async () => {
    const P = __p, u = Date.now().toString(36), cid = 'cli-test-env-' + u;
    await P.put('clientes', { id: cid, nombre: 'Clienta Demo', nom: 'Clienta', ape: 'Demo', sexo: 'M', objetivo: 'bajar', tel: '' });
    const fechas = ['2026-06-06', '2026-07-04', '2026-08-01', '2026-08-29', '2026-09-26', '2026-10-24', '2026-11-21', '2026-12-19', '2026-12-31'];
    let k = 0; for (const f of fechas) { await P.put('evals', { id: 'ev-e-' + u + k, cid, fecha: f, peso: 60 - k * 0.5, grasa: 32 - k * 0.4, cintura: 80 - k * 0.8, gluteo: 96 + k * 0.3, abdomen: 86 - k, est: 1.56 }); k++; }
    const im = await new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.src = 'platos/torso_mujer.png'; });
    const foto = t => { const c = document.createElement('canvas'); c.width = 450; c.height = 600; const x = c.getContext('2d'); x.fillStyle = `hsl(${t * 40},30%,80%)`; x.fillRect(0, 0, 450, 600); x.drawImage(im, 40, 80, 370, 450); return c.toDataURL('image/jpeg', 0.7); };
    for (let i = 0; i < 6; i++) { const fotos = {}; for (const p of (i === 2 ? ['frente'] : ['frente', 'espalda', 'latizq'])) { const id = 'fo-e-' + u + i + p; const d = foto(i); await P.putFoto({ id, data: d }); fotos[p] = { id, thumb: d, kb: 30 }; } await P.put('sesiones', { id: 'se-e-' + u + i, cid, fecha: fechas[3 + i], fotos }); }
    const c = P.S.clientes[cid], hoy = '2026-12-31';
    // menús
    P.enviarEvaluacion(c, P.S.evals['ev-e-' + u + 8], hoy); const bEv = [...document.querySelectorAll('#modal-box button[id^="ev-"]')].map(b => b.id + (b.disabled ? ':off' : ''));
    document.querySelector('[data-cerrar]')?.click();
    P.enviarFotos(c, [{ src: foto(9), et: 'Frente' }], hoy); const bFo = [...document.querySelectorAll('#modal-box button[id^="fe-"]')].map(b => b.id + (b.disabled ? ':off' : ''));
    document.querySelector('[data-cerrar]')?.click();
    const total = await P.paginasRegistroTotal(cid, hoy), hasta = await P.paginasRegistroTotal(cid, '2026-09-26');
    const dias = P.fotosPorFecha(cid, hoy), ext = P.fotosPorFecha(cid, '2027-01-02', { fecha: '2027-01-02', fotos: { frente: { data: foto(7) } } });
    const c2 = await P.fotosComparadas(c, dias.slice(-2), hoy), c4 = await P.fotosComparadas(c, dias.slice(-4), hoy), todas = await P.fotosTodas(c, dias, hoy);
    const j = cv => cv.toDataURL('image/jpeg', .8);
    return { bEv, bFo, total: total.map(j), hasta: hasta.length, dias: dias.length, ext: ext.length, extHoy: !!ext[ext.length - 1].fotos.frente.data, c2: j(c2), c4: j(c4), todas: todas.map(j) };
  });
  const sv = (n, u) => fs.writeFileSync(`/home/claude/canva/${n}.jpg`, Buffer.from(u.split(',')[1], 'base64'));
  sv('env-foto-2', r.c2); sv('env-foto-4', r.c4); r.todas.forEach((u, i) => sv('env-fotos-todas-' + (i + 1), u)); r.total.forEach((u, i) => sv('env-reg-total-' + (i + 1), u));
  if (r.bEv.join() !== 'ev-e1,ev-e4,ev-et') errs.push('botones evaluación: ' + r.bEv.join());
  if (r.bFo.join() !== 'fe-hoy,fe-1,fe-4,fe-t') errs.push('botones fotos: ' + r.bFo.join());
  if (r.total.length !== 2) errs.push('registro total: esperaba 2 páginas (9 fechas), salieron ' + r.total.length);
  if (r.hasta !== 1) errs.push('registro hasta 26/09: esperaba 1 página, salieron ' + r.hasta);
  if (r.dias !== 6 || r.ext !== 7 || !r.extHoy) errs.push('fotos por fecha: ' + r.dias + '/' + r.ext + '/' + r.extHoy);
  if (r.todas.length !== 3) errs.push('fotos todas: esperaba 3 páginas (3 poses), salieron ' + r.todas.length);
  console.log('envios: reg total', r.total.length, '| fotos todas', r.todas.length);
  console.log('ERRS', errs); await app.close();
})().catch(e => { console.error('FALLO', e.message.split('\n').slice(0, 3).join(' ')); process.exit(1); });
