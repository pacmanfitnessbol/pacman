const { _electron: electron } = require('playwright'); const fs = require('fs');
(async () => {
  const app = await electron.launch({ args: ['--no-sandbox', '.'], cwd: __dirname, env: { ...process.env, PACMAN_SITIO: 'http://localhost:1/' } });
  const w = await app.firstWindow(); const errs = []; w.on('pageerror', e => errs.push(String(e))); await w.waitForTimeout(3000);
  const r = await w.evaluate(async () => {
    const P = __p, S = P.S; const cid = 'cli-test-ip';
    await P.put('clientes', { id: cid, nombre: 'Clienta Uno', sexo: 'M', objetivo: 'bajar', tel: '' });
    const fechas = ['2026-09-01', '2026-09-15', '2026-10-01', '2026-10-15', '2026-11-01', '2026-11-20', '2026-12-10'];
    let k = 0; for (const f of fechas) { await P.put('evals', { id: 'ev-ip-' + k, cid, fecha: f, peso: 72 - k * 0.9, grasa: 33 - k * 0.8, cintura: 82 - k * 1.2, gluteo: 101 + k * 0.3, abdomen: 88 - k, musculo: 24 + k * 0.15, est: 1.62 }); k++; }
    const im = await new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.src = 'platos/torso_mujer.png'; });
    const foto = (t) => { const c = document.createElement('canvas'); c.width = 600; c.height = 800; const x = c.getContext('2d'); x.fillStyle = '#ccc'; x.fillRect(0, 0, 600, 800); x.filter = `brightness(${0.7 + t * 0.05}) blur(1px)`; x.drawImage(im, 50, 100, 500, 600); return c.toDataURL('image/jpeg', .8); };
    for (let i = 0; i < 4; i++) { const fotos = {}; for (const p of ['frente', 'espalda']) { const id = 'fo-ip-' + i + p; const d = foto(i); await P.putFoto({ id, data: d }); fotos[p] = { id, thumb: d, kb: 50 }; } await P.put('sesiones', { id: 'se-ip-' + i, cid, fecha: fechas[i * 2], fotos }); }
    const cvs = await P.paginasInforme(cid);
    return cvs.map(c => c.toDataURL('image/jpeg', .85));
  });
  r.forEach((u, i) => fs.writeFileSync(`/home/claude/canva/ip-${i + 1}.jpg`, Buffer.from(u.split(',')[1], 'base64')));
  console.log('paginas', r.length, 'ERRS', errs); await app.close();
})().catch(e => { console.error('FALLO', e.message.split('\n').slice(0,3).join(' ')); process.exit(1); });
