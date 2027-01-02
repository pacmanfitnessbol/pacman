# Bitácora de Pacman

## 2026-12-22 · v1797948274 (punto de partida del trabajo automático)
Funciones al día de hoy:
- Evaluaciones, dietas (con clonación de Word/PDF), rutinas en libro y en una sola foto, e informe de progreso.
- Negocio y cobros, lista de compras y cambios de comida.
- Atletas Pro: entrenamiento con máquinas en kg/lb, supercompensación, ciclo menstrual, collage de comidas, peak week, poses y fotos.
- Salud: análisis leídos en el equipo, semáforo con criterio de atleta, ciclos/productos, revisión con IA, informe de salud e informe general (coach completo / atleta resumido).
- Información: primeros auxilios y estiramientos con enlaces a YouTube.
- IA de Google (gratis) y Claude opcional (de pago, con la clave de Rodrigo).

Ideas pendientes (las aprueba Rodrigo):
- Enlace propio para cada clienta: requiere cambiar la seguridad de Firebase con Rodrigo.
- Figuras de ejercicios que faltan (peso muerto, abdominal bajo, más figuras de hombre): las sube Rodrigo.

## 2026-12-22 · Informe final (pedido por Rodrigo)
- 🩺 Salud: un solo botón «📘 Informe final» (se quitaron «Informe de salud» y «Rehacer»). Elige Coach (técnico) o Atleta (la MISMA información explicada simple: cada valor con qué significa, causas, plan, controles y glosario). Casilla opcional «Mostrar nombres de productos» (apagada por defecto).
- PDF: arreglado el corte del lado derecho (jsPDF giraba las hojas más anchas que altas) y hojas de alto uniforme.
- Análisis: rangos del laboratorio por sexo («M: … F: …»), dígitos partidos, «Límites/Bajo/Elevado/Menor a», recuentos en mil/mill.
- Cambios sugeridos: «🩺 Ajuste según análisis» en Dietas y en el informe → la IA propone órdenes sobre la última dieta, Rodrigo las revisa y se crea la dieta nueva con motivos y notas. «Enfoque de entreno» se guarda en la ficha y se ve en Atletas Pro.
- Reglas: nunca dosis ni cambios de productos; nada se envía sin revisión de Rodrigo. No subir análisis reales al repositorio.

## 2026-12-23 · v1798042560 (revisión diaria automática)
Revisado:
- `node --check` de todos los .js de _dev/src: sin errores.
- Pruebas sobre la versión sin cambios: todo OK salvo `test-uf`, que buscaba un Excel de una clienta que no existe en la nube.
- Código: cálculos de core.js, gráficos con datos vacíos (ya protegidos), textos en inglés (no hay), capturas a 412 px.
- version.json publicado: no se pudo abrir desde la nube (el sitio no está en la lista de sitios permitidos); se comprobó en el repo que origin/main tiene v1798042560.

Arreglado:
- core.js `navy`: si cuello ≥ cintura + glúteo (mujer, dato mal anotado) daba % graso «NaN»; ahora no calcula.
- core.js `cantidad`: usaba su propio plural («2 porciónes»); ahora usa `plural` («2 porciones», «0,5 taza»).
- tests/test-uf.js: si falta el Excel, arma una rutina de prueba inventada (sin datos de clientas) y prueba la foto única.

Novedades:
- Meta-análisis (Frontiers in Nutrition, oct-2026): proteína + pesas suma algo más de fuerza (≈+2,6 kg banca, ≈+7,4 kg sentadilla) que pesas solas, sobre todo si la proteína diaria era baja.
- JISSN (sep-2026): creatina en adultos de 45-65 años aumentó masa magra y fuerza; más aún con ejercicio.

Ideas pendientes (las aprueba Rodrigo):
- En el celular, los campos de fecha salen según el idioma del equipo (en las pruebas «mm/dd/yyyy»); revisar en su celular si se ven bien.
- Aviso al anotar medidas imposibles (ej. cuello mayor que la cintura) antes de guardar la evaluación.
- Recordatorio en Pacman de revisar la proteína diaria de la clienta cuando no sube su fuerza.

## 2026-12-23 (tarde) · v1798072949 y v1798073293 (pedidos de Rodrigo en vivo)
- Diagnóstico de «Clonar tal cual» con una dieta real (no se guardó en el repo): junta dos menús en un día, cuenta el agua del licuado como proteína, «sin azúcar» como azúcar, suma las dos opciones de «o», recetas en cuadros de texto como comida, porciones sin gramos en 0. Plan aprobado por partes (ver abajo).
- v1798072949 · Dietas: botón «📤 Enviar tal cual» al subir una dieta: envía el mismo archivo sin cambios y lo guarda en el historial de la clienta (tipo 'dieta' en documentos). Prueba test-envtal.
- v1798073293 · Evaluación: al cargar foto/archivo ya no hace falta elegir la clienta antes. Pacman lee en el equipo «Nombre:», nacimiento, Mujer/Varón y días de entreno; elige a la clienta, avisa si tienes abierta a otra, o la crea con esos datos. Una sola evaluación se llena en el formulario con su fecha (antes abría la importación si la fecha no era hoy). Arreglado: «Pecho 94.2/97» se confundía con una fecha al cortar el texto. Prueba test-evfoto.
- Nota: el nombre se lee con el lector del equipo (Tesseract), nunca se pide a la IA.

Plan pendiente (aprobado, por partes):
1. Cálculos bien hechos al clonar (dos menús, licuados, «sin», «o», plancha, recetas con porciones, porciones sin gramos con supuestos visibles).
2. Perillas finas de kcal/proteína/carbos/grasa con ajuste inteligente (huevos enteros, carne de 10 en 10, recetas por porciones, candado) y botón Reevaluar.
3. Revisión final antes de enviar: recetas en tarjetas aparte, fotos correctas por comida numerada.
4. «Cómo le fue» al guardar nueva evaluación (semáforo según objetivo + fotos).
5. «Nueva dieta según su evaluación» a partir de la última dieta.
Falta que Rodrigo diga qué días es el segundo menú de su dieta y qué pasa el domingo.

## 2026-12-23 (noche) · v1798074409
- Clonar tal cual con cálculos reales (funciones cl* antes de clonarTalCual): separa ingredientes de licuados y «a + b», cuenta solo la primera opción de «x o y» (y la línea que sigue a un «ó» final), agua/café/té/estevia/cápsulas = 0, porciones típicas cuando faltan gramos (anotadas con «≈» en Para revisar), tazas por alimento (avena 80 g, kéfir 240 g), fracciones y rangos (1/4, 30 a 40 g), plancha ≠ frito.
- Recetas del documento (también en cuadros de texto, sin duplicar): se calculan entera y por porción («sale entre 6 a 8» → 7) y se unen con su comida («waffle de verdura» ↔ «Panqueque de verduras»). Se guardan en dieta.recetas y en notas.
- Si el menú vuelve a empezar (otro «Desayuno»), crea el día «Otros días».
- Dieta de prueba real: pierna 2.603 kcal (P 236, CH 271, G 69), otros días 1.836 kcal. Antes daba 8.958 kcal en un solo día.
- Nuevos alimentos de referencia (bcl01-05): pechuga de pollo a la plancha (USDA), bife magro, kéfir, sopa de verduras, flor de jamaica. Ojo: en la tabla, «Pechuga cocida de pollo» (b224) tiene solo 18,9 g de proteína/100 g; habría que revisarla con Rodrigo.
- Editor: tarjeta «📊 Resumen de la dieta» (meta según la evaluación, cada día con g y %, kcal por comida, recetas por porción).
- IA interna: IA_ROL nuevo (equipo nutricionista + médico + entrenador, transparente con supuestos, sin dosis), perfilAnonimo con edad correcta (fnac), meta de macros, alertas del último análisis y altura de La Paz; la revisión de dieta recibe los totales reales de cada menú, las recetas y los supuestos.
- Prueba nueva: test-dcalc (dieta inventada en labtest/dieta-calculo.docx).
Pendiente: perillas, revisión final antes de enviar (recetas aparte y fotos), «Cómo le fue», «Nueva dieta según su evaluación», Salud con 3 asesores + chat, panel de chat con la IA en la dieta, fondo tipo «cuaderno» para la dieta clonada (esperando el modelo de Rodrigo).

## 2026-12-23 (noche, 2) · v1798074880
- Dieta clonada (talCual): fondo de hoja cuadriculada (CSS, sin imagen) y letra de cuaderno «Patrick Hand» (OFL, lib/fonts) en azul tinta, nombres de comida en rojo. Botones con letra normal.
- Editor: los alimentos calculados ya no dicen «ya no está en la base»: muestran «📖 receta», «🧮 ingredientes», «sin calorías» u «otra opción».
- Documento: suma igual que el editor (items calc=1 usan itemN; recetas, compuestos y «sin calorías» con sus valores). sacarRecetas ya no toma un alimento con fid como título de receta.
- Prot/CH/Grasa/Kcal por día: ahora siempre activado por defecto (verCalDef = true); se puede quitar en cada dieta.

## 2026-12-23 (noche, 3) · perillas
- 🎚 Perillas en el editor (#ed-perillas, arriba de las barras): Calorías, Proteína, Carbos y Grasa contra la meta de su evaluación (metaClienta) o las kcal objetivo. Deslizar o − / + mueve solo el grupo de ese macro (por el macro que más kcal da; proteína si ≥30 %); Calorías mueve carbos + grasa.
- Redondeo realista (redondeoListo): huevos/panes/frutas/tajadas enteros, carnes y cereales de 10 en 10 g (carnes 60-250 g), recetas por porciones (uds). Cada alimento queda entre la mitad y el doble de su cantidad original (gOrig). Verduras, suplementos, compuestos y 🔒 no se mueven.
- «🎯 Llevar todo a su meta» (proteína → grasa → calorías, 3 vueltas); si no llega, avisa cuánto falta o sobra y qué hacer. «Así cambió», ↩ Deshacer (20 pasos), 🔄 Reevaluar, modo «Todos los menús». Candado 🔒/🔓 en cada alimento.
- Prueba: test-perillas.

## 2026-12-23 (noche, 4) · v1798077678 · arreglo de perillas
- Problema que vio Rodrigo en su celular: al mover una perilla volvía a su lugar y decía «Nada cambió». Causa: con cambios chicos, el reparto proporcional + redondeo (½ cuchara, 10 g, huevo entero) devolvía cada alimento a su cantidad.
- Arreglo: ajustarMacro = reparto proporcional solo para cambios grandes + afinado paso a paso (pasoItem: en cada vuelta mueve el alimento que más acerca al objetivo, hasta 60 pasos, dentro de la mitad y el doble y la carne ≥ 60 g). Los items de receta clonados antes sin «uds» toman las porciones del texto.
- test-perillas ahora prueba también el botón − (−50 kcal baja de verdad) y mover la perilla de carbos.

## 2026-12-23 (noche, 5) · v1798078341 aprox. · perillas en el celular
- Rodrigo seguía viendo que la perilla «vuelve a su lugar». Probado con Chromium emulando un Pixel 7 y arrastre táctil real (CDP): la perilla se mostraba en lo que la dieta alcanzaba, no donde la soltaba.
- Ahora: la perilla se queda donde la sueltas (PER.pedido) y, si la dieta no puede llegar, abajo dice «Pediste X · la dieta quedó en Y» y qué hacer. Zona táctil de 32 px (antes 4 px), touch-action:none, botón de 24 px.
- Calorías hacia abajo: si sobra proteína, también la baja, pero nunca por debajo de su meta.
- Script de prueba táctil (fuera de probar.sh): scratchpad touch.js con http.server sobre /tmp/pacman-web.

## 2026-12-23 (noche, 6) · v1798078802 aprox. · revisar el ajuste con el formato del Word
- Al ajustar con perillas, el texto de cada línea cambia con la cantidad nueva (textoAjustado + concordar: «2 huevos duros» → «1 huevo duro», «Arroz blanco 100 gr» → «200 gr», recetas por porciones). Se guarda texto0.
- Botón «👀 Revisa ahora con el ajuste» (y se abre solo tras «🎯 Llevar todo a su meta»): vista con el formato del Word de Rodrigo (líneas, logo del Word, NOMBRE/INICIO, REGIMEN NUTRICIONAL, objetivo en rojo, COMIDA n, «- », recetas), lo ajustado en amarillo. «✅ Aplicar y enviar por WhatsApp» guarda y abre la vista previa de Pacman con Enviar. «✏ Modificar todo»: texto completo editable, se vuelve a clonar y recalcular.
- Al clonar se guardan cabecera (líneas de título/objetivo) y logo (primera imagen del Word, 240 px).
- Se quitó el fondo de cuaderno (Rodrigo prefiere el formato de su Word).
- Prueba: test-ajuste.

## 2026-12-23 (noche, 7) · v1798080318 · Evaluación con «Su plan»
- Atajos grandes bajo «Pacman» (#atajos): 📋 Evaluación · 🥗 Dietas · 💪 Rutinas (se marca el activo).
- Evaluación (#er-res): tarjeta con peso, % graso, masa magra, metabolismo basal, TDEE y agua; «🔎 Revisa antes de guardar» (revisarMedidas: % graso medido vs perímetros >6 puntos, cintura > abdomen, pecho/bíceps al revés, muñeca ≥ antebrazo, BMI raro, saltos de peso o estatura).
- «🎚 Su plan»: perillas de actividad (factor 1-2), objetivo (ajuste −25 a +20 %), proteína (1,2-2,6 g/kg) y grasa (20-35 %), «🎯 Necesita al día» en vivo, ✅ Guardar plan (se guarda en la clienta: factor, ajuste, protKg, grasaKcal, objetivo) → lo usan metaClienta, perillas de la dieta, IA (perfilAnonimo) e informes. Chip con su dieta (sobran/faltan) y «🥗 Ajustar su dieta a este plan».
- La tabla vieja de cálculos quedó dentro de «Ver todos los cálculos».
- Prueba: test-plan.
- Pendiente de respuesta de Rodrigo: ¿quitar «⚖️ Ajustar cantidades a las kcal objetivo» y las barritas viejas de la dieta?
- (mismo día) Las «Kcal objetivo por día» de cada dieta ahora siguen el plan de la clienta (metaClienta) salvo que Rodrigo las escriba a mano (ED.kcalManual). Antes quedaba guardado el número del día en que se creó la dieta y las barritas no se enteraban de los cambios del plan.

## 2026-12-23 (noche, 8) · todo conectado
- 🩺 Dieta según su último análisis (LAB_DIETA + saludDeDieta): tarjeta en el editor con cada valor fuera de rango (glóbulos rojos/hemoglobina altos, hierro bajo, glucosa, colesterol, ácido úrico, hígado, creatinina, potasio, sodio, vit D, B12), consejo sin productos ni dosis, alimentos de la dieta que chocan y cambio sugerido. Botón «📌 Poner Esta temporada en su dieta» (va a las indicaciones; se actualiza o se quita).
- 📈 Cómo le fue: al guardar una evaluación con otra anterior, semáforo según objetivo (peso, % graso, magra, cintura, abdomen, glúteo, cuádriceps, brazo), fotos antes/ahora si hay sesiones con la misma pose, conclusión y botón «🔁 Nueva dieta según esta evaluación».
- 🔁 nuevaDietaSegun: copia su última dieta, la ajusta sola a su meta (🎯) y abre «👀 Revisa ahora con el ajuste».
- 👥 Salud: el análisis con IA se muestra como 🩺 Médico / 🏋 Entrenador / 🤝 Asesor / 💬 Para ella con ☑; lo marcado se guarda en an.envio y el informe de la clienta lleva solo eso (elegidos()).
- 💬 chatIA: conversación con la IA en la dieta (botón en las perillas; respuestas → «➕ Agregar a sus indicaciones») y en el análisis (→ «➕ Agregar a su informe», pasa por limpiarAtleta). Contexto anónimo con totales reales, meta y análisis. Se guarda el historial (ED.chat, an.chat).
- Prueba: test-conexion.
- Pendiente: Atletas Pro (kcal de sesiones) aún no usa «Su plan»; quitar «⚖️ Ajustar cantidades…» y las barritas viejas espera respuesta.

## 2026-12-23 (noche, 9) · lo que vio Rodrigo al enviar
- El segundo menú sin nombre ahora toma los días que faltan del primero (diasQueFaltan: «Lunes Miércoles y Viernes» → «Martes, Jueves y Sábado»; entiende rangos «Lunes a jueves»). Las dietas ya clonadas con «Otros días» se corrigen solas al abrirlas.
- Perillas: por defecto ajustan TODOS los menús (antes solo el que estaba abierto); se puede elegir un solo menú.
- Recetas: peso total y por porción (gTot, gPorcion; ej. panqueque ≈395 g → 7 waffles de ≈56 g y 96 kcal c/u), en «Para revisar», en el resumen y para la IA. «150 g de waffle» se calcula con el peso por porción.
- «🔓 Permitir cambios grandes»: cada alimento de la quinta parte al triple (carne desde 40 g). Con la dieta de prueba, 🎯 llegó a 2.074 kcal en vez de 1.823 (meta 2.298).

## 2026-12-23 (noche, 10) · Detalles finales
- «✏ Detalles finales (lo ajusto yo)»: después de ajustar (en la tarjeta de perillas y en «👀 Revisa ahora»). Cada línea de cada menú en un cuadro editable con sus kcal y los totales de cada menú contra la meta. «🔄 Volver a calcular calorías» recalcula solo las líneas cambiadas (clLinea, mantiene 🔒; línea vacía = se quita). «✅ Listo: revisar y enviar» → «👀 Revisa ahora» → Aplicar y enviar.
- avisosCoherencia: mismo alimento (pollo, res, carne molida, pescado, arroz) con 2,5 veces más en una comida que en otra del mismo menú, carne > 250 g o < 50 g por comida. Sale en Detalles finales y en «Revisa ahora».
- Prueba: test-detalles.

## 2026-12-23 (noche, 11) · Boletín y avisos del plan
- 📚 Boletín informativo (botón en la dieta, junto a «Revisar con IA»): pestañas 🏅 Por deporte (fisicoculturismo volumen/definición, boxeo/kick/MMA, karate/taekwondo/judo, CrossFit, fútbol/básquet/vóley, running/ciclismo, gimnasio salud, bajar grasa) con barras de rango de proteína y carbos (g/kg) y grasa (%), consejo y micronutrientes; «👤 Para ella» con sus gramos según su peso (definición por masa magra) y lo que da la dieta. 🍽 Tipos de dieta (equilibrada, alta proteína, keto, baja en carbos, mediterránea, ayuno 16/8, vegetariana, ciclado de carbos, aumento de masa) con barra de % y 👍/⚠. 💊 Vitaminas y minerales (hierro, vit D, calcio, sodio/potasio, magnesio, B12, omega 3, fibra) con alimentos bolivianos, sin dosis. Fuentes: ISSN 2017 (proteína; dietas), ACSM/AND/DC 2016, Helms 2014, revisiones de combate.
- 🚦 avisosPlan en «Su plan»: zona verde en cada perilla y 🟢/🟡/🔴 debajo (proteína baja/alta, riñón en el análisis, calorías bajo el basal, déficit >20 %, ritmo >1 %/semana, superávit >15 %, grasa <20 % o <0,5 g/kg, actividad vs días de entreno, carbos <3 g/kg). Guardar con 🔴 pide confirmación. La IA recibe los avisos (perfilAnonimo).
- Prueba: test-boletin.

## 2026-12-24 · arreglo «½ porción de ½ porción…»
- Error que vio Rodrigo en «Revisa ahora»: «1 porción de ½ porción de … tajada de palata». Causa: textoAjustado no reconocía «½» como número y, en cada ajuste, anteponía otra «porción de». Ahora: entiende ½ ¼ ¾ y «1 ½», y siempre reescribe desde el texto original (texto0) con la cantidad original (gOrig), así no se acumula. Las dietas ya dañadas se reparan solas al abrirlas. Al «Aplicar» se borran texto0 y gOrig (lo aplicado pasa a ser el nuevo original).
- Quitados de la vista: botón «⚖️ Ajustar cantidades a las kcal objetivo» y barritas viejas (solo salen si no hay meta; el costo sigue).
- Atletas Pro: muestra «🎯 Su plan» y cuánto se pasa o le falta a su dieta.
- test-conexion: borra evaluaciones viejas de la clienta de prueba (los datos de prueba quedan de un día para otro).

## 2026-12-24 · opciones rápidas en Detalles finales
- Debajo de cada línea, botoncitos según el alimento (opcionesItem): huevo (−1/+1 entero, solo claras, 1 entero + 2 claras…), claras, carnes y pescado (100/120/150/180 g, a la plancha), arroz/papa/camote/fideo/quinua (80/100/150/200 g, integral), leche (descremada/deslactosada), yogurt griego, pan (integral, 1/2 rebanadas), palta/aceite/frutos secos/fruta (½, 1, 2), recetas (1-4 porciones). Cada uno muestra la diferencia de kcal; al tocarlo cambia la línea y recalcula al instante.
- ⇄ igual kcal (cambiosIgualKcal): proteínas (pollo, trucha, atún, res, carne molida) y carbos (arroz, papa, camote, quinua, fideo) con los gramos que dan las mismas calorías.
- test-detalles prueba también «solo claras» y el ⇄.

## 2026-12-24 · limpieza de la tabla de alimentos (pedido de Rodrigo: «usa lo real»)
- No se borró nada: lo que confunde quedó OCULTO (no sale al buscar; las dietas viejas que lo usan siguen funcionando). Valores por 100 g según USDA FoodData Central y consistencia de macros (kcal ≈ 4P + 4CH + 9G). Cereales y fideos crudos de la Tabla Boliviana se dejaron: Pacman ya convierte crudo ↔ cocido.
- Carnes en la dieta se toman cocidas (Ajustes: peso base cocido) y la ensalada cruda.
- Detalle de cambios:
  - b222 Pechuga de polllo: 213.0k P18.91 CH8.82 G11.31 → 165k P31 CH0 G3.6
  - b223 Pechuga cocida de polllo.: 213.0k P18.91 CH8.82 G11.31 → 165k P31 CH0 G3.6
  - b224 Pechuga cocida de .pollo: 213.0k P18.91 CH8.82 G11.31 → 165k P31 CH0 G3.6
  - btF68 Pollo pechuga cocida: 213.0k P18.91 CH8.82 G11.31 → 165k P31 CH0 G3.6
  - btF70 Pollo pierna cocida: 193.0k P20.22 CH4.4 G10.54 → 209k P26 CH0 G10.9
  - b183 trucha 1 porcion: 247.0k P20.65 CH0.23 G18.18 → 168k P23.8 CH0 G7.4
  - btE26 Trucha cocida: 247.0k P20.65 CH0.23 G18.18 → 168k P23.8 CH0 G7.4
  - b208 riñon cocido: 87.0k P84.17 CH20.62 G1.04 → 157k P27 CH0 G4.7
  - b238 jamon: 250.0k P23.58 CH33.0 G17.06 → 250k P23.6 CH0.4 G17.1
  - b184 Atún (al agua)1/2 lata: 109.0k P25.0 CH0 G8.0 → 116k P25.5 CH0 G0.8
  - b185 Atún (Van Camps)1 racion: 109.0k P25.0 CH0 G8.0 → 116k P25.5 CH0 G0.8
  - b245 leche de soya 2 vaso: 80.3k P1.36 CH6.26 G1.1 → 54k P3.3 CH6.3 G1.8
  - b263 Mate (manzanilla/anis etc (1 infusión): 59.48k P0.16 CH85.58 G0.47 → 1k P0 CH0.2 G0
  - b264 Té Blanco (1 taza) 200 ml aprox.: 100.0k P5.0 CH20.0 G5.0 → 1k P0 CH0.2 G0
  - b265 Té Rojo (1 taza) 200 ml aprox.: 150.0k P10.0 CH25.0 G5.0 → 1k P0 CH0.2 G0
  - b266 Té Verde (1 taza) 200 ml aprox.: 100.0k P5.0 CH2.0 G0.5 → 1k P0 CH0.2 G0
  - b268 café 1 taza con stevia: 261.0k P16.4 CH48.5 G0.2 → 2k P0.3 CH0 G0
  - btH12 Café sin azúcar (infusión): 13.0k P0.2 CH2.7 G0.1 → 2k P0.3 CH0 G0
  - b290 Miel ( 2 cucharillas): 305.0k P0 CH0 G0 → 304k P0.3 CH82.4 G0
  - b014 harina integral: 322.0k P12.7 CH69.67 G58.28 → 340k P13.2 CH72 G2.5
  - b395 Granola (corriente) Irupana: 347.0k P9.14 CH0 G0 → 450k P10 CH64 G16
  - b396 Cereal Fitness(integral)Nestle: 356.0k P8.9 CH0 G2.4 → 370k P9 CH77 G2.5
  - b398 Cereal Corn Flakes (Nestle): 370.0k P6.6 CH0 G2.0 → 357k P7.5 CH84 G0.4
  - b399 dulce de leche(manjar)1 porcion: 300.0k P5.9 CH53.0 G80.0 → 315k P6.8 CH55 G7.4
  - b425 Proteina 1/2medida: 377.2k P90.1 CH1.8 G15.9 → 380k P78 CH8 G5
  - b426 Proteina 1 medida: 377.2k P90.1 CH1.8 G15.9 → 380k P78 CH8 G5
  - b441 Barrita de Proteina: 317.0k P35.0 CH34.0 G16.0 → 360k P30 CH40 G10
  - oculto b190 carne - pescado -pollo (a la plancha) (mezcla «carne - pescado - pollo» (confunde las búsquedas))
  - oculto b219 carne (molida). Ó atun al agua (lata pequeña) («carne molida ó atún» (dos alimentos en uno))
  - oculto btJ10 Huevo entero de tortuga de río (huevo de tortuga)
  - ocultos 129 duplicados de la Tabla Boliviana (se deja el de tus porciones)  - trucha (b183, btE26): proteína 24 g para que Pacman la tome como cocida.

## 2026-12-24 · Revisión diaria automática · v1798105318
- Revisado: `node --check` de los 7 .js de _dev/src (todo bien); `probar.sh` antes de tocar nada: TODAS LAS PRUEBAS OK; recorrido de las 14 pantallas a 412 px sin datos: nada se sale del ancho y sin errores de JavaScript; botones del index.html: todos tienen acción; el sitio no se pudo abrir desde aquí (red bloqueada), pero el despliegue de GitHub Pages del commit 5231a7a salió «success» y version.json en main muestra 1798105318.
- Arreglos:
  1. Ordenar clientas/documentos por nombre (15+ listas) usa `porNombre`: ya no se rompe la pantalla si alguna clienta o máquina quedó sin nombre (antes `a.nombre.localeCompare` daba error), y ordena con reglas del español (ñ).
  2. Aviso de WhatsApp «Ya toca tu evaluación»: no se rompe si la clienta ya no existe o no tiene nombre.
  3. core.calcular: si el % graso calculado por pliegues o perímetros sale < 3 % o > 60 % (ej. cuello mayor que cintura+glúteo da −39 %), aparece el aviso «revisa los pliegues o perímetros anotados».
- Novedades: JISSN 2026 (ejercicio de fuerza + aminoácidos esenciales en mujeres ≥65 años: más músculo y menos inflamación que cada cosa sola); Frontiers in Nutrition oct-2026 (meta-análisis 23 estudios: la proteína suma algo de fuerza, más si se reparte alrededor del entreno y antes de dormir); Examine nov-2026 (mujeres de mediana edad: subir proteína a 2-3 veces lo básico no mostró más músculo medible).
- Ideas pendientes (para Rodrigo): mostrar en el informe el rango de proteína «suficiente» vs «de más»; recordatorio de proteína antes de dormir en atletas; que «Revisa antes de guardar» use también el aviso de % graso fuera de lo normal.

## 2026-12-24 · Evaluación desde foto (pedido de Rodrigo) · v1798113640
- Error: al subir una captura de WhatsApp («EVALUACIÓN EN BLANCO», Nombre, Fecha de nacimiento, medidas) no se llenaba la evaluación. Causa: «Fecha de nacimiento: 22/05/1972» se tomaba como fecha de la evaluación (lector sin IA → evaluación de 1972; con IA, una fecha vacía o de nacimiento hacía que se descartara todo → «No encontré evaluaciones»).
- Arreglo: leerTextoEval salta líneas de nacimiento/edad; la IA recibe la orden de no usar la fecha de nacimiento; fechaEvalOk (año 2000 a mañana) descarta fechas imposibles; si no hay fecha de evaluación, las medidas se ponen en la evaluación abierta (fecha de hoy). También para .txt/.docx sin IA.
- Comprobado con la captura real en el lector Tesseract (lee las 17 medidas). Prueba nueva en test-evfoto (labtest/eval-nacimiento.txt, datos ficticios).
- Pendiente: la foto completa (con el nombre) se manda a la IA cuando está configurada; proponer leer primero con el lector del equipo y mandar a la IA solo el texto sin nombre.

## 2026-12-24 · Orden de columnas en la evaluación (pedido de Rodrigo) · v1798116002
- Imagen de evaluación (htmlEvalElegante), PDF de la evaluación (#er-pdf) e informe del día (docEvalDia): columnas ahora Medida · Antes · Hoy · Cambio (antes era Hoy · Antes).
- Se vieron medidas con posibles errores de tipeo en la evaluación anterior de una clienta (avisado a Rodrigo en el chat, no aquí). No se tocaron. Idea: avisar al guardar cuando una medida salta mucho o no tiene sentido.

## 2026-12-24 · Boletín informativo también en Evaluación (pedido de Rodrigo) · v1798118177
- Rodrigo lo buscaba en Evaluación. Botón «📚 Boletín informativo» (#er-bol) junto a «Informe de avance»: abre boletin(ER.cid) con los gramos de proteína/carbos/grasa calculados para la clienta abierta (su última evaluación guardada). En Dietas sigue igual. test-boletin lo prueba.

## 2026-12-24 · Boletín: todos los deportes (pedido de Rodrigo) · v1798118902
- BOL_DEPORTES pasó de 9 a 33 deportes en 5 grupos (Fuerza y físico, Combate, Equipo, Raqueta, Resistencia, Salud): culturismo volumen/definición, bikini/wellness, powerlifting, halterofilia, CrossFit, gimnasia/calistenia, velocidad/saltos, lanzamientos, boxeo, kick/muay thai, MMA, judo/lucha/jiu-jitsu, karate/taekwondo, fútbol, futsal, básquet, vóley, rugby, handball/hockey, tenis/pádel, tenis de mesa/bádminton, running 5-10 km, maratón/trail, ciclismo, natación, triatlón, remo/canotaje, andinismo en altura, gimnasio salud, baile/zumba, bajar grasa, adultos mayores. Cada uno: proteína y carbos (g/kg), grasa (% kcal), consejo, micronutrientes; sin productos ni dosis.
- 🔎 Buscador de deporte en «Por deporte» y pestaña nueva «📋 Tabla de todos» (con los gramos de la clienta abierta debajo de cada deporte; cabe en 412 px).
- Fuentes nuevas: Slater y Phillips 2011, Stellingwerff 2011, UEFA 2021, Ranchordas 2013 (tenis), Shaw 2014 (natación), andinismo 2023; rangos de carbos ACSM 2016 según horas de entreno.

## 2026-12-24 · Informe de avance más profesional (pedido de Rodrigo)
- htmlInformeAvance: nuevo diseño con el estilo de los informes de Pacman (verde oscuro y dorado, logo de Rodrigo, Montserrat): cifras destacadas, resumen, tabla Antes · Hoy · Cambio con estado, y gráficos con área y grilla. Sin emojis de caricatura.
- Datos sensibles: plantilla de Word sin nombre de clienta; pruebas y bitácora sin nombres reales (el repositorio es público).

## 2026-12-24 · Informe de avance completo con diagnóstico IA (pedido de Rodrigo)
- Todas las medidas que tenga la clienta (peso, % graso, masa magra, muscular, visceral, cuello, hombro, pecho, cintura, abdomen, glúteo, isquios, cuádriceps, pantorrilla, bíceps, bíceps forzado, antebrazo, muñeca, IMC), cada una con su primera y última medición.
- Fotos antes/ahora: por pose elige la más nítida entre las primeras y las últimas sesiones (mejorarFoto: solo luz y nitidez).
- 🤖 Diagnóstico general (avanceDiagnostico): la IA lee todas las medidas y su ritmo con datos anónimos → titular, diagnóstico, logros, a mejorar, alimentación, entrenamiento, hábitos y próxima meta. Se guarda en el equipo (localStorage) hasta que haya datos nuevos; botón 🔄 para rehacerlo.

## 2026-12-24 · Boletín informativo con asesor IA (pedido de Rodrigo)
- 🧠 Asesor IA (primera pestaña): preguntas libres o rápidas; usa TODO lo de la clienta elegida, actualizado y anónimo (asesorDatos: evaluaciones y todas las medidas, dieta actual con macros por día y g/kg, rutina, entrenos, análisis, ciclo/productos, informe final). Responde porqué, para qué, si falta/sobra, cómo aplicarlo, bien/mal y evidencia. Claude si hay clave, si no Gemini.
- ❓ ¿Por qué? en cada deporte, tipo de dieta y vitamina (se guarda en el equipo).
- ✅ Revisar dieta: semáforo de proteína/carbos/grasa contra el rango del deporte o etapa (elige solo según la clienta) + IA que explica y propone órdenes para «Dictar cambios».
- 📖 Estudio: dato del día con pregunta.
- Selector de clienta dentro del Boletín.

## 2026-12-24 · 🤝 Tus servicios + aclaraciones de rutina (pedido de Rodrigo)
- ☰ Más → 🤝 Tus servicios: plan por clienta (servicio, días, inicio/fin, clases, precio, forma de pago, regla de permisos), calendario Hoy/Semana con ✅ asistió · 🔄 permiso (reprograma; respeta horas de aviso y máximo de permisos) · ❌ faltó (cuenta).
- Cobros con tacto: avisos (le quedan 2 clases, segunda mitad, pendiente, venció sin renovar, 2 faltas seguidas) y mensajes que abren con su avance; si ya se le escribió hace menos de 7 días sugiere decirlo en persona. Nada se envía solo.
- Pago → comprobante con el logo (imagen) + mensaje de gracias. Resumen del mes: cobrado, por cobrar, clases, promedio por clase, por servicio y asistencia. Botón para ocultar montos. Avisos también en Inicio.
- Datos: c.serv = {planes, asist, reprog, rec}; los pagos van en c.pagos con plan:id (Negocio sigue funcionando).
- Rutinas en Excel: las aclaraciones escritas en celdas de series/pesos («se puede aumentar peso», «biserie…») ya no se pierden: van a «indic» y salen en las observaciones.

## 2026-12-24 · Figuras de ejercicios: ya no confunde «sentada» con «sentadilla»
- puntajeFig: el movimiento principal (1.ª palabra del ejercicio) debe estar en la figura; las palabras de equipo (sentada, mancuerna…) no cuentan como ejercicio; si la figura y el ejercicio nombran partes del cuerpo distintas (bíceps ≠ femoral) se descarta. Sinónimos de errores de tipeo: bicps, biseps, triseps…

## 2026-12-24 · 📝 Ortografía (pedido de Rodrigo)
- Al enviar rutinas (libro, una foto, Word/PDF) se corrigen solas las palabras del gimnasio mal escritas o sin tilde (ortoTxt/ORTO: bíceps, tríceps, cuádriceps, máquina, hip thrust, extensiones, día…), sin tocar lo guardado.
- Botón «📝 Ortografía» en el editor de rutinas y de dietas: revisa todo el texto con la IA (o con el diccionario si no hay IA) y muestra cada cambio para aprobarlo antes de aplicarlo.

## 2026-12-25 · Revisión diaria automática · v1798191644
- Revisado: `node --check` de los 7 .js de _dev/src (todo bien); `probar.sh` antes de tocar nada: TODAS LAS PRUEBAS OK; revisión del código nuevo de 🤝 Tus servicios y 📝 Ortografía; el sitio no se pudo abrir desde aquí (red bloqueada), pero el despliegue de GitHub Pages del commit 5f7b6f8 salió «success» y version.json en main muestra 1798191644.
- Arreglos:
  1. Mensaje de bienvenida con pago «Por clase»: decía «Bs 400 por clase» usando el precio TOTAL del plan; ahora dice «Bs 400 en total, pagando por clase (Bs X cada una)».
  2. Permiso (🔄 Reprogramar): si se borraba la nueva fecha o quedaba igual a la original, la clase desaparecía del calendario sin aviso; ahora pide elegir una fecha distinta.
  3. Corrector de rutinas: «ñaterales» → «laterales» nunca se corregía (en JavaScript `\b` no ve la «ñ» como letra); ahora usa `(?<!\p{L})` con la bandera u.
  4. Bitácora: se quitaron marcas de conflicto de una fusión (`<<<<<<<`, `=======`, `>>>>>>>`); la entrada «Informe final» del 22-dic quedó en su lugar.
- Novedades: UNSW / Women in Sport and Activity Journal (dic-2026): 48 mujeres de 38-50 años en perimenopausia, pesas 2 veces por semana 12 semanas → ≈1 kg más de masa magra y mucha más fuerza de piernas y pecho, sin cambio en grasa ni análisis. JISSN (meta-análisis de 75 estudios, 1.206 atletas): los batidos de proteína solo mejoraron el rendimiento cuando además daban más calorías; lo que importa es el total del día (≈2 g/kg).
- Ideas pendientes (para Rodrigo): plantilla de rutina «perimenopausia 2 días por semana» en máquinas; en el Boletín, mostrar que la proteína se mide por el total del día (comida + batido); en Tus servicios, que «Permisos por plan» vacío no quede en 0.

## 2026-12-26 · Revisión diaria automática · v1798278430
- Revisado: `node --check` de los 7 .js de _dev/src (todo bien); `probar.sh` antes de tocar nada: TODAS LAS PRUEBAS OK (ojo: hay que correr antes `build.sh`, porque probar.sh copia /tmp/pacman-web; en un equipo nuevo sin build todas fallan con «__p is not defined»); revisión del código de 🤝 Tus servicios (planes, permisos, pagos, mensajes); el sitio no se pudo abrir desde aquí (red bloqueada), pero el despliegue de GitHub Pages del commit b0740e3 salió «success».
- Arreglos:
  1. Plan: «Permisos por plan» vacío quedaba en 0 (toda reprogramación salía como «ya usó 0 de 0») y «Aviso (horas antes)» en 0 se cambiaba a 12; ahora vacío = 2 permisos / 12 h, y 0 se respeta; sin números negativos.
  2. Mensaje «quedan clases» cuando el plan vence en 3 días y ya no quedan clases: decía «Te quedan 0 clases»; ahora dice «¡Completaste todas tus clases del plan! 🎉».
  3. Registrar pago: aceptaba montos negativos; ahora pide un monto mayor a 0.
- Novedades: JISSN 2026, recuperación tras competencia en culturismo natural (19 atletas): en 6 semanas vuelve casi todo el peso, a las 12 semanas la grasa igual que al inicio y +1,6 kg de masa magra; hormonas tiroideas, ánimo y sueño se normalizan; recomiendan subir comida de forma gradual y planificada. JISSN sep-2026 (Texas A&M, 64 adultos 45-65 años): creatina + ejercicio y dieta dio más fuerza y algo más de masa magra que placebo (parte puede ser agua).
- Ideas pendientes (para Rodrigo): plantilla «post-competencia» (12 semanas de subida gradual de calorías con chequeo de peso/ánimo/sueño); en «Revisa antes de guardar» avisar si una medida salta mucho; que probar.sh haga el build solo si falta /tmp/pacman-web.

## 2026-12-26 · 🤝 Servicios a la vista (pedido de Rodrigo) · v1798330897
- «🤝 Servicios» salió de ☰ Más: ahora está en los atajos grandes de arriba (junto a Evaluación, Dietas y Rutinas) y en la barra principal. En celular (≤520 px) los 4 atajos usan letra 12,5 px para que entren en una línea a 412 px. test-plan ahora espera 4 atajos.

## 2026-12-27 · Revisión diaria automática · v1798364459
- Revisado: `node --check` de los 7 .js de _dev/src (todo bien); `probar.sh` antes de tocar nada (después de `build.sh`): TODAS LAS PRUEBAS OK; revisión del código de 💼 Negocio y cobros y 🤝 Tus servicios; el sitio no se pudo abrir desde aquí (red bloqueada), pero el despliegue de GitHub Pages del commit 93e7400 salió «success» y version.json en main muestra 1798364459.
- Arreglos:
  1. masCiclo (cobro «Cada mes»): un cobro del 31-ene pasaba al 03-mar (JavaScript desborda el mes); ahora queda en el último día del mes siguiente (28/29-feb, 30-abr…).
  2. Negocio: «Registrar pago» y «Plan de pago» aceptaban montos negativos; ahora piden un monto mayor a 0 (o no negativo en el plan).
  3. Menú ☰ Más: al estar en 💼 Negocio y cobros no se marcaba como activo; se agregó 'negocio' a la lista.
- Novedades: JISSN 2026, revisión de 23 investigadores sobre mitos del entrenamiento y la nutrición en mujeres (proteína ≈1,6-1,9 g/kg igual que los hombres; no hace falta dieta ni rutina distinta por fase del ciclo; si hay más hambre en la fase lútea, comer más; ayunos largos aumentan el riesgo de baja disponibilidad de energía; hierro solo si la ferritina está baja). JISSN 2026, ensayo 2×3 en mujeres de mediana edad y mayores: pesas solas vs pesas + cardio con tres metas de proteína (ficha en PubMed 42735207); estudio hermano en Eur J Nutr (sep-2026) revisa riñón, hígado y lípidos con esas proteínas.
- Ideas pendientes (para Rodrigo): mensaje «Mitos y verdades para mujeres que entrenan» en el Boletín; aviso de hambre en fase lútea para ajustar la dieta sin culpa; decidir si en pantalla se dice «IMC» en vez de «BMI» (hoy aparece BMI en varias tablas, como en su ficha).

## 2026-12-27 · Fotos de la dieta según lo que dice cada comida (pedido de Rodrigo)
- La foto de cada comida sale del texto: sopa, taco, licuado, waffle y sándwich mandan en su línea; «papaya ó piña» o «melón + kéfir» muestran las dos fotos (`elegirFoto`, `tagsLinea`). Un almuerzo sin sopa ya no puede recibir la foto de una sopa.
- Más de 40 fotos nuevas en `platos/` (créditos en `platos/CREDITOS.txt`: no borrar). Sin emojis: si no hay foto se usa un plato neutro.
- Vale para toda dieta subida, dictada o armada. Prueba: `test-fotos.js`.
- «o», «ó» y «/» entre dos comidas distintas: las fotos salen con una «ó» en medio (`alternativas`, `fotosComida`). «Sopa de pollo/verduras» es una sola sopa. Lo que se come junto no lleva «ó».
- 🛑 Error grave corregido: la «ó» al final de una línea («1 sopa ó.» y abajo la carne) se borraba del texto clonado; la persona podía comer las dos cosas. Ahora se conserva y se resalta (`ALT_FIN`, `devolverO`), también «ó» suelta, «(ó)», «/» o al inicio de la línea, y la segunda opción no suma calorías. NUNCA quitar palabras de la dieta del coach.
- Revisión automática: `info.perdidas` compara cada línea del original con la dieta armada y avisa en rojo antes de enviar.
- Piña: foto entera, fácil de reconocer en pequeño.

## 2026-12-28 · Revisión diaria automática · v1798451482
- Revisado: `node --check` de los 7 .js de _dev/src (todo bien); `probar.sh` antes de tocar nada (después de `build.sh`): TODAS LAS PRUEBAS OK; revisión del código nuevo de las fotos de la dieta y la «ó» entre opciones (ALT_FIN, opcionesDe, tagsLinea); el sitio no se pudo abrir desde aquí (WebFetch necesitaba permiso), pero el despliegue de GitHub Pages del commit eba6868 salió «success» y version.json en main muestra 1798451482.
- Arreglos:
  1. 🛑 Dieta subida: una línea que terminaba en «1 u» (1 unidad, p. ej. «Pan integral 1 u») se tomaba como «u» de opción: el texto cambiaba a «Pan integral 1 ó» y la comida de abajo quedaba como otra opción sin sumar calorías. Ahora la «u» después de un número es «unidad» (ALT_FIN con `(?<![\d½¼¾][\s.,]*)`).
  2. Fotos y recetas: «2 u de pan integral» se cortaba en la «u» y quedaba sin foto de pan; ahora `opcionesDe` y la búsqueda de recetas no cortan en la «u» que va después de un número.
  - test-fotos prueba los dos casos (datos inventados).
- Novedades: JISSN oct-2026 (21 atletas mujeres de élite universitarias): proteína de leche 30 min antes de dormir no empeoró el sueño ni la recuperación (≈7,5 h de sueño con todas las bebidas). JISSN may-2026, meta-análisis de 7 ensayos (608 mujeres posmenopáusicas): la creatina sumó ≈370 g de masa magra y 6-8 % más fuerza en prensa, solo junto con pesas. JISSN 2026, revisión de suplementos para ciclismo: la evidencia más fuerte está en el grupo A del Instituto Australiano del Deporte (cafeína, carbos, nitratos, bicarbonato…).
- Ideas pendientes (para Rodrigo): en el Boletín, nota «proteína antes de dormir: no quita el sueño» para atletas; en Revisar dieta, mostrar «unidades» (u) junto a los gramos para que se lea claro; en Mujeres 50+, recordar que la fuerza es la base (cualquier suplemento solo suma con pesas y lo decide su médico).

## 2026-12-29 · Revisión diaria automática · v1798537355
- Revisado: `node --check` de los 7 .js de _dev/src (todo bien); `probar.sh` antes de tocar nada (después de `build.sh`): TODAS LAS PRUEBAS OK; barrido de las 15 pantallas a 412 px buscando cosas que se salgan del ancho (ninguna; las pestañas de Atletas Pro se deslizan a propósito) y mirando capturas de Atletas Pro, Servicios y Negocio; el sitio no se pudo abrir desde aquí (WebFetch necesitaba permiso), pero el despliegue de GitHub Pages del commit de hoy salió «success» y version.json en main muestra 1798537355.
- Arreglos:
  1. «Revisa antes de guardar» (revisarMedidas): ahora también avisa si cintura, abdomen, glúteo, pecho o cuádriceps cambian más de 8 cm (o más de 1,5 cm por semana) desde la evaluación anterior: suele ser un error de tipeo (78 → 87). Solo avisa, no cambia nada.
  2. 🤝 Servicios: «Por cobrar» salía en rojo sobre verde oscuro (casi no se leía); ahora la tarjeta entera es roja (como en Negocio, clase neg-r) con el número dorado, y verde si no se debe nada.
  3. 🏆 Atletas Pro: el subtítulo (categoría · federación) salía gris oscuro sobre verde oscuro; ahora es verde claro legible (.pro-top .mut).
- Novedades: ACSM 2026, nueva postura sobre pesas (MSSE): lo que más importa es la constancia (todos los grupos musculares 2 veces por semana); fuerza ≈80 % de 1RM y 2-3 series; hipertrofia ≈10 series por músculo a la semana; ir al fallo o máquinas vs. peso libre no cambian mucho en adultos sanos. IJSNEM sep-2026 (TUM, 9 personas entrenadas): 40 g de proteína de leche 30 min antes de dormir tras entrenar de noche → durmieron antes y mejor, y menos dolor muscular a las 12-24 h. Performance Enhancement & Health 2026 (3 culturistas naturales): en la preparación bajó la masa magra, pero al mes de terminar volvió; con déficit de ≈500 kcal/día conservaron su músculo.
- Ideas pendientes (para Rodrigo): en Rutinas, contador de «series por músculo a la semana» con la meta de ≈10 (ACSM 2026); en el Boletín, la regla simple de ACSM «2 veces por semana cada músculo» para clientas que empiezan; en Atletas Pro, aviso si el déficit pasa de ≈500 kcal/día en la preparación.

## 2026-12-30 · Revisión diaria automática · v1798623970
- Revisado: `node --check` de los 7 .js de _dev/src (todo bien); `probar.sh` antes de tocar nada (después de `build.sh`): TODAS LAS PRUEBAS OK; revisión de botones de los editores de dietas y rutinas, de los gráficos con pocos datos y del cálculo del tablero (core.js `calcular`); textos en inglés: ninguno nuevo. El sitio no se pudo abrir desde aquí (WebFetch necesitaba permiso), pero el despliegue de GitHub Pages del commit a5dee5c salió «success» y version.json en main muestra 1798623970.
- Arreglos:
  1. Editor de dietas: «Quitar día» borraba al instante un día lleno de alimentos (sin deshacer); ahora pregunta «Se quitará … con sus N alimentos» si el día tiene algo. Un día vacío se quita sin preguntar.
  2. Editor de rutinas: lo mismo con «Quitar día» si tiene ejercicios.
  3. Meta de % graso: con 100 o más el «Peso meta» salía negativo o infinito; ahora solo se calcula entre 0 y 70 % y si no, avisa «anota un número entre 5 y 50». El campo tiene min 5 / max 50.
- Novedades: Frontiers in Nutrition (23-dic-2026), meta-análisis en red de 35 ensayos (607 atletas de deportes intermitentes): proteína + carbos después de entrenar bajó algo el dolor muscular y la CK frente a placebo, pero con las mismas calorías no ganó a los carbos solos (lo que pesa es la energía total; evidencia baja). Estudio cualitativo (15-dic-2026, 9 coaches y 38 atletas recreativos): las decisiones de comida dependen más de la experiencia, el entorno y la cultura que del conocimiento; los atletas se guían por internet y prueba-error.
- Ideas pendientes (para Rodrigo): botón «↩ Deshacer» también en el editor de rutinas (las dietas ya lo tienen al ajustar); en el Boletín, nota «después de entrenar: lo que más importa es comer suficiente en total»; ficha corta «de dónde sacas tus ideas de comida» en la evaluación inicial para conocer las creencias de la clienta.

## 2026-12-31 · Revisión diaria automática · v1798710512
- Revisado: `node --check` de los 7 .js de _dev/src (todo bien); `probar.sh` antes de tocar nada (después de `build.sh`): TODAS LAS PRUEBAS OK; revisión de core.js (`calcular`, `edadEn`, Jackson-Pollock y Marina), salud.js (reglas de ejercicios y alimentos), gráficos con pocos datos y promedios de 🤝 Servicios (sin divisiones entre 0). El sitio no se pudo abrir desde aquí (WebFetch necesitaba permiso), pero el despliegue de GitHub Pages del commit d24b589 salió «success» y version.json en main muestra 1798710512.
- Arreglo:
  1. Fecha de nacimiento: `leerFechaTxt` aceptaba fechas imposibles (31/02, 29/02 en año no bisiesto) y años de 3 cifras; mientras se escribía «08/02/198» se guardaba el año 198 y la edad salía 1800 años. Una fecha futura daba edad negativa y una mal escrita «NaN años». Ahora: año entre 1900 y 2100 y día real del mes; `edadEn` devuelve vacío si la edad sale menor a 0 o mayor a 110 (entonces se usa la edad escrita a mano); en la ficha se lee «Revisa la fecha» y al crear clienta avisa «no puede ser futura».
- Novedades: Nutrients (18-dic-2026), editorial del número especial «nutrición, fatiga y recuperación»: no hay una sola estrategia para todos; individualizar según deporte, intensidad y duración; la recuperación es un programa completo (comida + sueño + descanso + carga), y juzgar por el rendimiento, no solo por marcadores. ACSM Hot Topic (sep-2026), balance de energía en la mujer atleta: la baja disponibilidad de energía (REDs) se detecta primero con tamizaje (no es diagnóstico), educar a atletas, coaches y padres, derivar al médico/nutricionista y no hablar de la comida solo en términos de peso. Frontiers in Sports and Active Living (feb-2026, exploratorio): en corredoras y esquiadoras con LEAF-Q ≥ 8 hubo menos estradiol, progesterona y leptina; un tercio de las atletas tenía amenorrea.
- Ideas pendientes (para Rodrigo): cuestionario corto tipo LEAF-Q (sí/no) en la ficha de atletas mujeres, que solo avise «conviene revisar con su médico»; en el Boletín, nota «la recuperación es comida + sueño + descanso»; en Atletas Pro, recordar el ciclo menstrual como señal de salud (si falta 3 meses, derivar).

## 2026-12-31 · 📋 Hojas de evaluación: hoy vs anterior, registro de 4 y informe anual (pedido de Rodrigo)
- Hoja de hoy (`planillaEvaluacion`): debajo de la tabla, un pie verde oscuro con «¡Mejoraste en N medidas!» o «N por mejorar», la fecha de la evaluación anterior y los días, qué mejoró y qué falta (sin contar lo que quedó igual), la leyenda de colores y una frase de ánimo. Primera evaluación: «este es tu punto de partida».
- 📈 Informe de progreso → «📋 Registro: sus últimas 4 evaluaciones»: 1 página (`DISENOS.registroEvals`) con tabla de las 4 últimas seguidas, cambio con ✓, resumen, 4 gráficos y frase. Se envía como imagen o PDF (`enviarRegistro`).
- 📈 Informe de progreso → «📅 Informe anual» (`menuAnual`): se elige el año (o «Todo su proceso»). Libro con TODAS las evaluaciones del año (tablas de 6 en 6 fechas), página «Cómo te fue» con el análisis escrito para la clienta (`analisisProceso`: grasa y masa magra, peso, medidas que mejoraron, su mejor etapa, constancia y pausas, foco para la próxima etapa; sin productos ni fármacos), fotos antes/ahora y la evolución en fotos de ese año, y la frase al final.
- Frases (`FRASES_CLI`, 93, neutras en género): `fraseNueva()` nunca repite; guarda las usadas en Ajustes (config.frasesUsadas) y, cuando salieron todas, vuelve a empezar sin repetir las 20 últimas.
- Prueba nueva: `test-hojas.js` (datos inventados).

## 2027-01-01 · Revisión diaria automática · v1798796787
- Revisado: `node --check` de los 7 .js de _dev/src (todo bien); `probar.sh` antes de tocar nada (después de `build.sh`): TODAS LAS PRUEBAS OK; revisión del código nuevo de 📋 Hojas de evaluación (pie de la hoja de hoy, registro de 4, informe anual, `analisisProceso`, `fraseNueva`); textos en inglés: ninguno. El sitio no se pudo abrir desde aquí (WebFetch necesitaba permiso), pero el despliegue de GitHub Pages del commit 54eebbb salió «success» y version.json en main muestra 1798796787.
- Arreglos:
  1. Hojas de evaluación (hoja de hoy, evaluación elegante y la del día): el peso y el IMC siempre salían verdes al bajar y rojos al subir, también en clientas con objetivo «subir» (volumen): su avance salía como «Por mejorar: peso». Ahora `bienCambio`: en «subir» subir es ✓ verde, en «mantener» es cambio normal (azul), en «bajar» (o sin objetivo) igual que antes.
  2. Análisis del informe anual: si la primera evaluación no tenía peso, se perdía la comparación de peso; ahora usa la primera y la última que sí lo tienen. La frase «perdiste grasa y no músculo» ya no sale si la masa magra bajó.
  3. Textos: el menú del informe anual ya no dice «análisis escrito para ella» (también hay clientes hombres) y el mensaje de portada no deja «¡Excelente trabajo, !» si el nombre está vacío.
- Novedades: ISSN, postura oficial «Dietas para bajar de peso» (JISSN 2026, Aragon, Campbell, Schoenfeld y col.): proteína 1,2-1,6 g/kg para bajar grasa, 1,6-2,2 g/kg con pesas, 1,9-3,2 g/kg en personas magras entrenadas en déficit; en obesidad calcular con el peso meta; ayuno intermitente y keto no ganan a la restricción continua si calorías y proteína son iguales; medir composición y medidas, no solo la balanza. Camargo y col. 2026 (preprint, bioRxiv/J Appl Physiol): en personas entrenadas, subir el volumen de cuádriceps +120 % no dio más músculo que subirlo +20 % en 8 semanas. Nutrients (17-dic-2026), revisión sobre baja disponibilidad de energía en mujeres: lo principal es comer más energía; que vuelva la menstruación no significa que todo se recuperó (hueso, ánimo, rendimiento se vigilan aparte). IJSNEM (nov-2026, 24 rugbistas): la ferritina no cambia con el ciclo, no hace falta programar el análisis según el ciclo; con carga alta bajó ≈16 %.
- Ideas pendientes (para Rodrigo): en la dieta, mostrar la proteína como g/kg con los rangos de la ISSN (y en obesidad con el peso meta); en Rutinas, aviso si las series semanales de un músculo suben mucho de golpe (más volumen no siempre da más músculo); en Atletas mujeres, nota «recuperar la menstruación es la primera señal, no la última».

## 2027-01-02 · Revisión diaria automática · v1798883210
- Revisado: `node --check` de los 7 .js de _dev/src (todo bien); `probar.sh` antes de tocar nada (después de `build.sh`): TODAS LAS PRUEBAS OK; revisión de dictado.js (cómo lee los números dictados), del panel de 🏆 Atletas Pro (aviso plan vs dieta, ciclo menstrual) y de gráficos con listas vacías (todos protegidos); textos en inglés: ninguno. El sitio no se pudo abrir desde aquí (WebFetch necesitaba permiso), pero el despliegue de GitHub Pages del commit a1668d0 salió «success» y version.json en main muestra 1798883210.
- Arreglos:
  1. Dictado (`numerosEnTexto`): «dos y medio» / «2 y medio» quedaba como «2 y 0.5» (la regla de «y medio» nunca se aplicaba); ahora da 2.5. Además entiende 17, 19, 21-29 («veintidós»), 600-900 y femeninos (quinientas), y «ciento quince» = 115. Solo suma de mayor a menor: «dos y tres huevos» queda «2 y 3 huevos».
  2. Atletas Pro: el aviso de plan vs dieta decía «la dieta da -250 kcal de menos» (doble negativo); ahora «da 250 kcal de menos».
  3. Ciclo menstrual: «Dura (días)» aceptaba 0, negativos o 280 y el día/fase del ciclo salían raros; ahora solo 20-45 días (si no, 28 y avisa). `durCiclo`.
  - test-todo prueba los dos casos (datos inventados).
- Novedades: UNSW / Women in Sport and Activity Journal (15-dic-2026, 48 mujeres 38-50 años en perimenopausia, 12 semanas): pesas 2 veces por semana → ≈1 kg más de masa magra y más fuerza; no cambió la grasa, el hueso ni la glucosa/colesterol en ese plazo. JISSN (25-nov-2026, caso de 1 culturista natural): en la preparación el sueño se fragmentó (eficiencia 93 → 83 %, sueño REM muy bajo) cuando la disponibilidad de energía bajó de ≈25 kcal/kg MLG; sugieren vigilar el sueño junto con fatiga y estimulantes. Biomedical Human Kinetics (27-oct-2026, caso de 1 culturista natural): con disponibilidad de energía 33 kcal/kg MLG perdió muy poca grasa, bajó la fuerza y la libido; se normalizó en la recuperación.
- Ideas pendientes (para Rodrigo): en Atletas Pro, anotar horas y calidad de sueño (1-5) en cada sesión y avisar si baja 2 semanas seguidas en la preparación; en el Boletín, mensaje «perimenopausia: 2 días de pesas ya suman músculo y fuerza»; mostrar la disponibilidad de energía (kcal/kg de masa libre de grasa) en Atletas Pro con una señal amarilla bajo 30 (solo aviso, sin diagnóstico).

## 2027-01-02 · 📲 Enviar evaluación y fotos con 3 comparaciones (pedido de Rodrigo) · v1798902922
- «📊 Enviar evaluación» (Guardar y enviar, y desde el día en «Sus evaluaciones») abre un menú (`enviarEvaluacion`): **Hoy con la anterior** (la hoja verde de siempre, `planillaEvaluacion`), **Hoy con las últimas 4** (`imagenRegistro(cid, 4, hasta)`, 1 página) y **Hoy con todas** (`paginasRegistroTotal`: registro total hasta esa fecha, 6 fechas por página; el resumen, los gráficos y la frase van en la última). Se elige imagen, PDF o guardar; varias páginas → PDF libro o todas las imágenes juntas (`enviarVarias`).
- «📸 Enviar fotos» (collage de la evaluación, el día en «Sus evaluaciones» y el botón nuevo «📲 Enviar» en cada sesión de la pestaña Fotos) abre otro menú (`enviarFotos`): **Solo las de hoy**, **Hoy con la anterior**, **Hoy con las últimas 4** (un bloque por pose, una columna por fecha, la de hoy con borde dorado y «HOY», peso y % graso debajo) y **Hoy con todas** (una página por pose, hasta 12 fechas por página). `fotosPorFecha` junta las sesiones del mismo día y también cuenta las fotos recién tomadas sin guardar; `collageGrilla` dibuja las hojas.
- Se eliminó el botón «Descargar PDF» de la evaluación (era el modelo antiguo y leía el formulario: si estaba vacío, «Hoy» salía todo con «—»).
- `registroEvals` acepta `titSec` y `soloTabla`. Prueba nueva: `test-envios.js` (datos inventados).

## 2027-01-02 · Hoja de hoy: «Antes» a la izquierda y «Hoy» a la derecha (pedido de Rodrigo) · v1798905744
- `planillaEvaluacion`: al dibujar la plantilla se intercambian las dos franjas de columnas (y 360-1116): Antes (x 815-1027 → 550) y Hoy dorada (x 550-815 → 762). Valores: Antes centrado en 659, Hoy en 896. La plantilla jpg no se toca.
- El resto ya iba en orden de tiempo (antes → hoy): hoja elegante, registro de 4, registro total, informe anual y fotos.
