const { _electron: electron } = require('playwright'); const fs = require('fs');
(async () => {
  const app = await electron.launch({ args: ['--no-sandbox', '.'], cwd: __dirname, env: { ...process.env, PACMAN_SITIO: 'http://localhost:1/' } });
  const w = await app.firstWindow(); const errs = []; w.on('pageerror', e => errs.push(String(e))); await w.waitForTimeout(3000);
  await w.setViewportSize({ width: 1180, height: 900 });
  await w.evaluate(async () => {
    const P = __p;
    await P.put('clientes', { id: 'gfin', nombre: 'Atleta Prueba', sexo: 'M', tipo: 'comp', fnac: '1995-03-15', etapa: 'post', fcomp: '2027-09-01', salud: { protocolo: 'notas de prueba', cada: 8 } });
    await P.put('evals', { id: 'ef1', cid: 'gfin', fecha: '2026-08-01', peso: 61, grasa: 22, cintura: 70 }); await P.put('evals', { id: 'ef2', cid: 'gfin', fecha: '2026-12-01', peso: 59, grasa: 21, cintura: 68 });
    const al = P.alimentos(); const f = n => al.find(a => P.C.norm(a.n || a.nombre || '').includes(n));
    await P.put('dietas', { id: 'dfin', cid: 'gfin', titulo: 'Dieta 5 Prueba', fecha: '2026-12-15', dias: [{ nombre: 'Día 1', comidas: [{ nombre: 'Desayuno', items: [P.nuevoItem(f('avena'), 50), P.nuevoItem(f('huevo'), 100)].filter(x => x) }, { nombre: 'Almuerzo', items: [P.nuevoItem(f('arroz'), 150), P.nuevoItem(f('pollo'), 150)].filter(x => x) }, { nombre: 'Cena', items: [P.nuevoItem(f('pan'), 60)].filter(x => x) }] }] });
    await P.put('documentos', { id: 'ptf', tipo: 'protocolo', cid: 'gfin', fecha: P.C.hoy(), titulo: 'Ciclo prueba', productos: ['Producto A'], texto: 'producto a', desde: '2026-09-01' });
  });
  await w.evaluate(async (b64) => { const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); await __p.subirAnalisis('gfin', new File([bin], 'a.pdf', { type: 'application/pdf' })); }, fs.readFileSync('/home/claude/labtest/analisis.pdf').toString('base64'));
  await w.waitForTimeout(2500);
  const filas = await w.evaluate(() => [...document.querySelectorAll('#an-rows tr')].map(tr => [...tr.querySelectorAll('td')].map(td => td.querySelector('input') ? [...td.querySelectorAll('input')].map(i => i.value).join('-') : td.textContent).slice(0, 4).join(' | ')).join('\n'));
  console.log(filas); await w.click('#an-ok'); await w.waitForTimeout(600);
  // IA de prueba
  await w.evaluate(() => { window.__iaFake = async (t) => {
    if (/Ajusta la ÚLTIMA DIETA/.test(t)) return { ordenes: ['cambia el pan por palta en la cena', 'arroz 120 gramos en el almuerzo', 'agrega 20 gramos de maní al desayuno'], motivos: ['Triglicéridos 161: menos harina de noche', 'Colesterol 110: más grasas buenas'], notas: ['Agua 3 a 3,5 L al día'] };
    return { titular: 'Gran temporada', estado: 'Estado técnico. Valores de prueba.', fortalezas: ['HDL 58 muy bueno', 'Glucosa e insulina excelentes'], cuidar: [{ tema: 'Hematocrito', que_pasa: '50 %', por_que: 'andrógenos y poca agua', que_hacer: 'agua 3 L' }], alimentacion: ['palta'], hidratacion: ['3 L'], suplementos_basicos: ['omega 3'], entrenamiento: ['glúteo 2x semana'], descanso: ['8 h'], plan_4_semanas: [{ semana: 'Semana 1', foco: 'agua', acciones: ['3 L'] }], controles: ['urocultivo'], senales_alerta: ['dolor de pecho'], coach_detalle: 'detalle', vigilancia: [{ que: 'Hto', por_que: 'andro', cada_cuanto: '6 sem' }],
      cliente: { titular: 'x', mensaje: 'y', consejos: [] },
      atleta: { titular: 'Vas muy bien 💪', estado: 'Tu cuerpo respondió muy bien. La T3 está bajita porque comiste poco tiempo largo.', valores: [{ examen: 'Hematocrito', significa: 'Es cuánto de tu sangre son glóbulos rojos.', su_valor: 'El tuyo (50) está un poco alto: toma más agua. Lo usamos con oxandrolona (frase que el filtro debe quitar).' }, { examen: 'T3', significa: 'Hormona de la tiroides que maneja tu energía.', su_valor: 'Está bajita: comer bien la recupera.' }],
        cuidar: [{ tema: 'Sangre algo espesa', que_pasa: 'Hematocrito 50.', por_que: 'Lo que usamos en la preparación y poca agua.', que_hacer: 'Tomar 3 L de agua.' }], alimentacion: ['Palta y maní para grasas buenas.'], hidratacion: ['3 a 3,5 L de agua.'], suplementos_basicos: ['Omega 3.'], entrenamiento: ['Glúteo 2 veces por semana.'], descanso: ['8 horas.'], plan_4_semanas: [{ semana: 'Semana 1', foco: 'Agua', acciones: ['3 L de agua'] }], controles: ['Urocultivo: revisa si hay infección en la orina.'], senales_alerta: ['Dolor de pecho'], glosario: [{ termino: 'T3', significa: 'Hormona de energía de la tiroides.' }, { termino: 'Clenbuterol', significa: 'producto' }] } };
  }; });
  await w.evaluate(() => { __p.ir('c-gfin'); }); await w.waitForTimeout(500); await w.click('#f-tabs [data-t="salud"]'); await w.waitForTimeout(600);
  const tieneViejo = await w.evaluate(() => !!document.querySelector('[data-sal="inf"]'));
  await w.click('[data-sal="final"]'); await w.waitForTimeout(3000);
  await w.screenshot({ path: '/home/claude/canva/fin-menu.png' });
  const gg = await w.evaluate(async () => { const d = __p.infGeneralDe('gfin'); const a = (await __p.pdfGeneral(d, 'canvas', 'coach')).map(c => c.toDataURL('image/jpeg', .8)); const b = (await __p.pdfGeneral(d, 'canvas', 'cliente')).map(c => c.toDataURL('image/jpeg', .8)); const p = await __p.pdfLibro(await __p.pdfGeneral(d, 'canvas', 'cliente')); return [a, b, !!d.data.atleta, p.size]; });
  gg[0].forEach((u, i) => fs.writeFileSync(`/home/claude/canva/fc-${i + 1}.jpg`, Buffer.from(u.split(',')[1], 'base64')));
  gg[1].forEach((u, i) => fs.writeFileSync(`/home/claude/canva/fa-${i + 1}.jpg`, Buffer.from(u.split(',')[1], 'base64')));
  await w.evaluate(() => document.querySelector('[data-cerrar]')?.click());
  await w.evaluate(() => __p.ajusteDietaAnalisis('gfin')); await w.waitForTimeout(2500);
  await w.screenshot({ path: '/home/claude/canva/fin-dieta.png' });
  await w.click('text=Crear la nueva dieta'); await w.waitForTimeout(1200);
  const nd = await w.evaluate(() => Object.values(__p.S.dietas).filter(d => d.cid === 'gfin' && d.ajuste).map(d => d.titulo + ' || ' + d.notas + ' || ' + d.ajuste.motivos.length)); console.log('NUEVA', JSON.stringify(nd));
  console.log('general', gg[0].length, gg[1].length, 'atleta', gg[2], 'pdf', gg[3], 'viejo', tieneViejo, 'ERRS', errs); await app.close();
})().catch(e => { console.error('FALLO', e.message.split('\n').slice(0, 4).join(' ')); process.exit(1); });
