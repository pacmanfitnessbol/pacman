const { _electron: electron } = require('playwright'); const fs = require('fs');
// 🤝 Tus servicios: plan, asistencia, permisos, cobros con tacto, comprobante y avisos
(async () => {
  const app = await electron.launch({ args: ['--no-sandbox', '.'], cwd: __dirname, env: { ...process.env, PACMAN_SITIO: 'http://localhost:1/' } });
  const w = await app.firstWindow(); const errs = []; w.on('pageerror', e => errs.push(String(e))); await w.waitForTimeout(3000);
  await w.setViewportSize({ width: 1000, height: 900 });
  const hoy = await w.evaluate(() => __p.C.hoy());
  await w.evaluate(async (hoy) => { const P = __p; const d = n => { const x = new Date(hoy + 'T12:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
    await P.put('clientes', { id: 'sv1', nombre: 'Clienta Servicio', sexo: 'M', tel: '70000001', fnac: '1990-01-01', objetivo: 'bajar' });
    await P.put('evals', { id: 'sve1', cid: 'sv1', fecha: d(-40), peso: 62, cintura: 76, est: 1.6 }); await P.put('evals', { id: 'sve2', cid: 'sv1', fecha: d(-2), peso: 60, cintura: 73, est: 1.6 });
    const todos = ['0', '1', '2', '3', '4', '5', '6'];
    await P.put('clientes', { ...P.S.clientes.sv1, serv: { planes: [{ id: 'plA', tipo: 'pres', dias: todos, porSem: 7, inicio: d(-10), fin: d(1), clases: 12, precio: 400, forma: 'mitad', avisoH: 12, maxPerm: 1 }], asist: {}, reprog: [], rec: {} } });
    P.ir('servicios'); }, hoy);
  await w.waitForTimeout(800);
  // asistencia: marcar los 10 días pasados como asistió
  await w.evaluate(async (hoy) => { const P = __p; for (let i = 10; i >= 1; i--) { const x = new Date(hoy + 'T12:00'); x.setDate(x.getDate() - i); await P.svMarcar('sv1', x.toISOString().slice(0, 10), 'ok'); } }, hoy);
  await w.waitForTimeout(500);
  let e = await w.evaluate(() => { const x = __p.svEstado(__p.S.clientes.sv1); return { dadas: x.dadas, quedan: x.quedan, debe: x.debe }; });
  if (e.dadas !== 10 || e.quedan !== 2 || e.debe !== 400) errs.push('cuenta de clases/deuda mal: ' + JSON.stringify(e));
  const av = await w.evaluate(() => __p.svAvisos().map(x => x.k)); if (!av.includes('quedan') || !av.includes('pendiente') && !av.includes('mitad')) errs.push('avisos de cobro faltan: ' + av);
  const msg = await w.evaluate(() => __p.SV_MSG.quedan(__p.S.clientes.sv1, __p.svEstado(__p.S.clientes.sv1))); if (!/10 de 12/.test(msg) || !/cintura bajó 3/.test(msg) || !/reservo tus mismos horarios/.test(msg)) errs.push('mensaje de renovar: ' + msg);
  // pestaña hoy y permiso (reprograma)
  await w.evaluate(() => document.querySelector('[data-svf="hoy"]').click()); await w.waitForTimeout(300);
  await w.evaluate(() => document.querySelector('[data-sva$="|perm"]').click()); await w.waitForTimeout(400);
  await w.evaluate(() => document.querySelector('#pm-ok').click()); await w.waitForTimeout(500);
  e = await w.evaluate(() => { const x = __p.svEstado(__p.S.clientes.sv1); return { perms: x.perms, total: x.fechas.length }; }); if (e.perms !== 1) errs.push('permiso no se registró: ' + JSON.stringify(e));
  // segundo permiso supera el máximo: avisa
  await w.evaluate(async (hoy) => { await __p.svMarcar('sv1', hoy, 'ok'); }, hoy); 
  // pago con comprobante
  await w.evaluate(() => __p.svPago('sv1')); await w.waitForTimeout(400);
  await w.evaluate(() => { document.querySelector('#sp-m').value = '200'; document.querySelector('#sp-ok2').click(); }); await w.waitForTimeout(500);
  e = await w.evaluate(() => __p.svEstado(__p.S.clientes.sv1).debe); if (e !== 200) errs.push('pago no descontó: ' + e);
  const rc = await w.evaluate(async () => { const c = __p.S.clientes.sv1, cv = await __p.svRecibo(c, c.pagos[c.pagos.length - 1], __p.svEstado(c)); return cv.toDataURL('image/jpeg', .85); });
  fs.writeFileSync('/home/claude/canva/recibo.jpg', Buffer.from(rc.split(',')[1], 'base64'));
  // mensaje con «ya le escribiste» → díselo en persona
  await w.evaluate(() => { const c = __p.S.clientes.sv1; __p.svMensaje(c, 'quedan', __p.svEstado(c)); }); await w.waitForTimeout(300);
  await w.evaluate(() => document.querySelector('#sv-cp').click()); await w.waitForTimeout(400); await w.evaluate(() => document.querySelector('[data-cerrar]')?.click());
  await w.evaluate(() => { const c = __p.S.clientes.sv1; __p.svMensaje(c, 'quedan', __p.svEstado(c)); }); await w.waitForTimeout(300);
  const mm = await w.evaluate(() => document.querySelector('#modal-box')?.innerText || ''); if (!/en persona/.test(mm)) errs.push('no sugiere decirlo en persona al repetir');
  await w.evaluate(() => document.querySelector('[data-cerrar]')?.click());
  for (const k of ['avisos', 'semana', 'planes', 'mes']) { await w.evaluate(k => document.querySelector(`[data-svf="${k}"]`).click(), k); await w.waitForTimeout(250); await w.screenshot({ path: `/home/claude/canva/sv-${k}.png` }); }
  // nuevo plan desde la pantalla
  await w.evaluate(async () => { await __p.put('clientes', { id: 'sv2', nombre: 'Clienta Nueva', sexo: 'M', tel: '70000002' }); __p.svEditar('sv2'); }); await w.waitForTimeout(400);
  await w.evaluate(() => { document.querySelector('#sv-p').value = '350'; document.querySelector('#sv-ok').click(); }); await w.waitForTimeout(700);
  const bien = await w.evaluate(() => document.querySelector('#sv-tx')?.value || ''); if (!/Bienvenida/.test(bien) || !/Bs 350/.test(bien)) errs.push('bienvenida: ' + bien.slice(0, 120));
  const pl = await w.evaluate(() => __p.svEstado(__p.S.clientes.sv2)?.total); if (!(pl >= 12)) errs.push('plan nuevo sin clases: ' + pl);
  // aviso en Inicio
  await w.evaluate(() => { document.querySelector('[data-cerrar]')?.click(); __p.ir('evaluacion'); }); await w.waitForTimeout(800);
  const ini = await w.evaluate(() => document.querySelector('#er-avisos')?.innerText || ''); if (!/tus servicios/.test(ini)) errs.push('Inicio no muestra los avisos de servicios');
  console.log('ERRS', errs); await app.close();
})().catch(e => { console.error('FALLO', e.message.split('\n').slice(0, 3).join(' ')); process.exit(1); });
