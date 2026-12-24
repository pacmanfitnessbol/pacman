const { _electron: electron } = require('playwright'); const fs = require('fs');
(async () => {
  const app = await electron.launch({ args: ['--no-sandbox', '.'], cwd: __dirname, env: { ...process.env, PACMAN_SITIO: 'http://localhost:1/' } });
  const w = await app.firstWindow(); const errs = []; w.on('pageerror', e => errs.push(String(e))); await w.waitForTimeout(3000);
  const r = await w.evaluate(async () => {
    const P = __p, out = {};
    out.lineas = ['Prensa 45 · 20/18/15/12/10/8 · 100/140/180/220/260/300 kg · 1/2/3/3/3 min · medio', 'Prensa 45 20/18/15/12/10/8 descanso 1/2/3/3/3', 'hip thrust 100x12, 120x10, 140x8 fuerte', 'prensa cuarenta y cinco repeticiones veinte dieciocho quince kilos cien ciento cuarenta ciento ochenta descanso uno dos tres', 'Sentadilla máx 120 kg'].map(l => P.leerLineaEj(l));
    const cid = 'gabi-pro'; await P.put('clientes', { id: cid, nombre: 'Atleta Demo', sexo: 'M', tipo: 'comp', fcomp: '2027-03-14', cat: 'Wellness', fed: 'NPC / IFBB Pro', etapa: 'definicion' });
    await P.put('dietas', { id: 'dg1', cid, fecha: '2026-10-01', titulo: 'D1', kcal: 2100, dias: [] }); await P.put('dietas', { id: 'dg2', cid, fecha: '2026-12-01', titulo: 'D2', kcal: 1750, dias: [] });
    const hoy = new Date(P.C.hoy() + 'T12:00'); let n = 0;
    for (let wk = 12; wk >= 0; wk--) for (const dd of [0, 2, 4]) { const f = new Date(+hoy - (wk * 7 + 6 - dd) * 864e5).toISOString().slice(0, 10); if (f > P.C.hoy()) continue; const desc = wk === 5; const base = 200 + (12 - wk) * 6 + (wk < 5 ? 15 : 0); const k = desc ? 0.6 : 1;
      await P.put('documentos', { id: 'ent' + (n++), tipo: 'entreno', cid, fecha: f, sens: desc ? 5 : 7 + (wk % 3 === 0 ? 1 : 0), dur: desc ? 45 : 75, ejs: [{ n: 'Prensa 45', sen: 'medio', s: [20, 18, 15, 12, 10, 8].map((r, i) => ({ r, kg: Math.round(base * k * (0.5 + i * 0.1)), d: i ? 2 : 1 })) }, { n: 'Hip thrust', sen: 'medio', s: [12, 10, 8].map((r, i) => ({ r, kg: Math.round((80 + (12 - wk) * 3) * k + i * 20), d: 2 })) }] }); }
    out.n = n; out.aviso = P.avisoCalorias(cid); out.lect = P.lecturaPeriodo(cid, P.cubos(cid, 'trim'));
    P.PRO.cid = cid; return out;
  });
  console.log(JSON.stringify(r.lineas, null, 0)); console.log(r.n, r.aviso, '\n' + r.lect.join('\n'));
  for (const [W, H, nm] of [[1280, 900, 'pc'], [412, 900, 'cel']]) { await w.setViewportSize({ width: W, height: H }); await w.evaluate(() => __p.ir('pro')); await w.waitForTimeout(800);
    await w.screenshot({ path: `/home/claude/canva/pro-${nm}.png`, fullPage: true }); }
  await w.setViewportSize({ width: 1280, height: 900 });
  await w.click('#pro-nueva'); await w.fill('#ps-txt', 'Prensa 45 · 20/18/15/12/10/8 · 100/140/180/220/260/320 kg · 1/2/3/3/3 min · medio\nHip thrust 100x12, 120x10, 140x8 suave'); await w.click('#ps-add'); await w.waitForTimeout(400);
  await w.screenshot({ path: '/home/claude/canva/pro-ses.png', fullPage: true });
  await w.click('#ps-fin'); await w.waitForTimeout(600); await w.screenshot({ path: '/home/claude/canva/pro-fin.png' });
  await w.evaluate(() => { document.querySelector('[data-cerrar]')?.click(); }); await w.click('[data-pt="sup"]'); await w.waitForTimeout(400); await w.click('[data-pp="trim"]'); await w.waitForTimeout(400);
  await w.screenshot({ path: '/home/claude/canva/pro-sup.png', fullPage: true });
  const pg = await w.evaluate(async () => { const im = await new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.src = 'rutina/hero_mujer.png'; }); for (let k = 0; k < 2; k++) { const c = document.createElement('canvas'); c.width = 700; c.height = 900; const x = c.getContext('2d'); x.fillStyle = '#777'; x.fillRect(0, 0, 700, 900); x.filter = 'brightness(.8) blur(1.2px)'; x.drawImage(im, 0, 0, 700, 900); const d = c.toDataURL('image/jpeg', .8), id = 'fx' + k; await __p.putFoto({ id, data: d }); await __p.put('documentos', { id: 'fa' + id, tipo: 'fotoatl', cid: 'gabi-pro', fecha: __p.C.hoy(), foto: { id, thumb: d }, pts: 70 }); } return (await __p.informeAtleta('gabi-pro', 'trim', 'canvas')).map(c => c.toDataURL('image/jpeg', .8)); });
  pg.forEach((u, i) => fs.writeFileSync(`/home/claude/canva/pa-${i + 1}.jpg`, Buffer.from(u.split(',')[1], 'base64')));
  console.log('paginas', pg.length, 'ERRS', errs); await app.close();
})().catch(e => { console.error('FALLO', e.message.split('\n').slice(0, 4).join(' ')); process.exit(1); });
