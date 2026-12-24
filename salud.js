/* Pacman — Salud: entiende lo que dictas o escribes y avisa en dietas y rutinas.
   No diagnostica: son avisos generales para que el profesional decida. */
(function () {
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9ñ ]+/g, ' ').replace(/\s+/g, ' ').trim();

  // condiciones generales
  const COND = [
    ['cardiaco', 'Problema cardíaco', /corazon|cardi|infart|arritmia|taquicard|marcapaso|bypass|soplo|angina|valvula/],
    ['presion', 'Presión alta', /presion alta|hipertens|presion arterial alta|sube la presion|toma .*presion/],
    ['diabetes', 'Diabetes', /diabet|insulina|glucosa alta|azucar alta|azucar en la sangre|prediabet|resistencia a la insulina|glicemia alta/],
    ['cancer', 'Cáncer / tratamiento', /cancer|tumor|quimio|radioterap|oncolog|leucemia|linfoma|metastasis/],
    ['pulmonar', 'Problema pulmonar', /asma|pulmon|epoc|bronqu|enfisema|fibrosis|le falta el aire|se ahoga|insuficiencia respiratoria/],
    ['renal', 'Problema renal', /rinon|renal|nefr|dialisis|calculos? (renal|en el rinon)|insuficiencia renal/],
    ['tiroides', 'Tiroides', /tiroid|levotiroxina/],
    ['embarazo', 'Embarazo / posparto', /embaraz|gestacion|posparto|postparto|lactancia|esta dando de lactar|dio a luz|cesarea|semanas de gestacion/],
    ['hernia', 'Hernia', /hernia(?! discal)/],
    ['osteoporosis', 'Osteoporosis', /osteopor|osteopen/],
    ['colesterol', 'Colesterol / hígado graso', /colesterol|triglicerid|higado graso|dislipidem/],
    ['gastritis', 'Gastritis / reflujo', /gastritis|reflujo|ulcera|colon irritable|acidez/],
    ['anemia', 'Anemia', /anemia|hierro bajo|hemoglobina baja/],
    ['epilepsia', 'Epilepsia / convulsiones', /epilep|convulsi/],
    ['tca', 'Trastorno alimentario', /anorexia|bulimia|atracon|trastorno alimentari|vomita despues de comer/],
    ['meds', 'Toma medicamentos', /medicament|pastilla|metformina|losartan|enalapril|anticoagul|warfarina|corticoide|prednison|antidepresiv/],
  ];
  // lesiones por zona
  const ZONAS = [
    ['tobillo', 'Pie / tobillo', /\b(pie|pies|tobillo|tobillos|talon|planta|empeine|dedo del pie|aquiles|metatars)/],
    ['rodilla', 'Rodilla', /rodilla|menisco|ligamento cruzado|rotula|patela/],
    ['cadera', 'Cadera', /cadera|ingle/],
    ['lumbar', 'Espalda baja', /espalda baja|lumbar|lumbago|lumbalgia|ciatic|hernia discal|disco|columna|espalda/],
    ['cervical', 'Cuello', /cuello|cervical/],
    ['hombro', 'Hombro', /hombro|manguito|clavicula/],
    ['codo', 'Codo', /codo|epicondil/],
    ['muneca', 'Muñeca / mano', /muneca|\bmanos?\b|tunel carpiano/],
  ];
  const LESION = /esguince|torci|torcio|torcedura|fractur|roto|rompio|rompi|quebr|fisura|lesion|lesiono|tendinit|desgarr|luxa|disloc|dolor|duele|operad|opero|cirugia|inflamad|hinchad|menisco|ligamento|lumbalgia|ciatic|hernia discal|epicondil|manguito|tunel carpiano|yeso|bota ortopedica|muleta/;
  const TIPOS = [['fractura', /fractur|roto|rompio|rompi|quebr|fisura|yeso/], ['esguince', /esguince|torci|torcio|torcedura/], ['operación', /operad|opero|cirugia/], ['tendinitis', /tendinit|epicondil|manguito/], ['desgarro', /desgarr/], ['luxación', /luxa|disloc/], ['dolor', /dolor|duele|lumbalgia|ciatic|inflamad|hinchad/]];
  // alergias e intolerancias
  const ALERG = [
    ['lactosa', 'Intolerancia a la lactosa', /lactosa|lacteo/],
    ['gluten', 'Celiaquía / gluten', /gluten|celiac/],
    ['mani', 'Alergia al maní', /\bmani\b|cacahuate/],
    ['mariscos', 'Alergia a mariscos', /marisco|camaron|langost|calamar/],
    ['huevo', 'Alergia al huevo', /huevo/],
    ['pescado', 'Alergia al pescado', /pescado/],
    ['soya', 'Alergia a la soya', /soya|soja/],
    ['nueces', 'Alergia a frutos secos', /nuez|nueces|almendra|frutos secos/],
  ];
  const ALERG_CTX = /alerg|intoleran|no tolera|no puede comer|le hace dano|le cae mal|celiac|sin gluten/;
  const NEG = /\b(no tiene|no sufre|no presenta|sin|niega|nunca|ningun|ninguna|no hay)\b/;
  const OTRO = /\b(su|sus|mi|mis) (hermano|hermana|mama|madre|papa|padre|abuel\w*|tio|tia|esposo|esposa|pareja|hijo|hija|hijos|familia\w*|primo|prima)\b/;
  const PASADO = /ya (esta |se )?(sano|sana|recuperad|curad|sanad)|antes tuvo|tuvo hace|hace (mucho|anos|varios anos)|de nino|de nina|superad/;

  function detectar(texto) {
    const out = [], ya = new Set();
    const add = o => {
      const key = o.k + (o.zona || ''), prev = out.find(x => x.k + (x.zona || '') === key);
      if (!prev) { ya.add(key); out.push(o); return; }
      if (o.k === 'lesion' && /fractura|operación/.test(o.tipo) && !/fractura|operación/.test(prev.tipo)) Object.assign(prev, o);
    };
    const partes = String(texto || '').split(/[.;,\n]+|\by\b|\bpero\b|\btambi[eé]n\b|\badem[aá]s\b/i).map(norm).filter(Boolean);
    for (const fr of partes) {
      if (OTRO.test(fr)) continue; // habla de un familiar, no de la persona
      const antes = i => NEG.test(fr.slice(0, i));
      const nivel = PASADO.test(fr) ? 'antecedente' : 'activo';
      for (const [k, l, re] of COND) { const m = fr.match(re); if (m && !antes(m.index) && !(k === 'meds' && /no toma/.test(fr))) add({ k, l, nivel }); }
      const mc = fr.match(ALERG_CTX);
      if (mc && !antes(mc.index)) for (const [k, l, re] of ALERG) { const m = fr.match(re); if (m && !(k === 'lactosa' && /(sin|des)lactos/.test(fr))) add({ k: 'alergia', a: k, l, nivel: 'activo', zona: k }); }
      const ml = fr.match(LESION);
      if (ml && !antes(ml.index)) {
        const tipo = (TIPOS.find(([, re]) => re.test(fr)) || ['lesión'])[0];
        const lado = /derech/.test(fr) ? 'derecho' : /izquierd/.test(fr) ? 'izquierdo' : /ambos|las dos|los dos/.test(fr) ? 'ambos' : '';
        for (const [z, zl, re] of ZONAS) if (re.test(fr)) add({ k: 'lesion', zona: z, tipo, lado, l: `${zl}${lado ? ' ' + lado : ''} (${tipo})`, nivel });
      }
    }
    if (/autoriz|alta medica|el medico (le )?(dio|permite|autoriz)|tiene permiso medico/.test(norm(texto))) out.forEach(o => o.autorizado = true);
    return out;
  }

  // ---------- alimentos ----------
  const AZUCAR = /azucar|miel|mermelada|dulce|gaseosa|refresco|jugo|nectar|chocolate|galleta|torta|helado|caramelo|marraqueta|sarnita|bizcocho|leche condensada|flan|gelatina|api\b|pastel|queque|budin|sirope|manjar|chancaca|insuflado/;
  const SODIO = /\bsal\b|embutid|salchich|chorizo|jamon|mortadela|tocino|enlatad|en lata|lata pequena|sopa instant|cubito|caldo en|charque|chalona|aceituna|soya|sillao|papas fritas|snack|chizito|salame|queso criollo|chuno|tunta/;
  const FRITO = /frit|tocino|manteca|chicharron|cuero de cerdo|mayonesa|salchipapa|broaster/;
  const GRASA_SAT = /frit|manteca|tocino|chicharron|cuero de cerdo|embutid|salchich|chorizo|yema|visceras|mondongo|mantequilla|crema de leche/;
  const LACT = /leche|yogur|queso|mantequilla|helado|crema de leche|requeson|lacteo|whey|proteina de suero|api/;
  const GLUTEN = /trigo|\bpan\b|pan |fideo|tallarin|pasta|galleta|harina|cebada|avena|centeno|semola|torta|bizcocho|queque|marraqueta|sarnita|pastel|empanada|salteña|saltena|cerveza|insuflado|cereal/;
  const ALERG_ALIM = { lactosa: LACT, gluten: GLUTEN, mani: /\bmani\b|cacahuate/, mariscos: /camaron|marisco|langost|calamar|pulpo|mejillon|choro/, huevo: /huevo|clara|yema|mayonesa/, pescado: /pescad|trucha|atun|sardina|salmon|pejerrey|surubi|sabalo|ispi|merluza/, soya: /soya|soja|tofu/, nueces: /nuez|nueces|almendra|castana|pecana|pistacho|frutos secos/ };

  function alertasAlimento(f, items) {
    if (!f || !items?.length) return [];
    const n = norm((f.n || '') + ' ' + (f.c || '')), r = [];
    const has = k => items.find(i => i.k === k && i.nivel !== 'antecedente');
    for (const i of items) if (i.k === 'alergia') {
      const re = ALERG_ALIM[i.a];
      if (re && re.test(n) && !(i.a === 'lactosa' && /deslactos|sin lactosa/.test(n)) && !(i.a === 'gluten' && /sin gluten|integral de arroz/.test(n))) r.push({ g: 'rojo', m: i.l });
    }
    if (has('diabetes') && AZUCAR.test(n)) r.push({ g: 'nar', m: 'Diabetes: azúcar rápida' });
    if (has('diabetes') && +f.ch > 60 && !/integral|avena|quinua|lenteja|frejol|garbanzo/.test(n) && !AZUCAR.test(n)) r.push({ g: 'nar', m: 'Diabetes: mucho carbohidrato, cuida la porción' });
    if ((has('presion') || has('cardiaco') || has('renal')) && SODIO.test(n)) r.push({ g: 'nar', m: 'Mucho sodio' + (has('presion') ? ' (presión alta)' : has('renal') ? ' (riñón)' : ' (corazón)') });
    if ((has('cardiaco') || has('colesterol')) && GRASA_SAT.test(n)) r.push({ g: 'nar', m: 'Grasa saturada' + (has('colesterol') ? ' (colesterol)' : ' (corazón)') });
    if (has('gastritis') && (/aji|picante|cafe|citric|naranja|limon|gaseosa|chocolate|locoto/.test(n) || FRITO.test(n))) r.push({ g: 'nar', m: 'Puede irritar (gastritis)' });
    if (has('embarazo') && /atun|crudo|sushi|ceviche|alcohol|cerveza|vino|singani|higado/.test(n)) r.push({ g: 'nar', m: 'Embarazo: revisar este alimento' });
    if (has('renal') && +f.p >= 20) r.push({ g: 'nar', m: 'Riñón: proteína alta, controla la porción' });
    return r;
  }

  // ---------- ejercicios ----------
  // [condición o zona, regex del ejercicio, motivo, alternativa]
  const REGLAS_EJ = [
    ['tobillo', /salto|burpee|polichinela|escalador|tijera|trote|correr|cuerda|pantorrilla|zancada|step|caminadora|cinta|sprint/, 'impacto o carga en pie/tobillo', 'Bicicleta estática suave o ejercicio sentado en máquina'],
    ['rodilla', /sentadilla con salto|salto|burpee|tijera|escalador/, 'impacto en la rodilla', 'Bicicleta estática suave'],
    ['rodilla', /zancada|bulgara|step|sentadilla (libre|sumo|smith)|sentadilla$|hack|pistol/, 'flexión profunda de rodilla con carga', 'Prensa 45° con rango corto (sin pasar los 90°) o hip thrust'],
    ['rodilla', /extension de cuadriceps/, 'mucha tensión en la rodilla', 'Extensión con poco peso y rango parcial'],
    ['cadera', /sumo|zancada|bulgara|abductor|aductor|salto|peso muerto|sentadilla/, 'carga o rango amplio de cadera', 'Hip thrust ligero o máquinas en rango cómodo'],
    ['lumbar', /peso muerto/, 'carga directa en la espalda baja', 'Curl femoral o hip thrust en máquina'],
    ['lumbar', /sentadilla libre|sentadilla sumo|good morning|buenos dias|hiperextension/, 'carga en la columna', 'Prensa 45° con la espalda apoyada'],
    ['lumbar', /remo con barra|pull over/, 'espalda inclinada sin apoyo', 'Remo en máquina con el pecho apoyado'],
    ['lumbar', /crunch|abdomen militar|elevacion de piernas|russian twist|bicicleta abdomen/, 'flexión o giro de columna', 'Plancha (si no hay dolor)'],
    ['cervical', /encogimiento|tras nuca|remo al menton|abdomen militar|crunch/, 'tensión en el cuello', 'Elevaciones laterales ligeras o plancha'],
    ['hombro', /press militar|press arnold|tras nuca|remo al menton|elevaciones frontales/, 'brazo por encima de la cabeza', 'Elevaciones laterales ligeras (hasta la altura del hombro)'],
    ['hombro', /fondos|press de banca|press inclinado|press declinado|aperturas|pull over|flexiones|dominadas/, 'mucha carga en el hombro', 'Press en máquina con rango corto o jalón con agarre neutro'],
    ['codo', /press frances|fondos|curl predicador|extension.*triceps|dominadas|curl con barra|patada de triceps/, 'tensión en el codo', 'Curl martillo o tríceps en polea con poco peso'],
    ['muneca', /flexiones|press de banca|curl con barra|press frances|plancha|burpee|fondos|press con mancuernas/, 'apoyo o carga en la muñeca', 'Máquinas con agarre neutro; plancha sobre antebrazos'],
    ['cardiaco', /burpee|sentadilla con salto|polichinela|escalador|tijera|circuito|hiit|sprint|plancha|isometr|maximo|1rm|peso muerto/, 'esfuerzo muy intenso o con respiración contenida', 'Carga moderada, 12-15 repeticiones, respirando sin aguantar el aire'],
    ['presion', /burpee|sentadilla con salto|circuito|hiit|sprint|plancha|isometr|maximo|1rm|peso muerto|prensa/, 'sube mucho la presión', 'Carga moderada, 12-15 repeticiones, sin aguantar la respiración'],
    ['pulmonar', /burpee|salto|polichinela|escalador|tijera|circuito|hiit|sprint|trote|correr/, 'muy exigente para la respiración', 'Intervalos suaves con descansos largos; inhalador a mano'],
    ['embarazo', /crunch|abdomen militar|elevacion de piernas|russian twist|bicicleta abdomen|salto|burpee|polichinela|escalador|tijera|peso muerto|press de banca|hiit|sprint/, 'no recomendado en embarazo', 'Ejercicios de pie o sentada, carga moderada; nada boca arriba en el 2.º y 3.er trimestre'],
    ['hernia', /peso muerto|sentadilla libre|crunch|abdomen militar|elevacion de piernas|prensa|maximo/, 'aumenta la presión en el abdomen', 'Carga ligera, exhalar al empujar; evitar abdominales de flexión'],
    ['osteoporosis', /salto|burpee|crunch|russian twist|peso muerto|abdomen militar/, 'riesgo para huesos frágiles (impacto o flexión de columna)', 'Máquinas guiadas y ejercicios con columna neutra'],
    ['epilepsia', /press de banca|sentadilla libre|peso muerto|press militar/, 'peso libre sobre el cuerpo', 'Usar máquinas guiadas y siempre con compañía'],
  ];
  const CONSEJO = {
    cardiaco: 'Pide autorización médica. Intensidad moderada, calentamiento largo, sin aguantar la respiración. Suspender si hay dolor de pecho, mareo o falta de aire.',
    presion: 'Evita esfuerzos máximos y aguantar la respiración. Controla la sal en la dieta.',
    diabetes: 'Que tenga algo dulce a mano por si baja el azúcar. Prefiere carbohidratos integrales y repartidos en el día.',
    cancer: 'Requiere autorización de su médico antes de entrenar o cambiar la dieta. Adaptar según su energía del día.',
    pulmonar: 'Descansos largos, intensidad progresiva, inhalador a mano.',
    renal: 'Consultar con su médico la cantidad de proteína y sal. No subir proteína sin autorización.',
    tiroides: 'Si toma levotiroxina, que la tome en ayunas, separada del desayuno y del café.',
    embarazo: 'Requiere autorización médica. Nada de impacto, ni abdominales boca arriba, ni dietas de déficit fuerte.',
    hernia: 'Evitar cargas máximas y aguantar la respiración.',
    osteoporosis: 'Fuerza con máquinas y columna neutra; evitar impacto y flexiones de columna.',
    colesterol: 'Menos frituras y embutidos; más fibra (avena, legumbres, verduras).',
    gastritis: 'Comidas pequeñas y frecuentes; evitar picante, café en ayunas y frituras.',
    anemia: 'Incluir hierro (carnes, hígado, legumbres) con vitamina C.',
    epilepsia: 'Entrenar acompañado/a y preferir máquinas.',
    tca: 'Trabajar junto a un profesional de salud mental. Evitar dietas restrictivas y conteos estrictos.',
    meds: 'Revisar con su médico si algún medicamento cambia la dieta o el ejercicio.',
    lesion: 'Respetar el tiempo de recuperación y el dolor. Si hay fractura reciente u operación, pedir alta médica.',
  };
  function alertasEjercicio(nombre, items, series) {
    if (!items?.length) return [];
    const n = norm(nombre), r = [];
    const activos = items.filter(i => i.nivel !== 'antecedente');
    for (const [k, re, mot, alt] of REGLAS_EJ) {
      const it = activos.find(i => i.k === k || (i.k === 'lesion' && i.zona === k));
      if (it && re.test(n)) r.push({ m: `${it.k === 'lesion' ? it.l : it.l}: ${mot}`, alt });
    }
    if (activos.some(i => i.k === 'cardiaco' || i.k === 'presion') && Array.isArray(series) && series.some(s => +String(s).split(/x/i).pop() > 0 && +String(s).split(/x/i).pop() <= 6))
      r.push({ m: 'Corazón/presión: muy pocas repeticiones (carga muy pesada)', alt: 'Subir a 12-15 repeticiones con menos peso' });
    const seen = new Set(); return r.filter(x => !seen.has(x.m) && seen.add(x.m));
  }
  const necesitaMedico = items => items.some(i => i.nivel !== 'antecedente' && !i.autorizado && (['cardiaco', 'cancer', 'embarazo', 'renal', 'tca'].includes(i.k) || (i.k === 'lesion' && /fractura|operación/.test(i.tipo))));
  const consejos = items => [...new Set(items.filter(i => i.nivel !== 'antecedente').map(i => i.k === 'alergia' ? null : i.k))].filter(k => CONSEJO[k]).map(k => CONSEJO[k]);
  window.SALUD = { detectar, alertasAlimento, alertasEjercicio, necesitaMedico, consejos, norm };
})();
