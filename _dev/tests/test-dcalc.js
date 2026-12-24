const { _electron: electron } = require('playwright');
// «Clonar tal cual» con cálculos reales: dos menús, licuado por ingredientes, «sin azúcar», «o», recetas con porciones
(async () => {
  const app = await electron.launch({ args: ['--no-sandbox', '.'], cwd: __dirname, env: { ...process.env, PACMAN_SITIO: 'http://localhost:1/' } });
  const w = await app.firstWindow(); const errs = []; w.on('pageerror', e => errs.push(String(e))); await w.waitForTimeout(3000);
  await w.setViewportSize({ width: 412, height: 900 });
  await w.evaluate(() => __p.ir('dietas')); await w.waitForTimeout(600);
  const antes = await w.evaluate(() => Object.keys(__p.S.dietas));
  await w.setInputFiles('#dt-cargar', '/home/claude/labtest/dieta-calculo.docx'); await w.waitForTimeout(2500);
  await w.click('#cg-tal'); await w.waitForTimeout(2500);
  for (let k = 0; k < 3; k++) { const c = await w.$('button:has-text("Cancelar"), [data-cerrar]'); if (c && await c.isVisible()) { await c.click().catch(() => {}); await w.waitForTimeout(400); } }
  const rev = await w.$('#ed-rev'); if (rev) await rev.screenshot({ path: '/home/claude/canva/dcalc-resumen.png' }).catch(() => {});
  const r = await w.evaluate(a => { const P = __p, d = Object.values(P.S.dietas).find(x => !a.includes(x.id));
    const tot = dia => dia.comidas.flatMap(c => c.items).reduce((s, it) => { const f = it.fid ? P.alimentos().find(x => x.id === it.fid) : null; const k = f ? f.k * P.C.gramosBase(it, f) / 100 : (+it.k || 0); return s + k; }, 0);
    return { dias: d.dias.map(x => [x.nombre, Math.round(tot(x))]), rec: (d.recetas || []).map(x => [x.nombre, x.porciones, Math.round(x.porcion.kcal)]), alt: d.dias[0].comidas.flatMap(c => c.items).filter(i => i.alt).length };
  }, antes);
  console.log(JSON.stringify(r));
  const [d1, d2] = r.dias;
  if (r.dias.length !== 2 || !/Martes, Jueves y Sábado/.test(d2[0])) errs.push('no separó los dos menús');
  if (!(d1[1] > 1500 && d1[1] < 2300)) errs.push('kcal del día 1 fuera de rango: ' + d1[1]);
  if (!r.rec.length || r.rec[0][1] !== 7 || !(r.rec[0][2] > 70 && r.rec[0][2] < 130)) errs.push('receta mal calculada');
  if (r.alt !== 1) errs.push('no marcó la otra opción');
  console.log('ERRS', errs); await app.close();
})().catch(e => { console.error('FALLO', e.message.split('\n')[0]); process.exit(1); });
