const { _electron: electron } = require('playwright');
// todo conectado: análisis → dieta (📌 Esta temporada), 📈 Cómo le fue, 🔁 Nueva dieta según su evaluación, 👥 3 asesores y 💬 chat
(async () => {
  const app = await electron.launch({ args: ['--no-sandbox', '.'], cwd: __dirname, env: { ...process.env, PACMAN_SITIO: 'http://localhost:1/' } });
  const w = await app.firstWindow(); const errs = []; w.on('pageerror', e => errs.push(String(e))); await w.waitForTimeout(3000);
  await w.setViewportSize({ width: 412, height: 900 });
  await w.evaluate(async () => { const P = __p, F = P.alimentos(), f = id => F.find(x => x.id === id); for (const e of Object.values(P.S.evals)) if (e.cid === 'cxcli' && e.id !== 'cxe1') await P.del('evals', e.id);
    await P.put('clientes', { id: 'cxcli', nombre: 'Clienta Conexion', sexo: 'M', fnac: '1992-02-02', objetivo: 'bajar', ajuste: -15, factor: 1.4, protKg: 1.8, grasaKcal: 25, comidas: 5, formula: 'iom' });
    await P.put('evals', { id: 'cxe1', cid: 'cxcli', fecha: '2026-11-01', peso: 64, est: 1.6, grasa: 31, cintura: 78, abdomen: 86 });
    await P.put('documentos', { id: 'cxan', tipo: 'analisis', cid: 'cxcli', fecha: '2026-12-10', lab: 'Lab', valores: [{ k: 'hb', v: 17.8, u: 'g/dL' }, { k: 'hto', v: 53, u: '%' }, { k: 'glu', v: 85, u: 'mg/dL' }],
      ia: { resumen: ['Hemoglobina alta para su sexo'], como: 'Conviene hidratar más.', al: ['Más agua y verduras'], hi: ['3 litros al día'], en: ['Bajar intensidad 1 semana'], med: ['Repetir hemograma en 6 semanas'], cli: ['Vas muy bien', 'Toma más agua'], fecha: '2026-12-10' } });
    const it = (id, g, t) => ({ ...P.nuevoItem(f(id), g, 'g'), texto: t });
    await P.put('dietas', { id: 'cxd', cid: 'cxcli', titulo: 'Dieta base', fecha: '2026-11-02', talCual: 1, dias: [{ nombre: 'Lunes a sábado', comidas: [{ nombre: 'Desayuno', items: [it('b283', 100, '2 huevos duros'), it('btA11', 40, 'Avena 40 gr')] }, { nombre: 'Almuerzo', items: [it('bcl01', 150, 'Pollo a la plancha 150 gr'), it('b001', 150, 'Arroz blanco 150 gr')] }] }], mod: new Date().toISOString() });
    P.ir('d-cxd'); });
  await w.waitForTimeout(1500);
  const a = await w.evaluate(() => ({ card: /Según su análisis/.test(document.querySelector('#ed-salud').innerText), agua: /3 litros/.test(document.querySelector('#ed-salud').innerText) }));
  await w.evaluate(() => document.querySelector('[data-saln="1"]').click()); await w.waitForTimeout(500);
  const nota = await w.evaluate(() => __p.ED.notas || '');
  const sd = await w.$('#ed-salud'); if (sd) await sd.screenshot({ path: '/home/claude/canva/cx-salud.png' });
  // 💬 chat de la dieta (sin IA conectada solo debe abrir)
  await w.evaluate(() => document.querySelector('[data-pacc="chat"]')?.click()); await w.waitForTimeout(400);
  const chat = await w.evaluate(() => !!document.querySelector('#ch-log')); await w.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.textContent.trim() === 'Cerrar' && b.offsetParent).forEach(b => b.click()));
  // 📈 cómo le fue: guardar una evaluación nueva
  await w.evaluate(() => __p.ir('evaluacion')); await w.waitForTimeout(600);
  await w.evaluate(() => { const s = document.querySelector('#er-cli'); s.value = 'cxcli'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await w.waitForTimeout(600);
  await w.evaluate(() => { const set = (k, v) => { const i = document.querySelector(`[data-er="${k}"]`); if (i) { i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); } }; set('peso', '62'); set('grasa', '29'); set('cintura', '75'); set('abdomen', '84'); }); await w.waitForTimeout(300);
  await w.evaluate(() => document.querySelector('#er-guardar').click()); await w.waitForTimeout(1200);
  const clf = await w.evaluate(() => document.querySelector('#er-ok').innerText);
  const ok = await w.$('#er-ok'); if (ok) await ok.screenshot({ path: '/home/claude/canva/cx-comolefue.png' });
  // 🔁 nueva dieta según la evaluación
  const antes = await w.evaluate(() => Object.keys(__p.S.dietas).length);
  await w.evaluate(() => document.querySelector('[data-nuevadieta]').click()); await w.waitForTimeout(3000);
  const nd = await w.evaluate(n => ({ n: Object.keys(__p.S.dietas).length, t: __p.ED?.titulo, revisa: !!document.querySelector('#va-ok') }), antes);
  await w.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.textContent.trim() === 'Cerrar' && b.offsetParent).forEach(b => b.click()));
  // 👥 3 asesores con ☑ en Salud
  await w.evaluate(() => __p.ir('c-cxcli')); await w.waitForTimeout(800);
  await w.evaluate(() => document.querySelector('[data-t="salud"]')?.click()); await w.waitForTimeout(1000);
  const eq = await w.evaluate(() => /Tu equipo revisó/.test(document.body.innerText) && !!document.querySelector('[data-env="cli|1"]'));
  await w.evaluate(() => { const c = document.querySelector('[data-env="cli|1"]'); c.checked = false; c.dispatchEvent(new Event('change', { bubbles: true })); }); await w.waitForTimeout(600);
  const env = await w.evaluate(() => JSON.stringify(__p.S.documentos.cxan.envio));
  const sb = await w.$('#sal-box'); if (sb) await sb.screenshot({ path: '/home/claude/canva/cx-equipo.png' }).catch(() => {});
  console.log(JSON.stringify(a), 'nota', /Esta temporada/.test(nota), 'chat', chat, '| como', clf.replace(/\s+/g, ' ').slice(0, 220), '| nueva', JSON.stringify(nd), '| equipo', eq, env);
  if (!a.card || !a.agua) errs.push('la dieta no muestra lo del análisis');
  if (!/Esta temporada/.test(nota)) errs.push('no puso la nota');
  if (!chat) errs.push('no abrió el chat');
  if (!/Cómo le fue/.test(clf) || !/Mejoró/.test(clf)) errs.push('no mostró cómo le fue');
  if (nd.n !== antes + 1 || !/según su evaluación/.test(nd.t || '')) errs.push('no creó la nueva dieta');
  if (!eq || !/"cli":\[0\]/.test(env)) errs.push('los 3 asesores / elección no funcionan');
  console.log('ERRS', errs); await app.close();
})().catch(e => { console.error('FALLO', e.message.split('\n')[0]); process.exit(1); });
