# Pacman: guía para el trabajo automático diario de Claude

Pacman es la app de Rodrigo Chura (coach de nutrición y fitness en Bolivia, cel. 62275500). Está en español, con botones grandes. Funciona en su PC (app de Electron que se actualiza sola desde este sitio), en su celular y en su tablet (navegador). La sincronización pasa por su nube Firebase (pacman-c9179).

## Dónde está cada cosa
- `_dev/src/`: el **código fuente**. Aquí se edita: `index.html` (incluye el CSS), `app.js` (casi todo), `core.js` (cálculos), `disenos.js` (diseños de imágenes y PDF), `dictado.js`, `alimentos.json`.
- La raíz del repo es la **versión publicada**. No se edita a mano: la genera `bash _dev/build.sh`.
- `_dev/pd/`: el `main.js` y el `preload.js` de la app de PC. Los cambios ahí solo llegan con un instalador nuevo, así que **no los toques** en el trabajo automático.
- `_dev/tests/`: pruebas automáticas con Electron (modo PC, datos de prueba).

## Cómo trabajar (siempre en este orden)
1. Edita solo en `_dev/src/`. Después corre `node --check` sobre cada `.js` que cambiaste.
2. `bash _dev/build.sh`: arma la versión web en la raíz.
3. `bash _dev/probar.sh`: tiene que terminar con **TODAS LAS PRUEBAS OK**. Si algo falla, arréglalo o deshaz el cambio (`git checkout -- .`). **Nunca publiques con pruebas fallando.**
4. `bash _dev/publicar.sh "mensaje en español"`: sube a GitHub Pages. Los 3 equipos se actualizan solos.
5. Comprueba que esté en línea: `https://pacmanfitnessbol.github.io/pacman/version.json?t=<número>` tiene que mostrar el número nuevo.
6. Anota lo hecho en `_dev/BITACORA.md` (fecha, versión, cambios, ideas pendientes) y publícalo también.

## Reglas que no se rompen
- Nunca borrar ni cambiar datos de clientas, ni la configuración de Firebase, ni las reglas de la nube.
- Nunca escribir, mostrar ni pedir claves (Gemini, Claude, Firebase) ni contraseñas.
- Nunca activar servicios de pago ni nada que pida tarjeta.
- La IA nunca recibe nombres de clientas (perfil anónimo).
- ESTE REPOSITORIO ES PÚBLICO: nunca escribas aquí (bitácora, pruebas, código, comentarios, archivos de prueba) nombres de clientas, sus medidas, análisis, ciclos, productos ni dietas reales. En las pruebas usa datos inventados («Clienta Demo»). Lo que sea de una clienta se lo dices a Rodrigo en el mensaje del día, no en el repositorio.
- Salud y atletas: tono motivador y de equipo, sin juzgar. Nunca recomendar dosis, ciclos ni fármacos. El informe de la atleta nunca menciona productos (filtro `limpiarAtleta`).
- Cambios pequeños y seguros: como máximo 3 mejoras por día, primero los errores.
- Las funciones grandes nuevas **no se construyen solas**: se proponen a Rodrigo en el informe y él decide.
- Todo en español sencillo.
