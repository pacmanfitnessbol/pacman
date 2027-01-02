/* Pacman — entender lo que dictas: dietas y rutinas completas a partir de una frase.
   Funciona sin internet y sin IA: reglas propias + tu tabla de alimentos + tu lista de ejercicios. */
(function () {
  const sinAcento = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const NUM = { un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, dieciocho: 18, veinte: 20, veinticinco: 25, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90, cien: 100, ciento: 100, doscientos: 200, doscientas: 200, trescientos: 300, trescientas: 300, cuatrocientos: 400, quinientos: 500, medio: 0.5, media: 0.5 };
  const NUM2 = { diecisiete: 17, diecinueve: 19, veintiun: 21, veintiuno: 21, veintiuna: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29, cuatrocientas: 400, quinientas: 500, seiscientos: 600, seiscientas: 600, setecientos: 700, setecientas: 700, ochocientos: 800, ochocientas: 800, novecientos: 900, novecientas: 900 };
  for (const k in NUM2) NUM[k] = NUM2[k];
  const clase = v => v >= 100 ? 3 : v >= 20 && v % 10 === 0 ? 2 : 1;
  const PAL_NUM = Object.keys(NUM).filter(k => !/^medi/.test(k)).sort((a, b) => b.length - a.length).join('|');
  const RE_NUM = new RegExp('\\b(?:' + PAL_NUM + ')(?:(?:\\s+y)?\\s+(?:' + PAL_NUM + '))*\\b', 'g');
  // «ciento cincuenta» → 150, «treinta y cinco» → 35, «tres» → 3, «dos y medio» → 2.5
  function numerosEnTexto(t) {
    return t.replace(RE_NUM, m => {
      // suma solo de mayor a menor (ciento + veinte + dos); «dos tres» quedan como 2 3
      let txt = '', v = null, c = 9, y = false;
      for (const w of m.split(/\s+/)) {
        if (w === 'y') { y = true; continue; }
        const n = NUM[w], cl = clase(n);
        if (v != null && cl < c && c > 1) v += n; else { if (v != null) txt += v + (y ? ' y ' : ' '); v = n; }
        c = cl; y = false;
      }
      return txt + v;
    }).replace(/(\d+(?:[.,]\d+)?)\s+y\s+medi[oa]\b/g, (m, a) => String(+a.replace(',', '.') + 0.5)).replace(/\bmedi[oa]\b/g, '0.5');
  }

  // ----------------- DIETAS -----------------
  const COMIDAS = [
    ['Media mañana', /media manana|merienda de la manana|refrigerio de la manana/],
    ['Media tarde', /media tarde/],
    ['Pre entreno', /pre ?entreno|antes de entrenar/],
    ['Post entreno', /post ?entreno|despues de entrenar/],
    ['Antes de dormir', /antes de dormir|colacion nocturna/],
    ['Desayuno', /desayuno/],
    ['Almuerzo', /almuerzo/],
    ['Merienda', /merienda|te de la tarde/],
    ['Cena', /cena\b/],
    ['Colación', /colacion|refrigerio/],
  ];
  const MEDIDAS = { taza: 200, tazas: 200, vaso: 250, vasos: 250, cucharada: 15, cucharadas: 15, cuchara: 15, cucharas: 15, cucharilla: 5, cucharillas: 5, cucharita: 5, cucharitas: 5, scoop: 30, scoops: 30, medida: 30, medidas: 30, puñado: 30, punado: 30, plato: 300 };
  const RELLENO = /\b(de|del|la|el|los|las|una|un|unos|unas|porcion|porciones|racion|raciones|tambien|ademas|le|pones?|poner|dale|darle|agrega|agregar|comer|come|tomar|toma|aproximadamente|mas o menos)\b/g;

  function partirComidas(texto) {
    const t = sinAcento(texto), marcas = [];
    for (const [nombre, re] of COMIDAS) { const g = new RegExp(re.source, 'g'); let m; while ((m = g.exec(t))) marcas.push({ i: m.index, fin: m.index + m[0].length, nombre }); }
    // «comida 1», «comida dos»
    const rc = /\bcomida (\d+|uno|una|dos|tres|cuatro|cinco|seis)\b/g; let m;
    while ((m = rc.exec(t))) marcas.push({ i: m.index, fin: m.index + m[0].length, nombre: 'Comida ' + (NUM[m[1]] || m[1]) });
    marcas.sort((a, b) => a.i - b.i);
    const limpias = marcas.filter((x, k) => !marcas.some((y, j) => j !== k && y.i <= x.i && y.fin >= x.fin && (y.fin - y.i) > (x.fin - x.i)));
    if (!limpias.length) return [{ nombre: 'Comida', texto: t }];
    const out = [];
    if (limpias[0].i > 3 && t.slice(0, limpias[0].i).trim().length > 3) out.push({ nombre: 'Comida', texto: t.slice(0, limpias[0].i) });
    limpias.forEach((x, k) => out.push({ nombre: x.nombre, texto: t.slice(x.fin, k + 1 < limpias.length ? limpias[k + 1].i : t.length) }));
    return out.filter(c => c.texto.replace(/[\s:,.;-]/g, '').length);
  }
  // dictado de corrido (sin comas): «res 150 g arroz blanco 100 gramos ensalada 1 cucharilla de aceite»
  const MED_W = 'tazas?|vasos?|cucharillas?|cucharitas?|cucharadas?|cucharas?|capsulas?|softgels?|tabletas?|comprimidos?|scoops?|medidas?|unidad(?:es)?|rebanadas?|piezas?|filetes?|rodajas?|porcion(?:es)?|raciones?|sobres?|tajadas?|presas?|platos?|punados?|latas?|botellas?';
  const QTY_RE = new RegExp('(?:^|\\s)(\\d+(?:[.,]\\d+)?)\\s*(kg|g|gr|grs|gramos?|ml|mililitros|cc)?\\b(?:\\s+(' + MED_W + ')\\b)?', 'g');
  const ADJ = /^(integral|integrales|blanc[oa]s?|light|enter[oa]s?|descremad[oa]|natural|griego|criollo|fresc[oa]|cocid[oa]|crud[oa]|magr[oa]|verdes?|roj[oa]s?|negr[oa]|dulce|sin|azucar|grasa|avena|organico|light)$/;
  function segmentar(p) {
    const spans = []; let m; QTY_RE.lastIndex = 0;
    while ((m = QTY_RE.exec(p))) { const ini = m.index + (m[0].length - m[0].trimStart().length); spans.push({ ini, fin: m.index + m[0].length, n: +m[1].replace(',', '.'), masa: !!m[2], med: !!m[3] }); }
    if (spans.length < 2 && !(spans.length === 1 && spans[0].ini > 0 && p.slice(spans[0].fin).trim().split(' ').filter(w => w.length > 2 && w !== 'de').length >= 1 && spans[0].masa)) return [p];
    const items = []; let pos = 0, prevFwd = null;
    spans.forEach((sp, k) => {
      const gap = p.slice(pos, sp.ini).trim(), sig = p.slice(sp.fin, spans[k + 1]?.ini ?? p.length).trim();
      const atrasValido = (sp.masa || (!sp.med && sp.n > 20)) && !/^de\b/.test(sig);
      if (prevFwd && atrasValido && gap.split(' ').length > 1) {
        const ws = gap.split(' '); let k2 = 0;
        if (ws[0] === 'de') { while (k2 < ws.length && ws[k2] === 'de') k2 += 2; } else { k2 = 1; while (k2 < ws.length && (ws[k2] === 'de' || ADJ.test(ws[k2]))) k2 += ws[k2] === 'de' ? 2 : 1; }
        prevFwd.t += ' ' + ws.slice(0, k2).join(' '); prevFwd = null;
        const resto = ws.slice(k2).join(' ');
        if (resto) { items.push({ t: resto + ' ' + p.slice(sp.ini, sp.fin) }); pos = sp.fin; return; }
      }
      else if (prevFwd) { prevFwd.t += ' ' + gap; prevFwd = null; }
      else if (gap && atrasValido) { items.push({ t: gap + ' ' + p.slice(sp.ini, sp.fin) }); pos = sp.fin; return; }
      else if (gap) items.push({ t: gap });
      const it = { t: p.slice(sp.ini, sp.fin) }; items.push(it); prevFwd = it; pos = sp.fin;
    });
    const resto = p.slice(pos).trim();
    if (prevFwd) prevFwd.t += ' ' + resto; else if (resto) items.push({ t: resto });
    // un número suelto sin alimento (ej. «omega 3») se une al anterior
    const out = [];
    for (const it of items) { const t = it.t.trim(); if (out.length && !/[a-z]{3}/.test(t.replace(new RegExp('\\b(' + MED_W + '|de|kg|g|gr|grs|gramos?|ml)\\b', 'g'), ''))) out[out.length - 1] += ' ' + t; else if (t) out.push(t); }
    return out;
  }
  function partirAlimentos(txt) {
    return numerosEnTexto(txt).replace(/^[\s:,-]+/, '')
      .split(/\s*[,;.\n]\s*|\s+y\s+(?=\d|un|una|medio|media|[a-z])|\s+mas\s+|\s+ademas\s+|\s+con\s+(?=\d)/)
      .map(x => x.trim()).filter(x => x.replace(/\W/g, '').length > 1).flatMap(segmentar);
  }
  // una parte: «3 huevos», «queso criollo 30 gramos», «1 taza de avena», «medio pan integral»
  function leerAlimento(txt) {
    let t = ' ' + txt + ' ', n = null, unidad = null, med = null, medNom = null, alt = null;
    { const mo = t.match(/^\s*(?:\d+(?:[.,]\d+)?\s*\S*\s+)?(?:de\s+)?([a-zñ ]+?)\s+o\s+([a-zñ ]+?)(?=\s+\d|\s*$)/); if (mo && mo[2].trim().length > 2) { alt = mo[2].trim(); t = t.replace(/\s+o\s+[a-zñ ]+?(?=\s+\d|\s*$)/, ' '); } }
    let m = t.match(/(\d+(?:[.,]\d+)?)\s*(gramos|gramo|grs|gr|g|ml|mililitros|cc)\b/);
    if (m) { n = +m[1].replace(',', '.'); unidad = 'g'; t = t.replace(m[0], ' '); }
    if (n == null) {
      m = t.match(new RegExp('(\\d+(?:[.,]\\d+)?)?\\s*\\b(' + Object.keys(MEDIDAS).join('|') + ')\\b'));
      if (m) { n = m[1] ? +m[1].replace(',', '.') : 1; med = MEDIDAS[m[2]]; medNom = m[2]; unidad = 'med'; t = t.replace(m[0], ' '); }
    }
    if (n == null) { m = t.match(/(\d+(?:[.,]\d+)?)\s*(rebanadas?|unidad(?:es)?|piezas?|filetes?|presas?|rodajas?|tajadas?|capsulas?|softgels?|tabletas?|comprimidos?|sobres?|latas?)?/); if (m) { n = +m[1].replace(',', '.'); unidad = 'u'; t = t.replace(m[0], ' '); } }
    t = t.replace(/\bwaffles?\b/g, 'wafle').replace(/\bchees?e ?cakes?\b|\bchesecake\b/g, 'cheesecake').replace(/\bpancakes?\b|\bpanqueques?\b/g, 'panqueque').replace(/\byogures?\b|\byogurth?\b/g, 'yogurt').replace(/\bomega ?3\b/g, 'omega 3');
    const q = t.replace(RELLENO, ' ').replace(/[^a-zñ0-9% ]/g, ' ').replace(/\s+/g, ' ').trim();
    return { q, n, unidad, med, medNom, alt };
  }
  const singular = q => q.split(' ').map(w => w.length > 4 && /es$/.test(w) && !/(ces|ses)$/.test(w) ? w.slice(0, -2) : w.length > 3 && /s$/.test(w) ? w.slice(0, -1) : w).join(' ');
  // elegir el alimento más lógico: que contenga todas las palabras, que empiece igual y sin «extras» (fritos, harinas, dulces…)
  const PREF = { huevo: /gallina de granja|^huevo entero \(1 yema\)/, arroz: /blanco|corriente/, pollo: /pechuga/, pan: /integral|molde|marraqueta/, leche: /fluida|vaca|entera/, queso: /criollo|fresco/, cafe: /taza|infusion|cafe sin/, res: /^carne magra de res|^carne \(res\)/, atun: /agua|natural|fresco/, avena: /avena/ };
  const EXTRAS = /sabor|frit|tostad[oa] organic|en grano|molido|clara|yema|turron|galleta|harina|polvo|jugo|nectar|mermelada|helado|dulce|pito|insuflado|hojuela|lata|sopa|deshidrat|chocolate|crema|pasta de|salsa/;
  const COCCION_Q = /\b(a la plancha|plancha|al horno|horneado|horneada|asado|asada|hervido|hervida|sancochado|sancochada|a la parrilla|parrilla|al vapor|salteado|salteada|guisado|guisada)\b/g;
  function buscarAlimento(C, foods, q) {
    if (!q) return null;
    { const qa = sinAcento(q); const fa = foods.find(f => f.alias && f.alias.includes(qa)); if (fa) { buscarAlimento.ultimo = 6; return fa; } }
    { const q2 = q.replace(COCCION_Q, ' ').replace(/\s+/g, ' ').trim(); if (q2 && q2 !== q) { const r = buscarAlimento(C, foods, q2); if (r && buscarAlimento.ultimo >= 4) return r; } }
    const sq = singular(q), toks = sq.split(' ').filter(w => w.length > 1), cand = new Map();
    for (const qq of [q, sq]) C.buscar(foods, qq, 15).forEach((f, i) => { if (!cand.has(f.id)) cand.set(f.id, { f, i }); });
    if (toks[0] && toks[0].length > 3) C.buscar(foods, toks[0], 12).forEach((f, i) => { if (!cand.has(f.id)) cand.set(f.id, { f, i: i + 3 }); });
    if (!cand.size) for (const w of toks.slice().reverse()) if (w.length > 3) { C.buscar(foods, w, 10).forEach((f, i) => cand.set(f.id, { f, i: i + 5 })); if (cand.size) break; }
    let best = null, bs = -1e9;
    for (const { f, i } of cand.values()) {
      const n = sinAcento(f.n).replace(/[^a-z0-9 ]/g, ' ');
      const todas = toks.every(t => n.includes(t.length > 4 ? t.slice(0, -1) : t)), empieza = n.trim().startsWith(toks[0] || '~');
      let sc = (todas ? 4 : 0) + (empieza ? 2 : 0) - i * 0.15 - n.length / 80 + (f.tb ? 0.2 : 0);
      const pr = PREF[toks[0]]; if (pr && pr.test(n)) sc += 2.5;
      if (EXTRAS.test(n) && !EXTRAS.test(sq) && !f.sup) sc -= 3;
      if (f.sup && todas) sc += 2.5;
      if ((f.receta_txt || f.receta || String(f.id).startsWith('u')) && n.startsWith(toks[0] || '~')) sc += 1.5;
      if (f.sup && f.tipo && sq.includes(f.tipo)) sc += 3;
      if (sc > bs) { bs = sc; best = f; }
    }
    buscarAlimento.ultimo = bs; return best;
  }
  // peso aproximado de una pieza pequeña
  const PIEZA = [[/almendra/, 1.2], [/nuez|nueces/, 5], [/\bmani\b|cacahuate/, 0.8], [/castana/, 4], [/uva/, 5], [/frutilla|fresa/, 12], [/aceituna/, 4], [/datil/, 7], [/pasa/, 0.5], [/galleta/, 6], [/cereza|guinda/, 6], [/tostada/, 10], [/oblea|hostia/, 3]];
  function gramosDe(C, f, e) {
    const un = C.unidadDe(f), pu = un ? un.g : (f.g || 100);
    if (e.unidad === 'u' && !un) { const pz = PIEZA.find(([re]) => re.test(sinAcento(f.n))); if (pz) return { g: Math.round(e.n * pz[1] * 10) / 10, modo: 'g' }; }
    if (e.unidad === 'g') return { g: e.n, modo: 'g' };
    if (e.unidad === 'med' && un && e.medNom && sinAcento(un.u).slice(0, 5) === sinAcento(e.medNom).slice(0, 5)) return { g: Math.round(e.n * un.g * 10) / 10, modo: 'u' };
    if ((e.unidad === 'med' || e.unidad === 'u') && un && /taza|vaso/.test(e.medNom || '') && /cafe|te |infusion|mate/.test(sinAcento(f.n) + ' ')) return { g: Math.round(e.n * un.g * 10) / 10, modo: 'u' };
    const esSup = f.sup || /suplement/i.test(f.c || '');
    if (un && esSup && (e.unidad === 'med' || e.unidad === 'u')) return { g: Math.round((e.n || 1) * un.g * 10) / 10, modo: 'u' };
    if (un && e.unidad === 'med' && /taza|vaso/.test(e.medNom || '') && f.k > 250 && (f.g || 100) < 60) return { g: Math.round(e.n * un.g * 10) / 10, modo: 'u' }; // polvo (gelatina, refresco): 1 taza = 1 porción preparada
    if (e.unidad === 'med' && un && f.sup) return { g: Math.round(e.n * un.g * 10) / 10, modo: 'u' };
    if (e.unidad === 'med') return { g: Math.round(e.n * e.med), modo: 'g' };
    if (e.n == null) return { g: pu, modo: un ? 'u' : 'g' };
    if (e.n > 20 && !un) return { g: e.n, modo: 'g' }; // «arroz 150» = gramos
    return { g: Math.round(e.n * pu * 10) / 10, modo: un ? 'u' : 'g' };
  }
  function leerDieta(texto, C, foods) {
    return partirComidas(texto).map(c => ({
      nombre: c.nombre,
      items: partirAlimentos(c.texto).map(p => {
        const e = leerAlimento(p); let f = buscarAlimento(C, foods, e.q); if (f && buscarAlimento.ultimo < 1.2) f = null;
        return f ? { texto: p, f, ...gramosDe(C, f, e), ...(e.alt ? { alt: e.alt } : {}) } : { texto: p, f: null, q: e.q, g: e.unidad === 'g' ? e.n : null };
      }).filter(x => x.f || x.q),
    })).filter(c => c.items.length);
  }

  // ----------------- RUTINAS -----------------
  const DIAS_SEM = 'lunes|martes|miercoles|jueves|viernes|sabado|domingo';
  const GRUPOS = /^(pierna|piernas|gluteo|gluteos|cuadriceps|femoral|femorales|isquios?|espalda|pecho|hombros?|brazos?|biceps|triceps|abdomen|abdominales|core|pantorrillas?|cardio|full ?body|cuerpo completo|tren superior|tren inferior|empuje|jalon|torso)\b/;
  function partirDias(texto) {
    const t = numerosEnTexto(sinAcento(texto).replace(/\bprimer(o)?\b/g, '1').replace(/\bsegundo\b/g, '2').replace(/\btercer(o)?\b/g, '3').replace(/\bcuarto\b/g, '4').replace(/\bquinto\b/g, '5').replace(/\bsexto\b/g, '6'));
    const re = new RegExp(`\\b(dia\\s*(\\d+)|${DIAS_SEM})\\b`, 'g'), marcas = []; let m;
    while ((m = re.exec(t))) marcas.push({ i: m.index, fin: m.index + m[0].length, nombre: m[2] ? 'Día ' + m[2] : m[1][0].toUpperCase() + m[1].slice(1) });
    if (!marcas.length) return [{ nombre: 'Día 1', texto: t }];
    return marcas.map((x, k) => ({ nombre: x.nombre, texto: t.slice(x.fin, k + 1 < marcas.length ? marcas[k + 1].i : t.length) })).filter(d => d.texto.trim().length > 2);
  }
  // «4 series de 12», «4 por 12», «4x12», «20 20 15 12», «20/20/15/12», «3 de 15»
  function leerSeriesDictadas(t) {
    let m = t.match(/(\d+)\s*(?:series?\s*)?(?:de|por|x)\s*(\d+)(?:\s*(?:a|-)\s*(\d+))?\s*(?:repeticiones|reps?)?/);
    if (m && +m[1] <= 10) return { series: Array(+m[1]).fill(m[3] ? `${m[2]}-${m[3]}` : m[2]), resto: t.replace(m[0], ' ') };
    m = t.match(/(\d+)\s*series?\b/); const m2 = t.match(/(\d+)\s*(?:repeticiones|reps?)\b/);
    if (m && m2) return { series: Array(Math.min(10, +m[1])).fill(m2[1]), resto: t.replace(m[0], ' ').replace(m2[0], ' ') };
    m = t.match(/(\d+)(?:\s*[\/,-]?\s*\d+){2,}/);
    if (m) return { series: m[0].split(/[^\d]+/).filter(Boolean).slice(0, 10), resto: t.replace(m[0], ' ') };
    return { series: [], resto: t };
  }
  function mejorEjercicio(nombre, lista) {
    const n = sinAcento(nombre).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); if (!n) return null;
    const tk = n.split(' ').filter(w => w.length > 2 && !/^(con|del|las|los|una|por)$/.test(w));
    let best = null, bs = 0;
    for (const e of lista) {
      const en = sinAcento(e);
      if (en === n) return e;
      let s = 0; for (const w of tk) if (en.includes(w.length > 5 ? w.slice(0, -1) : w)) s++;
      const sc = s / Math.max(tk.length, en.split(' ').length);
      if (sc > bs) { bs = sc; best = e; }
    }
    return bs >= 0.5 ? best : null;
  }
  const mayus = s => s.charAt(0).toUpperCase() + s.slice(1);
  function leerRutina(texto, lista) {
    return partirDias(texto).map(d => {
      let t = d.texto.replace(/^[\s:,.-]+/, ''), grupo = '';
      const dp = t.match(/^([a-z ]{3,30}?)\s*:/); if (dp) { grupo = dp[1].trim(); t = t.slice(dp[0].length); }
      else { const g = t.match(GRUPOS); if (g) { grupo = g[0]; t = t.slice(g[0].length); const y = t.match(/^\s*(y|e)\s+([a-z]+)\b/); if (y && GRUPOS.test(y[2])) { grupo += ' y ' + y[2]; t = t.slice(y[0].length); } } }
      const items = [];
      if (grupo) items.push({ tipo: 'grupo', nombre: mayus(grupo) });
      for (const parte of t.split(/\s*[,;.\n]\s*|\s+luego\s+|\s+despues\s+|\s+y\s+(?=[a-z]{4,})(?!\d)/).map(x => x.trim()).filter(x => x.length > 2)) {
        if (/^(calentamiento|cardio|caminadora|bicicleta|eliptica|trote)\b/.test(parte)) { items.push({ tipo: 'cardio', nombre: mayus(parte) }); continue; }
        if (GRUPOS.test(parte) && !/\d/.test(parte) && parte.split(' ').length <= 3) { items.push({ tipo: 'grupo', nombre: mayus(parte) }); continue; }
        const { series, resto } = leerSeriesDictadas(parte);
        const crudo = resto.replace(/\b(series?|repeticiones|reps?|de|con|hacer|haz|luego)\b\s*$/g, ' ').replace(/\s+/g, ' ').trim();
        if (!crudo) continue;
        const nombre = mejorEjercicio(crudo, lista) || mayus(crudo);
        items.push({ tipo: 'ej', nombre, series, detalle: '' });
      }
      return { nombre: d.nombre + (grupo ? '' : ''), items };
    }).filter(d => d.items.some(i => i.tipo !== 'grupo'));
  }
  // ---- medidas dictadas: «peso 56,7 cintura 65 cadera 92» -> una medida por línea
  const CLAVES_MED = /(estatura|talla|altura|peso|% ?graso|porcentaje (?:de )?grasa|grasa|cuello|pecho|torax|hombros?|cintura|abdomen|ombligo|gluteos?|cadera|isquios?\w*|cuadriceps|muslos?|pantorrillas?|gemelos?|antebrazos?|biceps|brazos?|munecas?)/g;
  function medidasATexto(t) {
    let x = sinAcento(numerosEnTexto(sinAcento(t)));
    x = x.replace(/(\d+)\s*(?:coma|punto|con)\s*(\d+)/g, '$1.$2').replace(/(\d),(\d)/g, '$1.$2');
    x = x.replace(/\b(?:por ciento|porciento)\b/g, '').replace(/porcentaje (?:de )?grasa/g, '% graso');
    x = x.replace(/\b(inspirado|inflado|forzado|contraido|relajado|y)\b/g, ' ');
    return x.replace(CLAVES_MED, '\n$1').replace(/[,;]/g, ' ');
  }
  // ---- etiqueta nutricional de un suplemento (texto leído de la foto)
  const MARCAS = ['optimum nutrition', 'gold standard', 'dymatize', 'muscletech', 'nutrex', 'bsn', 'universal', 'ultimate nutrition', 'bpi', 'mutant', 'ronnie coleman', 'myprotein', 'gnc', 'now foods', 'natures bounty', 'centrum', 'cellucor', 'rule 1', 'rule one', 'isopure', 'scitec', 'ena', 'star nutrition', 'gentech', 'birdman', 'muscle pharm', 'musclepharm', 'evlution', 'ghost', 'quest', 'nature made', 'kirkland', 'herbalife', 'redcon1', 'insane labz', 'animal', 'labrada', 'jym', 'kevin levrone', 'applied nutrition', 'olimp', 'prozis', 'body fortress', 'six star', 'pure protein', 'vital proteins', 'solgar', 'garden of life'];
  const TIPOS = [['proteina', /whey|protein|proteina|isolat|caseina|casein|gainer|ganador|mass/], ['creatina', /creatin/], ['vitamina', /vitamin|multivit|omega|magnesi|zinc|calcio|hierro|colagen|collagen|biotina|d3|b12|minerales?/], ['preentreno', /pre.?entreno|pre.?workout|cafeina|caffeine|beta.?alanin/], ['aminoacidos', /bcaa|glutamin|aminoac|eaa|l.?carnitin|carnitin/]];
  const UNIDAD_ET = /(scoops?|medidas?|cucharas?|cucharadas?|capsulas?|caps|softgels?|tabletas?|comprimidos?|sobres?|servicio)/;
  function numerosDe(L) { return (L.match(/\d+(?:[.,]\d+)?/g) || []).map(x => +x.replace(',', '.')); }
  function leerEtiqueta(txt) {
    const lineas = String(txt).split(/\n+/).map(l => l.trim()).filter(Boolean);
    const N = lineas.map(l => sinAcento(l).replace(/[|]/g, ' ')), todo = N.join(' ');
    const r = { tipo: 'otro', nombre: '', marca: '', g: 0, unidad: '', kcal: null, p: null, ch: null, f: null };
    for (const [t, re] of TIPOS) if (re.test(todo)) { r.tipo = t; break; }
    const mk = MARCAS.find(m => todo.includes(m)); if (mk) r.marca = mk.replace(/\b\w/g, c => c.toUpperCase());
    for (const L of N) {
      if (!r.g && /porci|serving|tamano|medida|scoop|servicio|dosis/.test(L)) {
        const m = L.match(/(\d+(?:[.,]\d+)?)\s*(g|gr|grs|gramos|ml)\b/); if (m) r.g = +m[1].replace(',', '.');
        const u = L.match(UNIDAD_ET); if (u) r.unidad = u[1].replace(/s$/, '').replace(/^caps$/, 'capsula').replace(/^cucharada$/, 'cuchara');
      }
      if (/saturad|trans|monoins|poliins|azucar|sugar|fibra|fiber|sodio|sodium|colesterol/.test(L)) continue;
      const nums = numerosDe(L.replace(/\d+(?:[.,]\d+)?\s*%/g, ' ')); if (!nums.length) continue;
      if (r.kcal == null && /calor|energ|kcal/.test(L)) {
        const k = L.match(/(\d+(?:[.,]\d+)?)\s*kcal/); r.kcal = k ? +k[1].replace(',', '.') : (/kj/.test(L) && !/kcal|calor/.test(L) ? Math.round(nums[0] / 4.184) : nums[0]);
      } else if (r.p == null && /prote/.test(L)) r.p = nums[0];
      else if (r.ch == null && /carboh|hidratos|carbs|glucidos/.test(L)) r.ch = nums[0];
      else if (r.f == null && /grasa|fat|lipid/.test(L)) r.f = nums[0];
    }
    if (r.tipo === 'creatina' && !r.g) { const m = todo.match(/(\d+(?:[.,]\d+)?)\s*g\b/); r.g = m ? +m[1].replace(',', '.') : 5; }
    // nombre: la línea con la palabra clave del tipo, o la primera línea con letras
    const nom = { proteina: 'Proteína whey', creatina: 'Creatina monohidratada', vitamina: 'Vitamina', preentreno: 'Pre-entreno', aminoacidos: 'Aminoácidos', otro: '' }[r.tipo];
    const lin = lineas.find((l, i) => /[a-z]{3}/i.test(l) && l.length <= 40 && TIPOS.some(([t, re]) => t === r.tipo && re.test(N[i])) && !/porci|serving|calor|prote.*\d/.test(N[i]));
    r.nombre = lin ? lin.replace(/[^\p{L}\p{N} %+.-]/gu, ' ').replace(/\s+/g, ' ').trim().toLowerCase().replace(/^\w/, c => c.toUpperCase()) : nom;
    if (r.tipo === 'proteina' && !r.unidad) r.unidad = 'scoop';
    if (r.tipo === 'creatina' && !r.unidad) r.unidad = 'medida';
    if (r.tipo === 'vitamina' && !r.unidad) r.unidad = 'capsula';
    return r;
  }
  // ---- cambios dictados sobre una dieta: «cambia el pollo por atún, arroz 150 gramos, quita el pan de la cena, agrega 2 huevos al desayuno»
  const V_CAMBIAR = /^(?:cambia(?:r|le)?|reemplaza(?:r)?|sustituye|en vez de)\s+(?:el |la |los |las |un |una )?(.+?)\s+(?:por|con)\s+(.+)$/;
  const V_QUITAR = /^(?:quita(?:r|le)?|saca(?:r)?|elimina(?:r)?|borra(?:r)?|sin)\s+(?:el |la |los |las |un |una )?(.+)$/;
  const V_AGREGAR = /^(?:agrega(?:r|le)?|añade|anade|aumenta|suma|pon(?:le|er)?|mete|incluye)\s+(.+)$/;
  const V_CANT = /^(?:sube|subir|baja|bajar|ajusta|deja|dejar|cambia)\s+(?:el |la |los |las )?(.+?)\s+(?:a|en)\s+(\d.*)$/;
  function leerCambios(texto) {
    const t = sinAcento(numerosEnTexto(sinAcento(texto).replace(/media manana/g, 'zzmmz').replace(/media tarde/g, 'zzmtz'))).replace(/zzmmz/g, 'media manana').replace(/zzmtz/g, 'media tarde').replace(/(\d),(\d)/g, '$1.$2');
    const frases = t.split(/[.;\n]+|\s*,\s*|\s+y\s+(?=(?:cambia|reemplaza|quita|saca|elimina|agrega|anade|pon|sube|baja)\b)/).map(x => x.trim().replace(/^y\s+/, '')).filter(Boolean);
    const ops = [];
    for (const f of frases) {
      let m;
      if ((m = f.match(V_CANT)) && /\d/.test(m[2]) && !/\bpor\b/.test(f)) ops.push({ op: 'cantidad', q: m[1], cant: m[2], txt: f });
      else if ((m = f.match(V_CAMBIAR))) ops.push({ op: 'cambiar', q: m[1], por: m[2], txt: f });
      else if ((m = f.match(V_QUITAR))) ops.push({ op: 'quitar', q: m[1], txt: f });
      else if ((m = f.match(V_AGREGAR))) {
        // «pon el arroz en 150 gramos» = cantidad; «pon 2 huevos al desayuno» = agregar
        const c2 = m[1].match(/^(?:el |la |los |las )?(.+?)\s+(?:a|en)\s+(\d+(?:\.\d+)?\s*(?:gramos?|gr?|ml|unidades?|rebanadas?)?)\s*$/);
        if (c2) ops.push({ op: 'cantidad', q: c2[1], cant: c2[2], txt: f });
        else for (const parte of m[1].split(/\s+y\s+/)) ops.push({ op: 'agregar', q: parte, txt: f });
      }
      else if (ops.length && ops[ops.length - 1].op === 'agregar') for (const parte of f.split(/\s+y\s+/)) ops.push({ op: 'agregar', q: parte, txt: f, sigue: true });
      else if (/\d/.test(f)) ops.push({ op: 'cantidad', q: f.replace(/\d+(?:\.\d+)?\s*(?:gramos?|grs?|g|ml|unidades?|rebanadas?|tazas?|cucharadas?)?/, ' ').trim(), cant: (f.match(/\d+(?:\.\d+)?\s*(?:gramos?|grs?|g|ml|unidades?|rebanadas?|tazas?|cucharadas?)?/) || [''])[0], txt: f });
      else ops.push({ op: '?', q: f, txt: f });
    }
    // la comida nombrada: «… de la cena», «… al desayuno»
    const COMIDA_RE = /\s+(?:de|de la|del|en|en el|en la|al|a la|para el|para la)\s+(desayuno|media manana|almuerzo|media tarde|merienda|cena|colacion(?: nocturna)?|pre entreno|post entreno|antes de dormir|comida \d)\s*$/;
    for (const o of ops) for (const k of ['q', 'por']) if (o[k]) { const m = o[k].match(COMIDA_RE); if (m) { o.comida = m[1]; o[k] = o[k].replace(COMIDA_RE, '').trim(); } }
    // «agrega proteína y creatina al post entreno»: la comida vale para todo el grupo
    for (let i = ops.length - 1; i > 0; i--) if (ops[i].op === 'agregar' && ops[i].comida && ops[i - 1].op === 'agregar' && !ops[i - 1].comida) ops[i - 1].comida = ops[i].comida;
    for (const o of ops) if (o.q) o.q = o.q.replace(/^(?:el|la|los|las|un|una|de)\s+/, '').trim();
    return ops;
  }
  const api = { leerCambios, gramosDe: (C, f, e) => gramosDe(C, f, e), medidasATexto, leerEtiqueta, buscarAlimento, singular, sinAcento, leerDieta, leerRutina, numerosEnTexto, partirComidas, leerAlimento };
  if (typeof module !== 'undefined') module.exports = api; else window.DICTADO = api;
})();
