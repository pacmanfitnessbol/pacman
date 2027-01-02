const { _electron: electron } = require('playwright'); const fs = require('fs');
const shot = async (w, n, full = true) => { await w.waitForTimeout(400); await w.screenshot({ path: `/home/claude/canva/m-${n}.png`, fullPage: full }); };
(async () => {
  const app = await electron.launch({ args: ['--no-sandbox', '.'], cwd: __dirname, env: { ...process.env, PACMAN_SITIO: 'http://localhost:1/' } });
  const w = await app.firstWindow(); const errs = []; w.on('pageerror', e => errs.push(String(e))); await w.waitForTimeout(3000);
  const r = await w.evaluate(async () => {
    const P = __p, hoy = P.C.hoy(), dd = n => new Date(+new Date(hoy + 'T12:00') + n * 864e5).toISOString().slice(0, 10);
    await P.put('config', { ...(P.S.config.main || {}), id: 'main', nombre: 'Rodrigo Chura' });
    const cl = [['c1', 'Clienta Dos', 250, dd(-3)], ['c2', 'Clienta Uno', 300, dd(2)], ['c3', 'Fernanda Quiroga', 250, dd(20)], ['c4', 'Clienta Tres', 0, ''], ['c5', 'Clienta Cuatro', 280, dd(-12)]];
    for (const [id, nombre, monto, vence] of cl) await P.put('clientes', { id, nombre, sexo: 'M', tel: '70012345', creado: dd(-90), ...(monto ? { pago: { monto, cada: 'mes', vence } } : {}), ...(id === 'c3' ? { pagos: [{ fecha: dd(-10), monto: 250, medio: 'QR' }] } : {}) });
    await P.put('evals', { id: 'e1', cid: 'c1', fecha: dd(-40), peso: 64 }); await P.put('evals', { id: 'e2', cid: 'c2', fecha: dd(-5), peso: 58 }); await P.put('evals', { id: 'e3', cid: 'c5', fecha: dd(-60), peso: 70 }); await P.put('evals', { id: 'e4', cid: 'c4', fecha: dd(-2), peso: 61 });
    const dieta = { id: 'dmica', cid: 'c1', fecha: dd(-1), titulo: 'Plan definición', dias: [
      { nombre: 'Lunes a Jueves', comidas: [{ nombre: 'Desayuno', items: [{ texto: '1 taza de café' }, { texto: '2 huevos' }, { texto: '2 rebanadas de pan integral' }, { texto: '1/2 palta' }] }, { nombre: 'Almuerzo', items: [{ texto: '150 g de pechuga de pollo a la plancha' }, { texto: '120 g de arroz cocido' }, { texto: 'Ensalada de lechuga y tomate' }] }, { nombre: 'Media tarde', items: [{ texto: '1 manzana' }, { texto: '200 ml de kéfir' }] }, { nombre: 'Cena', items: [{ texto: '150 g de trucha al horno' }, { texto: '100 g de quinua cocida' }] }] },
      { nombre: 'Viernes y Sábado', comidas: [{ nombre: 'Desayuno', items: [{ texto: '40 g de avena' }, { texto: '1 scoop de proteína' }, { texto: '1 plátano' }] }, { nombre: 'Almuerzo', items: [{ texto: '150 g de carne magra de res' }, { texto: '150 g de papa cocida' }] }] }] };
    await P.put('dietas', dieta);
    const lc = P.listaCompras(dieta, 1), eq = P.equivalentesDe('150 g de pechuga de pollo a la plancha'), eq2 = P.equivalentesDe('120 g de arroz cocido');
    // atleta
    await P.put('clientes', { id: 'gabi', nombre: 'Atleta Demo', sexo: 'M', tipo: 'comp', fcomp: dd(5), etapa: 'peak', cat: 'Wellness', ciclo: { ultimo: dd(-9), dur: 28 }, peak: { 'D-5': { agua: '6 litros', carb: '120 g', ent: 'Bombeo tren inferior', chk: { comidas: true, agua: true } }, 'D-4': { agua: '6 litros', carb: '120 g' } } });
    await P.put('documentos', { id: 'caX', tipo: 'comidaatl', cid: 'gabi', fecha: hoy, foto: { thumb: '' }, dieta: 'Plan peak', dia: 'Lunes a Jueves', res: { cumplimiento: 82, resumen: 'Cumplió casi todo; la colación de la tarde fue una barra en lugar de yogur.', comidas: [{ comida: 'Desayuno', visto: 'avena con plátano', estado: 'ok' }, { comida: 'Media tarde', visto: 'barra de cereal', estado: 'parcial', nota: 'cambiar por yogur' }], kcal: 1650 } });
    return { lc, eq, eq2, fase: P.faseCiclo(P.S.clientes.gabi), fmal: [-3, 0, 280].map(d => P.faseCiclo({ ...P.S.clientes.gabi, ciclo: { ultimo: dd(-9), dur: d } })), nums: ['dos y medio', 'ciento veintidos', 'veinte y dos', 'diecisiete'].map(x => DICTADO.numerosEnTexto(x)), ep: ['c1', 'c2', 'c3', 'c4', 'c5'].map(id => P.estadoPago(P.S.clientes[id]).txt), enf: P.enfriandose().map(x => x.c.nombre + ' ' + x.dias) };
  });
  console.log(JSON.stringify(r, null, 1).slice(0, 3000));
  if (r.nums.join('|') !== '2.5|122|22|17') throw new Error('numerosEnTexto: ' + r.nums.join('|'));
  if (r.fmal.some(f => !f || f.dur !== 28 || f.dia !== 10)) throw new Error('ciclo con duración mala: ' + JSON.stringify(r.fmal));
  await w.setViewportSize({ width: 1180, height: 860 });
  await w.evaluate(() => __p.ir('evaluacion')); await shot(w, 'inicio', false);
  await w.evaluate(() => __p.ir('negocio')); await shot(w, 'negocio');
  await w.click('[data-np="c1"]'); await shot(w, 'pago', false); await w.click('#rp-ok'); await w.waitForTimeout(300);
  await w.evaluate(() => __p.ir('negocio')); await w.evaluate(() => document.querySelector('[data-nplan="c2"]').click()); await shot(w, 'plan', false); await w.evaluate(() => document.querySelector('[data-cerrar]').click());
  await w.evaluate(() => { __p.verListaCompras(__p.S.dietas.dmica); }); await shot(w, 'compras', false); await w.evaluate(() => document.querySelector('[data-cerrar]').click());
  await w.evaluate(() => { __p.verCambios(__p.S.dietas.dmica); }); await shot(w, 'cambios', false); await w.evaluate(() => document.querySelector('[data-cerrar]').click());
  await w.evaluate(() => { __p.PRO.cid = 'gabi'; __p.PRO.tab = 'peak'; __p.ir('pro'); }); await shot(w, 'peak');
  await w.evaluate(() => { __p.PRO.tab = 'com'; __p.renderPro(); }); await shot(w, 'comidas');
  await w.evaluate(() => { __p.PRO.tab = 'pos'; __p.renderPro(); }); await shot(w, 'poses', false);
  await w.setViewportSize({ width: 412, height: 860 }); await w.evaluate(() => { __p.ir('negocio'); }); await shot(w, 'negocio-cel');
  console.log('ERRS', errs); await app.close();
})().catch(e => { console.error('FALLO', e.message.split('\n').slice(0, 4).join(' ')); process.exit(1); });
