/* Núcleo de cálculo e importación — Pacman.
   Funciona en el navegador (window.Core) y en node (module.exports). */
(function (root) {
  'use strict';

  // ---------- Medidas que se registran en cada evaluación ----------
  const MEDIDAS = [
    // [clave, etiqueta, unidad, grupo]
    ['peso', 'Peso', 'kg', 'base'],
    ['peso2', 'Peso 2.º (casa / ayunas)', 'kg', 'base'],
    ['est', 'Estatura', 'm', 'base'],
    ['grasa', '% graso', '%', 'base'],
    ['musculo', 'Masa muscular', 'kg', 'base'],
    ['visceral', 'Grasa visceral', 'nivel', 'base'],
    ['cuello', 'Cuello', 'cm', 'per'],
    ['hombro', 'Hombro', 'cm', 'per'],
    ['pecho', 'Pecho (normal)', 'cm', 'per'],
    ['pecho2', 'Pecho (inspirado)', 'cm', 'per'],
    ['cintura', 'Cintura', 'cm', 'per'],
    ['abdomen', 'Abdomen', 'cm', 'per'],
    ['gluteo', 'Glúteo', 'cm', 'per'],
    ['isquio', 'Isquiotibial', 'cm', 'per'],
    ['cuadriceps', 'Cuádriceps', 'cm', 'per'],
    ['pantorrilla', 'Pantorrilla', 'cm', 'per'],
    ['biceps', 'Bíceps (relajado)', 'cm', 'per'],
    ['biceps2', 'Bíceps (forzado)', 'cm', 'per'],
    ['antebrazo', 'Antebrazo', 'cm', 'per'],
    ['muneca', 'Muñeca', 'cm', 'per'],
    ['pl_tri', 'Tríceps', 'mm', 'pl'],
    ['pl_sub', 'Subescapular', 'mm', 'pl'],
    ['pl_sup', 'Suprailíaco', 'mm', 'pl'],
    ['pl_abd', 'Abdominal', 'mm', 'pl'],
    ['pl_mus', 'Muslo', 'mm', 'pl'],
    ['pl_pec', 'Pectoral', 'mm', 'pl'],
  ];

  // Factores de actividad (de tu sistema original)
  const ACTIVIDAD = [
    [1.0, 'Sedentario'],
    [1.2, 'Muy ligera (trabajo de escritorio)'],
    [1.4, 'Ligera (camina, trabajo ligero)'],
    [1.6, 'Moderada (trabajo ligero y entrena en gimnasio)'],
    [1.8, 'Alta (trabajo físico y entrenamiento)'],
    [2.0, 'Extrema (trabajo físico y entrenamiento muy intenso)'],
  ];
  // Proteína g/kg (de tu sistema original)
  const PROTEINA = [
    [1.2, 'Actividad cardiovascular'],
    [1.6, 'Entrenamiento ligero con pesas'],
    [1.8, 'Cardio y pesas'],
    [2.0, 'Dieta antes de competencia'],
    [2.2, 'Hipertrofia (fisicoculturismo)'],
  ];
  const OBJETIVOS = {
    bajar: ['Bajar grasa', -15],
    mantener: ['Mantener', 0],
    subir: ['Subir masa muscular', 10],
  };

  const num = v => {
    if (v === null || v === undefined || v === '') return null;
    if (typeof v === 'number') return isFinite(v) ? v : null;
    const m = String(v).replace(',', '.').match(/-?\d+(?:\.\d+)?/);
    return m ? parseFloat(m[0]) : null;
  };
  const r1 = x => (x == null || !isFinite(x)) ? null : Math.round(x * 10) / 10;
  const r0 = x => (x == null || !isFinite(x)) ? null : Math.round(x);

  // Estatura en metros (acepta 163.5 o 1.635)
  const metros = h => { h = num(h); if (h == null) return null; return h > 3 ? h / 100 : h; };

  function edadEn(fnac, fecha) {
    if (!fnac) return null;
    const a = new Date(fnac + 'T12:00:00'), b = new Date((fecha || hoy()) + 'T12:00:00');
    let e = b.getFullYear() - a.getFullYear();
    const m = b.getMonth() - a.getMonth();
    if (m < 0 || (m === 0 && b.getDate() < a.getDate())) e--;
    return isFinite(e) && e >= 0 && e <= 110 ? e : null; // fecha futura o mal escrita: sin edad (no «NaN» ni negativa)
  }
  function hoy() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  // Jackson-Pollock 3 pliegues + Siri
  function jp3(sexo, ev, edad) {
    const H = sexo === 'H';
    const k = H ? ['pl_pec', 'pl_abd', 'pl_mus'] : ['pl_tri', 'pl_sup', 'pl_mus'];
    const v = k.map(x => num(ev[x]));
    if (v.some(x => x == null) || edad == null) return null;
    const S = v[0] + v[1] + v[2];
    const D = H ? 1.10938 - 0.0008267 * S + 0.0000016 * S * S - 0.0002574 * edad
                : 1.0994921 - 0.0009929 * S + 0.0000023 * S * S - 0.0001392 * edad;
    return 495 / D - 450;
  }
  // Método Marina de EE.UU. (perímetros, en cm)
  function navy(sexo, ev, estM) {
    const cu = num(ev.cuello), h = estM ? estM * 100 : null;
    if (!cu || !h) return null;
    if (sexo === 'H') {
      const ab = num(ev.abdomen) || num(ev.cintura);
      if (!ab || ab <= cu) return null;
      return 495 / (1.0324 - 0.19077 * Math.log10(ab - cu) + 0.15456 * Math.log10(h)) - 450;
    }
    const ci = num(ev.cintura), gl = num(ev.gluteo);
    if (!ci || !gl || ci + gl <= cu) return null; // datos mal anotados: evita un % graso "NaN"
    return 495 / (1.29579 - 0.35004 * Math.log10(ci + gl - cu) + 0.22100 * Math.log10(h)) - 450;
  }

  /* Calcula todo el tablero a partir del cliente y una evaluación */
  function calcular(cli, ev) {
    cli = cli || {}; ev = ev || {};
    const sexo = cli.sexo === 'H' ? 'H' : 'M';
    const peso = num(ev.peso), est = metros(ev.est || cli.est);
    const edad = edadEn(cli.fnac, ev.fecha) ?? num(cli.edad);
    const o = { sexo, peso, est, edad, avisos: [] };
    o.bmi = peso && est ? peso / (est * est) : null;
    o.grasaJP = jp3(sexo, ev, edad);
    o.grasaNavy = navy(sexo, ev, est);
    if (num(ev.grasa) != null) { o.grasa = num(ev.grasa); o.fuenteGrasa = 'medido'; }
    else if (o.grasaJP != null) { o.grasa = o.grasaJP; o.fuenteGrasa = 'pliegues (Jackson-Pollock)'; }
    else if (o.grasaNavy != null) { o.grasa = o.grasaNavy; o.fuenteGrasa = 'perímetros (Marina EE.UU.)'; }
    else { o.grasa = null; o.fuenteGrasa = ''; }
    if (o.grasa != null && o.fuenteGrasa !== 'medido' && (o.grasa < 3 || o.grasa > 60)) o.avisos.push(`El % graso calculado (${Math.round(o.grasa)} %) sale fuera de lo normal: revisa los pliegues o perímetros anotados.`);
    if (peso && o.grasa != null) {
      o.masaGrasa = peso * o.grasa / 100;
      o.magra = peso - o.masaGrasa;
      o.metaGrasa = num(cli.metaGrasa) ?? (sexo === 'H' ? 15 : 24);
      o.pesoMeta = o.metaGrasa > 0 && o.metaGrasa < 70 ? o.magra / (1 - o.metaGrasa / 100) : null;
      if (o.pesoMeta == null) o.avisos.push('La meta de % graso no es válida: anota un número entre 5 y 50.');
    }
    o.icc = num(ev.cintura) && num(ev.gluteo) ? num(ev.cintura) / num(ev.gluteo) : null;
    o.ice = num(ev.cintura) && est ? num(ev.cintura) / (est * 100) : null;

    // Metabolismo basal
    o.bmrs = {};
    if (peso && est && edad != null) {
      o.bmrs.iom = sexo === 'H' ? 293 - 3.8 * edad + 456.4 * est + 10.12 * peso
                                : 247 - 2.67 * edad + 401.5 * est + 8.6 * peso;
      o.bmrs.mifflin = 10 * peso + 6.25 * est * 100 - 5 * edad + (sexo === 'H' ? 5 : -161);
    }
    if (o.magra) o.bmrs.katch = 370 + 21.6 * o.magra;
    o.formula = o.bmrs[cli.formula] != null ? cli.formula : (o.bmrs.iom != null ? 'iom' : (o.bmrs.katch != null ? 'katch' : null));
    o.bmr = o.formula ? o.bmrs[o.formula] : null;
    o.factor = num(cli.factor) || 1.2;
    o.tdee = o.bmr ? o.bmr * o.factor : null;
    o.objetivo = OBJETIVOS[cli.objetivo] ? cli.objetivo : 'mantener';
    o.ajuste = num(cli.ajuste) ?? OBJETIVOS[o.objetivo][1];
    o.get = o.tdee ? o.tdee * (1 + o.ajuste / 100) : null;
    o.protKg = num(cli.protKg) || 1.6;
    o.comidas = num(cli.comidas) || 5;
    o.grasaKcalPct = num(cli.grasaKcal) || 25;
    if (o.get && peso) {
      o.protG = o.protKg * peso;
      o.fatG = o.get * o.grasaKcalPct / 100 / 9;
      o.chG = Math.max(0, (o.get - o.protG * 4 - o.fatG * 9) / 4);
      o.kcalComida = o.get / o.comidas;
      o.protComida = o.protG / o.comidas;
      o.agua = peso * 0.035;
      if (o.get < o.bmr) o.avisos.push('Las calorías objetivo quedan por debajo del metabolismo basal. Revisa el % de ajuste.');
      if (o.chG < 50) o.avisos.push('Quedan menos de 50 g de carbohidratos al día con esta proteína y grasa.');
    }
    if (o.grasa != null && o.metaGrasa != null && ((sexo === 'M' && o.metaGrasa < 18) || (sexo === 'H' && o.metaGrasa < 8)))
      o.avisos.push('La meta de % graso está por debajo del rango saludable habitual.');
    return o;
  }

  function bmiTexto(b) {
    if (b == null) return '';
    if (b < 18.5) return 'Bajo peso';
    if (b < 25) return 'Normal';
    if (b < 30) return 'Sobrepeso';
    if (b < 35) return 'Obesidad I';
    if (b < 40) return 'Obesidad II';
    return 'Obesidad III';
  }

  // ---------- Alimentos ----------
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' ').trim();

  function buscar(foods, q, max) {
    const t = norm(q).split(' ').filter(Boolean);
    if (!t.length) return [];
    const out = [];
    for (const f of foods) {
      if (f.oculto) continue;
      const n = f._n || (f._n = norm(f.n));
      let ok = true, sc = 0;
      for (const w of t) {
        const i = n.indexOf(w);
        if (i < 0) { ok = false; break; }
        sc += i === 0 ? 3 : (n[i - 1] === ' ' ? 2 : 1);
      }
      if (ok) out.push([sc - n.length / 100 + (f.c === 'Recetas' || f.receta ? 0.5 : 0) + (f.tb ? 0.3 : 0) + (/frit/.test(n) && !/frit/.test(t.join(' ')) ? -0.6 : 0) + (/(^| )1 [a-z]/.test(n) ? 0.8 : 0), f]);
    }
    return out.sort((a, b) => b[0] - a[0]).slice(0, max || 12).map(x => x[1]);
  }

  // "pollo a la plancha 150 gr" / "2 pan integral" / "pan integral"
  function leerEntrada(txt) {
    let s = String(txt || '').trim();
    let n = null, unidad = null;
    const re = /(\d+(?:[.,]\d+)?)\s*(gramos|grs|gr|g|ml|cc)?\b/i;
    const m = s.match(re);
    if (m) {
      n = parseFloat(m[1].replace(',', '.'));
      unidad = m[2] ? 'g' : (n <= 10 ? 'u' : 'g');
      s = (s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length)).replace(/\s+/g, ' ').trim();
    }
    return { q: s, n, unidad };
  }

  // ---------- Unidades (rebanadas, unidades, cucharas…) ----------
  const SING = { rebanadas: 'rebanada', unidades: 'unidad', unid: 'unidad', vasos: 'vaso', tazas: 'taza', cucharas: 'cuchara', cucharillas: 'cucharilla', cucharadas: 'cucharada', rodajas: 'rodaja', porciones: 'porción', porcion: 'porción', racion: 'ración', raciones: 'ración', latas: 'lata', scoops: 'scoop', medidas: 'medida', capsulas: 'cápsula', capsula: 'cápsula', tajadas: 'tajada', filetes: 'filete', presas: 'presa', panes: 'pan' };
  const UNI_RE = /(\d+(?:[.,]\d+)?|media|1\/2)\s*(rebanadas?|unidad(?:es)?|unid|vasos?|tazas?|cucharas?|cucharillas?|cucharadas?|rodajas?|porcion(?:es)?|racion(?:es)?|panero|latas?|scoops?|medidas?|capsulas?|tajadas?|filetes?|presas?)\b/;
  const UNI_DICT = [[/^huevo|huevo entero|huevo de gallina/, 'unidad', 55], [/^clara de huevo/, 'clara', 33], [/manzana/, 'unidad', 150], [/platano|banana|guineo/, 'unidad', 120], [/naranja/, 'unidad', 180], [/mandarina/, 'unidad', 80], [/^pera\b/, 'unidad', 160], [/durazno/, 'unidad', 130], [/kiwi/, 'unidad', 75], [/^tomate/, 'unidad', 100], [/palta/, 'unidad', 170], [/marraqueta/, 'unidad', 70], [/^pan /, 'unidad', 60], [/galleta/, 'unidad', 6], [/^papa\b/, 'unidad', 150], [/camote/, 'unidad', 150]];
  function unidadDe(f) {
    if (!f) return null;
    if (f.u) return { u: f.u, g: f.g || 1 };
    const n = norm(f.n);
    if (/^huevo|huevo entero/.test(n)) return { u: 'unidad', g: 55 };
    const m = n.match(UNI_RE);
    if (m) { const k = /media|1\/2/.test(m[1]) ? 0.5 : (parseFloat(m[1].replace(',', '.')) || 1); return { u: SING[m[2]] || m[2], g: Math.round((f.g || 100) / k * 10) / 10 }; }
    for (const [re, u, g] of UNI_DICT) if (re.test(n)) return { u, g };
    return null;
  }
  function plural(u, x) {
    if (Math.abs(x - 1) < 0.01 || x < 1) return u;
    if (/[aeiouáéó]$/.test(u)) return u + 's';
    if (u === 'porción') return 'porciones';
    if (u === 'ración') return 'raciones';
    if (/[lnrdj]$/.test(u)) return u + 'es';
    return u + 's';
  }
  const numTxt = x => String(Math.round(x * 10) / 10).replace('.', ',').replace(/^0,5$/, '½').replace(/,5$/, ' ½');
  // nombre limpio para el cliente: "pan Molde Integral(1 Rebanada)" -> "pan molde integral"
  function nombreLimpio(n) {
    let s = String(n || '').replace(UNI_RE, ' ').replace(/\(\s*[\d.,]*\s*\)/g, '').replace(/\(\s*\)/g, '')
      .replace(/\s*\(\s*(\d|aprox)[^)]*\)/gi, '').replace(/\d+\s*(gr|g|ml)\b\.?/gi, '').replace(/\baprox\.?/gi, '').replace(/[.*"]+/g, ' ').replace(/\s+/g, ' ').trim();
    s = s.replace(/[(\-]+$/, '').trim();
    return s ? s.charAt(0).toLowerCase() + s.slice(1).toLowerCase() : String(n || '');
  }
  // ---------- Crudo / cocido ----------
  // f = peso cocido / peso crudo. base = si los valores de la tabla son del alimento crudo o ya cocido
  // (la Tabla Boliviana trae ambos: ej. pechuga de pollo cocida 213 kcal; arroz crudo 353 kcal).
  function coccion(f) {
    if (!f || f.receta) return null;
    const n = norm(f.n), c = norm(f.c), k = +f.k || 0, p = +f.p || 0;
    if (/huevo|clara|yema|charque|deshidrat|polvo|tostad|embutid|salchich|jamon|chorizo|teflon|frit|guisad|al jugo|lata|enlatad|ahumad|van camps|preparad|ensalada|sopa|caldo|pure|tostad|pan |galleta|harina|hojuela|cereal|instantane|insuflad|con leche|aji de|relleno|albondiga|montado|chuleta|naranja/.test(n)) return null;
    const dice = /cocid|hervid|plancha|asad|horno|sancoch|a la /.test(n);
    let t = null;
    if (/pescad|trucha|pejerrey|ispi|mauri|sabalo|surubi|pacu|salmon|merluza|tilapia|bacalao/.test(n)) t = { tipo: 'carne', f: 0.8 };
    else if (/pollo|pechuga|gallina|pavo|carne|\bres\b|bife|lomo|cerdo|chancho|cordero|llama|conejo|higado|molida|filete|costilla|pato|cuy/.test(n) || /^(carnes|aves)$/.test(c)) t = { tipo: 'carne', f: 0.75 };
    else if (/arroz/.test(n)) t = { tipo: 'cereal', f: 2.8 };
    else if (/fideo|tallarin|pasta|spaghet|macarron|coditos/.test(n)) t = { tipo: 'cereal', f: 2.3 };
    else if (/quinua|amaranto|trigo|cebada|mote|kanahua|canahua/.test(n)) t = { tipo: 'cereal', f: 2.6 };
    else if (/lenteja|frejol|frijol|poroto|garbanzo|haba seca|arveja seca|tarwi|tarhui/.test(n)) t = { tipo: 'legumbre', f: 2.5 };
    else if (c === 'vegetales') return { tipo: 'verdura', f: 1, def: 'crudo', base: 'crudo' };
    if (!t || k <= 1) return null;
    // ¿los valores son de crudo o de cocido? se decide por la energía (más fiable que el nombre)
    if (t.tipo === 'carne') t.base = (/crud/.test(n) ? 'crudo' : (dice || k >= 185 || p >= 24 || /pechuga|pierna/.test(n)) ? 'cocido' : 'crudo');
    else t.base = k >= 250 ? 'crudo' : 'cocido';
    t.def = 'cocido';
    return t;
  }
  // gramos de alimento crudo equivalentes a lo que se sirve
  function gramosCrudos(it, f) {
    const cc = coccion(f || it); if (!cc) return +it.g || 0;
    return (it.estado || cc.def) === 'cocido' ? (+it.g || 0) / cc.f : (+it.g || 0);
  }
  // gramos que se usan para calcular los nutrientes (en la misma forma que la tabla: cruda o cocida)
  function gramosBase(it, f) {
    const cc = coccion(f || it), g = +it.g || 0; if (!cc || cc.f === 1) return g;
    const e = it.estado || cc.def; if (e === cc.base) return g;
    return e === 'cocido' ? g / cc.f : g * cc.f;
  }
  // cantidad legible: "33 g" o "2 cápsulas\"
  function cantidad(it, f) {
    f = f || it; const u = f.u || it.u, gu = f.u ? f.g : it.gu;
    if (u && gu) { const x = (+it.g || 0) / gu, r = Math.round(x * 10) / 10; return String(r).replace('.', ',') + ' ' + (/s$/.test(u) ? u : plural(u, r)); }
    return Math.round(+it.g || 0) + ' g';
  }
  function nutri(f, g) {
    const k = (num(g) || 0) / 100;
    return { kcal: f.k * k, p: f.p * k, ch: f.ch * k, f: f.f * k, ca: (f.ca || 0) * k, vc: (f.vc || 0) * k };
  }
  function sumar(lista) {
    const t = { kcal: 0, p: 0, ch: 0, f: 0, ca: 0, vc: 0, g: 0 };
    for (const x of lista) for (const k in t) t[k] += x[k] || 0;
    return t;
  }

  // ---------- Importación de Excel ----------
  function fechaISO(v) {
    if (v == null || v === '') return null;
    let d = null;
    if (v instanceof Date) d = v;
    else if (typeof v === 'number' && v > 20000 && v < 80000) d = new Date(Math.round((v - 25569) * 86400000));
    else if (typeof v === 'string') {
      const m = v.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/);
      if (m) { const y = +m[3] < 100 ? 2000 + +m[3] : +m[3]; d = new Date(Date.UTC(y, +m[2] - 1, +m[1])); }
      else if (/^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 10);
    }
    if (!d || isNaN(d)) return null;
    // los Date de SheetJS vienen a medianoche local; usar UTC+12h evita corrimientos
    const x = new Date(d.getTime() + 12 * 3600000);
    return x.getUTCFullYear() + '-' + String(x.getUTCMonth() + 1).padStart(2, '0') + '-' + String(x.getUTCDate()).padStart(2, '0');
  }

  // dos números en una celda: "65,6/65" → [65.6, 65]
  function dosValores(v) {
    if (v == null || v === '') return [null, null];
    if (typeof v === 'number') return [v, null];
    const m = String(v).replace(/(\d),(\d)/g, '$1.$2').match(/\d+(?:\.\d+)?/g);
    if (!m) return [null, null];
    return [parseFloat(m[0]), m[1] != null ? parseFloat(m[1]) : null];
  }

  const ETIQ = [
    [/^estatura|^talla/, 'est'], [/^peso/, 'peso'], [/graso|grasa/, 'grasa'], [/^bmi|^imc/, '_bmi'],
    [/^cuello/, 'cuello'], [/^pecto|^pecho|^torax/, 'pecho'], [/^hombro/, 'hombro'], [/^cintura/, 'cintura'],
    [/^abdom/, 'abdomen'], [/^glut|^cadera/, 'gluteo'], [/^isquio/, 'isquio'], [/^cuadri/, 'cuadriceps'],
    [/^pantorr/, 'pantorrilla'], [/^bicep/, 'biceps'], [/^antebr/, 'antebrazo'], [/^muneca|^muñeca/, 'muneca'],
    [/^musc/, 'musculo'], [/^visc/, 'visceral'],
  ];
  const PARES = { peso: 'peso2', pecho: 'pecho2', biceps: 'biceps2' };

  /* Formato "Gabi": etiquetas en una columna y una evaluación por columna, en bloques que empiezan con "inicio" o "Fecha" */
  function leerFormatoColumnas(filas) {
    let nombre = '';
    const evs = [];
    for (let r = 0; r < filas.length; r++) {
      const fila = filas[r] || [];
      const li = fila.findIndex(c => c != null && String(c).trim() !== '');
      if (li < 0) continue;
      const lab = norm(fila[li]);
      if (lab.startsWith('nombre')) {
        const v = fila.slice(li + 1).find(c => c != null && String(c).trim() !== '');
        if (v) nombre = String(v).trim();
        continue;
      }
      if (lab === 'inicio' || lab === 'fecha' || lab === 'fechas') {
        const cols = [];
        for (let c = li + 1; c < fila.length; c++) { const f = fechaISO(fila[c]); if (f) cols.push([c, { fecha: f }]); }
        if (!cols.length) continue;
        let k = r + 1;
        for (; k < filas.length; k++) {
          const fk = filas[k] || [];
          const lab2raw = fk[li];
          if (lab2raw == null || String(lab2raw).trim() === '') {
            // bloque termina en la primera fila sin etiqueta y sin datos
            if (!fk.some(c => c != null && String(c).trim() !== '')) break;
            continue;
          }
          const lab2 = norm(lab2raw);
          if (lab2 === 'inicio' || lab2 === 'fecha' || lab2.startsWith('nombre')) break;
          const hit = ETIQ.find(([re]) => re.test(lab2));
          for (const [c, ev] of cols) {
            const v = fk[c];
            if (v == null || String(v).trim() === '' || String(v).trim() === '/') continue;
            if (!hit) { ev.nota = ((ev.nota ? ev.nota + '; ' : '') + String(lab2raw).trim() + ': ' + String(v).trim()); continue; }
            const key = hit[1];
            if (key === '_bmi') continue;
            const [a, b] = dosValores(v);
            if (a == null) continue;
            ev[key] = key === 'est' ? metros(a) : a;
            if (b != null && PARES[key]) ev[PARES[key]] = b;
            if (typeof v === 'string' && /[a-z]/i.test(v.replace(/c\b/i, '')) && key === 'peso') ev.nota = ((ev.nota ? ev.nota + '; ' : '') + 'peso anotado: ' + v.trim());
          }
        }
        for (const [, ev] of cols) if (Object.keys(ev).length > 1) evs.push(ev);
        r = k - 1;
      }
    }
    // la estatura se arrastra si una evaluación no la tiene
    evs.sort((a, b) => a.fecha < b.fecha ? -1 : 1);
    let ult = null;
    for (const e of evs) { if (e.est) ult = e.est; else if (ult) e.est = ult; }
    return { nombre, evaluaciones: evs };
  }

  /* Formato del sistema 2012 (hoja "Evaluaciónes": una fila por cliente) */
  function leerFormatoFilas(filas) {
    let hr = -1, H = {};
    for (let r = 0; r < Math.min(filas.length, 40); r++) {
      const f = filas[r] || [];
      const i = f.findIndex(c => norm(c) === 'nombre');
      if (i >= 0) { hr = r; f.forEach((c, j) => { if (c != null) H[norm(c)] = j; }); break; }
    }
    if (hr < 0) return null;
    const col = re => { for (const k in H) if (re.test(k)) return H[k]; return -1; };
    const C = {
      nombre: col(/^nombre$/), fecha: col(/^fecha de evalu/), fnac: col(/nacimiento/), est: col(/^estatura/),
      peso: col(/^peso$/), ia: col(/^ia$/), grasa: col(/graso/), comidas: col(/comidas/), prot: col(/gr kg/),
      sexo: col(/h 293/), ajuste: col(/^o$|^\s*o\s*$/),
    };
    const out = [];
    for (let r = hr + 1; r < filas.length; r++) {
      const f = filas[r] || [];
      const nombre = f[C.nombre];
      if (!nombre || !String(nombre).trim()) continue;
      const g = j => j >= 0 ? f[j] : null;
      const sexoV = num(g(C.sexo));
      const cli = {
        nombre: String(nombre).trim(),
        fnac: fechaISO(g(C.fnac)),
        sexo: sexoV === 293 ? 'H' : (sexoV === 247 ? 'M' : ''),
        factor: num(g(C.ia)),
        comidas: num(g(C.comidas)),
        protKg: num(g(C.prot)),
        ajuste: num(g(C.ajuste)) != null ? num(g(C.ajuste)) * 100 : null,
      };
      const ev = { fecha: fechaISO(g(C.fecha)), peso: num(g(C.peso)), est: metros(g(C.est)), grasa: num(g(C.grasa)) };
      out.push({ cliente: cli, evaluacion: ev.fecha && ev.peso ? ev : null });
    }
    return out;
  }

  // ---------- Rutinas ----------
  // "20/20/15/12" -> ['20','20','15','12'] ; "4x15" -> ['15','15','15','15']
  function leerSeries(t) {
    t = String(t ?? '').trim(); if (!t) return [];
    const m = t.match(/^(\d+)\s*[x×]\s*(\d+(?:\s*-\s*\d+)?)$/i);
    if (m) return Array(Math.min(12, +m[1])).fill(m[2].replace(/\s/g, ''));
    return t.split(/[\/,;\s]+/).filter(Boolean).slice(0, 12);
  }
  const textoSeries = s => (s || []).filter(x => x !== '' && x != null).join('/');
  // tu formato de Excel: "# Maq / Detalles / Serie 1 (Rep. Peso) ... Serie 8", días "Dia 1", grupos, circuitos y notas
  function leerRutinaExcel(filas) {
    let hr = -1, colS = [];
    for (let r = 0; r < Math.min(filas.length, 30); r++) {
      const f = filas[r] || [];
      if (f.some(c => /serie\s*1/i.test(String(c ?? '')))) { hr = r; f.forEach((c, j) => { if (/serie\s*\d/i.test(String(c ?? ''))) colS.push(j); }); break; }
    }
    if (hr < 0) return null;
    const celda = (lab, despl = 1) => { for (let r = 0; r < hr; r++) { const f = filas[r] || []; for (let j = 0; j < f.length; j++) if (norm(f[j]).startsWith(lab)) { for (let k = j + despl; k < f.length; k++) if (f[k] != null && String(f[k]).trim() !== '') return f[k]; } } return null; };
    const rut = { cliente: String(celda('nombre cliente') ?? '').trim(), objetivo: String(celda('objetivo') ?? '').trim(), inicio: fechaISO(celda('inicio rutina')), duracion: num(celda('duracion')), precauciones: String(celda('precaucion') ?? '').trim(), dias: [], notas: '' };
    let dia = null;
    const nuevoDia = (n, auto) => { dia = { nombre: n, items: [] }; if (auto) dia._auto = true; rut.dias.push(dia); };
    for (let r = hr + 1; r < filas.length; r++) {
      const f = filas[r] || [], a = f[0] != null ? String(f[0]).trim() : '';
      const resto = f.slice(1).filter(c => c != null && String(c).trim() !== '');
      if (!a && !resto.length) continue;
      if (/^calentamiento/i.test(a)) { if (!dia) nuevoDia('Día 1', true); dia.items.push({ tipo: 'cardio', nombre: ('Calentamiento ' + (f[1] != null ? String(f[1]) : '')).trim() }); continue; }
      const md = a.match(/^d[ií]a\s*(.+)$/i);
      if (md && !resto.length) { if (dia && dia._auto) { dia.nombre = 'Día ' + md[1].trim(); delete dia._auto; } else nuevoDia('Día ' + md[1].trim()); continue; }
      if (!dia) nuevoDia('Día 1', true);
      const vacio = v => v == null || String(v).trim() === '';
      // aclaraciones escritas en cualquier celda de series/pesos o al final de la fila: «(se puede aumentar peso)», «biserie con…»
      const textos = f.slice(3).filter(v => !vacio(v) && isNaN(+String(v).replace(',', '.'))).map(v => String(v).trim());
      const series = colS.map(j => f[j]).filter(v => !vacio(v) && !isNaN(+String(v).replace(',', '.'))).map(v => String(v).trim());
      const pesos = colS.map(j => f[j + 1]).filter(v => !vacio(v) && !isNaN(+String(v).replace(',', '.'))).map(String);
      const extra = [f[1], f[2]].filter(v => !vacio(v)).map(v => String(v).trim());
      const notaSuelta = textos[0];
      if (series.length) {
        dia.items.push({ tipo: 'ej', nombre: a.replace(/^\d+\s*\.\s*/, ''), detalle: extra.join(' · '), series, pesos, ...(textos.length ? { indic: [...new Set(textos)].join(' · ') } : {}) });
      } else if (/^\d+\s*\./.test(a) || extra.length || notaSuelta) {
        // ejercicio de circuito o con indicación escrita
        const nota = [...new Set(textos)].join(' · ');
        dia.items.push({ tipo: 'ej', nombre: a.replace(/^\d+\s*\.\s*/, ''), detalle: extra.join(' · '), series: [], indic: nota ? String(nota).trim() : '' });
      } else if (a.length > 28 || /min|tiempo|timpo|estiramiento|realizar/i.test(a)) {
        dia.items.push({ tipo: /caminata|caminadora|trotadora|eliptica|bicicleta|cardio/i.test(a) ? 'cardio' : 'nota', nombre: a });
      } else {
        dia.items.push({ tipo: 'grupo', nombre: a.charAt(0).toUpperCase() + a.slice(1) });
      }
    }
    // notas finales del último día (estiramientos) pasan a notas generales
    const ult = rut.dias[rut.dias.length - 1];
    while (ult && ult.items.length && ult.items[ult.items.length - 1].tipo === 'nota' && /estiramiento|realizar/i.test(ult.items[ult.items.length - 1].nombre)) rut.notas = (ult.items.pop().nombre + '\n' + rut.notas).trim();
    rut.dias.forEach(d => delete d._auto);
    return rut.dias.length ? rut : null;
  }

  const Core = { MEDIDAS, ACTIVIDAD, PROTEINA, OBJETIVOS, num, r0, r1, metros, edadEn, hoy, calcular, bmiTexto,
    norm, buscar, leerEntrada, nutri, cantidad, unidadDe, plural, numTxt, nombreLimpio, coccion, gramosCrudos, gramosBase, leerSeries, textoSeries, leerRutinaExcel, sumar, fechaISO, dosValores, leerFormatoColumnas, leerFormatoFilas };
  if (typeof module !== 'undefined' && module.exports) module.exports = Core; else root.Core = Core;
})(typeof window !== 'undefined' ? window : globalThis);
