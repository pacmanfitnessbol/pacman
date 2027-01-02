/* Pacman — interfaz. Depende de core.js (window.Core). */
{
const C = window.Core;
const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => [...(el || document).querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (x, d = 1) => (x == null || !isFinite(x)) ? '—' : Number(x).toLocaleString('es-BO', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const fmtF = f => { if (!f) return '—'; const [y, m, d] = f.split('-'); return `${+d}/${+m}/${y}`; };
const nid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

function toast(msg, ms = 2600) {
  const t = $('#toast'); t.textContent = msg; t.classList.remove('hide');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.add('hide'), ms);
}
function modal(html, wide) {
  const b = $('#modal-box'); b.className = 'box' + (wide ? ' wide' : ''); b.innerHTML = html;
  $('#modal').classList.remove('hide');
  setTimeout(() => (b.querySelector('input,select,textarea,button.pri') || b).focus?.(), 30);
  return b;
}
const cerrar = () => { $('#modal').classList.add('hide'); $('#modal-box').innerHTML = ''; };
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal' || e.target.dataset.cerrar != null) cerrar(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').classList.contains('hide')) cerrar(); });
function confirmar(titulo, texto, boton = 'Eliminar') {
  return new Promise(res => {
    const b = modal(`<h3>${esc(titulo)}</h3><p>${esc(texto)}</p><div class="row"><button class="pri" id="m-si" style="background:var(--bad);border-color:var(--bad)">${esc(boton)}</button><button data-cerrar>Cancelar</button></div>`);
    b.querySelector('#m-si').onclick = () => { cerrar(); res(true); };
    const obs = new MutationObserver(() => { if ($('#modal').classList.contains('hide')) { obs.disconnect(); res(false); } });
    obs.observe($('#modal'), { attributes: true });
  });
}
const libs = {};
function cargarLib(url) {
  return libs[url] || (libs[url] = new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = url; s.onload = ok; s.onerror = () => { delete libs[url]; no(new Error('No se pudo cargar ' + url)); };
    document.head.appendChild(s);
  }));
}
// librerías incluidas junto al programa (funcionan sin internet)
const PC = !!window.pacman;
// cuadro para escribir (en la PC no existe prompt)
function pedir(txt, val = '') {
  return new Promise(ok => {
    const o = document.createElement('div'); o.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px';
    o.innerHTML = `<div style="background:#fff;border-radius:16px;padding:18px;max-width:520px;width:100%;box-shadow:0 10px 40px rgba(0,0,0,.3)"><p style="margin:0 0 10px;font-weight:700;font-size:17px">${esc(txt)}</p><input style="width:100%;font-size:17px;padding:10px;border:1px solid #ccc;border-radius:10px" value="${esc(val)}"><div class="row" style="margin-top:12px;gap:8px;justify-content:flex-end"><button data-no>Cancelar</button><button class="pri" data-si>Aceptar</button></div></div>`;
    document.body.appendChild(o); const i = o.querySelector('input'); setTimeout(() => { i.focus(); i.select(); }, 30);
    const fin = v => { o.remove(); ok(v); };
    o.querySelector('[data-si]').onclick = () => fin(i.value); o.querySelector('[data-no]').onclick = () => fin(null);
    i.onkeydown = e => { if (e.key === 'Enter') fin(i.value); if (e.key === 'Escape') fin(null); };
  });
}
const LIB = { xlsx: 'lib/xlsx.full.min.js', h2c: 'lib/html2canvas.min.js', pdf: 'lib/jspdf.umd.min.js', docx: 'lib/docx.umd.js', zip: 'lib/jszip.min.js', pdfjs: 'lib/pdf.min.js' };

/* =================== ALMACENAMIENTO =================== */
const S = { clientes: {}, evals: {}, dietas: {}, recetas: {}, alimentos: {}, config: {}, sesiones: {}, precios: {}, rutinas: {}, documentos: {} };
let BASE = null, MODO = 'cargando';
const LKEY = 'nutrisistema-v1';
function estado(txt) { $('#estado').innerHTML = txt ? `<div>${txt}</div>` : ''; }

function listo2() {
  if (CARGADO) return; CARGADO = true; revisarCandado(); pintarSync();
  setTimeout(() => { const c = cfg(); if ((MODO === 'nube' || MODO === 'pc') && c.preciosAuto !== false && usados().size && (!c.preciosFecha || (new Date(C.hoy()) - new Date(c.preciosFecha)) / 864e5 >= 7)) actualizarPrecios(true); }, 5000);
}
async function conectarPC() {
  MODO = 'pc';
  let inf = await pacman.info();
  if (!inf.carpeta) { await elegirCarpetaInicial(inf); inf = await pacman.info(); }
  const todo = await pacman.cargarTodo();
  for (const k in S) S[k] = todo[k] || {};
  fver++; estado('');
  pacman.onCambios(async lista => {
    let n = 0;
    for (const { col, id } of lista) {
      if (!(col in S)) continue;
      const o = await pacman.leer(col, id), act = S[col][id];
      if (o && act) { const { id: _i, ...sinId } = act; if (JSON.stringify(sinId) === JSON.stringify(o)) continue; }
      if (!o && !act) continue;
      if (o) S[col][id] = { ...o, id }; else delete S[col][id];
      if (col === 'alimentos' || col === 'recetas') fver++;
      n++;
    }
    if (n) { cambio(); toast('Datos actualizados desde tu otra PC'); }
  });
  for (const k in S) cambio(k);
  listo2();
}
function elegirCarpetaInicial(inf) {
  return new Promise(res => {
    let hecho = false;
    const abrir = () => {
      const b = modal(`<h3>¿Dónde guardo tus datos?</h3><p>Elige una carpeta. Si eliges una de <b>Google Drive</b> u <b>OneDrive</b>, tus datos aparecerán en todas las PC donde instales Pacman y elijas esa misma carpeta.</p>
        <div class="dl">${inf.sugerencias.map((s, i) => `<button class="it" data-i="${i}" style="text-align:left;display:block;width:100%"><b>${esc(s.nombre)}</b><br><span class="mut small">${esc(s.ruta)}</span></button>`).join('')}
        <button class="it" data-otra="1" style="text-align:left;display:block;width:100%"><b>Elegir otra carpeta…</b></button></div>`, true);
      b.addEventListener('click', async e => {
        const x = e.target.closest('[data-i],[data-otra]'); if (!x) return;
        const ruta = await pacman.usarCarpeta(x.dataset.otra ? undefined : inf.sugerencias[+x.dataset.i].ruta);
        if (ruta) { hecho = true; cerrar(); res(ruta); }
      });
    };
    abrir();
    const obs = new MutationObserver(() => { if ($('#modal').classList.contains('hide') && !hecho) setTimeout(abrir, 50); else if (hecho) obs.disconnect(); });
    obs.observe($('#modal'), { attributes: true });
  });
}
async function conectar() {
  if (!PC) setTimeout(buscarMejorasWeb, 5000);
  if (PC) { await conectarPC(); nubeIniciar(); setTimeout(buscarMejorasWeb, 4000); return; }
  if (!window.claude?.use) { // enlace enviado desde la PC: trae la configuración de la nube
    try { const q = new URLSearchParams(location.search).get('n'); if (q) { const c = JSON.parse(decodeURIComponent(escape(atob(q)))); if (c?.apiKey && c?.projectId) nubeGuardarCfg({ config: c, correo: (nubeCfg() || {}).correo }); history.replaceState(null, '', location.pathname + location.hash); } } catch (e) {}
  }
  if (!window.claude?.use && nubeCfg()) return conectarFB();
  let listo = false;
  setTimeout(() => { if (!listo) estado('Conectando con tu base de datos… (puede tardar unos segundos)'); }, 6000);
  let db = null, uid = null;
  try {
    if (window.claude?.use) {
      const [d, u] = await Promise.all([claude.use('db'), claude.use('user')]);
      db = d; uid = u ? await u.id() : null;
    }
  } catch (e) { db = null; }
  listo = true;
  if (db && uid) {
    BASE = db.doc('data/users/' + uid + '/nutri'); MODO = 'nube';
    const pend = new Set(Object.keys(S));
    const t = setTimeout(() => { if (pend.size) estado('Todavía no se pudo leer todo de la base de datos. Lo que ves puede estar desactualizado.'); }, 10000);
    for (const col of Object.keys(S)) {
      BASE.collection(col).onSnapshot(snap => {
        const o = {}; snap.docs.forEach(d => { o[d.id] = { ...d.data(), id: d.id }; });
        S[col] = o; if (col === 'alimentos' || col === 'recetas') fver++;
        if (!snap.metadata.fromCache) { pend.delete(col); if (!pend.size) { clearTimeout(t); estado(''); listo2(); } }
        cambio(col); pintarSync();
      }, err => { pend.delete(col); estado('No se pudo leer «' + esc(col) + '»: ' + esc(err.message || err.code)); });
    }
  } else {
    MODO = 'local';
    try { const j = JSON.parse(localStorage.getItem(LKEY) || '{}'); for (const k in S) S[k] = j[k] || {}; } catch (e) {}
    fver++;
    estado(window.claude?.use ? `⚠️ Esta es una copia vieja de Pacman dentro de Claude y <b>no se sincroniza</b>. Abre tu Pacman de verdad aquí: <a href="${PAC_WEB}" target="_blank" rel="noopener" style="font-weight:800">${PAC_WEB.replace(/^https:\/\//, '').replace(/\/$/, '')}</a>` : '☁️ Para ver tus clientas, conecta tu nube: <a href="#ajustes">Más → Ajustes → Nube</a>.'); if (!window.claude?.use) setTimeout(() => ir('ajustes'), 300);
    for (const k in S) cambio(k);
    listo2();
  }
}
const colas = {};
async function put(col, obj, remoto) {
  if (col === 'evals' && !remoto && S.clientes?.[obj.cid]?.archivado) { const c0 = S.clientes[obj.cid]; setTimeout(() => put('clientes', { ...c0, archivado: false, noArchivar: true }), 0); }
  obj = JSON.parse(JSON.stringify(obj, (k, v) => k.startsWith('_') ? undefined : v));
  if (!remoto) obj.mt = Date.now();
  S[col][obj.id] = obj;
  if (!remoto) nubeSet(col, obj);
  if (MODO === 'fb') return;
  if (MODO === 'local') { guardarLocal(); return; }
  if (MODO === 'pc') {
    PEND++; pintarSync();
    try { const { id, ...cuerpo } = obj; await pacman.escribir(col, id, cuerpo); }
    catch (e) { toast('No se pudo guardar en la carpeta: ' + (e.message || e), 6000); throw e; }
    finally { PEND--; pintarSync(); }
    return;
  }
  if (MODO !== 'nube') { toast('Espera un momento, conectando…'); return; }
  const key = col + '/' + obj.id;
  const prev = colas[key] || Promise.resolve();
  PEND++; pintarSync();
  const p = prev.then(async () => {
    for (let i = 0; i < 5; i++) {
      try { const { id, ...cuerpo } = obj; await BASE.collection(col).doc(id).set(cuerpo); return; }
      catch (e) {
        if ((e.code === 'resource_exhausted' || e.code === 'unavailable') && i < 4) { await sleep(400 * (i + 1) + Math.random() * 300); continue; }
        toast(e.code === 'quota_exceeded' ? 'La base de datos está llena: elimina datos que no uses.' : 'No se pudo guardar: ' + (e.message || e.code), 5000);
        throw e;
      }
    }
  });
  colas[key] = p.catch(() => {});
  p.finally(() => { PEND--; pintarSync(); }).catch(() => {});
  return p;
}
async function del(col, id, remoto) {
  delete S[col][id];
  if (!remoto) nubeSet(col, { id, borrado: true, mt: Date.now() });
  if (MODO === 'fb') return;
  if (MODO === 'local') { guardarLocal(); return; }
  if (MODO === 'pc') { await pacman.borrar(col, id); return; }
  if (MODO === 'nube') { try { await BASE.collection(col).doc(id).delete(); } catch (e) { toast('No se pudo eliminar: ' + (e.message || e.code)); } }
}
// PC: trae las mejoras publicadas en tu sitio de Netlify (sin reinstalar)
/* ---------- Actualización automática (PC, celular y tablet) ---------- */
// Se aplica sola cuando no estás escribiendo nada; tus datos ya están guardados, no se pierde nada.
let ULT_ACTIVIDAD = Date.now();
['pointerdown', 'keydown', 'input'].forEach(ev => addEventListener(ev, () => { ULT_ACTIVIDAD = Date.now(); }, true));
const momentoSeguro = () => document.hidden || (!document.querySelector('#modal:not(.hide), .modal.on, dialog[open]') && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '') && !(typeof REC !== 'undefined' && REC) && Date.now() - ULT_ACTIVIDAD > 45000);
function aplicarCuandoSeguro(fn) {
  const intentar = () => { if (momentoSeguro()) { try { localStorage.setItem('pacman-actualizado', String(Date.now())); } catch (e) {} fn(); return true; } return false; };
  if (intentar()) return;
  const t = setInterval(() => { if (intentar()) clearInterval(t); }, 15000);
}
let MEJORA_PEND = false;
// una sola descarga a la vez: dos descargas juntas dejaban la carpeta de la PC a medias (sin index.html)
let ACT_WEB = null;
function actWebUnaVez() { return ACT_WEB || (ACT_WEB = Promise.resolve(pacman.actualizarWeb((nubeCfg() || {}).web || '')).finally(() => { setTimeout(() => { ACT_WEB = null; }, 3000); })); }

// 🔄 Actualizar ahora (Ajustes): busca la última versión y, si hay, la pone enseguida
async function actualizarAhora(btn) {
  if (!navigator.onLine) return toast('Sin internet: conéctate y vuelve a tocar');
  if (btn) { btn.disabled = true; btn.textContent = '🔄 Buscando…'; }
  try {
    if (PC) { const v = pacman.actualizarWeb ? await actWebUnaVez() : null; if (v) { try { localStorage.setItem('pacman-actualizado', '1'); } catch (e) {} toast('✨ Actualizando…'); return setTimeout(() => pacman.recargar(), 800); } }
    else { const j = await (await fetch('version.json?t=' + Date.now(), { cache: 'no-store' })).json();
      if (j && +j.v > +(window.PACMAN_V || 0)) { try { const rg = await navigator.serviceWorker?.getRegistration(); await rg?.update(); for (const k of await caches.keys()) await caches.delete(k); localStorage.setItem('pacman-actualizado', '1'); } catch (e) {} toast('✨ Actualizando…'); return setTimeout(() => location.reload(), 800); } }
    toast('✅ Ya tienes la última versión de Pacman', 4000);
  } catch (e) { toast('No se pudo buscar: ' + (e.message || e), 5000); }
  if (btn) { btn.disabled = false; btn.textContent = '🔄 Actualizar ahora'; }
}
async function buscarMejorasWeb() {
  if (MEJORA_PEND || !navigator.onLine) return;
  try {
    if (PC) {
      if (!pacman.actualizarWeb) return;
      const v = await actWebUnaVez();
      if (v) { MEJORA_PEND = true; aplicarCuandoSeguro(() => pacman.recargar()); }
      return;
    }
    if (!window.PACMAN_V || !/^https?:/.test(location.protocol)) return;
    const j = await (await fetch('version.json?t=' + Date.now(), { cache: 'no-store' })).json();
    if (j && +j.v > +window.PACMAN_V) {
      MEJORA_PEND = true;
      aplicarCuandoSeguro(async () => {
        try { const rg = await navigator.serviceWorker?.getRegistration(); await rg?.update(); } catch (e) {}
        location.reload();
      });
    }
  } catch (e) { }
}
setInterval(buscarMejorasWeb, 10 * 60 * 1000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) buscarMejorasWeb(); });
addEventListener('online', () => buscarMejorasWeb());
try { const ta = +localStorage.getItem('pacman-actualizado') || 0; if (ta) localStorage.removeItem('pacman-actualizado'); if (Date.now() - ta < 3 * 60000) { setTimeout(() => toast('✨ Pacman se actualizó solo con las últimas mejoras', 6000), 3000); } } catch (e) {}
/* =================== NUBE: Firebase propio (PC + celular + tablet) =================== */
const QUIERE_ENTRAR = (() => { try { return new URLSearchParams(location.search).get('entrar'); } catch (e) { return null; } })();
const NKEY = 'pacman-nube';
const PAC_WEB = 'https://pacmanfitnessbol.github.io/pacman/';
function qrSvg(txt, px = 230) { try { const q = qrcode(0, 'L'); q.addData(txt); q.make(); const n = q.getModuleCount(), c = px / (n + 8); let r = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) r += `M${((x + 4) * c).toFixed(2)} ${((y + 4) * c).toFixed(2)}h${c.toFixed(2)}v${c.toFixed(2)}h-${c.toFixed(2)}z`; return `<svg viewBox="0 0 ${px} ${px}" width="${px}" height="${px}" style="background:#fff;border-radius:12px"><path d="${r}" fill="#111"/></svg>`; } catch (e) { return ''; } }
const NUBE = { app: null, db: null, auth: null, user: null, on: false, listo: new Set(), pend: 0, error: '', fotosHechas: false };
// tu nube de Pacman ya viene incluida: cualquier equipo nuevo solo pide entrar una vez
const NUBE_FIJA = {"config": {"apiKey": "AIzaSyA9f-rFbtgo4f5KlWF7Ls3IVqoeeL7y554", "authDomain": "pacman-c9179.firebaseapp.com", "projectId": "pacman-c9179", "storageBucket": "pacman-c9179.firebasestorage.app", "messagingSenderId": "1007259983021", "appId": "1:1007259983021:web:d90942ae6b90bc2419ba24"}, "correo": "pacmanfitness@gmail.com", "web": "https://pacmanfitnessbol.github.io/pacman/"};
const nubeCfg = () => { try { return JSON.parse(localStorage.getItem(NKEY) || 'null') || (!window.claude?.use ? NUBE_FIJA : null); } catch (e) { return NUBE_FIJA; } };
const nubeGuardarCfg = o => { try { o ? localStorage.setItem(NKEY, JSON.stringify(o)) : localStorage.removeItem(NKEY); } catch (e) {} if (PC) pacman.nubeCfg?.(o); };
function leerConfigFirebase(txt) {
  const o = {};
  for (const k of ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId']) { const m = String(txt).match(new RegExp('["\']?' + k + '["\']?\\s*:\\s*["\']([^"\']+)["\']')); if (m) o[k] = m[1]; }
  return o.apiKey && o.projectId && o.appId ? o : null;
}
const NCOLS = () => Object.keys(S);
async function nubeIniciar() {
  let cf = nubeCfg();
  if (!cf && PC && pacman.nubeCfg) { cf = await pacman.nubeCfg(); if (cf) try { localStorage.setItem(NKEY, JSON.stringify(cf)); } catch (e) {} }
  if (!cf?.config || !window.FB || NUBE.app) return;
  try {
    NUBE.app = FB.initializeApp(cf.config);
    NUBE.auth = FB.getAuth(NUBE.app);
    NUBE.db = FB.initializeFirestore(NUBE.app, { localCache: FB.persistentLocalCache({ tabManager: FB.persistentMultipleTabManager() }) });
    await new Promise(res => FB.onAuthStateChanged(NUBE.auth, u => { NUBE.user = u; if (u) nubeEscuchar(); pintarSync(); if (VISTA === 'ajustes') renderNube(); res(); }));
    if (!PC) await entrarConEnlace(cf);
  } catch (e) { NUBE.error = e.message || String(e); console.warn('nube', e); }
}
// entrar sin contraseña: enlace al correo (el QR lo pide solo; tocas el enlace del correo en ese mismo equipo)
async function entrarConEnlace(cf) {
  try {
    const correo = localStorage.getItem('pacman-correo-enlace') || cf?.correo || '';
    if (!NUBE.user && FB.isSignInWithEmailLink?.(NUBE.auth, location.href) && correo) {
      await FB.signInWithEmailLink(NUBE.auth, correo, location.href); NUBE.user = NUBE.auth.currentUser;
      history.replaceState(null, '', location.pathname + '#evaluacion'); toast('✅ Listo: este equipo ya quedó conectado a tu Pacman', 6000);
      nubeEscuchar(); if (MODO !== 'fb') setTimeout(() => location.reload(), 1500); return;
    }
    if (!NUBE.user && QUIERE_ENTRAR && correo) { history.replaceState(null, '', location.pathname + location.hash); await pedirEnlace(correo, true); }
  } catch (e) { toast('No se pudo entrar con el enlace: ' + (e.code === 'auth/invalid-action-code' ? 'el enlace ya se usó o venció; pide otro' : e.message || e.code), 7000); }
}
async function pedirEnlace(correo, auto) {
  try { const ult = +localStorage.getItem('pacman-enlace-ult') || 0; if (auto && Date.now() - ult < 5 * 60000) return;
    await FB.sendSignInLinkToEmail(NUBE.auth, correo, { url: location.origin + location.pathname, handleCodeInApp: true });
    localStorage.setItem('pacman-correo-enlace', correo); localStorage.setItem('pacman-enlace-ult', Date.now());
    modal(`<h3>📧 Te mandé un correo</h3><p style="font-size:17px">Abre <b>${esc(correo)}</b> <b>en este mismo equipo</b> y toca el enlace «Iniciar sesión en Pacman». Este equipo quedará conectado para siempre, sin contraseña.</p><p class="small mut">Si no llega en 1 minuto, mira en «Spam» o «Promociones».</p><button class="pri" data-cerrar>Entendido</button>`);
  } catch (e) { toast('No se pudo enviar el correo: ' + (e.code === 'auth/operation-not-allowed' ? 'falta activar «Enlace por correo» en Firebase' : e.message || e.code), 8000); }
}
function nubeSet(col, obj) {
  if (!NUBE.user || !NUBE.db) return;
  const { id, ...cuerpo } = obj;
  // se guarda como texto: Firestore no acepta algunas formas (listas dentro de listas)
  let j = cuerpo.borrado ? '' : JSON.stringify(cuerpo);
  if (j.length > 900000 && cuerpo.texto) j = JSON.stringify({ ...cuerpo, texto: String(cuerpo.texto).slice(0, 200000) + '…' });
  if (j.length > 950000) { console.warn('registro muy grande para la nube', col, id); return; }
  const doc = cuerpo.borrado ? { borrado: true, mt: cuerpo.mt } : { j, mt: cuerpo.mt || 0 };
  NUBE.pend++; pintarSync();
  FB.setDoc(FB.doc(NUBE.db, 'p_' + col, id), doc).catch(e => { NUBE.error = e.message || e.code; toast('No se pudo subir a la nube: ' + NUBE.error, 5000); }).finally(() => { NUBE.pend--; pintarSync(); });
}
// llega un cambio de otro equipo: se guarda aquí sin volver a subirlo
async function nubeAplicar(col, id, d) {
  let r = d; if (d && d.j) { try { r = { ...JSON.parse(d.j), mt: d.mt }; } catch (e) { return 0; } }
  const loc = S[col][id];
  if (r.borrado) { if (loc && (r.mt || 0) >= (loc.mt || 0)) { await del(col, id, true); return 1; } return 0; }
  if (!loc || (r.mt || 0) > (loc.mt || 0)) { await put(col, { ...r, id }, true); return 1; }
  return 0;
}
function nubeEscuchar() {
  if (NUBE.on) return; NUBE.on = true;
  for (const col of NCOLS()) {
    FB.onSnapshot(FB.collection(NUBE.db, 'p_' + col), { includeMetadataChanges: true }, async snap => {
      let n = 0;
      const primera = !NUBE.listo.has(col);
      for (const ch of snap.docChanges()) {
        if (ch.doc.metadata.hasPendingWrites) continue;
        if (ch.type === 'removed') continue;
        n += await nubeAplicar(col, ch.doc.id, ch.doc.data());
      }
      if (primera && !snap.metadata.fromCache) {
        NUBE.listo.add(col);
        const rem = new Map(snap.docs.map(d => [d.id, d.data()]));
        for (const o of Object.values(S[col])) { const r = rem.get(o.id); if (!r || (o.mt || 0) > (r.mt || 0)) nubeSet(col, o); }
        if (NUBE.listo.size === NCOLS().length) { if (MODO === 'fb') { estado(''); listo2(); } setTimeout(limpiezaAuto, 1500); setTimeout(nubeSubirFotos, 3000); if (VISTA === 'ajustes') renderNube(); }
      }
      if (n) { if (col === 'alimentos' || col === 'recetas') fver++; cambio(col); if (!primera) toast('☁️ Datos actualizados desde tu otro equipo'); }
    }, e => { NUBE.error = e.message || e.code; pintarSync(); });
  }
}
// fotos: cada una es un documento (comprimidas, ~100 KB)
async function nubeFotoSet(o) { if (!NUBE.user) return; try { await FB.setDoc(FB.doc(NUBE.db, 'p_fotos', o.id), { data: o.data, cid: o.cid || '', mt: Date.now() }); } catch (e) {} }
async function nubeFotoGet(id) { if (!NUBE.user) return null; try { const d = await FB.getDoc(FB.doc(NUBE.db, 'p_fotos', id)); return d.exists() ? d.data().data : null; } catch (e) { return null; } }
async function nubeFotoDel(id) { if (!NUBE.user) return; try { await FB.deleteDoc(FB.doc(NUBE.db, 'p_fotos', id)); } catch (e) {} }
async function nubeSubirFotos() {
  if (NUBE.fotosHechas || !NUBE.user || MODO === 'fb') return; NUBE.fotosHechas = true;
  const ids = new Set();
  for (const s of Object.values(S.sesiones)) for (const f of fotosDeSesion(s)) ids.add(f.id);
  for (const r of Object.values(S.rutinas)) for (const d of r.dias || []) for (const i of d.items || []) if (i.foto) ids.add(i.foto);
  const hechas = new Set(cfg().nubeFotos || []), falta = [...ids].filter(i => !hechas.has(i));
  if (!falta.length) return;
  let k = 0;
  for (const id of falta) {
    try { const ya = await FB.getDoc(FB.doc(NUBE.db, 'p_fotos', id)); if (!ya.exists()) { const d = await getFoto(id); if (d) await nubeFotoSet({ id, data: d }); } hechas.add(id); k++; } catch (e) { break; }
    if (k % 25 === 0) { estado(`☁️ Subiendo tus fotos a la nube: ${k} de ${falta.length}…`); }
  }
  estado(''); await put('config', { ...cfg(), nubeFotos: [...hechas] });
}
// versión web propia (celular/tablet): la nube es el almacenamiento principal
async function conectarFB() {
  MODO = 'fb';
  estado('Conectando con tu nube…');
  // si no hay internet o la nube tarda, se trabaja con lo último guardado en el equipo
  setTimeout(() => { if (MODO === 'fb' && !CARGADO) { estado(navigator.onLine ? '' : '📴 Sin internet: trabajas con lo último guardado. Se sincroniza al volver la señal.'); listo2(); for (const k in S) cambio(k); } }, 7000);
  await nubeIniciar();
  if (!NUBE.user) {
    estado('Entra con tu correo y contraseña de Pacman para ver tus datos.');
    MODO = 'local';
    try { const j = JSON.parse(localStorage.getItem(LKEY) || '{}'); for (const k in S) S[k] = j[k] || {}; } catch (e) {}
    fver++; for (const k in S) cambio(k); listo2();
    setTimeout(() => ir('ajustes'), 300);
  }
}
async function nubeEntrar(correo, clave, crear) {
  try {
    if (crear) await FB.createUserWithEmailAndPassword(NUBE.auth, correo, clave);
    else await FB.signInWithEmailAndPassword(NUBE.auth, correo, clave);
    toast('☁️ Conectado. Sincronizando…', 4000);
    if (!PC && !window.claude?.use && MODO !== 'fb') { MODO = 'fb'; }
    return true;
  } catch (e) {
    const m = { 'auth/invalid-credential': 'Correo o contraseña incorrectos.', 'auth/wrong-password': 'Contraseña incorrecta.', 'auth/user-not-found': 'Ese correo todavía no tiene acceso: toca «Crear mi acceso».', 'auth/email-already-in-use': 'Ese correo ya tiene acceso: toca «Entrar».', 'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.', 'auth/network-request-failed': 'Sin internet. Intenta cuando tengas conexión.', 'auth/operation-not-allowed': 'Falta activar «Correo electrónico/contraseña» en Firebase → Authentication.' }[e.code];
    toast(m || 'No se pudo entrar: ' + (e.message || e.code), 6000); return false;
  }
}
function renderNube() {
  try { renderRespaldos(); } catch (e) {}
  try { const b = $('#aj-act'); if (b && !b.onclick) b.onclick = () => actualizarAhora(b); } catch (e) {}
  try { renderEquipos(); } catch (e) {}
  const box = $('#aj-nube'); if (!box) return;
  const cf = nubeCfg();
  if (window.claude?.use && !PC) { box.innerHTML = `<p>Esta copia de Pacman se abre dentro de Claude y <b>no se sincroniza</b>. Usa tu Pacman de verdad: <a href="${PAC_WEB}" target="_blank" rel="noopener"><b>${PAC_WEB}</b></a> (o escanea el código QR de la PC en Ajustes → Nube).</p>`; return; }
  if (!cf?.config) {
    box.innerHTML = `<p style="font-size:16px"><b>Este equipo todavía no está conectado a tu nube.</b></p><ol style="font-size:15px;line-height:1.6;padding-left:20px;margin:6px 0 10px"><li>En la <b>PC</b> (o en el celular que ya sincroniza) abre Pacman → <b>Más → Ajustes → Nube</b>.</li><li>Ahí aparece un <b>código QR</b>: escanéalo con la cámara de este equipo.</li><li>Se abre Pacman: entra con tu correo y tu contraseña de Pacman. ¡Listo!</li></ol>
      <details><summary class="small mut">Opción avanzada: pegar la configuración a mano</summary><p class="small">En Firebase → ⚙️ Configuración del proyecto → Tus apps → Pacman, marca «Config», copia el texto y pégalo aquí.</p>
      <textarea id="nb-cfg" rows="7" placeholder="const firebaseConfig = { apiKey: ..., projectId: ..., appId: ... };"></textarea>
      <div class="row" style="margin-top:8px"><button class="pri" id="nb-guardar">Guardar configuración</button></div></details>`;
    $('#nb-guardar').onclick = async () => { const c = leerConfigFirebase($('#nb-cfg').value); if (!c) return toast('No reconozco ese texto. Copia todo el bloque «firebaseConfig».', 5000); nubeGuardarCfg({ config: c }); toast('Configuración guardada'); await nubeIniciar(); renderNube(); };
    return;
  }
  if (!NUBE.app) { box.innerHTML = `<p>Conectando… ${NUBE.error ? `<br><span style="color:var(--bad)">${esc(NUBE.error)}</span>` : ''}</p><button id="nb-reset" class="mini">Cambiar configuración</button>`; $('#nb-reset').onclick = () => { nubeGuardarCfg(null); location.reload(); }; return; }
  if (!NUBE.user) {
    box.innerHTML = `<p>Proyecto <b>${esc(cf.config.projectId)}</b>. Entra con tu correo de Pacman y una contraseña <b>solo para Pacman</b> (no la de Google). La primera vez toca «Crear mi acceso»; en los demás equipos, «Entrar».</p>
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr))"><label>Correo<input id="nb-mail" type="email" value="${esc(cf.correo || 'pacmanfitness@gmail.com')}" autocomplete="username"></label><label>Contraseña de Pacman<input id="nb-clave" type="password" autocomplete="current-password" minlength="6"></label></div>
      <div class="row" style="margin-top:10px"><button class="pri big" id="nb-enlace" style="background:#25a35a;border-color:#25a35a">📧 Entrar sin contraseña (enlace al correo)</button></div>
      <div class="row" style="margin-top:10px"><button class="pri" id="nb-entrar">Entrar</button><button id="nb-crear">Crear mi acceso (solo la primera vez)</button><button class="lnk" id="nb-olvide" style="color:var(--mut)">Olvidé la contraseña</button></div>`;
    const go = async crear => { const m = $('#nb-mail').value.trim(), k = $('#nb-clave').value; if (!m || k.length < 6) return toast('Escribe el correo y una contraseña de al menos 6 caracteres'); nubeGuardarCfg({ ...cf, correo: m }); if (await nubeEntrar(m, k, crear)) { if (MODO === 'fb') location.reload(); } };
    setTimeout(() => { try { $('#nb-clave').scrollIntoView({ block: 'center' }); $('#nb-clave').focus(); } catch (e) {} }, 400);
    $('#nb-enlace').onclick = () => { const m = $('#nb-mail').value.trim(); if (!m) return toast('Escribe tu correo'); pedirEnlace(m, false); };
    $('#nb-entrar').onclick = () => go(false); $('#nb-crear').onclick = () => go(true);
    $('#nb-clave').onkeydown = e => { if (e.key === 'Enter') go(false); };
    $('#nb-olvide').onclick = async () => { try { await FB.sendPasswordResetEmail(NUBE.auth, $('#nb-mail').value.trim()); toast('Te llegó un correo para elegir otra contraseña', 6000); } catch (e) { toast('No se pudo enviar: ' + (e.message || e.code)); } };
    return;
  }
  const subidas = NUBE.listo.size;
  box.innerHTML = `<p>✅ Conectado como <b>${esc(NUBE.user.email)}</b> (proyecto ${esc(cf.config.projectId)}).<br>${subidas < NCOLS().length ? 'Sincronizando por primera vez…' : NUBE.pend ? 'Subiendo cambios…' : 'Todo sincronizado: lo que hagas aquí aparece en tus otros equipos.'}</p>
    ${NUBE.error ? `<p style="color:var(--bad)">${esc(NUBE.error)}</p>` : ''}
    <div style="border-top:1px solid var(--line);margin-top:12px;padding-top:12px"><b>📲 Conectar otro equipo (tablet o celular)</b>
      <div style="display:flex;gap:16px;flex-wrap:wrap;align-items:center;margin-top:8px"><div id="nb-qr"></div><div style="flex:1 1 240px"><p style="margin:0 0 8px;font-size:15px">1. Abre la <b>cámara</b> de la tablet y apunta a este código.<br>2. Toca el enlace que aparece.<br>3. Entra con tu correo y contraseña de Pacman.<br>4. En Chrome toca ⋮ → «Agregar a la pantalla principal».</p>
      <div class="row"><button class="pri" id="nb-wa" style="background:#25a35a;border-color:#25a35a">Enviar por WhatsApp</button><button id="nb-copiar">Copiar enlace</button></div></div></div>
      <details style="margin-top:8px"><summary class="small mut">Dirección de Pacman en internet</summary><input id="nb-web" value="${esc(cf.web || PAC_WEB)}" style="width:100%"></details></div>
    <div class="row" style="margin-top:12px"><button id="nb-salir">Cerrar sesión en este equipo</button></div>`;
  {
    const enlace = () => { let u = $('#nb-web').value.trim() || PAC_WEB; if (!/^https?:\/\//.test(u)) u = 'https://' + u; u = u.replace(/[?#].*$/, '').replace(/\/?$/, '/'); nubeGuardarCfg({ ...nubeCfg(), web: u }); return u + '?n=' + btoa(unescape(encodeURIComponent(JSON.stringify(cf.config)))) + '#evaluacion'; };
    const pintaQR = () => { const l = enlace(); $('#nb-qr').innerHTML = l ? qrSvg(l.replace('#evaluacion', '').replace(/\?n=/, '?entrar=1&n=')) : ''; };
    pintaQR(); $('#nb-web').onchange = pintaQR;
    $('#nb-wa').onclick = () => { const l = enlace(), t = 'Pacman en mi tablet: ' + l; if (PC) pacman.abrirWhatsApp('', t); else window.open('https://wa.me/?text=' + encodeURIComponent(t), '_blank'); };
    $('#nb-copiar').onclick = async () => { const l = enlace(); try { PC ? await pacman.copiar(l) : await navigator.clipboard.writeText(l); toast('Enlace copiado'); } catch (e) { pedir('Copia este enlace:', l); } };
  }
  $('#nb-salir').onclick = async () => { await FB.signOut(NUBE.auth); toast('Sesión cerrada'); if (MODO === 'fb') location.reload(); else renderNube(); };
}
function guardarLocal() { try { localStorage.setItem(LKEY, JSON.stringify(S)); } catch (e) { toast('No se pudo guardar en este navegador'); } }

/* =================== ALIMENTOS =================== */
let BASE_FOODS = [], FOODS = [], FMAP = new Map(), FVER = -1, fver = 0;
function alimentos() {
  if (FVER === fver) return FOODS;
  const ov = S.alimentos, out = [];
  for (const f of BASE_FOODS) {
    const o = ov[f.id];
    if (o && o.del) continue;
    out.push(o ? { ...f, ...o, base: true } : { ...f, base: true });
  }
  for (const id in ov) if (!id.startsWith('b') && !ov[id].del) out.push({ ...ov[id] });
  const m = new Map(out.map(f => [f.id, f]));
  for (const r of Object.values(S.recetas)) {
    const t = C.sumar((r.items || []).map(it => ({ ...C.nutri(m.get(it.fid) || it, it.g), g: +it.g || 0 }))); if (!t.g) continue;
    const k = 100 / t.g;
    out.push({ id: 'r_' + r.id, n: (r.nombre || 'Receta') + ' (1 porción)', c: 'Mis recetas', g: Math.round(t.g / (r.porciones || 1)), k: t.kcal * k, p: t.p * k, ch: t.ch * k, f: t.f * k, ca: t.ca * k, vc: t.vc * k, receta: true });
  }
  FOODS = out; FMAP = new Map(out.map(f => [f.id, f])); FVER = fver; return out;
}
const foodById = id => { alimentos(); return FMAP.get(id); };
// un ítem guarda nombre y valores por 100 g para que la dieta no se rompa si cambia la base
// los valores de la tabla son del alimento crudo: si se sirve cocido se convierte con su factor de cocción
const itemN = it => { const f = foodById(it.fid) || it; return { ...C.nutri(f, C.gramosBase(it, f)), g: +it.g || 0 }; };
const nuevoItem = (f, g, modo) => {
  const un = C.unidadDe(f), cc = C.coccion(f);
  const base = cc && cc.tipo !== 'verdura' ? (cfg().pesoBase || 'cocido') : cc?.def;
  return { fid: f.id, n: f.n, c: f.c, g: Math.round(g * 10) / 10, k: f.k, p: f.p, ch: f.ch, f: f.f, ...(f.u ? { u: f.u, gu: f.g } : {}), modo: un && modo !== 'g' ? 'u' : 'g', ...(cc ? { estado: base } : {}) };
};
const unidadItem = it => it.modo === 'g' ? null : C.unidadDe(foodById(it.fid) || it);
// cantidad para el documento: "2 rebanadas" o "150 g"
const cant = it => { const un = unidadItem(it); if (un) { const x = (+it.g || 0) / un.g; return C.numTxt(x) + ' ' + C.plural(un.u, x); } return Math.round(+it.g || 0) + ' g'; };
const estadoTxt = it => { const f = foodById(it.fid) || it, cc = C.coccion(f); if (!cc) return ''; const e = it.estado || cc.def; return cc.tipo === 'verdura' ? (e === 'cocido' ? 'cocinado' : 'en crudo') : (e === 'cocido' ? 'peso cocido' : 'peso crudo'); };
// nombre para el cliente: "pan molde integral" + "(cocido)"
const nomBase = it => { const n = C.nombreLimpio(it.n); return estadoTxt(it) ? n.replace(/\(\s*(cocid[oa]s?|crud[oa]s?)\s*\)/gi, '').replace(/\b(crud[oa]s?|cocid[oa]s?)\b/gi, '').replace(/\s{2,}/g, ' ').replace(/\s+([,)])/g, '$1').trim() : n; };
const nomItem = it => it.texto || (nomBase(it) + (estadoTxt(it) ? ' (' + estadoTxt(it) + ')' : '') + (it.alt ? ' o ' + it.alt : ''));
// frase completa como en tu molde: "2 rebanadas de pan molde integral"
const textoItem = it => {
  if (it.texto) return it.texto;
  const f = foodById(it.fid) || it, cc = C.coccion(f), e = it.estado || cc?.def;
  const extra = cfg().mostrarCrudo && cc && cc.f !== 1 && e === 'cocido' && !unidadItem(it) ? ` (≈ ${Math.round(C.gramosCrudos(it, f))} g en crudo)` : '';
  return `${cant(it)} de ${nomItem(it)}${extra}`;
};
function totReceta(r) { return C.sumar((r.items || []).map(itemN)); }

/* =================== CLIENTES =================== */
const evalsDe = cid => Object.values(S.evals).filter(e => e.cid === cid).sort((a, b) => a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0);
const ultima = cid => { const e = evalsDe(cid); return e[e.length - 1]; };
const nombreCli = id => S.clientes[id]?.nombre || 'Sin cliente';

/* ---------- Salud ---------- */
const SAL_MEMO = new Map();
function saludDe(c) {
  if (!c || !window.SALUD) return [];
  const t = (c.salud?.texto || '') + '\n' + (c.notas || ''), ig = c.salud?.ignorar || [];
  if (!t.trim()) return [];
  if (!SAL_MEMO.has(t)) SAL_MEMO.set(t, SALUD.detectar(t));
  return SAL_MEMO.get(t).filter(i => !ig.includes(i.l));
}
const chipSal = (i, quitar) => `<span class="${i.nivel === 'antecedente' ? 'am' : i.autorizado ? 'ok' : ''}">${i.nivel === 'antecedente' ? 'antes: ' : ''}${esc(i.l)}${i.autorizado ? ' ✓ autorizado' : ''}${quitar ? `<button data-salq="${esc(i.l)}" title="No es correcto, quitar" aria-label="Quitar">✕</button>` : ''}</span>`;
function bannerSalud(c, ctx) {
  const it = saludDe(c); if (!it.length) return '';
  const act = it.filter(i => i.nivel !== 'antecedente');
  let extra = '';
  if (ctx === 'dieta' && ED && act.some(i => i.k === 'renal')) { const pe = ultima(c.id)?.peso, t = totDia(ED.dias[DIA]); if (pe && t.p) extra = `<li>Proteína de este día: <b>${fmt(t.p / pe, 1)} g por kilo</b>${t.p / pe > 1 ? ' — alta para un problema renal, consúltalo con su médico.' : '.'}</li>`; }
  const cons = ctx === 'lista' ? [] : SALUD.consejos(it);
  return `<div class="banner-sal"><b>🩺 Salud de ${esc(separarNombre(c)[0] || c.nombre)}:</b> <span class="salchips" style="display:inline-flex;margin:0">${it.map(i => chipSal(i)).join('')}</span>
    ${SALUD.necesitaMedico(it) ? '<div style="margin-top:6px"><b>⚠ Pide autorización médica</b> antes de entrenar fuerte o cambiar mucho la dieta.</div>' : ''}
    ${ctx === 'dieta' ? '<div class="small mut" style="margin-top:4px">Los alimentos que chocan con su salud aparecen marcados con ⚠.</div>' : ctx === 'rutina' ? '<div class="small mut" style="margin-top:4px">Los ejercicios que pueden afectarle aparecen marcados con ⚠ y una opción más segura.</div>' : ''}
    ${cons.length || extra ? `<ul>${cons.map(x => `<li>${esc(x)}</li>`).join('')}${extra}</ul>` : ''}
    <div class="small mut" style="margin-top:4px">Pacman avisa con reglas generales; no reemplaza la indicación médica.</div></div>`;
}

const LEGAL = /accion directa|accion popular|accion de|acta de|actas|amparo|habeas|recepcion|registro|proyecto|trabajo individual|trabajo grupal|trabajo final|informe|practica|exposicion|monografia|resolucion|providencia|citacion|memorandum|oposicion|excepcion|imputacion|falsedad|ejecutivo|constitucion|sentencia|codigo|\bley\b|tema \d|derecho|internacional privado|constitucional|procesal|autonomic|juridic|examen de grado|taller de grado|dossier|tesis|universidad|audiencia|procedimiento|procediemiento|penal|ministerio|coronel|cuaderno|juicio|demanda|memorial|juzgado|fiscal|abogad|sentencia|recurso|contrato|tribunal|expediente|proceso|denuncia|querella|apelacion|\bcaso\b|tramite|notari|testimonio|laboral|codigo|\bley\b|decreto|documentos? legal/;
const FIT2 = /desayuno|almuerzo|merienda|cena|comida \d|kcal|calorias|proteina|series|repeticiones|rutina|regimen nutricional|peso corporal|% graso/;
const FIT = /dieta|rutina|evalua|entren|plan |ciclo|semana|comida|gym|fitness|competencia|pose|foto/;
// ordena por nombre sin romperse si alguna clienta o documento quedó sin nombre
const porNombre = (a, b) => String(a?.nombre || '').localeCompare(String(b?.nombre || ''), 'es');
const clientesActivos = () => Object.values(S.clientes).filter(c => !c.archivado);
// carpetas importadas que no son clientas: nombre de Derecho, o solo documentos sin nada de entrenamiento
function esNoClienta(c) {
  if (LEGAL.test(C.norm(c.nombre))) return true;
  if (evalsDe(c.id).length || Object.values(S.dietas).some(d => d.cid === c.id) || Object.values(S.rutinas).some(r => r.cid === c.id) || sesionesDe(c.id).length) return false;
  const docs = Object.values(S.documentos || {}).filter(d => d.cid === c.id);
  if (!docs.length) return false;
  // solo es clienta si algún archivo habla de dieta, rutina, evaluación o comidas
  return !docs.some(d => FIT.test(C.norm((d.titulo || '') + ' ' + (d.carpeta || ''))) || FIT2.test(C.norm(String(d.texto || '').slice(0, 1500))));
}
let LIMP = false;
async function limpiezaAuto() {
  if (LIMP || !CARGADO) return; LIMP = true;
  try {
    if (BASE_FOODS.length) await aplicarRevisionAuto();
    let n = 0, u = 0;
    for (const c of Object.values(S.clientes)) if (!c.archivado && !c.noArchivar && esNoClienta(c)) { await put('clientes', { ...c, archivado: true }); n++; }
    const g = new Map();
    for (const c of clientesActivos()) { const k = C.norm(c.nombre); if (k) g.set(k, [...(g.get(k) || []), c.id]); }
    for (const ids of g.values()) if (ids.length > 1) { await unirClientes(ids); u += ids.length - 1; }
    if (n || u) { toast(`Pacman ordenó tu lista: ${n ? n + (n === 1 ? ' carpeta que no era clienta pasó' : ' carpetas que no eran clientas pasaron') + ' al archivo oculto' : ''}${n && u ? ' y ' : ''}${u ? u + (u === 1 ? ' repetida se unió' : ' repetidas se unieron') : ''}.`, 8000); pintar(false); }
  } catch (e) { console.warn('limpieza', e); } finally { LIMP = false; }
}
const PALETA = ['#0b5d63', '#d9480f', '#5f3dc4', '#2b8a3e', '#c2255c', '#1971c2', '#e67700', '#495057'];
function avatar(c) {
  const ss = typeof sesionesDe === 'function' ? sesionesDe(c.id) : [], s = ss.find(x => x.fotos?.frente?.thumb) || ss.find(x => Object.values(x.fotos || {})[0]?.thumb);
  const th = s ? (s.fotos.frente || Object.values(s.fotos)[0]).thumb : '';
  let h = 0; for (const ch of c.nombre || '') h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const ini = (c.nombre || '?').split(/\s+/).slice(0, 2).map(x => x[0] || '').join('').toUpperCase();
  return `<span class="av" style="background:${PALETA[h % PALETA.length]}">${th ? `<img src="${th}" alt="">` : esc(ini)}</span>`;
}
let SELM = false; const SELC = new Set();
function renderClientes() {
  const q = C.norm($('#cli-q').value);
  const arr = clientesActivos().map(c => ({ c, u: ultima(c.id) }))
    .filter(({ c }) => !q || C.norm(c.nombre).includes(q))
    .sort((a, b) => (b.u?.fecha || '').localeCompare(a.u?.fecha || '') || porNombre(a.c, b.c));
  $('#cli-list').innerHTML = arr.length ? arr.map(({ c, u }) => {
    const ed = C.edadEn(c.fnac) ?? c.edad, sal = saludDe(c).filter(i => i.nivel !== 'antecedente');
    return `<button class="cli${SELC.has(c.id) ? ' sel' : ''}" data-id="${esc(c.id)}">${SELM ? `<span class="ck">${SELC.has(c.id) ? '☑' : '☐'}</span>` : ''}${avatar(c)}<span class="tx"><b>${esc(c.nombre)}</b>
      <span class="mut">${ed != null ? esc(ed) + ' años · ' : ''}${u ? 'última: ' + esc(fmtF(u.fecha)) : 'sin evaluaciones'}${u ? ` · ${fmt(u.peso)} kg${u.grasa != null ? ' · ' + fmt(u.grasa) + ' %' : ''}` : ''}</span>
      ${sal.length ? `<span class="sal">${sal.slice(0, 3).map(i => `<i>⚠ ${esc(i.l)}</i>`).join('')}${sal.length > 3 ? `<i>+${sal.length - 3}</i>` : ''}</span>` : ''}</span></button>`;
  }).join('') : `<div class="card"><p>${Object.keys(S.clientes).length ? 'Ninguna clienta coincide con la búsqueda.' : 'Aún no tienes clientas. Regístralas desde «Evaluación» o importa tus archivos desde «Más → Importar».'}</p></div>`;
  pintarBarraSel(); pintarRevisar();
}
function pintarBarraSel() {
  $('#cli-barra').classList.toggle('hide', !SELM);
  $('#cli-sel').classList.toggle('hide', SELM);
  $('#cli-n').textContent = SELC.size === 1 ? '1 seleccionada' : SELC.size + ' seleccionadas';
  $('#cli-unir').disabled = SELC.size < 2; $('#cli-eliminar').disabled = !SELC.size;
}
// carpetas que no son clientas y nombres repetidos
function gruposRepetidos() {
  const cs = clientesActivos().filter(c => !LEGAL.test(C.norm(c.nombre))), usados = new Set(), gr = [];
  for (const a of cs) {
    if (usados.has(a.id)) continue;
    const g = cs.filter(b => !usados.has(b.id) && (b.id === a.id || mismaPersona(a.nombre, b.nombre)));
    if (g.length > 1) { g.forEach(x => usados.add(x.id)); gr.push(g); }
  }
  return gr;
}
function pintarRevisar() {
  if (SELM) { $('#cli-revisar').innerHTML = ''; return; }
  const no = clientesActivos().filter(c => LEGAL.test(C.norm(c.nombre))), rep = gruposRepetidos(), arch = Object.values(S.clientes).filter(c => c.archivado).length;
  $('#cli-revisar').innerHTML = (no.length ? `<div class="revisa"><span>🧹 <b>${no.length}</b> ${no.length === 1 ? 'carpeta no parece' : 'carpetas no parecen'} clientas (ej. «${esc(no[0].nombre)}»).</span><button class="mini pri" data-rev="no">Ver y quitar</button></div>` : '')
    + (rep.length ? `<div class="revisa"><span>👯 <b>${rep.length}</b> ${rep.length === 1 ? 'nombre aparece' : 'nombres aparecen'} repetido${rep.length === 1 ? '' : 's'} (ej. «${esc(rep[0][0].nombre)}» ×${rep[0].length}).</span><button class="mini pri" data-rev="rep">Revisar y unir</button></div>` : '');
  $('#cli-arch').innerHTML = arch ? `<button class="lnk" style="color:var(--mut)" data-rev="arch">🗄 Archivo oculto (${arch}): carpetas que no son clientas</button>` : '';
}
function verArchivo() {
  const cs = Object.values(S.clientes).filter(c => c.archivado).sort(porNombre);
  const m = modal(`<h3>🗄 Archivo oculto</h3><p>Pacman apartó estas carpetas porque no parecen clientas (no tienen evaluaciones, fotos, dietas ni rutinas). No aparecen en ninguna lista. Si alguna sí es clienta, márcala y toca «Devolver a clientas».</p>
    <div style="display:grid;gap:6px;max-height:50vh;overflow:auto">${cs.map(c => `<label style="display:flex;gap:10px;align-items:center;color:var(--ink);font-size:16px"><input type="checkbox" value="${esc(c.id)}" style="width:22px;height:22px">${esc(c.nombre)}</label>`).join('')}</div>
    <div class="row" style="margin-top:14px"><button class="pri" id="m-dev">Devolver a clientas</button><button id="m-del" style="color:var(--bad)">Eliminar marcadas de Pacman</button><button data-cerrar>Cerrar</button></div>`, true);
  const sel = () => $$('input:checked', m).map(i => i.value);
  m.querySelector('#m-dev').onclick = async () => { const ids = sel(); if (!ids.length) return toast('Marca al menos una'); cerrar(); for (const id of ids) await put('clientes', { ...S.clientes[id], archivado: false, noArchivar: true }); toast('Devueltas a clientas'); renderClientes(); };
  m.querySelector('#m-del').onclick = async () => { const ids = sel(); if (!ids.length) return toast('Marca al menos una'); cerrar(); await eliminarVarias(ids); };
}
$('#cli-arch').addEventListener('click', e => { if (e.target.closest('[data-rev=arch]')) verArchivo(); });
$('#cli-revisar').addEventListener('click', e => {
  const b = e.target.closest('[data-rev]'); if (!b) return;
  if (b.dataset.rev === 'no') {
    const no = clientesActivos().filter(c => LEGAL.test(C.norm(c.nombre)));
    const m = modal(`<h3>🧹 Carpetas que no son clientas</h3><p>Marca las que quieres quitar de Pacman. Tus archivos originales de la PC <b>no se tocan</b>.</p>
      <div style="display:grid;gap:6px;max-height:50vh;overflow:auto">${no.map(c => `<label style="display:flex;gap:10px;align-items:center;color:var(--ink);font-size:16px"><input type="checkbox" checked value="${esc(c.id)}" style="width:22px;height:22px">${esc(c.nombre)}</label>`).join('')}</div>
      <div class="row" style="margin-top:14px"><button class="pri" id="m-ok" style="background:var(--bad);border-color:var(--bad)">Quitar marcadas</button><button data-cerrar>Cancelar</button></div>`, true);
    m.querySelector('#m-ok').onclick = async () => { const ids = $$('input:checked', m).map(i => i.value); cerrar(); await eliminarVarias(ids, true); };
  } else {
    const rep = gruposRepetidos();
    const m = modal(`<h3>👯 Nombres repetidos</h3><p>Cada grupo se une en una sola clienta con todas sus evaluaciones, dietas, rutinas, fotos y archivos. Desmarca los grupos que <b>no</b> son la misma persona.</p>
      <div style="display:grid;gap:8px;max-height:55vh;overflow:auto">${rep.map((g, i) => `<label style="display:flex;gap:10px;align-items:flex-start;color:var(--ink);font-size:15px;border:1px solid var(--line);border-radius:10px;padding:8px 10px"><input type="checkbox" checked value="${i}" style="width:22px;height:22px;flex:none"><span>${g.map(c => `<b>${esc(c.nombre)}</b> <span class="mut small">(${evalsDe(c.id).length} eval.)</span>`).join('<br>')}</span></label>`).join('')}</div>
      <div class="row" style="margin-top:14px"><button class="pri" id="m-ok">Unir marcados</button><button data-cerrar>Cancelar</button></div>`, true);
    m.querySelector('#m-ok').onclick = async () => { const sel = $$('input:checked', m).map(i => rep[+i.value]); cerrar(); toast('Uniendo…', 10000); for (const g of sel) await unirClientes(g.map(c => c.id)); toast(sel.length + ' grupo(s) unidos'); renderClientes(); };
  }
});
async function unirClientes(ids) {
  const cs = ids.map(id => S.clientes[id]).filter(Boolean); if (cs.length < 2) return;
  cs.sort((a, b) => evalsDe(b.id).length - evalsDe(a.id).length || (b.nombre || '').length - (a.nombre || '').length);
  const dest = { ...cs[0] };
  for (const o of cs.slice(1)) {
    for (const [k, v] of Object.entries(o)) if (k !== 'id' && (dest[k] == null || dest[k] === '') && v != null && v !== '') dest[k] = v;
    if ((o.nombre || '').split(' ').length > (dest.nombre || '').split(' ').length) { dest.nombre = o.nombre; delete dest.nom; delete dest.ape; }
    if (o.salud?.texto && o.salud.texto !== dest.salud?.texto) dest.salud = { ...(dest.salud || {}), texto: [dest.salud?.texto, o.salud.texto].filter(Boolean).join('\n') };
    for (const col of ['evals', 'dietas', 'rutinas', 'documentos', 'sesiones']) for (const x of Object.values(S[col] || {})) if (x.cid === o.id) await put(col, { ...x, cid: dest.id });
  }
  await put('clientes', dest);
  for (const o of cs.slice(1)) await del('clientes', o.id);
}
async function eliminarVarias(ids, sinPreguntar) {
  const cs = ids.map(id => S.clientes[id]).filter(Boolean); if (!cs.length) return;
  if (!sinPreguntar && !(await confirmar(`Eliminar ${cs.length} de Pacman`, `Se borrará todo lo de: ${cs.map(c => c.nombre).join(', ')} (evaluaciones, dietas, rutinas, fotos y archivos importados). No se puede deshacer. Tus carpetas originales de la PC no se tocan.`, 'Eliminar todo'))) return;
  toast('Eliminando…', 20000);
  for (const c of cs) await eliminarClienteTodo(c, true);
  SELC.clear(); SELM = false; toast(cs.length === 1 ? 'Eliminada de Pacman' : cs.length + ' eliminadas de Pacman'); renderClientes();
}
$('#cli-sel').onclick = () => { SELM = true; SELC.clear(); renderClientes(); };
$('#cli-cancelar').onclick = () => { SELM = false; SELC.clear(); renderClientes(); };
$('#cli-todas').onclick = () => { const vis = $$('#cli-list .cli').map(b => b.dataset.id); const todas = vis.every(id => SELC.has(id)); vis.forEach(id => todas ? SELC.delete(id) : SELC.add(id)); renderClientes(); };
$('#cli-eliminar').onclick = () => eliminarVarias([...SELC]);
$('#cli-unir').onclick = async () => {
  const cs = [...SELC].map(id => S.clientes[id]).filter(Boolean);
  if (!(await confirmar('Unir en una sola clienta', `Se unirán ${cs.map(c => c.nombre).join(', ')} con todo su historial.`, 'Unir'))) return;
  await unirClientes(cs.map(c => c.id)); SELC.clear(); SELM = false; toast('Unidas'); renderClientes();
};
$('#cli-q').addEventListener('input', renderClientes);
$('#cli-list').addEventListener('click', e => { const b = e.target.closest('.cli'); if (!b) return; if (SELM) { const id = b.dataset.id; SELC.has(id) ? SELC.delete(id) : SELC.add(id); renderClientes(); return; } ir('c-' + b.dataset.id); });

const CAMPOS_CLI = [
  ['nombre', 'Nombre completo'], ['sexo', 'Sexo', 'sel'], ['fnac', 'Fecha de nacimiento', 'date'],
  ['edad', 'Edad (si no tienes la fecha)', 'number'], ['tel', 'Teléfono / WhatsApp'], ['email', 'Correo'], ['ocup', 'Ocupación'],
  ['horaEnt', '⏰ Hora en que entrena (te aviso a esa hora)', 'time'], ['evalCada', '📋 Evaluar cada (días; vacío = lo general)', 'number'],
  ['notas', 'Notas', 'area'],
];
function formCliente(c) {
  return CAMPOS_CLI.map(([k, l, t]) => {
    const v = esc(c[k] ?? '');
    if (t === 'sel') return `<label>${l}<select data-k="${k}"><option value="M"${c.sexo !== 'H' ? ' selected' : ''}>Mujer</option><option value="H"${c.sexo === 'H' ? ' selected' : ''}>Hombre</option></select></label>`;
    if (t === 'area') return `<label style="grid-column:1/-1">${l}<textarea data-k="${k}" rows="2">${v}</textarea></label>`;
    return `<label>${l}<input data-k="${k}" type="${t || 'text'}" value="${v}"></label>`;
  }).join('');
}
const leerForm = el => { const o = {}; $$('[data-k]', el).forEach(i => { o[i.dataset.k] = i.type === 'number' ? (i.value === '' ? null : +i.value) : i.value.trim(); }); return o; };
function carnetUsado() { return false; } // las clientas ya no usan carnet

$('#cli-nuevo').onclick = () => nuevaClientaRapida(c => { CUR = c.id; ir('evaluacion'); setTimeout(() => erCambiarCliente(c.id), 50); });
const nuevoClienteViejo = () => {
  const b = modal(`<h3>Nuevo cliente</h3><div class="grid">${formCliente({})}</div><div class="row" style="margin-top:14px"><button class="pri" id="m-ok">Crear y evaluar</button><button data-cerrar>Cancelar</button></div>`, true);
  b.querySelector('#m-ok').onclick = () => {
    const o = leerForm(b);
    if (!o.nombre) return toast('Escribe el nombre');
    if (carnetUsado(o.carnet)) return toast('Ese carnet ya está registrado');
    const c = { id: nid(), ...o, objetivo: 'bajar', ajuste: -15, factor: 1.2, protKg: 1.6, comidas: 5, grasaKcal: 25, formula: 'iom', creado: C.hoy() };
    put('clientes', c); cerrar(); CUR = c.id; TAB = 'evaluar'; EVD = null; EV_EDIT = null; ir('c-' + c.id);
  };
};

/* ---------- Ficha ---------- */
let CUR = null, TAB = 'tablero', EV_EDIT = null;
function tab(t) {
  TAB = t;
  $$('#f-tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  $$('#v-cliente [data-p]').forEach(p => p.classList.toggle('hide', p.dataset.p !== t));
  renderFicha(true);
}
$('#f-tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) tab(b.dataset.t); });
$('#f-volver').onclick = () => ir('clientes');

function renderFicha(full) {
  const c = S.clientes[CUR];
  if (!c) { $('#f-nombre').textContent = 'Cliente no encontrado'; return; }
  const evs = evalsDe(CUR), ed = C.edadEn(c.fnac) ?? c.edad;
  $('#f-nombre').textContent = c.nombre;
  $('#f-salud').innerHTML = bannerSalud(c, 'ficha');
  $('#f-sub').textContent = [ed != null ? ed + ' años' : '', c.sexo === 'H' ? 'Hombre' : 'Mujer', evs.length + ' evaluaciones'].filter(Boolean).join(' · ');
  { const bg = $('#f-pago'); if (bg) { const ep = estadoPago(c); bg.textContent = ep.k === 'sin' ? '💰 Poner pago' : ep.k === 'mal' ? '💰 Debe' : ep.k === 'pron' ? '💰 ' + ep.txt : '💰 Al día'; bg.className = 'mini' + (ep.k === 'mal' ? ' del' : ''); bg.onclick = () => ep.k === 'sin' ? planPago(c.id) : registrarPago(c.id); bg.oncontextmenu = ev => { ev.preventDefault(); planPago(c.id); }; } }
  { const bp = $('#f-pro'); if (bp) { bp.classList.toggle('hide', c.tipo !== 'comp'); bp.onclick = () => { PRO.cid = c.id; ir('pro'); }; } }
  if (TAB === 'tablero') renderTablero(c, full);
  if (TAB === 'evaluar' && full) renderEvaluar(c);
  if (TAB === 'avance') renderAvance(c);
  if (TAB === 'dietas') renderDietasCli();
  if (TAB === 'datos' && full) $('#cli-form').innerHTML = formCliente(c);
  if (TAB === 'fotos') renderFotos(c, full);
  if (TAB === 'rutinas') renderRutinasCli();
  if (TAB === 'archivo') renderArchivo();
  if (TAB === 'salud') { SAL_VER = SAL_VER && S.documentos[SAL_VER]?.cid === c.id ? SAL_VER : ''; renderSalud(c.id, $('#sal-box')); }
}

/* ---------- Tablero ---------- */
function opciones(sel, lista, val) {
  const has = lista.some(([v]) => +v === +val);
  sel.innerHTML = (has ? '' : `<option value="${esc(val)}">${esc(fmt(val, 2))} — personalizado</option>`) + lista.map(([v, l]) => `<option value="${v}"${+v === +val ? ' selected' : ''}>${fmt(v, 1)} — ${esc(l)}</option>`).join('');
}
function renderTablero(c, full) {
  const u = ultima(c.id);
  const fill = (id, v) => { const el = $(id); if (document.activeElement !== el) el.value = v ?? ''; };
  if (full || !$('#v-cliente [data-p=tablero]').contains(document.activeElement)) {
    fill('#p-objetivo', c.objetivo || 'mantener'); fill('#p-ajuste', c.ajuste ?? C.OBJETIVOS[c.objetivo || 'mantener'][1]);
    opciones($('#p-factor-s'), C.ACTIVIDAD, c.factor || 1.2); fill('#p-factor', c.factor || 1.2);
    opciones($('#p-prot'), C.PROTEINA, c.protKg || 1.6); fill('#p-grasa', c.grasaKcal || 25);
    fill('#p-comidas', c.comidas || 5); fill('#p-formula', c.formula || 'iom');
    fill('#p-meta', c.metaGrasa ?? (c.sexo === 'H' ? 15 : 24));
  }
  if (!u) {
    $('#tb-big').innerHTML = `<div style="grid-column:1/-1"><b style="font-size:20px">Todavía no hay evaluaciones</b><small>Registra la primera en «Nueva evaluación» y aquí verás su gasto calórico, metabolismo y macros.</small></div>`;
    $('#tb-macros').innerHTML = ''; $('#tb-detalle').innerHTML = ''; $('#tb-avisos').innerHTML = ''; return;
  }
  const r = C.calcular(c, u);
  $('#tb-avisos').innerHTML = r.avisos.map(a => `<div class="aviso">${esc(a)}</div>`).join('') + (r.edad == null ? '<div class="aviso">Falta la fecha de nacimiento o la edad (en «Datos personales»): sin ella no se calcula el metabolismo.</div>' : '');
  $('#tb-big').innerHTML = `
    <div class="hl"><small>Calorías objetivo / día</small><b>${fmt(r.get, 0)}</b><small>${esc(C.OBJETIVOS[r.objetivo][0])} (${r.ajuste > 0 ? '+' : ''}${fmt(r.ajuste, 0)} %)</small></div>
    <div><small>Gasto total (TDEE)</small><b>${fmt(r.tdee, 0)}</b><small>BMR × ${fmt(r.factor, 2)}</small></div>
    <div><small>Metabolismo basal (BMR)</small><b>${fmt(r.bmr, 0)}</b><small>${esc({ iom: 'IOM', mifflin: 'Mifflin-St Jeor', katch: 'Katch-McArdle' }[r.formula] || '')}</small></div>
    <div><small>Peso actual → meta</small><b>${fmt(r.peso)} → ${fmt(r.pesoMeta)}</b><small>kg, con ${fmt(r.metaGrasa)} % graso</small></div>
    <div><small>% graso</small><b>${fmt(r.grasa)} %</b><small>${esc(r.fuenteGrasa)}</small></div>
    <div><small>BMI</small><b>${fmt(r.bmi)}</b><small>${esc(C.bmiTexto(r.bmi))}</small></div>`;
  const tot = r.get || 1, m = [['Proteína', r.protG, 4, `${fmt(r.protKg)} g/kg`], ['Carbohidr.', r.chG, 4, ''], ['Grasa', r.fatG, 9, '']];
  $('#tb-macros').innerHTML = m.map(([n, g, k, x]) => `<div class="macro"><span>${n}</span><span class="bar"><i style="width:${Math.min(100, g * k / tot * 100)}%"></i></span><span class="n"><b>${fmt(g, 0)} g</b> <span class="mut small">${fmt(g * k / tot * 100, 0)} %</span></span></div>`).join('')
    + `<p class="small" style="margin:10px 0 0">Por comida (${fmt(r.comidas, 0)}): <b>${fmt(r.kcalComida, 0)} kcal</b> y <b>${fmt(r.protComida, 0)} g</b> de proteína · Agua: <b>${fmt(r.agua)} L/día</b></p>`;
  $('#tb-detalle').innerHTML = `<table>
    <tr><td>Evaluación usada</td><td class="n">${esc(fmtF(u.fecha))}</td></tr>
    <tr><td>Masa grasa / masa magra</td><td class="n">${fmt(r.masaGrasa)} / ${fmt(r.magra)} kg</td></tr>
    <tr><td>BMR: IOM · Mifflin · Katch</td><td class="n">${fmt(r.bmrs.iom, 0)} · ${fmt(r.bmrs.mifflin, 0)} · ${fmt(r.bmrs.katch, 0)}</td></tr>
    ${r.grasaNavy != null ? `<tr><td>% graso por perímetros (Marina EE.UU.)</td><td class="n">${fmt(r.grasaNavy)} %</td></tr>` : ''}
    ${r.grasaJP != null ? `<tr><td>% graso por pliegues (Jackson-Pollock)</td><td class="n">${fmt(r.grasaJP)} %</td></tr>` : ''}
    ${r.icc != null ? `<tr><td>Índice cintura / cadera</td><td class="n">${fmt(r.icc, 2)}</td></tr>` : ''}
    ${r.ice != null ? `<tr><td>Índice cintura / estatura</td><td class="n">${fmt(r.ice, 2)} ${r.ice >= 0.5 ? '<span class="delta-up">(≥ 0,5: riesgo)</span>' : ''}</td></tr>` : ''}
  </table>`;
}
const guardarPlan = debounce(() => { const c = S.clientes[CUR]; if (c) put('clientes', c); }, 700);
function plan(k, v) { const c = S.clientes[CUR]; if (!c) return; c[k] = v; renderTablero(c, false); guardarPlan(); }
$('#p-objetivo').onchange = e => { const c = S.clientes[CUR]; c.ajuste = C.OBJETIVOS[e.target.value][1]; $('#p-ajuste').value = c.ajuste; plan('objetivo', e.target.value); };
$('#p-ajuste').oninput = e => e.target.value !== '' && plan('ajuste', +e.target.value);
$('#p-factor-s').onchange = e => { $('#p-factor').value = e.target.value; plan('factor', +e.target.value); };
$('#p-factor').oninput = e => +e.target.value >= 1 && plan('factor', +e.target.value);
$('#p-factor').onchange = () => opciones($('#p-factor-s'), C.ACTIVIDAD, S.clientes[CUR].factor);
$('#p-prot').onchange = e => plan('protKg', +e.target.value);
$('#p-grasa').oninput = e => +e.target.value > 0 && plan('grasaKcal', +e.target.value);
$('#p-comidas').onchange = e => plan('comidas', +e.target.value);
$('#p-formula').onchange = e => plan('formula', e.target.value);
$('#p-meta').oninput = e => e.target.value !== '' && plan('metaGrasa', +e.target.value);

/* ---------- Evaluar ---------- */
const GRUPOS = { base: 'Datos principales', per: 'Perímetros (cm)', pl: 'Pliegues (mm) — opcional' };
let EVD = null; // borrador
function renderEvaluar(c) {
  const u = ultima(c.id);
  const src = EVD && EVD.cid === c.id ? EVD : (EV_EDIT ? S.evals[EV_EDIT] : { est: u?.est || c.est || '', fecha: C.hoy() });
  $('#ev-fecha').value = src.fecha || C.hoy();
  $('#ev-modo').textContent = EV_EDIT ? 'Editando la evaluación del ' + fmtF(S.evals[EV_EDIT]?.fecha) : (u ? 'Última evaluación: ' + fmtF(u.fecha) : 'Primera evaluación');
  $('#ev-form').innerHTML = Object.entries(GRUPOS).map(([g, t]) => `<fieldset><legend>${t}</legend><div class="grid">${C.MEDIDAS.filter(m => m[3] === g).map(([k, l, un]) =>
    `<label>${esc(l)} <span class="small">(${un})</span><input type="number" step="0.01" inputmode="decimal" id="ev-${k}" data-m="${k}" value="${esc(src[k] ?? '')}" placeholder="${u && u[k] != null && k !== 'est' ? 'antes ' + fmt(u[k]) : ''}"></label>`).join('')}</div></fieldset>`).join('');
  $('#ev-nota').value = src.nota || '';
  $('#ev-guardar').textContent = EV_EDIT ? 'Guardar cambios' : 'Guardar evaluación';
  prevEval();
}
function leerEval() {
  const ev = { fecha: $('#ev-fecha').value || C.hoy(), nota: $('#ev-nota').value.trim() };
  $$('#ev-form [data-m]').forEach(i => { if (i.value !== '') ev[i.dataset.m] = +i.value; });
  if (ev.est) ev.est = C.metros(ev.est);
  return ev;
}
function prevEval() {
  const c = S.clientes[CUR]; if (!c) return;
  const ev = leerEval(), r = C.calcular(c, ev);
  const ant = evalsDe(c.id).filter(e => e.fecha < ev.fecha && e.id !== EV_EDIT).pop();
  const d = (k, inv) => { if (!ant || ant[k] == null || ev[k] == null) return ''; const x = ev[k] - ant[k]; return ` <span class="${(x > 0) !== !!inv ? 'delta-up' : 'delta-dn'} small">${x > 0 ? '+' : ''}${fmt(x)}</span>`; };
  $('#ev-prev').innerHTML = `<div class="row" style="gap:22px">
    <span>BMI <b>${fmt(r.bmi)}</b> <span class="mut small">${esc(C.bmiTexto(r.bmi))}</span></span>
    <span>Peso <b>${fmt(ev.peso)}</b>${d('peso')}</span>
    <span>% graso <b>${fmt(r.grasa)}</b>${ev.grasa != null ? d('grasa') : ''} <span class="mut small">${esc(r.fuenteGrasa)}</span></span>
    <span>Masa magra <b>${fmt(r.magra)} kg</b></span>
    <span>Cintura <b>${fmt(ev.cintura)}</b>${d('cintura')}</span>
    ${r.grasaNavy != null && ev.grasa != null ? `<span class="mut small">Estimado por perímetros: ${fmt(r.grasaNavy)} %</span>` : ''}
  </div>`;
  EVD = { cid: c.id, ...ev, edit: EV_EDIT };
}
$('#v-cliente [data-p=evaluar]').addEventListener('input', prevEval);
$('#ev-limpiar').onclick = () => { EVD = null; EV_EDIT = null; renderEvaluar(S.clientes[CUR]); };
$('#ev-guardar').onclick = async () => {
  const ev = leerEval();
  if (!Object.keys(ev).some(k => !['fecha', 'est', 'nota'].includes(k))) return toast('Escribe al menos una medida', 4000);
  const id = EV_EDIT || nid();
  const dup = evalsDe(CUR).find(e => e.fecha === ev.fecha && e.id !== id);
  if (dup && !(await confirmar('Ya hay una evaluación ese día', `El ${fmtF(ev.fecha)} ya tiene una evaluación. ¿Guardar otra igualmente?`, 'Guardar otra'))) return;
  put('evals', { id, cid: CUR, ...ev, registrado: EV_EDIT ? S.evals[EV_EDIT]?.registrado : new Date().toISOString() });
  toast(EV_EDIT ? 'Evaluación actualizada' : 'Evaluación guardada');
  EVD = null; EV_EDIT = null; tab('tablero');
};

/* ---------- Avance ---------- */
let AV_M = 'peso', AV_TODAS = false;
function renderAvance(c) {
  const evs = evalsDe(c.id);
  if (!evs.length) { $('#av-big').innerHTML = '<div style="grid-column:1/-1">Sin evaluaciones todavía.</div>'; $('#av-chips').innerHTML = ''; $('#av-tabla').innerHTML = ''; $('#chart').innerHTML = ''; return; }
  const ini = evs[0], fin = evs[evs.length - 1], ant = evs[evs.length - 2];
  const ri = C.calcular(c, ini), rf = C.calcular(c, fin);
  const card = (t, a, b, u, sube) => { const x = b != null && a != null ? b - a : null; return `<div><small>${t}</small><b>${fmt(b)}${u}</b><small>${x == null ? '' : `<span class="${(x > 0) === sube ? 'delta-dn' : 'delta-up'}">${x > 0 ? '+' : ''}${fmt(x)}${u}</span> desde ${esc(fmtF(ini.fecha))}`}</small></div>`; };
  $('#av-big').innerHTML = card('Peso', ini.peso, fin.peso, ' kg', false) + card('% graso', ri.grasa, rf.grasa, ' %', false) + card('Masa magra', ri.magra, rf.magra, ' kg', true) + card('Cintura', ini.cintura, fin.cintura, ' cm', false)
    + (ant ? `<div><small>Desde la anterior (${esc(fmtF(ant.fecha))})</small><b>${fin.peso - ant.peso > 0 ? '+' : ''}${fmt(fin.peso - ant.peso)} kg</b><small>${evs.length} evaluaciones en total</small></div>` : '');
  const med = [['peso', 'Peso'], ['grasa', '% graso'], ['_magra', 'Masa magra'], ['_bmi', 'BMI'], ...C.MEDIDAS.filter(m => m[3] !== 'base' || m[0] === 'musculo').map(m => [m[0], m[1]])]
    .filter(([k]) => evs.some(e => valor(c, e, k) != null));
  if (!med.some(m => m[0] === AV_M)) AV_M = 'peso';
  $('#av-chips').innerHTML = med.map(([k, l]) => `<button data-m="${k}" class="${k === AV_M ? 'on' : ''}">${esc(l)}</button>`).join('');
  dibujar(evs.map(e => [e.fecha, valor(c, e, AV_M)]).filter(p => p[1] != null), med.find(m => m[0] === AV_M)?.[1] || '');
  const cols = [['fecha', 'Fecha'], ['peso', 'Peso'], ['grasa', '% graso'], ['_magra', 'Magra'], ['_bmi', 'BMI'], ['cintura', 'Cintura'], ['abdomen', 'Abdomen'], ['gluteo', 'Glúteo']];
  $('#av-tabla').innerHTML = `<thead><tr>${cols.map(([, l], i) => `<th class="${i ? 'n' : ''}">${l}</th>`).join('')}<th></th></tr></thead><tbody>${evs.slice().reverse().slice(0, AV_TODAS ? 1e9 : 15).map(e =>
    `<tr><td>${esc(fmtF(e.fecha))}${e.nota ? ` <span class="mut small" title="${esc(e.nota)}">✎</span>` : ''}</td>${cols.slice(1).map(([k]) => `<td class="n">${fmt(valor(c, e, k))}</td>`).join('')}
    <td class="n" style="white-space:nowrap"><button class="mini" data-ver="${esc(e.id)}">Ver</button> <button class="mini" data-edit="${esc(e.id)}">Editar</button> <button class="mini del" data-del="${esc(e.id)}" aria-label="Eliminar">✕</button></td></tr>`).join('')}</tbody>${evs.length > 15 && !AV_TODAS ? `<tfoot><tr><td colspan="9"><button class="mini" data-todas="1">Ver las ${evs.length} evaluaciones</button></td></tr></tfoot>` : ''}`;
}
function valor(c, e, k) {
  if (k === '_magra') return C.calcular(c, e).magra ?? null;
  if (k === '_bmi') return C.calcular(c, e).bmi ?? null;
  if (k === 'grasa') return C.calcular(c, e).grasa ?? null;
  return e[k] ?? null;
}
$('#av-chips').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { AV_M = b.dataset.m; renderAvance(S.clientes[CUR]); } });
$('#av-tabla').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.todas) { AV_TODAS = true; renderAvance(S.clientes[CUR]); return; }
  if (b.dataset.edit) { EV_EDIT = b.dataset.edit; EVD = null; tab('evaluar'); }
  if (b.dataset.ver) {
    const ev = S.evals[b.dataset.ver];
    modal(`<h3>Evaluación del ${esc(fmtF(ev.fecha))}</h3><table>${C.MEDIDAS.filter(m => ev[m[0]] != null).map(([k, l, u]) => `<tr><td>${esc(l)}</td><td class="n">${fmt(ev[k], 2)} ${u}</td></tr>`).join('')}</table>${ev.nota ? `<p class="small">Nota: ${esc(ev.nota)}</p>` : ''}<button data-cerrar style="margin-top:10px">Cerrar</button>`);
  }
  if (b.dataset.del) {
    const ev = S.evals[b.dataset.del];
    if (await confirmar('Eliminar evaluación', `Se eliminará la evaluación del ${fmtF(ev.fecha)}. No se puede deshacer.`)) { await del('evals', ev.id); renderFicha(true); }
  }
});
function dibujar(pts, titulo) {
  const svg = $('#chart'), W = svg.clientWidth || 600, H = 300, P = { l: 48, r: 16, t: 24, b: 34 };
  if (!pts.length) { svg.innerHTML = ''; return; }
  const ts = pts.map(p => new Date(p[0] + 'T12:00').getTime()), vs = pts.map(p => p[1]);
  let t0 = Math.min(...ts), t1 = Math.max(...ts); if (t0 === t1) { t0 -= 864e5; t1 += 864e5; }
  let v0 = Math.min(...vs), v1 = Math.max(...vs); const pad = (v1 - v0) * 0.15 || 1; v0 -= pad; v1 += pad;
  const x = t => P.l + (t - t0) / (t1 - t0) * (W - P.l - P.r), y = v => P.t + (1 - (v - v0) / (v1 - v0)) * (H - P.t - P.b);
  const ticks = 4, yt = [...Array(ticks + 1)].map((_, i) => v0 + (v1 - v0) * i / ticks);
  const nx = Math.max(2, Math.min(6, Math.floor(W / 120))), xt = [...Array(nx)].map((_, i) => t0 + (t1 - t0) * i / (nx - 1));
  const mes = t => new Date(t).toLocaleDateString('es-BO', { month: 'short', year: '2-digit' });
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = `<text x="${P.l}" y="14" font-size="13" fill="currentColor" font-weight="600">${esc(titulo)}</text>`
    + yt.map(v => `<line x1="${P.l}" x2="${W - P.r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${P.l - 6}" y="${y(v) + 4}" font-size="12" text-anchor="end" fill="var(--mut)">${fmt(v)}</text>`).join('')
    + xt.map(t => `<text x="${x(t)}" y="${H - 10}" font-size="12" text-anchor="middle" fill="var(--mut)">${esc(mes(t))}</text>`).join('')
    + `<polyline fill="none" stroke="var(--pri)" stroke-width="2.5" points="${pts.map((p, i) => x(ts[i]) + ',' + y(p[1])).join(' ')}"/>`
    + pts.map((p, i) => `<circle cx="${x(ts[i])}" cy="${y(p[1])}" r="${pts.length > 40 ? 2.5 : 4}" fill="var(--pri)"><title>${esc(fmtF(p[0]))}: ${fmt(p[1])}</title></circle>`).join('')
    + `<text x="${x(ts.at(-1))}" y="${y(vs.at(-1)) - 9}" font-size="13" font-weight="700" text-anchor="end" fill="var(--pri)">${fmt(vs.at(-1))}</text>`;
}
const chartRO = new ResizeObserver(() => { if (TAB === 'avance' && S.clientes[CUR]) renderAvance(S.clientes[CUR]); });
chartRO.observe($('#chart'));
$('#av-pdf').onclick = () => exportar('pdf', docAvance(S.clientes[CUR]), 'Avance ' + S.clientes[CUR].nombre);

/* ---------- Datos personales ---------- */
$('#cli-guardar').onclick = () => {
  const c = S.clientes[CUR], o = leerForm($('#cli-form'));
  if (!o.nombre) return toast('El nombre no puede quedar vacío');
  if (carnetUsado(o.carnet, c.id)) return toast('Ese carnet ya está registrado en otro cliente');
  put('clientes', { ...c, ...o }); toast('Datos guardados'); renderFicha(false);
};
async function eliminarClienteTodo(c, sinPreguntar) {
  const evs = evalsDe(c.id), ds = Object.values(S.dietas).filter(d => d.cid === c.id), rs = Object.values(S.rutinas).filter(r => r.cid === c.id), docs = Object.values(S.documentos).filter(d => d.cid === c.id), ss = sesionesDe(c.id);
  if (!sinPreguntar && !(await confirmar(`Eliminar a ${c.nombre}`, `Se borrará TODO lo de ${c.nombre} en Pacman: ${evs.length} evaluaciones, ${ds.length} dietas, ${rs.length} rutinas, ${ss.length} sesiones de fotos y ${docs.length} archivos importados. No se puede deshacer. (Tus carpetas originales de la PC no se tocan.)`, 'Eliminar todo'))) return false;
  if (!sinPreguntar) toast('Eliminando…', 10000);
  for (const x of evs) await del('evals', x.id);
  for (const x of ds) await del('dietas', x.id);
  for (const x of rs) { for (const d of x.dias || []) for (const i of d.items) if (i.foto) await delFoto(i.foto); await del('rutinas', x.id); }
  for (const x of docs) await del('documentos', x.id);
  for (const x of ss) { for (const f of fotosDeSesion(x)) await delFoto(f.id); await del('sesiones', x.id); }
  await del('clientes', c.id); if (!sinPreguntar) toast(`${c.nombre} fue eliminada de Pacman`); return true;
}
$('#cli-borrar').onclick = async () => { if (await eliminarClienteTodo(S.clientes[CUR])) ir('clientes'); };
$('#f-borrar').onclick = async () => { if (await eliminarClienteTodo(S.clientes[CUR])) ir('clientes'); };

/* =================== DIETAS =================== */
const NOMBRES_COMIDAS = { 3: ['Desayuno', 'Almuerzo', 'Cena'], 4: ['Desayuno', 'Almuerzo', 'Merienda', 'Cena'], 5: ['Desayuno', 'Media mañana', 'Almuerzo', 'Merienda', 'Cena'], 6: ['Desayuno', 'Media mañana', 'Almuerzo', 'Merienda', 'Cena', 'Colación nocturna'] };
function listaDietas(arr, conCliente) {
  return arr.length ? arr.sort((a, b) => (b.mod || '').localeCompare(a.mod || '')).map(d => {
    const t = totDia(d.dias?.[0]);
    return `<div class="it"><b>${esc(d.titulo || 'Dieta')}${conCliente ? ' — ' + esc(nombreCli(d.cid)) : ''}</b><span class="mut small">${esc(fmtF(d.fecha))} · ${(d.dias || []).length} día(s) · ${fmt(t.kcal, 0)} kcal</span>
      <button class="mini" data-abrir="${esc(d.id)}">Abrir</button><button class="mini" data-dup="${esc(d.id)}">Duplicar</button><button class="mini del" data-borrar="${esc(d.id)}" aria-label="Eliminar">✕</button></div>`;
  }).join('') : '<div class="card">Aún no hay dietas.</div>';
}
/* ---- dietas agrupadas por clienta: última dieta + historial ---- */
const esDocDieta = d => d.tipo === 'dieta' || (d.texto && /desayuno|almuerzo|comida 1|colaci/i.test(String(d.texto).slice(0, 3000)));
function historialDietas(cid) {
  const p = Object.values(S.dietas).filter(d => (d.cid || '') === cid).map(d => ({ k: 'p', id: d.id, titulo: d.titulo || 'Dieta', fecha: d.fecha || '', mod: d.mod || '', kcal: totDia(d.dias?.[0]).kcal, dias: (d.dias || []).length }));
  const w = cid ? Object.values(S.documentos || {}).filter(d => d.cid === cid && esDocDieta(d)).map(d => ({ k: 'w', id: d.id, titulo: d.titulo || 'Dieta (Word)', fecha: d.fecha || '', mod: '' })) : [];
  return [...p, ...w].sort((a, b) => (b.fecha || '').localeCompare(a.fecha || '') || (b.mod || '').localeCompare(a.mod || ''));
}
let DT_ABIERTO = new Set();
function filaHist(h) {
  return `<div class="dh"><span>${h.k === 'w' ? '📄' : '🥗'} <b>${esc(h.titulo)}</b> <span class="mut small">${esc(fmtF(h.fecha))}${h.k === 'p' ? ' · ' + (h.kcal ? fmt(h.kcal, 0) + ' kcal' : 'vacía') : ' · archivo Word'}</span></span>
    <span class="row" style="gap:6px"><button class="mini" data-dv="${h.k}:${esc(h.id)}">👁 Ver</button><button class="mini" data-dn="${h.k}:${esc(h.id)}">🔁 Nueva desde esta</button><button class="mini del" data-dx="${h.k}:${esc(h.id)}" aria-label="Eliminar">✕</button></span></div>`;
}
function tarjetaDietas(cid, abierta) {
  const hs = historialDietas(cid), u = hs[0], nom = cid ? nombreCli(cid) : '📋 Plantillas (sin clienta)';
  return `<div class="card dcli" style="margin-bottom:12px"><div class="row" style="align-items:baseline"><b style="font-size:19px;margin-right:auto">${esc(nom)}</b><span class="mut small">${hs.length} dieta${hs.length === 1 ? '' : 's'}</span></div>
    ${u ? `<div style="margin:6px 0 10px">Última: <b>${u.k === 'w' ? '📄 ' : ''}${esc(u.titulo)}</b> <span class="mut">· ${esc(fmtF(u.fecha))}${u.k === 'p' ? ' · ' + (u.kcal ? fmt(u.kcal, 0) + ' kcal' : 'vacía') : ''}</span></div>` : '<div class="mut" style="margin:6px 0 10px">Todavía no tiene dietas.</div>'}
    <div class="row" style="gap:8px">${u ? `<button data-dv="${u.k}:${esc(u.id)}">👁 Ver</button><button class="pri" data-dn="${u.k}:${esc(u.id)}">🔁 Nueva desde esta</button><button data-dc="${u.k}:${esc(u.id)}" style="background:#d9480f;border-color:#d9480f;color:#fff">🎤 Dictar cambios</button>${cid && analisisDe(cid).length ? `<button data-dz="${esc(cid)}" style="background:#7048e8;border-color:#7048e8;color:#fff">🩺 Ajuste según análisis</button>` : ''}` : ''}</div><div class="row" style="gap:14px;margin-top:6px"><button class="lnk" style="color:var(--pri);font-weight:700" data-dd="${esc(cid)}">🎤 Dictar nueva</button>${iaLista() && cid ? `<button class="lnk" style="color:#7048e8;font-weight:700" data-dia="${esc(cid)}">🤖 Sugerida por IA</button>` : ''}${hs.length > 1 ? `<button class="lnk" style="color:var(--pri);font-weight:700" data-dh="${esc(cid)}">📂 Historial (${hs.length})</button>` : ''}</div>
    ${abierta && hs.length > 1 ? `<div class="dhl">${hs.map(filaHist).join('')}</div>` : ''}</div>`;
}
const renderDietasCli = () => { $('#cd-lista').innerHTML = tarjetaDietas(CUR, true); };
const renderDietas = () => {
  renderModelosDietas();
  const q = C.norm($('#dt-q').value || '');
  let cids = [...new Set([...Object.values(S.dietas).filter(d => d.cid).map(d => d.cid), ...Object.values(S.documentos || {}).filter(d => d.cid && esDocDieta(d)).map(d => d.cid)])].filter(cid => !cid || (S.clientes[cid] && !S.clientes[cid].archivado));
  if (q) { cids = clientesActivos().filter(c => C.norm(c.nombre).includes(q)).map(c => c.id); }
  cids.sort((a, b) => (a === '') - (b === '') || (historialDietas(b)[0]?.fecha || '').localeCompare(historialDietas(a)[0]?.fecha || ''));
  $('#dt-lista').innerHTML = cids.length ? cids.slice(0, q ? 30 : 60).map(cid => tarjetaDietas(cid, DT_ABIERTO.has(cid) || (q && cids.length === 1))).join('') : `<div class="card">${q ? 'No encontré esa clienta.' : 'Aún no hay dietas. Toca «🎤 Dictar dieta» o «+ Nueva dieta».'}</div>`;
};
$('#dt-q').addEventListener('input', debounce(renderDietas, 200));
function copiaDieta(d, cid) { const x = JSON.parse(JSON.stringify(d)); x.id = nid(); x.cid = cid ?? d.cid ?? ''; x.titulo = 'Dieta ' + fmtF(C.hoy()); x.fecha = C.hoy(); x.mod = new Date().toISOString(); delete x.mt; return x; }
function dietaDeWord(doc) {
  const { comidas, faltan } = comidasDeDictado(DICTADO.leerDieta(String(doc.texto || ''), C, alimentos()));
  return { id: nid(), cid: doc.cid || '', titulo: 'Dieta ' + fmtF(C.hoy()), fecha: C.hoy(), kcal: 0, dias: agruparOpciones(comidas.length ? comidas : [{ nombre: 'Desayuno', items: [] }]),
    notas: (S.config.main?.notas || 'Tomar bastante agua durante el día (en promedio 3 litros).'), vercal: verCalDef(), revisar: faltan, mod: new Date().toISOString() };
}
const verDocTexto = d => modal(`<div class="row" style="margin-bottom:8px"><h3 style="margin:0 auto 0 0">📄 ${esc(d.titulo)}</h3><button data-cerrar>Cerrar</button></div><pre style="white-space:pre-wrap;font:15px/1.5 Inter,sans-serif;max-height:70vh;overflow:auto">${esc(d.texto || 'Este archivo no tiene texto guardado.')}</pre>`, true);
async function accionDietas(e) {
  const b = e.target.closest('button'); if (!b) return;
  const par = x => { const [k, id] = String(x).split(':'); return { k, id, obj: k === 'w' ? S.documentos[id] : S.dietas[id] }; };
  if (b.dataset.dh != null) { const cid = b.dataset.dh; DT_ABIERTO.has(cid) ? DT_ABIERTO.delete(cid) : DT_ABIERTO.add(cid); VISTA === 'cliente' ? renderDietasCli() : renderDietas(); return; }
  if (b.dataset.dz) return ajusteDietaAnalisis(b.dataset.dz);
  if (b.dataset.dd != null) return dictarDietaNueva(b.dataset.dd);
  if (b.dataset.dia) return iaDietaSugerida(b.dataset.dia);
  if (b.dataset.dv) { const { k, id, obj } = par(b.dataset.dv); if (!obj) return; return k === 'w' ? verDocTexto(obj) : ir('d-' + id); }
  if (b.dataset.dn) { const { k, obj } = par(b.dataset.dn); if (!obj) return; const d = k === 'w' ? dietaDeWord(obj) : copiaDieta(obj); await put('dietas', d); ir('d-' + d.id); toast(k === 'w' ? 'Pasé la dieta del Word a Pacman. Revísala y ajusta lo que haga falta.' : 'Copia lista: cambia lo que quieras', 5000); return; }
  if (b.dataset.dc) { const { k, obj } = par(b.dataset.dc); if (!obj) return; return dictarCambios(k === 'w' ? dietaDeWord(obj) : copiaDieta(obj), true); }
  if (b.dataset.dx) {
    const { k, id, obj } = par(b.dataset.dx); if (!obj) return;
    if (!(await confirmar('Eliminar dieta', `Se eliminará «${obj.titulo || 'Dieta'}» de Pacman${k === 'w' ? ' (tu archivo original de la PC no se toca)' : ''}.`))) return;
    await del(k === 'w' ? 'documentos' : 'dietas', id); toast('Eliminada'); VISTA === 'cliente' ? renderDietasCli() : renderDietas();
  }
}
$('#dt-lista').addEventListener('click', accionDietas);
async function accionDieta(e) {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.abrir) ir('d-' + b.dataset.abrir);
  if (b.dataset.dup) { const d = JSON.parse(JSON.stringify(S.dietas[b.dataset.dup])); d.id = nid(); d.titulo = 'Dieta ' + fmtF(C.hoy()); d.fecha = C.hoy(); d.mod = new Date().toISOString(); await put('dietas', d); ir('d-' + d.id); }
  if (b.dataset.borrar) { const d = S.dietas[b.dataset.borrar]; if (await confirmar('Eliminar dieta', `Se eliminará «${d.titulo || 'Dieta'}».`)) { await del('dietas', d.id); cambio('dietas'); } }
}
$('#cd-lista').addEventListener('click', accionDietas);
function nuevaDieta(cid) {
  const c = S.clientes[cid], u = c && ultima(cid), r = c && u ? C.calcular(c, u) : null;
  const n = c?.comidas || 5;
  const d = { id: nid(), cid: cid || '', titulo: 'Dieta ' + fmtF(C.hoy()), fecha: C.hoy(), kcal: r?.get ? Math.round(r.get / 10) * 10 : 1800,
    dias: [{ nombre: 'Lunes a sábado', comidas: (NOMBRES_COMIDAS[n] || NOMBRES_COMIDAS[5]).map(x => ({ nombre: x, items: [] })) }],
    notas: S.config.main?.notas || 'Tomar bastante agua durante el día (en promedio 3 litros).\nDomingo: libre sin excesos.', vercal: verCalDef(), mod: new Date().toISOString() };
  put('dietas', d); ir('d-' + d.id);
}
$('#cd-nueva').onclick = () => nuevaDieta(CUR);
$('#dt-nueva').onclick = () => {
  const cs = clientesActivos().sort(porNombre);
  const b = modal(`<h3>Nueva dieta</h3><label>¿Para qué cliente?<select id="m-cli"><option value="">Sin cliente (plantilla)</option>${cs.map(c => `<option value="${esc(c.id)}">${esc(c.nombre)}</option>`).join('')}</select></label><div class="row" style="margin-top:14px"><button class="pri" id="m-ok">Crear</button><button data-cerrar>Cancelar</button></div>`);
  b.querySelector('#m-ok').onclick = () => { const v = b.querySelector('#m-cli').value; cerrar(); nuevaDieta(v); };
};

const nuevaEnBlanco = $('#dt-nueva').onclick;
$('#dt-clonar').onclick = () => $('#dt-cargar').click();
$('#dt-fotos').onclick = () => verFotosComida();
['#av-informe', '#fo-informe', '#f-informe'].forEach(q => { const b = $(q); if (b) b.onclick = () => menuInforme(CUR); });
$('#dt-nueva').onclick = () => {
  const hayM = Object.values(S.dietas).some(d => !d.cid);
  const m = modal(`<h3>➕ Nueva dieta</h3><p class="mut small" style="margin:0 0 10px">¿Cómo la quieres armar?</p><div style="display:grid;gap:8px">
    <button class="big" data-nd="hoja" style="text-align:left;background:#0b5d63;border-color:#0b5d63;color:#fff">📝 Hoja de dieta (como mi Word)<br><span class="small" style="font-weight:400">Escribes o dictas a tu manera; Pacman suma proteína, CH, grasa y kcal, y la ajusta a su meta.</span></button>
    <button class="big" data-nd="dictar" style="text-align:left;background:#d9480f;border-color:#d9480f;color:#fff">🎤 Dictarla<br><span class="small" style="font-weight:400">Hablas de corrido y Pacman arma todo con calorías.</span></button>
    <button class="big" data-nd="ia" style="text-align:left;background:#7048e8;border-color:#7048e8;color:#fff">🤖 Sugerida por la IA<br><span class="small" style="font-weight:400">Según su evaluación, objetivo y salud (ej. prediabetes, 6 comidas).</span></button>
    ${hayM ? '<button class="big" data-nd="modelo" style="text-align:left">⭐ Desde una de mis dietas modelo<br><span class="small mut" style="font-weight:400">Se ajusta sola a sus calorías.</span></button>' : ''}
    <button class="big" data-nd="subir" style="text-align:left">📥 Subir Word o foto<br><span class="small mut" style="font-weight:400">Clonar tal cual con el diseño nuevo, o convertir a alimentos.</span></button>
    <button class="big" data-nd="blanco" style="text-align:left">✍️ En blanco<br><span class="small mut" style="font-weight:400">Escribes alimento por alimento.</span></button></div>
    <div class="row" style="margin-top:10px"><button data-cerrar>Cancelar</button></div>`);
  m.onclick = e => { const b = e.target.closest('[data-nd]'); if (!b) return; cerrar(); const k = b.dataset.nd;
    if (k === 'hoja') abrirHoja({}); else if (k === 'dictar') dictarDietaNueva(''); else if (k === 'ia') iaDietaSugerida(); else if (k === 'subir') $('#dt-cargar').click(); else if (k === 'blanco') nuevaEnBlanco();
    else { const ms = Object.values(S.dietas).filter(d => !d.cid); const m2 = modal(`<h3>⭐ Elige el modelo</h3><div style="display:grid;gap:6px">${ms.map(d => `<button data-um="${esc(d.id)}" style="text-align:left">${esc(d.titulo || 'Dieta')}</button>`).join('')}</div><div class="row" style="margin-top:10px"><button data-cerrar>Cancelar</button></div>`); m2.onclick = ev => { const x = ev.target.closest('[data-um]'); if (x) { cerrar(); usarModelo('dieta', x.dataset.um); } }; } };
};
/* ---------- Editor ---------- */
let ED = null, DIA = 0;
function totDia(dia) { return C.sumar((dia?.comidas || []).flatMap(c => c.items.map(itemN))); }
// 📊 tarjeta de arriba: lo que necesita según su evaluación y lo que da cada día/menú de la dieta (solo la ve el coach)
function resumenDieta() {
  if (!ED?.dias?.length) return '';
  const mc = ED.cid ? metaClienta(ED.cid) : null, pc = (g, k, t) => t ? Math.round(g * k / t * 100) : 0;
  const filas = ED.dias.map((d, i) => { const t = totDia(d); return `<tr${i === DIA ? ' style="background:#eef7f3"' : ''}><td style="font-size:13px;max-width:120px">${esc(d.nombre || 'Día ' + (i + 1))}</td><td class="n"><b>${fmt(t.kcal, 0)}</b></td><td class="n" style="white-space:nowrap">${fmt(t.p, 0)} g<br><span class="mut small">${pc(t.p, 4, t.kcal)}%</span></td><td class="n" style="white-space:nowrap">${fmt(t.ch, 0)} g<br><span class="mut small">${pc(t.ch, 4, t.kcal)}%</span></td><td class="n" style="white-space:nowrap">${fmt(t.f, 0)} g<br><span class="mut small">${pc(t.f, 9, t.kcal)}%</span></td></tr>`; }).join('');
  const meta = mc ? `<tr style="color:#0b5d63"><td><b>🎯 Necesita</b></td><td class="n"><b>${fmt(mc.kcal, 0)}</b></td><td class="n">${fmt(mc.p, 0)} g</td><td class="n">${fmt(mc.ch, 0)} g</td><td class="n">${fmt(mc.f, 0)} g</td></tr>` : '';
  const dia = ED.dias[DIA], porComida = (dia?.comidas || []).map(c => { const t = C.sumar(c.items.map(itemN)); return `${esc(c.nombre)} <b>${fmt(t.kcal, 0)}</b>`; }).join(' · ');
  const rec = (ED.recetas || []).map(r => `📖 ${esc(r.nombre)}: ${fmt(r.tot.kcal, 0)} kcal${r.porciones > 1 ? ` · ${esc(String(r.porciones).replace('.', ','))} porciones → <b>${fmt(r.porcion.kcal, 0)} kcal</b>${r.gPorcion ? ` · ≈${r.gPorcion} g` : ''} (P ${fmt(r.porcion.p, 0)} · CH ${fmt(r.porcion.ch, 0)} · G ${fmt(r.porcion.f, 0)}) c/u` : ` (P ${fmt(r.tot.p, 0)} · CH ${fmt(r.tot.ch, 0)} · G ${fmt(r.tot.f, 0)})`}`).join('<br>');
  return `<div class="card" style="margin:8px 0;padding:12px 14px;border-left:5px solid #0b5d63"><b>📊 Resumen de la dieta</b> <span class="mut small">(solo tú lo ves)</span>
    ${mc ? `<div class="small mut" style="margin:4px 0">Según su evaluación del ${esc(fmtF(mc.fecha))}: ${esc(mc.obj)} · ${esc(mc.act)}</div>` : ED.cid ? '<div class="small mut" style="margin:4px 0">Hazle una evaluación para saber cuánto necesita.</div>' : ''}
    <div style="overflow-x:auto"><table class="tb" style="width:100%;font-size:14px;margin-top:6px"><thead><tr><th></th><th class="n">Kcal</th><th class="n">Prot</th><th class="n">Carbos</th><th class="n">Grasa</th></tr></thead><tbody>${meta}${filas}</tbody></table></div>
    ${porComida ? `<div class="small" style="margin-top:8px">🍽 ${esc(dia.nombre || '')}: ${porComida}</div>` : ''}${rec ? `<div class="small" style="margin-top:8px">${rec}</div>` : ''}</div>`;
}
function objetivos() {
  const c = S.clientes[ED.cid], u = c && ultima(c.id), r = c && u ? C.calcular(c, u) : null;
  const kcal = (ED.kcalManual && +ED.kcal) || r?.get || +ED.kcal || 0; // sigue «Su plan» salvo que escribas tus kcal a mano
  const protG = r?.protG || kcal * 0.25 / 4, fatG = kcal * ((c?.grasaKcal || 25) / 100) / 9;
  return { kcal, p: protG, f: fatG, ch: Math.max(0, (kcal - protG * 4 - fatG * 9) / 4) };
}
function abrirDieta(id) {
  if (S.dietas[id]?.hoja) return abrirHoja({ id });
  const d = S.dietas[id];
  if (!d) { $('#ed-titulo-h').textContent = 'Dieta no encontrada'; return; }
  ED = JSON.parse(JSON.stringify(d)); DIA = 0; PER = { modo: 'todos', undo: [], cambios: '', pedido: {}, libre: 0 };
  const cs = clientesActivos().sort(porNombre);
  $('#ed-cli').innerHTML = `<option value="">Sin cliente (plantilla)</option>` + cs.map(c => `<option value="${esc(c.id)}"${c.id === ED.cid ? ' selected' : ''}>${esc(c.nombre)}</option>`).join('');
  $('#ed-titulo').value = ED.titulo || ''; $('#ed-fecha').value = ED.fecha || C.hoy(); { const mc = ED.cid && !ED.kcalManual ? metaClienta(ED.cid) : null; $('#ed-kcal').value = mc ? Math.round(mc.kcal) : (ED.kcal || ''); }
  $('#ed-notas').value = ED.notas || ''; $('#ed-vercal').checked = !!ED.vercal; $('#ed-dur').value = durDieta(ED) || ''; $('#ed-guardado').textContent = '';
  $('#ed-modelo').innerHTML = MODELOS.map(([v, l]) => `<option value="${v}"${v === (ED.modelo || cfg().modelo || 'fresco') ? ' selected' : ''}>${l}</option>`).join('');
  $('#ed-costo').checked = verCosto();
  renderEditor();
}
const alertasAlimHTML = (f, sal) => sal.length ? SALUD.alertasAlimento(f, sal).map(a => `<span class="alx ${a.g}">⚠ ${esc(a.m)}</span>`).join('') : '';
function renderEditor() {
  $('#v-dieta').classList.remove('cuaderno');
  ED.dias.forEach(d => d.comidas.forEach(c => c.items.forEach(it => { if (it.texto0 && it.gOrig != null) { const t = textoAjustado(it, it.gOrig, it.texto0); if (t !== it.texto) it.texto = t; } })));
  if (ED.talCual && ED.dias.length === 2 && ED.dias[1].nombre === 'Otros días') { const nom = diasQueFaltan([ED.dias[0].nombre]); if (nom) { ED.dias[1].nombre = nom; ED.revisar = (ED.revisar || []).map(x => /segundo menú/.test(x) ? `El segundo menú no decía los días: puse «${nom}» (los que faltaban). Si no es así, toca «Renombrar»` : x); setTimeout(marcar, 0); } } // (el fondo de cuaderno se reemplazó por la vista «con el formato de tu Word»)
  $('#ed-titulo-h').textContent = (ED.titulo || 'Dieta') + (ED.cid ? ' — ' + nombreCli(ED.cid) : '');
  const csal = S.clientes[ED.cid], sal = saludDe(csal);
  $('#ed-salud').innerHTML = (csal ? bannerSalud(csal, 'dieta') : '') + (csal ? htmlSaludDieta() : '');
  { const viejas = (String(ED.notas || '').match(/Revisar \(no estaban en la base\):\s*(.*)/i)?.[1] || '').split(/,\s*/).filter(Boolean);
    if (viejas.length) { ED.revisar = [...new Set([...(ED.revisar || []), ...viejas])]; ED.notas = notasCliente(ED.notas); }
    const rv = ED.revisar || [];
    $('#ed-rev').innerHTML = resumenDieta() + (rv.length ? `<div class="card" style="margin:8px 0;padding:12px 14px;border-left:5px solid #7048e8"><b>🔎 Para revisar</b> <span class="mut small">(solo tú lo ves, no sale en el documento)</span><div class="chips" style="margin-top:6px">${rv.map((x, i) => `<span class="mini" style="display:inline-flex;gap:4px;align-items:center;border:1px solid var(--line);border-radius:12px;padding:2px 4px 2px 10px">${esc(x)} ${/^(≈|📖|Donde dice|El segundo menú)/.test(x) ? '' : `<button class="mini" data-rva="${i}" title="Agregar a mis alimentos">➕</button>`}<button class="mini del" data-rvx="${i}" title="Quitar de la lista">✕</button></span>`).join(' ')}</div></div>` : ''); }
  $('#ed-dias').innerHTML = ED.dias.map((d, i) => `<button class="mini ${i === DIA ? 'on' : ''}" data-dia="${i}">${esc(d.nombre || 'Día ' + (i + 1))}</button>`).join('')
    + `<button class="mini" data-acc="adddia">+ Día / opción</button><button class="mini" data-acc="dupdia">Duplicar este día</button><button class="mini" data-acc="rendia">Renombrar</button>${ED.dias.length > 1 ? '<button class="mini del" data-acc="deldia">Quitar día</button>' : ''}`;
  const dia = ED.dias[DIA];
  $('#ed-comidas').innerHTML = dia.comidas.map((cm, ci) => `<div class="card comida" data-ci="${ci}">
    <div class="ch"><input value="${esc(cm.nombre)}" data-cn="${ci}" aria-label="Nombre de la comida"><span class="t" data-tc="${ci}"></span><button class="mini del" data-delc="${ci}" aria-label="Quitar comida">✕</button></div>
    ${cm.items.length ? `<div class="scroll"><table><thead><tr><th>Alimento</th><th class="n">Cantidad</th><th class="n">Kcal</th><th class="n">Prot</th><th class="n">CH</th><th class="n">Grasa</th>${verCosto() ? '<th class="n">Costo</th>' : ''}<th></th></tr></thead><tbody>${cm.items.map((it, ii) => {
      const f = foodById(it.fid);
      const al = alertasAlimHTML(f || it, sal);
      return `<tr><td>${esc(it.n)}${!f ? ` <span class="mut small">${it.rec ? `(📖 receta: ${esc(it.rec)})` : it.alt ? '(otra opción: no se suma)' : it.cero ? '(sin calorías)' : it.partes ? '(🧮 ' + esc(it.partes.join(' + ')) + ')' : '(ya no está en la base)'}</span>` : ''}${al ? `<div>${al}</div>` : ''}${celdaCoccion(it, `${ci}-${ii}`)}</td>
      <td class="n">${celdaCantidad(it, `${ci}-${ii}`)}</td>
      <td class="n kc" data-r="${ci}-${ii}-kcal"></td><td class="n" data-r="${ci}-${ii}-p"></td><td class="n" data-r="${ci}-${ii}-ch"></td><td class="n" data-r="${ci}-${ii}-f"></td>${verCosto() ? `<td class="n cost" data-r="${ci}-${ii}-bs"></td>` : ''}
      <td class="n" style="white-space:nowrap"><button class="mini${it.lock ? ' on' : ''}" data-lock="${ci}-${ii}" title="${it.lock ? 'Bloqueado: las perillas no lo mueven' : 'Bloquear para que las perillas no lo muevan'}">${it.lock ? '🔒' : '🔓'}</button> ${f ? `<button class="mini" data-swi="${ci}-${ii}" title="Cambiar por otro con las mismas calorías">⇄</button> ` : ''}<button class="mini del" data-deli="${ci}-${ii}" aria-label="Quitar">✕</button></td></tr>`;
    }).join('')}</tbody></table></div>` : '<p class="mut small" style="margin:0">Escribe abajo, por ejemplo «pan integral» o «pollo a la plancha 150».</p>'}
    <div class="qa"><input placeholder="Agregar alimento: ej. pollo a la plancha 150 g · 2 huevos · arroz" data-qa="${ci}" autocomplete="off"><ul class="hide"></ul></div>
  </div>`).join('');
  $$('#ed-comidas [data-qa]').forEach(inp => crearQA(inp, (f, g, m) => { ED.dias[DIA].comidas[+inp.dataset.qa].items.push(nuevoItem(f, g, m)); { const a = SALUD.alertasAlimento(f, sal); if (a.length) toast('⚠ ' + a.map(x => x.m).join(' · '), 5000); } marcar(); renderEditor(); $(`#ed-comidas [data-qa="${inp.dataset.qa}"]`).focus(); }));
  numeros();
}
function celdaCantidad(it, k) {
  if (!it.fid && (it.receta || it.cero || it.alt)) return '<span class="small mut">como dice la dieta</span>';
  const un = C.unidadDe(foodById(it.fid) || it);
  if (un && it.modo !== 'g') {
    const x = Math.round((+it.g || 0) / un.g * 10) / 10;
    return `<span class="cq"><input type="number" min="0" step="0.5" value="${esc(x)}" data-un="${k}" aria-label="Cantidad en ${esc(un.u)}"><span class="small">${esc(C.plural(un.u, 2))}</span></span><button class="lnk sm" data-modo="${k}" title="Escribir en gramos">= <span data-gl="${k}">${fmt(it.g, 0)} g</span></button>`;
  }
  return `<span class="cq"><input type="number" min="0" step="1" value="${esc(it.g)}" data-g="${k}" aria-label="Gramos"><span class="small">g</span></span>${un ? `<button class="lnk sm" data-modo="${k}" title="Escribir en ${esc(C.plural(un.u, 2))}">en ${esc(C.plural(un.u, 2))}</button>` : ''}`;
}
function celdaCoccion(it, k) {
  const cc = C.coccion(foodById(it.fid) || it); if (!cc) return '';
  const e = it.estado || cc.def, g = +it.g || 0;
  let eq = '';
  if (cc.f !== 1 && g) eq = e === 'cocido' ? `= ${fmt(g / cc.f, 0)} g en crudo` : `= ${fmt(g * cc.f, 0)} g cocido`;
  else if (cc.tipo === 'verdura') eq = 'mismas calorías';
  return `<div class="coc"><span class="seg"><button data-estb="${k}|crudo" class="${e === 'crudo' ? 'on' : ''}" title="El peso escrito es del alimento crudo">Crudo</button><button data-estb="${k}|cocido" class="${e === 'cocido' ? 'on' : ''}" title="El peso escrito es del alimento ya cocido">Cocido</button></span><span class="eq" data-eq="${k}">${esc(eq)}</span></div>`;
}
function numeros() {
  const dia = ED.dias[DIA];
  dia.comidas.forEach((cm, ci) => {
    const ns = cm.items.map(itemN);
    ns.forEach((n, ii) => ['kcal', 'p', 'ch', 'f'].forEach(k => { const el = $(`[data-r="${ci}-${ii}-${k}"]`); if (el) el.textContent = fmt(n[k], k === 'kcal' ? 0 : 1); }));
    const vc = verCosto(), cs = vc ? cm.items.map(costoItem) : [];
    if (vc) cs.forEach((x, ii) => { const el = $(`[data-r="${ci}-${ii}-bs"]`); if (el) el.innerHTML = x == null ? `<button class="lnk" style="color:var(--pri)" data-precio="${esc(cm.items[ii].fid)}">poner precio</button>` : esc(bs(x)); });
    const t = C.sumar(ns), el = $(`[data-tc="${ci}"]`);
    if (el) el.innerHTML = `<b class="kc">${fmt(t.kcal, 0)} kcal</b> · P ${fmt(t.p, 0)} · CH ${fmt(t.ch, 0)} · G ${fmt(t.f, 0)}${vc && cs.length ? ` · <span class="cost">${esc(bs(cs.reduce((a, b) => a + (b || 0), 0)))}</span>` : ''}`;
  });
  const t = totDia(dia), o = objetivos(); renderPerillas();
  $('#ed-meta').innerHTML = (metaPer() ? [] : [['Kcal', t.kcal, o.kcal, 0], ['Proteína', t.p, o.p, 0], ['Carbohidr.', t.ch, o.ch, 0], ['Grasa', t.f, o.f, 0]]).map(([l, v, m]) => {
    const pc = m ? v / m * 100 : 0;
    return `<div class="macro"><span class="small">${l}</span><span class="bar"><i class="${pc > 105 ? 'over' : ''}" style="width:${Math.min(100, pc)}%"></i></span><span class="n small"><b>${fmt(v, 0)}</b> / ${fmt(m, 0)}${l === 'Kcal' ? '' : ' g'}</span></div>`;
  }).join('') + (verCosto() ? (() => {
    const its = dia.comidas.flatMap(c => c.items), cs = its.map(costoItem), sin = cs.filter(x => x == null).length, tot = cs.reduce((a, b) => a + (b || 0), 0);
    return `<div class="costo-dia"><span>💰 Costo de este día: <b>${esc(bs(tot))}</b> · semana (×7): <b>${esc(bs(tot * 7))}</b> · mes (×30): <b>${esc(bs(tot * 30))}</b></span>${sin ? `<span class="mut small">${sin} alimento(s) sin precio: el total está incompleto. <a href="#precios">Poner precios</a></span>` : ''}<span class="mut small">Solo lo ves tú; no sale en los documentos.</span></div>`;
  })() : '');
}
const guardarDieta = debounce(async () => {
  if (!ED) return;
  ED.mod = new Date().toISOString();
  try { await put('dietas', ED); $('#ed-guardado').textContent = 'Guardado ✓'; } catch (e) { $('#ed-guardado').textContent = 'Sin guardar'; }
}, 1000);
/* =================== 🎚 PERILLAS: ajustar la dieta a su meta (inteligente) =================== */
let PER = { modo: 'todos', undo: [], cambios: '', pedido: {}, libre: 0 };
// grupo de cada alimento: el macro que más calorías le da (verduras, suplementos, compuestos y bloqueados no se mueven)
function grupoItem(it) {
  if (it.lock || it.alt || it.cero) return null;
  if (!it.fid && it.rec && !it.uds) { const m = String(it.texto || '').match(/(\d+(?:[.,]\d+)?)/); it.uds = m ? +m[1].replace(',', '.') : 1; } // dietas clonadas antes de las perillas
  if (!it.fid) return it.rec && it.uds ? grupoNut(itemN(it)) : null;
  const f = foodById(it.fid); if (!f || esVerdura(it) || f.sup || /suplement/i.test(f.c || '')) return null;
  return grupoNut(itemN(it));
}
function grupoNut(n) { const k = (n.p || 0) * 4 + (n.ch || 0) * 4 + (n.f || 0) * 9; if (k < 5) return null; const p = n.p * 4 / k, c = n.ch * 4 / k, g = n.f * 9 / k; return p >= 0.3 || (p >= c && p >= g) ? 'p' : c >= g ? 'ch' : 'f'; }
// redondeo «como lo haría Rodrigo»: huevos/panes/tajadas enteros, carnes y cereales de 10 en 10 g, recetas por porciones
function redondeoListo(it, g, g0) {
  if (!it.fid && it.rec && it.uds) { const step = 100 / it.uds; return Math.max(step, Math.round(g / step) * step); }
  const f = foodById(it.fid) || it, n = C.norm(f.n), un = unidadItem(it);
  if (un) { const entero = /huevo|pan|tajada|rebanada|unidad|filete|presa|hamburguesa|wafle|waffle|platano|manzana|naranja|mandarina|pera/.test(n + ' ' + C.norm(un.u)); const paso = entero ? 1 : 0.5;
    const x = Math.max(paso, Math.round(g / un.g / paso) * paso); return x * un.g; }
  const paso = /carne|pollo|pechuga|res|bife|pescado|trucha|atun|cerdo|chuleta|lomo|arroz|papa|camote|fideo|quinua|yuca|avena|pasta/.test(n) ? 10 : 5;
  const lim = /carne|pollo|pechuga|res|bife|pescado|trucha|atun|cerdo|chuleta|lomo/.test(n) ? [60, 250] : /arroz|papa|camote|fideo|quinua|yuca|pasta/.test(n) ? [40, 250] : [5, Math.max(400, g0 * 2)];
  return Math.min(lim[1], Math.max(lim[0], Math.round(g / paso) * paso));
}
const diasPer = () => PER.modo === 'todos' || ED.dias.length < 2 ? ED.dias : [ED.dias[DIA]];
function metaPer() { const mc = ED.cid && !ED.kcalManual ? metaClienta(ED.cid) : null; if (mc) return { kcal: mc.kcal, p: mc.p, ch: mc.ch, f: mc.f, fecha: mc.fecha, obj: mc.obj };
  const o = objetivos(); return o.kcal ? { ...o, fecha: '' } : null; }
// mueve el grupo de un macro (o carbos+grasa para las calorías) hasta acercarse al objetivo
// un paso de un alimento hacia arriba (+1) o abajo (−1): 1 huevo, ½ taza, 10 g de carne, 1 porción de receta…
function pasoItem(it, dir) {
  const g0 = it.gOrig ?? it.g, f = foodById(it.fid) || it, n = C.norm(f.n || ''), un = it.fid ? unidadItem(it) : null;
  let paso;
  if (!it.fid && it.rec && it.uds) paso = 100 / it.uds;
  else if (un) paso = (/huevo|pan|tajada|rebanada|unidad|filete|presa|hamburguesa|wafle|waffle|platano|manzana|naranja|mandarina|pera/.test(n + ' ' + C.norm(un.u)) ? 1 : 0.5) * un.g;
  else paso = /carne|pollo|pechuga|res|bife|pescado|trucha|atun|cerdo|chuleta|lomo|arroz|papa|camote|fideo|quinua|yuca|avena|pasta/.test(n) ? 10 : 5;
  const esCarne = !un && /carne|pollo|pechuga|res|bife|pescado|trucha|atun|cerdo|chuleta|lomo/.test(n);
  const [kmin, kmax] = PER.libre ? [0.2, 3] : [0.5, 2], min = Math.max(paso, g0 * kmin, esCarne ? (PER.libre ? 40 : 60) : 0), max = Math.max(g0 * kmax, paso), g = Math.round((it.g + dir * paso) * 10) / 10;
  return g < min - 0.01 || g > max + 0.01 ? null : g;
}
// mueve el grupo de un macro (o carbos + grasa para las calorías) lo más cerca posible del objetivo
function ajustarMacro(dia, k, obj) {
  const its = dia.comidas.flatMap(c => c.items), campo = k;
  const m = metaPer(), t0 = totDia(dia), bajaProt = k === 'kcal' && obj < t0.kcal && m?.p && t0.p > m.p * 1.05;
  const grupo = its.filter(it => { const g = grupoItem(it); return k === 'kcal' ? g === 'ch' || g === 'f' || (bajaProt && g === 'p') : g === k; });
  if (!grupo.length) return false;
  grupo.forEach(it => { it.gOrig = it.gOrig ?? it.g; });
  // 1) cambio grande: todos en proporción
  const actual0 = totDia(dia)[campo], enGrupo = grupo.filter(it => !(bajaProt && grupoItem(it) === 'p')).reduce((a, it) => a + (itemN(it)[campo] || 0), 0);
  if (enGrupo && Math.abs(obj - actual0) > enGrupo * 0.15) { const s = Math.min(PER.libre ? 3 : 2, Math.max(PER.libre ? 0.2 : 0.5, 1 + (obj - actual0) / enGrupo));
    const [kmin, kmax] = PER.libre ? [0.2, 3] : [0.5, 2];
    for (const it of grupo) { if (bajaProt && grupoItem(it) === 'p') continue; it.g = redondeoListo(it, Math.min(it.gOrig * kmax, Math.max(it.gOrig * kmin, it.g * s)), it.gOrig); } }
  // 2) afinar paso a paso: cada vez el alimento que más acerca al objetivo
  for (let vuelta = 0; vuelta < 60; vuelta++) {
    const dif = obj - totDia(dia)[campo]; let mejor = null, mejorDif = Math.abs(dif);
    for (const it of grupo) { const g = pasoItem(it, dif > 0 ? 1 : -1); if (g == null) continue; const g1 = it.g; it.g = g; const tt = totDia(dia), d2 = Math.abs(obj - tt[campo]); it.g = g1;
      if (bajaProt && grupoItem(it) === 'p' && tt.p < m.p) continue; // la proteína no baja de su meta
      if (d2 < mejorDif - 0.01) { mejorDif = d2; mejor = [it, g]; } }
    if (!mejor) break; mejor[0].g = mejor[1];
  }
  return true;
}
function foto() { return JSON.stringify(ED.dias); }
function resumenCambios(antes) {
  const A = JSON.parse(antes), out = [];
  ED.dias.forEach((d, di) => d.comidas.forEach((c, ci) => c.items.forEach((it, ii) => { const a = A[di]?.comidas[ci]?.items[ii]; if (a && Math.abs((+a.g || 0) - (+it.g || 0)) > 0.01) {
    const nom = it.rec || C.nombreLimpio(foodById(it.fid)?.n || it.n || '').replace(/^./, x => x.toUpperCase()), q = x => !x.fid && x.rec && x.uds ? `${C.numTxt(x.uds * x.g / 100)} porc.` : cant(x);
    out.push(`${esc(nom)} ${esc(q(a))} → <b>${esc(q(it))}</b>`); } })));
  return out.length ? out.slice(0, 12).join(' · ') + (out.length > 12 ? ` · y ${out.length - 12} más` : '') : 'Nada cambió: no hay alimentos de ese grupo para mover (o están con 🔒).';
}
function aplicarPer(fn) { const antes = foto(); PER.undo.push(antes); if (PER.undo.length > 20) PER.undo.shift(); fn();
  const A = JSON.parse(antes); ED.dias.forEach((d, di) => d.comidas.forEach((c, ci) => c.items.forEach((it, ii) => { const a = A[di]?.comidas[ci]?.items[ii]; if (a && it.texto && Math.abs((+a.g || 0) - (+it.g || 0)) > 0.01) { it.texto0 = it.texto0 ?? a.texto; it.texto = textoAjustado(it, it.gOrig ?? a.g, it.texto0); } })));
  PER.cambios = resumenCambios(antes); marcar(); renderEditor(); }
const PER_DEF = [['kcal', 'Calorías', '#f08c00', 'kcal', 50], ['p', 'Proteína', '#e8590c', 'g', 5], ['ch', 'Carbos', '#d8a32a', 'g', 5], ['f', 'Grasa', '#2b8a3e', 'g', 3]];
function renderPerillas() {
  const box = $('#ed-perillas'); if (!box || !ED) return;
  const m = metaPer(), ds = diasPer();
  if (!m) { box.innerHTML = `<div class="card per"><b>🎯 Ajusta su dieta</b><div class="mut small">${ED.cid ? 'Hazle una evaluación a la clienta (o escribe las «Kcal objetivo por día») para usar las perillas.' : 'Elige la clienta o escribe las «Kcal objetivo por día» para usar las perillas.'}</div></div>`; return; }
  const t = C.sumar(ds.map(totDia)), n = ds.length, v = { kcal: t.kcal / n, p: t.p / n, ch: t.ch / n, f: t.f / n };
  const fmtN = x => fmt(x, 0);
  box.innerHTML = `<div class="card per"><div class="row" style="justify-content:space-between;align-items:baseline"><b style="font-size:17px">🎯 Ajusta su dieta</b><span class="mut small">${m.fecha ? 'Según su evaluación del ' + esc(fmtF(m.fecha)) : 'Según las kcal objetivo'}</span></div>
    <div class="chips" style="margin:6px 0 2px">${ED.dias.length > 1 ? `<button class="mini ${PER.modo === 'dia' ? 'on' : ''}" data-pmodo="dia">${esc(ED.dias[DIA].nombre || 'Este día')}</button><button class="mini ${PER.modo === 'todos' ? 'on' : ''}" data-pmodo="todos">Todos los menús</button>` : ''}</div>
    ${PER_DEF.map(([k, l, col, u, paso]) => { const obj = m[k] || 0, x = v[k] || 0, ped = PER.pedido[k], pos = ped ?? x, lo = Math.max(0, Math.min(x, obj, pos) * 0.5), hi = Math.max(x, obj, pos) * 1.5 || 1, ok = obj && Math.abs(x - obj) / obj < 0.06, pc = q => ((q - lo) / (hi - lo) * 100).toFixed(1);
      return `<div class="per-f"><div class="per-h"><span>${l}</span><span><b>${fmtN(x)}</b> / ${fmtN(obj)} ${u} ${obj ? (ok ? '<span class="per-ok">✓</span>' : x < obj ? '<span class="per-w">▲ falta</span>' : '<span class="per-w">▼ sobra</span>') : ''}</span></div>
        <div class="per-r"><button class="per-pm" data-pstep="${k}|-${paso}" aria-label="Bajar ${l}">−</button><div class="per-t" style="--c:${col}"><i class="per-meta" style="left:${pc(obj)}%"></i><input type="range" min="${Math.floor(lo)}" max="${Math.ceil(hi)}" step="${paso}" value="${Math.round(x)}" data-per="${k}" aria-label="${l}" style="--p:${pc(pos)}%"></div><button class="per-pm" data-pstep="${k}|${paso}" aria-label="Subir ${l}">+</button></div>${ped != null && Math.abs(ped - x) > Math.max(paso * 2, ped * 0.03) ? `<div class="per-ped">Pediste <b>${fmtN(ped)}</b> ${u} · la dieta quedó en <b>${fmtN(x)}</b>: ${ped < x ? 'para bajar más quita un alimento o una porción a mano' : 'para subir más agrega un alimento'} (${PER.libre ? 'ya están permitidos los cambios grandes' : 'cada alimento se mueve entre la mitad y el doble: toca «🔓 Permitir cambios grandes» si necesitas más'}).</div>` : ''}</div>`; }).join('')}
    ${PER.cambios ? `<div class="per-cam"><b>Así cambió:</b> ${PER.cambios}</div><button class="pri big" data-pacc="ver" style="width:100%;margin-top:10px;background:#25a35a;border-color:#25a35a">👀 Revisa ahora con el ajuste</button><button class="big" data-pacc="det" style="width:100%;margin-top:8px">✏ Detalles finales (lo ajusto yo)</button>` : `<div class="per-cam mut">Mueve una perilla o toca <b>🎯 Llevar todo a su meta</b>. Huevos y panes se mueven por unidades, carnes y cereales de 10 en 10 g y recetas por porciones; verduras, suplementos y lo que tenga 🔒 no se tocan.</div>`}
    <div class="row" style="margin-top:10px"><button data-pacc="undo" ${PER.undo.length ? '' : 'disabled'}>↩ Deshacer</button><button class="pri" data-pacc="todo">🎯 Llevar todo a su meta</button><button data-pacc="reev">🔄 Reevaluar</button><button data-pacc="mod">✏ Modificar todo</button><button data-pacc="chat">💬 Conversar con la IA</button><button data-pacc="libre" class="${PER.libre ? 'on' : ''}">${PER.libre ? '🔒 Volver a cambios normales' : '🔓 Permitir cambios grandes'}</button></div></div>`;
}
$('#ed-comidas').addEventListener('input', () => { PER.pedido = {}; });
$('#ed-perillas')?.addEventListener('input', e => { const r = e.target.closest('[data-per]'); if (!r) return; const lo = +r.min, hi = +r.max; r.style.setProperty('--p', ((r.value - lo) / (hi - lo) * 100).toFixed(1) + '%'); const b = r.closest('.per-f').querySelector('.per-h b'); if (b) b.textContent = fmt(+r.value, 0); });
$('#ed-perillas')?.addEventListener('change', e => { const r = e.target.closest('[data-per]'); if (!r) return; const k = r.dataset.per, obj = +r.value; PER.pedido = { [k]: obj }; aplicarPer(() => diasPer().forEach(d => ajustarMacro(d, k, obj))); });
$('#ed-perillas')?.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.pmodo) { PER.modo = b.dataset.pmodo; PER.cambios = ''; PER.pedido = {}; return renderPerillas(); }
  if (b.dataset.pstep) { const [k, d] = b.dataset.pstep.split('|'); PER.pedido = {}; aplicarPer(() => diasPer().forEach(dia => ajustarMacro(dia, k, totDia(dia)[k] + +d))); return; }
  const a = b.dataset.pacc;
  if (a === 'undo' && PER.undo.length) { ED.dias = JSON.parse(PER.undo.pop()); PER.cambios = ''; PER.pedido = {}; marcar(); renderEditor(); toast('↩ Volví a como estaba'); }
  if (a === 'todo') { const m = metaPer(); if (!m) return; PER.pedido = {}; aplicarPer(() => diasPer().forEach(d => { for (let i = 0; i < 3; i++) { ajustarMacro(d, 'p', m.p); ajustarMacro(d, 'f', m.f); ajustarMacro(d, 'kcal', m.kcal); } }));
    const lejos = diasPer().map(d => [d.nombre, totDia(d).kcal - m.kcal]).filter(([, x]) => Math.abs(x) > m.kcal * 0.06);
    if (lejos.length) { PER.cambios += `<br>⚠ Sin pasarme de lo razonable (${PER.libre ? 'cada alimento entre la quinta parte y el triple' : 'cada alimento entre la mitad y el doble; puedes tocar «🔓 Permitir cambios grandes»'}) ${lejos.map(([n, x]) => `en «${esc(n)}» ${x < 0 ? 'faltan' : 'sobran'} <b>${fmt(Math.abs(x), 0)} kcal</b>`).join(' y ')}. ${lejos.some(([, x]) => x < 0) ? 'Agrega un alimento (por ejemplo un carbo en la media tarde) y vuelve a tocar 🎯.' : 'Quita algún alimento o pon una porción más chica.'}`; renderPerillas(); }
    toast(lejos.length ? '🎯 Ajusté lo que se podía: mira el aviso' : '🎯 Ajustada a su meta', 4000); setTimeout(verAjuste, 300); }
  if (a === 'ver') return verAjuste();
  if (a === 'mod') return modificarTodo();
  if (a === 'chat') return chatDieta();
  if (a === 'det') return detallesFinales();
  if (a === 'libre') { PER.libre = PER.libre ? 0 : 1; toast(PER.libre ? '🔓 Ahora cada alimento puede ir de la quinta parte al triple (la carne desde 40 g)' : '🔒 Cambios normales: de la mitad al doble', 4000); return renderPerillas(); }
  if (a === 'reev') { PER.cambios = ''; PER.pedido = {}; renderEditor(); const m = metaPer(); toast(m?.fecha ? `🔄 Recalculado con su evaluación del ${fmtF(m.fecha)}` : '🔄 Recalculado', 3500); }
});

/* ---- 👀 «Revisa ahora con el ajuste»: la dieta con el formato de tu Word, ✏ Modificar todo ---- */
// escribe la cantidad nueva dentro del mismo texto: «Arroz blanco 100 gr» → «Arroz blanco 130 gr», «2 huevos» → «1 huevo»
// escribe la cantidad nueva dentro del texto ORIGINAL (texto0) según la cantidad original (gOrig): así nunca se repite ni se acumula
const FRAC_U = { '½': 0.5, '¼': 0.25, '¾': 0.75 };
const NUM_RE = /(\d+(?:[.,]\d+)?(?:\s*[½¼¾])?|[½¼¾]|\d+\s*\/\s*\d+)/;
const valNum = x => { x = String(x).trim(); if (/\//.test(x)) { const [a, b] = x.split('/').map(y => +y.trim()); return a / (b || 1); } const f = x.match(/[½¼¾]/); return (parseFloat(x.replace(',', '.')) || 0) + (f ? FRAC_U[f[0]] : 0); };
function textoAjustado(it, gAntes, base) {
  const t = String(base ?? it.texto ?? ''); if (!t || Math.abs((+gAntes || 0) - (+it.g || 0)) < 0.01) return t;
  const n1 = x => C.numTxt(Math.round(x * 2) / 2), mg = t.match(/(\d+(?:[.,]\d+)?)(\s*)(gramos|grs|gr|g)\b/i);
  if (!it.fid && it.rec && it.uds) { const u = it.uds * it.g / 100; return NUM_RE.test(t) ? t.replace(NUM_RE, n1(u)) : `${n1(u)} ${t}`; }
  if (mg) return t.replace(mg[0], `${Math.round(it.g)}${mg[2]}${mg[3]}`);
  const un = it.fid ? unidadItem(it) : null, mn = t.match(new RegExp('^([^\\d½¼¾]{0,25}?)' + NUM_RE.source));
  if (mn) { const prev = valNum(mn[2]), nuevo = un ? it.g / un.g : prev * it.g / (gAntes || it.g);
    return concordar(t.replace(mn[0], mn[1] + n1(nuevo)), mn[1].length + n1(nuevo).length, Math.round(nuevo * 2) / 2, prev); }
  return un ? `${n1(it.g / un.g)} ${C.plural(un.u, it.g / un.g)} de ${t.charAt(0).toLowerCase() + t.slice(1)}` : `${t} ${Math.round(it.g)} g`;
}
// «1 huevos duros» → «1 huevo duro»; «1 tajada» → «2 tajadas»
function concordar(t, pos, n, prev) {
  const antes = t.slice(0, pos), resto = t.slice(pos), m = resto.match(/^(\s+)(\p{L}+)(\s+(?!de\b|del\b|con\b)(\p{L}+))?/u); if (!m) return t;
  const sing = w => /ces$/.test(w) ? w.slice(0, -3) + 'z' : /(d|l|n|r|j)es$/.test(w) ? w.slice(0, -2) : /s$/.test(w) && w.length > 3 ? w.slice(0, -1) : w;
  const plur = w => /[aeiouáéó]$/.test(w) ? w + 's' : /z$/.test(w) ? w.slice(0, -1) + 'ces' : /s$/.test(w) ? w : w + 'es';
  let w1 = m[2], w2 = m[4];
  if (n <= 1 && prev > 1) { w1 = sing(w1); if (w2 && /s$/.test(w2) && /^(duros|cocidos|enteros|grandes|pequeños|medianos|hervidos|cocidas|enteras|grandes|medianas|pequeñas|hervidas)$/.test(w2)) w2 = sing(w2); }
  else if (n > 1 && prev <= 1) { w1 = plur(w1); if (w2 && /^(duro|cocido|entero|grande|pequeño|mediano|hervido|cocida|entera|mediana|pequeña|hervida)$/.test(w2)) w2 = plur(w2); }
  else return t;
  return antes + m[1] + w1 + (m[3] ? m[3].replace(m[4], w2) : '') + resto.slice(m[0].length);
}
function hojaWordHTML(d, marcar) {
  const c = S.clientes[d.cid], nom = c ? (c.nombre || '') : (d._nombreLibre || ''), sem = durDieta(d), cab = (d.cabecera || []).filter(l => !/^nombre|^inicio|^\d+ semanas?$/i.test(l.trim()));
  const linea = '<div style="border-top:2px solid #111;margin:10px 0"></div>', b = x => esc(String(x || ''));
  const dias = (d.dias || []).map(di => `<div style="text-align:center;font-weight:700;margin:18px 0 10px">${b(di.nombre)}</div>` + di.comidas.filter(cm => cm.items.length).map((cm, i) => `<div style="font-weight:700;margin:14px 0 8px">${/entreno|dormir/i.test(cm.nombre) ? b(cm.nombre) + ':' : `COMIDA ${cm.num || i + 1}: ${b(cm.nombre)}`}</div>
    <ul style="margin:0 0 0 18px;padding:0;list-style:none">${cm.items.map(it => { const cambio = marcar && it.gOrig != null && Math.abs(it.gOrig - it.g) > 0.01; return `<li style="margin:4px 0;padding-left:14px;text-indent:-14px${cambio ? ';background:#fff3bf;border-radius:4px' : ''}">- ${b(txtItem(it))}${cambio ? ' <span style="font:600 11px Inter,sans-serif;color:#8a5a00">✎ ajustado</span>' : ''}</li>`; }).join('')}</ul>`).join('')).join('');
  const recs = (d.recetas || []).map(r => `<div style="margin:12px 0;padding:10px 12px;border:1px solid #ccc;border-radius:8px"><b>${b(r.nombre)}:</b><br>${r.ings.map(b).join('<br>')}<br><i>${b(r.pasos.join(' '))}</i></div>`).join('');
  return `<div style="background:#fff;color:#111;font:700 15px/1.45 Calibri,Carlito,'Segoe UI',Arial,sans-serif;padding:16px 18px;border-radius:8px;box-shadow:0 1px 6px #0002">${linea}
    <div style="display:flex;align-items:center;gap:14px">${d.logo ? `<img src="${d.logo}" alt="" style="width:86px;height:86px;object-fit:contain">` : ''}<div style="flex:1;text-align:center">NOMBRE: ${b(nom)} &nbsp; INICIO: ${b(fmtF(d.inicio || d.fecha))}${sem ? `<br>${sem} semana${sem > 1 ? 's' : ''}` : ''}</div></div>${linea}
    <div style="text-align:center">REGIMEN NUTRICIONAL</div>${linea}${cab.map(l => `<div>${/aumento|descenso|bajar|subir|definici|volumen|mantener|objetivo/i.test(l) ? `<span style="color:#e03131">${b(l)}</span>` : b(l)}</div>`).join('')}${dias}${recs}</div>`;
}
// la dieta como texto de Word (para «Modificar todo»)
function textoDeDieta(d) {
  const out = [...(d.cabecera || [])];
  for (const di of d.dias || []) { out.push('', di.nombre || 'Lunes a sábado'); di.comidas.forEach((cm, i) => { out.push(/entreno|dormir/i.test(cm.nombre) ? cm.nombre + ':' : `COMIDA ${cm.num || i + 1}: ${cm.nombre}`); cm.items.forEach(it => out.push('- ' + txtItem(it))); }); }
  for (const r of d.recetas || []) out.push('', r.nombre + ':', ...r.ings, ...r.pasos);
  return out.join('\n');
}
function verAjuste() {
  if (!ED) return;
  const m = modal(`<div class="row" style="margin-bottom:8px"><h3 style="margin:0 auto 0 0">👀 Revisa ahora con el ajuste</h3><button data-cerrar>Cerrar</button></div>
    <p class="small mut" style="margin:0 0 8px">Así queda tu dieta con el formato de tu Word. Lo amarillo es lo que cambió.</p>${(() => { const av = avisosCoherencia(ED); return av.length ? `<div style="padding:8px 12px;border-radius:10px;background:light-dark(#fff4e6,#3a2a12);font-size:14px;margin-bottom:8px"><b>🔎 Antes de enviar, revisa:</b>${av.map(x => `<div style="margin-top:3px">⚠ ${esc(x)}</div>`).join('')}<div class="small" style="margin-top:4px">Corrígelo en «✏ Detalles finales».</div></div>` : ''; })()}${hojaWordHTML(ED, true)}
    <div style="display:grid;gap:8px;margin-top:12px"><button class="pri big" id="va-ok" style="background:#25a35a;border-color:#25a35a">✅ Aplicar y enviar por WhatsApp</button><button class="big" id="va-det">✏ Detalles finales (lo ajusto yo)</button><button id="va-mod">📝 Modificar todo el texto</button>${PER.undo.length ? '<button id="va-undo">↩ Deshacer el ajuste</button>' : ''}</div>`, true);
  m.querySelector('#va-ok').onclick = () => { ED.dias.forEach(d => d.comidas.forEach(c => c.items.forEach(it => { delete it.gOrig; delete it.texto0; }))); PER.cambios = ''; PER.pedido = {}; marcar(); cerrar(); renderEditor(); toast('✅ Guardada. Ahora elige cómo enviarla.', 3500); setTimeout(() => document.querySelector('.exp [data-exp="ver"]')?.click(), 400); };
  m.querySelector('#va-mod').onclick = () => { cerrar(); modificarTodo(); };
  m.querySelector('#va-det').onclick = () => { cerrar(); detallesFinales(); };
  m.querySelector('#va-undo')?.addEventListener('click', () => { cerrar(); document.querySelector('[data-pacc="undo"]')?.click(); });
}
function modificarTodo() {
  if (!ED) return;
  const m = modal(`<div class="row" style="margin-bottom:8px"><h3 style="margin:0 auto 0 0">✏ Modificar todo</h3><button data-cerrar>Cancelar</button></div>
    <p class="small mut" style="margin:0 0 8px">Escribe como en tu Word: «COMIDA 1: Desayuno» y debajo cada alimento con «- ». Al guardar, Pacman vuelve a calcular todo.</p>
    <textarea id="mt-tx" rows="22" style="width:100%;font:15px/1.5 Calibri,Carlito,Arial,sans-serif">${esc(textoDeDieta(ED))}</textarea>
    <div class="row" style="margin-top:10px"><button class="pri big" id="mt-ok">💾 Guardar y recalcular</button></div>`, true);
  m.querySelector('#mt-ok').onclick = () => {
    const tx = m.querySelector('#mt-tx').value; const r = clonarTalCual(tx); if (!r.dias.some(d => d.comidas.length)) return toast('No encontré comidas: usa «COMIDA 1: Desayuno» y debajo «- alimento».', 5000);
    PER.undo.push(JSON.stringify(ED.dias)); Object.assign(ED, { dias: r.dias, recetas: r.recetas, revisar: r.revisar, cabecera: r.cabecera, notas: r.notas || ED.notas, talCual: 1 }); DIA = Math.min(DIA, ED.dias.length - 1);
    cerrar(); marcar(); renderEditor(); toast('💾 Guardada y recalculada', 3000);
  };
}

/* =================== 🩺 La dieta según su último análisis =================== */
// [claves del laboratorio, alto|bajo, título para el coach, consejo para la clienta (sin productos ni dosis), alimentos de la dieta a revisar, cambio sugerido]
const LAB_DIETA = [
  [['hb', 'hto', 'gr'], 'alto', 'Glóbulos rojos / hemoglobina altos', 'tomar más agua (unos 3 litros al día, más en días de entreno) y no tomar suplementos con hierro salvo que tu médico lo indique', /higado|sangrecita|panza|rinon|bofe|mondongo|hierro|multivitamin/, 'cambia vísceras por pollo o pescado; nada de suplementos con hierro sin indicación médica'],
  [['ferr', 'fe', 'hb'], 'bajo', 'Hierro / ferritina / hemoglobina bajos', 'comer carne roja magra o pescado, legumbres con un cítrico (limón, naranja) y tomar el té o café lejos de las comidas', /\b(te|cafe|mate)\b/, 'pasa el té o café a 1 hora antes o después de comer'],
  [['glu', 'hba1c', 'insu'], 'alto', 'Glucosa / insulina altas', 'evitar azúcar, dulces, jugos y gaseosas, y preferir carbohidratos integrales con verduras', /azucar|miel|mermelada|dulce|gaseosa|refresco|jugo|nectar|chocolate|galleta|torta|helado|caramelo|bizcocho|flan/, 'cambia lo dulce por fruta entera y los carbos refinados por integrales'],
  [['ldl', 'col', 'tg', 'vldl'], 'alto', 'Colesterol / triglicéridos altos', 'evitar frituras, embutidos y la grasa de la carne, y comer más pescado, avena y verduras', /frit|embutid|chorizo|salchich|tocino|mantequilla|chicharr|jamon|mortadela/, 'prepara a la plancha o al horno y cambia embutidos por pollo o atún'],
  [['urico'], 'alto', 'Ácido úrico alto', 'tomar más agua, moderar vísceras, mariscos y carne roja, y evitar gaseosas', /higado|rinon|panza|marisco|camaron|sardina|anchoa|gaseosa|refresco/, 'cambia vísceras y mariscos por pollo, huevo o lácteos'],
  [['ast', 'alt', 'ggt'], 'alto', 'Hígado alterado (TGO / TGP / GGT)', 'no tomar alcohol y evitar frituras', /alcohol|cerveza|vino|singani|frit/, 'nada de alcohol; prepara sin freír'],
  [['crea', 'urea', 'bun'], 'alto', 'Creatinina / urea altas', 'tomar más agua durante el día', null, 'en atletas puede ser por músculo y proteína: la cantidad de proteína la revisa su médico'],
  [['k'], 'alto', 'Potasio alto', 'moderar plátano y palta y no tomar suplementos de potasio hasta hablar con tu médico', /potasio|platano|banana|palta/, 'quita el suplemento de potasio hasta que lo vea el médico'],
  [['na'], 'alto', 'Sodio alto', 'usar menos sal y evitar embutidos y enlatados', /embutid|enlatad|lata|salchich|chorizo|sopa instant|cubito/, 'cambia enlatados y embutidos por comida fresca'],
  [['vitd'], 'bajo', 'Vitamina D baja', 'tomar sol unos 15 minutos al día y comer pescado y huevo', null, 'lo demás lo indica su médico'],
  [['b12'], 'bajo', 'Vitamina B12 baja', 'comer huevo, carne, pescado y lácteos', null, 'lo demás lo indica su médico'],
];
function saludDeDieta(cid, d) {
  const an = analisisDe(cid).pop(); if (!an) return null;
  let ev; try { ev = evaluarAnalisis(an); } catch (e) { return null; }
  const sexo = ev.sexo === 'H' ? 'H' : 'M', fuera = ev.filas.filter(x => x.t !== 'v').map(x => { const r = refDe(x, sexo); return { ...x, dir: r.hi != null && +x.v > r.hi ? 'alto' : r.lo != null && +x.v < r.lo ? 'bajo' : '' }; }).filter(x => x.dir);
  const items = (d?.dias || []).flatMap(di => di.comidas.flatMap(cm => cm.items.map(it => ({ it, cm, di }))));
  const reglas = LAB_DIETA.map(([ks, dir, tit, cli, re, cambio]) => { const v = fuera.filter(x => ks.includes(x.k) && x.dir === dir); if (!v.length) return null;
    const choca = re ? items.filter(({ it }) => re.test(C.norm(txtItem(it) + ' ' + (foodById(it.fid)?.n || '')))).map(({ it, cm, di }) => `${txtItem(it)} (${cm.nombre}${(d.dias || []).length > 1 ? ' · ' + di.nombre : ''})`) : [];
    return { tit, vals: v.map(x => `${x.n} ${String(x.v).replace('.', ',')} ${x.u || ''}`.trim()), cli, choca: [...new Set(choca)], cambio }; }).filter(Boolean);
  return { fecha: an.fecha, reglas };
}
function htmlSaludDieta() {
  if (!ED?.cid) return ''; const s = saludDeDieta(ED.cid, ED); if (!s || !s.reglas.length) return '';
  const nota = notaTemporada(s), ya = String(ED.notas || '').includes('📌 Esta temporada');
  return `<div class="card" style="margin:8px 0;padding:12px 14px;border-left:5px solid #c92a2a"><b>🩺 Según su análisis del ${esc(fmtF(s.fecha))}</b> <span class="mut small">(solo tú lo ves)</span>
    ${s.reglas.map(r => `<div style="margin-top:8px;font-size:14px"><b>${esc(r.tit)}</b> <span class="mut small">${esc(r.vals.join(' · '))}</span><br>→ ${esc(r.cli.charAt(0).toUpperCase() + r.cli.slice(1))}.${r.choca.length ? `<br>⚠ En esta dieta: ${r.choca.map(esc).join(' · ')} · <i>${esc(r.cambio)}</i>` : r.cambio && !r.choca.length && !LAB_DIETA.find(x => x[2] === r.tit)?.[4] ? ` <i class="mut">(${esc(r.cambio)})</i>` : ''}</div>`).join('')}
    <div style="margin-top:10px;padding:8px 10px;border-radius:8px;background:light-dark(#fff5f5,#2a1515);font-size:13.5px"><b>📌 Para ella (sale al final de su dieta):</b> ${esc(nota)}</div>
    <div class="row" style="margin-top:8px"><button class="mini${ya ? '' : ' pri'}" data-saln="1">${ya ? '🔄 Actualizar la nota «Esta temporada»' : '📌 Poner «Esta temporada» en su dieta'}</button>${ya ? '<button class="mini del" data-saln="0">Quitar la nota</button>' : ''}</div></div>`;
}
const notaTemporada = s => `📌 Esta temporada, por tu último control de salud: ${s.reglas.map(r => r.cli).join('; ')}. Cualquier duda, lo vemos juntos con tu médico 💪`;
document.addEventListener('click', e => { const b = e.target.closest('[data-saln]'); if (!b || !ED) return;
  const lineas = String(ED.notas || '').split('\n').filter(l => !l.startsWith('📌 Esta temporada'));
  if (b.dataset.saln === '1') { const s = saludDeDieta(ED.cid, ED); if (s?.reglas.length) lineas.push(notaTemporada(s)); }
  ED.notas = lineas.join('\n'); $('#ed-notas').value = ED.notas; marcar(); renderEditor(); toast(b.dataset.saln === '1' ? '📌 Nota puesta al final de su dieta' : 'Nota quitada'); });

/* =================== 📈 Cómo le fue (al guardar una evaluación nueva) =================== */
function comoLeFue(c, ev) {
  const ant = evalsDe(c.id).filter(e => e.fecha < ev.fecha).pop(); if (!ant) return '';
  const r0 = C.calcular(c, ant), r1 = C.calcular(c, ev), obj = C.calcular(c, {}).objetivo || 'mantener';
  const M = [['Peso', ant.peso, ev.peso, 'kg', 0.3, obj === 'subir' ? 1 : obj === 'bajar' ? -1 : 0], ['% graso', r0.grasa, r1.grasa, '%', 0.5, -1], ['Masa magra', r0.magra, r1.magra, 'kg', 0.3, 1],
    ['Cintura', ant.cintura, ev.cintura, 'cm', 0.5, -1], ['Abdomen', ant.abdomen, ev.abdomen, 'cm', 0.5, -1], ['Glúteo', ant.gluteo, ev.gluteo, 'cm', 0.5, obj === 'subir' ? 1 : 0], ['Cuádriceps', ant.cuadriceps, ev.cuadriceps, 'cm', 0.5, obj === 'subir' ? 1 : 0], ['Brazo', ant.biceps, ev.biceps, 'cm', 0.5, obj === 'subir' ? 1 : 0]];
  const g = { v: [], m: [], r: [] };
  for (const [n, a, b, u, um, bueno] of M) { if (a == null || b == null || !isFinite(a) || !isFinite(b)) continue; const d = b - a, t = `${n} ${fmt(a)} → ${fmt(b)} ${u}`;
    if (Math.abs(d) < um) g.m.push(t); else if (!bueno) g.m.push(t + ` (${d > 0 ? '+' : ''}${fmt(d)})`); else (Math.sign(d) === bueno ? g.v : g.r).push(t + ` (${d > 0 ? '+' : ''}${fmt(d)})`); }
  if (obj === 'subir' && ev.peso > ant.peso && r1.grasa > r0.grasa + 1) { g.r.push('Subió de peso, pero también el % graso'); }
  const dias = Math.round((new Date(ev.fecha) - new Date(ant.fecha)) / 864e5);
  const concl = g.r.length > g.v.length ? 'Algo no está funcionando: revisa la dieta y el entreno con ella antes de cambiar mucho.' : g.v.length && !g.r.length ? 'Va muy bien: conviene mantener la dieta y solo afinar.' : g.v.length ? 'Va bien en lo principal: afina lo que no mejoró.' : 'Se mantuvo: si quiere avanzar, conviene mover un poco las calorías.';
  const ses = sesionesDe(c.id), sN = ses.find(s => s.fecha === ev.fecha), sA = ses.find(s => s.fecha < ev.fecha && s.fotos && Object.keys(s.fotos).length);
  const poses = sN && sA ? Object.keys(sN.fotos || {}).filter(p => sA.fotos?.[p]?.thumb && sN.fotos[p]?.thumb).slice(0, 3) : [];
  const d = ultimaDietaDe(c.id);
  return `<div class="card" style="margin-top:10px;padding:12px 14px;border-left:5px solid #2b8a3e"><b>📈 Cómo le fue · ${esc(fmtF(ant.fecha))} → ${esc(fmtF(ev.fecha))}</b> <span class="mut small">(${dias} días · objetivo: ${esc(C.OBJETIVOS[obj][0].toLowerCase())})</span>
    ${g.v.length ? `<div style="margin-top:6px">🟢 <b>Mejoró:</b> ${g.v.map(esc).join(' · ')}</div>` : ''}${g.m.length ? `<div style="margin-top:4px">⚪ <b>Se mantuvo:</b> ${g.m.map(esc).join(' · ')}</div>` : ''}${g.r.length ? `<div style="margin-top:4px">🔴 <b>Empeoró:</b> ${g.r.map(esc).join(' · ')}</div>` : ''}
    ${poses.length ? `<div style="display:grid;grid-template-columns:repeat(${poses.length},1fr);gap:6px;margin-top:8px">${poses.map(p => `<div style="display:grid;grid-template-columns:1fr 1fr;gap:2px"><img src="${sA.fotos[p].thumb}" alt="" style="width:100%;border-radius:6px"><img src="${sN.fotos[p].thumb}" alt="" style="width:100%;border-radius:6px"></div>`).join('')}</div><div class="small mut">Antes · ahora</div>` : ''}
    <div style="margin-top:8px">💬 <b>${esc(concl)}</b></div>
    ${d ? `<div class="row" style="margin-top:8px"><button class="pri" data-nuevadieta="${esc(c.id)}">🔁 Nueva dieta según esta evaluación</button></div>` : ''}</div>`;
}
/* =================== 🔁 Nueva dieta según su evaluación (parte de su última dieta) =================== */
async function nuevaDietaSegun(cid) {
  const base = ultimaDietaDe(cid), c = S.clientes[cid]; if (!base || !c) return toast('Esta clienta todavía no tiene dieta');
  const d = JSON.parse(JSON.stringify(base)); d.id = nid(); d.fecha = C.hoy(); d.mod = new Date().toISOString(); d.titulo = `Dieta ${fmtF(C.hoy())} · según su evaluación`; delete d.kcalManual; d.kcal = 0;
  d.dias.forEach(di => di.comidas.forEach(cm => cm.items.forEach(it => { delete it.gOrig; delete it.texto0; })));
  await put('dietas', d); ir('d-' + d.id);
  setTimeout(() => { const b = document.querySelector('[data-pacc="todo"]'); if (b) b.click(); else toast('Abre las perillas para ajustarla a su meta', 4000); }, 900);
  toast('🔁 Copié su última dieta y la ajusto a su nueva meta…', 4000);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-nuevadieta]'); if (b) nuevaDietaSegun(b.dataset.nuevadieta); });

/* =================== 💬 Conversar con la IA (en la dieta y en su análisis) =================== */
function chatIA({ titulo, contexto, historial, guardar, agregar, agregarTxt }) {
  const h = historial.slice();
  const m = modal(`<div class="row" style="margin-bottom:8px"><h3 style="margin:0 auto 0 0">${titulo}</h3><button data-cerrar>Cerrar</button></div>
    <div id="ch-log" style="max-height:55vh;overflow:auto;display:grid;gap:8px"></div>
    <div class="row" style="margin-top:10px;align-items:flex-end"><textarea id="ch-q" rows="2" style="flex:1" placeholder="Escribe tu pregunta: ej. ¿puedo subirle carbos los días de pierna?"></textarea><button class="pri" id="ch-env">Enviar</button></div>
    <p class="small mut" style="margin:6px 0 0">La IA ve sus datos sin su nombre. Nunca da dosis ni fármacos. ${iaCfg().key || iacCfg().key ? '' : '⚠ Conecta la IA en Ajustes para conversar.'}</p>`, true);
  const pintar = () => { m.querySelector('#ch-log').innerHTML = h.length ? h.map((x, i) => `<div style="padding:8px 10px;border-radius:10px;${x.r === 'tu' ? 'background:light-dark(#e7f5ff,#16283a);margin-left:30px' : 'background:light-dark(#f2f8f5,#1d2a25);margin-right:10px'}"><b>${x.r === 'tu' ? '🧑 Tú' : '🤖 Asesor'}</b><div style="white-space:pre-wrap">${esc(x.t)}</div>${x.r !== 'tu' && agregar ? `<button class="mini" data-chadd="${i}" style="margin-top:6px">${esc(agregarTxt)}</button>` : ''}</div>`).join('') : '<p class="mut">Pregúntame lo que quieras sobre ella: la dieta, su análisis, su entreno…</p>'; const l = m.querySelector('#ch-log'); l.scrollTop = l.scrollHeight; };
  pintar();
  m.addEventListener('click', e => { const b = e.target.closest('[data-chadd]'); if (b) { agregar(h[+b.dataset.chadd].t); b.disabled = true; b.textContent = '✅ Agregado'; } });
  m.querySelector('#ch-env').onclick = async () => {
    const q = m.querySelector('#ch-q').value.trim(); if (!q) return; if (!iaLista()) return pedirIA();
    h.push({ r: 'tu', t: q }); m.querySelector('#ch-q').value = ''; pintar(); const bt = m.querySelector('#ch-env'); bt.disabled = true; bt.textContent = '…';
    try { const t = await iaPedir(`${IA_ROL}\nEstás conversando con Rodrigo sobre una clienta.\n${contexto()}\nCONVERSACIÓN:\n${h.slice(-10).map(x => (x.r === 'tu' ? 'Rodrigo: ' : 'Asesor: ') + x.t).join('\n')}\nResponde como asesor, breve (máximo 8 líneas), concreto y en español sencillo. Si propones cambios, di exactamente cuáles.`, { json: false, temp: 0.4, sensible: true });
      h.push({ r: 'ia', t: String(t || '').trim() }); guardar(h.slice(-40)); }
    catch (er) { h.push({ r: 'ia', t: '⚠ ' + (er.message || er) }); }
    bt.disabled = false; bt.textContent = 'Enviar'; pintar();
  };
}
function chatDieta() {
  if (!ED) return;
  chatIA({ titulo: '💬 Conversar sobre esta dieta', historial: ED.chat || [], guardar: h => { ED.chat = h; marcar(); },
    agregarTxt: '➕ Agregar a sus indicaciones', agregar: t => { ED.notas = [String(ED.notas || '').trim(), t].filter(Boolean).join('\n'); $('#ed-notas').value = ED.notas; marcar(); },
    contexto: () => { const m = metaPer(), sd = ED.cid ? saludDeDieta(ED.cid, ED) : null;
      return `PERSONA:\n${perfilAnonimo(ED.cid)}\n${m ? `META: ${Math.round(m.kcal)} kcal, P ${Math.round(m.p)} g, CH ${Math.round(m.ch)} g, G ${Math.round(m.f)} g` : ''}\nDIETA (totales calculados por Pacman, úsalos): ${ED.dias.map(di => { const t = totDia(di); return `${di.nombre}: ${Math.round(t.kcal)} kcal, P ${Math.round(t.p)}, CH ${Math.round(t.ch)}, G ${Math.round(t.f)}`; }).join(' | ')}\n${ED.dias.map(di => `${di.nombre}:\n` + di.comidas.map(cm => `- ${cm.nombre}: ${cm.items.map(it => `${txtItem(it)} (${Math.round(itemN(it).kcal)} kcal)`).join('; ')}`).join('\n')).join('\n')}${sd?.reglas.length ? `\nANÁLISIS (${sd.fecha}): ${sd.reglas.map(r => r.tit + ' ' + r.vals.join(', ')).join('; ')}` : ''}`; } });
}
function chatAnalisis(an) {
  chatIA({ titulo: '💬 Conversar sobre este análisis', historial: an.chat || [], guardar: h => { put('documentos', { ...S.documentos[an.id], chat: h }); },
    agregarTxt: '➕ Agregar a su informe', agregar: t => { const d = S.documentos[an.id], ia = d.ia || { resumen: [], como: '', al: [], hi: [], en: [], med: [], cli: [], fecha: C.hoy() }; put('documentos', { ...d, ia: { ...ia, cli: [...(ia.cli || []), limpiarAtleta(t)].filter(Boolean) } }); },
    contexto: () => { const ev = evaluarAnalisis(S.documentos[an.id] || an), ia = (S.documentos[an.id] || an).ia;
      return `PERSONA:\n${perfilAnonimo(an.cid)}\nANÁLISIS DEL ${an.fecha}: ${ev.filas.map(x => `${x.n} ${x.v} ${x.u || ''} (${{ v: 'normal', a: 'vigilar', r: 'alerta' }[x.t]}${x.ref ? ', rango ' + x.ref : ''})`).join('; ')}${ia?.resumen?.length ? `\nREVISIÓN ANTERIOR: ${ia.resumen.join(' ')}` : ''}`; } });
}

/* ---- ✏ Detalles finales: corriges línea por línea, «🔄 Volver a calcular» y listo para enviar ---- */
const PROT_GRUPOS = [['pollo', /pollo|pechuga/], ['res', /\bres\b|bife|chuleta|lomo|carne(?! molida)/], ['carne molida', /carne molida/], ['pescado', /pescado|trucha|atun|pejerrey|sabalo|tilapia/], ['huevo', /huevo/], ['arroz', /arroz/]];
const gramosDeTexto = t => { const m = C.norm(clFrac(String(t))).match(/(\d+(?:\.\d+)?)\s*(gramos|grs|gr|g)\b/); return m ? +m[1] : null; };
// cosas que no cuadran entre comidas: el mismo alimento con cantidades muy distintas, carne muy poca o demasiada
function avisosCoherencia(d) {
  const out = [];
  for (const di of d.dias || []) {
    const vistos = {};
    di.comidas.forEach(cm => cm.items.forEach(it => { if (it.alt || it.cero) return; const t = C.norm(txtItem(it)), g = it.fid && !it.rec ? +it.g : gramosDeTexto(txtItem(it));
      for (const [n, re] of PROT_GRUPOS) if (re.test(t) && g) { (vistos[n] = vistos[n] || []).push({ g, cm: cm.nombre, t: txtItem(it) }); break; } }));
    for (const [n, l] of Object.entries(vistos)) {
      if (n !== 'huevo' && l.length > 1) { const mx = l.reduce((a, b) => b.g > a.g ? b : a), mn = l.reduce((a, b) => b.g < a.g ? b : a); if (mx.g >= mn.g * 2.5) out.push(`${di.nombre}: ${n} ${Math.round(mx.g)} g en ${mx.cm} y solo ${Math.round(mn.g)} g en ${mn.cm}. ¿Es así?`); }
      if (n !== 'huevo' && n !== 'arroz') for (const x of l) { if (x.g > 250) out.push(`${di.nombre}: ${x.cm} tiene ${Math.round(x.g)} g de ${n}: es mucho para una comida.`); else if (x.g < 50) out.push(`${di.nombre}: ${x.cm} tiene solo ${Math.round(x.g)} g de ${n}.`); }
    }
  }
  return [...new Set(out)];
}
/* ---- 🥚 opciones rápidas en cada alimento (Detalles finales): claras/entero, gramos, porciones, ⇄ igual kcal ---- */
const ponerNum = (t, x) => { const v = C.numTxt(x); return NUM_RE.test(t) ? t.replace(NUM_RE, v) : `${v} ${t.charAt(0).toLowerCase() + t.slice(1)}`; };
const ponerGr = (t, g) => /\d+(?:[.,]\d+)?\s*(gramos|grs|gr|g)\b/i.test(t) ? t.replace(/\d+(?:[.,]\d+)?(\s*)(gramos|grs|gr|g)\b/i, `${g}$1$2`) : `${t} ${g} gr`;
const ALT_PROT = [['pollo', 'Pechuga de pollo a la plancha', /pollo|pechuga/], ['trucha', 'Trucha a la plancha', /trucha|pescado/], ['atún', 'Atún al agua', /atun/], ['res', 'Bife de res a la plancha', /\bres\b|bife|chuleta|lomo|carne(?! molida)/], ['carne molida', 'Carne molida', /molida/]],
  ALT_CARB = [['arroz', 'Arroz blanco', /arroz/], ['papa', 'Papa hervida', /\bpapa/], ['camote', 'Camote hervido', /camote/], ['quinua', 'Quinua cocida', /quinua/], ['fideo', 'Fideo cocido', /fideo|pasta/]];
function opcionesItem(it) {
  if (it.alt || it.cero) return [];
  const t = txtItem(it), n = C.norm(t), num = (t.match(NUM_RE) || [])[0], N = num ? valNum(num) : 1, op = [], add = (l, txt) => { if (txt && txt !== t && !op.some(o => o[1] === txt)) op.push([l, txt]); };
  if (it.rec) { for (const k of [1, 2, 3, 4]) if (k !== Math.round(N)) add(`${k} porc.`, ponerNum(t, k)); return op; }
  if (/\bhuevo/.test(n) && !/\+|clara|yema/.test(n)) { const e = Math.max(1, Math.round(N)); add(`${Math.max(1, e - 1)} entero${e - 1 > 1 ? 's' : ''}`, e > 1 ? `${e - 1} huevo${e - 1 > 1 ? 's' : ''} entero${e - 1 > 1 ? 's' : ''}` : ''); add(`${e + 1} enteros`, `${e + 1} huevos enteros`); add('solo claras', `${e * 2} claras de huevo`); add('1 entero + 2 claras', '1 huevo entero + 2 claras de huevo'); add('2 claras + 1 entero', `1 huevo entero + ${Math.max(2, e * 2 - 2)} claras de huevo`); return op; }
  if (/clara/.test(n)) { const e = Math.max(1, Math.round(N)); add('−1 clara', e > 1 ? ponerNum(t, e - 1) : ''); add('+1 clara', ponerNum(t, e + 1)); add('1 entero + 2 claras', '1 huevo entero + 2 claras de huevo'); return op; }
  const esProt = /pollo|pechuga|\bres\b|bife|chuleta|lomo|carne|pescado|trucha|atun|pejerrey|hamburguesa/.test(n), esCarb = /arroz|papa|camote|fideo|quinua|yuca|pasta|mote/.test(n);
  if (esProt || esCarb) { for (const g of esProt ? [100, 120, 150, 180] : [80, 100, 150, 200]) add(`${g} g`, ponerGr(t, g));
    if (esProt && /frit/.test(n)) add('a la plancha', t.replace(/frit[oa]s?/i, 'a la plancha')); else if (esProt && !/plancha|horno|parrilla|hervid|cocid/.test(n)) add('a la plancha', t.replace(/^([^\d]*?)(\s+\d|$)/, '$1 a la plancha$2'));
    if (esCarb && /arroz/.test(n) && !/integral/.test(n)) add('integral', t.replace(/arroz( blanco)?/i, 'arroz integral'));
    return op; }
  if (/leche/.test(n)) { if (!/descrem/.test(n)) add('descremada', t.replace(/leche( entera)?/i, 'leche descremada')); if (!/deslact/.test(n)) add('deslactosada', t.replace(/leche( entera| descremada)?/i, 'leche deslactosada')); return op; }
  if (/yog/.test(n) && !/griego/.test(n)) { add('griego', t.replace(/yog\w*/i, 'yogurt griego')); return op; }
  if (/\bpan\b/.test(n)) { if (!/integral/.test(n)) add('integral', t.replace(/\bpan( blanco)?/i, 'pan integral')); for (const k of [1, 2]) if (k !== Math.round(N)) add(`${k} rebanada${k > 1 ? 's' : ''}`, ponerNum(t, k)); return op; }
  if (/palta|aceite|mantequilla|mani|almendra|nuez/.test(n) || /platano|manzana|papaya|naranja|fruta|melon|mandarina|pera|frutilla/.test(n)) { for (const k of [0.5, 1, 2]) if (Math.abs(k - N) > 0.01) add(C.numTxt(k), ponerNum(t, k)); return op; }
  return op;
}
// ⇄ con las mismas calorías: pollo → trucha / atún…, arroz → papa / camote…
function cambiosIgualKcal(it, foods, idx) {
  const t = C.norm(txtItem(it)), k = itemN(it).kcal; if (!k || it.alt || it.cero) return [];
  const lista = /pollo|pechuga|\bres\b|bife|chuleta|lomo|carne|pescado|trucha|atun/.test(t) ? ALT_PROT : /arroz|papa|camote|fideo|quinua/.test(t) ? ALT_CARB : null; if (!lista) return [];
  return lista.filter(([, , re]) => !re.test(t)).slice(0, 3).map(([l, x]) => { const r = clLinea(`${x} 100 gr`, foods, idx, [], []); const k100 = r ? (r.fid ? itemN(r).kcal : +r.k || 0) : 0; if (!k100) return null; const g = Math.max(10, Math.round(k * 100 / k100 / 10) * 10); return [`⇄ ${l} ${g} g`, `${x} ${g} gr`]; }).filter(Boolean);
}

function detallesFinales() {
  if (!ED) return;
  const idx = alimentos().filter(f => !f.oculto).map(f => ({ f, k: C.norm(C.nombreLimpio(f.n).replace(/\(.*?\)/g, ' ')).replace(/\s+/g, ' ').trim() })).filter(x => x.k.length >= 6);
  const OPS = {};
  const kcalTxt = txt => { const r = clLinea(txt, alimentos(), idx, ED.recetas || [], []); return r ? (r.fid ? itemN(r).kcal : (+r.k || 0) * (+r.g || 0) / 100) : 0; };
  const chips = (it, key) => { const base = itemN(it).kcal, ops = [...opcionesItem(it), ...cambiosIgualKcal(it, alimentos(), idx)]; OPS[key] = ops; if (!ops.length) return '';
    return `<div style="display:flex;flex-wrap:wrap;gap:4px;margin:2px 0 6px 4px">${ops.map(([l, txt], o) => { const d = Math.round(kcalTxt(txt) - base); return `<button class="mini" data-dfop="${key}|${o}" style="padding:3px 8px;font-size:12.5px">${esc(l)}${l.startsWith('⇄') ? '' : ` <span style="color:${d > 0 ? '#c77700' : d < 0 ? '#2b8a3e' : 'var(--mut)'}">${d > 0 ? '+' : ''}${d}</span>`}</button>`; }).join('')}</div>`; };
  const pintar = () => {
    const av = avisosCoherencia(ED), m = metaPer();
    return `${av.length ? `<div style="padding:8px 12px;border-radius:10px;background:light-dark(#fff4e6,#3a2a12);font-size:14px;margin-bottom:8px"><b>🔎 Revisa esto</b>${av.map(x => `<div style="margin-top:3px">⚠ ${esc(x)}</div>`).join('')}</div>` : '<div class="small" style="margin-bottom:8px">✅ No veo cantidades raras entre comidas.</div>'}
      ${ED.dias.map((di, d) => { const t = totDia(di); return `<div style="margin:10px 0 4px;font-weight:700">${esc(di.nombre)} <span class="small mut" style="font-weight:400">· ${fmt(t.kcal, 0)} kcal · P ${fmt(t.p, 0)} · CH ${fmt(t.ch, 0)} · G ${fmt(t.f, 0)}${m ? ` <span style="color:${Math.abs(t.kcal - m.kcal) / m.kcal < 0.06 ? '#2b8a3e' : '#c77700'}">(meta ${fmt(m.kcal, 0)})</span>` : ''}</span></div>` +
        di.comidas.map((cm, c) => `<div class="small" style="font-weight:700;margin:8px 0 2px">${esc(cm.nombre)}</div>` + cm.items.map((it, i) => `<div style="display:flex;gap:6px;align-items:center;margin:3px 0"><input data-df="${d}|${c}|${i}" value="${esc(txtItem(it))}" style="flex:1;min-width:0;font-size:15px"><span class="small mut" style="width:62px;text-align:right">${it.alt ? 'opción' : fmt(itemN(it).kcal, 0) + ' kcal'}</span></div>${chips(it, `${d}|${c}|${i}`)}`).join('')).join(''); }).join('')}`;
  };
  const m = modal(`<div class="row" style="margin-bottom:8px"><h3 style="margin:0 auto 0 0">✏ Detalles finales</h3><button data-cerrar>Cerrar</button></div>
    <p class="small mut" style="margin:0 0 8px">Corrige lo que quieras escribiendo la cantidad en la línea (ej. «Pollo a la plancha 150 gr») y toca <b>🔄 Volver a calcular</b>.</p><div id="df-box">${pintar()}</div>
    <div style="display:grid;gap:8px;margin-top:12px;position:sticky;bottom:0;background:var(--bg);padding-top:8px"><button class="big" id="df-calc">🔄 Volver a calcular calorías</button><button class="pri big" id="df-ok" style="background:#25a35a;border-color:#25a35a">✅ Listo: revisar y enviar</button></div>`, true);
  const recalcular = () => { let n = 0; const sup = [];
    m.querySelectorAll('[data-df]').forEach(inp => { const [d, c, i] = inp.dataset.df.split('|').map(Number), it = ED.dias[d]?.comidas[c]?.items[i]; if (!it) return; const nuevo = inp.value.trim(); if (nuevo === txtItem(it)) return;
      if (!nuevo) { ED.dias[d].comidas[c].items[i] = null; n++; return; }
      const r = clLinea(nuevo, alimentos(), idx, ED.recetas || [], sup); ED.dias[d].comidas[c].items[i] = r ? { ...r, calc: 1, ...(it.lock ? { lock: 1 } : {}) } : { fid: '', n: nuevo, texto: nuevo, g: 0, k: 0, p: 0, ch: 0, f: 0 }; n++; });
    ED.dias.forEach(di => di.comidas.forEach(cm => { cm.items = cm.items.filter(Boolean); }));
    if (n) { PER.undo.push(JSON.stringify(ED.dias)); marcar(); renderEditor(); }
    m.querySelector('#df-box').innerHTML = pintar(); toast(n ? `🔄 Recalculado (${n} línea${n > 1 ? 's' : ''} cambiada${n > 1 ? 's' : ''})` : '🔄 Recalculado: no había cambios', 3000); return n; };
  m.querySelector('#df-calc').onclick = recalcular;
  m.addEventListener('click', e => { const b = e.target.closest('[data-dfop]'); if (!b) return; const [d, c, i, o] = b.dataset.dfop.split('|'), key = `${d}|${c}|${i}`, op = OPS[key]?.[+o], inp = m.querySelector(`[data-df="${key}"]`); if (!op || !inp) return; inp.value = op[1]; recalcular(); });
  m.querySelector('#df-ok').onclick = () => { recalcular(); cerrar(); verAjuste(); };
}

/* =================== 📚 Boletín informativo: cuánto se recomienda según el deporte y el tipo de dieta =================== */
// Rangos generales de consensos (ISSN 2017, ACSM/AND/DC 2016, Helms 2014, revisiones de deportes de combate). Son guías, no reglas.
const BOL_DEPORTES = [
  // [icono, deporte, proteína g/kg, carbos g/kg, grasa % de kcal, consejo, micronutrientes, proteína por masa magra, grupo]
  ['🏆', 'Fisicoculturismo · volumen', [1.6, 2.2], [4, 7], [20, 30], 'Superávit pequeño (+5 a +15 %) para ganar músculo con poca grasa.', ['Hierro', 'Vitamina D', 'Calcio'], 0, 'Fuerza y físico'],
  ['🏆', 'Fisicoculturismo · definición', [2.3, 3.1], [2, 5], [15, 30], 'Proteína alta (2,3 a 3,1 g por kg de masa magra) para no perder músculo; bajar 0,5 a 1 % del peso por semana.', ['Hierro', 'Vitamina D', 'Calcio', 'Sodio y potasio'], 1, 'Fuerza y físico'],
  ['👙', 'Bikini · wellness · figura (preparación)', [2.3, 3.1], [2, 5], [20, 30], 'Igual que definición. Si se le va la regla o duerme muy mal, la energía está demasiado baja: subir calorías y consultar al médico.', ['Hierro', 'Calcio', 'Vitamina D'], 1, 'Fuerza y físico'],
  ['🏋', 'Powerlifting', [1.6, 2.2], [3, 5], [25, 35], 'Pocas repeticiones y descansos largos: gasta menos carbos que el culturismo; subir carbos en semanas de mucho volumen.', ['Vitamina D', 'Calcio', 'Magnesio'], 0, 'Fuerza y físico'],
  ['🏋', 'Halterofilia (pesas olímpicas)', [1.6, 2.2], [4, 7], [20, 30], 'Mucha técnica y potencia; si compite por categoría de peso, bajar de forma gradual.', ['Hierro', 'Calcio', 'Vitamina D'], 0, 'Fuerza y físico'],
  ['🏋', 'CrossFit · entrenamiento funcional', [1.6, 2.2], [5, 8], [20, 30], 'Alta intensidad: los carbos alrededor del entreno ayudan a rendir y recuperar.', ['Hierro', 'Magnesio', 'Sodio y potasio'], 0, 'Fuerza y físico'],
  ['🤸', 'Gimnasia · calistenia', [1.4, 2.0], [4, 7], [20, 30], 'Deporte de peso liviano: no restringir de más; comer poco frena el crecimiento, los huesos y la regla.', ['Calcio', 'Hierro', 'Vitamina D'], 0, 'Fuerza y físico'],
  ['🏃', 'Atletismo · velocidad y saltos', [1.6, 2.0], [3, 6], [20, 30], 'Sesiones cortas y explosivas: carbos moderados, más en días de doble sesión.', ['Hierro', 'Calcio', 'Vitamina D'], 0, 'Fuerza y físico'],
  ['🥏', 'Atletismo · lanzamientos', [1.6, 2.2], [3, 6], [20, 35], 'Fuerza y potencia: proteína en cada comida, carbos según el volumen.', ['Vitamina D', 'Calcio'], 0, 'Fuerza y físico'],
  ['🥊', 'Boxeo', [1.6, 2.2], [4, 8], [20, 30], 'Carbos según la carga del día; bajar de peso de forma gradual, no deshidratándose a última hora.', ['Hierro', 'Sodio y potasio', 'Magnesio', 'Vitamina D'], 0, 'Combate'],
  ['🦵', 'Kickboxing · muay thai', [1.6, 2.2], [4, 8], [20, 30], 'Mucho cardio y golpes: carbos antes y después del entreno; agua y sal si suda mucho.', ['Hierro', 'Sodio y potasio', 'Magnesio'], 0, 'Combate'],
  ['🤼', 'MMA', [1.6, 2.2], [4, 8], [20, 30], 'Mezcla fuerza, cardio y lucha: más carbos en días de sparring o doble sesión. Corte de peso solo gradual.', ['Hierro', 'Sodio y potasio', 'Magnesio', 'Vitamina D'], 0, 'Combate'],
  ['🥋', 'Judo · lucha · jiu-jitsu', [1.6, 2.2], [3, 7], [20, 30], 'Mucha fuerza de agarre y peleas largas: proteína alta, carbos según la carga.', ['Hierro', 'Calcio', 'Sodio y potasio'], 0, 'Combate'],
  ['🥋', 'Karate · taekwondo', [1.6, 2.0], [3, 7], [20, 30], 'Mucha técnica y explosividad: carbos moderados y más en días de combate o doble sesión.', ['Hierro', 'Calcio', 'Vitamina D', 'Sodio y potasio'], 0, 'Combate'],
  ['⚽', 'Fútbol', [1.6, 2.2], [3, 8], [20, 30], 'Días suaves 3-4 g/kg de carbos; día del partido y el anterior 6-8 g/kg.', ['Hierro', 'Sodio y potasio', 'Vitamina D'], 0, 'Equipo'],
  ['⚽', 'Futsal (fulbito)', [1.6, 2.0], [4, 8], [20, 30], 'Muchos piques: más carbos el día del partido; hidratarse en el medio tiempo.', ['Hierro', 'Sodio y potasio'], 0, 'Equipo'],
  ['🏀', 'Básquet', [1.4, 2.0], [5, 8], [20, 30], 'Saltos y piques: carbos antes del partido y proteína después.', ['Hierro', 'Calcio', 'Sodio y potasio'], 0, 'Equipo'],
  ['🏐', 'Vóley', [1.4, 1.8], [4, 7], [20, 30], 'Muchos saltos: cuidar calcio y vitamina D para los huesos.', ['Calcio', 'Vitamina D', 'Hierro'], 0, 'Equipo'],
  ['🏉', 'Rugby', [1.6, 2.2], [3, 6], [25, 35], 'Mucho contacto y masa muscular: proteína alta; carbos según los días de partido.', ['Hierro', 'Vitamina D', 'Calcio'], 0, 'Equipo'],
  ['🤾', 'Handball · hockey', [1.4, 2.0], [5, 8], [20, 30], 'Intermitente e intenso: más carbos en días de partido.', ['Hierro', 'Sodio y potasio'], 0, 'Equipo'],
  ['🎾', 'Tenis · pádel · ráquetbol', [1.4, 1.8], [6, 10], [20, 30], 'Partidos largos: carbos altos en temporada fuerte (las mujeres suelen necesitar un poco menos); bebida con sal en partidos de más de 1 hora.', ['Sodio y potasio', 'Hierro', 'Magnesio'], 0, 'Raqueta'],
  ['🏸', 'Tenis de mesa · bádminton', [1.4, 1.8], [4, 7], [20, 30], 'Reflejos y piques cortos: carbos moderados, más en torneos.', ['Hierro', 'Magnesio'], 0, 'Raqueta'],
  ['🏃', 'Running 5-10 km', [1.4, 1.8], [5, 7], [20, 30], 'Una hora de entreno al día = carbos moderados; más antes de carreras.', ['Hierro', 'Sodio y potasio', 'Calcio'], 0, 'Resistencia'],
  ['🏃', 'Maratón · trail · ultras', [1.4, 2.0], [7, 12], [20, 30], 'Mucho volumen = muchos carbos (8 a 12 g/kg en semanas largas); comer también durante las salidas largas.', ['Hierro', 'Sodio y potasio', 'Calcio'], 0, 'Resistencia'],
  ['🚴', 'Ciclismo · MTB', [1.4, 1.8], [6, 12], [20, 30], 'Según las horas de bici: 6 g/kg con 1 hora al día, hasta 10-12 g/kg en salidas de 4 horas o más.', ['Hierro', 'Sodio y potasio', 'Calcio'], 0, 'Resistencia'],
  ['🏊', 'Natación', [1.4, 2.0], [3, 10], [20, 30], 'Carbos según cuántos metros nada: pocos en días técnicos, muchos en doble sesión. Proteína después de cada entreno.', ['Hierro', 'Vitamina D', 'Calcio'], 0, 'Resistencia'],
  ['🏊', 'Triatlón', [1.4, 2.0], [6, 12], [20, 30], 'Tres deportes = mucho gasto: carbos altos y repartidos en el día.', ['Hierro', 'Sodio y potasio', 'Calcio'], 0, 'Resistencia'],
  ['🚣', 'Remo · canotaje', [1.4, 2.0], [5, 10], [20, 30], 'Fuerza + resistencia: carbos altos en temporada de mucho volumen.', ['Hierro', 'Calcio', 'Vitamina D'], 0, 'Resistencia'],
  ['🏔', 'Andinismo · trekking en altura', [1.4, 2.0], [5, 10], [20, 35], 'En altura se gasta más y baja el apetito: comidas pequeñas y seguidas con carbos fáciles, mucha agua.', ['Hierro', 'Sodio y potasio'], 0, 'Resistencia'],
  ['💪', 'Gimnasio para salud y tonificar', [1.4, 1.8], [3, 5], [25, 35], 'Comida real, proteína en cada comida y verduras.', ['Vitamina D', 'Calcio', 'Fibra'], 0, 'Salud'],
  ['💃', 'Baile · aeróbicos · zumba', [1.2, 1.6], [3, 5], [25, 35], 'Moverse 1 hora: carbos moderados y proteína repartida en el día.', ['Hierro', 'Calcio'], 0, 'Salud'],
  ['🔥', 'Bajar grasa (sin competir)', [1.6, 2.4], [2, 4], [20, 35], 'Déficit de 10 a 20 %; la proteína alta cuida el músculo y da saciedad.', ['Fibra', 'Hierro', 'Calcio'], 0, 'Salud'],
  ['👵', 'Adultos mayores que hacen fuerza', [1.2, 1.6], [3, 5], [25, 35], 'Repartir 25-30 g de proteína en 3-4 comidas para no perder músculo.', ['Vitamina D', 'Calcio', 'Vitamina B12'], 0, 'Salud'],
];
const BOL_DIETAS = [
  ['⚖️', 'Equilibrada / flexible', [25, 50, 25], 'Casi todos: fácil de seguir y de ajustar.', 'Cuidar que la proteína llegue a la meta.'],
  ['🍗', 'Alta en proteína', [35, 35, 30], 'Definición y saciedad; cuidar el músculo en déficit.', 'Que no desplace todas las verduras y carbos de entreno.'],
  ['🥑', 'Keto (cetogénica)', [20, 5, 75], 'Pérdida de grasa en personas que la toleran (menos de 50 g de carbos al día).', 'Si las calorías y la proteína son iguales, baja grasa igual que otras dietas; puede bajar el rendimiento en alta intensidad (boxeo, CrossFit, sprints).'],
  ['🥗', 'Baja en carbos (moderada)', [30, 20, 50], 'Quien entrena poco o tiene glucosa alta.', 'Menos energía en entrenos intensos.'],
  ['🫒', 'Mediterránea', [20, 45, 35], 'Salud del corazón y colesterol (pescado, aceite de oliva, verduras).', 'Las porciones de aceite y frutos secos suman muchas calorías.'],
  ['⏰', 'Ayuno intermitente 16/8', [25, 45, 30], 'Quien prefiere comer en menos horas.', 'Baja grasa igual que una dieta normal con las mismas calorías; repartir bien la proteína.'],
  ['🌱', 'Vegetariana / vegana', [22, 53, 25], 'Quien no come carne.', 'Vigilar B12, hierro, zinc, calcio y omega 3; combinar legumbres y cereales.'],
  ['🔄', 'Ciclado de carbos', [30, 45, 25], 'Fisicoculturismo y fuerza: más carbos los días de pierna, menos en descanso.', 'Más trabajo de planificación.'],
  ['📈', 'Aumento de masa muscular', [25, 50, 25], 'Ganar músculo: superávit de +5 a +15 %.', 'Si sube mucho la cintura, el superávit es demasiado.'],
];
const BOL_MICRO = [
  ['🩸', 'Hierro', 'Lleva oxígeno a los músculos', 'Mujeres, resistencia, vegetarianas', 'carne roja magra, hígado, pescado, lentejas y quinua + un cítrico'],
  ['☀️', 'Vitamina D', 'Huesos, músculo y defensas', 'Quien toma poco sol o entrena bajo techo', 'sol 15 minutos al día, pescado, huevo'],
  ['🦴', 'Calcio', 'Huesos y contracción muscular', 'Mujeres, deportes de peso, poca leche', 'leche, yogurt, queso, tarwi, sardinas'],
  ['🧂', 'Sodio y potasio', 'Hidratación y calambres', 'Quien suda mucho: combate, resistencia', 'sal con medida, plátano, papa, palta, agua'],
  ['🌙', 'Magnesio', 'Músculo, sueño y energía', 'Entrenos intensos', 'frutos secos, semillas, cacao, verduras de hoja'],
  ['🧠', 'Vitamina B12', 'Energía y sangre', 'Veganas y vegetarianas', 'carne, huevo, pescado, lácteos'],
  ['🐟', 'Omega 3', 'Corazón e inflamación', 'Quien casi no come pescado', 'trucha, sardina, atún, linaza, chía'],
  ['🥦', 'Fibra', 'Digestión y saciedad', 'Todas, sobre todo en déficit', 'verduras, frutas, avena, legumbres'],
];
const BOL_FUENTES = [['ISSN: proteína y ejercicio (2017)', 'https://pubmed.ncbi.nlm.nih.gov/28642676/'], ['ACSM / Academy of Nutrition and Dietetics / Dietitians of Canada: nutrición y rendimiento (2016)', 'https://pubmed.ncbi.nlm.nih.gov/26917108/'], ['Helms y col.: preparación de fisicoculturismo natural (2014)', 'https://pubmed.ncbi.nlm.nih.gov/24864135/'], ['ISSN: dietas y composición corporal (2017)', 'https://pubmed.ncbi.nlm.nih.gov/28630601/'], ['Nutrición y reducción de peso en deportes de combate (revisión)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8334642/'], ['Estrategias individuales en deportes de combate olímpicos', 'https://pubmed.ncbi.nlm.nih.gov/28316263/'], ['Slater y Phillips: deportes de fuerza (velocidad, pesas, lanzamientos, culturismo) (2011)', 'https://www.tandfonline.com/doi/full/10.1080/02640414.2011.574722'], ['Stellingwerff y col.: deportes de potencia (remo, canotaje, natación, ciclismo de pista) (2011)', 'https://pubmed.ncbi.nlm.nih.gov/21793766/'], ['UEFA: nutrición en el fútbol (2021)', 'https://research-portal.st-andrews.ac.uk/en/publications/uefa-expert-group-statement-on-nutrition-in-elite-football-curren/'], ['Ranchordas y col.: nutrición para el tenis (2013)', 'https://pubmed.ncbi.nlm.nih.gov/24149799/'], ['Shaw y col.: nutrición para la natación (2014)', 'https://pubmed.ncbi.nlm.nih.gov/24903758/'], ['Nutrición e hidratación para el andinismo en altura (2023)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9965509/']];
function barraRango(lo, hi, max, col, u) { const a = lo / max * 100, b = hi / max * 100; return `<div style="position:relative;height:16px;background:light-dark(#eef1ef,#2a2f2c);border-radius:8px;margin:3px 0"><i style="position:absolute;left:${a}%;width:${b - a}%;top:0;bottom:0;background:${col};border-radius:8px"></i><span style="position:absolute;${b < 62 ? `left:calc(${b}% + 6px);color:var(--ink)` : `right:calc(${100 - a}% + 6px);color:var(--ink)`};top:0;font:700 12px/16px Inter,sans-serif;white-space:nowrap">${String(lo).replace('.', ',')}–${String(hi).replace('.', ',')} ${u}</span></div>`; }
function boletinTablas(m, c, desdeEval) {
  const u = c ? ultima(c.id) : null, peso = u ? +u.peso || null : null, magra = c && u ? C.calcular(c, u).magra || null : null;
  const tDia = !desdeEval && ED?.dias?.[DIA] ? totDia(ED.dias[DIA]) : null;
  const tarjetaDep = ([ic, n, P, CH, G, tip, mic, lbm, grupo], i) => `<div class="card" style="margin:8px 0;padding:10px 12px"><div class="row" style="align-items:center"><b style="margin-right:auto">${ic} ${esc(n)}</b><button class="mini" data-pq="dep:${esc(n)}">❓ ¿Por qué?</button></div>
    <div class="small" style="display:grid;grid-template-columns:72px 1fr;gap:2px 8px;align-items:center;margin-top:6px"><span>Proteína</span>${barraRango(P[0], P[1], 3.5, '#e8590c', 'g/kg')}<span>Carbos</span>${barraRango(CH[0], CH[1], 12, '#d8a32a', 'g/kg')}<span>Grasa</span>${barraRango(G[0], G[1], 50, '#2b8a3e', '%')}</div>
    <div class="small" style="margin-top:6px">💡 ${esc(tip)}</div><div class="chips" style="margin-top:4px">${mic.map(m => `<span class="mini" style="border:1px solid var(--line);border-radius:12px;padding:2px 8px">${esc(m)}</span>`).join(' ')}</div>
    ${peso ? `<div class="small" style="margin-top:6px;padding:6px 8px;border-radius:8px;background:light-dark(#eef7f3,#1d2a25)">👤 Para ${esc(separarNombre(c)[0])} (${fmt(peso, 1)} kg): proteína <b>${fmt(P[0] * (lbm && magra ? magra : peso), 0)}–${fmt(P[1] * (lbm && magra ? magra : peso), 0)} g</b>${lbm && magra ? ` <span class="mut">(por sus ${fmt(magra, 1)} kg de masa magra)</span>` : ''} · carbos <b>${fmt(CH[0] * peso, 0)}–${fmt(CH[1] * peso, 0)} g</b> al día${tDia ? ` · <span class="mut">esta dieta: P ${fmt(tDia.p, 0)} g, CH ${fmt(tDia.ch, 0)} g</span>` : ''}</div>` : ''}</div>`;
  const dieta = ([ic, n, [p, ch, g], bueno, ojo]) => `<div class="card" style="margin:8px 0;padding:10px 12px"><div class="row" style="align-items:center"><b style="margin-right:auto">${ic} ${esc(n)}</b><button class="mini" data-pq="die:${esc(n)}">❓ ¿Por qué?</button></div>
    <div style="display:flex;height:18px;border-radius:9px;overflow:hidden;margin:6px 0;font:700 11px Inter,sans-serif;color:#fff;text-align:center;line-height:18px"><span style="width:${p}%;background:#e8590c">P ${p}%</span><span style="width:${Math.max(ch, 9)}%;background:#d8a32a">${ch}%</span><span style="flex:1;background:#2b8a3e">G ${g}%</span></div>
    <div class="small">👍 ${esc(bueno)}</div><div class="small" style="margin-top:2px">⚠ ${esc(ojo)}</div></div>`;
  const ver = k => { m.querySelectorAll('[data-bol]').forEach(b => b.classList.toggle('on', b.dataset.bol === k)); if (!['dep', 'tab', 'die', 'mic'].includes(k)) return;
    const grupos = [...new Set(BOL_DEPORTES.map(d => d[8]))], rng = ([a, b]) => `${String(a).replace('.', ',')}–${String(b).replace('.', ',')}`;
    m.querySelector('#bol-box').innerHTML = k === 'dep' ? `<input id="bol-q" placeholder="🔎 Busca el deporte: ej. boxeo, fútbol, natación" style="margin:4px 0">` + grupos.map(g => `<div data-bolg><h4 style="margin:12px 0 2px">${esc(g)}</h4>${BOL_DEPORTES.filter(d => d[8] === g).map(tarjetaDep).join('')}</div>`).join('')
      : k === 'tab' ? `<div style="overflow-x:auto"><table style="font-size:13px;width:100%"><thead><tr><th>Deporte</th><th>Proteína g/kg</th><th>Carbos g/kg</th><th>Grasa %</th></tr></thead><tbody>${grupos.map(g => `<tr><td colspan="4" style="background:light-dark(#eef7f3,#1d2a25);font-weight:800">${esc(g)}</td></tr>` + BOL_DEPORTES.filter(d => d[8] === g).map(([ic, n, P, CH, G, , , lbm]) => { const base = lbm && magra ? magra : peso; return `<tr><td>${ic} ${esc(n)}${peso ? `<br><span class="small mut">👤 ${esc(separarNombre(c)[0])}: P ${fmt(P[0] * base, 0)}–${fmt(P[1] * base, 0)} g · CH ${fmt(CH[0] * peso, 0)}–${fmt(CH[1] * peso, 0)} g</span>` : ''}</td><td style="color:#e8590c;font-weight:700;white-space:nowrap">${rng(P)}${lbm ? '*' : ''}</td><td style="color:#b8860b;font-weight:700;white-space:nowrap">${rng(CH)}</td><td style="color:#2b8a3e;font-weight:700;white-space:nowrap">${rng(G)}</td></tr>`; }).join('')).join('')}</tbody></table></div><p class="small mut">* por kg de masa magra. Grasa: % de las calorías del día. Los carbos suben con las horas de entreno: suave 3-5, 1 hora al día 5-7, 1-3 horas 6-10, más de 4 horas 8-12 g/kg.</p>`
      : k === 'die' ? BOL_DIETAS.map(dieta).join('')
      : `<div style="overflow-x:auto"><table style="font-size:13.5px;width:100%"><thead><tr><th></th><th>Para qué</th><th>Quién necesita más</th><th>Dónde está</th></tr></thead><tbody>${BOL_MICRO.map(([ic, n, para, quien, donde]) => `<tr><td><b>${ic} ${esc(n)}</b><br><button class="mini" data-pq="mic:${esc(n)}">❓ ¿Por qué?</button></td><td>${esc(para)}</td><td>${esc(quien)}</td><td>${esc(donde)}</td></tr>`).join('')}</tbody></table></div><p class="small mut">🏔 En La Paz (altura) conviene vigilar más el hierro y tomar más agua. Suplementos y dosis: siempre con su médico.</p>`; };
  m.addEventListener('input', e => { if (e.target.id !== 'bol-q') return; const q = C.norm(e.target.value);
    m.querySelectorAll('#bol-box [data-bolg]').forEach(g => { let n = 0; g.querySelectorAll('.card').forEach(cd => { const ok = !q || C.norm(cd.querySelector('b').textContent).includes(q); cd.style.display = ok ? '' : 'none'; n += ok; }); g.style.display = n ? '' : 'none'; }); });
  return ver;
}

// ---------- 🧠 ASESOR: todo lo de la clienta, actualizado (anónimo para la IA) ----------
function asesorDatos(cid) {
  const c = S.clientes[cid]; if (!c) return null;
  const base = datosGenerales(cid), med = avanceMedidas(c), u = ultima(cid), calc = u ? C.calcular(c, u) : {}, ud = ultimaDieta(cid), peso = u ? ipNum(u.peso) : null;
  const macros = ud ? (ud.base.dias || []).slice(0, 4).map(d => { const t = totDia(d); return { dia: d.nombre || '', kcal: Math.round(t.kcal), proteina_g: Math.round(t.p), carbos_g: Math.round(t.ch), grasa_g: Math.round(t.f), proteina_g_kg: peso ? +(t.p / peso).toFixed(2) : null, proteina_g_kg_magra: calc.magra ? +(t.p / calc.magra).toFixed(2) : null, carbos_g_kg: peso ? +(t.ch / peso).toFixed(2) : null, grasa_pct: t.kcal ? Math.round(t.f * 9 / t.kcal * 100) : null }; }) : [];
  const r = rutinasDe(cid)[0];
  const rutina = r ? { titulo: r.titulo || '', desde: r.inicio || '', dias: (r.dias || []).slice(0, 7).map(d => ({ dia: d.nombre || '', ejercicios: (d.items || []).filter(i => i.tipo !== 'grupo').slice(0, 12).map(i => [i.nombre, i.series || i.reps || ''].filter(Boolean).join(' ')) })) } : null;
  const ent = sesionesEnt(cid), g = infGeneralDe(cid)?.data;
  return { ...base, dias_desde_ultima_evaluacion: u ? diasEntre(u.fecha, C.hoy()) : null, peso_actual: peso, masa_magra_kg: calc.magra ? +calc.magra.toFixed(1) : null, grasa_actual: calc.grasa ? +calc.grasa.toFixed(1) : null,
    todas_las_medidas: med ? med.out.map(x => ({ medida: x.l, inicio: +x.a.toFixed(1), hoy: +x.b.toFixed(1), cambio: +x.d.toFixed(1), unidad: x.u, desde: x.fa })) : [],
    dieta_actual: ud ? { titulo: ud.titulo, macros_por_dia: macros } : null, rutina_actual: rutina,
    entrenos_registrados: { ultimos_30_dias: ent.filter(s => diasEntre(s.fecha, C.hoy()) <= 30).length, ultimo: ent[ent.length - 1]?.fecha || null },
    informe_final_puntos_a_cuidar: g ? (g.cuidar || []).map(x => x.tema + ': ' + x.que_hacer).slice(0, 6) : [] };
}
const BOL_REGLAS = `Eres el ASESOR CIENTÍFICO del coach Rodrigo (nutrición deportiva, fisicoculturismo y entrenamiento, La Paz, Bolivia). Tu trabajo es ENSEÑARLE y guiarlo: explica el porqué y el para qué de las cantidades con base en la ciencia (ISSN, ACSM, Helms, revisiones), di claramente qué está BIEN y qué está MAL o es mejorable, y cómo aplicarlo. Español claro, directo y motivador, sin juzgar. Si hay datos de una clienta (anónima), úsalos TODOS juntos: evaluaciones y medidas, dieta actual y sus macros, rutina, entrenos, análisis médicos, ciclo/productos que use y el informe final. Sobre fármacos o productos: NUNCA des dosis ni recomiendes usar, cambiar o combinar productos; solo explica qué vigilar y cuándo derivar al médico. Si algo puede ser peligroso, dilo primero.`;
function cajaRespuesta(r) {
  const L = (t, l) => l?.length ? `<div style="margin-top:6px"><b>${t}</b><ul style="margin:2px 0 0;padding-left:18px">${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '';
  const P = (t, x) => x ? `<div style="margin-top:6px"><b>${t}</b> ${esc(x)}</div>` : '';
  return `${r.alerta ? `<div class="pro-alerta pa-mal" style="margin:0 0 6px">🚨 ${esc(r.alerta)}</div>` : ''}<div style="font-size:15px;font-weight:700">${esc(r.respuesta || '')}</div>${P('🔬 Por qué:', r.por_que)}${P('🎯 Para qué sirve:', r.para_que)}${P('⬇ Si se queda corta:', r.si_falta)}${P('⬆ Si se pasa:', r.si_sobra)}${L('🛠 Cómo aplicarlo:', r.como_aplicar)}${r.para_esta_clienta ? `<div style="margin-top:8px;padding:8px 10px;border-radius:10px;background:light-dark(#eef7f3,#1d2a25)"><b>👤 Para esta clienta:</b> ${esc(r.para_esta_clienta)}</div>` : ''}${L('✅ Bien:', r.bien)}${L('⚠ A corregir:', r.mal)}${P('📚 Evidencia:', r.evidencia)}`;
}
const BOL_FORMATO = `Responde JSON {"respuesta":"1-3 frases directas","por_que":"mecanismo fisiológico simple","para_que":"","si_falta":"qué pasa si se queda corto","si_sobra":"qué pasa si se pasa","como_aplicar":["2-4 pasos concretos"],"para_esta_clienta":"solo si hay datos de clienta: qué significa para ella con SUS números","bien":["lo que está bien (si aplica)"],"mal":["lo que está mal o mejorable (si aplica)"],"evidencia":"nivel de evidencia y fuente (autor/organización, año)","alerta":"solo si hay un riesgo de salud, si no vacío"}`;
function boletin(cid) {
  const desdeEval = cid !== undefined; let c = desdeEval ? (S.clientes[cid] || null) : ED?.cid ? S.clientes[ED.cid] : null;
  const enEditor = !desdeEval && !!ED?.dias;
  const m = modal(`<div class="row" style="margin-bottom:6px"><h3 style="margin:0 auto 0 0">📚 Boletín informativo</h3><select id="bol-cli" style="max-width:240px"><option value="">— Sin clienta (aprender en general) —</option>${Object.values(S.clientes).sort((a, b) => a.nombre.localeCompare(b.nombre)).map(x => `<option value="${esc(x.id)}"${c?.id === x.id ? ' selected' : ''}>${esc(x.nombre)}</option>`).join('')}</select><button data-cerrar>Cerrar</button></div>
    <div class="chips" id="bol-tabs" style="margin-bottom:6px"><button class="mini on" data-bol="ase">🧠 Asesor IA</button><button class="mini" data-bol="rev">✅ Revisar dieta</button><button class="mini" data-bol="dep">🏅 Por deporte</button><button class="mini" data-bol="tab">📋 Tabla de todos</button><button class="mini" data-bol="die">🍽 Tipos de dieta</button><button class="mini" data-bol="mic">💊 Vitaminas y minerales</button><button class="mini" data-bol="est">📖 Estudio</button></div>
    <div class="small mut" id="bol-ley" style="margin-bottom:4px"></div>
    <div id="bol-box"></div>
    <details style="margin-top:10px"><summary class="small" style="cursor:pointer">📎 Fuentes</summary>${BOL_FUENTES.map(([t, u]) => `<div class="small" style="margin:4px 0">• <a href="${u}" target="_blank" rel="noopener">${esc(t)}</a></div>`).join('')}</details>`, true);
  let verTablas = boletinTablas(m, c, desdeEval), actual = 'ase', chat = [];
  const box = () => m.querySelector('#bol-box'), ley = t => { m.querySelector('#bol-ley').innerHTML = t; };
  const resumenCli = () => { if (!c) return ''; const d = asesorDatos(c.id); return `<div class="card" style="margin:6px 0;padding:8px 12px;font-size:13px">👤 <b>${esc(c.nombre)}</b> · ${d.evolucion?.evaluaciones || 0} evaluaciones${d.dias_desde_ultima_evaluacion != null ? ` (última hace ${d.dias_desde_ultima_evaluacion} días)` : ''} · ${d.dieta_actual ? 'dieta: ' + esc(d.dieta_actual.titulo || '') : 'sin dieta'} · ${d.rutina_actual ? 'rutina cargada' : 'sin rutina'} · ${d.entrenos_registrados.ultimos_30_dias} entrenos en 30 días · ${d.analisis ? 'análisis del ' + esc(fmtF(d.analisis.fecha)) : 'sin análisis'}${d.productos?.length ? ' · ciclo registrado' : ''}<br><span class="mut">El asesor usa todo esto actualizado (sin su nombre).</span></div>`; };
  const preguntar = async (q, extra = '') => {
    if (!iaLista()) return pedirIA();
    const zona = m.querySelector('#bol-chat'); if (!zona) return;
    const id = 'q' + nid(); zona.insertAdjacentHTML('beforeend', `<div class="card" style="margin:8px 0;padding:10px 12px;border-left:4px solid #d8b45a"><div class="small mut">🗣 ${esc(q)}</div><div id="${id}" style="margin-top:6px">⏳ Pensando con todos los datos…</div></div>`);
    zona.lastElementChild.scrollIntoView({ block: 'nearest' });
    try {
      const hist = chat.slice(-3).map(x => `P: ${x.q}\nR: ${x.r.respuesta}`).join('\n');
      const r = await iaPedir(`${BOL_REGLAS}\n${BOL_FORMATO}\n${c ? 'DATOS DE LA CLIENTA (anónimos, actualizados hoy ' + C.hoy() + '): ' + JSON.stringify(asesorDatos(c.id)).slice(0, 14000) : 'No hay clienta elegida: responde en general.'}\n${extra}${hist ? '\nCONVERSACIÓN PREVIA:\n' + hist : ''}\nPREGUNTA DEL COACH: ${q}`, { temp: 0.35, sensible: true, largo: true });
      chat.push({ q, r }); m.querySelector('#' + id).innerHTML = cajaRespuesta(r);
    } catch (e) { m.querySelector('#' + id).innerHTML = `<span style="color:#c0392b">No se pudo: ${esc(e.message || e)}</span>`; }
  };
  const RAP_CLI = ['¿Cómo trabajo con ella estas 2 semanas, con todo lo que sabes?', '¿Su dieta actual está bien para sus evaluaciones y su objetivo?', '¿Qué dicen sus análisis para su dieta y su entreno?', '¿Su rutina y sus entrenos van con su objetivo?', '¿Qué debo revisar en su próxima evaluación?', '¿Qué está bien y qué está mal en todo su proceso?'];
  const RAP_GEN = ['¿Por qué en definición la proteína es más alta?', '¿Cuántos carbos necesita una boxeadora y por qué?', '¿La keto sirve para fisicoculturismo?', '¿Cuánta agua y sal en un atleta que suda mucho?', '¿Cómo sé si un déficit es demasiado grande?', '¿Por qué importa la masa magra y no solo el peso?'];
  const vistaAsesor = () => { ley('Pregunta lo que quieras: te explica el <b>porqué</b>, el <b>para qué</b>, qué pasa si falta o sobra, y qué está bien o mal para tu clienta. Usa Claude si tienes su clave; si no, Gemini.');
    box().innerHTML = `${resumenCli()}${iaLista() ? '' : '<div class="pro-alerta pa-aviso">Conecta la IA (Gemini gratis o Claude) en Ajustes para usar el asesor.</div>'}<div class="chips" style="margin:6px 0">${(c ? RAP_CLI : RAP_GEN).map(q => `<button class="mini" data-rq="${esc(q)}">${esc(q)}</button>`).join('')}</div>
      <div class="row" style="align-items:stretch"><textarea id="bol-q2" rows="2" style="flex:1 1 260px" placeholder="Escribe o dicta tu pregunta…"></textarea><button class="mic" id="bol-mic">🎤</button><button class="pri" id="bol-env">Preguntar</button></div><div id="bol-chat"></div>`;
    for (const x of chat) m.querySelector('#bol-chat').insertAdjacentHTML('beforeend', `<div class="card" style="margin:8px 0;padding:10px 12px;border-left:4px solid #d8b45a"><div class="small mut">🗣 ${esc(x.q)}</div><div style="margin-top:6px">${cajaRespuesta(x.r)}</div></div>`);
    const t = m.querySelector('#bol-q2'); m.querySelector('#bol-mic').onclick = e => dictar(e.currentTarget, t, () => {});
    m.querySelector('#bol-env').onclick = () => { const q = t.value.trim(); if (!q) return t.focus(); t.value = ''; preguntar(q); };
    t.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); m.querySelector('#bol-env').click(); } };
    box().onclick = e => { const b = e.target.closest('[data-rq]'); if (b) preguntar(b.dataset.rq); };
  };
  // ✅ revisar la dieta contra el rango de su deporte o etapa
  const ix = n => Math.max(0, BOL_DEPORTES.findIndex(x => x[1].startsWith(n)));
  const depDe = cc => { if (!cc) return ix('Gimnasio'); const cat = C.norm(cc.cat || ''), et = C.norm(cc.etapa || ''); if (/bikini|wellness|figura/.test(cat) && cc.tipo === 'comp') return ix('Bikini'); if (cc.tipo === 'comp') return ix(/volum/.test(et) ? 'Fisicoculturismo · volumen' : 'Fisicoculturismo · definición'); if (cc.objetivo === 'bajar') return ix('Bajar grasa'); if (cc.objetivo === 'subir') return ix('Fisicoculturismo · volumen'); return ix('Gimnasio'); };
  const vistaRevisar = () => {
    const ud = enEditor ? { base: ED, titulo: ED.titulo } : c ? ultimaDieta(c.id) : null;
    if (!ud) { ley(''); box().innerHTML = `<div class="pro-alerta pa-aviso">${c ? 'Esta clienta no tiene dieta. Ábrela en Dietas o carga una.' : 'Elige una clienta arriba (o abre el Boletín desde el editor de dietas).'}</div>`; return; }
    const cc = c || (ED?.cid ? S.clientes[ED.cid] : null), u = cc ? ultima(cc.id) : null, peso = u ? ipNum(u.peso) : null, magra = cc && u ? C.calcular(cc, u).magra : null;
    if (!peso) { box().innerHTML = '<div class="pro-alerta pa-aviso">Necesito su peso de la última evaluación para calcular los g/kg.</div>'; return; }
    const sel = +(m.dataset.dep ?? depDe(cc)), D = BOL_DEPORTES[sel], [ic, n, P, CH, G, tip, , lbm] = D, refP = lbm && magra ? magra : peso;
    const sem = (v, lo, hi) => v < lo * 0.93 ? ['r', 'Baja'] : v < lo ? ['a', 'Justa (algo baja)'] : v > hi * 1.15 ? ['r', 'Alta'] : v > hi ? ['a', 'Algo alta'] : ['v', 'Bien'];
    const col = { v: '#2b8a3e', a: '#b07400', r: '#c0392b' };
    const dias = (ud.base.dias || []).filter(d => (d.comidas || []).some(x => x.items?.length)).slice(0, 4).map(d => { const t = totDia(d), pk = t.p / refP, ck = t.ch / peso, gp = t.kcal ? t.f * 9 / t.kcal * 100 : 0;
      const fp = sem(pk, P[0], P[1]), fc = sem(ck, CH[0], CH[1]), fg = sem(gp, G[0], G[1]);
      const falta = (v, lo, hi, base) => v < lo ? `faltan ~${fmt((lo - v) * base, 0)} g` : v > hi ? `sobran ~${fmt((v - hi) * base, 0)} g` : '';
      return { d, t, html: `<div class="card" style="margin:8px 0;padding:10px 12px"><b>${esc(d.nombre || 'Día')}</b> · ${fmt(t.kcal, 0)} kcal
        <table style="width:100%;font-size:13.5px;margin-top:6px"><tr><th style="text-align:left">Macro</th><th>Tiene</th><th>Rango (${esc(n)})</th><th>Estado</th></tr>
        <tr><td>Proteína</td><td><b>${fmt(pk, 2)}</b> g/kg${lbm && magra ? ' magra' : ''} (${fmt(t.p, 0)} g)</td><td>${fmt(P[0], 1)}–${fmt(P[1], 1)}</td><td style="color:${col[fp[0]]};font-weight:800">● ${fp[1]} ${falta(pk, P[0], P[1], refP)}</td></tr>
        <tr><td>Carbos</td><td><b>${fmt(ck, 2)}</b> g/kg (${fmt(t.ch, 0)} g)</td><td>${fmt(CH[0], 1)}–${fmt(CH[1], 1)}</td><td style="color:${col[fc[0]]};font-weight:800">● ${fc[1]} ${falta(ck, CH[0], CH[1], peso)}</td></tr>
        <tr><td>Grasa</td><td><b>${fmt(gp, 0)}</b> % (${fmt(t.f, 0)} g)</td><td>${G[0]}–${G[1]} %</td><td style="color:${col[fg[0]]};font-weight:800">● ${fg[1]}</td></tr></table></div>`, est: { p: fp[1], c: fc[1], g: fg[1], pk: +pk.toFixed(2), ck: +ck.toFixed(2), gp: Math.round(gp) } }; });
    ley(`Comparo <b>${esc(ud.titulo || 'la dieta')}</b> con el rango de: <select id="bol-dep">${BOL_DEPORTES.map((x, i) => `<option value="${i}"${i === sel ? ' selected' : ''}>${x[0]} ${esc(x[1])}</option>`).join('')}</select> · peso ${fmt(peso, 1)} kg${magra ? ` · masa magra ${fmt(magra, 1)} kg` : ''}`);
    box().innerHTML = `${dias.map(x => x.html).join('')}<div class="small" style="margin:6px 0">💡 ${esc(tip)}</div><button class="pri" id="bol-rev-ia" style="width:100%">🤖 Explícame por qué y qué cambiar (con todos sus datos)</button><div id="bol-chat"></div>`;
    m.querySelector('#bol-dep').onchange = e => { m.dataset.dep = e.target.value; vistaRevisar(); };
    m.querySelector('#bol-rev-ia').onclick = async () => {
      if (!iaLista()) return pedirIA(); const zona = m.querySelector('#bol-chat'); zona.innerHTML = '<div class="card" style="margin:8px 0;padding:10px 12px">⏳ Revisando su dieta con sus evaluaciones, análisis, rutina y entrenos…</div>';
      const dieta = dias.map(x => ({ dia: x.d.nombre, kcal: Math.round(x.t.kcal), estado: x.est, comidas: (x.d.comidas || []).filter(cm => cm.items?.length).map(cm => ({ comida: cm.nombre, items: cm.items.map(txtItem) })) }));
      try {
        const r = await iaPedir(`${BOL_REGLAS}\nRevisa ESTA DIETA contra el rango de "${n}" (proteína ${P.join('-')} g/kg${lbm ? ' de masa magra' : ''}, carbos ${CH.join('-')} g/kg, grasa ${G.join('-')} %) y contra TODO lo de la clienta. Explica qué está bien, qué está mal y por qué, y propone cambios concretos.
${BOL_FORMATO.replace('"alerta"', '"ordenes":["cambios en formato EXACTO, sin comas, uno por línea: cambia <alimento> por <alimento> en el <comida> | <alimento> <cantidad> gramos en el <comida> | quita <alimento> del <comida> | agrega <cantidad> gramos de <alimento> al <comida>; comidas: desayuno, media mañana, almuerzo, media tarde, merienda, cena, pre entreno, post entreno, antes de dormir"],"alerta"')}
DIETA: ${JSON.stringify(dieta).slice(0, 7000)}\n${cc ? 'DATOS DE LA CLIENTA: ' + JSON.stringify(asesorDatos(cc.id)).slice(0, 10000) : ''}`, { temp: 0.3, sensible: true, largo: true });
        const ord = (r.ordenes || []).map(String).filter(Boolean).slice(0, 10);
        zona.innerHTML = `<div class="card" style="margin:8px 0;padding:10px 12px;border-left:4px solid #d8b45a">${cajaRespuesta(r)}${ord.length ? `<div style="margin-top:8px"><b>🛠 Cambios propuestos:</b><ul style="margin:2px 0 0;padding-left:18px">${ord.map(x => `<li>${esc(x)}</li>`).join('')}</ul><button class="pri" id="bol-apl" style="margin-top:8px;background:#d9480f;border-color:#d9480f">🎤 Revisar y aplicar con «Dictar cambios»</button></div>` : ''}</div>`;
        m.querySelector('#bol-apl')?.addEventListener('click', () => { cerrar(); if (enEditor) dictarCambios(ED, false, ord.join('\n')); else dictarCambios(ud.base, true, ord.join('\n'), { titulo: `${ud.titulo || 'Dieta'} · ajustada ${fmtF(C.hoy())}`, motivos: (r.mal || []).slice(0, 6), notas: [] }); });
      } catch (e) { zona.innerHTML = `<div class="pro-alerta pa-mal">No se pudo: ${esc(e.message || e)}</div>`; }
    };
  };
  // 📖 estudio: dato del día con pregunta
  const vistaEstudio = async () => { ley('Un tema por día para aprender con tus propios casos. Responde y mira la explicación.');
    const hoy = C.hoy(), key = 'pacman-estudio-' + hoy; let q = null; try { q = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) {}
    if (!q && iaLista()) { box().innerHTML = '⏳ Preparando el tema de hoy…'; try { q = await iaPedir(`${BOL_REGLAS}\nCrea el "dato del día" para que el coach aprenda nutrición deportiva o entrenamiento basado en evidencia (tema distinto cada día; hoy es ${hoy}). JSON {"tema":"","dato":"3-5 líneas","pregunta":"pregunta de opción múltiple práctica","opciones":["a","b","c","d"],"correcta":0,"explicacion":"por qué es la correcta y por qué las otras no","fuente":""}`, { temp: 0.8, sensible: false }); localStorage.setItem(key, JSON.stringify(q)); } catch (e) { q = null; } }
    if (!q) { box().innerHTML = '<div class="pro-alerta pa-aviso">Conecta la IA en Ajustes para el dato del día.</div>'; return; }
    box().innerHTML = `<div class="card" style="padding:12px 14px"><b style="font-size:16px">📖 ${esc(q.tema)}</b><p style="margin:6px 0">${esc(q.dato)}</p><div style="margin-top:8px"><b>❓ ${esc(q.pregunta)}</b></div><div style="display:grid;gap:6px;margin-top:6px">${(q.opciones || []).map((o, i) => `<button data-op="${i}" style="text-align:left">${esc(o)}</button>`).join('')}</div><div id="bol-exp"></div><div class="small mut" style="margin-top:6px">📚 ${esc(q.fuente || '')}</div></div>`;
    box().onclick = e => { const b = e.target.closest('[data-op]'); if (!b) return; const ok = +b.dataset.op === +q.correcta; box().querySelectorAll('[data-op]').forEach(x => { x.disabled = true; if (+x.dataset.op === +q.correcta) x.style.cssText += ';background:#2b8a3e;color:#fff;border-color:#2b8a3e'; }); if (!ok) b.style.cssText += ';background:#c0392b;color:#fff;border-color:#c0392b'; m.querySelector('#bol-exp').innerHTML = `<div class="pro-alerta ${ok ? 'pa-bien' : 'pa-aviso'}" style="margin-top:8px">${ok ? '✅ ¡Correcto!' : '💡 Casi.'} ${esc(q.explicacion)}</div>`; };
  };
  const leyTablas = 'Por kg de peso al día. <span style="color:#e8590c">■</span> proteína · <span style="color:#d8a32a">■</span> carbos · <span style="color:#2b8a3e">■</span> grasa. Toca <b>❓ ¿Por qué?</b> en cada tarjeta para que el asesor te lo explique.';
  const ir = k => { actual = k; m.querySelectorAll('[data-bol]').forEach(b => b.classList.toggle('on', b.dataset.bol === k)); box().onclick = null;
    if (k === 'ase') return vistaAsesor(); if (k === 'rev') return vistaRevisar(); if (k === 'est') return vistaEstudio(); ley(leyTablas); verTablas(k); };
  m.querySelector('#bol-tabs').onclick = e => { const b = e.target.closest('[data-bol]'); if (b) ir(b.dataset.bol); };
  m.querySelector('#bol-cli').onchange = e => { c = S.clientes[e.target.value] || null; chat = []; delete m.dataset.dep; verTablas = boletinTablas(m, c, desdeEval); ir(actual); };
  // ❓ ¿Por qué? en tarjetas (se guarda para no volver a preguntar)
  m.addEventListener('click', async e => { const b = e.target.closest('[data-pq]'); if (!b) return;
    const [tipo, nom] = [b.dataset.pq.slice(0, 3), b.dataset.pq.slice(4)], key = 'pacman-bolpq-' + C.norm(b.dataset.pq) + (c ? '-' + c.id : '');
    const card = b.closest('.card') || b.closest('td'); let zona = card.querySelector('.bol-pq'); if (!zona) { card.insertAdjacentHTML('beforeend', '<div class="bol-pq" style="margin-top:8px;padding:8px 10px;border-radius:10px;border:1.5px solid #d8b45a;background:light-dark(#fffaf0,#2a2618)"></div>'); zona = card.querySelector('.bol-pq'); }
    try { const g = JSON.parse(localStorage.getItem(key) || 'null'); if (g) { zona.innerHTML = cajaRespuesta(g); return; } } catch (er) {}
    if (!iaLista()) return pedirIA(); zona.innerHTML = '⏳ El asesor está preparando la explicación…';
    const fila = tipo === 'dep' ? BOL_DEPORTES.find(x => x[1] === nom) : tipo === 'die' ? BOL_DIETAS.find(x => x[1] === nom) : BOL_MICRO.find(x => x[1] === nom);
    const q = tipo === 'dep' ? `Explícame de dónde salen estas cantidades para ${nom} (proteína ${fila[2].join('-')} g/kg, carbos ${fila[3].join('-')} g/kg, grasa ${fila[4].join('-')} %), para qué sirve cada una, qué pasa si falta o sobra y los errores más comunes.` : tipo === 'die' ? `Explícame la dieta "${nom}" (reparto P/C/G ${fila[2].join('/')}): por qué funciona, para quién sí y para quién no, riesgos y cómo aplicarla bien.` : `Explícame ${nom}: para qué sirve en el deportista, quién necesita más, qué pasa si falta o sobra, cómo cubrirlo con comida y cuándo pensar en suplemento o análisis.`;
    try { const r = await iaPedir(`${BOL_REGLAS}\n${BOL_FORMATO}\n${c ? 'DATOS DE LA CLIENTA: ' + JSON.stringify(asesorDatos(c.id)).slice(0, 9000) : ''}\nPREGUNTA: ${q}`, { temp: 0.3, sensible: true, largo: true }); zona.innerHTML = cajaRespuesta(r); try { localStorage.setItem(key, JSON.stringify(r)); } catch (er) {} } catch (er) { zona.innerHTML = `<span style="color:#c0392b">No se pudo: ${esc(er.message || er)}</span>`; }
  });
  ir(enEditor ? 'rev' : 'ase');
}

function marcar() { $('#ed-guardado').textContent = 'Guardando…'; guardarDieta(); }
$('#ed-cli').onchange = e => { ED.cid = e.target.value; marcar(); renderEditor(); };
$('#ed-titulo').oninput = e => { ED.titulo = e.target.value; $('#ed-titulo-h').textContent = ED.titulo; marcar(); };
$('#ed-fecha').onchange = e => { ED.fecha = e.target.value; marcar(); };
$('#ed-bol').onclick = () => boletin();
$('#er-bol').onclick = () => boletin(ER.cid || '');
$('#ed-kcal').oninput = e => { ED.kcal = +e.target.value || null; ED.kcalManual = ED.kcal ? 1 : 0; numeros(); marcar(); };
$('#ed-notas').oninput = e => { ED.notas = e.target.value; marcar(); };
$('#ed-dur').onchange = e => { ED.durSem = +e.target.value || 0; marcar(); if (ED.cid && ED.durSem) ofrecerAviso(S.clientes[ED.cid], ED); };
$('#ed-vercal').onchange = async e => { ED.vercal = e.target.checked; marcar(); try { await put('config', { ...(S.config.main || {}), id: 'main', macrosDia: ED.vercal }); } catch (er) {} toast(ED.vercal ? '📊 Los datos de calorías irán al final de cada día (queda así para tus próximas dietas)' : 'Sin datos de calorías (queda así para tus próximas dietas)', 4000); };
$('#ed-modelo').onchange = e => { ED.modelo = e.target.value; marcar(); };
$('#ed-calc').onclick = calcCoccion;
$('#ed-costo').onchange = e => { lsSet('pacman-vercosto', e.target.checked ? '1' : null); renderEditor(); };
$('#ed-modelos').onclick = () => verModelos(v => { ED.modelo = v; $('#ed-modelo').value = v; marcar(); });
$('#ed-volver').onclick = () => history.length > 1 ? history.back() : ir('dietas');
$('#ed-addcomida').onclick = () => { ED.dias[DIA].comidas.push({ nombre: 'Nueva comida', items: [] }); marcar(); renderEditor(); };
$('#ed-compras').onclick = () => { if (ED) verListaCompras(ED); };
$('#ed-equiv').onclick = () => { if (ED) verCambios(ED); };
$('#ed-borrar').onclick = async () => { if (await confirmar('Eliminar dieta', `Se eliminará «${ED.titulo || 'Dieta'}».`)) { const cid = ED.cid; await del('dietas', ED.id); ED = null; ir(cid ? 'c-' + cid : 'dietas'); } };
$('#ed-dias').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.dia) { DIA = +b.dataset.dia; renderEditor(); return; }
  const a = b.dataset.acc;
  if (a === 'adddia') { ED.dias.push({ nombre: 'Opción ' + (ED.dias.length + 1), comidas: ED.dias[DIA].comidas.map(c => ({ nombre: c.nombre, items: [] })) }); DIA = ED.dias.length - 1; }
  if (a === 'dupdia') { const d = JSON.parse(JSON.stringify(ED.dias[DIA])); d.nombre += ' (copia)'; ED.dias.splice(DIA + 1, 0, d); DIA++; }
  if (a === 'deldia') { const d = ED.dias[DIA], n = d.comidas.reduce((t, c) => t + c.items.length, 0); if (n && !await confirmar('Quitar día', `Se quitará «${d.nombre || 'Día ' + (DIA + 1)}» con sus ${n} alimentos.`, 'Quitar')) return; ED.dias.splice(DIA, 1); DIA = Math.max(0, DIA - 1); }
  if (a === 'rendia') {
    const m = modal(`<h3>Nombre del día u opción</h3><input id="m-n" value="${esc(ED.dias[DIA].nombre)}" placeholder="Ej. Lunes y jueves"><div class="row" style="margin-top:12px"><button class="pri" id="m-ok">Guardar</button><button data-cerrar>Cancelar</button></div>`);
    const ok = () => { ED.dias[DIA].nombre = m.querySelector('#m-n').value.trim() || ED.dias[DIA].nombre; cerrar(); marcar(); renderEditor(); };
    m.querySelector('#m-ok').onclick = ok; m.querySelector('#m-n').onkeydown = e => { if (e.key === 'Enter') ok(); };
    return;
  }
  marcar(); renderEditor();
});
$('#ed-comidas').addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.g) { const [ci, ii] = t.dataset.g.split('-').map(Number), it = ED.dias[DIA].comidas[ci].items[ii]; it.g = +t.value || 0; const q = $(`[data-eq="${t.dataset.g}"]`), cc = C.coccion(foodById(it.fid) || it); if (q && cc && cc.f !== 1) q.textContent = (it.estado || cc.def) === 'cocido' ? `= ${fmt(it.g / cc.f, 0)} g en crudo` : `= ${fmt(it.g * cc.f, 0)} g cocido`; numeros(); marcar(); }
  if (t.dataset.un) { const [ci, ii] = t.dataset.un.split('-').map(Number), it = ED.dias[DIA].comidas[ci].items[ii], un = unidadItem(it); if (un) it.g = Math.round((+t.value || 0) * un.g * 10) / 10; const gl = $(`[data-gl="${t.dataset.un}"]`); if (gl) gl.textContent = fmt(it.g, 0) + ' g'; numeros(); marcar(); }
  if (t.dataset.cn != null) { ED.dias[DIA].comidas[+t.dataset.cn].nombre = t.value; marcar(); }
});
$('#ed-comidas').addEventListener('change', e => {
  const t = e.target; if (!t.dataset.est) return;
  const [ci, ii] = t.dataset.est.split('-').map(Number); ED.dias[DIA].comidas[ci].items[ii].estado = t.value; numeros(); marcar();
});
$('#ed-comidas').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.estb) { const [kk, v] = b.dataset.estb.split('|'), [ci, ii] = kk.split('-').map(Number); ED.dias[DIA].comidas[ci].items[ii].estado = v; marcar(); renderEditor(); return; }
  if (b.dataset.modo) { const [ci, ii] = b.dataset.modo.split('-').map(Number), it = ED.dias[DIA].comidas[ci].items[ii]; it.modo = it.modo === 'g' ? 'u' : 'g'; marcar(); renderEditor(); return; }
  if (b.dataset.precio) { precioRapido(b.dataset.precio); return; }
  if (b.dataset.lock) { const [ci, ii] = b.dataset.lock.split('-').map(Number), it = ED.dias[DIA].comidas[ci].items[ii]; it.lock = !it.lock; if (!it.lock) delete it.lock; marcar(); renderEditor(); return; }
  if (b.dataset.deli) { const [ci, ii] = b.dataset.deli.split('-').map(Number); ED.dias[DIA].comidas[ci].items.splice(ii, 1); marcar(); renderEditor(); }
  if (b.dataset.delc != null) { const cm = ED.dias[DIA].comidas[+b.dataset.delc]; if (!cm.items.length || await confirmar('Quitar comida', `Se quitará «${cm.nombre}» con sus ${cm.items.length} alimentos.`, 'Quitar')) { ED.dias[DIA].comidas.splice(+b.dataset.delc, 1); marcar(); renderEditor(); } }
});
$('.exp').addEventListener('click', e => {
  const b = e.target.closest('[data-exp]'); if (!b || !ED) return;
  const nom = (ED.titulo || 'Dieta') + (ED.cid ? ' ' + nombreCli(ED.cid) : '');
  if (b.dataset.exp === 'txt') return copiarTexto(ED);
  if (b.dataset.exp === 'docx') return wordMolde(ED, nom).catch(e => toast('No se pudo crear el Word: ' + e.message, 5000));
  // vista, imagen y PDF: siempre con el modelo Elegante (el de Silvia)
  (async () => { const t = b.dataset.exp; let cv; toast('Armando la dieta con su diseño y fotos…', 9000); if (!ED.cid) { const nom = await pedir('¿Para qué clienta es esta dieta? Escribe su nombre (sale arriba en la imagen):', ''); if (nom?.trim()) { const q = C.norm(nom.trim()), c = clientesActivos().find(x => C.norm(x.nombre) === q) || clientesActivos().find(x => C.norm(x.nombre).includes(q)); if (c) { ED.cid = c.id; try { await put('dietas', { ...ED }); } catch (e) {} } else ED._nombreLibre = nom.trim(); } }
    try { const inf = infoDeDieta(ED); if (!inf.nombre && ED._nombreLibre) inf.nombre = ED._nombreLibre; cv = await imagenElegante(inf, ED.cid); } catch (er) { return toast(er.message, 7000); }
    const nm = nom.replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || 'Dieta';
    if (t === 'ver') { const u = cv.toDataURL('image/jpeg', 0.9), c = S.clientes[ED.cid]; const v = modal(`<div class="row" style="margin-bottom:8px"><h3 style="margin:0 auto 0 0">Vista previa</h3>${c ? '<button class="pri" id="vp-wa" style="background:#25a35a;border-color:#25a35a">📤 Enviar por WhatsApp</button>' : ''}<button data-cerrar>Cerrar</button></div>${htmlRevision()}<img src="${u}" alt="" style="width:100%;border-radius:8px">`, true); v.querySelector('#vp-wa')?.addEventListener('click', () => { cerrar(); elegirEnvio(c, '📤 Enviar dieta', async () => cv, `Hola ${separarNombre(c)[0]}, aquí tienes tu dieta 🥗`, nm); }); return; }
    if (t === 'png') return descargar(await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.93)), nm + '.jpg');
    if (t === 'pdf') return descargar(await canvasAPdf(cv), nm + '.pdf');
    exportar(t, docDieta(ED), nom); })();
});

/* ---------- Buscador rápido de alimentos ---------- */
function crearQA(inp, alElegir) {
  const ul = inp.nextElementSibling; let res = [], sel = 0, ent = null;
  const pintar = () => {
    if (!inp.value.trim()) { ul.classList.add('hide'); return; }
    ent = C.leerEntrada(inp.value); res = C.buscar(alimentos(), ent.q, 10); sel = 0;
    ul.innerHTML = res.map((f, i) => { const g = gramos(f), it = { fid: f.id, n: f.n, c: f.c, g, modo: modo(f) }; return `<li data-i="${i}" class="${i ? '' : 'on'}"><b style="font-weight:500">${esc(f.n)}</b><span>${esc(cant(it))}${it.modo === 'u' ? ' · ' + fmt(g, 0) + ' g' : ''} · ${fmt(itemN(it).kcal, 0)} kcal</span></li>`; }).join('')
      + `<li data-nuevo="1"><span style="margin:0">+ Crear alimento «${esc(ent.q)}»</span></li>`;
    ul.classList.remove('hide');
  };
  const gramos = f => { const un = C.unidadDe(f), pu = un ? un.g : (f.g || 100); return ent?.n == null ? pu : ent.unidad === 'u' ? ent.n * pu : ent.n; };
  const modo = f => ent?.unidad === 'g' ? 'g' : (C.unidadDe(f) ? 'u' : 'g');
  const elegir = i => { const f = res[i]; if (!f) return; alElegir(f, gramos(f), modo(f)); inp.value = ''; ul.classList.add('hide'); };
  inp.addEventListener('input', pintar);
  inp.addEventListener('keydown', e => {
    if (ul.classList.contains('hide')) return;
    const lis = $$('li', ul);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + lis.length) % lis.length; lis.forEach((l, i) => l.classList.toggle('on', i === sel)); lis[sel].scrollIntoView({ block: 'nearest' }); }
    if (e.key === 'Enter') { e.preventDefault(); if (lis[sel]?.dataset.nuevo) { ul.classList.add('hide'); editarAlimento(null, ent.q); } else elegir(sel); }
    if (e.key === 'Escape') ul.classList.add('hide');
  });
  ul.addEventListener('mousedown', e => {
    e.preventDefault(); const li = e.target.closest('li'); if (!li) return;
    if (li.dataset.nuevo) { ul.classList.add('hide'); editarAlimento(null, ent.q); } else elegir(+li.dataset.i);
  });
  inp.addEventListener('blur', () => setTimeout(() => ul.classList.add('hide'), 150));
}

/* =================== DICTAR DIETAS Y RUTINAS =================== */
function selectorClienta(cid) { const cs = clientesActivos().sort(porNombre); return `<label>¿Para quién?<select id="dd-cli"><option value="">Sin clienta (plantilla)</option>${cs.map(c => `<option value="${esc(c.id)}"${c.id === cid ? ' selected' : ''}>${esc(c.nombre)}</option>`).join('')}</select></label>`; }
function modalDictado(opts) {
  const { titulo, ejemplo, cid, conCliente, boton, vista, alListo } = opts;
  const m = modal(`<h3>${titulo}</h3>${opts.conNombre ? `<label style="margin-bottom:8px">Nombre<input id="dd-nom" value="${esc(opts.nombreInicial || '')}" placeholder="${esc(opts.conNombre)}"></label>` : ''}${conCliente ? selectorClienta(cid) : ''}
    <p class="small mut" style="margin:8px 0">Toca 🎤 y habla de corrido, o escribe. Ejemplo: «${esc(ejemplo)}»</p>
    <div class="row" style="align-items:stretch"><textarea id="dd-t" rows="5" style="flex:1 1 260px" placeholder="Habla o escribe aquí…"></textarea><button class="mic" id="dd-mic">🎤 Dictar</button></div>
    <div id="dd-prev" class="dd-prev"><p class="mut small" style="margin:0">Aquí verás lo que Pacman entendió.</p></div>
    <div class="row" style="margin-top:12px"><button class="pri big" id="dd-ok" disabled>${boton}</button><button id="dd-cancel">Cancelar</button></div>`, true);
  m.querySelector('#dd-cancel').onclick = () => { if (REC) REC.stop(); cerrar(); opts.alCancelar && opts.alCancelar(); };
  const t = m.querySelector('#dd-t'), prev = m.querySelector('#dd-prev'), ok = m.querySelector('#dd-ok');
  let dato = null;
  const pintar = () => { dato = vista(t.value, prev); ok.disabled = !dato; };
  const pd = debounce(pintar, 350);
  prev.addEventListener('click', e => { const b = e.target.closest('[data-falta]'); if (!b) return; if (REC) REC.stop();
    const volver = () => { fver++; modalDictado({ ...opts, inicial: t.value, cid: m.querySelector('#dd-cli')?.value ?? cid, nombreInicial: m.querySelector('#dd-nom')?.value ?? opts.nombreInicial }); };
    agregarFaltante(b.dataset.falta, volver, volver); });
  if (opts.inicial) { t.value = opts.inicial; setTimeout(pintar, 0); }
  t.addEventListener('input', pd);
  m.querySelector('#dd-mic').onclick = e => dictar(e.currentTarget, t, () => pd());
  ok.onclick = () => { if (!dato) return; const cl = m.querySelector('#dd-cli')?.value ?? cid, nom = m.querySelector('#dd-nom')?.value.trim() || ''; if (REC) REC.stop(); cerrar(); alListo(dato, cl, nom); };
  setTimeout(() => t.focus(), 60);
}
function vistaDieta(texto, box) {
  if (!texto.trim()) { box.innerHTML = '<p class="mut small" style="margin:0">Aquí verás lo que Pacman entendió.</p>'; return null; }
  const comidas = DICTADO.leerDieta(texto, C, alimentos());
  if (!comidas.length) { box.innerHTML = '<p class="mut small" style="margin:0">Nombra las comidas: «Desayuno…, Media mañana…, Almuerzo…».</p>'; return null; }
  let tot = 0;
  const html = comidas.map(c => `<h4>${esc(c.nombre)}</h4><ul>${c.items.map(i => {
    if (!i.f) return `<li class="no">❓ «${esc(i.q)}» no está en tus alimentos <button class="mini" data-falta="${esc(i.q)}">➕ Agregar</button></li>`;
    const it = nuevoItem(i.f, i.g, i.modo), k = itemN(it).kcal; tot += k;
    return `<li>${esc(cant(it))} <b>${esc(C.nombreLimpio ? C.nombreLimpio(i.f.n) : i.f.n)}${i.alt ? ' o ' + esc(i.alt) : ''}</b> <span class="mut small">· ${fmt(k, 0)} kcal</span>${i.f.dosis ? `<div class="small" style="color:#0b7285">💡 ${esc(i.f.dosis)}</div>` : ''}</li>`;
  }).join('')}</ul>`).join('');
  box.innerHTML = html + `<p style="margin:8px 0 0;font-weight:700">Total del día: ${fmt(tot, 0)} kcal</p>`;
  return comidas;
}
function comidasDeDictado(comidas) {
  const faltan = [];
  const out = comidas.map(c => ({ nombre: c.nombre, items: c.items.filter(i => { if (!i.f) faltan.push(`${i.q} (${c.nombre})`); return i.f; }).map(i => ({ ...nuevoItem(i.f, i.g, i.modo), ...(i.alt ? { alt: i.alt } : {}) })) }));
  return { comidas: out, faltan };
}
function dictarDietaNueva(cid) {
  modalDictado({ titulo: '🎤 Dictar dieta', cid, conCliente: true, boton: 'Crear la dieta', vista: vistaDieta,
    ejemplo: 'Desayuno: 3 huevos, 1 pan integral, queso criollo 30 gramos, un café y una manzana. Media mañana: un yogur natural. Almuerzo: pechuga de pollo 150 gramos, arroz integral 120 gramos y ensalada',
    alListo: (comidas, cl) => {
      const { comidas: cs, faltan } = comidasDeDictado(comidas), c = S.clientes[cl], u = c && ultima(cl), r = c && u ? C.calcular(c, u) : null;
      const d = { id: nid(), cid: cl || '', titulo: 'Dieta ' + fmtF(C.hoy()), fecha: C.hoy(), kcal: r?.get ? Math.round(r.get / 10) * 10 : 1800, dias: [{ nombre: 'Lunes a sábado', comidas: cs }],
        notas: (S.config.main?.notas || 'Tomar bastante agua durante el día (en promedio 3 litros).\nDomingo: libre sin excesos.'), vercal: verCalDef(), revisar: faltan, mod: new Date().toISOString() };
      put('dietas', d); ir('d-' + d.id); toast('Dieta creada. Revisa y ajusta lo que quieras.', 5000);
    } });
}
$('#dt-dictar').onclick = () => dictarDietaNueva('');
$('#cd-dictar').onclick = () => dictarDietaNueva(CUR);
$('#ed-dictar').onclick = () => modalDictado({ titulo: '🎤 Dictar comidas', boton: 'Agregar a este día', vista: vistaDieta,
  ejemplo: 'Almuerzo: trucha a la plancha 150 gramos, 1 camote y ensalada. Cena: pechuga de pollo 80 gramos y té verde',
  alListo: comidas => {
    const { comidas: cs, faltan } = comidasDeDictado(comidas), dia = ED.dias[DIA];
    for (const c of cs) { const ya = dia.comidas.find(x => C.norm(x.nombre) === C.norm(c.nombre)); if (ya) ya.items.push(...c.items); else dia.comidas.push(c); }
    if (faltan.length) ED.revisar = [...new Set([...(ED.revisar || []), ...faltan])];
    marcar(); renderEditor(); toast('Comidas agregadas');
  } });
function vistaRutina(texto, box) {
  if (!texto.trim()) { box.innerHTML = '<p class="mut small" style="margin:0">Aquí verás lo que Pacman entendió.</p>'; return null; }
  const dias = DICTADO.leerRutina(texto, EJERCICIOS);
  if (!dias.length) { box.innerHTML = '<p class="mut small" style="margin:0">Di el día y los ejercicios: «Día 1 pierna: sentadilla 4 series de 12, prensa 20 20 15 12…».</p>'; return null; }
  box.innerHTML = dias.map(d => `<h4>${esc(d.nombre)}</h4><ul>${d.items.map(i => i.tipo === 'grupo' ? `<li><b>${esc(i.nombre)}</b></li>` : i.tipo === 'cardio' ? `<li>🏃 ${esc(i.nombre)}</li>` : `<li>${esc(i.nombre)} <span class="mut small">· ${i.series.length ? esc(i.series.join('/')) : 'sin series (las pones después)'}</span></li>`).join('')}</ul>`).join('');
  return dias;
}
function dictarRutinaNueva(cid) {
  modalDictado({ titulo: '🎤 Dictar rutina', cid, conCliente: true, boton: 'Crear la rutina', vista: vistaRutina,
    ejemplo: 'Día 1 pierna: sentadilla 4 series de 12, prensa 20 20 15 12, hip thrust 4 por 10. Día 2 espalda y bíceps: jalón al pecho 4 de 12, remo con mancuerna 3 por 12',
    alListo: (dias, cl) => { nuevaRutina(cl, { titulo: 'Rutina ' + (rutinasDe(cl).length + 1), inicio: C.hoy(), duracion: 30, objetivo: '', precauciones: '', dias, notas: 'Realizar estiramientos de los músculos trabajados.' }); toast('Rutina creada. Revisa y ajusta lo que quieras.', 5000); } });
}
$('#ru-dictar').onclick = () => dictarRutinaNueva('');
$('#cr-dictar').onclick = () => dictarRutinaNueva(CUR);
$('#rt-dictar').onclick = () => modalDictado({ titulo: '🎤 Dictar días y ejercicios', boton: 'Agregar a la rutina', vista: vistaRutina,
  ejemplo: 'Día 3 hombros: press militar 4 de 10, elevaciones laterales 3 por 15',
  alListo: dias => { RT.dias.push(...dias); rmarcar(); renderRutina(); toast('Días agregados'); } });
// revisar tus dietas importadas: qué alimentos usas que no están en la base
$('#al-revisar').onclick = () => {
  const docs = Object.values(S.documentos || {}).filter(d => d.texto && (d.tipo === 'dieta' || /dieta|comida|desayuno/i.test(d.texto.slice(0, 2000))));
  const cuenta = new Map(), foods = alimentos();
  for (const d of docs) for (const linea of String(d.texto).split(/\n/)) {
    const L = linea.trim(); if (L.length < 3 || L.length > 90 || /^(comida|desayuno|almuerzo|cena|merienda|media|nombre|inicio|regimen|dieta|notas?|antes|despues|lunes|jueves)/i.test(DICTADO.sinAcento(L))) continue;
    for (const p of DICTADO.numerosEnTexto(DICTADO.sinAcento(L)).split(/\s*[,;+]\s*|\s+o\s+|\s+y\s+/)) {
      const e = DICTADO.leerAlimento(p); if (!e.q || e.q.length < 3 || /^(right|left|center|page|pagina)\b/.test(e.q)) continue;
      const f = DICTADO.buscarAlimento(C, foods, e.q);
      if (f && DICTADO.buscarAlimento.ultimo >= 4) continue;
      const k = DICTADO.singular(e.q.replace(/\(.*$/, '').trim()); cuenta.set(k, (cuenta.get(k) || 0) + 1);
    }
  }
  const lista = [...cuenta].filter(([k]) => k.length > 2).sort((a, b) => b[1] - a[1]).slice(0, 60);
  const m = modal(`<h3>🔎 Alimentos de tus dietas que faltan</h3><p>Revisé ${docs.length} dietas tuyas. Estos aparecen y no están (o no se parecen bien) en tu base. Toca uno para agregarlo con sus valores.</p>
    ${lista.length ? `<div class="chips" style="max-height:50vh;overflow:auto">${lista.map(([k, n]) => `<button data-k="${esc(k)}">${esc(k)} <span class="mut small">×${n}</span></button>`).join('')}</div>` : '<p class="mut">¡Todo lo que usas ya está en la base!</p>'}
    <div class="row" style="margin-top:12px"><button data-cerrar>Cerrar</button></div>`, true);
  m.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) { cerrar(); agregarFaltante(b.dataset.k, () => toast('Agregado a tus alimentos ✅')); } });
};

/* =================== RECETAS =================== */
let RC = null;
function renderRecetasLista() {
  const rs = Object.values(S.recetas).sort((a, b) => (a.nombre || '').localeCompare(b.nombre || ''));
  $('#rc-lista').innerHTML = rs.map(r => `<button data-id="${esc(r.id)}" class="${RC?.id === r.id ? 'on' : ''}">${esc(r.nombre || 'Sin nombre')}</button>`).join('') || '<p class="mut small">Sin recetas propias todavía. Las 14 recetas de tu Excel ya están en «Alimentos», grupo Recetas.</p>';
}
function renderRecetas() {
  const rs = Object.values(S.recetas).sort((a, b) => (a.nombre || '').localeCompare(b.nombre || ''));
  $('#rc-lista').innerHTML = rs.map(r => `<button data-id="${esc(r.id)}" class="${RC?.id === r.id ? 'on' : ''}">${esc(r.nombre || 'Sin nombre')}</button>`).join('') || '<p class="mut small">Sin recetas propias todavía. Las 14 recetas de tu Excel ya están en «Alimentos», grupo Recetas.</p>';
  if (!RC) { $('#rc-ed').innerHTML = '<p class="mut">Elige una receta o crea una nueva. Cada ingrediente suma su tabla nutricional y la receta queda disponible en el buscador de alimentos para tus dietas.</p>'; return; }
  const t = totReceta(RC), por = RC.porciones || 1, k100 = t.g ? 100 / t.g : 0;
  $('#rc-ed').innerHTML = `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr))">
      <label style="grid-column:span 2">Nombre de la receta<input id="rc-n" value="${esc(RC.nombre || '')}" placeholder="Ej. Panqueque de avena y proteína"></label>
      <label>Rinde (porciones)<input id="rc-p" type="number" min="1" step="1" value="${esc(por)}"></label></div>
    <h3 style="margin:16px 0 6px">Ingredientes</h3>
    ${RC.items.length ? `<div class="scroll"><table><thead><tr><th>Ingrediente</th><th class="n">Gramos</th><th class="n">Kcal</th><th class="n">Prot</th><th class="n">CH</th><th class="n">Grasa</th><th></th></tr></thead><tbody>${RC.items.map((it, i) => { const n = itemN(it); return `<tr><td>${esc(it.n)}</td><td class="n"><input type="number" style="width:78px;padding:5px;text-align:right" value="${esc(it.g)}" data-rg="${i}"></td><td class="n kc" data-rk="${i}">${fmt(n.kcal, 0)}</td><td class="n" data-rp="${i}">${fmt(n.p)}</td><td class="n" data-rc="${i}">${fmt(n.ch)}</td><td class="n" data-rf="${i}">${fmt(n.f)}</td><td><button class="mini del" data-rd="${i}" aria-label="Quitar">✕</button></td></tr>`; }).join('')}</tbody></table></div>` : ''}
    <div class="qa"><input id="rc-qa" placeholder="Agregar ingrediente: ej. avena 40 g · 1 huevo · leche 200" autocomplete="off"><ul class="hide"></ul></div>
    <label style="margin-top:14px">Preparación<textarea id="rc-prep" rows="3">${esc(RC.prep || '')}</textarea></label>
    <div class="row" style="margin-top:16px;align-items:flex-start;gap:20px">
      <div class="nt" id="rc-tabla">${tablaRC()}</div>
      <p class="small mut" style="flex:1 1 220px">Se guarda sola y queda en el buscador de alimentos (grupo «Mis recetas») como «nombre (1 porción)», lista para tus dietas.</p>
    </div>
    <div class="exp"><button data-rx="png" class="pri">Descargar ficha (imagen)</button><button data-rx="pdf">Descargar PDF</button><button class="del" data-rx="del" style="margin-left:auto">Eliminar receta</button></div>`;
  crearQA($('#rc-qa'), (f, g, m) => { RC.items.push(nuevoItem(f, g, m)); guardarRC(); renderRecetas(); $('#rc-qa').focus(); });
}
function tablaRC() {
  const t = totReceta(RC), por = RC.porciones || 1, k100 = t.g ? 100 / t.g : 0;
  return `<h4>Información nutricional</h4><div class="small">Porción: ${fmt(t.g / por, 0)} g · ${fmt(por, 0)} porciones</div>
        <table><thead><tr><th></th><th class="n">Por porción</th><th class="n">Total</th><th class="n">100 g</th></tr></thead><tbody>
        ${[['Calorías', 'kcal', ''], ['Proteína', 'p', ' g'], ['Carbohidratos', 'ch', ' g'], ['Grasa', 'f', ' g'], ['Calcio', 'ca', ' mg'], ['Vitamina C', 'vc', ' mg']].map(([l, k, u]) => `<tr><td><b>${l}</b></td><td class="n"><b>${fmt(t[k] / por, k === 'kcal' ? 0 : 1)}${u}</b></td><td class="n">${fmt(t[k], 0)}${u}</td><td class="n">${fmt(t[k] * k100, 1)}${u}</td></tr>`).join('')}
        </tbody></table>`;
}
const guardarRCd = debounce(() => { if (RC) { put('recetas', RC); fver++; renderRecetasLista(); } }, 900);
function guardarRC() { RC.mod = new Date().toISOString(); guardarRCd(); }
$('#rc-nueva').onclick = () => { RC = { id: nid(), nombre: '', porciones: 1, items: [], prep: '' }; renderRecetas(); $('#rc-n').focus(); };
$('#rc-lista').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { RC = JSON.parse(JSON.stringify(S.recetas[b.dataset.id])); renderRecetas(); } });
$('#rc-ed').addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'rc-n') { RC.nombre = t.value; guardarRC(); }
  if (t.id === 'rc-p') { RC.porciones = Math.max(1, +t.value || 1); guardarRC(); }
  if (t.id === 'rc-prep') { RC.prep = t.value; guardarRC(); }
  if (t.dataset.rg) {
    const i = +t.dataset.rg; RC.items[i].g = +t.value || 0; guardarRC();
    const n = itemN(RC.items[i]); $(`[data-rk="${i}"]`).textContent = fmt(n.kcal, 0); $(`[data-rp="${i}"]`).textContent = fmt(n.p); $(`[data-rc="${i}"]`).textContent = fmt(n.ch); $(`[data-rf="${i}"]`).textContent = fmt(n.f);
  }
  if (t.id === 'rc-n' || t.id === 'rc-p' || t.dataset.rg) $('#rc-tabla').innerHTML = tablaRC();
});
$('#rc-ed').addEventListener('change', e => { if (e.target.id === 'rc-n') { const b = $(`#rc-lista [data-id="${RC.id}"]`); if (b) b.textContent = RC.nombre || 'Sin nombre'; else setTimeout(renderRecetasLista, 1000); } });
$('#rc-ed').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.rd) { RC.items.splice(+b.dataset.rd, 1); guardarRC(); renderRecetas(); }
  if (b.dataset.rx === 'del') { if (await confirmar('Eliminar receta', `Se eliminará «${RC.nombre || 'la receta'}». Las dietas que ya la usan la conservan.`)) { await del('recetas', RC.id); fver++; RC = null; renderRecetas(); } }
  if (b.dataset.rx === 'png' || b.dataset.rx === 'pdf') exportar(b.dataset.rx, docReceta(RC), 'Receta ' + (RC.nombre || ''));
});

/* =================== ALIMENTOS =================== */
let AL_N = 60;
function renderAlimentos() {
  const fs = alimentos(), cats = [...new Set(fs.map(f => f.c))].sort();
  const sel = $('#al-cat'), cv = sel.value;
  sel.innerHTML = '<option value="">Todos los grupos</option>' + cats.map(c => `<option${c === cv ? ' selected' : ''}>${esc(c)}</option>`).join('');
  const q = $('#al-q').value.trim();
  let arr = q ? C.buscar(fs, q, 400) : fs.slice().sort((a, b) => a.c.localeCompare(b.c) || a.n.localeCompare(b.n));
  if (sel.value) arr = arr.filter(f => f.c === sel.value);
  const ocultos = Object.values(S.alimentos).filter(o => o.del).length;
  $('#al-info').innerHTML = `${fs.length} alimentos (${fs.filter(f => !f.base && !f.receta).length} agregados por ti${ocultos ? `, ${ocultos} ocultos <button class="mini" id="al-rest">Restaurar ocultos</button>` : ''}). Valores por 100 g; «Porción» es la cantidad que se propone al agregarlo.`;
  $('#al-tabla').innerHTML = `<thead><tr><th>Alimento</th><th>Grupo</th><th class="n">Porción g</th><th class="n">Kcal/100</th><th class="n">Prot</th><th class="n">CH</th><th class="n">Grasa</th><th class="n">Kcal porción</th><th></th></tr></thead><tbody>${arr.slice(0, AL_N).map(f =>
    `<tr><td>${esc(f.n)}</td><td>${esc(f.c)}</td><td class="n">${fmt(f.g, 0)}</td><td class="n">${fmt(f.k, 0)}</td><td class="n">${fmt(f.p)}</td><td class="n">${fmt(f.ch)}</td><td class="n">${fmt(f.f)}</td><td class="n kc">${fmt(f.k * f.g / 100, 0)}</td>
    <td class="n" style="white-space:nowrap">${f.receta ? '<span class="mut small">receta</span>' : `<button class="mini" data-ed="${esc(f.id)}">Editar</button> <button class="mini del" data-dl="${esc(f.id)}" aria-label="Eliminar">✕</button>`}</td></tr>`).join('')}</tbody>`;
  $('#al-mas').classList.toggle('hide', arr.length <= AL_N);
}
$('#al-q').addEventListener('input', () => { AL_N = 60; renderAlimentos(); });
$('#al-cat').addEventListener('change', () => { AL_N = 60; renderAlimentos(); });
$('#al-mas').onclick = () => { AL_N += 120; renderAlimentos(); };
$('#al-nuevo').onclick = () => editarAlimento(null, '');
$('#al-info').addEventListener('click', async e => { if (e.target.id === 'al-rest') { for (const o of Object.values(S.alimentos).filter(o => o.del)) await del('alimentos', o.id); fver++; renderAlimentos(); } });
$('#al-tabla').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.ed) editarAlimento(foodById(b.dataset.ed));
  if (b.dataset.dl) {
    const f = foodById(b.dataset.dl);
    if (!(await confirmar('Eliminar alimento', `«${f.n}» dejará de aparecer en el buscador. Las dietas que ya lo usan lo conservan.`))) return;
    if (f.base) await put('alimentos', { id: f.id, del: true }); else await del('alimentos', f.id);
    fver++; renderAlimentos();
  }
});
function editarAlimento(f, nombre, alGuardar, alCancelar) {
  const nuevo = !f; f = f || { n: nombre || '', c: 'Mis alimentos', g: 100, k: '', p: '', ch: '', f: '' };
  const cats = [...new Set(alimentos().map(x => x.c))].sort();
  const b = modal(`<h3>${nuevo ? 'Nuevo alimento' : 'Editar alimento'}</h3>
    <div class="grid"><label style="grid-column:1/-1">Nombre (incluye la porción, ej. «pan integral (1 rebanada)»)<input id="a-n" value="${esc(f.n)}"></label>
    <label>Grupo<input id="a-c" list="a-cats" value="${esc(f.c)}"><datalist id="a-cats">${cats.map(c => `<option value="${esc(c)}">`).join('')}</datalist></label>
    <label>Porción (g o ml)<input id="a-g" type="number" step="1" value="${esc(f.g)}"></label></div>
    <label class="row" style="margin:12px 0 6px;color:var(--ink)"><input type="checkbox" id="a-por" style="width:auto"> Los valores que escribo son por porción (no por 100 g)</label>
    <div class="grid">${[['k', 'Kcal'], ['p', 'Proteína g'], ['ch', 'Carbohidratos g'], ['f', 'Grasa g'], ['ca', 'Calcio mg'], ['vc', 'Vitamina C mg']].map(([k, l]) => `<label>${l}<input id="a-${k}" type="number" step="0.01" value="${esc(f[k] === '' || f[k] == null ? '' : Math.round(f[k] * 100) / 100)}"></label>`).join('')}</div>
    <div class="row" style="margin-top:14px"><button class="pri" id="m-ok">Guardar</button><button id="a-cancel">Cancelar</button></div>`, true);
  b.querySelector('#a-cancel').onclick = () => { cerrar(); alCancelar && alCancelar(); };
  b.querySelector('#m-ok').onclick = async () => {
    const v = k => +b.querySelector('#a-' + k).value || 0;
    const n = b.querySelector('#a-n').value.trim(), g = v('g') || 100;
    if (!n) return toast('Escribe el nombre');
    const m = b.querySelector('#a-por').checked ? 100 / g : 1;
    const o = { id: f.id || ('u' + nid()), n, c: b.querySelector('#a-c').value.trim() || 'Mis alimentos', g, k: v('k') * m, p: v('p') * m, ch: v('ch') * m, f: v('f') * m, ca: v('ca') * m, vc: v('vc') * m };
    await put('alimentos', o); fver++; cerrar(); toast('Alimento guardado'); alGuardar && alGuardar(o);
    if (location.hash === '#alimentos') renderAlimentos();
  };
}

/* =================== IMPORTAR / RESPALDO =================== */
$('#im-file').addEventListener('change', async e => {
  const file = e.target.files[0]; if (!file) return;
  const res = $('#im-res'); res.innerHTML = 'Leyendo…';
  if (/\.zip$/i.test(file.name)) { try { await importarRespaldo(file); } catch (err) { res.innerHTML = `<div class="aviso">No se pudo importar: ${esc(err.message || err.code)}</div>`; } e.target.value = ''; return; }
  try {
    await cargarLib(LIB.xlsx);
    const wb = XLSX.read(await file.arrayBuffer(), { cellDates: true });
    const hallazgos = [];
    for (const sn of wb.SheetNames) {
      const filas = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: true, defval: null });
      if (/evaluaci/i.test(sn)) { const f = C.leerFormatoFilas(filas); if (f?.length) hallazgos.push({ tipo: 'filas', hoja: sn, datos: f }); continue; }
      const ru = C.leerRutinaExcel(filas); if (ru) { hallazgos.push({ tipo: 'rutina', hoja: sn, datos: ru, archivo: file.name }); continue; }
      const c = C.leerFormatoColumnas(filas);
      if (c.evaluaciones.length) hallazgos.push({ tipo: 'cols', hoja: sn, datos: c });
    }
    if (!hallazgos.length) { res.innerHTML = '<div class="aviso">No encontré evaluaciones en este archivo. Revisa que tenga la hoja «Evaluaciónes» o filas con «Fecha / inicio», «Peso», «% graso»…</div>'; return; }
    res.innerHTML = hallazgos.map((h, i) => h.tipo === 'cols' ? panelCols(h, i) : h.tipo === 'rutina' ? `<div class="card" data-h="${i}"><b>Rutina de ${esc(h.datos.cliente || 'sin nombre')}</b> — ${h.datos.dias.length} días, ${h.datos.dias.reduce((s, d) => s + d.items.filter(x => x.tipo === 'ej').length, 0)} ejercicios <button class="pri" data-imprut="${i}" style="margin-left:8px">Importar rutina</button></div>` : panelFilas(h, i)).join('');
    res._h = hallazgos;
  } catch (err) { res.innerHTML = `<div class="aviso">No se pudo leer el archivo: ${esc(err.message)}</div>`; }
  e.target.value = '';
});
function panelCols(h, i) {
  const { nombre, evaluaciones: ev } = h.datos, nn = C.norm(nombre);
  const parecido = c => { const a = C.norm(c.nombre).split(' '), b = nn.split(' '); return a.length > 1 && b.length > 1 && a.at(-1) === b.at(-1) && a[0].slice(0, 3) === b[0].slice(0, 3); };
  const match = Object.values(S.clientes).find(c => C.norm(c.nombre) === nn) || Object.values(S.clientes).find(parecido);
  const cs = clientesActivos().sort(porNombre);
  return `<div class="card" style="margin-bottom:12px" data-h="${i}"><b>${esc(nombre || 'Sin nombre')}</b> — ${ev.length} evaluaciones (${esc(fmtF(ev[0].fecha))} a ${esc(fmtF(ev.at(-1).fecha))}), hoja «${esc(h.hoja)}»
    <div class="grid" style="margin-top:10px"><label>Guardar en<select data-dest><option value="__nuevo">Crear cliente nuevo</option>${cs.map(c => `<option value="${esc(c.id)}"${match?.id === c.id ? ' selected' : ''}>${esc(c.nombre)}</option>`).join('')}</select></label>
    <label>Carnet (si es nuevo)<input data-ci></label><label>Sexo<select data-sx><option value="M">Mujer</option><option value="H">Hombre</option></select></label><label>Fecha de nacimiento<input type="date" data-fn></label></div>
    <button class="pri" data-imp="${i}" style="margin-top:10px">Importar evaluaciones</button> <span data-prog class="small"></span></div>`;
}
function panelFilas(h, i) {
  return `<div class="card" data-h="${i}"><b>Sistema 2012 — ${h.datos.length} clientes</b> (hoja «${esc(h.hoja)}»). Se crean los que no existan (por nombre) con su evaluación. Podrás completar sus datos en su ficha.
    <div style="max-height:260px;overflow:auto;margin:10px 0">${h.datos.map((d, j) => `<label class="row" style="color:var(--ink);gap:8px"><input type="checkbox" style="width:auto" data-j="${j}" checked> ${esc(d.cliente.nombre)} <span class="mut small">${d.evaluacion ? esc(fmtF(d.evaluacion.fecha)) + ' · ' + fmt(d.evaluacion.peso) + ' kg' : 'sin datos de evaluación'}</span></label>`).join('')}</div>
    <button class="pri" data-imp="${i}">Importar seleccionados</button> <span data-prog class="small"></span></div>`;
}
$('#im-res').addEventListener('click', async e => {
  const br = e.target.closest('[data-imprut]'); if (br) { const h = $('#im-res')._h[+br.dataset.imprut]; br.disabled = true; return importarRutina(h.datos, h.archivo); }
  const b = e.target.closest('[data-imp]'); if (!b || b.disabled) return;
  if (MODO === 'cargando') return toast('Espera, conectando…');
  const box = b.closest('[data-h]'), h = $('#im-res')._h[+b.dataset.imp], prog = $('[data-prog]', box);
  b.disabled = true; let n = 0, s = 0;
  try {
    if (h.tipo === 'cols') {
      let cid = $('[data-dest]', box).value;
      if (cid === '__nuevo') {
        const ci = $('[data-ci]', box).value.trim();
        if (carnetUsado(ci)) { b.disabled = false; return toast('Ese carnet ya está registrado'); }
        const c = { id: nid(), nombre: h.datos.nombre || 'Cliente importado', carnet: ci, sexo: $('[data-sx]', box).value, fnac: $('[data-fn]', box).value, objetivo: 'mantener', ajuste: 0, factor: 1.2, protKg: 1.6, comidas: 5, grasaKcal: 25, formula: 'iom', creado: C.hoy() };
        await put('clientes', c); cid = c.id;
      }
      const ya = new Set(evalsDe(cid).map(x => x.fecha));
      for (const ev of h.datos.evaluaciones) {
        if (ya.has(ev.fecha)) { s++; continue; }
        await put('evals', { id: nid(), cid, ...ev, registrado: new Date().toISOString(), importado: true }); n++;
        prog.textContent = `${n} de ${h.datos.evaluaciones.length}…`;
      }
      prog.textContent = `Listo: ${n} evaluaciones importadas${s ? `, ${s} ya existían` : ''}.`;
      box.insertAdjacentHTML('beforeend', ` <a href="#c-${esc(cid)}">Abrir ficha</a>`);
    } else {
      const sel = $$('[data-j]', box).filter(x => x.checked).map(x => h.datos[+x.dataset.j]);
      for (const d of sel) {
        let c = Object.values(S.clientes).find(x => C.norm(x.nombre) === C.norm(d.cliente.nombre));
        if (!c) {
          c = { id: nid(), carnet: '', objetivo: (d.cliente.ajuste ?? 0) < 0 ? 'bajar' : (d.cliente.ajuste ?? 0) > 0 ? 'subir' : 'mantener', grasaKcal: 25, formula: 'iom', creado: C.hoy(),
            ...Object.fromEntries(Object.entries(d.cliente).filter(([, v]) => v != null && v !== '')) };
          c.factor ??= 1.2; c.protKg ??= 1.6; c.comidas ??= 5; c.ajuste ??= 0;
          await put('clientes', c); n++;
        }
        if (d.evaluacion && !evalsDe(c.id).some(x => x.fecha === d.evaluacion.fecha)) await put('evals', { id: nid(), cid: c.id, ...d.evaluacion, registrado: new Date().toISOString(), importado: true });
        prog.textContent = `${n} clientes nuevos…`;
      }
      prog.textContent = `Listo: ${n} clientes nuevos (los que ya existían solo recibieron su evaluación si faltaba).`;
    }
  } catch (err) { prog.textContent = 'Se detuvo: ' + (err.message || err.code); b.disabled = false; }
});
$('#im-backup').onclick = async () => {
  await cargarLib(LIB.xlsx);
  const wb = XLSX.utils.book_new(), add = (n, rows) => XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows.length ? rows : [{}]), n);
  add('Clientes', Object.values(S.clientes).map(c => ({ Carnet: c.carnet, Nombre: c.nombre, Sexo: c.sexo, 'Fecha nacimiento': c.fnac, Telefono: c.tel, Objetivo: c.objetivo, 'Ajuste %': c.ajuste, Factor: c.factor, 'Prot g/kg': c.protKg, Comidas: c.comidas, Notas: c.notas })));
  add('Evaluaciones', Object.values(S.evals).sort((a, b) => nombreCli(a.cid).localeCompare(nombreCli(b.cid)) || a.fecha.localeCompare(b.fecha)).map(e => {
    const o = { Cliente: nombreCli(e.cid), Carnet: S.clientes[e.cid]?.carnet || '', Fecha: e.fecha };
    for (const [k, l] of C.MEDIDAS) if (e[k] != null) o[l] = e[k];
    o.Nota = e.nota || ''; return o;
  }));
  const dr = [];
  for (const d of Object.values(S.dietas)) for (const dia of d.dias || []) for (const cm of dia.comidas) for (const it of cm.items) { const n = itemN(it); dr.push({ Cliente: nombreCli(d.cid), Dieta: d.titulo, Fecha: d.fecha, Dia: dia.nombre, Comida: cm.nombre, Alimento: it.n, Gramos: it.g, Kcal: Math.round(n.kcal), Prot: +n.p.toFixed(1), CH: +n.ch.toFixed(1), Grasa: +n.f.toFixed(1) }); }
  add('Dietas', dr);
  const rr = []; for (const r of Object.values(S.recetas)) for (const it of r.items) rr.push({ Receta: r.nombre, Porciones: r.porciones, Ingrediente: it.n, Gramos: it.g });
  add('Recetas', rr);
  add('Alimentos propios', Object.values(S.alimentos).filter(o => !o.del && !o.id.startsWith('b')).map(f => ({ Nombre: f.n, Grupo: f.c, Porcion_g: f.g, Kcal100: f.k, Prot: f.p, CH: f.ch, Grasa: f.f })));
  descargar(new Blob([XLSX.write(wb, { type: 'array', bookType: 'xlsx' })]), `Respaldo Pacman ${C.hoy()}.xlsx`);
};

/* =================== AJUSTES =================== */
const cfg = () => S.config.main || {};
function renderAjustes() {
  const c = cfg(); renderCandadoAjustes(); pintarModelos(); renderAjustesPC(); renderNube(); renderIA();
  $$('#aj-base button').forEach(b => b.classList.toggle('on', b.dataset.base === (c.pesoBase || 'cocido')));
  $('#aj-crudo').checked = !!c.mostrarCrudo;
  $('#aj-nombre').value = c.nombre || ''; $('#aj-titulo').value = c.titulo || ''; $('#aj-tel').value = c.tel || ''; $('#aj-red').value = c.red || '';
  $('#aj-notas').value = c.notas || 'Tomar bastante agua durante el día (en promedio 3 litros).\nDomingo: libre sin excesos.';
}
$('#aj-guardar').onclick = () => { put('config', { ...cfg(), id: 'main', nombre: $('#aj-nombre').value.trim(), titulo: $('#aj-titulo').value.trim(), tel: $('#aj-tel').value.trim(), red: $('#aj-red').value.trim(), notas: $('#aj-notas').value }); toast('Ajustes guardados'); pintarProf(); };
function pintarProf() { $('#h-prof').textContent = cfg().nombre || 'Evaluación y dietas'; }

/* =================== DOCUMENTOS (PDF / imagen / Word / texto) =================== */
const DOC_CSS = `*{box-sizing:border-box}.pg{width:794px;min-height:1123px;background:#fff;color:#1b1f23;font:14px/1.45 Inter,Arial,sans-serif;padding:0 0 40px;position:relative}
.pg.largo{min-height:0}.pg{background-color:#fff;background-repeat:repeat;background-size:300px auto}
.bd table{background:rgba(255,255,255,.9)}.hd{background-repeat:repeat;background-size:300px auto;align-items:center}.hd .logo{width:62px;height:62px;background:#fff;border-radius:50%;padding:6px;flex:none}.hd .marca{font-size:12px;opacity:.85;margin-top:3px;letter-spacing:.02em}
.m-minimal .hd .logo{border:2px solid #111}.hd{background:#0b5d63;color:#fff;padding:26px 44px 22px;display:flex;justify-content:space-between;align-items:flex-end;gap:20px}
.hd h1{font:800 28px/1.1 Manrope,Arial,sans-serif;margin:0}.hd .p{font-size:13px;opacity:.9;text-align:right}.bd{padding:22px 44px 0}
.cl{display:flex;gap:28px;flex-wrap:wrap;border-bottom:2px solid #0b5d63;padding-bottom:12px;margin-bottom:16px}.cl div small{display:block;color:#5b6670;font-size:11px}.cl b{font-size:16px}
h2{font:700 19px/1.2 Manrope,Arial,sans-serif;color:#0b5d63;margin:16px 0 8px}table{width:100%;border-collapse:collapse;table-layout:fixed}
td,th{padding:7px 9px;border-bottom:1px solid #e1e7e8;vertical-align:top;text-align:left}th{background:#e6f1f1;font-size:12px;color:#0b5d63}
td.cm{font-weight:700;width:150px;color:#0b5d63}td.q{width:110px;text-align:right;white-space:nowrap}td.k{width:70px;text-align:right;color:#d9480f}tr.st td{background:#fafcfc;font-size:12px;color:#5b6670}
.bk{width:100%}.nt{display:block;width:706px;box-sizing:border-box;background:#fff4e6;border-left:4px solid #d9480f;padding:10px 14px;margin-top:18px;white-space:pre-wrap}.ft{position:absolute;bottom:14px;left:44px;right:44px;font-size:11px;color:#8a949a;display:flex;justify-content:space-between}
.kd{font-size:13px;color:#d9480f;font-weight:600}
.fts{display:flex;flex-wrap:wrap;gap:10px}.fts figure{margin:0;width:160px}.fts img{width:160px;height:213px;object-fit:cover;border-radius:8px;display:block}.fts figcaption{font-size:11px;color:#5b6670;text-align:center;margin-top:3px}
table.rut td .sm{font-size:11px;color:#5b6670}table.rut tr.gr td{background:#0b5d63;color:#fff;font:700 14px Manrope,Arial,sans-serif}table.rut tr.nt2 td{background:#e6f1f1;font-style:italic}
.m-tarjetas .bd{display:flex;flex-wrap:wrap;gap:12px 14px;align-content:flex-start}.m-tarjetas .bk.mitad{width:calc(50% - 7px)}
.tj{border:1px solid #e1e7e8;border-radius:12px;overflow:hidden;background:#fff}.tjh{color:#fff;font:700 16px Manrope,Arial,sans-serif;padding:9px 14px;display:flex;justify-content:space-between}.tjh span{font:600 12px Inter,Arial;opacity:.9;padding-top:3px}
.tj ul{list-style:none;margin:0;padding:6px 14px 10px}.tj li{display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-bottom:1px dashed #e1e7e8}.tj li:last-child{border:0}.tj li b{white-space:nowrap;color:#0b5d63}
.m-tarjetas .hd{background:linear-gradient(90deg,#0b5d63,#138a92)}.m-tarjetas h2{font-size:22px;margin:10px 0 2px}
.m-minimal .hd{background:#fff;color:#111;border-bottom:3px solid #111;padding-bottom:14px}.m-minimal .hd .p{opacity:1;color:#444}.m-minimal h2,.m-minimal td.cm{color:#111}
.m-minimal th{background:none;color:#111;border-bottom:2px solid #111}.m-minimal .cl{border-color:#111}.m-minimal .k,.m-minimal .kd{color:#111}.m-minimal .nt{background:none;border:1px solid #111}.m-minimal .mc div{background:none;border:1px solid #bbb}
table.cols td{border-right:1px solid #e1e7e8}table.cols th{font:700 14px Manrope,Arial,sans-serif}.cols .it{display:flex;justify-content:space-between;gap:8px;padding:2px 0}.cols .it b{white-space:nowrap;color:#0b5d63;font-weight:600}
.mc{display:flex;gap:10px;margin:4px 0 6px}.mc div{flex:1;background:#e6f1f1;border-radius:8px;padding:8px 10px}.mc b{display:block;font:800 20px Manrope,Arial}.mc small{font-size:11px;color:#5b6670}`;
function cabecera(titulo) {
  const c = cfg(), D = window.DECOR || {};
  return `<div class="hd">${D.guante ? `<img class="logo" src="${D.guante}" alt="">` : ''}<div style="flex:1"><h1>${esc(titulo)}</h1><div class="marca">Pacman · nutrición y deporte</div></div><div class="p">${c.nombre ? `<b>${esc(c.nombre)}</b><br>` : ''}${esc(c.titulo || '')}${c.tel ? '<br>' + esc(c.tel) : ''}${c.red ? '<br>' + esc(c.red) : ''}</div></div>`;
}
const MODELOS = [
  ['fresco', 'Fresco', 'Verde lima y naranja, tarjetas por comida con dibujos. Moderno y fácil de leer.'],
  ['vital', 'Vital', 'Fucsia, amarillo y turquesa, con horario de cada comida. Muy llamativo.'],
  ['clasico', 'Clásico', 'Tabla por comidas con franja de color. Ordenado y fácil de leer.'],
  ['tarjetas', 'Tarjetas', 'Cada comida en una tarjeta de color. Ideal para mandar por WhatsApp.'],
  ['minimal', 'Minimalista', 'Blanco y negro, ahorra tinta al imprimir.'],
  ['columnas', 'Opciones en columnas', 'Los días u opciones uno al lado del otro, como tu Excel L-M-M / V-S.'],
];
const COLS_TJ = ['#0b5d63', '#d9480f', '#2b8a3e', '#5f3dc4', '#c2255c', '#1971c2'];
const cantDoc = it => it.texto ? '' : cant(it);
const notasCliente = t => String(t || '').split('\n').filter(l => !/^\s*Revisar \(no estaban en la base\)/i.test(l)).join('\n').trim();
function docDieta(d, modelo) {
  d = { ...d, notas: notasCliente(d.notas) };
  modelo = modelo || d.modelo || cfg().modelo || 'fresco';
  if ((modelo === 'fresco' || modelo === 'vital') && window.DISENOS) { const cli0 = S.clientes[d.cid], o0 = objetivos.call(null), x = DISENOS[modelo === 'fresco' ? 'dietaFresco' : 'dietaVital'](d, d.vercal, o0, cli0); return { titulo: 'Plan de alimentación', modelo, ...x }; }
  const cli = S.clientes[d.cid], o = objetivos.call(null), ver = d.vercal;
  const bloques = [];
  bloques.push(`<div class="cl"><div><small>Cliente</small><b>${esc(cli?.nombre || '—')}</b></div><div><small>Fecha</small><b>${esc(fmtF(d.fecha))}</b></div><div><small>Plan</small><b>${esc(d.titulo || '')}</b></div>${ver ? `<div><small>Calorías por día</small><b>${fmt(o.kcal, 0)} kcal</b></div>` : ''}</div>`
    + (ver ? `<div class="mc"><div><small>Proteína</small><b>${fmt(o.p, 0)} g</b></div><div><small>Carbohidratos</small><b>${fmt(o.ch, 0)} g</b></div><div><small>Grasa</small><b>${fmt(o.f, 0)} g</b></div></div>` : ''));
  const kdia = dia => ver ? ` <span class="kd">· ${fmt(totDia(dia).kcal, 0)} kcal</span>` : '';
  if (modelo === 'columnas' && d.dias.length > 1) {
    for (let g = 0; g < d.dias.length; g += 3) {
      const ds = d.dias.slice(g, g + 3), col = `<colgroup><col style="width:120px">${ds.map(() => '<col>').join('')}</colgroup>`;
      bloques.push(`<div class="keep"></div><table class="cols">${col}<tr><th></th>${ds.map(x => `<th>${esc(x.nombre)}${kdia(x)}</th>`).join('')}</tr></table>`);
      const n = Math.max(...ds.map(x => x.comidas.length));
      for (let i = 0; i < n; i++) {
        const nombre = ds.map(x => x.comidas[i]?.nombre).find(Boolean) || '';
        if (!ds.some(x => x.comidas[i]?.items.length)) continue;
        bloques.push(`<table class="cols">${col}<tr><td class="cm">${esc(nombre)}</td>${ds.map(x => `<td>${(x.comidas[i]?.items || []).map(it => `<div class="it"><span>${esc(nomItem(it))}</span><b>${esc(cantDoc(it))}</b></div>`).join('')}</td>`).join('')}</tr></table>`);
      }
    }
  } else if (modelo === 'tarjetas') {
    for (const dia of d.dias) {
      bloques.push(`<div class="keep"></div><h2>${esc(dia.nombre)}${kdia(dia)}</h2>`);
      dia.comidas.filter(cm => cm.items.length).forEach((cm, i) => {
        const t = C.sumar(cm.items.map(itemN)), color = COLS_TJ[i % COLS_TJ.length];
        bloques.push({ cls: 'mitad', h: `<div class="tj"><div class="tjh" style="background:${color}">${esc(cm.nombre)}${ver ? `<span>${fmt(t.kcal, 0)} kcal</span>` : ''}</div><ul>${cm.items.map(it => `<li><span>${esc(nomItem(it))}</span><b>${esc(cantDoc(it))}</b></li>`).join('')}</ul></div>` });
      });
    }
  } else {
    const col = `<colgroup><col style="width:150px"><col><col style="width:110px">${ver ? '<col style="width:70px">' : ''}</colgroup>`;
    for (const dia of d.dias) {
      bloques.push(`<div class="keep"></div><h2>${esc(dia.nombre)}${kdia(dia)}</h2><table>${col}<tr><th>Comida</th><th>Alimento</th><th style="text-align:right">Cantidad</th>${ver ? '<th style="text-align:right">Kcal</th>' : ''}</tr></table>`);
      for (const cm of dia.comidas) {
        if (!cm.items.length) continue;
        const ns = cm.items.map(itemN), tt = C.sumar(ns);
        bloques.push(`<table>${col}${cm.items.map((it, i) => `<tr>${i ? '<td class="cm"></td>' : `<td class="cm">${esc(cm.nombre)}</td>`}<td>${esc(nomItem(it))}</td><td class="q">${esc(cantDoc(it))}</td>${ver ? `<td class="k">${fmt(ns[i].kcal, 0)}</td>` : ''}</tr>`).join('')}
          ${ver ? `<tr class="st"><td></td><td colspan="2">Subtotal: P ${fmt(tt.p, 0)} g · CH ${fmt(tt.ch, 0)} g · G ${fmt(tt.f, 0)} g</td><td class="k">${fmt(tt.kcal, 0)}</td></tr>` : ''}</table>`);
      }
    }
  }
  if (d.notas) bloques.push(`<div class="nt">${esc(d.notas)}</div>`);
  return { titulo: 'Plan de alimentación', bloques, modelo };
}
function docReceta(r) {
  const t = totReceta(r), por = r.porciones || 1;
  return { titulo: r.nombre || 'Receta', bloques: [
    `<div class="mc"><div><small>Por porción</small><b>${fmt(t.kcal / por, 0)} kcal</b></div><div><small>Proteína</small><b>${fmt(t.p / por)} g</b></div><div><small>Carbohidratos</small><b>${fmt(t.ch / por)} g</b></div><div><small>Grasa</small><b>${fmt(t.f / por)} g</b></div></div><p style="color:#5b6670">Rinde ${fmt(por, 0)} porción(es) de ${fmt(t.g / por, 0)} g.</p>`,
    `<h2>Ingredientes</h2><table><tr><th>Ingrediente</th><th style="text-align:right;width:110px">Cantidad</th><th style="text-align:right;width:80px">Kcal</th></tr>${r.items.map(it => `<tr><td>${esc(it.n)}</td><td class="q">${esc(cant(it))}</td><td class="k">${fmt(itemN(it).kcal, 0)}</td></tr>`).join('')}</table>`,
    r.prep ? `<h2>Preparación</h2><div style="white-space:pre-wrap">${esc(r.prep)}</div>` : '',
  ].filter(Boolean) };
}
function docAvance(c) {
  const evs = evalsDe(c.id); if (!evs.length) return { titulo: 'Informe de avance', bloques: ['<p>Sin evaluaciones.</p>'] };
  const ini = evs[0], ant = evs[evs.length - 2] || ini, fin = evs[evs.length - 1], ri = C.calcular(c, ini), rf = C.calcular(c, fin);
  const filas = [['Peso (kg)', ini.peso, ant.peso, fin.peso], ['% graso', ri.grasa, C.calcular(c, ant).grasa, rf.grasa], ['Masa magra (kg)', ri.magra, C.calcular(c, ant).magra, rf.magra], ['BMI', ri.bmi, C.calcular(c, ant).bmi, rf.bmi],
    ...C.MEDIDAS.filter(m => m[3] === 'per').map(([k, l]) => [l + ' (cm)', ini[k], ant[k], fin[k]])].filter(f => f[3] != null || f[1] != null);
  const df = (a, b) => a == null || b == null ? '' : (b - a > 0 ? '+' : '') + fmt(b - a);
  return { titulo: 'Informe de avance', bloques: [
    `<div class="cl"><div><small>Cliente</small><b>${esc(c.nombre)}</b></div><div><small>Evaluaciones</small><b>${evs.length}</b></div><div><small>Periodo</small><b>${esc(fmtF(ini.fecha))} – ${esc(fmtF(fin.fecha))}</b></div></div>`,
    `<table><tr><th>Medida</th><th style="text-align:right">Inicio<br>${esc(fmtF(ini.fecha))}</th><th style="text-align:right">Anterior<br>${esc(fmtF(ant.fecha))}</th><th style="text-align:right">Actual<br>${esc(fmtF(fin.fecha))}</th><th style="text-align:right">Cambio total</th></tr>
    ${filas.map(f => `<tr><td>${esc(f[0])}</td><td class="q">${fmt(f[1])}</td><td class="q">${fmt(f[2])}</td><td class="q"><b>${fmt(f[3])}</b></td><td class="q">${df(f[1], f[3])}</td></tr>`).join('')}</table>`,
    `<h2>Peso</h2>${miniGrafico(evs.map(e => [e.fecha, e.peso]))}`,
  ] };
}
function miniGrafico(pts) {
  pts = pts.filter(p => p[1] != null); if (pts.length < 2) return '';
  const W = 706, H = 180, ts = pts.map(p => new Date(p[0]).getTime()), vs = pts.map(p => p[1]);
  const t0 = Math.min(...ts), t1 = Math.max(...ts), v0 = Math.min(...vs) - 1, v1 = Math.max(...vs) + 1;
  const x = t => 30 + (t - t0) / ((t1 - t0) || 1) * (W - 50), y = v => 10 + (1 - (v - v0) / (v1 - v0)) * (H - 30);
  return `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg"><polyline fill="none" stroke="#0b5d63" stroke-width="2.5" points="${pts.map((p, i) => x(ts[i]) + ',' + y(p[1])).join(' ')}"/>${pts.map((p, i) => `<circle cx="${x(ts[i])}" cy="${y(p[1])}" r="3" fill="#0b5d63"/>`).join('')}
    <text x="30" y="${H - 4}" font-size="11" fill="#5b6670">${esc(fmtF(pts[0][0]))} · ${fmt(vs[0])} kg</text><text x="${W - 20}" y="${H - 4}" font-size="11" fill="#5b6670" text-anchor="end">${esc(fmtF(pts.at(-1)[0]))} · ${fmt(vs.at(-1))} kg</text></svg>`;
}
// arma páginas A4 sin cortar bloques
function paginar(doc, largo) {
  const r = $('#render'); r.innerHTML = `<style>${DOC_CSS}${window.DISENOS ? DISENOS.CSS : ''}</style>`;
  const pie = n => doc.pie ? `<div class="ft">${doc.pie}</div>` : `<div class="ft"><span>${esc(cfg().nombre || 'Pacman')}</span><span>${n ? 'Página ' + n : ''}</span></div>`;
  const D = window.DECOR || {}, mm = doc.modelo || 'clasico';
  const nueva = n => { const p = document.createElement('div'); p.className = 'pg m-' + mm + (largo ? ' largo' : '');
    const nuevoDis = !!doc.hero; if (D.claro && mm !== 'minimal' && !nuevoDis) p.style.backgroundImage = `url("${D.claro}")`; p.innerHTML = (n === 1 ? (doc.hero || cabecera(doc.titulo)) : '') + '<div class="bd"></div>' + pie(largo ? 0 : n); r.appendChild(p);
    const hd = $('.hd', p); if (hd && D.blanco && mm !== 'minimal') hd.style.backgroundImage = `url("${D.blanco}")`;
    return p; };
  let n = 1, pg = nueva(n);
  for (const b of doc.bloques) {
    const bd = $('.bd', pg); bd.insertAdjacentHTML('beforeend', typeof b === 'string' ? `<div class="bk">${b}</div>` : `<div class="bk ${b.cls}">${b.h}</div>`);
    if (!largo && pg.scrollHeight > 1123 && bd.children.length > 1) {
      const mover = [bd.lastElementChild];
      const prev = mover[0].previousElementSibling;
      if (prev && prev.querySelector(':scope > .keep') && bd.children.length > 2) mover.unshift(prev);
      mover.forEach(x => x.remove()); pg = nueva(++n); const nb = $('.bd', pg); mover.forEach(x => nb.appendChild(x)); nb.style.paddingTop = '36px';
    }
  }
  if (largo) $('.ft', pg).style.position = 'static';
  return $$('.pg', r);
}
async function aCanvas(el, escala) { await cargarLib(LIB.h2c); await document.fonts?.ready; return html2canvas(el, { scale: escala || 2, backgroundColor: '#ffffff', logging: false, useCORS: true }); }
async function exportar(tipo, doc, nombre) {
  const archivo = (nombre || 'documento').replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || 'documento';
  try {
    if (tipo === 'ver') {
      const pgs = paginar(doc, false);
      const imgs = []; for (const p of pgs) imgs.push((await aCanvas(p)).toDataURL('image/jpeg', 0.85));
      $('#render').innerHTML = '';
      modal(`<div class="row" style="margin-bottom:10px"><h3 style="margin:0 auto 0 0">Vista previa</h3><button data-cerrar>Cerrar</button></div>${imgs.map(s => `<img src="${s}" alt="Página" style="width:100%;border:1px solid var(--line);margin-bottom:10px">`).join('')}`, true);
      return;
    }
    toast('Preparando el archivo…', 8000);
    if (tipo === 'png') {
      const [p] = paginar(doc, true), cv = await aCanvas(p); $('#render').innerHTML = '';
      const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
      return descargar(blob, archivo + '.png', cv.toDataURL('image/png'));
    }
    if (tipo === 'pdf') {
      await cargarLib(LIB.pdf);
      const pgs = paginar(doc, false), pdf = new jspdf.jsPDF({ unit: 'mm', format: 'a4' });
      for (let i = 0; i < pgs.length; i++) { const cv = await aCanvas(pgs[i]); if (i) pdf.addPage(); pdf.addImage(cv.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, 210, Math.min(297, 210 * cv.height / cv.width)); }
      $('#render').innerHTML = '';
      return descargar(pdf.output('blob'), archivo + '.pdf');
    }
  } catch (e) { $('#render').innerHTML = ''; toast('No se pudo crear el archivo: ' + e.message, 5000); }
}
async function descargar(blob, nombre, verImagen) {
  if (PC) {
    const ruta = await pacman.guardarArchivo(nombre, await blob.arrayBuffer());
    if (ruta) { toast('Guardado en: ' + ruta, 5000); pacman.mostrar(ruta); } else toast('Guardado cancelado');
    return;
  }
  let dl = null; try { dl = await claude?.use?.('downloads'); } catch (e) {}
  if (dl) {
    try { await dl.save({ filename: nombre, data: blob }); toast('Archivo listo: ' + nombre); return; }
    catch (e) { if (e.code === 'declined') return toast('Descarga cancelada'); if (e.code === 'rate_limited') return toast('Espera un momento y vuelve a intentar'); }
  }
  // sin el permiso de descargas: enlace normal (funciona fuera de claude.ai) y, si es imagen, se muestra para guardarla
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
  toast('Descarga iniciada: ' + nombre);
  if (verImagen) modal(`<h3>Tu imagen</h3><p class="small mut">Si no se descargó, mantén presionada o haz clic derecho sobre la imagen para guardarla.</p><img src="${verImagen}" style="width:100%" alt="Documento"><button data-cerrar style="margin-top:10px">Cerrar</button>`, true);
}
/* Word con TU molde (tu dieta de ejemplo): se copian sus párrafos con su mismo formato */
const escXml = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function conTexto(p, txt) {
  const runs = p.match(/<w:r[ >][\s\S]*?<\/w:r>/g) || [];
  const dibujos = runs.filter(r => /<w:drawing|<w:pict|mc:AlternateContent/.test(r));
  const tr = runs.find(r => /<w:t[ >]/.test(r) && !/<w:drawing|mc:AlternateContent/.test(r));
  const rPr = tr ? (tr.match(/<w:rPr>[\s\S]*?<\/w:rPr>/) || [''])[0] : '<w:rPr><w:b/><w:bCs/></w:rPr>';
  const pPr = (p.match(/<w:pPr>[\s\S]*?<\/w:pPr>/) || [''])[0];
  const abre = p.match(/^<w:p[^>]*>/)[0];
  return abre + pPr + dibujos.join('') + (txt ? `<w:r>${rPr}<w:t xml:space="preserve">${escXml(txt)}</w:t></w:r>` : '') + '</w:p>';
}
// 📊 datos de calorías al final de cada día: lo último que elegiste queda para las próximas dietas
const verCalDef = () => true; // las dietas siempre llevan Prot, CH, Grasa y Kcal de cada día (se puede quitar en cada dieta)
function totNutDia(dia) { const inf = { bloques: [{ comidas: (dia.comidas || []).map(c => ({ ...c, items: [...c.items] })) }], notas: [] }; try { sacarRecetas(inf); } catch (e) {} return C.sumar(inf.bloques[0].comidas.flatMap(c => c.items).map(nutItem)); }
const lineaMacros = t => `PROT: ${fmt(t.p, 0)} g     CH: ${fmt(t.ch, 0)} g     GRASA: ${fmt(t.f, 0)} g     KCAL TOTAL: ${fmt(t.kcal, 0)}`;
async function wordMolde(d, nombre) {
  if (!window.MOLDE_DOCX) return wordDieta(d, nombre);
  toast('Preparando el Word con tu molde…', 6000);
  await cargarLib(LIB.zip);
  const zip = await JSZip.loadAsync(window.MOLDE_DOCX, { base64: true });
  const xml = await zip.file('word/document.xml').async('string');
  const iB = xml.indexOf('<w:body>') + 8, iS = xml.lastIndexOf('<w:sectPr');
  const ps = xml.slice(iB, iS).match(/<w:p[ >][\s\S]*?<\/w:p>/g);
  if (!ps || ps.length < 61) return wordDieta(d, nombre);
  const cli = S.clientes[d.cid], o = objetivos();
  const mias = Object.values(S.dietas).filter(x => x.cid === d.cid).sort((a, b) => ((a.fecha || '') + (a.mod || '')).localeCompare((b.fecha || '') + (b.mod || '')));
  const num = Math.max(1, mias.findIndex(x => x.id === d.id) + 1);
  const salto = '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
  let out = ps[0];
  out += conTexto(ps[1], `NOMBRE: ${cli?.nombre || ''}            INICIO: ${fmtF(d.fecha)}            ${d.titulo || ''}`);
  out += conTexto(ps[2], 'RÉGIMEN NUTRICIONAL');
  d.dias.forEach((dia, di) => {
    if (di === 0) out += conTexto(ps[3], `Dieta ${num}` + ' '.repeat(40) + dia.nombre);
    else out += salto + conTexto(ps[32], dia.nombre);
    dia.comidas.filter(cm => cm.items.length).forEach((cm, ci) => {
      out += conTexto(ps[4], `COMIDA ${ci + 1}: ${cm.nombre}`);
      for (const it of cm.items) out += conTexto(ps[5], textoItem(it));
    });
    if (d.vercal) out += conTexto(ps[54], lineaMacros(totNutDia(dia)));
    out += ps[23];
  });
  if (d.notas && d.notas.trim()) {
    out += ps[51] + ps[52];
    for (const l of d.notas.split('\n')) out += l.trim() ? conTexto(ps[54], l.trim()) : ps[56];
    out += ps[59] + ps[60];
  }
  zip.file('word/document.xml', xml.slice(0, iB) + out + xml.slice(iS));
  const blob = await zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  descargar(blob, (nombre || 'Dieta').replace(/[^\p{L}\p{N} ._-]/gu, '').trim() + '.docx');
}
async function wordDieta(d, nombre) {
  try {
    toast('Preparando el Word…', 6000);
    await cargarLib(LIB.docx);
    const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, HeadingLevel, ShadingType, AlignmentType, BorderStyle } = window.docx;
    const cli = S.clientes[d.cid], o = objetivos(), ver = d.vercal, c = cfg();
    const P = (t, opt = {}) => new Paragraph({ children: [new TextRun({ text: String(t ?? ''), ...opt })] });
    const celda = (t, o2 = {}) => new TableCell({ children: [new Paragraph({ alignment: o2.der ? AlignmentType.RIGHT : AlignmentType.LEFT, children: [new TextRun({ text: String(t ?? ''), bold: !!o2.b, color: o2.color, size: 21 })] })], shading: o2.bg ? { type: ShadingType.CLEAR, color: 'auto', fill: o2.bg } : undefined, width: o2.w ? { size: o2.w, type: WidthType.PERCENTAGE } : undefined });
    const hijos = [
      new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun({ text: 'Plan de alimentación', bold: true, color: '0B5D63', size: 44 })] }),
      P([c.nombre, c.titulo, c.tel].filter(Boolean).join(' · '), { color: '5B6670', size: 20 }),
      P(''),
      P(`Cliente: ${cli?.nombre || '—'}     Fecha: ${fmtF(d.fecha)}     Plan: ${d.titulo || ''}`, { bold: true, size: 22 }),
    ];
    if (ver) hijos.push(P(`Calorías por día: ${fmt(o.kcal, 0)} kcal · Proteína ${fmt(o.p, 0)} g · Carbohidratos ${fmt(o.ch, 0)} g · Grasa ${fmt(o.f, 0)} g`, { size: 21 }));
    for (const dia of d.dias) {
      hijos.push(new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 280, after: 120 }, children: [new TextRun({ text: dia.nombre + (ver ? ` · ${fmt(totDia(dia).kcal, 0)} kcal` : ''), color: '0B5D63', bold: true, size: 28 })] }));
      const filas = [new TableRow({ tableHeader: true, children: [celda('Comida', { b: true, bg: 'E6F1F1', w: 22 }), celda('Alimento', { b: true, bg: 'E6F1F1' }), celda('Cantidad', { b: true, bg: 'E6F1F1', der: true, w: 14 }), ...(ver ? [celda('Kcal', { b: true, bg: 'E6F1F1', der: true, w: 10 })] : [])] })];
      for (const cm of dia.comidas) cm.items.forEach((it, i) => filas.push(new TableRow({ children: [celda(i ? '' : cm.nombre, { b: true, color: '0B5D63' }), celda(nomItem(it)), celda(cant(it), { der: true }), ...(ver ? [celda(fmt(itemN(it).kcal, 0), { der: true, color: 'D9480F' })] : [])] })));
      hijos.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: filas, borders: { top: { style: BorderStyle.SINGLE, size: 2, color: 'DDE4E6' }, bottom: { style: BorderStyle.SINGLE, size: 2, color: 'DDE4E6' }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE }, insideHorizontal: { style: BorderStyle.SINGLE, size: 2, color: 'DDE4E6' }, insideVertical: { style: BorderStyle.NONE } } }));
    }
    if (d.notas) { hijos.push(P('')); hijos.push(P('Indicaciones', { bold: true, color: 'D9480F', size: 24 })); for (const l of d.notas.split('\n')) hijos.push(P(l, { size: 21 })); }
    const docu = new Document({ styles: { default: { document: { run: { font: 'Calibri' } } } }, sections: [{ properties: { page: { margin: { top: 900, bottom: 900, left: 1000, right: 1000 } } }, children: hijos }] });
    const blob = await Packer.toBlob(docu);
    descargar(blob, (nombre || 'Dieta').replace(/[^\p{L}\p{N} ._-]/gu, '').trim() + '.docx');
  } catch (e) { toast('No se pudo crear el Word: ' + e.message, 5000); }
}
async function copiarTexto(d) {
  const cli = S.clientes[d.cid];
  let t = `*${d.titulo || 'Plan de alimentación'}*${cli ? ' — ' + cli.nombre : ''}\n${fmtF(d.fecha)}\n`;
  for (const dia of d.dias) { t += `\n*${dia.nombre}*\n`; for (const cm of dia.comidas) { if (!cm.items.length) continue; t += `_${cm.nombre}_\n` + cm.items.map(it => `• ${textoItem(it)}`).join('\n') + '\n'; } }
  if (d.notas) t += `\n${d.notas}\n`;
  if (cfg().nombre) t += `\n${cfg().nombre}`;
  try { await navigator.clipboard.writeText(t); toast('Copiado: pégalo en WhatsApp'); }
  catch (e) { modal(`<h3>Copia este texto</h3><textarea rows="14">${esc(t)}</textarea><button data-cerrar style="margin-top:10px">Cerrar</button>`, true); }
}

/* =================== FOTOS DE AVANCE + EVALUACIÓN CON IA =================== */
const POSES = [['frente', 'Frente'], ['latizq', 'Lateral izquierdo'], ['espalda', 'Espalda'], ['latder', 'Lateral derecho'], ['pose1', 'Pose 1'], ['pose2', 'Pose 2']];
const nomPose = (s, p) => s?.fotos?.[p]?.nombre || POSES.find(x => x[0] === p)?.[1] || p;
const fotoCache = new Map();
let NUEVA = null, COMP = { a: '', b: '', pose: 'frente', modo: 'lado' }, IA_OCUPADA = false;
const sesionesDe = cid => Object.values(S.sesiones).filter(s => s.cid === cid).sort((a, b) => a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0);

async function comprimir(file, lado, q) {
  let img;
  try { img = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch (e) { img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('No se pudo leer la imagen')); i.src = URL.createObjectURL(file); }); }
  const k = Math.min(1, lado / Math.max(img.width, img.height));
  const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
  cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
  let b = await new Promise(r => cv.toBlob(r, 'image/webp', q));
  if (!b || b.type !== 'image/webp') b = await new Promise(r => cv.toBlob(r, 'image/jpeg', q));
  return b;
}
const blobAUrl = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
function urlABlob(u) {
  const [h, b64] = u.split(','), mime = (h.match(/data:([^;]+)/) || [])[1] || 'image/jpeg';
  const bin = atob(b64), arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}
// foto completa ~80-150 KB (1000 px) y miniatura ~6 KB
async function prepararFoto(file) {
  let lado = 1000, q = 0.72, data;
  for (let i = 0; i < 4; i++) { data = await blobAUrl(await comprimir(file, lado, q)); if (data.length < 230000) break; lado -= 150; q -= 0.08; }
  const thumb = await blobAUrl(await comprimir(file, 200, 0.6));
  return { data, thumb, kb: Math.round(data.length * 0.75 / 1024) };
}
const fotosLocal = () => { try { return JSON.parse(localStorage.getItem(LKEY + '-fotos') || '{}'); } catch (e) { return {}; } };
async function putFoto(o, remoto) {
  fotoCache.set(o.id, o.data);
  if (!remoto) nubeFotoSet(o);
  if (MODO === 'fb') return;
  if (MODO === 'pc') { await pacman.fotoEscribir(o.id, o.data); return; }
  if (MODO === 'nube') {
    const { id, ...c } = o;
    for (let i = 0; i < 4; i++) {
      try { await BASE.collection('fotos').doc(id).set(c); return; }
      catch (e) { if ((e.code === 'resource_exhausted' || e.code === 'unavailable') && i < 3) { await sleep(600 * (i + 1)); continue; } throw e; }
    }
  } else {
    const j = fotosLocal(); j[o.id] = o;
    try { localStorage.setItem(LKEY + '-fotos', JSON.stringify(j)); } catch (e) { throw { code: 'quota_exceeded', message: 'este navegador no tiene más espacio' }; }
  }
}
async function getFoto(id) {
  if (!id) return null;
  if (fotoCache.has(id)) return fotoCache.get(id);
  let d = null;
  try {
    if (MODO === 'pc') d = await pacman.fotoLeer(id);
    else if (MODO === 'nube') { const s = await BASE.collection('fotos').doc(id).get(); d = s.exists ? s.data().data : null; }
    else if (MODO !== 'fb') d = fotosLocal()[id]?.data || null;
  } catch (e) {}
  if (!d && NUBE.user) { d = await nubeFotoGet(id); if (d && MODO !== 'fb') try { await putFoto({ id, data: d }, true); } catch (e) {} }
  if (d) fotoCache.set(id, d);
  return d;
}
async function delFoto(id) {
  fotoCache.delete(id);
  nubeFotoDel(id);
  if (MODO === 'fb') return;
  if (MODO === 'pc') { await pacman.fotoBorrar(id); return; }
  if (MODO === 'nube') { try { await BASE.collection('fotos').doc(id).delete(); } catch (e) {} }
  else { const j = fotosLocal(); delete j[id]; try { localStorage.setItem(LKEY + '-fotos', JSON.stringify(j)); } catch (e) {} }
}
async function borrarSesion(s) { for (const p in s.fotos || {}) await delFoto(s.fotos[p].id); await del('sesiones', s.id); }

function semanasFaltan(c, fecha) {
  if (!c.fcomp) return null;
  const d = (new Date(c.fcomp + 'T12:00') - new Date((fecha || C.hoy()) + 'T12:00')) / 864e5;
  return Math.round(d / 7 * 10) / 10;
}
function renderFotos(c, full) {
  if (full) {
    $('#fo-tipo').value = c.tipo || 'normal'; $('#fo-fed').value = c.fed || 'NPC / IFBB Pro'; $('#fo-cat').value = c.cat || ''; $('#fo-fcomp').value = c.fcomp || '';
    if (!NUEVA || NUEVA.cid !== c.id) NUEVA = null;
    pintarNueva();
  }
  $$('.compf').forEach(e => e.classList.toggle('hide', (c.tipo || 'normal') !== 'comp'));
  const sem = semanasFaltan(c);
  $('#fo-semanas').textContent = c.tipo === 'comp' ? (sem == null ? 'Pon la fecha de la competencia para contar las semanas.' : sem >= 0 ? `Faltan ${fmt(sem)} semanas para la competencia (${fmtF(c.fcomp)}).` : `La competencia fue el ${fmtF(c.fcomp)}.`) : 'Las fotos se evalúan según su objetivo del Tablero.';
  pintarListaFotos(c); pintarComparador(c); pintarLinea(c);
}
function guardarTipo() {
  const c = S.clientes[CUR]; if (!c) return;
  Object.assign(c, { tipo: $('#fo-tipo').value, fed: $('#fo-fed').value, cat: $('#fo-cat').value.trim(), fcomp: $('#fo-fcomp').value });
  put('clientes', c); renderFotos(c, false);
}
['#fo-tipo', '#fo-fed', '#fo-fcomp'].forEach(s => $(s).addEventListener('change', guardarTipo));
$('#fo-cat').addEventListener('change', guardarTipo);

/* ---------- Sacar foto con la cámara o elegir una guardada ---------- */
function camaraFoto() {
  return new Promise(async ok => {
    let stream = null, listo = false;
    const parar = () => stream?.getTracks().forEach(t => t.stop());
    const abrir = async id => {
      parar();
      try { stream = await navigator.mediaDevices.getUserMedia({ video: id ? { deviceId: { exact: id }, width: { ideal: 1920 }, height: { ideal: 1080 } } : { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false }); }
      catch (e) { cerrar(); toast('No se pudo abrir la cámara. Revisa que esté conectada y que Windows permita usarla (Configuración → Privacidad → Cámara).', 8000); ok(null); return false; }
      m.querySelector('video').srcObject = stream; return true;
    };
    const m = modal(`<div class="row" style="margin-bottom:8px"><h3 style="margin:0 auto 0 0">📷 Sacar foto</h3><select id="cam-sel" style="width:auto;max-width:260px" class="hide"></select></div>
      <div class="cam"><video autoplay playsinline muted></video><img class="hide" alt="Foto tomada"><div class="cuenta hide"></div></div>
      <div class="row" style="margin-top:12px;justify-content:center">
        <button class="pri big" id="cam-tomar">📸 Tomar foto</button><button class="big" id="cam-timer" title="Cuenta 5 segundos antes de tomarla">⏱ En 5 s</button>
        <button class="pri big hide" id="cam-usar">✔ Usar esta foto</button><button class="big hide" id="cam-otra">↺ Repetir</button><button data-cerrar>Cancelar</button></div>`, true);
    const v = m.querySelector('video'), im = m.querySelector('img'), cu = m.querySelector('.cuenta');
    let blob = null;
    const obs = new MutationObserver(() => { if ($('#modal').classList.contains('hide')) { obs.disconnect(); parar(); if (!listo) ok(null); } });
    obs.observe($('#modal'), { attributes: true });
    if (!(await abrir())) return;
    try {
      const cams = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
      if (cams.length > 1) { const s = m.querySelector('#cam-sel'); s.innerHTML = cams.map((c, i) => `<option value="${esc(c.deviceId)}">${esc(c.label || 'Cámara ' + (i + 1))}</option>`).join(''); s.classList.remove('hide'); s.onchange = () => abrir(s.value); }
    } catch (e) {}
    const disparar = async () => {
      const cv = document.createElement('canvas'); cv.width = v.videoWidth; cv.height = v.videoHeight; cv.getContext('2d').drawImage(v, 0, 0);
      blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.92));
      im.src = URL.createObjectURL(blob); im.classList.remove('hide'); v.classList.add('hide');
      ['#cam-tomar', '#cam-timer'].forEach(s => m.querySelector(s).classList.add('hide')); ['#cam-usar', '#cam-otra'].forEach(s => m.querySelector(s).classList.remove('hide'));
    };
    m.querySelector('#cam-tomar').onclick = disparar;
    m.querySelector('#cam-timer').onclick = async () => { cu.classList.remove('hide'); for (let i = 5; i > 0; i--) { cu.textContent = i; await sleep(1000); } cu.classList.add('hide'); disparar(); };
    m.querySelector('#cam-otra').onclick = () => { blob = null; im.classList.add('hide'); v.classList.remove('hide'); ['#cam-tomar', '#cam-timer'].forEach(s => m.querySelector(s).classList.remove('hide')); ['#cam-usar', '#cam-otra'].forEach(s => m.querySelector(s).classList.add('hide')); };
    m.querySelector('#cam-usar').onclick = () => { listo = true; cerrar(); parar(); ok(blob); };
  });
}
// dos botones: sacar foto ahora / elegir una guardada
function botonesFoto(attr, p) {
  const sacar = PC ? `<button class="mini" data-cam-${attr}="${p}">📷 Sacar</button>` : `<label class="mini btnfile">📷 Sacar<input type="file" accept="image/*" capture="environment" class="vh" data-${attr}="${p}"></label>`;
  return `<div class="fbtn">${sacar}<label class="mini btnfile">🖼 Elegir<input type="file" accept="image/*" class="vh" data-${attr}="${p}"></label></div>`;
}
function pintarNueva() {
  const n = NUEVA;
  $('#fo-fecha').value = n?.fecha || C.hoy();
  $('#fo-slots').innerHTML = POSES.map(([p, l]) => {
    const f = n?.fotos[p];
    const nombre = p.startsWith('pose') ? `<input class="pz" data-pn="${p}" value="${esc(n?.nombres?.[p] || '')}" placeholder="${l} (nombre)">` : `<b>${l}</b>`;
    return `<div class="slot">${nombre}<div class="ph${f ? ' ok' : ''}">${f ? `<img src="${f.thumb}" alt="${esc(l)}">` : '<span>📷</span>'}</div>${botonesFoto('pose', p)}${f ? `<small>${f.kb} KB · <button class="lnk" data-quitar="${p}">quitar</button></small>` : ''}</div>`;
  }).join('');
  const nf = n ? Object.keys(n.fotos).length : 0;
  $('#fo-acc').classList.toggle('hide', !nf);
  $('#fo-total').textContent = nf ? `${nf} foto(s) · ${Object.values(n.fotos).reduce((a, f) => a + f.kb, 0)} KB en total` : '';
}
$('#fo-slots').addEventListener('change', async e => {
  const inp = e.target.closest('[data-pose]'); if (!inp || !inp.files[0]) return;
  const p = inp.dataset.pose;
  NUEVA = NUEVA && NUEVA.cid === CUR ? NUEVA : { cid: CUR, fecha: $('#fo-fecha').value || C.hoy(), fotos: {}, nombres: {} };
  await ponerFotoNueva(p, inp.files[0]); inp.value = '';
});
$('#fo-slots').addEventListener('input', e => { const t = e.target; if (t.dataset.pn) { NUEVA = NUEVA || { cid: CUR, fecha: $('#fo-fecha').value || C.hoy(), fotos: {}, nombres: {} }; NUEVA.nombres[t.dataset.pn] = t.value; } });
async function ponerFotoNueva(p, blob) {
  NUEVA = NUEVA && NUEVA.cid === CUR ? NUEVA : { cid: CUR, fecha: $('#fo-fecha').value || C.hoy(), fotos: {}, nombres: {} };
  const ph = $(`#fo-slots [data-pose="${p}"]`)?.closest('.slot')?.querySelector('.ph'); if (ph) ph.innerHTML = '<span class="small">Comprimiendo…</span>';
  try { NUEVA.fotos[p] = await prepararFoto(blob); } catch (err) { toast(err.message || 'No se pudo leer la foto'); }
  pintarNueva();
}
$('#fo-slots').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.quitar) { e.preventDefault(); delete NUEVA.fotos[b.dataset.quitar]; pintarNueva(); }
  if (b.dataset.camPose) { const bl = await camaraFoto(); if (bl) ponerFotoNueva(b.dataset.camPose, bl); }
});
$('#fo-fecha').addEventListener('change', e => { if (NUEVA) NUEVA.fecha = e.target.value; });
$('#fo-descartar').onclick = () => { NUEVA = null; pintarNueva(); };
async function guardarSesion(conIA) {
  if (!NUEVA || !Object.keys(NUEVA.fotos).length) return toast('Agrega al menos una foto');
  if (MODO === 'cargando') return toast('Espera, conectando…');
  const c = S.clientes[CUR], btns = $$('#fo-acc button'); btns.forEach(b => b.disabled = true);
  const s = { id: nid(), cid: CUR, fecha: NUEVA.fecha || C.hoy(), tipo: c.tipo || 'normal', fed: c.fed || '', cat: c.cat || '', fotos: {}, creado: new Date().toISOString() };
  try {
    let i = 0;
    for (const [p] of POSES) {
      const f = NUEVA.fotos[p]; if (!f) continue;
      $('#fo-total').textContent = `Guardando foto ${++i}…`;
      const id = nid(); await putFoto({ id, cid: CUR, sid: s.id, pose: p, data: f.data });
      s.fotos[p] = { id, thumb: f.thumb, kb: f.kb, nombre: p.startsWith('pose') ? (NUEVA.nombres[p] || '') : '' };
    }
    await put('sesiones', s);
    NUEVA = null; pintarNueva(); toast('Fotos guardadas');
    renderFotos(c, false);
    if (conIA) evaluarIA(s.id);
  } catch (e) {
    toast(e.code === 'quota_exceeded' ? 'No hay más espacio: descarga el ZIP y usa «Liberar espacio».' : 'No se pudieron guardar las fotos: ' + (e.message || e.code), 6000);
    for (const p in s.fotos) await delFoto(s.fotos[p].id);
  } finally { btns.forEach(b => b.disabled = false); }
}
$('#fo-guardar').onclick = () => guardarSesion(false);
$('#fo-guardar-ia').onclick = () => guardarSesion(true);

const TEND = { mejora: ['Mejora', 'ok'], se_mantiene: ['Se mantiene', 'mid'], empeora: ['Retrocede', 'bad'], primera: ['Punto de partida', 'mid'] };
function pintarListaFotos(c) {
  const ss = sesionesDe(c.id);
  $('#fo-lista').innerHTML = ss.length ? ss.map(s => {
    const t = s.ia ? TEND[s.ia.tendencia] || TEND.primera : null, sem = s.tipo === 'comp' ? semanasFaltan(c, s.fecha) : null;
    const lista = (tit, arr) => arr?.length ? `<h4>${tit}</h4><ul>${arr.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
    return `<div class="card ses" data-s="${esc(s.id)}">
      <div class="row"><h3 style="margin-right:auto">${esc(fmtF(s.fecha))}${sem != null && sem >= 0 ? ` <span class="mut small">· ${fmt(sem)} semanas antes</span>` : ''}</h3>
        ${t ? `<span class="tag ${t[1]}">${t[0]}${s.ia.puntaje ? ' · ' + esc(s.ia.puntaje) + '/10' : ''}</span>` : ''}</div>
      <div class="thumbs">${fotosDeSesion(s).slice(0, 10).map(f => `<button class="th" data-ver="${esc(s.id)}|${f.pose || 'g:' + f.id}"><img src="${f.thumb}" alt=""><small>${esc(f.pose ? nomPose(s, f.pose) : (s.titulo || ''))}</small></button>`).join('')}${fotosDeSesion(s).length > 10 ? `<span class="small mut">+${fotosDeSesion(s).length - 10} fotos (ver en la trayectoria)</span>` : ''}</div>
      ${s.liberada ? '<p class="mut small">Fotos completas borradas para liberar espacio (quedan las miniaturas y la evaluación).</p>' : ''}
      ${s.ia ? `<details class="ia"${s.id === ss[0].id ? ' open' : ''}><summary><b>Evaluación con IA</b> <span class="mut small">${esc(s.ia.contexto || '')}</span></summary>
        <p>${esc(s.ia.resumen || '')}</p>
        <div class="iag">${lista('Puntos fuertes', s.ia.fortalezas)}${lista('A mejorar', s.ia.mejorar)}${lista('Entrenamiento', s.ia.entrenamiento)}${lista('Nutrición', s.ia.nutricion)}${lista('Posing', s.ia.posing)}</div>
        ${s.ia.fotos ? `<p class="small mut">Sobre las fotos: ${esc(s.ia.fotos)}</p>` : ''}
        <p class="small mut">Evaluación orientativa generada por IA el ${esc(fmtF(s.iaFecha))}; tu criterio profesional manda.</p></details>` : ''}
      <div class="row" style="margin-top:10px">
        ${s.liberada ? '' : `<button class="mini${s.ia ? '' : ' pri'}" data-ia="${esc(s.id)}">${s.ia ? 'Volver a evaluar con IA' : 'Evaluar con IA'}</button>`}
        <button class="mini pri" data-envf="${esc(s.id)}" style="background:#25a35a;border-color:#25a35a">📲 Enviar</button>
        <button class="mini" data-cmp="${esc(s.id)}">Comparar</button>
        <button class="mini" data-zip="${esc(s.id)}">Descargar ZIP</button>
        <button class="mini del" data-dels="${esc(s.id)}">Eliminar</button></div>
      <div class="ia-out small" data-out="${esc(s.id)}"></div>
    </div>`;
  }).join('') : '<div class="card mut">Aún no hay sesiones de fotos. Sube las fotos arriba.</div>';
}
$('#fo-lista').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.ia) evaluarIA(b.dataset.ia);
  if (b.dataset.zip) zipFotos([S.sesiones[b.dataset.zip]]);
  if (b.dataset.envf) { const s = S.sesiones[b.dataset.envf], c = S.clientes[CUR]; if (s && c) { const it = []; for (const f of fotosDeSesion(s)) it.push({ src: (await getFoto(f.id)) || f.thumb, et: f.pose ? nomPose(s, f.pose) : '' }); enviarFotos(c, it, s.fecha); } }
  if (b.dataset.cmp) {
    const ss = sesionesDe(CUR), i = ss.findIndex(s => s.id === b.dataset.cmp);
    COMP.b = b.dataset.cmp; COMP.a = (ss[i + 1] || ss[ss.length - 1]).id; pintarComparador(S.clientes[CUR]); $('#fo-comp').scrollIntoView({ behavior: 'smooth' });
  }
  if (b.dataset.ver) {
    const [sid, p] = b.dataset.ver.split('|'), s = S.sesiones[sid];
    const f = p.startsWith('g:') ? (s.galeria || []).find(x => x.id === p.slice(2)) : s.fotos[p];
    const m = modal(`<div class="row" style="margin-bottom:8px"><h3 style="margin:0 auto 0 0">${esc(p.startsWith('g:') ? (s.titulo || 'Foto') : nomPose(s, p))} · ${esc(fmtF(s.fecha))}</h3><button data-cerrar>Cerrar</button></div><div id="m-img" class="mut">Cargando…</div>`, true);
    const d = (await getFoto(f.id)) || f.thumb;
    m.querySelector('#m-img').innerHTML = `<img src="${d}" alt="" style="width:100%;max-height:75vh;object-fit:contain">`;
  }
  if (b.dataset.dels) {
    const s = S.sesiones[b.dataset.dels];
    if (await confirmar('Eliminar sesión de fotos', `Se borrarán las fotos del ${fmtF(s.fecha)} y su evaluación. No se puede deshacer.`)) { await borrarSesion(s); renderFotos(S.clientes[CUR], false); }
  }
});

// ---------- Comparador ----------
async function pintarComparador(c) {
  const ss = sesionesDe(c.id), box = $('#fo-comp');
  if (ss.length < 2) { box.innerHTML = ss.length ? '<p class="mut small" style="margin:0">Con dos o más sesiones podrás comparar antes y después aquí.</p>' : ''; return; }
  if (!S.sesiones[COMP.a] || S.sesiones[COMP.a].cid !== c.id) COMP.a = ss[ss.length - 1].id;
  if (!S.sesiones[COMP.b] || S.sesiones[COMP.b].cid !== c.id) COMP.b = ss[0].id;
  const A = S.sesiones[COMP.a], B = S.sesiones[COMP.b];
  const poses = POSES.filter(([p]) => A.fotos?.[p] || B.fotos?.[p]);
  if (!poses.some(([p]) => p === COMP.pose)) COMP.pose = poses[0]?.[0] || 'frente';
  const opt = sel => ss.map(s => `<option value="${esc(s.id)}"${s.id === sel ? ' selected' : ''}>${esc(fmtF(s.fecha))}</option>`).join('');
  box.innerHTML = `<h3 style="margin-bottom:10px">Antes y después</h3>
    <div class="grid" style="margin-bottom:10px"><label>Antes<select id="cp-a">${opt(COMP.a)}</select></label><label>Después<select id="cp-b">${opt(COMP.b)}</select></label>
    <label>Vista<select id="cp-m"><option value="lado"${COMP.modo === 'lado' ? ' selected' : ''}>Lado a lado</option><option value="sup"${COMP.modo === 'sup' ? ' selected' : ''}>Superpuestas (deslizar)</option></select></label></div>
    <div class="chips" style="margin-bottom:10px">${poses.map(([p, l]) => `<button data-cp="${p}" class="${p === COMP.pose ? 'on' : ''}">${esc(l)}</button>`).join('')}</div>
    <div id="cp-v" class="mut">Cargando fotos…</div>
    <div class="row" style="margin-top:10px"><button id="cp-wa" style="background:#25a35a;border-color:#25a35a;color:#fff">📲 Enviar comparación por WhatsApp</button></div>`;
  $('#cp-wa').onclick = async () => { toast('Armando la comparación…', 6000); const cv = await collageComparacion(c, A, B); if (!cv) return toast('Esas dos fechas no tienen fotos de la misma pose'); enviarCanvas(c, cv, `Hola ${separarNombre(c)[0]}, mira tu avance 💪`, `Comparacion ${c.nombre}`); };
  const [da, db] = await Promise.all([A.fotos?.[COMP.pose] ? getFoto(A.fotos[COMP.pose].id).then(d => d || A.fotos[COMP.pose].thumb) : null, B.fotos?.[COMP.pose] ? getFoto(B.fotos[COMP.pose].id).then(d => d || B.fotos[COMP.pose].thumb) : null]);
  const v = $('#cp-v'); if (!v) return;
  const ev = s => { const e = evalsDe(c.id).filter(x => x.fecha <= s.fecha).pop(); return e ? `${fmt(e.peso)} kg${e.grasa != null ? ' · ' + fmt(e.grasa) + ' %' : ''}${e.cintura ? ' · cintura ' + fmt(e.cintura) : ''}` : ''; };
  if (COMP.modo === 'sup' && da && db) {
    v.innerHTML = `<div class="sup"><img src="${da}" alt="Antes"><img src="${db}" alt="Después" id="cp-top" style="opacity:.5"></div><label>Antes ◀ ▶ Después<input type="range" id="cp-r" min="0" max="100" value="50"></label>`;
    $('#cp-r').oninput = e => { $('#cp-top').style.opacity = e.target.value / 100; };
  } else {
    v.innerHTML = `<div class="lado">${[[A, da, 'Antes'], [B, db, 'Después']].map(([s, d, t]) => `<figure>${d ? `<img src="${d}" alt="${t}">` : '<div class="vacia">Sin esta foto</div>'}<figcaption><b>${t}</b> · ${esc(fmtF(s.fecha))}<br><span class="mut">${esc(ev(s))}</span></figcaption></figure>`).join('')}</div>`;
  }
}
$('#fo-comp').addEventListener('change', e => {
  if (e.target.id === 'cp-a') COMP.a = e.target.value;
  if (e.target.id === 'cp-b') COMP.b = e.target.value;
  if (e.target.id === 'cp-m') COMP.modo = e.target.value;
  if (/^cp-[abm]$/.test(e.target.id)) pintarComparador(S.clientes[CUR]);
});
$('#fo-comp').addEventListener('click', e => { const b = e.target.closest('[data-cp]'); if (b) { COMP.pose = b.dataset.cp; pintarComparador(S.clientes[CUR]); } });

// ---------- Evaluación con IA ----------
async function evaluarIA(sid) {
  if (IA_OCUPADA) return toast('Ya hay una evaluación en curso');
  const s = S.sesiones[sid], c = S.clientes[s.cid], out = () => $(`[data-out="${sid}"]`);
  const sample = await obtenerIA();
  if (!sample) return toast(PC ? 'Falta la clave de API: pégala en Ajustes → Inteligencia artificial, o elige «Usar mi cuenta».' : 'La evaluación con IA funciona al abrir Pacman dentro de Claude.', 6000);
  const lim = await sample.limits().catch(() => null);
  if (!lim?.images) return toast('En esta vista no se pueden enviar imágenes a la IA.', 5000);
  IA_OCUPADA = true;
  const o0 = out(); if (o0) o0.textContent = 'Preparando las fotos…';
  try {
    const prev = sesionesDe(c.id).filter(x => x.fecha < s.fecha && x.id !== s.id && !x.liberada)[0];
    const max = lim.images.maxCount || 6, imgs = [], desc = [];
    const actuales = fotosDeSesion(s), mitad = prev ? Math.ceil(max / 2) : max;
    for (const f of actuales.slice(0, mitad)) { const d = await getFoto(f.id); if (d) { imgs.push(urlABlob(d)); desc.push(`Imagen ${imgs.length}: ACTUAL (${fmtF(s.fecha)}) — ${f.pose ? nomPose(s, f.pose) : 'foto ' + imgs.length}`); } }
    if (prev) for (const f of fotosDeSesion(prev)) { if (imgs.length >= max) break; const d = await getFoto(f.id); if (d) { imgs.push(urlABlob(d)); desc.push(`Imagen ${imgs.length}: ANTERIOR (${fmtF(prev.fecha)}) — ${f.pose ? nomPose(prev, f.pose) : 'foto'}`); } }
    if (!imgs.length) throw { code: 'sin_fotos', message: 'No se encontraron las fotos completas' };
    const evA = evalsDe(c.id).filter(e => e.fecha <= s.fecha).pop(), evP = prev ? evalsDe(c.id).filter(e => e.fecha <= prev.fecha).pop() : null;
    const medidas = e => e ? ['peso', 'grasa', 'cintura', 'abdomen', 'gluteo', 'cuadriceps', 'hombro', 'pecho', 'biceps', 'pantorrilla'].filter(k => e[k] != null).map(k => `${C.MEDIDAS.find(m => m[0] === k)[1]} ${e[k]}`).join(', ') : 'sin datos';
    const r = evA ? C.calcular(c, evA) : null, sem = semanasFaltan(c, s.fecha), comp = (s.tipo || c.tipo) === 'comp';
    const perfil = comp
      ? `Competidor/a de fisicoculturismo. Federación: ${s.fed || c.fed || 'no indicada'}. Categoría: ${s.cat || c.cat || 'no indicada'}. ${sem != null ? (sem >= 0 ? `Faltan ${sem} semanas para competir.` : 'La competencia ya pasó.') : 'Fecha de competencia no indicada.'}`
      : `Cliente de nutrición (no compite). Objetivo: ${C.OBJETIVOS[c.objetivo || 'mantener'][0]}.`;
    const prompt = `Eres un evaluador experto en composición corporal y en jueceo de fisicoculturismo. Ayudas a un asesor de nutrición y entrenamiento a revisar las fotos de progreso de su cliente. Escribe en español, con tono profesional y respetuoso, sin juzgar a la persona.

PERFIL: ${c.sexo === 'H' ? 'Hombre' : 'Mujer'}${r?.edad != null ? ', ' + r.edad + ' años' : ''}. ${perfil}
IMÁGENES (en este orden):
${desc.join('\n')}
MEDIDAS ACTUALES (${evA ? fmtF(evA.fecha) : '—'}): ${medidas(evA)}
MEDIDAS ANTERIORES (${evP ? fmtF(evP.fecha) : '—'}): ${medidas(evP)}
${prev?.ia?.resumen ? 'EVALUACIÓN ANTERIOR: ' + prev.ia.resumen : ''}

QUÉ HACER:
- Si hay fotos ANTERIORES, compara pose por pose y di si mejora, se mantiene o retrocede respecto a su objetivo. Si no las hay, la tendencia es "primera".
- Ten en cuenta que la luz, la distancia, la hora y la postura cambian la apariencia; si las fotos no son comparables, dilo y sé prudente.
${comp ? '- Evalúa con los criterios de su categoría y federación: proporción y líneas (relación hombro-cintura-cadera), simetría izquierda/derecha, desarrollo por zonas (por ejemplo glúteo medio, isquios, deltoides, dorsal), cintura, acondicionamiento y presentación. Da prioridades concretas para las semanas que faltan y consejos de posing.' : '- Da un resultado breve y motivador, con 2 o 3 sugerencias prácticas.'}
- No hagas diagnósticos médicos. No recomiendes deshidratación, diuréticos, fármacos ni dietas extremas.

Responde solo con JSON:
{"tendencia":"mejora|se_mantiene|empeora|primera","puntaje":número del 1 al 10 (estado actual respecto a su objetivo),"resumen":"2 a 4 frases","fortalezas":["..."],"mejorar":["..."],"entrenamiento":["..."],"nutricion":["..."],"posing":[${comp ? '"..."' : ''}],"fotos":"consejo breve para que las próximas fotos sean comparables, o vacío"}`;
    const salida = out(); if (salida) salida.textContent = 'Analizando las fotos con IA… (puede tardar hasta un minuto)';
    const res = await sample.json(prompt, { images: imgs, nombres: desc.map(x => x.replace(/^Imagen (\d+): /, '$1 ').replace(/[^\p{L}\p{N} ()-]/gu, ' ').replace(/\s+/g, ' ').trim()), cache: false, onText: () => { const o = out(); if (o) o.textContent = 'Escribiendo la evaluación…'; } });
    const lista = x => Array.isArray(x) ? x.map(String).filter(Boolean).slice(0, 8) : [];
    const ia = { tendencia: TEND[res.tendencia] ? res.tendencia : (prev ? 'se_mantiene' : 'primera'), puntaje: Math.max(1, Math.min(10, Math.round(+res.puntaje || 0))) || null, resumen: String(res.resumen || ''),
      fortalezas: lista(res.fortalezas), mejorar: lista(res.mejorar), entrenamiento: lista(res.entrenamiento), nutricion: lista(res.nutricion), posing: comp ? lista(res.posing) : [], fotos: String(res.fotos || ''),
      contexto: (comp ? `${s.cat || c.cat || 'Competidor'} ${s.fed || c.fed || ''}`.trim() : 'Cliente') + (prev ? ` · comparado con ${fmtF(prev.fecha)}` : '') };
    await put('sesiones', { ...S.sesiones[sid], ia, iaFecha: C.hoy() });
    toast('Evaluación lista');
  } catch (e) {
    const msg = { not_granted: 'No se dio permiso para usar la IA.', rate_limited: 'Límite de uso alcanzado; intenta más tarde.', refused: 'La IA no pudo evaluar estas fotos.', image_rejected: 'Alguna foto no se pudo enviar.', invalid_json: 'La respuesta salió incompleta; vuelve a intentarlo.', cancelled: '' }[e.code] ?? ('No se pudo evaluar: ' + (e.message || e.code));
    if (msg) toast(msg, 6000);
  } finally {
    IA_OCUPADA = false; const o = out(); if (o) o.textContent = '';
    if (VISTA === 'cliente' && TAB === 'fotos') pintarListaFotos(S.clientes[CUR]);
  }
}

// ---------- ZIP a la PC y liberar espacio ----------
async function zipFotos(ss) {
  ss = ss.filter(Boolean); if (!ss.length) return toast('No hay fotos');
  try {
    toast('Preparando el ZIP…', 10000);
    await cargarLib(LIB.zip);
    const c = S.clientes[ss[0].cid], zip = new JSZip();
    for (const s of ss) {
      const dir = zip.folder(s.fecha);
      for (const [p] of POSES) {
        if (!s.fotos?.[p]) continue;
        const d = (await getFoto(s.fotos[p].id)) || s.fotos[p].thumb, b = urlABlob(d);
        dir.file(`${p}-${C.norm(nomPose(s, p)).replace(/ /g, '-')}.${b.type.includes('webp') ? 'webp' : 'jpg'}`, b);
      }
      if (s.ia) dir.file('evaluacion.txt', [`Evaluación ${fmtF(s.fecha)} — ${s.ia.contexto || ''}`, `Tendencia: ${(TEND[s.ia.tendencia] || [''])[0]}  Puntaje: ${s.ia.puntaje || '—'}/10`, '', s.ia.resumen,
        ...[['Puntos fuertes', 'fortalezas'], ['A mejorar', 'mejorar'], ['Entrenamiento', 'entrenamiento'], ['Nutrición', 'nutricion'], ['Posing', 'posing']].flatMap(([t, k]) => s.ia[k]?.length ? ['', t + ':', ...s.ia[k].map(x => '- ' + x)] : [])].join('\n'));
    }
    const blob = await zip.generateAsync({ type: 'blob' });
    descargar(blob, `Fotos ${c?.nombre || ''} ${ss.length > 1 ? 'todas' : ss[0].fecha}.zip`);
  } catch (e) { toast('No se pudo crear el ZIP: ' + e.message, 5000); }
}
$('#fo-zip').onclick = () => zipFotos(sesionesDe(CUR));
$('#fo-liberar').onclick = () => {
  const ss = sesionesDe(CUR).filter(s => !s.liberada);
  if (ss.length < 2) return toast('No hay sesiones antiguas para liberar');
  const m = modal(`<h3>Liberar espacio</h3><p>Borra las fotos completas de las sesiones anteriores a la fecha que elijas. Se quedan las miniaturas y las evaluaciones de IA. <b>Descarga antes el ZIP</b> para tenerlas en tu PC.</p>
    <label>Borrar fotos anteriores a<input type="date" id="m-f" value="${esc(ss[1].fecha)}"></label><div class="row" style="margin-top:12px"><button class="pri" id="m-ok">Liberar</button><button data-cerrar>Cancelar</button></div>`);
  m.querySelector('#m-ok').onclick = async () => {
    const f = m.querySelector('#m-f').value; cerrar();
    const lst = ss.filter(s => s.fecha < f); let n = 0;
    for (const s of lst) { for (const p in s.fotos) { await delFoto(s.fotos[p].id); n++; } await put('sesiones', { ...s, liberada: true }); }
    toast(`${n} fotos borradas de ${lst.length} sesiones`); renderFotos(S.clientes[CUR], false);
  };
};

/* =================== PRECIOS Y COSTO DE LA DIETA (solo para ti) =================== */
let PR_OCUPADO = false, PR_N = 80;
const verCosto = () => { try { return localStorage.getItem('pacman-vercosto') === '1'; } catch (e) { return false; } };
function porDefecto(f) {
  const n = C.norm(f.n);
  if (f.u || /huevo|capsula|unidad|rebanada|pan |marraqueta|sobre|galleta/.test(n)) return 'unidad';
  if (/leche|jugo|refresco|yogur|bebida|aceite|agua|gaseosa|cerveza|vino|te |cafe/.test(n)) return 'litro';
  return 'kg';
}
function costoItem(it) {
  if (String(it.fid).startsWith('r_')) {
    const r = S.recetas[it.fid.slice(2)]; if (!r) return null;
    const cs = r.items.map(costoItem); if (cs.some(x => x == null)) return null;
    const tg = r.items.reduce((s, x) => s + (+x.g || 0), 0); if (!tg) return null;
    return cs.reduce((a, b) => a + b, 0) / tg * (+it.g || 0);
  }
  const pr = S.precios[it.fid]; if (!pr || !(pr.bs > 0)) return null;
  const f = foodById(it.fid) || it;
  if (pr.por === 'unidad') { const un = C.unidadDe(f); return pr.bs * (+it.g || 0) / (un ? un.g : (f.g || 100)); }
  return pr.bs * C.gramosCrudos(it, f) / 1000;
}
const bs = x => x == null ? '—' : 'Bs ' + fmt(x, 2);
function usados() {
  const ids = new Set();
  const add = it => { if (!it.fid) return; if (String(it.fid).startsWith('r_')) S.recetas[it.fid.slice(2)]?.items.forEach(add); else ids.add(it.fid); };
  Object.values(S.dietas).forEach(d => (d.dias || []).forEach(di => di.comidas.forEach(cm => cm.items.forEach(add))));
  Object.values(S.recetas).forEach(r => (r.items || []).forEach(add));
  return ids;
}
function renderPrecios() {
  const c = cfg();
  $('#pr-auto').checked = c.preciosAuto !== false;
  $('#pr-ult').textContent = c.preciosFecha ? 'Última actualización por internet: ' + fmtF(c.preciosFecha) : 'Todavía no se buscaron precios por internet.';
  const q = $('#pr-q').value.trim();
  let lista;
  if (q) lista = C.buscar(alimentos(), q, 40).filter(f => !f.receta);
  else { const ids = new Set([...usados(), ...Object.keys(S.precios)]); lista = [...ids].map(foodById).filter(Boolean).sort((a, b) => a.n.localeCompare(b.n)); }
  const total = lista.length; lista = lista.slice(0, PR_N);
  $('#pr-info').textContent = q ? `${total} resultados para «${q}»` : `${total} alimentos: los que usas en dietas y recetas, más los que ya tienen precio. Busca arriba para ponerle precio a otro.`;
  $('#pr-tabla').innerHTML = `<thead><tr><th>Alimento</th><th class="n">Precio (Bs)</th><th>Por</th><th class="n">100 g cuestan</th><th class="n">Su porción</th><th>Actualizado</th></tr></thead><tbody>${lista.map(f => {
    const pr = S.precios[f.id] || {}, por = pr.por || porDefecto(f), cien = costoItem({ fid: f.id, g: 100 }), porc = costoItem({ fid: f.id, g: f.g || 100 });
    return `<tr><td>${esc(f.n)}</td>
      <td class="n"><input type="number" min="0" step="0.5" style="width:96px;text-align:right" value="${esc(pr.bs ?? '')}" data-pb="${esc(f.id)}" placeholder="—" aria-label="Precio en bolivianos"></td>
      <td><select data-pp="${esc(f.id)}" aria-label="Unidad de precio">${[['kg', 'kilo'], ['litro', 'litro'], ['unidad', 'unidad']].map(([v, l]) => `<option value="${v}"${v === por ? ' selected' : ''}>${l}</option>`).join('')}</select></td>
      <td class="n">${pr.por === 'unidad' ? '<span class="mut small">por unidad</span>' : bs(cien)}</td>
      <td class="n">${bs(porc)} <span class="mut small">(${esc(C.cantidad({ g: f.g || 100 }, f))})</span></td>
      <td class="small">${pr.bs ? `${esc(fmtF(pr.fecha))} · ${pr.manual ? 'puesto por ti' : pr.estimado ? 'estimado por IA' : 'internet'}${pr.url ? ` · <a href="${esc(pr.url)}" target="_blank" rel="noopener">fuente</a>` : pr.fuente && !pr.manual ? ' · ' + esc(pr.fuente) : ''}` : '<span class="mut">sin precio</span>'}</td></tr>`;
  }).join('')}</tbody>`;
  $('#pr-mas').classList.toggle('hide', total <= PR_N);
}
async function guardarPrecio(fid, campo, valor) {
  const f = foodById(fid), pr = { ...(S.precios[fid] || { por: porDefecto(f) }) };
  if (campo === 'bs') { if (valor === '' || !(+valor > 0)) { await del('precios', fid); renderPrecios(); return; } pr.bs = +valor; }
  else pr.por = valor;
  Object.assign(pr, { id: fid, fecha: C.hoy(), manual: true, fuente: 'puesto por ti', url: '', estimado: false });
  if (!pr.bs) return; // sin precio todavía: guarda cuando lo escriba
  await put('precios', pr); renderPrecios();
}
$('#pr-tabla').addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.pb) guardarPrecio(t.dataset.pb, 'bs', t.value);
  if (t.dataset.pp) { if (S.precios[t.dataset.pp]) guardarPrecio(t.dataset.pp, 'por', t.value); }
});
$('#pr-q').addEventListener('input', () => { PR_N = 80; renderPrecios(); });
$('#pr-mas').onclick = () => { PR_N += 120; renderPrecios(); };
$('#pr-auto').onchange = e => put('config', { ...cfg(), id: 'main', preciosAuto: e.target.checked });
$('#pr-act').onclick = () => actualizarPrecios(false);

async function actualizarPrecios(auto) {
  if (PR_OCUPADO) return;
  const sample = await obtenerIA();
  if (!sample) { if (!auto) toast(PC ? 'Para buscar precios pon tu clave de IA en Ajustes (o escribe los precios a mano).' : 'La actualización por internet funciona al abrir Pacman dentro de Claude.', 6000); return; }
  const lim = await sample.limits().catch(() => null);
  if (!lim?.webSearch) { if (!auto) toast('La búsqueda en internet no está disponible en esta vista.', 5000); return; }
  if (sample.manual && auto) return;
  const ids = [...usados()].filter(id => !S.precios[id]?.manual && foodById(id));
  const lote = sample.manual ? 80 : 20;
  if (!ids.length) { if (!auto) toast('Primero usa alimentos en tus dietas o recetas (o pon precios a mano).'); return; }
  PR_OCUPADO = true; let n = 0, fallo = '';
  const msg = t => { const el = $('#pr-estado'); if (el) el.textContent = t; };
  try {
    for (let i = 0; i < ids.length; i += lote) {
      const g = ids.slice(i, i + lote), items = g.map(id => { const f = foodById(id); return { id, nombre: f.n, unidad_sugerida: S.precios[id]?.por || porDefecto(f) }; });
      msg(`Buscando precios en internet… (${Math.min(i + lote, ids.length)} de ${ids.length})`);
      const prompt = `Busca precios actuales al por menor en Bolivia, en bolivianos (Bs), de estos alimentos. Prefiere mercados y supermercados de La Paz, El Alto, Cochabamba o Santa Cruz (por ejemplo Hipermaxi, Ketal, Fidalga, mercado Rodríguez) y fuentes recientes. Usa la unidad sugerida: "kg" (precio por 1 kilo), "litro" o "unidad" (huevo, pan, cápsula, etc.). Si el nombre incluye una porción, igual da el precio por kilo, litro o unidad del producto. Si no encuentras un precio confiable, da tu mejor estimación según productos parecidos y marca "estimado": true. No inventes fuentes.
Alimentos: ${JSON.stringify(items)}
Responde solo con un JSON array: [{"id":"...","bs":número,"por":"kg|litro|unidad","estimado":true|false,"fuente":"nombre corto de la tienda o sitio","url":"https://... o vacío"}]`;
      const res = await sample.json(prompt, { webSearch: true, cache: false });
      for (const r of Array.isArray(res) ? res : []) {
        if (!g.includes(r.id) || !(+r.bs > 0) || S.precios[r.id]?.manual) continue;
        await put('precios', { id: r.id, bs: Math.round(+r.bs * 100) / 100, por: ['kg', 'litro', 'unidad'].includes(r.por) ? r.por : 'kg', fecha: C.hoy(), fuente: String(r.fuente || 'internet').slice(0, 80), url: /^https:\/\//.test(r.url || '') ? String(r.url) : '', estimado: !!r.estimado, manual: false });
        n++;
      }
    }
    await put('config', { ...cfg(), id: 'main', preciosFecha: C.hoy() });
  } catch (e) {
    fallo = { not_granted: 'No se dio permiso para usar la IA.', rate_limited: 'Límite de uso alcanzado; intenta más tarde.', invalid_json: 'La respuesta salió incompleta; vuelve a intentarlo.' }[e.code] || ('No se pudo terminar: ' + (e.message || e.code));
  } finally {
    PR_OCUPADO = false; msg('');
    if (n || !auto) toast(`${n} precios actualizados${fallo ? '. ' + fallo : ''}`, 5000);
    if (VISTA === 'precios') renderPrecios();
    if (VISTA === 'dieta' && ED) numeros();
  }
}

/* =================== CANDADO CON CARNET =================== */
let CARGADO = false, ULTIMA_ACT = Date.now();
async function hashCI(s) {
  const t = 'pacman|' + String(s).replace(/\D/g, '');
  try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  catch (e) { let h = 0; for (const ch of t) h = (h * 31 + ch.charCodeAt(0)) | 0; return 'x' + h; }
}
const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };
const ssGet = k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
const ssSet = (k, v) => { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch (e) {} };
function mostrarCandado(si) { $('#lock').classList.toggle('hide', !si); if (si) { $('#lk-ci').value = ''; setTimeout(() => $('#lk-ci').focus(), 50); } }
function revisarCandado() {
  const h = cfg().pinHash;
  if (!h) { lsSet('pacman-candado', null); mostrarCandado(false); return; }
  lsSet('pacman-candado', '1');
  mostrarCandado(ssGet('pacman-ok') !== h);
}
$('#lk-form').addEventListener('submit', async e => {
  e.preventDefault();
  const v = $('#lk-ci').value.trim(); if (!v) return;
  if (!CARGADO) { $('#lk-err').textContent = 'Cargando tus datos… intenta en un momento.'; return; }
  if ((await hashCI(v)) === cfg().pinHash) { ssSet('pacman-ok', cfg().pinHash); ULTIMA_ACT = Date.now(); mostrarCandado(false); $('#lk-err').textContent = ''; }
  else { $('#lk-err').textContent = 'Ese número no coincide.'; $('#lk-ci').select(); }
});
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => { ULTIMA_ACT = Date.now(); }, true);
setInterval(() => { if (cfg().pinHash && Date.now() - ULTIMA_ACT > 20 * 60000 && $('#lock').classList.contains('hide')) { ssSet('pacman-ok', null); mostrarCandado(true); } }, 30000);
if (lsGet('pacman-candado') === '1') mostrarCandado(true);
function renderCandadoAjustes() {
  const on = !!cfg().pinHash;
  $('#aj-lock-txt').textContent = on ? 'El candado está activo: al abrir Pacman (y tras 20 minutos sin uso) se pide tu carnet.' : 'Sin candado. Actívalo si usas Pacman en un celular o tableta que otras personas pueden tomar.';
  $('#aj-lock-quitar').classList.toggle('hide', !on);
  $('#aj-lock-on').textContent = on ? 'Cambiar carnet' : 'Activar candado';
}
$('#aj-lock-on').onclick = async () => {
  const v = $('#aj-lock-ci').value.replace(/\D/g, '');
  if (v.length < 4) return toast('Escribe tu número de carnet (solo números)');
  const h = await hashCI(v);
  await put('config', { ...cfg(), id: 'main', pinHash: h }); ssSet('pacman-ok', h); lsSet('pacman-candado', '1');
  $('#aj-lock-ci').value = ''; toast('Candado activado en todos tus equipos'); renderCandadoAjustes();
};
$('#aj-lock-quitar').onclick = async () => {
  if (!(await confirmar('Quitar candado', 'Pacman dejará de pedir tu carnet al abrirse.', 'Quitar'))) return;
  const c = { ...cfg(), id: 'main' }; delete c.pinHash; await put('config', c); lsSet('pacman-candado', null); renderCandadoAjustes();
};

/* =================== SINCRONIZACIÓN (indicador) =================== */
let PEND = 0;
function pintarSync() {
  const el = $('#sync'); if (!el) return;
  let t, cl = '';
  if (MODO === 'cargando') t = 'Conectando…';
  else if (MODO === 'local') { t = window.claude?.use ? '⚠️ Copia vieja · toca para abrir la buena' : '🔑 Entra una vez para sincronizar'; cl = 'warn'; el.style.cursor = 'pointer'; el.onclick = () => { if (window.claude?.use) window.open(PAC_WEB, '_blank'); else ir('ajustes'); }; }
  else if (MODO === 'pc') t = PEND > 0 ? 'Guardando…' : NUBE.user ? (!navigator.onLine ? '💾 En tu PC · sin internet' : NUBE.pend ? '☁️ Subiendo…' : '☁️ Sincronizado') : '💾 Guardado en tu PC';
  else if (MODO === 'fb') { t = !navigator.onLine ? '📴 Sin internet (se sube al volver)' : NUBE.pend ? '☁️ Subiendo…' : '☁️ Sincronizado'; cl = navigator.onLine ? '' : 'warn'; }
  else if (!navigator.onLine) { t = 'Sin internet'; cl = 'warn'; }
  else if (PEND > 0) t = 'Guardando…';
  else t = '✓ Sincronizado';
  el.textContent = t; el.className = cl;
  if (MODO === 'pc') { el.title = NUBE.user ? 'Tus datos están en tu PC y en tu nube de Pacman (celular y tablet).' : 'Tus datos están en la carpeta que elegiste (Ajustes → Carpeta de datos).'; return; }
  el.title = MODO === 'nube' ? 'Tus datos se guardan en tu cuenta de Claude y aparecen en cualquier equipo donde abras Pacman con esa cuenta.' : '';
}
addEventListener('online', pintarSync); addEventListener('offline', pintarSync);

/* =================== AYUDAS =================== */
const TITULOS = {
  '#cli-nuevo': 'Registrar una clienta nueva', '#cli-q': 'Escribe parte del nombre',
  '#ev-guardar': 'Guarda las medidas con la fecha de arriba', '#ev-limpiar': 'Vacía el formulario',
  '#av-pdf': 'Informe con inicio, anterior y actual para entregar al cliente',
  '#cd-nueva': 'Crea una dieta con las calorías del Tablero', '#dt-nueva': 'Crea una dieta para un cliente o una plantilla',
  '#ed-addcomida': 'Agrega otra comida al día', '#ed-borrar': 'Borra esta dieta',
  '#rc-nueva': 'Crea una receta: sus ingredientes suman la tabla nutricional', '#al-nuevo': 'Agrega un alimento que no está en la tabla',
  '#im-backup': 'Descarga todo en un Excel para guardarlo en tu PC', '#fo-zip': 'Descarga todas las fotos de este cliente a tu PC',
  '#fo-liberar': 'Borra fotos antiguas (después de bajar el ZIP) para ahorrar espacio', '#fo-guardar-ia': 'Guarda las fotos y pide la evaluación a la IA',
  '#pr-act': 'Busca en internet los precios de los alimentos que usas', '#ed-costo': 'Muestra cuánto cuesta la dieta. Solo lo ves tú, no sale en el PDF ni en el Word',
  '#p-factor-s': '1,2 escritorio · 1,4 camina · 1,6 gimnasio · 1,8 trabajo físico y entrena · 2,0 muy intenso',
  '#p-ajuste': 'Negativo para bajar (ej. -15), positivo para subir (ej. +10)', '#p-meta': 'El % de grasa al que quieres llegar; con él se calcula el peso meta',
};
const GUIAS = {
  evaluacion: ['Busca a la clienta por su nombre (o crea una nueva).', 'En «Salud» dicta o escribe sus enfermedades, lesiones o alergias: Pacman avisará en dietas y rutinas.', 'Llena las medidas en el mismo orden de tu ficha; la fecha y el BMI se ponen solos.', 'A la derecha de cada medida ves el valor anterior y cuánto cambió.', 'Toca «Guardar evaluación». También puedes copiarla como texto para WhatsApp o descargar el PDF.'],
  rutinas: ['Toca «+ Nueva rutina» o importa tu Excel de rutinas.', 'En cada día usa los botones: + Ejercicio, + Grupo, + Cardio, + Circuito.', 'Las series se escriben como en tu Excel: 20/20/15/12, o toca un botón como 4×15.', 'Foto y video son opcionales. Envía la rutina por WhatsApp o descárgala en PDF.'],
  aprende: ['Toca un tema para abrirlo.', 'Es información general para tu trabajo diario; no reemplaza tu formación ni la opinión médica.'],
  clientes: ['Toca una clienta para abrir su ficha.', '«☑ Seleccionar» permite marcar varias para eliminarlas de Pacman o unir repetidas.', 'Si aparece un aviso naranja, Pacman encontró carpetas que no son clientas o nombres repetidos.'],
  cliente: ['Tablero: gasto calórico, calorías objetivo y macros. Cambia el objetivo o el factor y todo se recalcula.', 'Nueva evaluación: la fecha se pone sola; llena lo que midas.', 'Avance (medidas): gráfico e historial. Avance (fotos): fotos, antes y después, y evaluación con IA.', 'Dietas: crea o abre las dietas de este cliente.'],
  dieta: ['Escribe en «Agregar alimento», por ejemplo «2 huevo» (unidades) o «pollo a la plancha 150» (gramos), y pulsa Enter.', 'Cambia los gramos en la tabla; los totales se actualizan solos.', '«Ver costo» muestra cuánto cuesta (solo para ti).', 'Elige el modelo y descarga en PDF, Word o imagen.'],
  recetas: ['Pon el nombre y cuántas porciones rinde.', 'Agrega los ingredientes con sus gramos; la tabla nutricional se arma sola.', 'La receta aparece en el buscador de las dietas como «nombre (1 porción)».'],
  alimentos: ['Valores por 100 g. «Porción» es lo que se propone al agregarlo a una dieta.', 'Puedes editar o eliminar cualquier alimento.'],
  precios: ['Escribe el precio por kilo, litro o unidad; Pacman calcula cuánto cuestan 100 g y la porción.', '«Actualizar precios con internet» los busca por ti (una vez por semana si dejas la casilla marcada).', 'Los precios que escribes tú no se reemplazan.'],
  importar: ['Sube tu Excel antiguo o la planilla de un cliente.', 'Descarga un respaldo de vez en cuando.'],
  ajustes: ['Tu nombre y teléfono salen en los documentos.', 'Elige el modelo de dieta por defecto.', 'El candado pide tu carnet al abrir Pacman.'],
};
function aplicarTitulos() { for (const s in TITULOS) { const el = $(s); if (el && !el.title) el.title = TITULOS[s]; } }
$('#ayuda').onclick = () => {
  const g = GUIAS[VISTA] || GUIAS.clientes;
  modal(`<h3>Cómo se usa esta sección</h3><ol>${g.map(x => `<li style="margin-bottom:6px">${esc(x)}</li>`).join('')}</ol><p class="small mut">Pasa el dedo o el mouse sobre los botones para ver qué hace cada uno.</p><button data-cerrar class="pri">Entendido</button>`);
};

function verModelos(alElegir) {
  const actual = (ED?.modelo) || cfg().modelo || 'fresco';
  const m = modal(`<div class="row" style="margin-bottom:10px"><h3 style="margin:0 auto 0 0">Modelos de presentación</h3><button data-cerrar>Cerrar</button></div>
    <div class="mods">${MODELOS.map(([v, l, d]) => `<button class="mod${v === actual ? ' on' : ''}" data-mod="${v}"><img src="modelo-${v}.jpg" alt="Modelo ${esc(l)}"><b>${esc(l)}</b><span>${esc(d)}</span></button>`).join('')}</div>`, true);
  m.addEventListener('click', e => { const b = e.target.closest('[data-mod]'); if (b) { alElegir(b.dataset.mod); cerrar(); toast('Modelo «' + MODELOS.find(x => x[0] === b.dataset.mod)[1] + '» elegido'); } });
}
function pintarModelos() {
  const actual = cfg().modelo || 'fresco';
  $('#aj-modelos').innerHTML = MODELOS.map(([v, l, d]) => `<button class="mod${v === actual ? ' on' : ''}" data-mod="${v}"><img src="modelo-${v}.jpg" alt="Modelo ${esc(l)}"><b>${esc(l)}</b><span>${esc(d)}</span></button>`).join('');
}
$('#aj-base').addEventListener('click', async e => { const b = e.target.closest('[data-base]'); if (!b) return; await put('config', { ...cfg(), id: 'main', pesoBase: b.dataset.base }); renderAjustes(); toast(b.dataset.base === 'cocido' ? 'Escribirás el peso cocido' : 'Escribirás el peso crudo'); });
$('#aj-crudo').onchange = e => put('config', { ...cfg(), id: 'main', mostrarCrudo: e.target.checked });
$('#aj-calc').onclick = calcCoccion;
$('#aj-modelos').addEventListener('click', async e => { const b = e.target.closest('[data-mod]'); if (!b) return; await put('config', { ...cfg(), id: 'main', modelo: b.dataset.mod }); pintarModelos(); toast('Modelo por defecto guardado'); });
function precioRapido(fid) {
  const f = foodById(fid); if (!f) return;
  const m = modal(`<h3>Precio de «${esc(f.n)}»</h3><div class="grid"><label>Precio en Bs<input type="number" id="m-bs" min="0" step="0.5"></label><label>Por<select id="m-por">${[['kg', 'kilo'], ['litro', 'litro'], ['unidad', 'unidad']].map(([v, l]) => `<option value="${v}"${v === porDefecto(f) ? ' selected' : ''}>${l}</option>`).join('')}</select></label></div>
    <p class="small mut">Ej.: carne a Bs 71 el kilo → 100 g cuestan Bs 7,10.</p><div class="row"><button class="pri" id="m-ok">Guardar</button><button data-cerrar>Cancelar</button></div>`);
  m.querySelector('#m-ok').onclick = async () => {
    const v = +m.querySelector('#m-bs').value; if (!(v > 0)) return toast('Escribe el precio');
    await put('precios', { id: fid, bs: v, por: m.querySelector('#m-por').value, fecha: C.hoy(), manual: true, fuente: 'puesto por ti', url: '', estimado: false });
    cerrar(); if (ED) numeros();
  };
}

/* =================== IA (Claude o clave propia en Escritorio) =================== */
function jsonSuelto(t) {
  try { return JSON.parse(t); } catch (e) {}
  const m = t.match(/```(?:json)?\s*([\s\S]*?)```/); if (m) { try { return JSON.parse(m[1]); } catch (e) {} }
  const i = t.search(/[\[{]/), j = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']'));
  if (i >= 0 && j > i) { try { return JSON.parse(t.slice(i, j + 1)); } catch (e) {} }
  throw { code: 'invalid_json', message: 'Respuesta no válida' };
}
const PROV = { claude: 'Claude', chatgpt: 'ChatGPT', gemini: 'Gemini' };
// Usa tu cuenta abierta en el navegador: Pacman prepara las instrucciones y las fotos, tú pegas la respuesta
function iaManual(prov) {
  const nom = PROV[prov] || 'Claude';
  return {
    manual: true,
    limits: async () => ({ images: { maxCount: 12 }, webSearch: true }),
    json: (prompt, o = {}) => new Promise((ok, no) => {
      const imgs = [].concat(o.images || []), texto = prompt + `\n\nAl final escribe el resultado en un bloque de código JSON (\`\`\`json … \`\`\`), sin comentarios dentro.${o.webSearch ? ' Busca en internet antes de responder.' : ''}${imgs.length ? ` Te adjunto ${imgs.length} foto(s), con el mismo número que en la lista.` : ''}`;
      let listo = false;
      const b = modal(`<h3>Pedir la respuesta a ${esc(nom)}</h3>
        <ol class="pasos">
          <li><button class="pri" id="ia-copiar">1. Copiar instrucciones</button></li>
          ${imgs.length ? `<li><button id="ia-fotos">2. Abrir las ${imgs.length} fotos</button> <span class="small mut">Se abre una carpeta: arrástralas al chat.</span></li>` : ''}
          <li><button id="ia-abrir">${imgs.length ? 3 : 2}. Abrir ${esc(nom)}</button> <span class="small mut">Pega con Ctrl+V y envía.</span></li>
          <li>Cuando termine, copia <b>toda</b> su respuesta y pégala aquí:</li>
        </ol>
        <textarea id="ia-resp" rows="7" placeholder="Pega aquí la respuesta completa"></textarea>
        <p class="small" id="ia-err" style="color:var(--bad);min-height:1.2em"></p>
        <div class="row"><button class="pri" id="ia-usar">Usar esta respuesta</button><button data-cerrar>Cancelar</button></div>`, true);
      b.querySelector('#ia-copiar').onclick = async () => { await pacman.copiar(texto); toast('Instrucciones copiadas'); };
      b.querySelector('#ia-abrir').onclick = () => pacman.abrirWeb(prov);
      const bf = b.querySelector('#ia-fotos');
      if (bf) bf.onclick = async () => { const nombres = o.nombres || []; const lista = []; for (let i = 0; i < imgs.length; i++) lista.push({ nombre: nombres[i] || `Imagen ${i + 1}`, data: await blobAUrl(imgs[i]) }); await pacman.fotosTemp(lista); };
      b.querySelector('#ia-usar').onclick = () => {
        try { const v = jsonSuelto(b.querySelector('#ia-resp').value); listo = true; cerrar(); ok(v); }
        catch (e) { b.querySelector('#ia-err').textContent = 'No encuentro los datos en el texto. Copia toda la respuesta, incluido el bloque JSON.'; }
      };
      const obs = new MutationObserver(() => { if ($('#modal').classList.contains('hide')) { obs.disconnect(); if (!listo) no({ code: 'cancelled', message: 'cancelado' }); } });
      obs.observe($('#modal'), { attributes: true });
    }),
  };
}
async function obtenerIA() {
  if (PC) {
    const inf = await pacman.info();
    if (inf.iaModo !== 'clave') return iaManual(inf.iaProveedor);
    if (!inf.tieneClave) return null;
    return {
      limits: async () => ({ images: { maxCount: 10 }, webSearch: true }),
      json: async (prompt, o = {}) => {
        const images = [];
        for (const b of [].concat(o.images || [])) images.push({ mime: b.type || 'image/jpeg', b64: (await blobAUrl(b)).split(',')[1] });
        o.onText?.({ text: '…', delta: '…' });
        const r = await pacman.ia({ prompt: prompt + '\n\nResponde solo con el JSON pedido, sin texto adicional.', images, webSearch: !!o.webSearch });
        if (!r.ok) throw { code: r.code, message: r.message };
        return jsonSuelto(r.text);
      },
    };
  }
  try { return await claude?.use?.('sample'); } catch (e) { return null; }
}

/* =================== RESPALDO COMPLETO (.zip) =================== */
async function respaldoCompleto() {
  try {
    toast('Preparando el respaldo completo…', 15000);
    await cargarLib(LIB.zip);
    const zip = new JSZip();
    zip.file('pacman.json', JSON.stringify({ programa: 'Pacman', version: 1, fecha: C.hoy(), datos: S }));
    const ids = [...Object.values(S.sesiones).flatMap(s => Object.values(s.fotos || {}).map(f => f.id)), ...Object.values(S.rutinas).flatMap(r => (r.dias || []).flatMap(d => d.items.map(i => i.foto).filter(Boolean)))];
    for (const f of ids.map(id => ({ id }))) {
      const d = await getFoto(f.id); if (!d) continue;
      const b = urlABlob(d); zip.file(`fotos/${f.id}.${b.type.includes('webp') ? 'webp' : b.type.includes('png') ? 'png' : 'jpg'}`, b);
    }
    descargar(await zip.generateAsync({ type: 'blob' }), `Pacman respaldo completo ${C.hoy()}.zip`);
  } catch (e) { toast('No se pudo crear el respaldo: ' + (e.message || e.code), 6000); }
}
async function importarRespaldo(file) {
  const res = $('#im-res');
  await cargarLib(LIB.zip);
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const jf = zip.file('pacman.json');
  if (!jf) { res.innerHTML = '<div class="aviso">Este ZIP no es un respaldo de Pacman.</div>'; return; }
  const j = JSON.parse(await jf.async('string')), D = j.datos || {};
  const fotos = zip.file(/^fotos\/.+\.(webp|jpg|png)$/);
  const n = k => Object.keys(D[k] || {}).length;
  if (!(await confirmar('Importar respaldo completo', `Respaldo del ${fmtF(j.fecha)}: ${n('clientes')} clientes, ${n('evals')} evaluaciones, ${n('dietas')} dietas, ${n('recetas')} recetas, ${n('sesiones')} sesiones de fotos (${fotos.length} fotos) y ${n('precios')} precios. Se agregan a lo que ya tienes; lo que tenga el mismo registro se reemplaza.`, 'Importar'))) return;
  let k = 0, total = Object.keys(D).reduce((s, c) => s + n(c), 0) + fotos.length;
  const prog = t => { res.innerHTML = `<p class="small" style="color:var(--pri);font-weight:600">${esc(t)}</p>`; };
  for (const f of fotos) {
    const id = f.name.replace(/^fotos\//, '').replace(/\.\w+$/, ''), ext = f.name.split('.').pop();
    await putFoto({ id, data: `data:image/${ext === 'jpg' ? 'jpeg' : ext};base64,` + await f.async('base64') });
    prog(`Importando… ${++k} de ${total}`);
  }
  for (const col of Object.keys(S)) for (const [id, o] of Object.entries(D[col] || {})) { await put(col, { ...o, id }); prog(`Importando… ${++k} de ${total}`); }
  fver++; prog(`Listo: ${k} registros y fotos importados.`); toast('Respaldo importado');
}

/* =================== AJUSTES DE PACMAN ESCRITORIO =================== */
async function renderAjustesPC() {
  if (!PC) return;
  $$('.pc-only').forEach(e => e.classList.remove('hide'));
  const inf = await pacman.info();
  $('#pc-carpeta').textContent = inf.carpeta || '—';
  $('#pc-version').textContent = 'Versión ' + inf.version;
  $$('[name=pc-modo]').forEach(r => { r.checked = r.value === (inf.iaModo || 'cuenta'); });
  $('#pc-prov').value = inf.iaProveedor || 'claude';
  $('#pc-clave-box').classList.toggle('hide', (inf.iaModo || 'cuenta') !== 'clave');
  $('#pc-ia-estado').textContent = (inf.iaModo || 'cuenta') === 'clave' ? (inf.tieneClave ? 'Clave guardada (cifrada en esta PC).' : 'Falta pegar la clave.') : `Usarás tu cuenta de ${PROV[inf.iaProveedor] || 'Claude'} en el navegador. No necesitas clave.`;
  $('#pc-modelo').value = inf.modelo || '';
  $('#pc-quitar').classList.toggle('hide', !inf.tieneClave);
}
if (PC) {
  $('#pc-cambiar').onclick = async () => { const r = await pacman.usarCarpeta(); if (r) { toast('Carpeta cambiada'); setTimeout(() => location.reload(), 600); } };
  $('#pc-abrir').onclick = () => pacman.mostrar();
  $('#pc-upd').onclick = async () => { const u = await pacman.buscarActualizacion(); if (u) avisoActualizacion(u); else toast('Ya tienes la última versión'); };
  $('#pc-guardar').onclick = async () => { const k = $('#pc-clave').value.trim(); await pacman.iaGuardar(k || null, $('#pc-modelo').value.trim() || null); $('#pc-clave').value = ''; toast('Ajustes de IA guardados'); renderAjustesPC(); };
  $('#pc-quitar').onclick = async () => { await pacman.iaGuardar('', null); toast('Clave quitada'); renderAjustesPC(); };
  $$('[name=pc-modo]').forEach(r => r.onchange = async () => { await pacman.iaModo(r.value, $('#pc-prov').value); renderAjustesPC(); });
  $('#pc-prov').onchange = async e => { await pacman.iaModo(null, e.target.value); toast('Listo: se usará ' + PROV[e.target.value]); renderAjustesPC(); };
}
$('#im-full').onclick = respaldoCompleto;

/* =================== EVALUACIÓN RÁPIDA (pestaña «Evaluación») =================== */
// mismo orden que tu ficha en papel
const ER_CAMPOS = [['fecha', 'Fecha', ''], ['est', 'Estatura', 'm'], ['peso', 'Peso', 'kg'], ['grasa', '% graso', '%'], ['_bmi', 'BMI', ''], ['cuello', 'Cuello', 'cm'], ['pecho', 'Pecho (normal/inspirado)', 'cm'], ['hombro', 'Hombro', 'cm'], ['cintura', 'Cintura', 'cm'], ['abdomen', 'Abdomen', 'cm'], ['gluteo', 'Glúteo', 'cm'], ['isquio', 'Isquiotibiales', 'cm'], ['cuadriceps', 'Cuádriceps', 'cm'], ['pantorrilla', 'Pantorrilla', 'cm'], ['biceps', 'Bíceps (normal/forzado)', 'cm'], ['antebrazo', 'Antebrazo', 'cm'], ['muneca', 'Muñeca', 'cm']];
const ER_MAS = [['peso2', 'Peso 2.º (casa)', 'kg'], ['musculo', 'Masa muscular', 'kg'], ['visceral', 'Grasa visceral', ''], ['pl_tri', 'Pliegue tríceps', 'mm'], ['pl_sub', 'Pliegue subescapular', 'mm'], ['pl_sup', 'Pliegue suprailíaco', 'mm'], ['pl_abd', 'Pliegue abdominal', 'mm'], ['pl_mus', 'Pliegue muslo', 'mm'], ['pl_pec', 'Pliegue pectoral', 'mm']];
let ER = { cid: '', v: {} };
const aNum = v => { const t = String(v ?? '').trim().replace(/\s/g, '').replace(',', '.'); return t === '' || isNaN(+t) ? null : +t; };
// fecha escrita rápido: 08/02/1987, 8-2-87, 08021987
function leerFechaTxt(t) {
  const d = String(t || '').replace(/\D/g, ''); let m = String(t || '').match(/^\s*(\d{1,2})\D+(\d{1,2})\D+(\d{2,4})\s*$/);
  if (!m && d.length === 8) m = [0, d.slice(0, 2), d.slice(2, 4), d.slice(4)];
  if (!m && d.length === 6) m = [0, d.slice(0, 2), d.slice(2, 4), d.slice(4)];
  if (!m) return null;
  let [, dd, mm, yy] = m; yy = +yy; if (yy < 100) yy += yy > (new Date().getFullYear() % 100) ? 1900 : 2000;
  if (+mm < 1 || +mm > 12 || +dd < 1 || +dd > 31) return null;
  if (yy < 1900 || yy > 2100 || +dd > new Date(yy, +mm, 0).getDate()) return null; // año de 3 cifras o 31/02: fecha imposible
  return `${yy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
}
const fechaTxt = iso => { const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}/${m[1]}` : ''; };
// mientras escribe: 08021987 → 08/02/1987
function mascaraFecha(inp) { const d = inp.value.replace(/\D/g, '').slice(0, 8); inp.value = d.length > 4 ? `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}` : d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; }
// pecho y bíceps se escriben juntos: «45/49» = normal / inspirado (o forzado)
const DOBLE = { pecho: 'pecho2', biceps: 'biceps2' };
const leerDoble = t => { const m = String(t ?? '').replace(/,/g, '.').match(/^\s*(\d+(?:\.\d+)?)?\s*(?:[\/\-\s]\s*(\d+(?:\.\d+)?))?\s*$/); return m ? [m[1] != null ? +m[1] : null, m[2] != null ? +m[2] : null] : [null, null]; };
const txtDoble = (a, b, d = 1) => a == null ? '' : fmt(a, d) + (b != null ? '/' + fmt(b, d) : '');
function erOpciones() {
  const q = C.norm($('#er-q').value);
  const cs = clientesActivos().filter(c => !q || C.norm(c.nombre).includes(q)).sort(porNombre);
  if (q && cs.length && !cs.some(c => c.id === ER.cid)) erCambiarCliente(cs[0].id, true);
  $('#er-cli').innerHTML = (ER.cid ? '' : '<option value="">— Elige una clienta —</option>') + cs.map(c => `<option value="${esc(c.id)}"${c.id === ER.cid ? ' selected' : ''}>${esc(c.nombre)}${saludDe(c).some(i => i.nivel !== 'antecedente') ? ' ⚠' : ''}</option>`).join('');
}
function erCambiarCliente(cid, sinOpciones) {
  if (cid !== ER.cid) { ERF = { fotos: {}, nombres: {} }; setTimeout(() => { pintarErFotos(); $('#er-ok').innerHTML = ''; }, 0); }
  ER = { cid, v: { fecha: C.hoy(), est: ultima(cid)?.est ?? '' } };
  if (!sinOpciones) erOpciones();
  renderEvalRapida(false, true);
}
function erFila([k, l, u], ant) {
  const prev = ant && ant[k] != null ? `antes ${fmt(ant[k], k === 'est' ? 2 : 1)}${u && u !== 'm' ? ' ' + u : ''}` : '';
  if (k === '_bmi') return `<label class="fr"><span>${l}:</span><output id="er-bmi">—</output><small></small><span class="ant" id="er-bmi-t"></span></label>`;
  if (k === 'fecha') return `<label class="fr"><span>${l}:</span><input type="date" data-er="fecha" value="${esc(ER.v.fecha || C.hoy())}" style="grid-column:span 2;text-align:left"><span class="ant">${ant ? 'última: ' + esc(fmtF(ant.fecha)) : 'primera evaluación'}</span></label>`;
  if (DOBLE[k]) {
    const k2 = DOBLE[k], pv = ant && ant[k] != null ? `antes ${txtDoble(ant[k], ant[k2])} cm` : '';
    return `<label class="fr"><span>${l.replace(/ \(.*/, '')}:</span><span class="dob" style="grid-column:span 2"><input type="text" inputmode="decimal" data-er="${k}" value="${esc(ER.v[k] ?? '')}" placeholder="normal" aria-label="${esc(l.replace(/ \(.*/, ''))} normal"><input type="text" inputmode="decimal" data-er="${k2}" value="${esc(ER.v[k2] ?? '')}" placeholder="${k === 'pecho' ? 'inspirado' : 'forzado'}" aria-label="${esc(l.replace(/ \(.*/, ''))} ${k === 'pecho' ? 'inspirado' : 'forzado'}"></span><span class="ant" data-ant="${k}">${esc(pv)}</span></label>`;
  }
  return `<label class="fr"><span>${l}:</span><input type="text" inputmode="decimal" data-er="${k}" value="${esc(ER.v[k] ?? '')}"><small>${u}</small><span class="ant" data-ant="${k}">${esc(prev)}</span></label>`;
}
function renderEvalRapida(full, form) {
  if (!ER.cid && CUR && S.clientes[CUR]) { ER = { cid: CUR, v: { fecha: C.hoy(), est: ultima(CUR)?.est ?? '' } }; form = true; }
  if (full || !$('#er-cli').options.length) erOpciones();
  const c = S.clientes[ER.cid], ant = c ? evalsDe(c.id).filter(e => e.fecha < (ER.v.fecha || C.hoy()) && e.id !== ER.eid).pop() : null;
  if (full || form || !$('#er-form').children.length) {
    $('#er-form').innerHTML = ER_CAMPOS.map(f => erFila(f, ant)).join('');
    $('#er-mas').innerHTML = ER_MAS.map(f => erFila(f, ant)).join('');
    $('#er-nota').value = ER.v.nota || '';
  }
  $$('#v-evaluacion input[data-er], #er-nota').forEach(i => i.disabled = !c);
  renderErFicha(); if (!$('#er-fotos').children.length) pintarErFotos();
  if (full || !$('#er-avisos').children.length) renderAvisos();
  try { pintarSugerencias(ER.cid, $('#er-sug')); } catch (e) {}
  if (full || !$('#saludo').children.length) renderSaludo();
  renderErEvs();
  erCalcular();
}
function erLeer() {
  const ev = { fecha: ER.v.fecha || C.hoy() };
  for (const [k] of [...ER_CAMPOS, ...ER_MAS]) if (k !== 'fecha' && k !== '_bmi') { const n = aNum(ER.v[k]); if (n != null) ev[k] = n; }
  for (const [k, k2] of Object.entries(DOBLE)) {
    if (/\//.test(String(ER.v[k] || ''))) { const [a, b] = leerDoble(ER.v[k]); if (a != null) ev[k] = a; if (b != null) ev[k2] = b; }
    else { const b = aNum(ER.v[k2]); if (b != null) ev[k2] = b; }
  }
  if (ev.est) ev.est = C.metros(ev.est);
  if (ER.v.nota) ev.nota = ER.v.nota;
  return ev;
}
/* ---- 📋 Evaluación: sus números, correcciones y «🎚 Su plan» (lo usan dietas, perillas, IA e informes) ---- */
let PLAN = { cid: '', v: null, guardado: null };
const PLAN_DEF = [
  ['factor', 'Actividad', '#0b7285', 1, 2, 0.1, v => `${(C.ACTIVIDAD.slice().reverse().find(a => a[0] <= v + 0.001) || C.ACTIVIDAD[0])[1].replace(/\s*\(.*\)/, '')} ×${String(v.toFixed(1)).replace('.', ',')}`],
  ['ajuste', 'Objetivo', '#f08c00', -25, 20, 5, v => v < 0 ? `Bajar grasa ${v} %` : v > 0 ? `Subir masa +${v} %` : 'Mantener (0 %)'],
  ['protKg', 'Proteína', '#e8590c', 1.2, 2.6, 0.1, (v, r) => `${String(v.toFixed(1)).replace('.', ',')} g por kg${r?.protG ? ` = ${fmt(r.protG, 0)} g` : ''}`],
  ['grasaKcal', 'Grasa', '#2b8a3e', 20, 35, 1, v => `${v} % de las calorías`]];
function planDe(c) { const r = C.calcular(c, {}); return { factor: +c.factor || 1.2, ajuste: c.ajuste != null && c.ajuste !== '' ? +c.ajuste : C.OBJETIVOS[r.objetivo][1], protKg: +c.protKg || 1.6, grasaKcal: +c.grasaKcal || 25 }; }
const objetivoDe = aj => aj < 0 ? 'bajar' : aj > 0 ? 'subir' : 'mantener';
// datos que no cuadran (para corregir antes de guardar)
function revisarMedidas(c, ev, r, ant) {
  const w = [];
  if (ev.grasa != null && r.grasaNavy != null && Math.abs(ev.grasa - r.grasaNavy) > 6) w.push(`El % graso medido (${fmt(ev.grasa)}) y el calculado por medidas (${fmt(r.grasaNavy)}) están lejos: revisa la medición o las medidas.`);
  if (ev.cintura && ev.abdomen && ev.cintura > ev.abdomen + 3) w.push(`La cintura (${fmt(ev.cintura)}) es mayor que el abdomen (${fmt(ev.abdomen)}): ¿están cambiadas?`);
  if (ev.pecho && ev.pecho2 && ev.pecho2 < ev.pecho) w.push('El pecho inspirado es menor que el normal: ¿están al revés?');
  if (ev.biceps && ev.biceps2 && ev.biceps2 < ev.biceps) w.push('El bíceps forzado es menor que el relajado: ¿están al revés?');
  if (ev.muneca && ev.antebrazo && ev.muneca >= ev.antebrazo) w.push('La muñeca es igual o mayor que el antebrazo: revisa esas dos.');
  if (r.bmi && (r.bmi < 14 || r.bmi > 50)) w.push(`El BMI sale ${fmt(r.bmi)}: revisa peso y estatura.`);
  if (ant) { const dias = Math.max(1, (new Date(ev.fecha) - new Date(ant.fecha)) / 864e5);
    if (ev.peso && ant.peso && Math.abs(ev.peso - ant.peso) > Math.max(4, dias / 7 * 1.5)) w.push(`El peso cambió ${fmt(ev.peso - ant.peso)} kg en ${Math.round(dias)} días: ¿está bien anotado?`);
    // una medida que salta mucho suele ser un error de tipeo (p. ej. 78 → 87)
    for (const [k, l] of [['cintura', 'cintura'], ['abdomen', 'abdomen'], ['gluteo', 'glúteo'], ['pecho', 'pecho'], ['cuadriceps', 'cuádriceps']]) { const a = +ev[k], b = +ant[k]; if (a > 0 && b > 0 && Math.abs(a - b) > Math.max(8, dias / 7 * 1.5)) w.push(`La medida de ${l} cambió ${fmt(a - b)} cm en ${Math.round(dias)} días (de ${fmt(b)} a ${fmt(a)}): ¿está bien anotada?`); }
    if (ev.est && ant.est && Math.abs(ev.est - ant.est) > 0.02) w.push(`La estatura cambió ${fmt((ev.est - ant.est) * 100, 0)} cm desde la evaluación anterior.`); }
  return w;
}
function ultimaDietaDe(cid) { return Object.values(S.dietas).filter(d => d.cid === cid).sort((a, b) => (b.fecha + (b.mod || '')).localeCompare(a.fecha + (a.mod || '')))[0]; }
// 🚦 avisos de «Su plan»: para no subir o bajar «como loco» (rangos ISSN / ACSM; nunca dosis ni fármacos)
const PLAN_ZONA = { factor: [1.2, 1.8], ajuste: [-20, 15], protKg: [1.6, 2.2], grasaKcal: [20, 35] };
function avisosPlan(c, ev, r, v) {
  const out = {}, peso = r.peso || 0, lab = (() => { try { const an = analisisDe(c.id).pop(); return an ? evaluarAnalisis(an).filas.filter(x => x.t !== 'v').map(x => x.k) : []; } catch (e) { return []; } })();
  const mujer = c.sexo !== 'H', defin = c.etapa === 'definicion' || c.etapa === 'peak', dias = +c.dias || 0;
  // proteína
  if (v.protKg < 1.2) out.protKg = ['a', 'Poca proteína para cuidar su músculo (lo recomendado para quien entrena es 1,6 a 2,2 g/kg).'];
  else if (lab.some(k => ['crea', 'tfg', 'urea', 'bun'].includes(k)) && v.protKg > 1.8) out.protKg = ['r', 'Su análisis tiene creatinina / riñón fuera de rango: revisa la cantidad de proteína con su médico antes de subirla.'];
  else if (v.protKg > 2.4 && !defin) out.protKg = ['a', 'Más de 2,4 g/kg casi no da más músculo y le quita espacio a los carbos que necesita para entrenar.'];
  else if (v.protKg > 3.1) out.protKg = ['a', 'Incluso en definición, más de 3,1 g/kg no suele aportar más.'];
  else out.protKg = ['v', defin ? 'En definición, 2,0 a 3,0 g/kg ayuda a no perder músculo.' : 'Dentro de lo recomendado.'];
  // objetivo
  if (r.get && r.bmr && r.get < r.bmr) out.ajuste = ['r', `Las calorías (${fmt(r.get, 0)}) quedan por debajo de su metabolismo basal (${fmt(r.bmr, 0)}): riesgo de perder músculo, cansancio${mujer ? ' y alteraciones del ciclo' : ''}.`];
  else if (v.ajuste < -20) out.ajuste = ['a', `Déficit fuerte: puede perder músculo y rendir menos${mujer ? '; en mujeres puede alterar el ciclo' : ''}. Mejor -10 a -20 %.`];
  else if (v.ajuste < 0 && r.tdee && peso) { const kgSem = (r.tdee - r.get) * 7 / 7700, pct = kgSem / peso * 100; out.ajuste = pct > 1 ? ['a', `Bajaría unos ${fmt(kgSem, 1)} kg por semana (${fmt(pct, 1)} % de su peso): muy rápido, lo ideal es 0,5 a 1 %.`] : ['v', `Bajaría unos ${fmt(kgSem, 1)} kg por semana: buen ritmo.`]; }
  else if (v.ajuste > 15) out.ajuste = ['a', 'Superávit grande: ganará más grasa de la necesaria. Para músculo basta +5 a +15 %.'];
  else out.ajuste = ['v', v.ajuste > 0 ? 'Superávit moderado: bien para ganar músculo con poca grasa.' : 'Mantener.'];
  // grasa
  const gkg = peso ? r.fatG / peso : null;
  if (v.grasaKcal < 20 || (gkg != null && gkg < 0.5)) out.grasaKcal = [gkg != null && gkg < 0.4 ? 'r' : 'a', `Grasa baja${gkg != null ? ` (${fmt(gkg, 1)} g/kg)` : ''}: puede afectar sus hormonas${mujer ? ' y su ciclo' : ''}. Mejor no bajar de 20 % ni de 0,5 g/kg.`];
  else if (v.grasaKcal > 35) out.grasaKcal = ['a', 'Mucha grasa: quedan pocos carbos para entrenar y recuperarse.'];
  else out.grasaKcal = ['v', 'Dentro de lo recomendado (20 a 35 %).'];
  // actividad
  const esperado = dias >= 6 ? [1.6, 2.0] : dias >= 4 ? [1.4, 1.8] : dias >= 2 ? [1.2, 1.6] : [1.0, 1.4];
  out.factor = dias && (v.factor > esperado[1] + 0.05 || v.factor < esperado[0] - 0.05) ? ['a', `Con ${dias} días de entreno lo normal es ×${String(esperado[0]).replace('.', ',')} a ×${String(esperado[1]).replace('.', ',')}. ¿Su trabajo es muy activo?`] : ['v', dias ? `Cuadra con sus ${dias} días de entreno.` : 'Anota sus días de entreno para revisar esto.'];
  // carbos que resultan
  const chkg = peso ? r.chG / peso : null;
  if (chkg != null && dias >= 3 && chkg < 3 && !defin) out.ch = ['a', `Quedan ${chkg.toFixed(1).replace('.', ',')} g/kg de carbos: poco para rendir y recuperarse si entrena ${dias} días (lo usual es 3 a 7 g/kg).`];
  return out;
}

function htmlPlan(c, ev) {
  if (PLAN.cid !== c.id || !PLAN.v) PLAN = { cid: c.id, v: planDe(c), guardado: null };
  const cc = { ...c, ...PLAN.v, objetivo: objetivoDe(PLAN.v.ajuste) }, r = C.calcular(cc, ev), base = planDe(c), cambio = Object.keys(base).some(k => Math.abs(base[k] - PLAN.v[k]) > 1e-6);
  const d = ultimaDietaDe(c.id), td = d ? totDia(d.dias?.[0]) : null, dif = td && r.get ? td.kcal - r.get : null;
  const pc = (x, lo, hi) => ((x - lo) / (hi - lo) * 100).toFixed(1), av = avisosPlan(c, ev, r, PLAN.v), ico = { v: '🟢', a: '🟡', r: '🔴' };
  const linea = k => av[k] ? `<div class="small" data-plav="${k}" style="margin:2px 40px 0;color:${av[k][0] === 'r' ? '#c92a2a' : av[k][0] === 'a' ? '#b35c00' : 'var(--mut)'}">${ico[av[k][0]]} ${esc(av[k][1])}</div>` : `<div data-plav="${k}"></div>`;
  return `<div class="per" style="margin-top:14px;padding:0"><b style="font-size:17px">🎚 Su plan</b><div class="mut small">Mueve y todo se recalcula. Esto lo usan sus dietas, las perillas, la IA y los informes.</div>
    ${PLAN_DEF.map(([k, l, col, lo, hi, paso, txt]) => `<div class="per-f"><div class="per-h"><span>${l}</span><b data-plt="${k}">${esc(txt(PLAN.v[k], r))}</b></div>
      <div class="per-r"><button class="per-pm" data-plst="${k}|-${paso}" aria-label="Bajar ${l}">−</button><div class="per-t" style="--c:${col}"><i class="plan-zona" style="left:${pc(PLAN_ZONA[k][0], lo, hi)}%;width:${pc(PLAN_ZONA[k][1], lo, hi) - pc(PLAN_ZONA[k][0], lo, hi)}%"></i><input type="range" min="${lo}" max="${hi}" step="${paso}" value="${PLAN.v[k]}" data-plan="${k}" aria-label="${l}" style="--p:${pc(PLAN.v[k], lo, hi)}%"></div><button class="per-pm" data-plst="${k}|${paso}" aria-label="Subir ${l}">+</button></div>${linea(k)}</div>`).join('')}
    ${av.ch ? `<div class="small" style="margin-top:6px;color:#b35c00">🟡 ${esc(av.ch[1])}</div>` : ''}
    <div id="pl-res" style="margin-top:12px;background:#0b5d63;color:#fff;border-radius:14px;padding:12px">${htmlNecesita(r)}</div>
    <div class="chips" style="margin-top:10px">${d ? `<span class="mini" style="border:1px solid var(--line);border-radius:14px;padding:4px 10px">🥗 Su dieta: ${fmt(td.kcal, 0)} kcal${dif != null && Math.abs(dif) > 60 ? ` (${dif > 0 ? 'sobran' : 'faltan'} ${fmt(Math.abs(dif), 0)})` : ' ✓'}</span>` : '<span class="mini mut">Aún no tiene dieta</span>'}</div>
    <div class="row" style="margin-top:10px"><button data-placc="undo" ${cambio ? '' : 'disabled'}>↩ Deshacer</button><button class="pri" data-placc="ok" style="background:#25a35a;border-color:#25a35a" ${cambio ? '' : 'disabled'}>✅ Guardar plan</button>${d ? `<button data-placc="dieta" data-did="${esc(d.id)}">🥗 Ajustar su dieta a este plan</button>` : ''}</div>
    ${PLAN.guardado ? `<p class="small" style="margin:8px 0 0">✅ Plan guardado. Ya lo usan sus dietas, las perillas, la IA y los informes${ultima(c.id) ? '' : ' (guarda también la evaluación)'}.</p>` : ''}</div>`;
}
function htmlNecesita(r) { return `🎯 <b>Necesita al día</b><div style="display:grid;grid-template-columns:repeat(4,1fr);text-align:center;gap:4px;margin-top:6px">${[[r.get, 'kcal'], [r.protG, 'proteína', ' g'], [r.chG, 'carbos', ' g'], [r.fatG, 'grasa', ' g']].map(([x, l, u]) => `<div><b style="font:800 18px Manrope,Inter,sans-serif;display:block">${x ? fmt(x, 0) + (u || '') : '—'}</b><small style="opacity:.85">${l}</small></div>`).join('')}</div>`; }
function htmlNumerosEval(c, ev, r, ant) {
  const k = (l, v, u) => `<div style="background:light-dark(#f2f8f5,#1d2a25);border-radius:12px;padding:8px;text-align:center"><small class="mut" style="display:block;font-size:11.5px">${l}</small><b style="font:800 18px Manrope,Inter,sans-serif">${v == null || v === '' || /NaN|Infinity/.test(v) ? '—' : v}</b>${u ? `<small class="mut"> ${u}</small>` : ''}</div>`;
  const w = revisarMedidas(c, ev, r, ant);
  return `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0 4px">${k('Peso', ev.peso != null ? fmt(ev.peso) : null, 'kg')}${k('% graso', r.grasa != null ? fmt(r.grasa) : null, '%')}${k('Masa magra', r.magra ? fmt(r.magra) : null, 'kg')}${k('Metab. basal', r.bmr ? fmt(r.bmr, 0) : null, 'kcal')}${k('Gasto (TDEE)', r.tdee ? fmt(r.tdee, 0) : null, 'kcal')}${k('Agua', r.agua ? fmt(r.agua, 1) : null, 'L')}</div>
    ${w.length ? `<div style="margin:8px 0;padding:8px 12px;border-radius:10px;background:light-dark(#fff4e6,#3a2a12);font-size:14px"><b>🔎 Revisa antes de guardar</b>${w.map(x => `<div style="margin-top:4px">⚠ ${esc(x)}</div>`).join('')}</div>` : ''}`;
}
function pintarPlanVivo(c) {
  const ev = erLeer(), cc = { ...c, ...PLAN.v, objetivo: objetivoDe(PLAN.v.ajuste) }, r = C.calcular(cc, ev);
  const res = $('#pl-res'); if (res) res.innerHTML = htmlNecesita(r);
  for (const [k, , , , , , txt] of PLAN_DEF) { const el = $(`[data-plt="${k}"]`); if (el) el.textContent = txt(PLAN.v[k], r); }
  const av = avisosPlan(c, ev, r, PLAN.v), ico = { v: '🟢', a: '🟡', r: '🔴' };
  for (const k of Object.keys(PLAN_ZONA)) { const el = $(`[data-plav="${k}"]`); if (el && av[k]) { el.className = 'small'; el.style.cssText = `margin:2px 40px 0;color:${av[k][0] === 'r' ? '#c92a2a' : av[k][0] === 'a' ? '#b35c00' : 'var(--mut)'}`; el.textContent = `${ico[av[k][0]]} ${av[k][1]}`; } }
}
$('#er-res').addEventListener('input', e => { const t = e.target.closest('[data-plan]'); if (!t) return; e.stopPropagation(); const c = S.clientes[ER.cid]; if (!c) return; PLAN.v[t.dataset.plan] = +t.value; t.style.setProperty('--p', ((t.value - t.min) / (t.max - t.min) * 100).toFixed(1) + '%'); pintarPlanVivo(c); });
$('#er-res').addEventListener('change', e => { if (e.target.closest('[data-plan]')) erCalcular(); });
$('#er-res').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const c = S.clientes[ER.cid]; if (!c) return;
  if (b.dataset.plst) { const [k, d] = b.dataset.plst.split('|'), def = PLAN_DEF.find(x => x[0] === k); PLAN.v[k] = Math.round(Math.min(def[4], Math.max(def[3], PLAN.v[k] + +d)) * 10) / 10; PLAN.guardado = null; return erCalcular(); }
  const a = b.dataset.placc;
  if (a === 'undo') { PLAN.v = planDe(c); PLAN.guardado = null; return erCalcular(); }
  if (a === 'ok') { { const ev = erLeer(), r = C.calcular({ ...c, ...PLAN.v, objetivo: objetivoDe(PLAN.v.ajuste) }, ev), rojos = Object.values(avisosPlan(c, ev, r, PLAN.v)).filter(x => x[0] === 'r');
      if (rojos.length && !(await confirmar('🔴 Hay riesgos en este plan', rojos.map(x => x[1]).join(' '), 'Guardar igual'))) return; }
    await put('clientes', { ...S.clientes[c.id], ...PLAN.v, objetivo: objetivoDe(PLAN.v.ajuste) }); PLAN.v = planDe(S.clientes[c.id]); PLAN.guardado = 1; toast('✅ Plan guardado: sus dietas, perillas, IA e informes ya lo usan', 4500); return erCalcular(); }
  if (a === 'dieta') { if (Object.keys(planDe(c)).some(k => Math.abs(planDe(c)[k] - PLAN.v[k]) > 1e-6)) await put('clientes', { ...S.clientes[c.id], ...PLAN.v, objetivo: objetivoDe(PLAN.v.ajuste) }); if (!ultima(c.id)) toast('Guarda primero la evaluación para que la dieta use estos números', 5000); ir('d-' + b.dataset.did); setTimeout(() => document.querySelector('#ed-perillas')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 600); }
});

function erCalcular() {
  const c = S.clientes[ER.cid];
  setTimeout(() => { try { pintarSugerencias(ER.cid, $('#er-sug')); } catch (e) {} }, 0);
  if (!c) { $('#er-res').innerHTML = '<p class="mut">Escribe el nombre arriba para buscarla. Si es nueva, toca «+ Clienta nueva».</p>'; return; }
  const ev = erLeer(), r = C.calcular(c, ev), ant = evalsDe(c.id).filter(e => e.fecha < ev.fecha).pop();
  $('#er-bmi').textContent = r.bmi ? fmt(r.bmi) : '—'; $('#er-bmi-t').textContent = C.bmiTexto(r.bmi);
  { const g = $('[data-ant="grasa"]'); if (g && ev.grasa == null && r.grasa != null && !ant?.grasa) g.textContent = `calculado: ${fmt(r.grasa)} %`; }
  for (const [k, , u] of [...ER_CAMPOS, ...ER_MAS]) {
    const el = $(`[data-ant="${k}"]`); if (!el || !ant || ant[k] == null) continue;
    const base = DOBLE[k] ? `antes ${txtDoble(ant[k], ant[DOBLE[k]])} cm` : `antes ${fmt(ant[k], k === 'est' ? 2 : 1)}${u && u !== 'm' ? ' ' + u : ''}`;
    if (ev[k] != null && k !== 'est') { const d = ev[k] - ant[k]; el.innerHTML = `${esc(base)} · <b class="${d > 0 ? 'delta-up' : d < 0 ? 'delta-dn' : ''}">${d > 0 ? '+' : ''}${fmt(d, 1)}</b>`; } else el.textContent = base;
  }
  const rp = C.calcular({ ...c, ...(PLAN.cid === c.id && PLAN.v ? { ...PLAN.v, objetivo: objetivoDe(PLAN.v.ajuste) } : {}) }, ev);
  $('#er-res').innerHTML = `<h3 style="font-size:20px">📋 ${esc(c.nombre)}${ev.fecha ? ' · ' + esc(fmtF(ev.fecha)) : ''}</h3><p class="small mut" style="margin:2px 0 4px">${r.edad != null ? r.edad + ' años · ' : ''}${c.sexo === 'H' ? 'Hombre' : 'Mujer'}${ev.est ? ' · ' + fmt(ev.est * 100, 1) + ' cm' : ''}${c.dias ? ' · ' + c.dias + ' días de entreno' : ''}</p>
    ${htmlNumerosEval(c, ev, rp, ant)}${htmlPlan(c, ev)}
    <details style="margin-top:12px"><summary class="small" style="cursor:pointer">Ver todos los cálculos</summary><table><tr><td>BMI</td><td class="n"><b>${fmt(r.bmi)}</b> <span class="mut small">${esc(C.bmiTexto(r.bmi))}</span></td></tr>
    <tr><td>% graso</td><td class="n"><b>${fmt(r.grasa)} %</b> <span class="mut small">${esc(r.fuenteGrasa)}</span></td></tr>
    <tr><td>Masa grasa / magra</td><td class="n">${fmt(r.masaGrasa)} / ${fmt(r.magra)} kg</td></tr>
    <tr><td>Peso meta (${fmt(r.metaGrasa)} % graso)</td><td class="n">${fmt(r.pesoMeta)} kg</td></tr>
    <tr><td>Metabolismo basal</td><td class="n">${fmt(r.bmr, 0)} kcal</td></tr>
    <tr><td>Calorías objetivo</td><td class="n"><b>${fmt(r.get, 0)} kcal</b></td></tr>
    ${r.grasaNavy != null && ev.grasa != null ? `<tr><td>% graso por perímetros</td><td class="n">${fmt(r.grasaNavy)} %</td></tr>` : ''}
    ${r.ice != null ? `<tr><td>Cintura / estatura</td><td class="n">${fmt(r.ice, 2)}</td></tr>` : ''}</table></details>
    ${ant ? `<p class="small mut" style="margin:8px 0 0">Comparado con el ${esc(fmtF(ant.fecha))}. Verde = bajó, rojo = subió.</p>` : ''}`;
}
$('#v-evaluacion').addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'er-q') { erOpciones(); return; }
  if (t.dataset.er) { ER.v[t.dataset.er] = t.value; erCalcular(); }
  if (t.id === 'er-nota') ER.v.nota = t.value;
});
$('#er-cli').onchange = e => erCambiarCliente(e.target.value);
$('#er-limpiar').onclick = () => { if (ER.cid) { ERF = { fotos: {}, nombres: {} }; erCambiarCliente(ER.cid); pintarErFotos(); $('#er-ok').innerHTML = ''; } };
function nuevaClientaRapida(alCrear, pre = {}) {
  let sexo = pre.sexo === 'H' ? 'H' : 'M', dias = +pre.dias || 0;
  const b = modal(`<h3>Clienta nueva</h3><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr))">
      <label>Nombre<input id="nc-nom" autocomplete="off"></label><label>Apellido<input id="nc-ape" autocomplete="off"></label>
      <label>Fecha de nacimiento<input id="nc-fn" inputmode="numeric" placeholder="08/02/1987"></label><label>Celular (opcional)<input id="nc-tel" inputmode="tel" placeholder="7xxxxxxx"></label></div>
    <div class="seg big" style="margin-top:12px" id="nc-sx"><button data-v="M" class="on">👩 Mujer</button><button data-v="H">👨 Varón</button></div>
    <p style="margin:12px 0 6px;font-weight:600">Días de entrenamiento</p><div class="seg big" id="nc-d">${[3, 4, 5, 6].map(d => `<button data-v="${d}">${d}</button>`).join('')}</div>
    <div class="row" style="margin-top:16px"><button class="pri big" id="m-ok">Crear y evaluar</button><button data-cerrar>Cancelar</button></div>`, true);
  if (pre.nom) b.querySelector('#nc-nom').value = pre.nom; if (pre.ape) b.querySelector('#nc-ape').value = pre.ape; if (pre.fn) b.querySelector('#nc-fn').value = pre.fn;
  if (sexo === 'H') $$('#nc-sx button', b).forEach(y => y.classList.toggle('on', y.dataset.v === 'H'));
  if (dias) $$('#nc-d button', b).forEach(y => y.classList.toggle('on', +y.dataset.v === dias));
  b.querySelector('#nc-fn').oninput = e => mascaraFecha(e.target);
  b.querySelector('#nc-sx').onclick = e => { const x = e.target.closest('[data-v]'); if (!x) return; sexo = x.dataset.v; $$('#nc-sx button', b).forEach(y => y.classList.toggle('on', y === x)); };
  b.querySelector('#nc-d').onclick = e => { const x = e.target.closest('[data-v]'); if (!x) return; dias = +x.dataset.v; $$('#nc-d button', b).forEach(y => y.classList.toggle('on', y === x)); };
  b.querySelector('#m-ok').onclick = () => {
    const nom = b.querySelector('#nc-nom').value.trim(), ape = b.querySelector('#nc-ape').value.trim(), ft = b.querySelector('#nc-fn').value.trim(), fn = leerFechaTxt(ft);
    if (!nom) return toast('Escribe el nombre');
    if (ft && (!fn || C.edadEn(fn) == null)) return toast(fn ? 'Revisa la fecha de nacimiento: no puede ser futura' : 'La fecha debe ser así: 08/02/1987');
    const c = { id: nid(), nom, ape, nombre: `${nom} ${ape}`.trim(), fnac: fn || '', tel: b.querySelector('#nc-tel').value.trim(), sexo, dias: dias || null, objetivo: 'bajar', ajuste: -15, factor: 1.2, protKg: 1.6, comidas: 5, grasaKcal: 25, formula: 'iom', creado: C.hoy() };
    put('clientes', c); cerrar(); alCrear(c);
  };
  setTimeout(() => b.querySelector('#nc-nom').focus(), 50);
}
$('#er-nuevo').onclick = () => nuevaClientaRapida(c => { $('#er-q').value = ''; erCambiarCliente(c.id); });
$('#er-guardar').onclick = () => guardarEvalRapida(false);
$('#er-enviar').onclick = () => guardarEvalRapida(true);
function erTexto(ev, c) {
  const L = ['EVALUACIÓN' + (c ? ' — ' + c.nombre : '')], r = c ? C.calcular(c, ev) : {};
  for (const [k, l, u] of ER_CAMPOS) {
    let v;
    if (k === 'fecha') v = fmtF(ev.fecha);
    else if (k === '_bmi') v = r.bmi ? fmt(r.bmi) : '';
    else if (k === 'grasa') v = ev.grasa != null ? fmt(ev.grasa) + ' %' : '';
    else if (k === 'peso') v = ev.peso != null ? fmt(ev.peso) + (ev.peso2 != null ? ' / ' + fmt(ev.peso2) : '') + ' kg' : '';
    else if (DOBLE[k]) v = ev[k] != null ? txtDoble(ev[k], ev[DOBLE[k]]) + ' cm' : '';
    else v = ev[k] != null ? fmt(ev[k], 2) + (u ? ' ' + u : '') : '';
    const an = c && k !== 'fecha' && k !== '_bmi' ? evalsDe(c.id).filter(e => e.fecha < ev.fecha).pop() : null;
    if (k !== 'fecha' && !v) continue;
    L.push(`${l.replace(/ \(.*/, '')}: ${v}${an && an[k] != null && ev[k] != null ? `  (antes ${DOBLE[k] ? txtDoble(an[k], an[DOBLE[k]]) : fmt(an[k], 2)})` : ''}`);
  }
  return L.join('\n');
}
$('#er-txt').onclick = async () => {
  const c = S.clientes[ER.cid]; if (!c) return toast('Primero elige un cliente');
  const t = erTexto(erLeer(), c);
  try { if (PC) await pacman.copiar(t); else await navigator.clipboard.writeText(t); toast('Copiado: pégalo en WhatsApp'); }
  catch (e) { modal(`<h3>Copia este texto</h3><textarea rows="18">${esc(t)}</textarea><button data-cerrar style="margin-top:10px">Cerrar</button>`); }
};
/* =================== ENVIAR POR WHATSAPP =================== */
function numeroWA(tel) {
  let d = String(tel || '').replace(/\D/g, '');
  if (!d) return '';
  d = d.replace(/^00/, '');
  if (d.length === 8) d = '591' + d;          // celular boliviano sin código de país
  if (d.length === 9 && d.startsWith('0')) d = '591' + d.slice(1);
  return d;
}
async function docAImagen(doc, escala) {
  const [p] = paginar(doc, true), cv = await aCanvas(p, escala); $('#render').innerHTML = '';
  return cv;
}
// arma la imagen, la copia y abre el chat del cliente
async function enviarWhatsApp(cli, doc, texto, nombreArchivo) {
  try { toast('Preparando la imagen…', 8000); await enviarCanvas(cli, await docAImagen(doc), texto, nombreArchivo); }
  catch (e) { toast('No se pudo preparar la imagen: ' + (e.message || e), 6000); }
}
async function enviarCanvas(cli, cv, texto, nombreArchivo) {
  try {
    const url = cv.toDataURL('image/png'), num = numeroWA(cli?.tel);
    if (!PC && navigator.canShare) {
      const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.9)), f = new File([blob], (nombreArchivo || 'Pacman').replace(/[^\w\s.-]/g, '') + '.jpg', { type: 'image/jpeg' });
      if (navigator.canShare({ files: [f] })) {
        try { await navigator.share({ files: [f], text: texto || '' }); return; } catch (e) { if (e.name === 'AbortError') return; }
      }
    }
    const wa = `https://wa.me/${num}?text=${encodeURIComponent(texto || '')}`;
    if (PC) {
      await pacman.copiarImagen(url);
      if (num) await pacman.abrirWhatsApp(num, texto || '');
      modal(`<h3>📤 Listo para enviar</h3><p>${num ? `Se abrió WhatsApp con el chat de <b>${esc(cli.nombre)}</b>.` : `<b>${esc(cli?.nombre || 'El cliente')}</b> no tiene celular guardado: abre su chat en WhatsApp.`}</p>
        <p style="font-size:18px">En el chat pega la imagen con <b>Ctrl + V</b> y envía.</p><img src="${url}" alt="" style="width:100%;max-height:50vh;object-fit:contain;border:1px solid var(--line);border-radius:8px">
        <div class="row" style="margin-top:12px"><button class="pri" data-cerrar>Entendido</button><button id="m-guardar">Guardar imagen en la PC</button></div>`, true)
        .querySelector('#m-guardar').onclick = async () => descargar(await (await fetch(url)).blob(), nombreArchivo + '.png');
    } else {
      const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
      await descargar(blob, nombreArchivo + '.png');
      modal(`<h3>📤 Enviar por WhatsApp</h3><p>La imagen se descargó. Abre el chat y adjúntala:</p>${num ? `<p><a class="pri" style="display:inline-block;padding:12px 18px;border-radius:10px;background:var(--pri);color:#fff;text-decoration:none" href="${esc(wa)}" target="_blank" rel="noopener">Abrir chat de ${esc(cli.nombre)}</a></p><p class="small mut">Número: +${esc(num)}</p>` : '<p class="mut">Este cliente no tiene celular guardado.</p>'}<button data-cerrar>Cerrar</button>`);
    }
  } catch (e) { toast('No se pudo preparar la imagen: ' + (e.message || e), 6000); }
}

// enviar un archivo (PDF o Word) por WhatsApp: en celular/tablet se comparte directo; en la PC se guarda y se abre el chat
async function enviarArchivo(cli, blob, nombre, texto) {
  const num = numeroWA(cli?.tel), f = new File([blob], nombre, { type: blob.type });
  if (!PC && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], text: texto || '' }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  await descargar(blob, nombre);
  if (PC && num) await pacman.abrirWhatsApp(num, texto || ''); else if (num) window.open(`https://wa.me/${num}?text=${encodeURIComponent(texto || '')}`, '_blank');
  modal(`<h3>📤 Listo para enviar</h3><p>Se guardó <b>${esc(nombre)}</b>${num ? ` y se abrió el chat de <b>${esc(cli.nombre)}</b>` : ''}.</p><p style="font-size:17px">En WhatsApp toca 📎 (o arrastra el archivo al chat) y elige <b>${esc(nombre)}</b>.</p><button class="pri" data-cerrar>Entendido</button>`);
}
const canvasAPdf = async cv => { await cargarLib(LIB.pdf); const w = 210, h = w * cv.height / cv.width, pdf = new jspdf.jsPDF({ unit: 'mm', format: [w, h], orientation: h > w ? 'p' : 'l' }); pdf.addImage(cv.toDataURL('image/jpeg', 0.93), 'JPEG', 0, 0, w, h); return pdf.output('blob'); };
// elegir cómo enviar: imagen o PDF, siempre directo a WhatsApp
// varias páginas: PDF libro, o todas las imágenes juntas
async function enviarVarias(cli, cvs, modo, texto, nombre) {
  if (modo === 'pdf') return enviarArchivo(cli, await pdfLibro(cvs), nombre + '.pdf', texto);
  const fs = []; for (let i = 0; i < cvs.length; i++) fs.push(new File([await new Promise(ok => cvs[i].toBlob(ok, 'image/jpeg', 0.92))], `${nombre} ${i + 1}.jpg`.replace(/[^\p{L}\p{N} ._-]/gu, ''), { type: 'image/jpeg' }));
  if (modo === 'img' && !PC && navigator.canShare?.({ files: fs })) { try { await navigator.share({ files: fs, text: texto || '' }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  for (const f of fs) await descargar(f, f.name);
  if (modo !== 'img') return toast(`⬇ Guardé ${fs.length} imágenes`);
  const num = numeroWA(cli?.tel); if (PC && num) await pacman.abrirWhatsApp(num, texto || ''); else if (num) window.open(`https://wa.me/${num}?text=${encodeURIComponent(texto || '')}`, '_blank');
  modal(`<h3>📤 Listo para enviar</h3><p>Se guardaron <b>${fs.length} imágenes</b>${num ? ` y se abrió el chat de <b>${esc(cli.nombre)}</b>` : ''}.</p><p style="font-size:17px">En WhatsApp toca 📎 y elige las ${fs.length} imágenes de <b>${esc(nombre)}</b>.</p><button class="pri" data-cerrar>Entendido</button>`);
}
function elegirEnvio(cli, titulo, hacer, texto, nombre) {
  const m = modal(`<h3>${titulo}</h3><p class="mut" style="margin-top:0">Para <b>${esc(cli?.nombre || '')}</b> · en alta calidad</p>
    <div style="display:grid;gap:10px"><button class="pri big" id="ee-img" style="background:#25a35a;border-color:#25a35a">📤 Enviar por WhatsApp como imagen</button><button class="big" id="ee-pdf">📄 Enviar por WhatsApp como PDF</button><button id="ee-guardar">⬇ Solo guardar la imagen</button><button data-cerrar>Cancelar</button></div>`);
  const ir2 = async modo => { cerrar(); toast('Preparando en alta calidad…', 9000); try { const r = await hacer(); if (!r || (Array.isArray(r) && !r.length)) return;
    if (Array.isArray(r) && r.length > 1) return enviarVarias(cli, r, modo, texto, nombre);
    const cv = Array.isArray(r) ? r[0] : r;
    if (modo === 'img') return enviarCanvas(cli, cv, texto, nombre);
    if (modo === 'pdf') return enviarArchivo(cli, await canvasAPdf(cv), nombre + '.pdf', texto);
    descargar(await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.93)), nombre + '.jpg'); } catch (e) { toast('No se pudo preparar: ' + (e.message || e), 6000); } };
  m.querySelector('#ee-img').onclick = () => ir2('img'); m.querySelector('#ee-pdf').onclick = () => ir2('pdf'); m.querySelector('#ee-guardar').onclick = () => ir2('g');
}

/* ---- Planilla de evaluación ELEGANTE (para enviar por WhatsApp) ---- */
const EV_ICO = (() => { const st = 'fill="none" stroke="#0d3b2a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"', S = b => `<svg viewBox="0 0 32 32" width="34" height="34"><g ${st}>${b}</g></svg>`;
  return { peso: S('<path d="M7 12h18l3 15H4z"/><circle cx="16" cy="9" r="3"/><path d="M16 17v5M13.5 19.5 16 17l2.5 2.5"/>'), grasa: '<b style="font:900 26px Manrope,Arial;color:#2b8a3e">%</b>', _bmi: S('<path d="M5 22a11 11 0 0 1 22 0"/><path d="M16 22l6-6"/><circle cx="16" cy="22" r="1.5"/>'), cuello: S('<circle cx="16" cy="10" r="5"/><path d="M12 15v3c-4 1-7 3-7 8M20 15v3c4 1 7 3 7 8"/>'),
    pecho: S('<path d="M4 12c4-4 8-4 12 0 4-4 8-4 12 0v10c-4 3-8 3-12 0-4 3-8 3-12 0z"/>'), hombro: S('<path d="M4 26c0-8 4-12 8-13 1 2 7 2 8 0 4 1 8 5 8 13"/>'), cintura: S('<ellipse cx="16" cy="12" rx="11" ry="4"/><path d="M5 12v7c0 2 5 4 11 4s11-2 11-4v-7"/><path d="M9 20v-2M13 21v-2M17 21v-2M21 21v-2"/>'),
    abdomen: S('<path d="M8 5v22M24 5v22M12 9h8M12 15h8M12 21h8M16 7v18"/>'), gluteo: S('<path d="M5 8c-2 10 2 16 8 16 2 0 3-2 3-5 0 3 1 5 3 5 6 0 10-6 8-16"/>'), isquio: S('<path d="M6 26c0-9 3-14 6-15h8c3 1 6 6 6 15"/><path d="M12 11c0 4 8 4 8 0"/>'),
    cuadriceps: S('<path d="M10 4c-3 8-2 16 2 24M20 4c3 8 2 16-2 24M14 8c-1 5 0 10 2 14"/>'), pantorrilla: S('<path d="M12 3c-3 8 0 12 0 18l-2 7M20 3c3 8 0 12 0 18l2 7"/>'), biceps: S('<path d="M5 25c0-6 3-9 8-9l2-6c1-3 6-3 7 0 3 0 6 4 5 9-1 4-5 6-11 6z"/>'), antebrazo: S('<path d="M4 24c3-1 6-4 9-8l4-6c1-2 4-2 5 0l4 8c1 3-1 6-4 6z"/>'),
    muneca: S('<path d="M8 28V14c0-2 3-2 3 0v-6c0-2 3-2 3 0v-1c0-2 3-2 3 0v2c0-2 3-2 3 0v10c0 5-3 9-8 9z"/>'), est: S('<path d="M16 3v26M11 8l5-5 5 5M11 24l5 5 5-5"/>'), musculo: S('<path d="M5 25c0-6 3-9 8-9l2-6c1-3 6-3 7 0 3 0 6 4 5 9-1 4-5 6-11 6z"/>'), visceral: S('<circle cx="16" cy="16" r="10"/><path d="M12 16h8M16 12v8"/>') };
})();
function htmlEvalElegante(c, ev) {
  const ant = evalsDe(c.id).filter(e => e.fecha < ev.fecha).pop(), r = C.calcular(c, ev), ra = ant ? C.calcular(c, ant) : null, P = cfg();
  const campos = [...ER_CAMPOS, ...ER_MAS].filter(([k]) => !['fecha', 'est', 'peso2'].includes(k));
  const filas = campos.map(([k, l, u]) => {
    const v = k === '_bmi' ? r.bmi : k === 'grasa' ? (ev.grasa ?? r.grasa) : ev[k]; if (v == null) return '';
    const p = k === '_bmi' ? ra?.bmi : k === 'grasa' ? (ant?.grasa ?? ra?.grasa) : ant?.[k], d = p != null ? v - p : null, dec = k === '_bmi' ? 1 : 1;
    const hoy = DOBLE[k] ? txtDoble(v, ev[DOBLE[k]], dec) : fmt(v, dec), antes = p == null ? '—' : DOBLE[k] ? txtDoble(p, ant[DOBLE[k]], dec) : fmt(p, dec);
    const bien = d != null && Math.abs(d) >= 0.05 && (k === 'musculo' ? d > 0 : bienCambio(c, k, d));
    const col = d == null || Math.abs(d) < 0.05 ? '#5b6670' : bien === true ? '#2b8a3e' : bien === false ? '#e03131' : '#1971c2';
    const un = k === '_bmi' || k === 'visceral' ? '' : k === 'grasa' ? ' %' : ' ' + (u || '');
    return `<tr><td class="ic">${EV_ICO[k] || ''}</td><td class="nm">${esc(l.replace(/ \(.*/, ''))}${k === '_bmi' ? ' <small>(Índice de Masa Corporal)</small>' : ''}</td><td class="an">${antes}${p != null ? un : ''}</td><td class="hoy">${hoy}${un}</td><td class="cb" style="color:${col}">${d == null ? '—' : `${d > 0 ? '+' : ''}${fmt(d, 1)}${bien === true ? ' ✅' : ''}`}</td></tr>`;
  }).join('');
  const f = n => window.FLU?.[n] ? `<img src="${window.FLU[n]}" alt="" style="position:absolute;${''}">` : '';
  return `<style>.ev-pg{width:1080px;background:#f4f8f6;font-family:Inter,Arial,sans-serif;color:#14231c;position:relative;overflow:hidden;padding-bottom:40px}
.ev-hd{position:relative;height:330px;background:radial-gradient(circle at 78% 30%,#2f7d72 0,#145a52 40%,#0b3d36 100%);overflow:hidden}
.ev-hd:before{content:"";position:absolute;left:-260px;top:-250px;width:560px;height:340px;border-radius:50%;border-bottom:7px solid #e6c46a;transform:rotate(-12deg)}
.ev-hd:after{content:"";position:absolute;left:0;right:0;bottom:0;height:190px;background:linear-gradient(180deg,rgba(244,248,246,0) 0%,rgba(244,248,246,.55) 55%,#f4f8f6 100%)}
.ev-lg{position:absolute;left:120px;top:20px;display:flex;align-items:center;gap:16px;color:#fff;font:800 25px Manrope,Arial}.ev-lg img{width:72px;height:72px;border-radius:50%;background:#fff;padding:6px;box-shadow:0 4px 10px rgba(0,0,0,.25)}.ev-lg span{border-left:2px solid #fff;padding-left:16px}.ev-lg i{font-weight:500}
.ev-t{position:absolute;left:120px;top:92px;color:#fff;font:italic 900 84px/1 Manrope,Arial;text-shadow:0 4px 12px rgba(0,0,0,.25)}.ev-t:after{content:"";display:block;width:360px;height:8px;margin-top:6px;border-radius:50%;background:linear-gradient(90deg,#9be15d,#43a047)}
.ev-cl{position:absolute;left:52px;top:190px;z-index:2;display:flex;align-items:center;background:#fff;border-radius:22px;padding:18px 34px;box-shadow:0 8px 20px rgba(0,0,0,.18);gap:26px}
.ev-cl .b{display:flex;gap:16px;align-items:center}.ev-cl small{display:block;font-size:17px;color:#5b6670}.ev-cl b{font:800 34px Manrope,Arial;color:#0d3b2a}.ev-cl .sep{width:2px;height:58px;background:#dbe4df}
.ev-dec{position:absolute;right:40px;top:20px;width:330px;height:270px;z-index:1}.ev-dec img{position:absolute;filter:drop-shadow(0 10px 14px rgba(0,0,0,.35))}
.ev-tb{position:relative;z-index:2;margin:-6px 36px 0;background:#fff;border-radius:26px;padding:22px 22px 18px;box-shadow:0 10px 28px rgba(0,0,0,.12)}
.ev-tb table{width:100%;border-collapse:separate;border-spacing:0}.ev-tb th{background:linear-gradient(180deg,#145a52,#0b3d36);color:#fff;font:800 25px Manrope,Arial;padding:14px 10px;text-align:center}
.ev-tb th:first-child{border-radius:16px 0 0 16px;text-align:left;padding-left:44px}.ev-tb th:last-child{border-radius:0 16px 16px 0}.ev-tb th.hoy{background:linear-gradient(180deg,#e6c46a,#b8902f)}
.ev-tb td{padding:7px 10px;font-size:22px;border-bottom:4px solid #fff}.ev-tb tr:nth-child(odd) td{background:#eef3f0}.ev-tb td.ic{width:48px;text-align:center}.ev-tb td.nm{font-weight:800;font-size:22px}.ev-tb td.nm small{font-weight:500;font-size:16px}
.ev-tb td.hoy{text-align:center;font-weight:800;background:#eef6dd!important;width:210px}.ev-tb tr:nth-child(odd) td.hoy{background:#e6f0d0!important}.ev-tb td.an{text-align:center;width:180px;color:#5b6670}.ev-tb td.cb{text-align:center;width:170px;font-weight:800;border-left:2px solid #e3e9e5}
.ev-sw{position:absolute;right:-60px;bottom:-30px;width:520px;height:160px;border-radius:50%;border-top:7px solid #e6c46a;transform:rotate(-14deg);background:linear-gradient(180deg,rgba(20,90,82,.0),rgba(20,90,82,.9) 60%)}
.ev-ft{position:relative;z-index:2;margin:16px 40px 0;display:flex;justify-content:space-between;font-size:15px;color:#5b6670}</style>
<div class="ev-pg"><div class="ev-hd"><div class="ev-lg"><img src="icono.png" alt=""><span>Pacman <i>– Nutrición y Deporte</i></span></div><div class="ev-t">Evaluación</div>
  <div class="ev-dec">${window.FLU ? `<img src="${window.FLU['cup-with-straw']}" style="right:10px;top:10px;width:150px"><img src="${window.FLU['person-lifting-weights']}" style="left:0;top:40px;width:120px;opacity:.85"><img src="${window.FLU['green-apple']}" style="left:90px;top:110px;width:150px"><img src="${window.FLU['straight-ruler']}" style="right:40px;top:170px;width:110px;transform:rotate(-20deg)">` : ''}</div></div>
  <div class="ev-cl"><div class="b">${EV_ICO.cuello.replace(/width="34" height="34"/, 'width="54" height="54"').replace(/#0d3b2a/, '#2b8a3e')}<div><small>Cliente</small><b>${esc(c.nombre)}</b></div></div><div class="sep"></div><div class="b"><svg viewBox="0 0 32 32" width="54" height="54"><g fill="none" stroke="#0d3b2a" stroke-width="2.2"><rect x="4" y="7" width="24" height="21" rx="3"/><path d="M4 13h24M10 4v6M22 4v6"/><path d="M9 18h2M15 18h2M21 18h2M9 23h2M15 23h2"/></g></svg><div><small>Fecha de evaluación</small><b>${esc(fmtF(ev.fecha))}</b></div></div></div>
  <div class="ev-tb"><table><tr><th colspan="2">Medida</th><th>${ant ? 'Antes<br><small style="font-weight:500;font-size:15px">' + esc(fmtF(ant.fecha)) + '</small>' : 'Antes'}</th><th class="hoy">Hoy</th><th>Cambio</th></tr>${filas}</table></div>
  <div class="ev-ft"><span>${esc(P.nombre || 'Pacman')}${P.tel ? ' · WhatsApp ' + esc(P.tel) : ''}${P.red ? ' · ' + esc(P.red) : ''}</span><b style="color:#0d3b2a">PACMAN FITNESS</b></div>
  <div class="ev-sw"></div></div>`;
}
// tu planilla exacta (plantilla-eval.jpg) con los datos de la clienta encima
const PL_FILAS = [['peso', 453, 'kg'], ['grasa', 500, '%'], ['_bmi', 545, ''], ['cuello', 589, 'cm'], ['pecho', 631, 'cm'], ['hombro', 672, 'cm'], ['cintura', 714, 'cm'], ['abdomen', 755, 'cm'], ['gluteo', 796, 'cm'], ['isquio', 837, 'cm'], ['cuadriceps', 879, 'cm'], ['pantorrilla', 921, 'cm'], ['biceps', 964, 'cm'], ['antebrazo', 1010, 'cm'], ['muneca', 1055, 'cm']];
async function planillaEvaluacion(c, ev) {
  const im = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = 'plantilla-eval.jpg'; });
  await document.fonts?.ready;
  const E = 2, PIE = 340, cv = document.createElement('canvas'); cv.width = im.width * E; cv.height = (im.height + PIE) * E; const x = cv.getContext('2d'); x.scale(E, E); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0);
  // columnas en orden: Antes (izquierda) y Hoy (derecha, dorada): se intercambian las franjas de la plantilla
  x.drawImage(im, 815, 360, 212, 756, 550, 360, 212, 756); x.drawImage(im, 550, 360, 265, 756, 762, 360, 265, 756);
  const color = (px, py) => { const d = x.getImageData(px * E, py * E, 1, 1).data; return `rgb(${d[0]},${d[1]},${d[2]})`; };
  const tapa = (x0, y0, x1, y1, cx, cy) => { const g = x.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, color(x0 - 3, cy)); g.addColorStop(1, color(Math.min(x1 + 3, im.width - 1), cy)); x.fillStyle = g; x.fillRect(x0, y0, x1 - x0, y1 - y0); };
  const texto = (t, px, py, f, col, al = 'center') => { x.font = f; x.fillStyle = col; x.textAlign = al; x.textBaseline = 'middle'; x.fillText(t, px, py); };
  // nombre y fecha
  tapa(182, 271, 470, 314, 440, 296); texto(c.nombre.length > 18 ? c.nombre.slice(0, 18) + '…' : c.nombre, 184, 289, `800 ${c.nombre.length > 14 ? 32 : 38}px Manrope, Inter, Arial`, '#1e3a33', 'left');
  tapa(598, 272, 812, 314, 596, 300); texto(fmtF(ev.fecha), 600, 290, '800 34px Manrope, Inter, Arial', '#1e3a33', 'left');
  const ant = evalsDe(c.id).filter(e => e.fecha < ev.fecha).pop(), r = C.calcular(c, ev), ra = ant ? C.calcular(c, ant) : null;
  const cuenta = { ok: [], mal: [], neu: 0 };
  for (const [k, y, u] of PL_FILAS) {
    const v = k === '_bmi' ? r.bmi : k === 'grasa' ? (ev.grasa ?? r.grasa) : ev[k], p = k === '_bmi' ? ra?.bmi : k === 'grasa' ? (ant?.grasa ?? ra?.grasa) : ant?.[k];
    const un = u === '%' ? ' %' : u ? ' ' + u : '', d = v != null && p != null ? v - p : null;
    const hoy = v == null ? '—' : (DOBLE[k] ? txtDoble(v, ev[DOBLE[k]]) : fmt(v, 1)) + (v == null ? '' : un);
    const antes = p == null ? '—' : (DOBLE[k] ? txtDoble(p, ant[DOBLE[k]]) : fmt(p, 1)) + un;
    const bien = d != null && Math.abs(d) >= 0.05 && bienCambio(c, k, d);
    const col = d == null || Math.abs(d) < 0.05 ? '#1e2a24' : bien === true ? '#2b8a3e' : bien === false ? '#e03131' : '#1971c2';
    tapa(778, y - 17, 1018, y + 17, 772, y); texto(hoy, 896, y + 1, '800 25px Inter, Arial', '#1e2a24');
    tapa(561, y - 17, 757, y + 17, 555, y); texto(antes, 659, y + 1, `${p == null ? '500' : '600'} 24px Inter, Arial`, p == null ? '#1e2a24' : '#5b6670');
    tapa(1042, y - 17, 1222, y + 17, 1040, y); texto(d == null ? '—' : `${d > 0 ? '+' : ''}${fmt(d, 1)}${bien === true ? ' ✓' : ''}`, 1133, y + 1, `${d == null ? '500' : '800'} 24px Inter, Arial`, col);
    if (d != null && k !== '_bmi' && Math.abs(d) >= 0.05) { const nm = { peso: 'peso', grasa: '% graso', isquio: 'isquiotibiales', cuadriceps: 'cuádriceps', gluteo: 'glúteo', biceps: 'bíceps', muneca: 'muñeca' }[k] || k; if (bien === true) cuenta.ok.push(nm); else if (bien === false) cuenta.mal.push(nm); else cuenta.neu++; }
  }
  // pie: ¿mejoró o empeoró frente a la evaluación anterior? + frase de ánimo (nunca la misma)
  const W = im.width, y0 = im.height, g = x.createLinearGradient(0, y0, 0, y0 + PIE); g.addColorStop(0, '#0d3f2b'); g.addColorStop(1, '#072519'); x.fillStyle = g; x.fillRect(0, y0, W, PIE);
  x.fillStyle = '#d8b45a'; x.fillRect(0, y0, W, 5);
  const linea = (t, py, f, c2, max = 2) => { x.font = f; const pal = String(t).split(' '), ls = []; let l = ''; for (const w of pal) { const tt = l ? l + ' ' + w : w; if (x.measureText(tt).width > W - 120 && l) { ls.push(l); l = w; } else l = tt; } if (l) ls.push(l); if (ls.length > max) { ls.length = max; ls[max - 1] += '…'; } ls.forEach((q, i) => texto(q, W / 2, py + i * 36, f, c2)); return ls.length; };
  let yy = y0 + 48;
  if (!ant) { linea('Primera evaluación: este es tu punto de partida. ¡Desde aquí medimos cada avance!', yy, '800 30px Manrope, Inter, Arial', '#ffffff'); yy += 50; }
  else {
    const nOk = cuenta.ok.length, nMal = cuenta.mal.length, dd = diasEntre(ant.fecha, ev.fecha);
    const tit = nOk && nOk >= nMal ? `✓ ¡Mejoraste en ${nOk} medida${nOk > 1 ? 's' : ''}!` : nOk ? `Mejoraste en ${nOk} medida${nOk > 1 ? 's' : ''} y ${nMal} por mejorar` : nMal ? `${nMal} medida${nMal > 1 ? 's' : ''} por mejorar: lo ajustamos juntos` : 'Mantuviste tus medidas: ¡a seguir sumando!';
    texto(tit, W / 2, yy, '900 36px Manrope, Inter, Arial', nOk && nOk >= nMal ? '#8ce99a' : '#ffd43b'); yy += 46;
    texto(`Comparado con tu evaluación del ${fmtF(ant.fecha)} (${dd} día${dd === 1 ? '' : 's'} antes)`, W / 2, yy, '600 22px Inter, Arial', '#cfe3d8'); yy += 40;
    if (nOk) yy += 38 * linea('Mejoró: ' + cuenta.ok.join(', '), yy, `700 ${cuenta.ok.length > 6 ? 21 : 24}px Inter, Arial`, '#b2f2bb', 1);
    if (nMal) yy += 38 * linea('Por mejorar: ' + cuenta.mal.join(', '), yy, `700 ${cuenta.mal.length > 6 ? 21 : 24}px Inter, Arial`, '#ffc9c9', 1);
  }
  texto('Verde: mejoró  ·  Rojo: por mejorar  ·  Azul: cambio normal', W / 2, yy + 4, '600 18px Inter, Arial', '#a9c7b8');
  linea('«' + fraseNueva() + '»', yy + 50, 'italic 800 25px Montserrat, Manrope, Arial', '#e9c463');
  return cv;
}
async function imagenEvaluacion(c, ev) {
  try { return await planillaEvaluacion(c, ev); } catch (e) { console.warn('planilla', e); }
  const r = $('#render'); r.innerHTML = htmlEvalElegante(c, ev); const cv = await aCanvas(r.querySelector('.ev-pg'), 2); r.innerHTML = ''; return cv;
}
const limpioNom = t => String(t).replace(/[^\p{L}\p{N} ._-]/gu, '');
const enviarEvalHoy = (c, ev, fecha) => elegirEnvio(c, '📊 Hoy con la anterior', () => imagenEvaluacion(c, ev || { fecha }), `Hola ${separarNombre(c)[0]}, aquí tienes tu evaluación del ${fmtF(fecha)} 💪`, limpioNom(`Evaluacion ${c.nombre} ${fecha}`));
const btnEnv = (id, ico, tit, sub, col, off) => `<button class="big" id="${id}" ${off ? 'disabled' : ''} style="text-align:left;display:flex;gap:12px;align-items:center;${col && !off ? `background:${col};border-color:${col};color:#fff` : ''}${off ? 'opacity:.5' : ''}"><span style="font-size:30px">${ico}</span><span><b style="display:block;font-size:18px">${tit}</b><small style="display:block;font-weight:500;font-size:14px;color:${col && !off ? '#ffffffe6' : '#5b6670'}">${sub}</small></span></button>`;
// 📊 enviar evaluación: hoy con la anterior · hoy con las últimas 4 · hoy con todas
function enviarEvaluacion(c, ev, fecha) {
  fecha = fecha || ev?.fecha || C.hoy();
  const evs = evalsDe(c.id).filter(e => e.fecha && e.fecha <= fecha), n = evs.length, ant = evs.filter(e => e.fecha < fecha).pop();
  const m = modal(`<h3>📊 Enviar evaluación</h3><p class="mut" style="margin-top:0">Para <b>${esc(c.nombre)}</b> · evaluación del <b>${esc(fmtF(fecha))}</b> · ${n} evaluaci${n === 1 ? 'ón' : 'ones'} hasta hoy</p>
    <div style="display:grid;gap:10px">
      ${btnEnv('ev-e1', '📊', 'Hoy con la anterior', ant ? `Compara con el ${esc(fmtF(ant.fecha))}: qué mejoró y qué falta` : 'Primera evaluación: su punto de partida', '#25a35a')}
      ${btnEnv('ev-e4', '📋', `Hoy con las últimas ${n >= 2 && n < 4 ? n : 4}`, n >= 2 ? 'Tabla de sus últimas evaluaciones seguidas, con gráficos (1 página)' : 'Necesita al menos 2 evaluaciones', '#0b7285', n < 2)}
      ${btnEnv('ev-et', '📅', `Hoy con todas (${n})`, n >= 2 ? `Registro total desde el ${esc(fmtF(evs[0].fecha))}${n > 6 ? ' (de 6 en 6 fechas por página)' : ''}` : 'Necesita al menos 2 evaluaciones', '#7048e8', n < 2)}
      <button data-cerrar>Cancelar</button></div>`);
  const nm = separarNombre(c)[0];
  m.querySelector('#ev-e1').onclick = () => { cerrar(); enviarEvalHoy(c, ev, fecha); };
  m.querySelector('#ev-e4').onclick = () => { cerrar(); elegirEnvio(c, '📋 Hoy con sus últimas evaluaciones', () => imagenRegistro(c.id, 4, fecha), `Hola ${nm}, aquí tienes el registro de tus últimas evaluaciones 📋💪`, limpioNom(`Registro ${c.nombre} ${fecha}`)); };
  m.querySelector('#ev-et').onclick = () => { cerrar(); elegirEnvio(c, `📅 Registro total (${n} evaluaciones)`, () => paginasRegistroTotal(c.id, fecha), `Hola ${nm}, aquí tienes el registro de todas tus evaluaciones 📅💪`, limpioNom(`Registro total ${c.nombre} ${fecha}`)); };
}
// 📋 registro de TODAS las evaluaciones hasta esa fecha: 6 fechas por página, el resumen y los gráficos al final
async function paginasRegistroTotal(cid, hasta) {
  await cargarLib(LIB.h2c); const o = await datosInforme(cid, false, { todas: true, hasta }), box = $('#render'), out = [];
  const N = 6, partes = []; for (let i = 0; i < o.fechas.length; i += N) partes.push(i);
  if (partes.length > 1 && o.fechas.length - partes[partes.length - 1] < 3) { /* la última página con al menos 3 fechas */ partes[partes.length - 1] = Math.max(partes[partes.length - 2] + 1, o.fechas.length - 3); }
  for (let k = 0; k < partes.length; k++) {
    const i = partes[k], j = k + 1 < partes.length ? partes[k + 1] : o.fechas.length, ult = k === partes.length - 1;
    const ok = { ...o, fechas: o.fechas.slice(i, j), tabla: o.tabla.map(r => ({ ...r, v: r.v.slice(i, j) })), titSec: `TODAS TUS EVALUACIONES (${o.n})${partes.length > 1 ? ` · PÁGINA ${k + 1} DE ${partes.length}` : ''}`, soloTabla: !ult };
    box.innerHTML = DISENOS.registroEvals(ok)[0]; await Promise.all([...box.querySelectorAll('img')].map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; })));
    out.push(await aCanvas(box.querySelector('.ip'), 2));
  }
  box.innerHTML = ''; return out;
}
// ---- fotos por fecha (varias sesiones del mismo día se juntan; las fotos nuevas sin guardar también cuentan)
function fotosPorFecha(cid, hasta, extra) {
  const mapa = new Map();
  for (const s of sesionesDe(cid).slice().reverse()) { if (!s.fecha || (hasta && s.fecha > hasta)) continue; for (const [p] of POSES) if (s.fotos?.[p]) { const d = mapa.get(s.fecha) || { fecha: s.fecha, fotos: {} }; d.fotos[p] = { ...s.fotos[p], nom: nomPose(s, p) }; mapa.set(s.fecha, d); } }
  if (extra && Object.keys(extra.fotos || {}).length) { const d = mapa.get(extra.fecha) || { fecha: extra.fecha, fotos: {} }; for (const [p, f] of Object.entries(extra.fotos)) if (f?.data) d.fotos[p] = { data: f.data, nom: POSES.find(x => x[0] === p)?.[1] || p }; mapa.set(extra.fecha, d); }
  return [...mapa.values()].sort((a, b) => a.fecha < b.fecha ? -1 : 1);
}
const srcFotoF = async f => f ? (f.data || (f.id && await getFoto(f.id)) || f.thumb || null) : null;
// grilla de comparación: un bloque por pose, una columna por fecha (la más nueva con borde dorado)
async function collageGrilla(c, titulo, sub, bloques, cols) {
  await document.fonts?.ready;
  const celdas = bloques.flatMap(b => b.celdas), imgs = await Promise.all(celdas.map(async x => { const src = x ? await srcFotoF(x.f) : null; if (!src) return null; return await new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = src; }); }));
  const ESC = 1.6, W = 1080, pad = 18, head = 176, band = 58, lab = 62, pie = 70, cw = (W - pad * (cols + 1)) / cols, ch = Math.round(cw * 4 / 3);
  const H = head + bloques.reduce((t, b) => t + band + Math.ceil(b.celdas.length / cols) * (ch + lab + pad), 0) + pie;
  const cv = document.createElement('canvas'); cv.width = W * ESC; cv.height = H * ESC; const x = cv.getContext('2d'); x.scale(ESC, ESC); x.imageSmoothingQuality = 'high';
  const txt = (t, px, py, f, col, al = 'center', max = 0) => { x.font = f; if (max) { let sz = +f.match(/(\d+)px/)[1]; while (x.measureText(t).width > max && sz > 12) { sz--; x.font = f.replace(/\d+px/, sz + 'px'); } } x.fillStyle = col; x.textAlign = al; x.textBaseline = 'middle'; x.fillText(t, px, py); };
  x.fillStyle = '#f4f8f6'; x.fillRect(0, 0, W, H);
  const g = x.createLinearGradient(0, 0, W, head); g.addColorStop(0, '#0d3f2b'); g.addColorStop(1, '#145a52'); x.fillStyle = g; x.fillRect(0, 0, W, head); x.fillStyle = '#d8b45a'; x.fillRect(0, head - 6, W, 6);
  txt('PACMAN · NUTRICIÓN Y DEPORTE', pad + 8, 34, '800 18px Manrope, Inter, Arial', '#d8b45a', 'left');
  txt(titulo, pad + 8, 82, 'italic 900 46px Montserrat, Manrope, Arial', '#ffffff', 'left', W - 2 * pad);
  txt(c.nombre + (sub ? '  ·  ' + sub : ''), pad + 8, 134, '600 24px Inter, Arial', '#cfe3d8', 'left', W - 2 * pad);
  let y = head, k = 0;
  for (const b of bloques) {
    txt(b.t, pad + 6, y + band / 2 + 4, '900 28px Manrope, Inter, Arial', '#0d3f2b', 'left'); x.fillStyle = '#d8b45a'; x.fillRect(pad + 6, y + band - 8, 60, 4); y += band;
    b.celdas.forEach((ce, i) => {
      const cx = pad + (i % cols) * (cw + pad), cy = y + Math.floor(i / cols) * (ch + lab + pad), im = imgs[k++];
      x.save(); x.beginPath(); x.roundRect ? x.roundRect(cx, cy, cw, ch, 14) : x.rect(cx, cy, cw, ch); x.fillStyle = '#dfe6e3'; x.fill(); x.clip();
      if (im) { const r = Math.max(cw / im.width, ch / im.height), w = im.width * r, h = im.height * r; x.drawImage(im, cx + (cw - w) / 2, cy + (ch - h) / 2, w, h); }
      else txt('Sin foto', cx + cw / 2, cy + ch / 2, '600 22px Inter, Arial', '#7a8a8c');
      x.restore();
      if (ce?.hoy) { x.strokeStyle = '#d8b45a'; x.lineWidth = 6; x.beginPath(); x.roundRect ? x.roundRect(cx + 3, cy + 3, cw - 6, ch - 6, 12) : x.rect(cx + 3, cy + 3, cw - 6, ch - 6); x.stroke(); x.fillStyle = '#d8b45a'; x.fillRect(cx + cw / 2 - 40, cy + ch - 36, 80, 30); txt('HOY', cx + cw / 2, cy + ch - 21, '900 18px Manrope, Arial', '#0d3f2b'); }
      txt(ce ? ce.f1 : '', cx + cw / 2, cy + ch + 22, '800 22px Inter, Arial', '#14231c', 'center', cw - 6);
      if (ce?.f2) txt(ce.f2, cx + cw / 2, cy + ch + 48, '600 18px Inter, Arial', '#5b6670', 'center', cw - 6);
    });
    y += Math.ceil(b.celdas.length / cols) * (ch + lab + pad);
  }
  const P = cfg(); txt(`${P.nombre || 'Pacman'}${P.tel ? ' · WhatsApp ' + P.tel : ''}`, W / 2, H - 44, '600 18px Inter, Arial', '#5b6670');
  txt('CONSTANCIA • DISCIPLINA • RESULTADOS', W / 2, H - 18, '800 15px Manrope, Arial', '#b8902f');
  return cv;
}
function celdaFoto(c, d, p, hoy) {
  const f = d.fotos[p]; if (!f) return { f: null, f1: fmtF(d.fecha), f2: 'sin esta foto' };
  const e = evalsDe(c.id).find(x => x.fecha === d.fecha);
  return { f, hoy: d.fecha === hoy, f1: fmtF(d.fecha), f2: e && e.peso != null ? `${fmt(e.peso, 1)} kg${e.grasa != null ? ' · ' + fmt(e.grasa, 1) + ' %' : ''}` : '' };
}
// comparación de las últimas N fechas (2 = hoy con la anterior; 4 = últimas 4): un bloque por pose
async function fotosComparadas(c, dias, hoy) {
  const poses = POSES.filter(([p]) => dias.some(d => d.fotos[p]) && (dias.length < 3 || dias.filter(d => d.fotos[p]).length >= 2 || p === 'frente'));
  const bloques = poses.map(([p, l]) => ({ t: dias.map(d => d.fotos[p]?.nom).find(Boolean) || l, celdas: dias.map(d => celdaFoto(c, d, p, hoy)) }));
  if (!bloques.length) return null;
  const sub = dias.length === 2 ? `${fmtF(dias[0].fecha)} → ${fmtF(dias[1].fecha)}` : `${fmtF(dias[0].fecha)} → ${fmtF(dias[dias.length - 1].fecha)}`;
  return collageGrilla(c, dias.length === 2 ? 'Antes y ahora' : `Tus últimas ${dias.length} fotos`, sub, bloques, dias.length);
}
// registro total de fotos: una página por pose (hasta 12 fechas por página)
async function fotosTodas(c, dias, hoy) {
  const out = [];
  for (const [p, l] of POSES) {
    const con = dias.filter(d => d.fotos[p]); if (!con.length) continue;
    for (let i = 0; i < con.length; i += 12) { const parte = con.slice(i, i + 12), np = Math.ceil(con.length / 12);
      out.push(await collageGrilla(c, 'Registro de fotos', `${con[0].fotos[p].nom || l} · ${con.length} fecha${con.length > 1 ? 's' : ''}${np > 1 ? ` · página ${i / 12 + 1} de ${np}` : ''}`, [{ t: con[0].fotos[p].nom || l, celdas: parte.map(d => celdaFoto(c, d, p, hoy)) }], parte.length <= 2 ? 2 : parte.length <= 6 ? 3 : 4)); }
  }
  return out;
}
// 📸 enviar fotos: solo las de hoy · hoy con la anterior · hoy con las últimas 4 · hoy con todas
function enviarFotos(c, items, fecha, extra) {
  const dias = fotosPorFecha(c.id, fecha, extra), n = dias.length, hoy = n ? dias[n - 1].fecha : fecha, nm = separarNombre(c)[0];
  if (!items?.length && !n) return toast('No hay fotos todavía: tómalas en los cuadros de arriba', 5000);
  const m = modal(`<h3>📸 Enviar fotos</h3><p class="mut" style="margin-top:0">Para <b>${esc(c.nombre)}</b> · fotos del <b>${esc(fmtF(hoy))}</b> · ${n} fecha${n === 1 ? '' : 's'} con fotos</p>
    <div style="display:grid;gap:10px">
      ${btnEnv('fe-hoy', '📸', 'Solo las de hoy', 'Todas las fotos de este día en una imagen', '#1c7ed6', !items?.length)}
      ${btnEnv('fe-1', '🔁', 'Hoy con la anterior', n >= 2 ? `Antes y ahora: ${esc(fmtF(dias[n - 2].fecha))} → ${esc(fmtF(hoy))}, pose por pose` : 'Necesita fotos de otra fecha anterior', '#25a35a', n < 2)}
      ${btnEnv('fe-4', '🗂', `Hoy con las últimas ${n === 3 ? 3 : 4}`, n >= 3 ? 'Sus últimas fechas lado a lado, pose por pose (1 imagen)' : 'Necesita fotos de al menos 3 fechas', '#0b7285', n < 3)}
      ${btnEnv('fe-t', '📅', `Hoy con todas (${n})`, n >= 2 ? `Registro total desde el ${esc(fmtF(dias[0].fecha))}: una página por pose` : 'Necesita fotos de al menos 2 fechas', '#7048e8', n < 2)}
      <button data-cerrar>Cancelar</button></div>`);
  const sinPose = () => { toast('Esas fechas no tienen fotos de la misma pose', 5000); return null; };
  m.querySelector('#fe-hoy').onclick = () => { cerrar(); elegirEnvio(c, '📸 Fotos de hoy', () => hacerCollage(items, c.nombre, 'Fotos del ' + fmtF(fecha)), `Hola ${nm}, tus fotos de evaluación 📸`, limpioNom(`Fotos ${c.nombre} ${fecha}`)); };
  m.querySelector('#fe-1').onclick = () => { cerrar(); elegirEnvio(c, '🔁 Fotos: hoy con la anterior', async () => (await fotosComparadas(c, dias.slice(-2), hoy)) || sinPose(), `Hola ${nm}, mira tu avance: antes y ahora 💪📸`, limpioNom(`Fotos antes y ahora ${c.nombre} ${hoy}`)); };
  m.querySelector('#fe-4').onclick = () => { cerrar(); elegirEnvio(c, '🗂 Fotos: tus últimas fechas', async () => (await fotosComparadas(c, dias.slice(-4), hoy)) || sinPose(), `Hola ${nm}, así vas en tus últimas evaluaciones 💪📸`, limpioNom(`Fotos ultimas ${c.nombre} ${hoy}`)); };
  m.querySelector('#fe-t').onclick = () => { cerrar(); elegirEnvio(c, `📅 Registro total de fotos (${n} fechas)`, () => fotosTodas(c, dias, hoy), `Hola ${nm}, aquí tienes todas tus fotos desde el inicio 📅💪`, limpioNom(`Registro de fotos ${c.nombre} ${hoy}`)); };
}
// collage de fotos para WhatsApp: items = [{ src, et }], columnas fijas o automáticas
async function hacerCollage(items, titulo, sub, cols) {
  const imgs = await Promise.all(items.map(i => new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = i.src; })));
  const n = items.length; cols = cols || (n <= 2 ? n : n === 4 ? 2 : 3);
  const ESC = 1.6, rows = Math.ceil(n / cols), W = 1080, pad = 18, head = 150, cw = (W - pad * (cols + 1)) / cols, ch = Math.round(cw * 4 / 3), lab = 46;
  const H = head + rows * (ch + lab + pad) + pad + 46, cv = document.createElement('canvas'); cv.width = W * ESC; cv.height = H * ESC;
  const x = cv.getContext('2d'); x.scale(ESC, ESC); x.imageSmoothingQuality = 'high';
  x.fillStyle = '#f4f7f7'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#0b5d63'; x.fillRect(0, 0, W, head);
  x.fillStyle = '#fff'; x.font = '800 46px Manrope, Inter, sans-serif'; x.fillText(titulo, pad + 8, 66);
  x.font = '500 28px Inter, sans-serif'; x.fillStyle = '#cfe9ea'; x.fillText(sub || '', pad + 8, 112);
  items.forEach((it, i) => {
    const cx = pad + (i % cols) * (cw + pad), cy = head + pad + Math.floor(i / cols) * (ch + lab + pad), im = imgs[i];
    x.fillStyle = '#dfe6e7'; x.fillRect(cx, cy, cw, ch);
    if (im) { const r = Math.max(cw / im.width, ch / im.height), w = im.width * r, h = im.height * r; x.save(); x.beginPath(); x.rect(cx, cy, cw, ch); x.clip(); x.drawImage(im, cx + (cw - w) / 2, cy + (ch - h) / 2, w, h); x.restore(); }
    else { x.fillStyle = '#7a8a8c'; x.font = '500 26px Inter, sans-serif'; x.textAlign = 'center'; x.fillText('Sin foto', cx + cw / 2, cy + ch / 2); x.textAlign = 'left'; }
    x.fillStyle = '#18292b'; x.font = '700 28px Inter, sans-serif'; x.textAlign = 'center'; x.fillText(it.et || '', cx + cw / 2, cy + ch + 33); x.textAlign = 'left';
  });
  const p = cfg(); x.fillStyle = '#5b6670'; x.font = '500 24px Inter, sans-serif'; x.fillText(`Pacman${p.nombre ? ' · ' + p.nombre : ''}`, pad + 8, H - 18);
  return cv;
}
async function collageSesion(c, s) {
  const it = [];
  for (const [p, l] of POSES) if (s.fotos?.[p]) it.push({ src: (await getFoto(s.fotos[p].id)) || s.fotos[p].thumb, et: l });
  return it.length ? hacerCollage(it, c.nombre, 'Fotos del ' + fmtF(s.fecha)) : null;
}
async function collageComparacion(c, A, B) {
  const it = [];
  for (const [p, l] of POSES) if (A.fotos?.[p] && B.fotos?.[p]) {
    it.push({ src: (await getFoto(A.fotos[p].id)) || A.fotos[p].thumb, et: `${l} · ${fmtF(A.fecha)}` });
    it.push({ src: (await getFoto(B.fotos[p].id)) || B.fotos[p].thumb, et: `${l} · ${fmtF(B.fecha)}` });
  }
  return it.length ? hacerCollage(it, c.nombre + ' — antes y después', `${fmtF(A.fecha)}  →  ${fmtF(B.fecha)}`, 2) : null;
}
$('#er-collage').onclick = async () => {
  const c = S.clientes[ER.cid]; if (!c) return toast('Primero elige una clienta');
  const ps = POSES.filter(([p]) => ERF.fotos[p]);
  if (ps.length) return enviarFotos(c, ps.map(([p, l]) => ({ src: ERF.fotos[p].data, et: l })), ER.v.fecha || C.hoy(), { fecha: ER.v.fecha || C.hoy(), fotos: ERF.fotos });
  const s = sesionesDe(c.id)[0]; if (!s) return toast('No hay fotos todavía: tómalas en los cuadros de arriba');
  const it = []; for (const [p, l] of POSES) if (s.fotos?.[p]) it.push({ src: (await getFoto(s.fotos[p].id)) || s.fotos[p].thumb, et: l });
  enviarFotos(c, it, s.fecha);
};

/* =================== LEER FOTO DE EVALUACIÓN (sin internet de IA: lectura de texto) =================== */
const OCR_ET = [['fecha', /fecha/], ['est', /estatura|talla|altura/], ['peso', /^peso|\bpeso\b/], ['grasa', /% ?graso|grasa|% ?gc|\bgc\b/], ['cuello', /cuello/], ['pecho', /pecho|torax/], ['hombro', /hombro/], ['cintura', /cintura/], ['abdomen', /abdomen|ombligo/], ['gluteo', /gluteo|cadera/], ['isquio', /isquio/], ['cuadriceps', /cuadri|muslo/], ['pantorrilla', /pantorr|gemelo/], ['antebrazo', /antebrazo/], ['biceps', /bicep|brazo/], ['muneca', /muneca/]];
function leerTextoEval(txt) {
  const v = {}, nl = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[|]/g, ' ');
  for (const raw of String(txt).split(/\n+/)) {
    const L = nl(raw); if (!L.trim()) continue;
    if (/meta|ideal|masa grasa|\bbmi\b|\bimc\b/.test(L)) continue;
    if (/nacim|nacio|\bnac\b|cumple|\bedad\b/.test(L)) continue; // «Fecha de nacimiento» no es la fecha de la evaluación
    const hit = OCR_ET.find(([, re]) => re.test(L)); if (!hit) continue;
    const k = hit[0]; if (v[k] != null) continue;
    const resto = L.slice(L.search(hit[1])).replace(/^[^:]*:/, ' ');
    if (k === 'fecha') { const f = leerFechaTxt((resto.match(/\d{1,2}\s*[\/.-]\s*\d{1,2}\s*[\/.-]\s*\d{2,4}/) || [''])[0].replace(/\s/g, '')); if (f) v.fecha = f; continue; }
    const nums = (resto.match(/\d+(?:[.,]\d+)?/g) || []).map(x => +x.replace(',', '.'));
    if (!nums.length) continue;
    if (DOBLE[k]) { v[k] = nums[0]; if (nums[1] != null) v[DOBLE[k]] = nums[1]; }
    else if (k === 'est') v.est = nums[0] > 3 ? nums[0] / 100 : nums[0];
    else v[k] = nums[0];
  }
  return v;
}
// datos de la persona escritos en la evaluación («Nombre: …», fecha de nacimiento, Mujer/Varón, días de entreno)
function leerDatosPersona(txt) {
  const o = {}, nl = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  for (const raw of String(txt || '').split(/\n+/)) {
    const L = nl(raw).trim(); if (!L) continue;
    const mn = raw.match(/^\s*(?:nombre(?:\s+completo)?|clienta?|paciente)\s*[:.\-]\s*(.+)$/i);
    if (mn && !o.nombre) { const n = mn[1].replace(/[^\p{L}\s'-]/gu, ' ').replace(/\s+/g, ' ').trim(); if (/\p{L}{2}/u.test(n)) o.nombre = n; continue; }
    if (/^(mujer|femenino|dama)\b/.test(L) || /sexo\s*[:.-]?\s*(f|mujer|femenino)\b/.test(L)) o.sexo = 'M';
    else if (/^(varon|hombre|masculino)\b/.test(L) || /sexo\s*[:.-]?\s*(m|varon|hombre|masculino)\b/.test(L)) o.sexo = 'H';
    const md = L.match(/dias?\s+de\s+entren\w*\s*[:.-]?\s*(\d)/); if (md) o.dias = +md[1];
    const fe = L.match(/(\d{1,2})\s*[\/.-]\s*(\d{1,2})\s*[\/.-]\s*(\d{4})/);
    if (fe && !o.fnac && !/^fecha\s*(de\s*(evalua|control|hoy))?\s*[:.-]/.test(L) && +fe[3] > 1920 && +fe[3] <= new Date().getFullYear() - 8 && (/nac|cumple/.test(L) || /^\s*[\d\/.\-\s]+$/.test(L) || !/[a-z]{3}/.test(L.replace(/nacimiento|fecha|de/g, ''))))
      o.fnac = `${fe[1].padStart(2, '0')}/${fe[2].padStart(2, '0')}/${fe[3]}`;
  }
  return o;
}
// clientas cuyo nombre coincide con el leído (sirve aunque falte el apellido o un acento)
function clientasPorNombre(nombre) {
  const pal = C.norm(nombre).split(' ').filter(w => w.length >= 3); if (!pal.length) return [];
  const sc = Object.values(S.clientes).filter(c => c.nombre).map(c => { const ws = C.norm(c.nombre).split(' '); const n = pal.filter(p => ws.some(w => w === p || (p.length >= 5 && (w.startsWith(p) || p.startsWith(w))))).length; return [n, c]; });
  const max = Math.max(0, ...sc.map(x => x[0])); if (!max) return [];
  const need = Math.min(pal.length, 2);
  return sc.filter(x => x[0] === max && x[0] >= need).map(x => x[1]).sort((a, b) => (a.archivado ? 1 : 0) - (b.archivado ? 1 : 0));
}
const nombreBonito = t => String(t || '').toLowerCase().replace(/(^|\s)(\p{L})/gu, (m, a, l) => a + l.toUpperCase());
// elige sola a la clienta de la evaluación (o la crea con lo leído). Devuelve true si quedó una clienta elegida.
function clientaDeEvaluacion(p) {
  return new Promise(ok => {
    const cs = p.nombre ? clientasPorNombre(p.nombre) : [];
    if (ER.cid && (!p.nombre || cs.some(c => c.id === ER.cid))) return ok(true);
    if (cs.length === 1 && !ER.cid) { $('#er-q').value = ''; erCambiarCliente(cs[0].id); toast(`👤 Es la evaluación de ${cs[0].nombre}`, 4000); return ok(true); }
    if (!p.nombre) { if (ER.cid) return ok(true); toast('No vi el nombre en el archivo: elige o crea la clienta y vuelve a cargarlo.', 6000); return ok(false); }
    const actual = ER.cid ? S.clientes[ER.cid] : null;
    const m = modal(`<h3>👤 Evaluación de «${esc(nombreBonito(p.nombre))}»</h3>
      ${actual ? `<p>Tienes abierta a <b>${esc(actual.nombre)}</b>, pero el archivo dice <b>${esc(nombreBonito(p.nombre))}</b>.</p>` : cs.length ? '<p>Encontré varias clientas con ese nombre. ¿Cuál es?</p>' : '<p>No la encontré entre tus clientas.</p>'}
      <div style="display:grid;gap:8px">${cs.map(c => `<button class="pri" data-ce="${esc(c.id)}" style="text-align:left">👤 ${esc(c.nombre)}${c.fnac ? ` <span class="small" style="font-weight:400">· nació ${esc(fmtF(c.fnac))}</span>` : ''}</button>`).join('')}
      ${cs.length ? '' : `<button class="pri big" data-ce="+" style="text-align:left">➕ Crear clienta nueva<br><span class="small" style="font-weight:400">${esc([nombreBonito(p.nombre), p.fnac ? 'nació ' + p.fnac : '', p.sexo ? (p.sexo === 'H' ? 'varón' : 'mujer') : '', p.dias ? p.dias + ' días de entreno' : ''].filter(Boolean).join(' · '))}</span></button>`}
      ${actual ? `<button data-ce="=">Seguir con ${esc(actual.nombre)}</button>` : ''}<button data-ce="">Cancelar</button></div>`, true);
    m.addEventListener('click', e => { const b = e.target.closest('[data-ce]'); if (!b) return; const v = b.dataset.ce; cerrar();
      if (v === '=') return ok(true); if (!v) return ok(false);
      if (v === '+') { const ps = nombreBonito(p.nombre).split(' '); return nuevaClientaRapida(c => { $('#er-q').value = ''; erCambiarCliente(c.id); ok(true); }, { nom: ps[0], ape: ps.slice(1).join(' '), fn: p.fnac || '', sexo: p.sexo, dias: p.dias }); }
      $('#er-q').value = ''; erCambiarCliente(v); ok(true); });
  });
}
async function textoOCR(f) {
  if (!window.Tesseract) { toast('Preparando el lector (la primera vez tarda un poco)…', 20000); await cargarScript('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js'); }
  toast('Leyendo la foto…', 60000);
  const r = await Tesseract.recognize(f, 'spa', { logger: m => { if (m.status === 'recognizing text') estado(`📸 Leyendo la evaluación… ${Math.round(m.progress * 100)} %`); } });
  estado(''); return r.data.text || '';
}
function cargarScript(src) { return new Promise((ok, mal) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => mal(new Error('sin internet')); document.head.appendChild(s); }); }
/* ---- cargar evaluaciones pasadas (Word, PDF o foto): varias fechas de una vez ---- */
const EV_KEYS = ['est', 'peso', 'grasa', 'cuello', 'pecho', 'pecho2', 'hombro', 'cintura', 'abdomen', 'gluteo', 'isquio', 'cuadriceps', 'pantorrilla', 'biceps', 'biceps2', 'antebrazo', 'muneca', 'musculo', 'visceral', 'peso2'];
// fecha de evaluación creíble: desde el año 2000 hasta mañana (descarta fechas de nacimiento)
const fechaEvalOk = f => /^\d{4}-\d\d-\d\d$/.test(f || '') && f >= '2000-01-01' && f <= new Date(Date.now() + 864e5).toISOString().slice(0, 10);
const fechaISO = t => { const m = String(t || '').match(/(\d{4})-(\d{1,2})-(\d{1,2})|(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/); if (!m) return ''; const [y, mo, d] = m[1] ? [m[1], m[2], m[3]] : [m[6].length === 2 ? '20' + m[6] : m[6], m[5], m[4]]; return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`; };
// Excel de evaluaciones: una columna por fecha (Fecha, Estatura, peso, % graso, cuello, pecho «93,5/95,5», …)
const XL_MAP = [[/^estatura|^talla/, 'est'], [/^peso/, 'peso'], [/graso|grasa/, 'grasa'], [/^cuello/, 'cuello'], [/^pecho|^torax/, 'pecho', 'pecho2'], [/^hombro/, 'hombro'], [/^cintura/, 'cintura'], [/^abdomen/, 'abdomen'], [/^gluteo|^cadera/, 'gluteo'], [/^isquio/, 'isquio'], [/^cuadriceps|^muslo/, 'cuadriceps'], [/^pantorrilla/, 'pantorrilla'], [/^biceps|^brazo/, 'biceps', 'biceps2'], [/^antebrazo/, 'antebrazo'], [/^muneca/, 'muneca'], [/musculo|masa muscular/, 'musculo'], [/visceral/, 'visceral']];
async function evalsDeExcel(f) {
  await cargarLib(LIB.xlsx);
  const wb = XLSX.read(await f.arrayBuffer(), { cellDates: true }), out = [];
  const num = v => { if (v == null || v === '') return null; if (typeof v === 'number') return v; const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : null; };
  const fechaDe = v => v instanceof Date ? `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, '0')}-${String(v.getDate()).padStart(2, '0')}` : typeof v === 'number' && v > 30000 ? fechaDe(new Date(Math.round((v - 25569) * 86400000) + 43200000)) : fechaISO(v);
  for (const sh of wb.SheetNames) {
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[sh], { header: 1, raw: true, defval: null });
    let lc = -1, fr = -1;
    rows.forEach((r, i) => r.forEach((v, j) => { if (fr < 0 && typeof v === 'string' && /^\s*fecha/i.test(v)) { fr = i; lc = j; } }));
    if (fr < 0) continue;
    const cols = rows[fr].map((v, j) => j > lc && v != null ? [j, fechaDe(v)] : null).filter(x => x && /^\d{4}-\d\d-\d\d$/.test(x[1]));
    for (const [j, fecha] of cols) {
      const o = { fecha };
      for (const r of rows) { const lab = C.norm(String(r[lc] ?? '')); if (!lab) continue; const m = XL_MAP.find(([re]) => re.test(lab)); if (!m) continue; const v = r[j]; if (v == null || v === '') continue;
        const partes = String(v).split('/'); const a = num(partes[0]), b = partes[1] != null ? num(partes[1]) : null; if (a == null) continue;
        o[m[1]] = a; if (m[2] && b != null) o[m[2]] = b; }
      if (o.est) o.est = C.metros(o.est);
      if (Object.keys(o).length > 2) out.push(o);
    }
  }
  return out;
}
async function evalsDeArchivo(f) {
  if (/\.(xlsx|xls|xlsm|csv)$/i.test(f.name)) { const l = await evalsDeExcel(f); if (l.length) return l; }
  const esDoc = /\.docx$/i.test(f.name), esPdf = /pdf/i.test(f.type) || /\.pdf$/i.test(f.name), esImg = /^image\//.test(f.type);
  let texto = '';
  if (esDoc || /\.txt$/i.test(f.name) || f.type === 'text/plain') texto = await leerArchivoTexto(f);
  else if (esPdf && !iaLista()) { try { texto = await leerArchivoTexto(f); } catch (e) {} }
  if (iaLista()) {
    let imagen = null;
    if (esPdf || esImg) imagen = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); });
    const r = await iaPedir(`Eres asistente de un nutricionista. Extrae TODAS las evaluaciones antropométricas de este documento (puede haber una tabla con varias fechas en columnas, o varias evaluaciones una tras otra). Devuelve JSON {"evaluaciones":[{"fecha":"AAAA-MM-DD","est":metros,"peso":kg,"grasa":%,"cuello":cm,"pecho":cm,"pecho2":cm inspirado,"hombro":cm,"cintura":cm,"abdomen":cm,"gluteo":cm (cadera),"isquio":cm,"cuadriceps":cm (muslo),"pantorrilla":cm,"biceps":cm,"biceps2":cm forzado,"antebrazo":cm,"muneca":cm,"musculo":kg masa muscular,"visceral":número}]}. Pon solo los campos que aparezcan, números con punto decimal. Las fechas están en formato día/mes/año. "fecha" es el día en que se tomaron las medidas: NUNCA uses la fecha de nacimiento; si el documento no dice ese día, deja "fecha":"". No uses BMI/IMC como dato.${texto ? '\nTEXTO:\n' + texto.slice(0, 30000) : ''}`, { imagen, temp: 0.1 });
    const fnac = fechaISO(leerDatosPersona(texto).fnac || '');
    const l = (r.evaluaciones || []).map(x => { const o = { fecha: fechaISO(x.fecha) || x.fecha || '' }; if (!fechaEvalOk(o.fecha) || o.fecha === fnac) o.fecha = ''; for (const k of EV_KEYS) if (isFinite(+x[k]) && +x[k] > 0) o[k] = +x[k]; if (o.est) o.est = C.metros(o.est); return o; }).filter(o => Object.keys(o).length > 1);
    const conFecha = l.filter(o => o.fecha);
    // una sola evaluación sin fecha (ej. captura de WhatsApp): se pone en la evaluación abierta, con su fecha de hoy
    if (!conFecha.length && l.length) { const o = { ...l[0] }; delete o.fecha; return [o]; }
    return conFecha;
  }
  if (!texto) return null; // sin IA: la foto se lee con el lector de siempre
  // sin IA: se corta el texto por fechas y cada parte se lee como una evaluación
  texto = texto.split('\n').filter(x => !/nacim|naci[oó]|cumple/i.test(x)).join('\n');
  const partes = texto.split(/(?=\b\d{1,2}([/.-])\d{1,2}\1\d{2,4}\b)/).filter(t => t && !/^[/.-]$/.test(t)).map(t => t.trim()).filter(Boolean);
  const lt = partes.map(t => { const v = leerTextoEval(t); const o = { fecha: fechaISO(t) }; for (const k of EV_KEYS) if (v[k] != null) o[k] = +v[k]; return o; }).filter(o => fechaEvalOk(o.fecha) && Object.keys(o).length > 2);
  if (lt.length) return lt;
  // sin fecha de evaluación (ej. «Fecha de nacimiento» y medidas): es UNA evaluación para el día que tienes abierto
  const v = leerTextoEval(texto), o = {}; for (const k of EV_KEYS) if (v[k] != null) o[k] = +v[k];
  return Object.keys(o).length >= 3 ? [o] : [];
}
async function importarEvaluaciones(c, lista) {
  const ya = evalsDe(c.id), m = modal(`<h3>📥 Encontré ${lista.length} evaluación(es) de ${esc(c.nombre)}</h3><p class="small mut" style="margin-top:0">Marca las que quieres guardar. Si ya existe una ese día, solo se completan los datos que falten.</p>
    <div style="display:grid;gap:6px;max-height:55vh;overflow:auto">${lista.sort((a, b) => a.fecha.localeCompare(b.fecha)).map((o, i) => { const ex = ya.find(e => e.fecha === o.fecha); return `<label class="card" style="display:flex;gap:10px;align-items:center;margin:0;padding:10px 12px;color:var(--ink)"><input type="checkbox" data-ie="${i}" checked style="width:24px;height:24px;flex:none"><span><b>📅 ${esc(fmtF(o.fecha))}</b>${ex ? ' <span class="small" style="color:#f08c00">(ya existe: se completa)</span>' : ''}<br><span class="small mut">${['peso', 'grasa', 'cintura', 'abdomen', 'gluteo'].filter(k => o[k] != null).map(k => `${{ peso: 'Peso', grasa: '% graso', cintura: 'Cintura', abdomen: 'Abdomen', gluteo: 'Glúteo' }[k]} ${fmt(o[k], 1)}`).join(' · ')} · ${Object.keys(o).length - 1} datos</span></span></label>`; }).join('')}</div>
    <div class="row" style="margin-top:12px"><button class="pri big" id="ie-ok">💾 Guardar las marcadas</button><button data-cerrar>Cancelar</button></div>`, true);
  m.querySelector('#ie-ok').onclick = async () => {
    const sel = [...m.querySelectorAll('[data-ie]:checked')].map(x => lista[+x.dataset.ie]); cerrar(); let n = 0;
    for (const o of sel) { const ex = evalsDe(c.id).find(e => e.fecha === o.fecha); const add = Object.fromEntries(Object.entries(o).filter(([k]) => ex?.[k] == null)); await put('evals', { ...(ex || {}), id: ex?.id || nid(), cid: c.id, ...add, registrado: ex?.registrado || new Date().toISOString(), importado: 1 }); n++; }
    toast(`✅ ${n} evaluación(es) guardadas en el historial de ${c.nombre}`, 6000); renderErEvs(); erCalcular?.();
    if (n) setTimeout(() => modal(`<h3>✅ Listo</h3><p>Ya están en su historial (${evalsDe(c.id).length} evaluaciones en total). ¿Quieres ver cómo avanzó desde que empezó?</p><div class="row"><button class="pri" id="ie-inf">📈 Ver informe de avance</button><button data-cerrar>Después</button></div>`).querySelector('#ie-inf').onclick = () => { cerrar(); verInformeAvance(c); }, 400);
  };
}
$('#er-ocr').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const esImg = /^image\//.test(f.type); let ocr = null;
  // 1) ¿de quién es? se lee el nombre en el equipo (nunca se manda a la IA) y se busca su ficha
  try {
    let tx = '';
    if (esImg) { if (!ER.cid) { try { ocr = await textoOCR(f); tx = ocr; } catch (er) { estado(''); } } }
    else if (/\.(docx|txt|pdf)$/i.test(f.name) || /pdf|text\/plain/.test(f.type)) { try { tx = await leerArchivoTexto(f); } catch (er) {} }
    if (!(await clientaDeEvaluacion(leerDatosPersona(tx)))) return;
  } catch (err) { toast('No se pudo leer: ' + (err.message || err), 7000); return; }
  if (!S.clientes[ER.cid]) return toast('Primero elige o crea la clienta, luego carga el archivo', 5000);
  try { toast(iaLista() ? '🤖 La IA de Google está leyendo el archivo…' : 'Leyendo el archivo…', 60000); const l = await evalsDeArchivo(f); toast('Listo', 500);
    if (l && l.length > 1) return importarEvaluaciones(S.clientes[ER.cid], l);
    if (l?.length === 1) { const v = l[0]; ER.v = { ...ER.v, ...Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'fecha' ? x : String(x).replace('.', ',')])) }; renderEvalRapida(false, true); return toast(`Puse ${Object.keys(v).filter(k => k !== 'fecha').length} datos en la evaluación${v.fecha && v.fecha !== C.hoy() ? ' del ' + fmtF(v.fecha) : ''}. Revisa y toca Guardar.`, 6000); }
    if (l && !l.length) return modal(`<h3>No encontré evaluaciones</h3><p>No vi fechas con medidas en ese archivo. Si es una foto, que se vean bien los nombres (Peso, Cintura…) y los números.</p><button class="pri" data-cerrar>Entendido</button>`);
  } catch (err) { toast('No se pudo leer: ' + (err.message || err), 7000); return; }
  if (!esImg) return;
  try {
    const v = leerTextoEval(ocr ?? await textoOCR(f)), n = Object.keys(v).length;
    if (!n) return modal(`<h3>No pude leer los datos</h3><p>Prueba con una foto más nítida, derecha y con buena luz, donde se vean los nombres de las medidas (Peso, Cintura…) y sus números.</p><button class="pri" data-cerrar>Entendido</button>`);
    ER.v = { ...ER.v, ...Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'fecha' ? x : String(x)])) };
    renderEvalRapida(false, true);
    modal(`<h3>📸 Leí ${n} datos</h3><p>Ya los puse en la evaluación. <b>Revísalos</b> (la foto puede confundir algún número) y toca «Guardar».</p><p class="small mut">${Object.entries(v).map(([k, x]) => esc(([...ER_CAMPOS, ['pecho2', 'Pecho inspirado'], ['biceps2', 'Bíceps forzado']].find(c => c[0] === k) || [k, k])[1].replace(/ \(.*/, '')) + ': ' + esc(k === 'fecha' ? fmtF(x) : fmt(x, 2))).join(' · ')}</p><button class="pri" data-cerrar>Revisar</button>`);
  } catch (err) { estado(''); toast('No se pudo leer la foto: ' + (err.message || err) + '. Necesita internet la primera vez.', 7000); }
};

/* =================== RUTINAS =================== */
const EJERCICIOS = ['Sentadilla libre', 'Sentadilla smith', 'Sentadilla sumo', 'Sentadilla búlgara', 'Prensa 45°', 'Hack', 'Extensión de cuádriceps', 'Curl femoral tumbado', 'Curl femoral sentado', 'Peso muerto', 'Peso muerto rumano', 'Hip thrust', 'Elevación de pelvis', 'Patada de glúteo en polea', 'Patada de glúteo en máquina', 'Abductores', 'Aductores', 'Zancadas', 'Step up', 'Pantorrilla de pie', 'Pantorrilla sentado',
  'Press de banca', 'Press inclinado', 'Press declinado', 'Press con mancuernas', 'Aperturas', 'Cruce de poleas', 'Pec deck', 'Fondos', 'Flexiones',
  'Jalón al pecho', 'Jalón cerrado', 'Remo con barra', 'Remo con mancuerna', 'Remo en máquina', 'Remo en polea baja', 'Pull over', 'Dominadas', 'Hiperextensiones',
  'Press militar', 'Press Arnold', 'Elevaciones laterales', 'Vuelos posteriores', 'Elevaciones frontales', 'Remo al mentón', 'Face pull', 'Encogimientos',
  'Curl con barra', 'Curl con mancuernas', 'Curl martillo', 'Curl predicador', 'Curl concentrado', 'Curl en polea', 'Extensión de tríceps en polea', 'Extensión con cuerda', 'Press francés', 'Patada de tríceps', 'Fondos en banco',
  'Crunch', 'Plancha', 'Bicicleta (abdomen)', 'Elevación de piernas', 'Russian twist', 'Abdomen militar', 'Escalador', 'Burpees', 'Polichinelas', 'Sentadilla con salto', 'Tijeras'];
const GRUPOS_R = ['Pierna', 'Glúteo', 'Pecho', 'Espalda', 'Hombro', 'Bíceps', 'Tríceps', 'Abdomen', 'Circuito'];
const PRESETS = ['4x15', '3x12', '4x12', '3x15', '20/20/15/12', '15/12/10/8', '4x10'];
let RT = null, RDIA = 0;
const rutinasDe = cid => Object.values(S.rutinas).filter(r => r.cid === cid).sort((a, b) => (b.inicio || '').localeCompare(a.inicio || ''));
/* =================== 💪 RUTINA EN FORMATO LIBRO =================== */
// figuras de ejercicios (mujer) incluidas; tus figuras subidas (hombre o mujer) tienen prioridad
const FIG_M = [['crunch_polea', /(crunch|abd\w*) (en )?polea|polea.*(crunch|abd)/], ['extension_cuadriceps', /extensi\w* (de )?(cu?a?d?r?i?ceps|cudriceps|pierna)|cuadriceps|cudriceps/], ['curl_femoral_sentado', /isquio|femoral|curl de pierna/],
  ['abductores', /abduct|aduct/], ['hip_thrust', /hip ?th?ru?s?h?t|puente de gluteo|empuje de cadera/], ['peso_muerto', /peso muerto|rumano|deadlift/], ['patada_polea', /patada|gluteo polea|gluteo en polea|gluteo/],
  ['deltoide_posterior', /deltoide posterior|pajaro|posterior/], ['elevacion_frontal', /frontal/], ['vuelos_laterales', /vuelo|elevaci\w* lateral|laterales/], ['press_militar', /press militar|press de hombro|press hombro|arnold/],
  ['martillo', /martillo|marillo|curl/], ['rompe_coco', /rompe ?coco|frances|tricep|extesnion|extensiones/], ['prensa', /prensa|hack/], ['crunch', /crunch|abd|abdominal|dragon|encogimiento|elevacion de piernas/]];
const nrmE = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const figurasPropias = () => Object.values(S.documentos || {}).filter(d => d.tipo === 'figura' && d.img);
// lee el nombre del ejercicio con tolerancia a errores de tipeo («trusth», «ñaterales», «extesniones»)
const EQUIPO_W = new Set(['maquina', 'mancuerna', 'mancuernas', 'barra', 'recta', 'polea', 'banca', 'plana', 'inclinada', 'colchoneta', 'sentada', 'sentado', 'parada', 'parado', 'paradad', 'pie', 'cuerda', 'unilateral', 'smith', 'disco', 'libre', 'caja', 'tumbada', 'tumbado', 'n', 'con', 'de', 'del', 'en', 'al', 'la', 'el', 'los', 'las', 'y', 'o', 'a', 'brazo', 'pronacion', 'supinacion', 'prono', 'supino', 'trasnuca', 'nuca']);
const SEXO_W = /\b(hombre|mujer|varon|chica|chico)\b/g;
const SINON = { bicps: 'biceps', biseps: 'biceps', bisceps: 'biceps', bicpes: 'biceps', bicesp: 'biceps', triseps: 'triceps', tricep: 'triceps', trceps: 'triceps', cuadricep: 'cuadriceps', cuadriseps: 'cuadriceps', gluteos: 'gluteo', abd: 'abdomen', abdominal: 'abdomen', abdominales: 'abdomen', abs: 'abdomen', biceps: 'biceps', bicep: 'biceps', triceps: 'triceps', tricpes: 'triceps', extesniones: 'extensiones', extension: 'extensiones', marillo: 'martillo', trusht: 'thrust', trusth: 'thrust', trush: 'thrust', ñaterales: 'laterales', vuelos: 'laterales', elevaciones: 'elevacion', cudriceps: 'cuadriceps', isquios: 'isquiotibial', femoral: 'isquiotibial', aductor: 'aductores', abductor: 'abductores', gluteos: 'gluteo', peck: 'pec', dec: 'deck', jalon: 'jalon', dominadas: 'dominada', zancadas: 'zancada', sentadillas: 'sentadilla', furza: 'fuerza', vulgara: 'bulgara', sofman: 'zottman', burpess: 'burpees' };
const palabras = t => nrmE(t).replace(SEXO_W, ' ').split(/[^a-zñ0-9]+/).filter(w => w.length > 1).map(w => SINON[w] || w);
function parecida(a, b) { if (a === b) return true; if (/^abduc/.test(a) !== /^abduc/.test(b) && /^a?b?duc/.test(a + b)) { if (/^aduc|^abduc/.test(a) && /^aduc|^abduc/.test(b)) return false; } if (a.length >= 3 && b.length >= 3 && Math.abs(a.length - b.length) <= 1 && (a.startsWith(b) || b.startsWith(a))) return true; if (a.length >= 5 && b.length >= 5 && (a.startsWith(b.slice(0, 5)) || b.startsWith(a.slice(0, 5)))) return true; if (Math.abs(a.length - b.length) > 1 || a.length < 5) return false;
  let i = 0, j = 0, e = 0; while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++e > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } } return e + (a.length - i) + (b.length - j) <= 1; }
function puntajeFig(titulo, ej) {
  const tw = palabras(titulo), ew = palabras(ej), nucleo = tw.filter(w => !EQUIPO_W.has(w)), equipo = tw.filter(w => EQUIPO_W.has(w) && w.length > 2);
  if (!nucleo.length) return 0; const ewN = ew.filter(x => !EQUIPO_W.has(x)), hay = w => (EQUIPO_W.has(w) ? ew : ewN).some(x => parecida(w, x));
  // el movimiento principal del ejercicio (su 1.ª palabra: curl, sentadilla, prensa…) tiene que estar en el nombre de la figura
  const mov = palabras(ej).find(w => !EQUIPO_W.has(w) && !/^\d/.test(w)); if (mov && !nucleo.some(n => parecida(n, mov))) return 0;
  const MUSC = ['biceps', 'triceps', 'abdomen', 'cuadriceps', 'gluteo', 'pecho', 'espalda', 'hombro', 'pantorrilla', 'lumbar'], mEj = ew.filter(w => MUSC.includes(w));
  const nuc = nucleo.filter(w => !(MUSC.includes(w) && !mEj.length)); if (nucleo.some(w => MUSC.includes(w)) && mEj.length && !nucleo.some(w => mEj.includes(w))) return 0;
  const PARTES = [...MUSC, 'femoral', 'isquio', 'isquiotibial', 'isquiotibiales', 'deltoide', 'gemelo', 'gemelos', 'dorsal', 'trapecio', 'aductor', 'abductor', 'antebrazo'], pT = nucleo.filter(w => PARTES.includes(w)), pE = ew.filter(w => PARTES.includes(w));
  if (pT.length && pE.length && !pT.some(w => pE.includes(w))) return 0;   // curl de bíceps ≠ curl femoral
  const okN = nuc.filter(hay).length; if (!nuc.length || okN < nuc.length) return 0; // el ejercicio debe ser el mismo
  const ejN = ew.filter(w => !EQUIPO_W.has(w) && !/^\d/.test(w)), sobra = ejN.filter(w => !nucleo.some(n => parecida(n, w))).length;
  return 10 + okN * 2 + equipo.filter(hay).length - sobra * 1.5 - equipo.filter(w => !hay(w)).length * 0.5;
}
function figuraEj(it, sexo) {
  const ej = it.nombre + ' ' + (it.detalle || ''), sx = sexo === 'H' ? 'H' : 'M';
  let mejor = null, ms = 0;
  for (const d of figurasPropias()) { let sc = puntajeFig(d.titulo, ej); if (!sc) continue; const dsx = d.sexo || (/\bhombre|varon\b/.test(nrmE(d.titulo)) ? 'H' : /\bmujer|chica\b/.test(nrmE(d.titulo)) ? 'M' : ''); sc += dsx === sx ? 3 : !dsx ? 1.5 : 0; if (sc > ms) { ms = sc; mejor = d; } }
  if (mejor) return { u: mejor.img, f: 'tuya', otroSexo: mejor.sexo && mejor.sexo !== sx };
  if (sx === 'M') { const t = nrmE(ej), f = FIG_M.find(([, re]) => re.test(t)); if (f) return { u: 'rutina/m_' + f[0] + '.jpg', f: 'pacman' }; }
  return null;
}

// ================= 📈 INFORME DE PROGRESO (libro PDF con medidas, gráficos y fotos cronológicas) =================
// mejora la nitidez y la luz de la foto SIN cambiar la cara ni el cuerpo (solo niveles + enfoque suave, todo en tu equipo)
async function mejorarFoto(src, lado = 1400, modo = '') {
  const pro = modo === 'pro';
  const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const k = Math.min(2, lado / Math.max(im.width, im.height)), w = Math.round(im.width * k), h = Math.round(im.height * k);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, w, h);
  const id = x.getImageData(0, 0, w, h), p = id.data, n = w * h;
  // niveles por luminancia (igual en los 3 colores: no cambia el tono de piel)
  const hist = new Uint32Array(256); for (let i = 0; i < p.length; i += 4) hist[(p[i] * 77 + p[i + 1] * 150 + p[i + 2] * 29) >> 8]++;
  let lo = 0, hi = 255, acc = 0; while (lo < 255 && (acc += hist[lo]) < n * 0.005) lo++; acc = 0; while (hi > 0 && (acc += hist[hi]) < n * 0.005) hi--;
  if (hi - lo < 40) { lo = 0; hi = 255; }
  const esc2 = 255 / (hi - lo), lut = new Uint8ClampedArray(256); for (let v = 0; v < 256; v++) { const lv = Math.min(255, Math.max(0, (v - lo) * esc2)); let y = v * (pro ? 0.25 : 0.4) + lv * (pro ? 0.75 : 0.6); if (pro) { const t = Math.min(1, Math.max(0, y / 255)); y = 255 * (t < 0.5 ? 0.5 * Math.pow(2 * t, 1.12) : 1 - 0.5 * Math.pow(2 * (1 - t), 1.12)); } lut[v] = Math.round(Math.min(255, Math.max(0, y))); }
  for (let i = 0; i < p.length; i += 4) { p[i] = lut[p[i]]; p[i + 1] = lut[p[i + 1]]; p[i + 2] = lut[p[i + 2]];
    if (pro) { const r = p[i], g = p[i + 1], b = p[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), y = (r * 77 + g * 150 + b * 29) >> 8, k = 0.18 * (1 - (mx - mn) / 255); p[i] = r + (r - y) * k; p[i + 1] = g + (g - y) * k; p[i + 2] = b + (b - y) * k; } }
  // enfoque suave (unsharp mask 3x3)
  const o = new Uint8ClampedArray(p), am = pro ? 0.8 : 0.55, W4 = w * 4;
  for (let y = 1; y < h - 1; y++) for (let xx = 1; xx < w - 1; xx++) { const i = (y * w + xx) * 4; for (let c = 0; c < 3; c++) { const j = i + c, bl = (o[j - 4] + o[j + 4] + o[j - W4] + o[j + W4] + 4 * o[j]) / 8; p[j] = o[j] + am * (o[j] - bl); } }
  x.putImageData(id, 0, 0);
  if (pro) { const gr = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.45, w / 2, h / 2, Math.max(w, h) * 0.75); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.28)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); }
  return cv.toDataURL('image/jpeg', 0.9);
}
const IP_MEDIDAS = [['peso', 'Peso', 'kg'], ['grasa', '% graso', '%'], ['musculo', 'Masa muscular', 'kg'], ['cintura', 'Cintura', 'cm'], ['abdomen', 'Abdomen', 'cm'], ['gluteo', 'Glúteo / cadera', 'cm'], ['cuadriceps', 'Cuádriceps', 'cm'], ['pecho', 'Pecho', 'cm'], ['hombro', 'Hombro', 'cm'], ['biceps', 'Bíceps', 'cm'], ['pantorrilla', 'Pantorrilla', 'cm'], ['visceral', 'Grasa visceral', '']];
const ipNum = v => { if (v == null || v === '') return null; const m = String(v).replace(',', '.').match(/-?\d+(\.\d+)?/); return m ? +m[0] : null; };
function ipTono(k, dif, obj) {
  if (!dif) return 'neu';
  const baja = ['grasa', 'cintura', 'abdomen', 'visceral'], sube = ['musculo'];
  if (k === 'peso') return obj === 'bajar' ? (dif < 0 ? 'ok' : 'mal') : obj === 'subir' ? (dif > 0 ? 'ok' : 'mal') : 'neu';
  if (baja.includes(k)) return dif < 0 ? 'ok' : 'mal';
  if (sube.includes(k) || (obj === 'subir' && k !== 'peso')) return dif > 0 ? 'ok' : 'neu';
  return 'neu';
}
/* ---- 💬 Frases motivacionales: nunca se repite la misma (se recuerdan las usadas en Ajustes) ---- */
const FRASES_CLI = ['La constancia le gana al talento cuando el talento no es constante.', 'No se trata de hacerlo perfecto, se trata de no rendirse.', 'Cada evaluación es una foto de tu esfuerzo: sigue sumando.', 'Tu cuerpo escucha todo lo que haces por él. Sigue hablándole bonito con disciplina.',
  'Pequeños pasos todos los días hacen grandes cambios en el año.', 'El progreso no siempre se ve en la balanza; se ve en cómo te sientes y cómo te queda la ropa.', 'Hoy eres más fuerte que el día que empezaste.', 'La disciplina es elegir lo que quieres más por encima de lo que quieres ahora.',
  'No cuentes los días, haz que los días cuenten.', 'El mejor proyecto en el que puedes trabajar eres tú.', 'Los resultados llegan a quienes no se detienen.', 'Un mal día no borra todo lo que ya lograste.', 'Entrena por lo que tu cuerpo puede hacer, no por castigo.', 'Lo difícil de hoy será tu calentamiento de mañana.',
  'Tu única competencia es la persona que eras ayer.', 'Comer bien es una forma de quererte.', 'La motivación te hace empezar; el hábito te hace seguir.', 'Cada repetición cuenta, cada comida cuenta, cada noche de buen sueño cuenta.', 'Paso a paso también se llega lejos.', 'Si te cansas, aprende a descansar, no a rendirte.',
  'El sudor de hoy es la sonrisa de mañana.', 'Nadie dijo que sería fácil, pero sí que valdría la pena.', 'Tu salud es tu mayor riqueza: sigue invirtiendo en ella.', 'Lo que hoy parece pequeño, en unos meses será enorme.', 'Confía en el proceso: está funcionando.', 'El cambio empieza en la mente y se nota en el cuerpo.',
  'Sé paciente con tu cuerpo y exigente con tus hábitos.', 'No esperes el momento perfecto; haz perfecto el momento que tienes.', 'Cada semana que sigues, te alejas de donde empezaste.', 'Tu esfuerzo de hoy es el orgullo de mañana.', 'La fuerza no viene de lo que puedes hacer, sino de superar lo que creías que no podías.',
  'Cuidarte no es egoísmo, es responsabilidad.', 'Avanzar lento sigue siendo avanzar.', 'Los hábitos que construyes hoy te sostienen mañana.', 'Hoy no es un día más: es un día menos para tu meta.', 'Cree en ti tanto como yo creo en tu proceso.', 'El espejo cambia cuando cambian tus rutinas.',
  'Las metas grandes se logran con días normales bien hechos.', 'Tu cuerpo es tu casa: constrúyela fuerte.', 'Rendirse es la única forma segura de no llegar.', 'Cada vez que eliges bien, votas por la persona que quieres ser.', 'El éxito es la suma de pequeños esfuerzos repetidos todos los días.',
  'Ya hiciste lo más difícil: empezar. Ahora sigue.', 'La meta no es solo verte bien, es vivir mejor.', 'Descansar también es parte del entrenamiento.', 'Hay días para avanzar y días para sostener; los dos suman.', 'Eres la prueba de que el trabajo constante da frutos.', 'Tus resultados hablan de tu compromiso.',
  'Hoy te esfuerzas, mañana lo agradeces.', 'El cuerpo logra lo que la mente cree.', 'No mires cuánto falta, mira cuánto avanzaste.', 'La mejor versión de ti se construye con paciencia.', 'Nada cambia si nada cambia: tú ya cambiaste mucho.', 'Cada comida bien elegida es un paso hacia tu meta.',
  'Disciplina hoy, libertad mañana.', 'No hay atajos, pero sí caminos que valen la pena.', 'Tu energía de hoy es fruto de tus decisiones de ayer.', 'Celebra cada logro, por pequeño que parezca.', 'La perseverancia convierte lo imposible en posible.', 'Sigue así: lo estás haciendo mejor de lo que crees.',
  'El agua, el sueño y el entrenamiento son tus mejores aliados.', 'La fuerza también es levantarte después de un tropiezo.', 'Cuando quieras parar, recuerda por qué empezaste.', 'Tu proceso es único: no lo compares, disfrútalo.', 'Haz hoy lo que tu yo del futuro te va a agradecer.',
  'La constancia vale más que la intensidad de un solo día.', 'Las excusas no queman calorías; los hábitos sí.', 'Tu meta está más cerca que ayer.', 'Lo que se mide, se mejora: y tú estás mejorando.', 'Moverte es celebrar lo que tu cuerpo puede hacer.', 'Paciencia: los grandes cambios toman su tiempo.',
  'Mientras otros lo piensan, tú lo haces.', 'No te detengas cuando sientas cansancio; detente cuando hayas terminado.', 'Cada día es una nueva oportunidad para ser mejor.', 'La comida es combustible: elige el mejor para tu motor.', 'El compromiso es hacer lo que dijiste aun cuando el ánimo ya pasó.',
  'Hoy siembras, mañana cosechas.', 'Tu fuerza interior es tu mejor músculo.', 'Lo bueno toma tiempo; lo excelente, un poco más.', 'El camino es largo, pero ya llevas mucho recorrido.', 'Un año de constancia cambia una vida.', 'Tu salud de mañana se decide con lo que haces hoy.',
  'Eres más capaz de lo que imaginas.', 'Nunca subestimes el poder de no rendirte.', 'El esfuerzo silencioso hace los resultados más ruidosos.', 'Sigue sumando semanas: así se construyen los grandes cambios.', 'Que nada apague las ganas que tienes de verte y sentirte bien.',
  'El primer paso no te lleva donde quieres, pero te saca de donde estás.', 'Tu constancia inspira a quienes te rodean.', 'Los días difíciles forman a las personas fuertes.', 'Hoy celebramos lo logrado y vamos por más.', 'La meta es un viaje: disfruta cada kilómetro.', 'Con equipo y disciplina, todo se puede.'];
function fraseNueva() {
  let usadas = Array.isArray(cfg().frasesUsadas) ? cfg().frasesUsadas.filter(i => i >= 0 && i < FRASES_CLI.length) : [];
  if (usadas.length >= FRASES_CLI.length) usadas = usadas.slice(-20); // ya salieron todas: vuelve a empezar sin repetir las 20 últimas
  const libres = FRASES_CLI.map((_, i) => i).filter(i => !usadas.includes(i)), i = libres[Math.floor(Math.random() * libres.length)];
  usadas.push(i); if (S.config) S.config.main = { ...cfg(), id: 'main', frasesUsadas: usadas };
  try { put('config', { ...cfg(), id: 'main', frasesUsadas: usadas }).catch(() => {}); } catch (e) {}
  return FRASES_CLI[i];
}
// análisis escrito para la clienta (en "tú"), con lo que muestran sus evaluaciones; sin productos ni fármacos
function analisisProceso(c, evs, obj, tabla, op = {}) {
  if (evs.length < 2) return [];
  const nom = separarNombre(c)[0] || '', r1 = x => Math.round(x * 10) / 10, fc = f => fmtF(f), out = [];
  const a = evs[0], b = evs[evs.length - 1], ra = C.calcular(c, a), rb = C.calcular(c, b), dias = Math.max(1, diasEntre(a.fecha, b.fecha)), meses = Math.max(1, Math.round(dias / 30.4));
  const per = op.anio ? `este ${op.anio}` : 'en todo tu proceso';
  out.push(`${nom ? nom + ', ' : ''}${per} hiciste <b>${evs.length} evaluaciones</b> en ${meses} mes${meses > 1 ? 'es' : ''} (del ${esc(fc(a.fecha))} al ${esc(fc(b.fecha))}). Aquí te cuento cómo te fue.`);
  // peso: la primera y la última evaluación que lo tengan anotado (si la primera no tiene peso, no se pierde la comparación)
  const conPeso = evs.filter(e => ipNum(e.peso) != null), pa = conPeso.length > 1 ? ipNum(conPeso[0].peso) : null, pb = conPeso.length > 1 ? ipNum(conPeso[conPeso.length - 1].peso) : null, ga = ipNum(a.grasa) ?? ra.grasa, gb = ipNum(b.grasa) ?? rb.grasa, ma = ra.magra, mb = rb.magra;
  const dp = pa != null && pb != null ? r1(pb - pa) : null, dg = ga != null && gb != null ? r1(gb - ga) : null, dm = ma != null && mb != null ? r1(mb - ma) : null;
  if (dg != null && dg < 0 && dm != null && dm >= -0.3) out.push(`Bajaste <b>${Math.abs(dg)} % de grasa</b>${dm > 0.2 ? ` y ganaste <b>${dm} kg de masa magra</b>` : ' y conservaste tu masa magra'}. Ese es el cambio de mejor calidad: menos grasa y el músculo en su lugar.`);
  else if (dg != null && dg < 0) out.push(`Bajaste <b>${Math.abs(dg)} % de grasa</b>. ${dm != null && dm < -0.3 ? `También bajó un poco tu masa magra (${dm} kg): vamos a cuidarla con buena proteína y entrenamiento de fuerza.` : ''}`);
  else if (dg != null && dg > 0) out.push(`Tu % de grasa subió ${dg} %. No pasa nada: es información para ajustar juntos la dieta y el entrenamiento en esta nueva etapa.`);
  if (dp != null) {
    if (Math.abs(dp) < 0.5 && dg != null && dg < -0.5 && (dm == null || dm >= -0.3)) out.push('La balanza casi no se movió, pero tu cuerpo sí cambió: perdiste grasa y no músculo. Por eso medimos más que el peso.');
    else if (dp !== 0) out.push(`Tu peso ${dp < 0 ? 'bajó' : 'subió'} <b>${Math.abs(dp)} kg</b> (de ${r1(pa)} a ${r1(pb)} kg)${ipTono('peso', dp, obj) === 'ok' ? ', justo en la dirección de tu objetivo' : ''}.`);
  }
  const bien = tabla.filter(t => t.t === 'ok' && !/^Peso|^% graso/.test(t.l)).map(t => `${t.l.replace(/ \(.*/, '').toLowerCase()} (${t.d})`), mal = tabla.filter(t => t.t === 'mal' && !/^Peso|^% graso/.test(t.l)).map(t => t.l.replace(/ \(.*/, '').toLowerCase());
  if (bien.length) out.push(`En tus medidas mejoraste: <b>${esc(bien.slice(0, 5).join(', '))}</b>.`);
  // mejor etapa: el tramo entre dos evaluaciones seguidas que más acercó al objetivo
  let mejor = null;
  for (let i = 1; i < evs.length; i++) {
    const g0 = ipNum(evs[i - 1].grasa) ?? C.calcular(c, evs[i - 1]).grasa, g1 = ipNum(evs[i].grasa) ?? C.calcular(c, evs[i]).grasa, p0 = ipNum(evs[i - 1].peso), p1 = ipNum(evs[i].peso);
    const v = g0 != null && g1 != null ? g0 - g1 : p0 != null && p1 != null ? (obj === 'subir' ? p1 - p0 : p0 - p1) : null;
    if (v != null && v > 0 && (!mejor || v > mejor.v)) mejor = { v: r1(v), i, g: g0 != null && g1 != null };
  }
  if (mejor && evs.length > 2) out.push(`Tu mejor etapa fue entre el ${esc(fc(evs[mejor.i - 1].fecha))} y el ${esc(fc(evs[mejor.i].fecha))}: ${mejor.g ? `bajaste ${mejor.v} % de grasa` : `${obj === 'subir' ? 'subiste' : 'bajaste'} ${mejor.v} kg`}. ¡Ese ritmo se puede repetir!`);
  // constancia
  let pausa = null; for (let i = 1; i < evs.length; i++) { const d = diasEntre(evs[i - 1].fecha, evs[i].fecha); if (d > 45 && (!pausa || d > pausa.d)) pausa = { d, i }; }
  const prom = Math.round(dias / (evs.length - 1));
  out.push(pausa ? `Te evaluaste en promedio cada ${prom} días. Hubo una pausa de ${Math.round(pausa.d / 7)} semanas (del ${esc(fc(evs[pausa.i - 1].fecha))} al ${esc(fc(evs[pausa.i].fecha))}); cuando te evalúas seguido, avanzas más rápido.` : `Te evaluaste en promedio cada ${prom} días: ¡eso es constancia! Medir seguido nos deja ajustar a tiempo.`);
  out.push(mal.length ? `Para la siguiente etapa vamos a enfocarnos en: <b>${esc(mal.slice(0, 3).join(', '))}</b>. Con el plan bien hecho, se puede.` : 'Para la siguiente etapa: mantener lo logrado y seguir sumando. Vamos por más.');
  return out.map(t => t.replace(/(\d)\.(\d)/g, '$1,$2'));
}
async function datosInforme(cid, conFotos = true, op = {}) {
  const c = S.clientes[cid], obj = c.objetivo || 'mantener';
  let evs = evalsDe(cid).filter(e => e.fecha);
  if (op.anio) evs = evs.filter(e => e.fecha.startsWith(op.anio + '-'));
  if (op.hasta) evs = evs.filter(e => e.fecha <= op.hasta);
  if (op.ultimas) evs = evs.slice(-op.ultimas);
  if (!evs.length) throw new Error(op.anio ? `No tiene evaluaciones en ${op.anio}.` : 'Esta clienta todavía no tiene evaluaciones guardadas.');
  const f0 = evs[0], f1 = evs[evs.length - 1], fc = f => fmtF(f).replace(/ de (\d{4})$/, ' $1');
  const dias = Math.max(0, Math.round((new Date(f1.fecha) - new Date(f0.fecha)) / 864e5)), sem = Math.round(dias / 7);
  const r1 = x => Math.round(x * 10) / 10, sg = x => (x > 0 ? '+' : '') + r1(x);
  // columnas: hasta 6 fechas repartidas (siempre la primera y la última)
  const idx = evs.length <= 6 || op.anio || op.todas ? evs.map((_, i) => i) : [...new Set([0, 1, 2, 3, 4].map(i => Math.round(i * (evs.length - 1) / 5)).concat(evs.length - 1))];
  const cols = idx.map(i => evs[i]);
  const tabla = [], claves = [], graficos = [], logros = [];
  for (const [k, l, u] of IP_MEDIDAS) {
    const serie = evs.map(e => [e.fecha, ipNum(e[k])]).filter(x => x[1] != null); if (!serie.length) continue;
    const a = serie[0][1], b = serie[serie.length - 1][1], dif = serie.length > 1 ? r1(b - a) : 0, t = ipTono(k, dif, obj);
    tabla.push({ l: l + (u ? ` (${u})` : ''), v: cols.map(e => { const v = ipNum(e[k]); return v == null ? '—' : String(r1(v)); }), d: serie.length > 1 ? sg(dif) + (u ? ' ' + u : '') : '', t });
    if (claves.length < 6 && serie.length > 1) claves.push({ l, a: r1(a) + u, b: r1(b) + u, d: (dif === 0 ? 'Igual' : sg(dif) + ' ' + u).trim(), t });
    if (graficos.length < 4 && serie.length > 1 && ['peso', 'grasa', 'cintura', 'gluteo', 'musculo', 'abdomen'].includes(k)) graficos.push({ l: l + (u ? ` (${u})` : ''), u: u === '%' ? '%' : '', s: serie.map(x => [x[0].slice(5).split('-').reverse().join('/'), r1(x[1])]) });
    if (serie.length > 1 && dif && t === 'ok') logros.push(`${dif < 0 ? 'Bajaste' : 'Subiste'} <b>${Math.abs(dif)} ${u}</b> de ${k === 'grasa' ? 'grasa corporal' : l.toLowerCase()} (de ${r1(a)} a ${r1(b)} ${u}).`);
  }
  if (!logros.length) logros.push('Mantuviste tus medidas estables: la constancia es la base para el siguiente cambio.');
  logros.push(`Llevas <b>${sem >= 1 ? sem + ' semana' + (sem === 1 ? '' : 's') : dias + ' días'}</b> de proceso y <b>${evs.length} evaluaciones</b> registradas.`);
  // fotos por sesión (la más antigua y la más nueva por pose; y la evolución de frente)
  const antesAhora = [], crono = [];
  if (conFotos) {
    const ss = sesionesDe(cid).slice().reverse().filter(s => Object.keys(s.fotos || {}).length && (!op.anio || String(s.fecha || '').startsWith(op.anio + '-')));
    const cargar = async f => { const d = await getFoto(f.id) || f.thumb; return d ? await mejorarFoto(d).catch(() => d) : null; };
    for (const [p] of POSES) {
      const con = ss.filter(s => s.fotos[p]); if (con.length < 2) continue;
      const A = con[0], B = con[con.length - 1], sa = await cargar(A.fotos[p]), sb = await cargar(B.fotos[p]); if (!sa || !sb) continue;
      const dd = Math.round((new Date(B.fecha) - new Date(A.fecha)) / 864e5);
      antesAhora.push({ pose: nomPose(A, p), antes: { src: sa, f: fc(A.fecha) }, ahora: { src: sb, f: fc(B.fecha) }, dif: dd >= 7 ? `${Math.round(dd / 7)} semanas después` : `${dd} días después` });
      if (antesAhora.length >= 4) break;
    }
    const pose = ['frente', 'latizq', 'espalda', 'latder'].find(p => ss.filter(s => s.fotos[p]).length >= 2) || 'frente';
    let lista = ss.filter(s => s.fotos[pose]); if (lista.length > 12) lista = [...new Set(Array.from({ length: 12 }, (_, i) => Math.round(i * (lista.length - 1) / 11)))].map(i => lista[i]);
    if (lista.length >= 2) for (const s of lista) { const src = await cargar(s.fotos[pose]); if (!src) continue; const e = evs.filter(x => x.fecha <= s.fecha).pop(); crono.push({ src, f: fc(s.fecha), det: e && ipNum(e.peso) != null ? `${r1(ipNum(e.peso))} kg${ipNum(e.grasa) != null ? ' · ' + r1(ipNum(e.grasa)) + ' %' : ''}` : '' }); }
  }
  const okN = tabla.filter(r => r.t === 'ok').length;
  return { cliente: c.nombre, sexo: c.sexo === 'H' ? 'H' : 'M', cel: cfg().telLibro || '62275500', objetivo: c.objetivoTxt || (C.OBJETIVOS[obj] || [''])[0], inicio: fc(f0.fecha), fin: fc(f1.fecha), tiempo: sem >= 1 ? sem + ' semanas' : dias + ' días', n: evs.length,
    fechas: cols.map(e => fc(e.fecha)), tabla, claves, graficos, logros, antesAhora, crono,
    mensaje: (n1 => okN >= 2 ? `¡Excelente trabajo${n1 ? ', ' + n1 : ''}! Tu esfuerzo se nota.` : `Vamos bien${n1 ? ', ' + n1 : ''}. Cada semana suma.`)(separarNombre(c)[0]),
    titulo: op.anio ? `INFORME ANUAL ${op.anio}` : op.todas ? 'INFORME DE TODO TU PROCESO' : '', analisis: op.analisis ? analisisProceso(c, evs, obj, tabla, op) : [], frase: op.frase === false ? '' : fraseNueva() };
}
async function paginasInforme(cid, op = {}) {
  await cargarLib(LIB.h2c); const o = await datosInforme(cid, true, op), pags = op.registro ? DISENOS.registroEvals(o) : DISENOS.informeProgreso(o);
  try { await Promise.all(['800 16px Manrope', '500 16px Inter', '700 16px "Barlow Condensed"', 'italic 900 16px Montserrat'].map(f => document.fonts.load(f))); } catch (e) {}
  const out = [], box = $('#render');
  for (const h of pags) { box.innerHTML = h; await Promise.all([...box.querySelectorAll('img')].map(im => im.complete ? 0 : new Promise(ok => { im.onload = im.onerror = ok; }))); const cv = await aCanvas(box.querySelector('.ip'), 2); cv._ancho = 1024; out.push(cv); }
  box.innerHTML = ''; out._o = o; return out;
}
async function enviarInforme(cid, modo, op = {}) {
  const cli = S.clientes[cid]; if (!cli) return;
  toast(op.anio || op.todas ? '📅 Armando el informe con todas sus evaluaciones, fotos y el análisis…' : '📈 Armando el informe de progreso (mejorando las fotos)…', 30000);
  const cvs = await paginasInforme(cid, op), nom = (op.anio ? `Informe anual ${op.anio} ${cli.nombre}` : op.todas ? `Informe completo ${cli.nombre}` : `Progreso ${cli.nombre}`).replace(/[^\p{L}\p{N} ._-]/gu, ''), txt = op.anio ? `Hola ${separarNombre(cli)[0]}, aquí tienes tu informe del ${op.anio}: todas tus evaluaciones, tus fotos y cómo mejoraste 📅💪` : `Hola ${separarNombre(cli)[0]}, aquí tienes tu informe de progreso 📈💪`;
  cli.informeEnviado = new Date().toISOString(); try { await put('clientes', cli); } catch (e) {}
  if (modo === 'ver') { const b = await pdfLibro(cvs); return descargar(b, nom + '.pdf'); }
  if (modo === 'img') { for (let i = 0; i < cvs.length; i++) await descargar(await new Promise(ok => cvs[i].toBlob(ok, 'image/jpeg', 0.92)), `${nom} ${i + 1}.jpg`); const num = numeroWA(cli.tel); if (num) PC ? pacman.abrirWhatsApp(num, txt) : window.open(`https://wa.me/${num}?text=${encodeURIComponent(txt)}`, '_blank'); return; }
  return enviarArchivo(cli, await pdfLibro(cvs), nom + '.pdf', txt);
}
function menuInforme(cid) {
  const cli = S.clientes[cid]; if (!cli) return toast('Abre primero la ficha de la clienta.');
  const ne = evalsDe(cid).length, nf = sesionesDe(cid).filter(s => Object.keys(s.fotos || {}).length).length;
  if (!ne) return toast('Esta clienta todavía no tiene evaluaciones guardadas.', 5000);
  const m = modal(`<h3>📈 Informe de progreso</h3><p class="mut" style="margin-top:0">Para <b>${esc(cli.nombre)}</b> · ${ne} evaluaciones · ${nf} sesiones de fotos${cli.informeEnviado ? ` · último enviado el ${esc(fmtF(cli.informeEnviado.slice(0, 10)))}` : ''}</p>
    <p class="small">Sale en <b>formato libro</b>: portada con su resumen, tabla de evaluaciones, gráficos de cómo cambió y sus fotos <b>antes y ahora</b> en orden de fechas. Las fotos se ven más nítidas (solo luz y enfoque, la cara y el cuerpo no se tocan).</p>
    <div style="display:grid;gap:10px"><button class="pri big" id="ip-pdf" style="background:#25a35a;border-color:#25a35a">📖 Enviar libro PDF por WhatsApp</button><button id="ip-ver">👀 Ver / descargar el PDF primero</button><button id="ip-img">🖼 Enviar como imágenes (una por página)</button><button id="ip-uno">📊 Solo el resumen en una imagen</button><button class="big" id="ip-reg">📋 Registro: sus últimas 4 evaluaciones (1 página)</button><button class="big" id="ip-anual">📅 Informe anual: todas sus evaluaciones, fotos y análisis</button><button data-cerrar>Cancelar</button></div>`);
  const ir2 = modo => () => { cerrar(); enviarInforme(cid, modo).catch(e => toast('No se pudo: ' + (e.message || e), 7000)); };
  m.querySelector('#ip-pdf').onclick = ir2('pdf'); m.querySelector('#ip-ver').onclick = ir2('ver'); m.querySelector('#ip-img').onclick = ir2('img'); m.querySelector('#ip-uno').onclick = () => { cerrar(); verInformeAvance(cli); };
  m.querySelector('#ip-reg').onclick = () => { cerrar(); enviarRegistro(cli); };
  m.querySelector('#ip-anual').onclick = () => { cerrar(); menuAnual(cid); };
}
// 📋 registro: sus últimas N evaluaciones seguidas en una sola página
async function imagenRegistro(cid, n = 4, hasta) {
  await cargarLib(LIB.h2c); const o = await datosInforme(cid, false, { ultimas: n, hasta }), box = $('#render');
  box.innerHTML = DISENOS.registroEvals(o)[0]; await Promise.all([...box.querySelectorAll('img')].map(im => im.complete ? 0 : new Promise(ok => { im.onload = im.onerror = ok; })));
  const cv = await aCanvas(box.querySelector('.ip'), 2); box.innerHTML = ''; return cv;
}
function enviarRegistro(cli, n = 4) {
  if (evalsDe(cli.id).filter(e => e.fecha).length < 2) return toast('Necesita al menos 2 evaluaciones para armar su registro.', 5000);
  elegirEnvio(cli, `📋 Registro de sus últimas ${n} evaluaciones`, () => imagenRegistro(cli.id, n), `Hola ${separarNombre(cli)[0]}, aquí tienes el registro de tus últimas evaluaciones 📋💪`, `Registro ${cli.nombre} ${C.hoy()}`.replace(/[^\p{L}\p{N} ._-]/gu, ''));
}
// 📅 informe anual: elige el año (o todo el proceso)
function menuAnual(cid) {
  const cli = S.clientes[cid], evs = evalsDe(cid).filter(e => e.fecha); if (!cli || !evs.length) return;
  const anios = [...new Set(evs.map(e => e.fecha.slice(0, 4)))].sort().reverse(), cuantas = a => evs.filter(e => e.fecha.startsWith(a + '-')).length;
  const m = modal(`<h3>📅 Informe anual</h3><p class="mut" style="margin-top:0">Para <b>${esc(cli.nombre)}</b>. Trae <b>todas</b> sus evaluaciones del año, sus fotos desde la primera hasta la última, cómo mejoró y un análisis escrito de su proceso, con una frase de ánimo distinta cada vez.</p>
    <div style="display:grid;gap:12px">${anios.map(a => `<div class="card" style="margin:0"><b>${a}</b> <span class="mut">· ${cuantas(a)} evaluaci${cuantas(a) > 1 ? 'ones' : 'ón'}</span><div class="row" style="margin-top:8px;gap:8px;flex-wrap:wrap"><button class="pri" data-an="${a}|pdf" style="background:#25a35a;border-color:#25a35a">📖 Enviar PDF por WhatsApp</button><button data-an="${a}|ver">👀 Ver / descargar</button></div></div>`).join('')}
    ${anios.length > 1 ? `<div class="card" style="margin:0"><b>Todo su proceso</b> <span class="mut">· ${evs.length} evaluaciones desde ${esc(fmtF(evs[0].fecha))}</span><div class="row" style="margin-top:8px;gap:8px;flex-wrap:wrap"><button class="pri" data-an="todo|pdf" style="background:#25a35a;border-color:#25a35a">📖 Enviar PDF por WhatsApp</button><button data-an="todo|ver">👀 Ver / descargar</button></div></div>` : ''}
    <button data-cerrar>Cancelar</button></div>`);
  m.querySelectorAll('[data-an]').forEach(b => b.onclick = () => { const [a, modo] = b.dataset.an.split('|'); cerrar();
    if (a !== 'todo' && cuantas(a) < 2) toast('Ese año tiene una sola evaluación: el informe saldrá sin comparación.', 5000);
    enviarInforme(cid, modo, a === 'todo' ? { todas: true, analisis: true } : { anio: a, analisis: true }).catch(e => toast('No se pudo: ' + (e.message || e), 7000)); });
}

/* =================== 📝 ORTOGRAFÍA: corrección automática al enviar + revisión con IA =================== */
// palabras del gimnasio y la nutrición que más se escriben mal o sin tilde (se corrige al enviar rutinas)
const ORTO = [[/\b(bicps|biseps|bisceps|bicpes|bicesp|biceps)\b/gi, 'bíceps'], [/\b(triceps|triseps|tricpes|trceps|tricep)\b/gi, 'tríceps'], [/\b(cuadriceps|cuadricep|cuadriseps|cuadricpes)\b/gi, 'cuádriceps'], [/\bgluteos\b/gi, 'glúteos'], [/\bgluteo\b/gi, 'glúteo'],
  [/\bmaquinas\b/gi, 'máquinas'], [/\bmaquina\b/gi, 'máquina'], [/\bextension\b/gi, 'extensión'], [/\b(extesniones|extenciones|estensiones)\b/gi, 'extensiones'], [/\bjalon\b/gi, 'jalón'], [/\belevacion\b/gi, 'elevación'], [/\babduccion\b/gi, 'abducción'], [/\baduccion\b/gi, 'aducción'],
  [/\b(trusth|trusht|trush|thrusth|trust)\b/gi, 'thrust'], [/\bmarillo\b/gi, 'martillo'], [/(?<!\p{L})ñaterales\b/giu, 'laterales'], [/\bpantorilla\b/gi, 'pantorrilla'], [/\bsentadila\b/gi, 'sentadilla'], [/\bbulgara\b/gi, 'búlgara'], [/\bfrances\b/gi, 'francés'], [/\beliptica\b/gi, 'elíptica'],
  [/\bdia\b/gi, 'día'], [/\bdias\b/gi, 'días'], [/\brepeticion\b/gi, 'repetición'], [/\btecnica\b/gi, 'técnica'], [/\brotacion\b/gi, 'rotación'], [/\bcompresion\b/gi, 'compresión'], [/\bposicion\b/gi, 'posición'], [/\babdomen bajo\b/gi, 'abdomen bajo'], [/\bisquiotibiales\b/gi, 'isquiotibiales'],
  [/\bbiserie\b/gi, 'biserie'], [/\btriserie\b/gi, 'triserie'], [/\b(aumetar|aumnetar)\b/gi, 'aumentar'], [/\bdescanzo\b/gi, 'descanso'], [/\bestiramientos\b/gi, 'estiramientos'], [/\bmusculo\b/gi, 'músculo'], [/\bmusculos\b/gi, 'músculos'], [/\bproteina\b/gi, 'proteína'], [/\bplatano\b/gi, 'plátano']];
const conCaso = (orig, rep) => orig === orig.toUpperCase() && orig.length > 1 ? rep.toUpperCase() : orig[0] === orig[0].toUpperCase() ? rep[0].toUpperCase() + rep.slice(1) : rep;
const ortoTxt = t => { let x = String(t ?? ''); if (!x) return x; for (const [re, rep] of ORTO) x = x.replace(re, m => conCaso(m, rep)); return x; };
function ortoRutina(r) { for (const k of ['titulo', 'objetivo', 'precauciones', 'notas']) if (r[k]) r[k] = ortoTxt(r[k]); for (const d of r.dias || []) { d.nombre = ortoTxt(d.nombre); for (const it of d.items || []) for (const k of ['nombre', 'detalle', 'indic', 'nota']) if (it[k]) it[k] = ortoTxt(it[k]); } return r; }
// 📝 revisa TODO el texto con la IA (o con el diccionario si no hay IA) y te muestra los cambios para aprobarlos
async function revisarOrtografia(tipo) {
  const obj = tipo === 'rutina' ? RT : ED; if (!obj) return;
  const campos = []; const add = (o, k) => { if (o && typeof o[k] === 'string' && o[k].trim()) campos.push([o, k]); };
  if (tipo === 'rutina') { ['titulo', 'objetivo', 'precauciones', 'notas'].forEach(k => add(obj, k)); for (const d of obj.dias || []) { add(d, 'nombre'); for (const it of d.items || []) ['nombre', 'detalle', 'indic', 'nota'].forEach(k => add(it, k)); } }
  else { ['titulo', 'notas', 'cabeceraTxt'].forEach(k => add(obj, k)); for (const d of obj.dias || []) { add(d, 'nombre'); for (const cm of d.comidas || []) { add(cm, 'nombre'); for (const it of cm.items || []) ['txt', 'nota', 'libre', 'n'].forEach(k => add(it, k)); } } }
  const textos = [...new Set(campos.map(([o, k]) => o[k]))]; if (!textos.length) return toast('No hay texto para revisar.');
  toast('📝 Revisando la ortografía…', 30000);
  let cambios = textos.map(t => ({ de: t, a: ortoTxt(t) })).filter(x => x.a !== x.de);
  if (iaLista()) { try { const r = await iaPedir(`Corrige la ORTOGRAFÍA, las tildes y los errores de tipeo de estos textos de una ${tipo} de gimnasio en español (Bolivia). Mantén el sentido, los números, las cantidades y el formato; no cambies nombres propios ni marcas; usa los nombres correctos de ejercicios y alimentos (bíceps, tríceps, cuádriceps, hip thrust, jalón, máquina…). Devuelve SOLO los que cambian. JSON {"cambios":[{"de":"texto original EXACTO","a":"texto corregido"}]}\nTEXTOS: ${JSON.stringify(textos.slice(0, 400))}`, { temp: 0, sensible: false, largo: textos.length > 120 });
    const set = new Set(textos), m = new Map(cambios.map(x => [x.de, x.a])); for (const x of r.cambios || []) if (set.has(x.de) && x.a && x.a !== x.de) m.set(x.de, String(x.a)); cambios = [...m].map(([de, a]) => ({ de, a })); } catch (e) { console.warn('orto', e); } }
  toast('', 1);
  if (!cambios.length) return toast('✅ Ortografía revisada: está todo bien escrito.', 4000);
  const md = modal(`<h3>📝 Ortografía · ${cambios.length} corrección${cambios.length > 1 ? 'es' : ''}</h3><p class="small mut" style="margin-top:0">Desmarca la que no quieras cambiar.</p><div style="max-height:55vh;overflow:auto">${cambios.map((x, i) => `<label class="row" style="align-items:flex-start;gap:8px;margin:6px 0"><input type="checkbox" data-oc="${i}" checked><span><s style="color:#c0392b">${esc(x.de)}</s><br><b style="color:#2b8a3e">${esc(x.a)}</b></span></label>`).join('')}</div>
    <div class="row" style="margin-top:10px"><button class="pri" id="oc-ok">✔ Aplicar correcciones</button><button data-cerrar>Cancelar</button></div>`);
  md.querySelector('#oc-ok').onclick = () => { const ok = new Map(cambios.filter((x, i) => md.querySelector(`[data-oc="${i}"]`).checked).map(x => [x.de, x.a])); let n = 0;
    for (const [o, k] of campos) if (ok.has(o[k])) { o[k] = ok.get(o[k]); n++; }
    cerrar(); if (tipo === 'rutina') { renderRutina(); rmarcar(); } else { renderEditor(); marcar(); } toast(`✅ ${n} texto${n === 1 ? '' : 's'} corregido${n === 1 ? '' : 's'}`); };
}
async function imagenesLibro(r) {
  await cargarLib(LIB.h2c); const cli = S.clientes[r.cid], sexo = cli?.sexo === 'H' ? 'H' : 'M', rv = { sin: [] };
  const rr = ortoRutina(JSON.parse(JSON.stringify(r)));
  for (const d of rr.dias) for (const it of d.items) if (it.tipo === 'ej') { const f = figuraEj(it, sexo); it._fig = f?.u; if (!f) rv.sin.push(it.nombre); }
  window.REV_RUT = { sin: [...new Set(rv.sin.map(x => x.replace(/^./, c => c.toUpperCase())))], sexo };
  const pags = DISENOS.rutinaLibro(rr, { sexo, cliente: cli?.nombre || r.titulo || '', cel: cfg().telLibro || '62275500', objetivo: r.objetivo, inicio: fmtF(r.inicio), fin: finRutina(r) ? fmtF(finRutina(r)) : '' });
  try { await Promise.all(['800 16px Manrope', '500 16px Inter'].map(f => document.fonts.load(f))); } catch (e) {}
  const out = [], box = $('#render');
  for (const h of pags) { box.innerHTML = h; await Promise.all([...box.querySelectorAll('img')].map(im => im.complete ? 0 : new Promise(ok => { im.onload = im.onerror = ok; }))); const pg = box.querySelector('.lb'), R0 = pg.getBoundingClientRect(); const links = [...pg.querySelectorAll('[data-url]')].map(a => { const q = a.getBoundingClientRect(); return { x: q.left - R0.left, y: q.top - R0.top, w: q.width, h: q.height, url: a.dataset.url }; }); const cv = await aCanvas(pg, 2); cv._links = links; cv._ancho = R0.width; out.push(cv); }
  box.innerHTML = ''; return out;
}
async function fotoUnica(r) {
  await cargarLib(LIB.h2c); const cli = S.clientes[r.cid], sexo = cli?.sexo === 'H' ? 'H' : 'M', rr = ortoRutina(JSON.parse(JSON.stringify(r)));
  for (const d of rr.dias) for (const it of d.items) if (it.tipo === 'ej') it._fig = figuraEj(it, sexo)?.u;
  const h = DISENOS.rutinaUnaFoto(rr, { sexo, cliente: cli?.nombre || r.titulo || '', cel: cfg().telLibro || '62275500', objetivo: r.objetivo, inicio: fmtF(r.inicio), fin: finRutina(r) ? fmtF(finRutina(r)) : '' });
  try { await Promise.all(['800 16px Manrope', '700 16px "Barlow Condensed"', 'italic 900 16px Montserrat'].map(f => document.fonts.load(f))); } catch (e) {}
  const box = $('#render'); box.innerHTML = h; await Promise.all([...box.querySelectorAll('img')].map(im => im.complete ? 0 : new Promise(ok => { im.onload = im.onerror = ok; })));
  const el = box.querySelector('.lb'), esc2 = Math.min(2, 4096 / el.offsetHeight, 2400 / el.offsetWidth); const cv = await aCanvas(el, Math.max(1, esc2)); box.innerHTML = ''; return cv;
}
async function pdfLibro(cvs) { await cargarLib(LIB.pdf); const w = 210; let pdf = null;
  for (const cv of cvs) { const h = w * cv.height / cv.width, ori = h < w ? 'landscape' : 'portrait'; if (!pdf) pdf = new jspdf.jsPDF({ unit: 'mm', format: [w, h], orientation: ori }); else pdf.addPage([w, h], ori); pdf.addImage(cv.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, w, h); const k = w / (cv._ancho || 1024); for (const l of cv._links || []) pdf.link(l.x * k, l.y * k, l.w * k, l.h * k, { url: l.url }); }
  return pdf.output('blob'); }
const modeloRut = r => (r.modeloV2 && r.modelo) || (cfg().libroV2 && cfg().modeloRutina) || 'libro';
const nombreLibro = r => `Rutina ${nombreCli(r.cid) || r.titulo || ''}`.trim().replace(/[^\p{L}\p{N} ._-]/gu, '');
function htmlRevRut() { const v = window.REV_RUT; if (!v) return ''; return `<div class="card" style="margin:0 0 10px;padding:10px 12px;border-left:5px solid ${v.sin.length ? '#f08c00' : '#2b8a3e'};font-size:14px"><b>✔ Revisé la rutina</b><br>${v.sin.length ? `🏋 ${v.sin.length} ejercicio(s) sin figura de ${v.sexo === 'H' ? 'hombre' : 'mujer'} (sale un dibujo): ${v.sin.map(esc).join(', ')}.<br>Súbelas en «🏋 Mis figuras de ejercicios» con el nombre del ejercicio y «${v.sexo === 'H' ? 'hombre' : 'mujer'}», ej. <b>«${esc(v.sin[0])} ${v.sexo === 'H' ? 'hombre' : 'mujer'}.png»</b>` : `✅ Todos los ejercicios tienen su figura de ${v.sexo === 'H' ? 'hombre' : 'mujer'}`}</div>`; }
async function enviarLibro(r, modo) {
  const cli = S.clientes[r.cid]; if (!cli) return toast('Elige la clienta de esta rutina para enviarla.', 5000);
  toast('📖 Armando el libro de la rutina…', 15000); const cvs = await imagenesLibro(r), nom = nombreLibro(r), txt = `Hola ${separarNombre(cli)[0]}, aquí tienes tu rutina 💪📖`;
  const rec = S.rutinas[r.id]; if (rec) { rec.enviado = new Date().toISOString(); await put('rutinas', rec); }
  if (modo === 'img') { for (let i = 0; i < cvs.length; i++) await descargar(await new Promise(ok => cvs[i].toBlob(ok, 'image/jpeg', 0.92)), `${nom} dia ${i + 1}.jpg`); const num = numeroWA(cli.tel); if (num) PC ? pacman.abrirWhatsApp(num, txt) : window.open(`https://wa.me/${num}?text=${encodeURIComponent(txt)}`, '_blank'); return; }
  return enviarArchivo(cli, await pdfLibro(cvs), nom + '.pdf', txt);
}
function menuEnvioLibro(r) {
  const cli = S.clientes[r.cid]; if (!cli) return toast('Elige la clienta de esta rutina para enviarla.', 5000);
  const m = modal(`<h3>📖 Enviar rutina en libro</h3><p class="mut" style="margin-top:0">Para <b>${esc(cli.nombre)}</b>${r.enviado ? ` · última vez enviada el ${esc(fmtF(r.enviado.slice(0, 10)))}` : ''}</p><div style="display:grid;gap:10px"><button class="pri big" id="el-pdf" style="background:#25a35a;border-color:#25a35a">📖 Enviar libro PDF por WhatsApp (recomendado)</button><button class="big" id="el-uno">🖼 Una sola foto con toda la rutina (si no usa PDF)</button><button class="big" id="el-img">🖼 Enviar como imágenes (una por día)</button><button data-cerrar>Cancelar</button></div>`);
  m.querySelector('#el-pdf').onclick = () => { cerrar(); enviarLibro(r, 'pdf').catch(e => toast('No se pudo: ' + e.message, 6000)); };
  m.querySelector('#el-uno').onclick = async () => { cerrar(); try { toast('🖼 Armando la foto de la rutina…', 15000); const cv = await fotoUnica(r); const rec = S.rutinas[r.id]; if (rec) { rec.enviado = new Date().toISOString(); await put('rutinas', rec); } enviarCanvas(cli, cv, `Hola ${separarNombre(cli)[0]}, aquí tienes tu rutina 💪`, nombreLibro(r)); } catch (e) { toast('No se pudo: ' + e.message, 6000); } };
  m.querySelector('#el-img').onclick = () => { cerrar(); enviarLibro(r, 'img').catch(e => toast('No se pudo: ' + e.message, 6000)); };
}
// 🏋 mis figuras de ejercicios (el nombre del archivo es el ejercicio; «hombre»/«mujer» en el nombre)
function verFigurasEj() {
  const fs = figurasPropias().sort((a, b) => a.titulo.localeCompare(b.titulo));
  const m = modal(`<div class="row" style="margin-bottom:8px"><h3 style="margin:0 auto 0 0">🏋 Mis figuras de ejercicios (${fs.length})</h3><label class="pri btnfile">➕ Cargar imágenes de ejercicios<input type="file" id="fg-sub" accept="image/*,.jpg,.jpeg,.png,.webp,.gif,.bmp" multiple class="vh"></label><button data-cerrar>Cerrar</button></div>
    <p class="small mut" style="margin-top:0">Sube <b>todas de una vez</b>. El nombre del archivo es el ejercicio y si es de hombre o mujer: «sentadilla hombre.png», «dominadas mujer.jpg». Pacman las pone solas en el libro según el sexo de la clienta o cliente.</p>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px">${fs.map(d => `<div style="text-align:center"><img src="${d.img}" alt="" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px"><div class="small"><b>${esc(d.titulo)}</b> ${d.sexo === 'H' ? '👨' : d.sexo === 'M' ? '👩' : '👫'}</div><button class="mini del" data-fgdel="${esc(d.id)}">✕</button></div>`).join('')}</div>`, true);
  m.querySelector('#fg-sub').onchange = async e => { const fs2 = [...e.target.files]; let n = 0; toast(`Guardando ${fs2.length} figura(s)…`, 20000);
    for (const f of fs2) { if (!/^image\//.test(f.type) || /heic|heif/i.test(f.type + f.name)) { toast(`«${f.name}» no es una imagen que el navegador pueda abrir (usa JPG, PNG o WEBP).`, 5000); continue; }
      let nom = tituloDeArchivo(f.name);
      if ((!nom || !/\b(hombre|mujer|varon|chica|chico)\b/i.test(nrmE(nom))) && iaLista()) { try { const img = await achicarFoto(f, 512); const r = await iaPedir('Mira esta imagen de un ejercicio de gimnasio. Responde JSON {"ejercicio":"nombre corto en español como se dice en un gimnasio de Bolivia (ej. sentadilla, prensa, jalón al pecho, hip thrust)","sexo":"hombre" o "mujer"}.' + (nom ? ' El archivo se llama «' + nom + '»: respeta ese nombre si coincide.' : ''), { imagen: img, json: true, temp: 0.1 }); if (r?.ejercicio) nom = `${nom && !/^\d/.test(nom) ? nom : r.ejercicio} ${r.sexo === 'hombre' ? 'hombre' : 'mujer'}`.replace(/\s+/g, ' ').trim(); } catch (er) {} }
      if (!nom) nom = (await pedir(`¿Qué ejercicio es? (${f.name}) — agrega «hombre» o «mujer»`, ''))?.trim(); if (!nom) continue; const t = nrmE(nom), sexo = /\b(hombre|varon|chico|man)\b/.test(t) ? 'H' : /\b(mujer|chica|woman)\b/.test(t) ? 'M' : '';
      const ya = figurasPropias().find(d => nrmE(d.titulo) === t); try { await put('documentos', { id: ya?.id || 'fg' + nid(), tipo: 'figura', titulo: nom, sexo, img: await achicarFoto(f, 420), fecha: C.hoy() }); n++; } catch (er) {} }
    toast(`🏋 ${n} figura(s) guardadas.`, 4000); verFigurasEj(); };
  m.onclick = async e => { const b = e.target.closest('[data-fgdel]'); if (b) { await del('documentos', b.dataset.fgdel); verFigurasEj(); } };
}
// 📥 rutina desde foto, PDF o Word (la IA la pasa a tu formato)
async function rutinaDeArchivo(f) {
  if (/\.xlsx?$/i.test(f.name)) return null;
  let texto = '', imagen = null;
  if (/^image\//.test(f.type)) imagen = await new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = no; fr.readAsDataURL(f); });
  else texto = await leerArchivoTexto(f);
  if (!iaLista()) throw new Error('Para leer fotos, PDF o Word conecta la IA de Google en Ajustes (gratis). El Excel se lee sin IA.');
  const p = `Convierte esta rutina de gimnasio a JSON EXACTO, sin inventar ni cambiar nada. Formato: {"cliente":"","objetivo":"","inicio":"AAAA-MM-DD o vacío","duracion":número de días o 0,"precauciones":"","notas":"","dias":[{"nombre":"Día 1","items":[{"tipo":"cardio","nombre":"Calentamiento 5 min"},{"tipo":"grupo","nombre":"Glúteo"},{"tipo":"ej","nombre":"abductores","detalle":"máquina","series":["25","25","25"],"pesos":["","",""],"indic":"activación"}]}]}. «series» son las repeticiones de cada serie como texto; «indic» las observaciones (biserie, tiempo 2/3…). Respeta los nombres de los días tal cual («Día 2 y 6»).` + (texto ? '\n\nRUTINA:\n' + texto.slice(0, 12000) : '');
  const r = await iaPedir(p, { imagen, json: true, temp: 0.1 });
  if (!r?.dias?.length) throw new Error('No encontré una rutina en ese archivo.');
  r.dias.forEach(d => d.items = (d.items || []).map(i => ({ ...i, series: (i.series || []).map(String) })));
  return r;
}
// 🔁 clonar con otro nombre, objetivo y fechas
function clonarRutina(id) {
  const r0 = S.rutinas[id]; if (!r0) return; const cs = clientesActivos().sort(porNombre);
  const m = modal(`<h3>🔁 Clonar rutina</h3><p class="mut" style="margin-top:0">«${esc(r0.titulo || 'Rutina')}» con otros datos:</p><div class="grid2">
    <label>Para<select id="cl-c"><option value="">Sin cliente (modelo)</option>${cs.map(c => `<option value="${esc(c.id)}"${c.id === r0.cid ? ' selected' : ''}>${esc(c.nombre)}</option>`).join('')}</select></label><label>Nombre de la rutina<input id="cl-t" value="${esc((r0.titulo || 'Rutina').replace(/\s*\(copia\)$/, ''))}"></label>
    <label>Objetivo<input id="cl-o" value="${esc(r0.objetivo || '')}"></label><label>Precaución<input id="cl-p" value="${esc(r0.precauciones || '')}"></label><label>Inicio<input type="date" id="cl-i" value="${C.hoy()}"></label><label>Duración (días)<input type="number" id="cl-d" value="${esc(r0.duracion || 30)}"></label></div>
    <div class="row" style="margin-top:12px;gap:8px"><button class="pri" id="cl-ok">🔁 Clonar y abrir</button><button data-cerrar>Cancelar</button></div>`);
  m.querySelector('#cl-ok').onclick = async () => { const r = JSON.parse(JSON.stringify(r0)); Object.assign(r, { id: nid(), cid: m.querySelector('#cl-c').value, titulo: m.querySelector('#cl-t').value.trim() || r0.titulo, objetivo: m.querySelector('#cl-o').value.trim(), precauciones: m.querySelector('#cl-p').value.trim(), inicio: m.querySelector('#cl-i').value || C.hoy(), duracion: +m.querySelector('#cl-d').value || r0.duracion, mod: new Date().toISOString() }); delete r.enviado; cerrar(); await put('rutinas', r); toast('🔁 Rutina clonada'); ir('r-' + r.id); };
}
function listaRutinas(arr, conCliente) {
  return arr.length ? arr.map(r => `<div class="it"><b>${esc(r.titulo || 'Rutina')}${conCliente ? ' — ' + esc(nombreCli(r.cid)) : ''}</b><span class="mut small">${esc(fmtF(r.inicio))} · ${(r.dias || []).length} día(s) · ${(r.dias || []).reduce((s, d) => s + d.items.filter(i => i.tipo === 'ej').length, 0)} ejercicios</span>
    <button class="mini" data-rabrir="${esc(r.id)}">Abrir</button>${r.cid ? `<button class="mini" data-renv="${esc(r.id)}" style="background:#25a35a;border-color:#25a35a;color:#fff">${r.enviado ? '🔁 Reenviar' : '📤 Enviar'}</button>` : ''}<button class="mini" data-rclon="${esc(r.id)}">🔁 Clonar</button><button class="mini del" data-rborrar="${esc(r.id)}" aria-label="Eliminar">✕</button></div>`).join('') : '<div class="card">Aún no hay rutinas.</div>';
}
const renderRutinas = () => {
  const ms = Object.values(S.rutinas).filter(r => !r.cid).sort((a, b) => (a.titulo || '').localeCompare(b.titulo || '', 'es', { numeric: true }));
  $('#ru-modelos').innerHTML = ms.length ? `<div class="card" style="margin-bottom:14px;border-left:5px solid #f08c00"><h3 style="margin:0 0 8px">⭐ Mis rutinas modelo (${ms.length})</h3><div style="display:grid;gap:6px">${ms.map(r => `<div class="dh"><span><b>${esc(r.titulo || 'Rutina')}</b> <span class="mut small">· ${(r.dias || []).length} días · ${(r.dias || []).reduce((n, d) => n + d.items.filter(i => i.tipo === 'ej').length, 0)} ejercicios</span></span><span class="row" style="gap:6px"><button class="mini" data-rabrir="${esc(r.id)}">👁 Ver</button><button class="mini pri" data-rusar="${esc(r.id)}">👤 Usar para una clienta</button><button class="mini del" data-rborrar="${esc(r.id)}" aria-label="Eliminar">✕</button></span></div>`).join('')}</div></div>` : '';
  $('#ru-lista').innerHTML = listaRutinas(Object.values(S.rutinas).filter(r => r.cid).sort((a, b) => (b.mod || '').localeCompare(a.mod || '')), true);
};
$('#ru-figuras').onclick = () => verFigurasEj();
$('#ru-modfiles').addEventListener('change', async e => {
  const fs = [...e.target.files]; let n = 0; toast(`⭐ Cargando ${fs.length} rutina(s) modelo…`, 30000);
  for (const f of fs) { try { let rs = [];
      if (/\.xlsx?$/i.test(f.name)) { await cargarLib(LIB.xlsx); const wb = XLSX.read(await f.arrayBuffer(), { cellDates: true }); for (const sn of wb.SheetNames) { const r = C.leerRutinaExcel(XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: true, defval: null })); if (r) rs.push(r); } }
      else rs = [await rutinaDeArchivo(f)];
      for (const r of rs) { const t = f.name.replace(/\.\w+$/, '').replace(/[_]+/g, ' ').trim(); await put('rutinas', { id: nid(), cid: '', titulo: t + (rs.length > 1 ? ' ' + (rs.indexOf(r) + 1) : ''), inicio: C.hoy(), duracion: r.duracion || 30, objetivo: r.objetivo || '', precauciones: r.precauciones || '', dias: r.dias, notas: r.notas || '', mod: new Date().toISOString() }); n++; }
    } catch (err) { toast(`«${f.name}»: ${err.message}`, 6000); } }
  e.target.value = ''; toast(`⭐ ${n} rutina(s) modelo guardadas. Están arriba en «Mis rutinas modelo»: toca 🔁 Clonar para dársela a una clienta.`, 7000); renderRutinas();
});
$('#ru-modelos').addEventListener('click', e => { accionRutina(e); const b = e.target.closest('[data-rusar]'); if (b) usarModelo('rutina', b.dataset.rusar); });
const renderRutinasCli = () => { $('#cr-lista').innerHTML = `<div class="dl">${listaRutinas(rutinasDe(CUR))}</div>`; };
async function accionRutina(e) {
  { const b = e.target.closest('[data-renv]'); if (b) return menuEnvioLibro(S.rutinas[b.dataset.renv]); const c = e.target.closest('[data-rclon]'); if (c) return clonarRutina(c.dataset.rclon); }
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.rabrir) ir('r-' + b.dataset.rabrir);
  if (b.dataset.rdup) { const r = JSON.parse(JSON.stringify(S.rutinas[b.dataset.rdup])); r.id = nid(); r.titulo = (r.titulo || 'Rutina') + ' (copia)'; r.inicio = C.hoy(); r.mod = new Date().toISOString(); await put('rutinas', r); ir('r-' + r.id); }
  if (b.dataset.rborrar) { const r = S.rutinas[b.dataset.rborrar]; if (await confirmar('Eliminar rutina', `Se eliminará «${r.titulo || 'Rutina'}».`)) { await del('rutinas', r.id); cambio(); } }
}
$('#ru-lista').addEventListener('click', accionRutina);
$('#cr-lista').addEventListener('click', accionRutina);
function nuevaRutina(cid, base) {
  const n = rutinasDe(cid).length + 1;
  const r = base || { titulo: 'Rutina ' + n, inicio: C.hoy(), duracion: 30, objetivo: '', precauciones: '', dias: [{ nombre: 'Día 1', items: [{ tipo: 'cardio', nombre: 'Calentamiento 5 min' }] }], notas: 'Realizar estiramientos de los músculos trabajados.' };
  Object.assign(r, { id: nid(), cid: cid || '', mod: new Date().toISOString() });
  put('rutinas', r); ir('r-' + r.id);
}
$('#cr-nueva').onclick = () => nuevaRutina(CUR);
$('#ru-nueva').onclick = () => {
  const cs = clientesActivos().sort(porNombre);
  const b = modal(`<h3>Nueva rutina</h3><label>¿Para qué cliente?<select id="m-cli"><option value="">Sin cliente (plantilla)</option>${cs.map(c => `<option value="${esc(c.id)}">${esc(c.nombre)}</option>`).join('')}</select></label><div class="row" style="margin-top:14px"><button class="pri" id="m-ok">Crear</button><button data-cerrar>Cancelar</button></div>`);
  b.querySelector('#m-ok').onclick = () => { const v = b.querySelector('#m-cli').value; cerrar(); nuevaRutina(v); };
};
$('#ru-importar').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  if (!/\.xlsx?$/i.test(f.name)) { try { toast('🤖 Leyendo la rutina…', 20000); const r = await rutinaDeArchivo(f); await importarRutina(r, f.name); } catch (err) { toast(err.message, 7000); } e.target.value = ''; return; }
  try {
    await cargarLib(LIB.xlsx);
    const wb = XLSX.read(await f.arrayBuffer(), { cellDates: true });
    let hechas = 0;
    for (const sn of wb.SheetNames) {
      const r = C.leerRutinaExcel(XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: true, defval: null }));
      if (!r) continue;
      await importarRutina(r, f.name); hechas++;
    }
    if (!hechas) toast('No encontré una rutina en ese Excel (busco columnas «Serie 1, Serie 2…»).', 6000);
  } catch (err) { toast('No se pudo leer: ' + err.message, 6000); }
  e.target.value = '';
});
async function importarRutina(r, archivo) {
  const nn = C.norm(r.cliente);
  let c = Object.values(S.clientes).find(x => C.norm(x.nombre) === nn) || Object.values(S.clientes).find(x => nn && C.norm(x.nombre).split(' ')[0] === nn.split(' ')[0] && C.norm(x.nombre).split(' ').at(-1) === nn.split(' ').at(-1));
  if (!c && r.cliente) { c = { id: nid(), nombre: r.cliente, carnet: '', sexo: 'M', objetivo: 'bajar', ajuste: -15, factor: 1.2, protKg: 1.6, comidas: 5, grasaKcal: 25, formula: 'iom', creado: C.hoy() }; await put('clientes', c); }
  const t = (archivo || '').replace(/\.\w+$/, '').replace(/rutina/i, 'Rutina').trim();
  const rut = { titulo: t || 'Rutina importada', inicio: r.inicio || C.hoy(), duracion: r.duracion || 30, objetivo: r.objetivo, precauciones: r.precauciones, dias: r.dias, notas: r.notas };
  rut.id = nid(); rut.cid = c?.id || ''; rut.mod = new Date().toISOString();
  await put('rutinas', rut); toast(`Rutina importada${c ? ' para ' + c.nombre : ''}`); ir('r-' + rut.id);
}

function abrirRutina(id) {
  const r = S.rutinas[id];
  if (!r) { $('#rt-h').textContent = 'Rutina no encontrada'; RT = null; return; }
  RT = JSON.parse(JSON.stringify(r)); RDIA = 0;
  const cs = clientesActivos().sort(porNombre);
  $('#rt-cli').innerHTML = `<option value="">Sin cliente (plantilla)</option>` + cs.map(c => `<option value="${esc(c.id)}"${c.id === RT.cid ? ' selected' : ''}>${esc(c.nombre)}</option>`).join('');
  $('#rt-titulo').value = RT.titulo || ''; $('#rt-inicio').value = RT.inicio || C.hoy(); $('#rt-dur').value = RT.duracion || '';
  $('#rt-obj').value = RT.objetivo || ''; $('#rt-prec').value = RT.precauciones || ''; $('#rt-notas').value = RT.notas || ''; $('#rt-guardado').textContent = '';
  $('#rt-ejs').innerHTML = [...new Set([...EJERCICIOS, ...Object.values(S.rutinas).flatMap(x => (x.dias || []).flatMap(d => d.items.filter(i => i.tipo === 'ej').map(i => i.nombre)))])].sort().map(x => `<option value="${esc(x)}">`).join('');
  renderRutina();
}
const finRutina = r => { if (!r.inicio || !r.duracion) return ''; const d = new Date(r.inicio + 'T12:00'); d.setDate(d.getDate() + +r.duracion); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
function alertaEjHTML(it, i, sal) {
  if (!sal.length || it.tipo !== 'ej' || !it.nombre) return '';
  return SALUD.alertasEjercicio(it.nombre + ' ' + (it.detalle || ''), sal, it.series).map((a, k) => `<div class="al-r">⚠ <b>${esc(a.m)}</b><span>Opción más segura: ${esc(a.alt)}</span><button class="mini" data-ralt="${i}|${k}">Cambiar por esta</button></div>`).join('');
}
const salRT = () => saludDe(S.clientes[RT?.cid]);
function renderRutina() {
  if ($('#rt-modelo')) $('#rt-modelo').value = modeloRut(RT);
  { const c = S.clientes[RT.cid]; $('#rt-salud').innerHTML = c ? bannerSalud(c, 'rutina') : ''; }
  const sal = salRT();
  $('#rt-h').textContent = (RT.titulo || 'Rutina') + (RT.cid ? ' — ' + nombreCli(RT.cid) : '');
  $('#rt-fin').textContent = finRutina(RT) ? 'Termina el ' + fmtF(finRutina(RT)) : '';
  $('#rt-dias').innerHTML = RT.dias.map((d, i) => `<button class="mini ${i === RDIA ? 'on' : ''}" data-rdia="${i}">${esc(d.nombre || 'Día ' + (i + 1))}</button>`).join('')
    + `<button class="mini" data-racc="add">+ Día</button><button class="mini" data-racc="dup">Duplicar día</button><button class="mini" data-racc="ren">Renombrar</button>${RT.dias.length > 1 ? '<button class="mini del" data-racc="del">Quitar día</button>' : ''}`;
  const dia = RT.dias[RDIA];
  $('#rt-items').innerHTML = dia.items.map((it, i) => {
    const mover = `<span class="mv"><button class="mini" data-rmv="${i}|-1" aria-label="Subir">↑</button><button class="mini" data-rmv="${i}|1" aria-label="Bajar">↓</button><button class="mini del" data-rdel="${i}" aria-label="Quitar">✕</button></span>`;
    if (it.tipo === 'grupo') return `<div class="ri grupo"><input data-rf="${i}|nombre" value="${esc(it.nombre)}" aria-label="Grupo muscular">${mover}</div>`;
    if (it.tipo !== 'ej') return `<div class="ri ${it.tipo}"><span class="ico">${it.tipo === 'cardio' ? '🏃' : '📝'}</span><input data-rf="${i}|nombre" value="${esc(it.nombre)}" placeholder="${it.tipo === 'cardio' ? 'Ej. Elíptica 30 a 40 min' : 'Indicación'}">${mover}</div>`;
    return `<div class="ri ej">
      <div class="r1"><input list="rt-ejs" data-rf="${i}|nombre" value="${esc(it.nombre)}" placeholder="Ejercicio" class="nom"><input data-rf="${i}|detalle" value="${esc(it.detalle || '')}" placeholder="Detalle (máquina, agarre…)">${mover}</div>
      <div class="r2"><label class="sr">Series<input data-rf="${i}|series" value="${esc(C.textoSeries(it.series))}" placeholder="20/20/15/12"></label>
        <span class="chips">${PRESETS.map(p => `<button data-rpre="${i}|${p}">${p.replace('x', '×')}</button>`).join('')}</span></div>
      <div class="r2"><label class="sr">Peso<input data-rf="${i}|peso" value="${esc(it.peso || '')}" placeholder="kg (opcional)"></label><label class="sr">Descanso<select data-rf="${i}|descanso">${['', '30 s', '45 s', '60 s', '90 s', '2 min', '3 min'].map(v => `<option${v === (it.descanso || '') ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
        <input data-rf="${i}|indic" value="${esc(it.indic || '')}" placeholder="Indicación (opcional)" style="flex:1">
        <label class="mini btnfile" title="Foto de cómo se hace (opcional)">${it.fotoMini ? `<img src="${it.fotoMini}" alt="">` : '📷 Foto'}<input type="file" accept="image/*" class="vh" data-rfoto="${i}"></label>
        <button class="mini" data-rvid="${i}" title="Copia el enlace de YouTube y toca aquí" style="${it.video ? 'background:#fff3bf;border-color:#d8b45a' : ''}">${it.video ? '▶ Video ✓' : '📋 Pegar video YouTube'}</button></div>
      <div data-ral="${i}">${alertaEjHTML(it, i, sal)}</div>
    </div>`;
  }).join('') || '<p class="mut">Este día no tiene ejercicios. Usa los botones de abajo.</p>';
  $('#rt-grupos').innerHTML = GRUPOS_R.map(g => `<button data-rgrupo="${esc(g)}">${esc(g)}</button>`).join('');
}
const guardarRutinaD = debounce(async () => { if (!RT) return; RT.mod = new Date().toISOString(); try { await put('rutinas', RT); $('#rt-guardado').textContent = 'Guardado ✓'; } catch (e) { $('#rt-guardado').textContent = 'Sin guardar'; } }, 900);
function rmarcar() { $('#rt-guardado').textContent = 'Guardando…'; guardarRutinaD(); }
[['#rt-titulo', 'titulo'], ['#rt-obj', 'objetivo'], ['#rt-prec', 'precauciones'], ['#rt-notas', 'notas'], ['#rt-inicio', 'inicio'], ['#rt-dur', 'duracion']].forEach(([s, k]) => $(s).addEventListener('input', e => { RT[k] = k === 'duracion' ? (+e.target.value || '') : e.target.value; rmarcar(); if (k === 'titulo' || k === 'inicio' || k === 'duracion') { $('#rt-h').textContent = (RT.titulo || 'Rutina') + (RT.cid ? ' — ' + nombreCli(RT.cid) : ''); $('#rt-fin').textContent = finRutina(RT) ? 'Termina el ' + fmtF(finRutina(RT)) : ''; } }));
$('#rt-cli').onchange = e => {
  RT.cid = e.target.value;
  const sal = salRT().filter(i => i.nivel !== 'antecedente');
  if (sal.length && !RT.precauciones) { RT.precauciones = sal.map(i => i.l).join(', '); $('#rt-prec').value = RT.precauciones; }
  rmarcar(); renderRutina();
};
$('#rt-objs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; RT.objetivo = b.textContent; $('#rt-obj').value = RT.objetivo; rmarcar(); });
$('#rt-durs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; RT.duracion = +b.dataset.d; $('#rt-dur').value = RT.duracion; rmarcar(); renderRutina(); });
$('#rt-volver').onclick = () => history.length > 1 ? history.back() : ir('rutinas');
$('#rt-dias').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.rdia) { RDIA = +b.dataset.rdia; renderRutina(); return; }
  const a = b.dataset.racc;
  if (a === 'add') { RT.dias.push({ nombre: 'Día ' + (RT.dias.length + 1), items: [] }); RDIA = RT.dias.length - 1; }
  if (a === 'dup') { const d = JSON.parse(JSON.stringify(RT.dias[RDIA])); d.nombre += ' (copia)'; RT.dias.splice(RDIA + 1, 0, d); RDIA++; }
  if (a === 'del') { const d = RT.dias[RDIA], n = d.items.filter(x => x.tipo === 'ej').length; if (n && !await confirmar('Quitar día', `Se quitará «${d.nombre || 'Día ' + (RDIA + 1)}» con sus ${n} ejercicios.`, 'Quitar')) return; RT.dias.splice(RDIA, 1); RDIA = Math.max(0, RDIA - 1); }
  if (a === 'ren') {
    const m = modal(`<h3>Nombre del día</h3><input id="m-n" value="${esc(RT.dias[RDIA].nombre)}" placeholder="Ej. Día 3 y 6 — Pierna"><div class="row" style="margin-top:12px"><button class="pri" id="m-ok">Guardar</button><button data-cerrar>Cancelar</button></div>`);
    const ok = () => { RT.dias[RDIA].nombre = m.querySelector('#m-n').value.trim() || RT.dias[RDIA].nombre; cerrar(); rmarcar(); renderRutina(); };
    m.querySelector('#m-ok').onclick = ok; m.querySelector('#m-n').onkeydown = e => { if (e.key === 'Enter') ok(); };
    return;
  }
  rmarcar(); renderRutina();
});
$('#rt-add').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const items = RT.dias[RDIA].items, t = b.dataset.radd;
  if (t === 'ej') items.push({ tipo: 'ej', nombre: '', detalle: '', series: ['15', '15', '15', '15'] });
  if (t === 'cardio') items.push({ tipo: 'cardio', nombre: 'Elíptica 30 a 40 min o tiempo restante' });
  if (t === 'nota') items.push({ tipo: 'nota', nombre: '' });
  if (t === 'circuito') items.push({ tipo: 'grupo', nombre: 'Circuito' }, { tipo: 'nota', nombre: 'Todo 15 repeticiones, 3 a 4 vueltas' });
  if (b.dataset.rgrupo) items.push({ tipo: 'grupo', nombre: b.dataset.rgrupo });
  rmarcar(); renderRutina();
  const ins = $$('#rt-items input'); const ult = t === 'ej' ? $$('#rt-items .ri.ej .nom').pop() : ins.pop(); ult?.focus();
});
$('#rt-items').addEventListener('input', e => {
  const t = e.target; if (!t.dataset.rf) return;
  const [i, k] = t.dataset.rf.split('|'), it = RT.dias[RDIA].items[+i];
  it[k] = k === 'series' ? C.leerSeries(t.value) : t.value; rmarcar();
  if (['nombre', 'detalle', 'series'].includes(k)) { const box = $(`#rt-items [data-ral="${i}"]`); if (box) box.innerHTML = alertaEjHTML(it, +i, salRT()); }
});
$('#rt-items').addEventListener('change', async e => {
  const t = e.target;
  if (t.dataset.rf && t.tagName === 'SELECT') { const [i, k] = t.dataset.rf.split('|'); RT.dias[RDIA].items[+i][k] = t.value; rmarcar(); }
  if (t.dataset.rfoto && t.files[0]) {
    const it = RT.dias[RDIA].items[+t.dataset.rfoto];
    try { const f = await prepararFoto(t.files[0]); const id = nid(); await putFoto({ id, data: f.data }); it.foto = id; it.fotoMini = f.thumb; rmarcar(); renderRutina(); }
    catch (err) { toast('No se pudo guardar la foto'); }
  }
});
$('#rt-items').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  const items = RT.dias[RDIA].items;
  if (b.dataset.ralt) {
    const [i, k] = b.dataset.ralt.split('|').map(Number), it = items[i], a = SALUD.alertasEjercicio(it.nombre + ' ' + (it.detalle || ''), salRT(), it.series)[k]; if (!a) return;
    const nuevo = a.alt.split(/ o |;|\(|,/)[0].trim();
    if (/repeticiones/.test(a.alt) && !/^(bicicleta|prensa|curl|hip|plancha|press|elevaciones|remo|jalon|jalón|extension|extensión|face|maquinas|máquinas|intervalos|ejercicios)/i.test(nuevo)) { it.series = ['15', '15', '12', '12']; it.indic = 'Carga moderada, sin aguantar la respiración'; }
    else { it.indic = `En lugar de «${it.nombre}» (${a.m.split(': ').pop()})`; it.nombre = nuevo; }
    rmarcar(); renderRutina(); toast('Ejercicio adaptado'); return;
  }
  if (b.dataset.rpre) { const [i, p] = b.dataset.rpre.split('|'); items[+i].series = C.leerSeries(p); rmarcar(); renderRutina(); }
  if (b.dataset.rdel) { items.splice(+b.dataset.rdel, 1); rmarcar(); renderRutina(); }
  if (b.dataset.rmv) { const [i, d] = b.dataset.rmv.split('|').map(Number), j = i + d; if (j < 0 || j >= items.length) return; [items[i], items[j]] = [items[j], items[i]]; rmarcar(); renderRutina(); }
  if (b.dataset.rvid) {
    const it = items[+b.dataset.rvid];
    const okURL = v => /^https?:\/\/\S+$/i.test(v) || /^(www\.)?(youtube\.com|youtu\.be|m\.youtube\.com|vm\.tiktok|tiktok\.com|instagram\.com)\S*$/i.test(v);
    const poner = v => { v = v.trim(); if (!/^https?:/i.test(v)) v = 'https://' + v; it.video = v; rmarcar(); renderRutina(); toast(`✅ Video de «${it.nombre}» listo. Toca 🔁 Reenviar para que le llegue a ${nombreCli(RT.cid) || 'la clienta'} con el botón ▶`, 6000); };
    if (!it.video) { try { const c = (await navigator.clipboard.readText()).trim(); if (c && okURL(c)) return poner(c); } catch (e) {} }
    const m = modal(`<h3>Video de «${esc(it.nombre || 'ejercicio')}»</h3><p class="small mut">Copia el enlace en YouTube (Compartir → Copiar enlace) y pégalo aquí (mantén presionado → Pegar, o Ctrl+V). En el libro PDF sale el botón «▶ Ver cómo se hace».</p><input id="m-v" value="${esc(it.video || '')}" placeholder="https://…"><div class="row" style="margin-top:12px"><button class="pri" id="m-ok">Guardar</button>${it.video ? '<button class="del" id="m-q">Quitar</button>' : ''}<button data-cerrar>Cancelar</button></div>`);
    m.querySelector('#m-ok').onclick = () => { const v = m.querySelector('#m-v').value.trim(); if (v && !/^https?:\/\//i.test(v)) return toast('El enlace debe empezar con https://'); it.video = v; cerrar(); rmarcar(); renderRutina(); };
    const q = m.querySelector('#m-q'); if (q) q.onclick = () => { delete it.video; cerrar(); rmarcar(); renderRutina(); };
  }
});
$('#rt-borrar').onclick = async () => { if (await confirmar('Eliminar rutina', `Se eliminará «${RT.titulo || 'Rutina'}».`)) { const cid = RT.cid; await del('rutinas', RT.id); RT = null; ir(cid ? 'c-' + cid : 'rutinas'); } };

async function docRutina(r, modelo) {
  r = ortoRutina(JSON.parse(JSON.stringify(r)));
  modelo = modelo || modeloRut(r); if (modelo === 'libro') modelo = 'power';
  if ((modelo === 'power' || modelo === 'pclaro') && window.DISENOS) return { titulo: 'Rutina de entrenamiento', ...(await DISENOS.rutinaPower(r, modelo === 'pclaro')) };
  const cli = S.clientes[r.cid], c = cfg();
  const bloques = [`<div class="cl"><div><small>Cliente</small><b>${esc(cli?.nombre || '—')}</b></div><div><small>Entrenador</small><b>${esc(c.nombre || '')}</b></div><div><small>Objetivo</small><b>${esc(r.objetivo || '—')}</b></div><div><small>Inicio</small><b>${esc(fmtF(r.inicio))}</b></div>${finRutina(r) ? `<div><small>Fin</small><b>${esc(fmtF(finRutina(r)))}</b></div>` : ''}${r.precauciones ? `<div><small>Precauciones</small><b>${esc(r.precauciones)}</b></div>` : ''}</div>`];
  const col = '<colgroup><col style="width:44%"><col style="width:22%"><col style="width:20%"><col style="width:14%"></colgroup>';
  for (const d of r.dias) {
    bloques.push(`<div class="keep"></div><h2>${esc(d.nombre)}</h2><table class="rut">${col}<tr><th>Ejercicio</th><th>Detalle</th><th style="text-align:right">Series</th><th style="text-align:right">Peso</th></tr></table>`);
    for (const it of d.items) {
      if (it.tipo === 'grupo') { bloques.push(`<table class="rut">${col}<tr class="gr"><td colspan="4">${esc(it.nombre)}</td></tr></table>`); continue; }
      if (it.tipo !== 'ej') { bloques.push(`<table class="rut">${col}<tr class="nt2"><td colspan="4">${it.tipo === 'cardio' ? '🏃 ' : ''}${esc(it.nombre)}</td></tr></table>`); continue; }
      let foto = '';
      if (it.foto) { const dd = await getFoto(it.foto); if (dd) foto = `<img src="${dd}" alt="" style="width:64px;height:64px;object-fit:cover;border-radius:6px;float:left;margin-right:8px">`; }
      bloques.push(`<table class="rut">${col}<tr><td>${foto}<b>${esc(it.nombre || '')}</b>${it.indic ? `<div class="sm">${esc(it.indic)}</div>` : ''}${it.video ? `<div class="sm">🎥 ${esc(it.video)}</div>` : ''}${it.descanso ? `<div class="sm">Descanso ${esc(it.descanso)}</div>` : ''}</td><td>${esc(it.detalle || '')}</td><td class="q"><b>${esc(C.textoSeries(it.series)) || '—'}</b></td><td class="q">${esc(it.peso || '')}</td></tr></table>`);
    }
  }
  if (r.notas) bloques.push(`<div class="nt">${esc(r.notas)}</div>`);
  return { titulo: 'Rutina de entrenamiento', bloques, modelo: 'clasico' };
}
function textoRutina(r) {
  const cli = S.clientes[r.cid];
  let t = `*${r.titulo || 'Rutina'}*${cli ? ' — ' + cli.nombre : ''}\nInicio: ${fmtF(r.inicio)}${finRutina(r) ? ' · Fin: ' + fmtF(finRutina(r)) : ''}${r.objetivo ? '\nObjetivo: ' + r.objetivo : ''}\n`;
  for (const d of r.dias) {
    t += `\n*${d.nombre}*\n`;
    for (const it of d.items) {
      if (it.tipo === 'grupo') t += `_${it.nombre}_\n`;
      else if (it.tipo === 'ej') t += `• ${it.nombre}${it.detalle ? ' (' + it.detalle + ')' : ''}: ${C.textoSeries(it.series) || '—'}${it.peso ? ' · ' + it.peso : ''}${it.indic ? ' · ' + it.indic : ''}${it.video ? '\n  🎥 ' + it.video : ''}\n`;
      else t += `${it.tipo === 'cardio' ? '🏃 ' : ''}${it.nombre}\n`;
    }
  }
  if (r.notas) t += `\n${r.notas}\n`;
  if (cfg().nombre) t += `\n${cfg().nombre}`;
  return t;
}
$('#rt-modelo').onchange = async e => { RT.modelo = e.target.value; RT.modeloV2 = 1; rmarcar(); await put('config', { ...cfg(), id: 'main', modeloRutina: e.target.value, libroV2: 1 }); toast('Diseño elegido: toca Vista previa para verlo'); };
$('#rt-exp').addEventListener('click', async e => {
  const b = e.target.closest('[data-rexp]'); if (!b || !RT) return;
  const nom = (RT.titulo || 'Rutina') + (RT.cid ? ' ' + nombreCli(RT.cid) : '');
  const tipo = b.dataset.rexp;
  if (tipo === 'txt') { const t = textoRutina(RT); try { if (PC) await pacman.copiar(t); else await navigator.clipboard.writeText(t); toast('Copiado: pégalo en WhatsApp'); } catch (er) { modal(`<textarea rows="16">${esc(t)}</textarea><button data-cerrar>Cerrar</button>`); } return; }
  if (modeloRut(RT) === 'libro' && tipo !== 'txt') {
    if (tipo === 'wa') return menuEnvioLibro(RT);
    try { toast('📖 Armando el libro…', 15000); const cvs = await imagenesLibro(RT);
      if (tipo === 'pdf') return descargar(await pdfLibro(cvs), nombreLibro(RT) + '.pdf');
      if (tipo === 'png') { for (let i = 0; i < cvs.length; i++) await descargar(await new Promise(ok => cvs[i].toBlob(ok, 'image/jpeg', 0.92)), `${nombreLibro(RT)} dia ${i + 1}.jpg`); return; }
      const v = modal(`<div class="row" style="margin-bottom:8px"><h3 style="margin:0 auto 0 0">📖 Vista del libro (${cvs.length} página${cvs.length > 1 ? 's' : ''})</h3>${RT.cid ? '<button class="pri" id="lv-wa" style="background:#25a35a;border-color:#25a35a">📤 Enviar por WhatsApp</button>' : ''}<button id="lv-pdf">⬇ PDF</button><button data-cerrar>Cerrar</button></div>${htmlRevRut()}${cvs.map(cv => `<img src="${cv.toDataURL('image/jpeg', 0.85)}" alt="" style="width:100%;border-radius:8px;margin-bottom:10px">`).join('')}`, true);
      v.querySelector('#lv-wa')?.addEventListener('click', () => { cerrar(); menuEnvioLibro(RT); });
      v.querySelector('#lv-pdf').onclick = async () => descargar(await pdfLibro(cvs), nombreLibro(RT) + '.pdf');
    } catch (er) { toast('No se pudo armar el libro: ' + er.message, 7000); } return;
  }
  const doc = await docRutina(RT);
  if (tipo === 'wa') {
    const sal = salRT(), n = sal.length ? RT.dias.flatMap(d => d.items).filter(it => it.tipo === 'ej' && SALUD.alertasEjercicio(it.nombre + ' ' + (it.detalle || ''), sal, it.series).length).length : 0;
    if (n && !(await confirmar('Revisa su salud', `Esta rutina tiene ${n} ejercicio(s) marcados con ⚠ por la salud de ${nombreCli(RT.cid)}. ¿Enviar igualmente?`, 'Enviar igual'))) return;
  }
  if (tipo === 'wa') return enviarWhatsApp(S.clientes[RT.cid], doc, `Hola ${S.clientes[RT.cid]?.nombre?.split(' ')[0] || ''}, te envío tu rutina 💪`, nom);
  exportar(tipo, doc, nom);
});
/* =================== EVALUACIÓN: ficha, fotos y envío =================== */
let ERF = { fotos: {}, nombres: {} };
function separarNombre(c) { if (c.nom != null || c.ape != null) return [c.nom || '', c.ape || '']; const p = (c.nombre || '').trim().split(/\s+/); return [p[0] || '', p.slice(1).join(' ')]; }
function renderErFicha() {
  const c = S.clientes[ER.cid], box = $('#er-ficha');
  if (!c) { box.innerHTML = ''; return; }
  if (box.contains(document.activeElement)) return;
  const [nom, ape] = separarNombre(c), ed = C.edadEn(c.fnac);
  box.innerHTML = `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr))">
    <label>Nombre<input data-cf="nom" value="${esc(nom)}"></label><label>Apellido<input data-cf="ape" value="${esc(ape)}"></label>
    <label>Fecha de nacimiento<input data-fnac inputmode="numeric" value="${esc(fechaTxt(c.fnac))}" placeholder="08/02/1987"><small class="mut" id="er-edad">${ed != null ? ed + ' años' : c.edad ? c.edad + ' años' : ''}</small></label>
    <label>Celular (WhatsApp)<input data-cf="tel" inputmode="tel" value="${esc(c.tel || '')}" placeholder="7xxxxxxx"></label>
    </div>
    <div class="row" style="margin-top:10px;align-items:center"><div class="seg big"><button data-sexo="H" class="${c.sexo === 'H' ? 'on' : ''}">👨 Varón</button><button data-sexo="M" class="${c.sexo !== 'H' ? 'on' : ''}">👩 Mujer</button></div>
      <span style="font-weight:600">Días de entrenamiento:</span><div class="seg big">${[3, 4, 5, 6].map(d => `<button data-dias="${d}" class="${+c.dias === d ? 'on' : ''}">${d}</button>`).join('')}</div></div>
    <div class="salud"><b>🩺 Salud, lesiones y alergias</b>
      <p class="small mut" style="margin:2px 0 8px">Dicta o escribe como hablas. Ej.: «tiene diabetes, se torció el tobillo derecho hace dos semanas y no tolera la lactosa». Pacman lo entiende solo y avisa en dietas y rutinas.</p>
      <div class="row" style="align-items:stretch"><textarea data-salud rows="3" style="flex:1 1 240px" placeholder="Sin problemas de salud">${esc(c.salud?.texto || '')}</textarea><button class="mic" data-mic>🎤 Dictar</button></div>
      <div class="salchips" id="er-salchips"></div></div>`;
  pintarSalChips(c);
}
const guardarFichaD = debounce(c => put('clientes', c), 700);
function pintarSalChips(c) {
  const box = $('#er-salchips'); if (!box) return;
  const it = saludDe(c);
  box.innerHTML = it.length ? '<span class="small" style="background:none;padding:4px 0;color:var(--mut)">Pacman entendió:</span>' + it.map(i => chipSal(i, true)).join('') + (SALUD.necesitaMedico(it) ? '<span>⚠ Pedir autorización médica</span>' : '')
    : (c.salud?.texto?.trim() ? '<span class="ok">Sin alertas detectadas</span>' : '');
}
// dictado por voz: en el celular (Chrome Android) funciona directo; en la PC se usa el dictado de Windows
let REC = null;
function dictar(btn, area, alTerminar) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (REC) { REC.stop(); return; }
  if (!SR || PC) {
    area.focus();
    return modal(`<h3>🎤 Dictar</h3>${PC ? '<p>En la PC presiona <b>Windows + H</b> y habla: Windows escribe lo que dices en el cuadro.</p>' : '<p>Toca el <b>micrófono de tu teclado</b> 🎤 y habla: el teclado escribe lo que dices.</p>'}<p class="small mut">Habla normal: «tiene presión alta y le duele la rodilla izquierda».</p><button data-cerrar class="pri">Entendido</button>`);
  }
  const r = new SR(); REC = r; r.lang = 'es-419'; r.interimResults = true; r.continuous = true;
  const base = area.value.trim(); let fin = '';
  btn.classList.add('rec'); btn.textContent = '⏹ Detener';
  r.onresult = ev => { let tmp = ''; for (let i = ev.resultIndex; i < ev.results.length; i++) { const t = ev.results[i][0].transcript; if (ev.results[i].isFinal) fin += t + '. '; else tmp += t; } area.value = (base ? base + '\n' : '') + fin + tmp; alTerminar(false); };
  r.onerror = ev => { if (ev.error === 'not-allowed') toast('Permite el micrófono para dictar'); else if (ev.error === 'network') toast('El dictado necesita internet. También puedes usar el micrófono del teclado.'); };
  r.onend = () => { REC = null; btn.classList.remove('rec'); btn.textContent = '🎤 Dictar'; alTerminar(true); };
  try { r.start(); } catch (e) { REC = null; btn.classList.remove('rec'); btn.textContent = '🎤 Dictar'; }
}
function guardarSaludTexto(c, txt) { c.salud = { ...(c.salud || {}), texto: txt, mod: new Date().toISOString() }; guardarFichaD(c); pintarSalChips(c); }
$('#er-ficha').addEventListener('input', e => {
  const t = e.target, c = S.clientes[ER.cid];
  if (t.dataset.salud != null && c) return guardarSaludTexto(c, t.value);
  if (t.dataset.fnac != null && c) { mascaraFecha(t); const f = leerFechaTxt(t.value); if (f) { const e = C.edadEn(f); if (e == null) { $('#er-edad').textContent = 'Revisa la fecha'; return; } c.fnac = f; guardarFichaD(c); $('#er-edad').textContent = e + ' años'; erCalcular(); } return; }
  if (!t.dataset.cf || !c) return;
  const v = t.type === 'number' ? (t.value === '' ? null : +t.value) : t.value.trim();
  if (t.dataset.cf === 'carnet' && carnetUsado(v, c.id)) { toast('Ese carnet ya está registrado'); return; }
  if (t.dataset.cf === 'nom' || t.dataset.cf === 'ape') { const [n, ap] = separarNombre(c); c.nom = t.dataset.cf === 'nom' ? v : n; c.ape = t.dataset.cf === 'ape' ? v : ap; c.nombre = `${c.nom} ${c.ape}`.trim(); }
  else c[t.dataset.cf] = v;
  guardarFichaD(c); erCalcular();
});
$('#er-ficha').addEventListener('click', e => {
  const c = S.clientes[ER.cid];
  const q = e.target.closest('[data-salq]'); if (q && c) { c.salud = { ...(c.salud || {}), ignorar: [...(c.salud?.ignorar || []), q.dataset.salq] }; put('clientes', c); pintarSalChips(c); return; }
  const mic = e.target.closest('[data-mic]'); if (mic && c) { const area = $('#er-ficha [data-salud]'); dictar(mic, area, () => guardarSaludTexto(c, area.value)); return; }
  const dd = e.target.closest('[data-dias]'); if (dd && c) { c.dias = +dd.dataset.dias; put('clientes', c); $$('#er-ficha [data-dias]').forEach(x => x.classList.toggle('on', x === dd)); return; }
  const b = e.target.closest('[data-sexo]'); if (!b || !c) return;
  c.sexo = b.dataset.sexo; put('clientes', c); $$('#er-ficha [data-sexo]').forEach(x => x.classList.toggle('on', x === b)); erCalcular();
});
function pintarErFotos() {
  $('#er-fotos').innerHTML = POSES.map(([p, l]) => {
    const f = ERF.fotos[p];
    return `<div class="slot"><b>${l}</b><div class="ph${f ? ' ok' : ''}">${f ? `<img src="${f.thumb}" alt="${esc(l)}">` : '<span>📷</span>'}</div>${botonesFoto('epose', p)}${f ? `<button class="lnk" data-equitar="${p}">quitar</button>` : ''}</div>`;
  }).join('');
}
$('#er-fotos').addEventListener('change', async e => {
  const inp = e.target.closest('[data-epose]'); if (!inp || !inp.files[0]) return;
  await ponerFotoEval(inp.dataset.epose, inp.files[0]); inp.value = '';
});
async function ponerFotoEval(p, blob) {
  const ph = $(`#er-fotos [data-epose="${p}"]`)?.closest('.slot')?.querySelector('.ph'); if (ph) ph.innerHTML = '<span class="small">…</span>';
  try { ERF.fotos[p] = await prepararFoto(blob); } catch (err) { toast('No se pudo leer la foto'); }
  pintarErFotos();
}
$('#er-fotos').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.equitar) { e.preventDefault(); delete ERF.fotos[b.dataset.equitar]; pintarErFotos(); }
  if (b.dataset.camEpose) { if (!S.clientes[ER.cid]) return toast('Primero elige un cliente'); const bl = await camaraFoto(); if (bl) ponerFotoEval(b.dataset.camEpose, bl); }
});
async function crearSesion(cid, fecha, fotos, nombres) {
  const c = S.clientes[cid];
  const s = { id: nid(), cid, fecha, tipo: c?.tipo || 'normal', fed: c?.fed || '', cat: c?.cat || '', fotos: {}, creado: new Date().toISOString() };
  for (const [p] of POSES) {
    const f = fotos[p]; if (!f) continue;
    const id = nid(); await putFoto({ id, cid, sid: s.id, pose: p, data: f.data });
    s.fotos[p] = { id, thumb: f.thumb, kb: f.kb, nombre: (nombres || {})[p] || '' };
  }
  await put('sesiones', s); return s;
}
// imagen de la evaluación de ESE día (lo que se manda al cliente)
const BAJAR_BIEN = /^(peso|grasa|cintura|abdomen|_bmi)$/;
// ¿este cambio es bueno para su objetivo? peso e IMC dependen del objetivo (en «subir» subir de peso es un avance; en «mantener» es un cambio normal)
function bienCambio(c, k, d) {
  if (k === 'peso' || k === '_bmi') return c.objetivo === 'subir' ? d > 0 : c.objetivo === 'mantener' ? null : d < 0;
  return BAJAR_BIEN.test(k) ? d < 0 : c.objetivo === 'subir' || c.tipo === 'competidor' ? d > 0 : null;
}
function docEvalDia(c, ev, fotosData) {
  const ant = evalsDe(c.id).filter(e => e.fecha < ev.fecha).pop(), r = C.calcular(c, ev), ra = ant ? C.calcular(c, ant) : null;
  const filas = ER_CAMPOS.filter(([k]) => k !== 'fecha' && k !== 'est').map(([k, l, u]) => {
    const v = k === '_bmi' ? r.bmi : ev[k]; if (v == null) return '';
    const p = k === '_bmi' ? ra?.bmi : ant?.[k], d = p != null ? v - p : null;
    const hoy = DOBLE[k] ? txtDoble(v, ev[DOBLE[k]]) : fmt(v, k === '_bmi' ? 1 : 2), antes = p == null ? '—' : DOBLE[k] ? txtDoble(p, ant[DOBLE[k]]) : fmt(p, k === '_bmi' ? 1 : 2);
    const bien = d != null && d !== 0 && bienCambio(c, k, d);
    const col = d == null || d === 0 ? '#5b6670' : bien === true ? '#2b8a3e' : bien === false ? '#c92a2a' : '#1971c2';
    return `<tr><td><b>${esc(l.replace(/ \(.*/, ''))}</b></td><td class="q" style="color:#5b6670">${antes}</td><td class="q"><b>${hoy}</b>${u && k !== '_bmi' ? ' ' + u : ''}</td><td class="q">${d == null ? '' : `<span style="color:${col};font-weight:700">${d > 0 ? '+' : ''}${fmt(d, 1)}${bien === true ? ' ✅' : ''}</span>`}</td></tr>`;
  }).join('');
  const bl = [`<div class="cl"><div><small>Cliente</small><b>${esc(c.nombre)}</b></div>${ant ? `<div><small>Antes</small><b>${esc(fmtF(ant.fecha))}</b></div>` : ''}<div><small>Hoy</small><b>${esc(fmtF(ev.fecha))}</b></div></div>`,
    `<table><colgroup><col><col style="width:140px"><col style="width:140px"><col style="width:130px"></colgroup><tr><th>Medida</th><th style="text-align:right">Antes</th><th style="text-align:right">Hoy</th><th style="text-align:right">Cambio</th></tr>${filas}</table>`];
  if (fotosData.length) bl.push(`<h2>Fotos del día</h2><div class="fts">${fotosData.map(([l, d]) => `<figure><img src="${d}" alt=""><figcaption>${esc(l)}</figcaption></figure>`).join('')}</div>`);
  return { titulo: 'Evaluación', bloques: bl, modelo: 'clasico' };
}
// historial cronológico (solo cuando lo piden)
async function docHistorial(c) {
  const d = docAvance(c), ss = sesionesDe(c.id).slice().reverse();
  if (ss.length) {
    const items = [];
    for (const s of ss.slice(-12)) { const p = POSES.find(([k]) => s.fotos?.[k])?.[0]; if (!p) continue; items.push([fmtF(s.fecha), (await getFoto(s.fotos[p].id)) || s.fotos[p].thumb]); }
    if (items.length) d.bloques.push(`<h2>Fotos en el tiempo</h2><div class="fts">${items.map(([f, u]) => `<figure><img src="${u}" alt=""><figcaption>${esc(f)}</figcaption></figure>`).join('')}</div>`);
  }
  d.titulo = 'Historial de avance';
  return d;
}
async function guardarEvalRapida(enviar) {
  const c = S.clientes[ER.cid]; if (!c) return toast('Primero elige la clienta');
  const ev = erLeer(), fotos = { ...ERF.fotos };
  ERF.guardadas = ERF.guardadas || {};
  const nuevas = Object.keys(fotos).filter(p => ERF.guardadas[p] !== fotos[p]);
  const hayDatos = Object.keys(ev).some(k => !['fecha', 'est', 'nota'].includes(k)) || !!ev.nota;
  if (!hayDatos && !Object.keys(fotos).length) return toast('Escribe alguna medida o saca una foto para guardar', 4000);
  // misma clienta y mismo día = la MISMA evaluación: se va completando, no se duplica
  const prev = (ER.eid && S.evals[ER.eid]) || evalsDe(c.id).find(e => e.fecha === ev.fecha);
  if (hayDatos) {
    const id = prev?.id || nid();
    await put('evals', { ...(prev || {}), id, cid: c.id, ...ev, registrado: prev?.registrado || new Date().toISOString() });
    ER.eid = id;
  }
  if (nuevas.length) {
    try {
      const sesHoy = (ER.sid && S.sesiones[ER.sid]) || sesionesDe(c.id).find(x => x.fecha === ev.fecha);
      if (sesHoy) {
        const s = { ...sesHoy, fotos: { ...sesHoy.fotos } };
        for (const p of nuevas) { const f = fotos[p], fid = nid(); await putFoto({ id: fid, cid: c.id, sid: s.id, pose: p, data: f.data }); s.fotos[p] = { id: fid, thumb: f.thumb, kb: f.kb, nombre: (ERF.nombres || {})[p] || '' }; }
        await put('sesiones', s); ER.sid = s.id;
      } else {
        const solo = Object.fromEntries(nuevas.map(p => [p, fotos[p]]));
        ER.sid = (await crearSesion(c.id, ev.fecha, solo, ERF.nombres)).id;
      }
      for (const p of nuevas) ERF.guardadas[p] = fotos[p];
    } catch (e) { toast('Las medidas se guardaron, pero las fotos no: ' + (e.message || e.code), 6000); }
  }
  const hora = new Date().toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  toast(`✅ Guardado${nuevas.length ? ` (con ${nuevas.length} foto${nuevas.length > 1 ? 's' : ''})` : ''}. Puedes seguir completando.`, 3500);
  renderErEvs();
  $('#er-ok').innerHTML = `✅ Guardado a las ${esc(hora)}. Sigue completando cuando quieras: al volver a guardar se actualiza la misma evaluación. <a href="#c-${esc(c.id)}">Ver su tablero y avance</a>` + (hayDatos ? (() => { try { return comoLeFue(S.clientes[c.id], ev); } catch (e) { return ''; } })() : '');
  if (enviar) {
    enviarEvaluacion(c, ev, ev.fecha);
  }
}
$('#er-avance').onclick = () => { const c = S.clientes[ER.cid]; if (!c) return toast('Primero elige una clienta'); menuInforme(c.id); };
$('#er-hist').onclick = async () => {
  const c = S.clientes[ER.cid]; if (!c) return toast('Primero elige un cliente');
  const m = modal(`<h3>🗂 Historial de ${esc(c.nombre)}</h3><p>Todas sus evaluaciones (inicio, anterior y actual) con sus fotos en el tiempo.</p><div class="row"><button class="pri" id="m-wa">📤 Enviar por WhatsApp</button><button id="m-pdf">Descargar PDF</button><button data-cerrar>Cancelar</button></div>`);
  m.querySelector('#m-wa').onclick = async () => { cerrar(); enviarWhatsApp(c, await docHistorial(c), `Hola ${separarNombre(c)[0]}, este es tu historial de avance 💪`, `Historial ${c.nombre}`); };
  m.querySelector('#m-pdf').onclick = async () => { cerrar(); exportar('pdf', await docHistorial(c), `Historial ${c.nombre}`); };
};

/* =================== CRUDO / COCIDO =================== */
const TIPOS_COC = [['Pollo / pavo', 0.75], ['Carne de res / cerdo', 0.75], ['Pescado / trucha', 0.8], ['Arroz', 2.8], ['Fideo / pasta', 2.3], ['Quinua', 2.6], ['Lentejas / frejol / garbanzo', 2.5]];
function calcCoccion() {
  const m = modal(`<h3>⚖️ Calculadora crudo ↔ cocido</h3>
    <p class="small mut">Las carnes <b>pierden agua</b> al cocinarse (pesan menos cocidas). El arroz, fideo, quinua y legumbres <b>absorben agua</b> (pesan más cocidos). Las calorías del alimento no cambian, solo su peso.</p>
    <div class="seg wrap" id="cc-t">${TIPOS_COC.map(([l, f], i) => `<button data-f="${f}" class="${i ? '' : 'on'}">${esc(l)}</button>`).join('')}</div>
    <div class="grid" style="margin-top:12px"><label>Peso en crudo (g)<input id="cc-cr" type="number" value="100"></label><label>Peso cocido (g)<input id="cc-co" type="number"></label></div>
    <p id="cc-r" style="font-size:18px;font-weight:600;color:var(--pri)"></p><button data-cerrar class="pri">Cerrar</button>`);
  let f = TIPOS_COC[0][1];
  const pinta = (desde) => {
    const cr = m.querySelector('#cc-cr'), co = m.querySelector('#cc-co');
    if (desde === 'co') cr.value = Math.round((+co.value || 0) / f); else co.value = Math.round((+cr.value || 0) * f);
    m.querySelector('#cc-r').textContent = `${cr.value} g en crudo  =  ${co.value} g cocido`;
  };
  m.querySelector('#cc-t').onclick = e => { const b = e.target.closest('button'); if (!b) return; f = +b.dataset.f; $$('#cc-t button', m).forEach(x => x.classList.toggle('on', x === b)); pinta('cr'); };
  m.querySelector('#cc-cr').oninput = () => pinta('cr'); m.querySelector('#cc-co').oninput = () => pinta('co');
  pinta('cr');
}

/* =================== ACTUALIZACIONES (Escritorio) =================== */
function avisoActualizacion(u) {
  if (!u || $('#upd')) return;
  const d = document.createElement('div'); d.id = 'upd';
  d.innerHTML = `<span>🎉 Hay una versión nueva de Pacman (${esc(u.version)}).</span><button class="pri" id="upd-si">Actualizar ahora</button><button id="upd-no">Después</button>`;
  document.body.appendChild(d);
  $('#upd-si').onclick = async () => { $('#upd-si').disabled = true; $('#upd-si').textContent = 'Actualizando… Pacman se cerrará y se abrirá solo'; await pacman.instalarActualizacion(u.ruta); };
  $('#upd-no').onclick = () => d.remove();
}
if (PC) {
  pacman.onActualizacion?.(avisoActualizacion);
  setTimeout(async () => avisoActualizacion(await pacman.buscarActualizacion?.()), 4000);
}
/* =================== IMPORTAR CARPETA COMPLETA (Escritorio) =================== */
const MESES = { ene: 1, enero: 1, feb: 2, febrero: 2, mar: 3, marzo: 3, abr: 4, abril: 4, may: 5, mayo: 5, jun: 6, junio: 6, jul: 7, julio: 7, ago: 8, agosto: 8, sep: 9, sept: 9, set: 9, septiembre: 9, setiembre: 9, oct: 10, octubre: 10, nov: 11, noviembre: 11, novimbre: 11, dic: 12, diciembre: 12 };
// "14 novimbre 2026", "31octubre2026", "20demarzo26", "fotos 12032026", "190226"
function fechaDeTexto(t) {
  const s = C.norm(t).replace(/(\d)([a-z])/g, '$1 $2').replace(/([a-z])(\d)/g, '$1 $2').replace(/\bde\b/g, ' ').replace(/\s+/g, ' ');
  let m = s.match(/\b(\d{1,2}) ([a-z]+) (\d{2,4})\b/);
  if (m && MESES[m[2]]) { const y = +m[3] < 100 ? 2000 + +m[3] : +m[3]; return `${y}-${String(MESES[m[2]]).padStart(2, '0')}-${String(+m[1]).padStart(2, '0')}`; }
  m = s.match(/\b(\d{2})(\d{2})(\d{4})\b/); if (m && +m[2] >= 1 && +m[2] <= 12 && +m[1] <= 31) return `${m[3]}-${m[2]}-${m[1]}`;
  m = s.match(/\b(\d{2})(\d{2})(\d{2})\b/); if (m && +m[2] >= 1 && +m[2] <= 12 && +m[1] <= 31 && +m[1] >= 1) return `20${m[3]}-${m[2]}-${m[1]}`;
  return null;
}
function fechaExif(buf) {
  const u = new Uint8Array(buf, 0, Math.min(buf.byteLength, 65536)); let s = '';
  for (let i = 0; i < u.length; i++) s += u[i] >= 32 && u[i] < 127 ? String.fromCharCode(u[i]) : ' ';
  const m = s.match(/(20\d\d|19\d\d):(\d\d):(\d\d) \d\d:\d\d:\d\d/); return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}
const isoDeMs = ms => { const d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const GENERICAS = /^(evaluaciones?( rody)?|evaluacion \d{4}|clientes gym|premier \d{4}|alumnas personal|post ciclo chicas|alumnos?|clientes|evaluaciones \d{4})$/;
const NO_PERSONA = /foto|semana|dia|dias|antes|despues|post|ciclo|prepa|preparacion|campeonato|competencia|comptencia|cronograma|ajuste|parte|pdf|analisis|medic|resulta|wts|poses|secado|tarima|inicio|progreso|cheque|danni$|^\d|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|show|muscle|pesaje|bikini|wellness|nabba|wff|npc|audiencia|procedi|penal|ministerio|coronel|cuaderno|juicio|demanda|memorial|juzgado|fiscal|abogad|sentencia|recurso|contrato|tribunal|expediente|proceso|denuncia|querella|apelacion|\bcaso\b|tramite|notari|laboral|derecho/;
function limpiarNombre(t) {
  return t.replace(/\.[a-z0-9]+$/i, '').replace(/\b(19|20)\d{2}\b/g, ' ').replace(/\b(dieta|dietas|rutina|rutinas|evaluacion|evaluaciones|eval|plan|on fit|fisio|taekwondo|personal|final|semana|d\d+|nro|copia|modificado|recomposicion)\b/gi, ' ')
    .replace(/[()\-_.]+/g, ' ').replace(/\b\d+\b/g, ' ').replace(/\s+/g, ' ').trim();
}
const esPersona = seg => { const n = C.norm(limpiarNombre(seg)); return n.split(' ').length >= 1 && n.length >= 3 && !NO_PERSONA.test(n) && !/\d/.test(n); };
// a quién pertenece un archivo, según sus carpetas
function alumnoDe(rel) {
  const segs = rel.split('/'), carpetas = segs.slice(0, -1);
  let nombre = null;
  for (const c of carpetas) {
    const n = C.norm(c);
    if (GENERICAS.test(n) || /^\d{4}$/.test(n)) continue;
    if (!nombre) { if (esPersona(c)) nombre = limpiarNombre(c); else break; continue; }
    // subcarpeta con otro nombre de persona (ej. "Ines Mendez/Carlos Mendez")
    const ln = limpiarNombre(c);
    if (esPersona(c) && ln.split(' ').length >= 2 && !mismaPersona(ln, nombre)) nombre = ln;
  }
  if (!nombre) { const ln = limpiarNombre(segs.at(-1)); if (ln.split(' ').length >= 2 && esPersona(ln)) nombre = ln; }
  return nombre;
}
function mismaPersona(a, b) {
  const x = C.norm(a).split(' '), y = C.norm(b).split(' ');
  if (C.norm(a) === C.norm(b)) return true;
  if (x.length >= 2 && y.length >= 2) return x[0].slice(0, 3) === y[0].slice(0, 3) && x.at(-1).slice(0, 4) === y.at(-1).slice(0, 4);
  return x[0] === y[0];
}
function clienteParecido(nombre) { return Object.values(S.clientes).find(c => mismaPersona(c.nombre, nombre)); }
const TIPO_ARCH = f => {
  const n = C.norm(f.rel.split('/').pop()), ext = (f.rel.split('.').pop() || '').toLowerCase();
  if (['jpg', 'jpeg', 'png', 'webp'].includes(ext)) return /rutina|ciclo|dieta|cronograma|plan|tabla|cuadro|captura|screenshot/.test(n) ? 'doc' : 'foto';
  if (ext === 'xlsx' || ext === 'xls' || ext === 'xlsm') return 'excel';
  if (ext === 'docx') return 'word';
  if (['pdf', 'doc', 'mp4', 'mov'].includes(ext)) return 'doc';
  return null;
};
let IMP = null;
async function escanearCarpeta() {
  const raiz = await pacman.elegirCarpetaImport(); if (!raiz) return;
  const box = $('#imc-res'); box.innerHTML = '<p>Revisando la carpeta… (puede tardar un poco)</p>';
  const lista = await pacman.escanear(raiz);
  let hechos = []; try { hechos = S.config.importados?.rutas || []; } catch (e) {}
  const ya = new Set(hechos), grupos = {};
  let sinDueno = 0, repetidos = 0;
  for (const f of lista) {
    const tipo = TIPO_ARCH(f); if (!tipo) continue;
    if (ya.has(f.ruta)) { repetidos++; continue; }
    const al = alumnoDe(f.rel); if (!al) { sinDueno++; continue; }
    let k = Object.keys(grupos).find(x => mismaPersona(x, al)) || al;
    if (!grupos[k]) grupos[k] = { nombre: al, archivos: [] };
    if (al.split(' ').length > grupos[k].nombre.split(' ').length) grupos[k].nombre = al;
    grupos[k].archivos.push({ ...f, tipo });
  }
  IMP = { raiz, grupos: Object.values(grupos).sort(porNombre) };
  const cs = clientesActivos().sort(porNombre);
  const cuenta = (g, t) => g.archivos.filter(a => a.tipo === t).length;
  box.innerHTML = `<p><b>${IMP.grupos.length} alumnos</b> encontrados en <span class="mut">${esc(raiz)}</span>${repetidos ? ` · ${repetidos} archivos ya importados antes (se saltan)` : ''}${sinDueno ? ` · ${sinDueno} archivos sin nombre de alumno (se saltan)` : ''}.</p>
    <p class="small mut">Revisa a quién va cada carpeta. Si alguien ya está en Pacman, se elige solo.</p>
    <div class="scroll"><table class="stack"><thead><tr><th></th><th>Alumno (carpeta)</th><th>Va a</th><th class="n">Evaluaciones / rutinas (Excel)</th><th class="n">Dietas (Word)</th><th class="n">Fotos</th><th class="n">Otros</th></tr></thead><tbody>
    ${IMP.grupos.map((g, i) => { const m = clienteParecido(g.nombre); return `<tr><td><input type="checkbox" data-gi="${i}" checked style="width:auto"></td><td><b>${esc(g.nombre)}</b></td>
      <td><select data-gd="${i}"><option value="__nuevo">➕ Nuevo: ${esc(g.nombre)}</option>${cs.map(c => `<option value="${esc(c.id)}"${m?.id === c.id ? ' selected' : ''}>${esc(c.nombre)}</option>`).join('')}</select></td>
      <td class="n">${cuenta(g, 'excel')}</td><td class="n">${cuenta(g, 'word')}</td><td class="n">${cuenta(g, 'foto')}</td><td class="n">${cuenta(g, 'doc')}</td></tr>`; }).join('')}</tbody></table></div>
    <div class="row" style="margin-top:12px"><button class="pri big" id="imc-go">📥 Importar todo lo marcado</button><span id="imc-prog" class="small" style="font-weight:600;color:var(--pri)"></span></div>`;
  $('#imc-go').onclick = importarCarpeta;
}
function textoDocx(xml) {
  // solo el texto escrito (<w:t>), nunca las posiciones de imágenes o cuadros del Word
  xml = xml.replace(/<mc:Fallback>[\s\S]*?<\/mc:Fallback>/g, '');
  return xml.split(/<\/w:p>/).map(par => (par.match(/<w:t(?:\s[^>]*)?>[^<]*<\/w:t>|<w:tab\/>|<w:br[^>]*\/>/g) || []).map(t => t.startsWith('<w:tab') ? '\t' : t.startsWith('<w:br') ? '\n' : t.replace(/<[^>]+>/g, '')).join('')).join('\n')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\n{3,}/g, '\n\n').trim();
}
async function importarCarpeta() {
  const btn = $('#imc-go'); btn.disabled = true;
  const prog = t => { $('#imc-prog').textContent = t; };
  await cargarLib(LIB.xlsx); await cargarLib(LIB.zip);
  const marcados = IMP.grupos.map((g, i) => [g, i]).filter(([, i]) => $(`[data-gi="${i}"]`)?.checked);
  const total = marcados.reduce((s, [g]) => s + g.archivos.length, 0);
  let n = 0, cuentas = { ev: 0, ru: 0, di: 0, fo: 0, doc: 0 }, rutas = [...(S.config.importados?.rutas || [])];
  for (const [g, i] of marcados) {
    let cid = $(`[data-gd="${i}"]`).value;
    if (cid === '__nuevo') { const c = { id: nid(), nombre: g.nombre, nom: g.nombre.split(' ')[0], ape: g.nombre.split(' ').slice(1).join(' '), carnet: '', sexo: 'M', objetivo: 'mantener', ajuste: 0, factor: 1.2, protKg: 1.6, comidas: 5, grasaKcal: 25, formula: 'iom', creado: C.hoy() }; await put('clientes', c); cid = c.id; }
    const fotosPorDia = {};
    for (const a of g.archivos) {
      prog(`${g.nombre}: ${++n} de ${total} archivos…`);
      const nombreArch = a.rel.split('/').pop(), carpeta = a.rel.split('/').slice(-2, -1)[0] || '';
      try {
        if (a.tipo === 'excel') {
          const wb = XLSX.read(await pacman.leerArchivo(a.ruta), { cellDates: true }); let usado = false;
          for (const sn of wb.SheetNames) {
            const filas = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: true, defval: null });
            const ru = C.leerRutinaExcel(filas);
            if (ru) { await put('rutinas', { id: nid(), cid, titulo: nombreArch.replace(/\.\w+$/, ''), inicio: ru.inicio || isoDeMs(a.mtime), duracion: ru.duracion || 30, objetivo: ru.objetivo, precauciones: ru.precauciones, dias: ru.dias, notas: ru.notas, mod: new Date().toISOString(), origen: a.ruta }); cuentas.ru++; usado = true; continue; }
            const ev = C.leerFormatoColumnas(filas);
            if (ev.evaluaciones.length) {
              const ya = new Set(evalsDe(cid).map(x => x.fecha));
              for (const e of ev.evaluaciones) { if (ya.has(e.fecha)) continue; ya.add(e.fecha); await put('evals', { id: nid(), cid, ...e, registrado: new Date().toISOString(), importado: true }); cuentas.ev++; }
              usado = true;
            }
          }
          if (!usado) { await put('documentos', { id: nid(), cid, tipo: 'excel', titulo: nombreArch, fecha: isoDeMs(a.mtime), carpeta, ruta: a.ruta }); cuentas.doc++; }
        } else if (a.tipo === 'word') {
          const zip = await JSZip.loadAsync(await pacman.leerArchivo(a.ruta)), x = zip.file('word/document.xml');
          const texto = x ? textoDocx(await x.async('string')).slice(0, 30000) : '';
          const esDieta = /dieta|comida\s*\d|desayuno|almuerzo|cena|r[eé]gimen/i.test(nombreArch + ' ' + texto.slice(0, 2000));
          await put('documentos', { id: nid(), cid, tipo: esDieta ? 'dieta' : 'word', titulo: nombreArch.replace(/\.docx$/i, ''), fecha: fechaDeTexto(nombreArch) || isoDeMs(a.mtime), carpeta, ruta: a.ruta, texto });
          esDieta ? cuentas.di++ : cuentas.doc++;
        } else if (a.tipo === 'foto') {
          const buf = await pacman.leerArchivo(a.ruta);
          const fecha = fechaDeTexto(carpeta) || fechaDeTexto(nombreArch) || fechaExif(buf) || isoDeMs(a.mtime);
          const f = await prepararFoto(new Blob([buf], { type: 'image/jpeg' }));
          const k = fecha + '|' + carpeta;
          (fotosPorDia[k] = fotosPorDia[k] || { fecha, carpeta, fotos: [] }).fotos.push(f);
          cuentas.fo++;
        } else {
          await put('documentos', { id: nid(), cid, tipo: 'archivo', titulo: nombreArch, fecha: isoDeMs(a.mtime), carpeta, ruta: a.ruta }); cuentas.doc++;
        }
        rutas.push(a.ruta);
      } catch (err) { console.warn('No se pudo importar', a.ruta, err); }
    }
    // cada carpeta/fecha de fotos se vuelve una sesión de fotos
    for (const { fecha, carpeta, fotos } of Object.values(fotosPorDia)) {
      prog(`${g.nombre}: guardando fotos del ${fmtF(fecha)}…`);
      const comp = /campeonato|competencia|comptencia|tarima|antes de|semana antes|dia antes|nabba|wff|npc|muscle|show|pesaje/i.test(carpeta);
      const s = { id: nid(), cid, fecha, titulo: carpeta, competencia: comp, fotos: {}, galeria: [], creado: new Date().toISOString(), importado: true };
      for (const f of fotos) { const id = nid(); await putFoto({ id, cid, sid: s.id, data: f.data }); s.galeria.push({ id, thumb: f.thumb }); }
      await put('sesiones', s);
    }
    await put('config', { id: 'importados', rutas });
  }
  prog(''); btn.disabled = false;
  $('#imc-res').insertAdjacentHTML('beforeend', `<div class="aviso" style="border-color:var(--ok)">✅ Listo: ${cuentas.ev} evaluaciones, ${cuentas.ru} rutinas, ${cuentas.di} dietas, ${cuentas.fo} fotos y ${cuentas.doc} otros archivos importados. Las dietas y archivos quedan en la pestaña «Archivo» de cada alumno.</div>`);
  setTimeout(limpiezaAuto, 500);
  toast('Importación terminada');
}
if (PC) { $('#imc-elegir').onclick = escanearCarpeta; $$('.pc-only').forEach(e => e.classList.remove('hide')); }

/* =================== ARCHIVO DEL CLIENTE (dietas y documentos importados) =================== */
function renderArchivo() {
  const ds = Object.values(S.documentos).filter(d => d.cid === CUR && !['entreno', 'fotoatl', 'fotocomida', 'figura', 'maquina', 'comidaatl', 'pose', 'analisis', 'protocolo', 'infgeneral'].includes(d.tipo)).sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
  const ico = { dieta: '🥗', word: '📄', excel: '📊', archivo: '📎' };
  $('#ca-lista').innerHTML = ds.length ? ds.map(d => `<div class="it"><b>${ico[d.tipo] || '📎'} ${esc(d.titulo)}</b><span class="mut small">${esc(fmtF(d.fecha))}${d.carpeta ? ' · ' + esc(d.carpeta) : ''}</span>
    ${d.texto ? `<button class="mini" data-dver="${esc(d.id)}">Ver</button>` : ''}${PC && d.ruta ? `<button class="mini" data-dabrir="${esc(d.id)}">Abrir original</button>` : ''}<button class="mini del" data-dborrar="${esc(d.id)}" aria-label="Quitar">✕</button></div>`).join('') : '<div class="card">No hay archivos importados para este cliente. Usa «Importar → Importar carpeta completa».</div>';
}
$('#ca-lista').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.dver) { const d = S.documentos[b.dataset.dver]; modal(`<div class="row" style="margin-bottom:8px"><h3 style="margin:0 auto 0 0">${esc(d.titulo)}</h3><button data-cerrar>Cerrar</button></div><pre style="white-space:pre-wrap;font:15px/1.5 Inter,sans-serif;max-height:70vh;overflow:auto">${esc(d.texto)}</pre>`, true); }
  if (b.dataset.dabrir) { const ok = await pacman.abrirOriginal(S.documentos[b.dataset.dabrir].ruta); if (!ok) toast('No encuentro el archivo original (¿el disco E está conectado?)'); }
  if (b.dataset.dborrar) { const d = S.documentos[b.dataset.dborrar]; if (await confirmar('Quitar de Pacman', `«${d.titulo}» se quitará de Pacman. El archivo original de tu PC no se toca.`, 'Quitar')) { await del('documentos', d.id); renderArchivo(); } }
});

/* =================== LÍNEA DE TIEMPO DE FOTOS Y COMPETENCIAS =================== */
const fotosDeSesion = s => [...POSES.filter(([p]) => s.fotos?.[p]).map(([p]) => ({ ...s.fotos[p], pose: p })), ...(s.galeria || [])];
function pintarLinea(c) {
  const ss = sesionesDe(c.id).slice().reverse(); const box = $('#fo-linea');
  if (!ss.length) { box.innerHTML = ''; return; }
  const porAnio = {}; ss.forEach(s => (porAnio[s.fecha.slice(0, 4)] = porAnio[s.fecha.slice(0, 4)] || []).push(s));
  box.innerHTML = `<div class="row" style="margin-bottom:8px"><h3 style="margin-right:auto">🏆 Trayectoria de ${esc(c.nombre)}</h3><button class="mini" id="ln-pdf">Descargar trayectoria (PDF)</button></div>
    <p class="small mut" style="margin:0 0 10px">Toca ⭐ en las fotos para marcar las mejores. Escribe el logro de cada competencia (ej. «1.er lugar Wellness NABBA»).</p>
    ${Object.entries(porAnio).map(([y, arr]) => `<div class="anio"><div class="y">${y}</div><div>${arr.map(s => {
      const fs = fotosDeSesion(s), dest = new Set(s.destacadas || []), mostrar = [...fs.filter(f => dest.has(f.id)), ...fs.filter(f => !dest.has(f.id))].slice(0, 8);
      return `<div class="hito${s.competencia ? ' comp' : ''}"><div class="row" style="gap:8px"><b>${s.competencia ? '🏆 ' : ''}${esc(fmtF(s.fecha))}</b><span class="mut small">${esc(s.titulo || '')}</span>
        <button class="lnk" data-lcomp="${esc(s.id)}" style="color:var(--pri)">${s.competencia ? 'quitar competencia' : 'marcar como competencia'}</button></div>
        ${s.competencia ? `<input class="logro" data-llogro="${esc(s.id)}" value="${esc(s.logro || '')}" placeholder="Logro / resultado (opcional)">` : ''}
        <div class="thumbs">${mostrar.map(f => `<span class="tf"><button class="th" data-lver="${esc(s.id)}|${esc(f.id)}"><img src="${f.thumb}" alt=""></button><button class="star${dest.has(f.id) ? ' on' : ''}" data-lstar="${esc(s.id)}|${esc(f.id)}" aria-label="Destacar">★</button></span>`).join('')}${fs.length > 8 ? `<button class="mini" data-ltodas="${esc(s.id)}">+${fs.length - 8} más</button>` : ''}</div></div>`;
    }).join('')}</div></div>`).join('')}`;
}
$('#fo-linea').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.lstar) { const [sid, fid] = b.dataset.lstar.split('|'), s = { ...S.sesiones[sid] }, d = new Set(s.destacadas || []); d.has(fid) ? d.delete(fid) : d.add(fid); s.destacadas = [...d]; await put('sesiones', s); pintarLinea(S.clientes[CUR]); }
  if (b.dataset.lcomp) { const s = { ...S.sesiones[b.dataset.lcomp] }; s.competencia = !s.competencia; await put('sesiones', s); pintarLinea(S.clientes[CUR]); }
  if (b.dataset.lver) { const [sid, fid] = b.dataset.lver.split('|'), s = S.sesiones[sid], f = fotosDeSesion(s).find(x => x.id === fid); const m = modal(`<div class="row" style="margin-bottom:8px"><h3 style="margin:0 auto 0 0">${esc(fmtF(s.fecha))} · ${esc(s.titulo || '')}</h3><button data-cerrar>Cerrar</button></div><div id="m-img">Cargando…</div>`, true); m.querySelector('#m-img').innerHTML = `<img src="${(await getFoto(fid)) || f.thumb}" alt="" style="width:100%;max-height:75vh;object-fit:contain">`; }
  if (b.dataset.ltodas) {
    const s = S.sesiones[b.dataset.ltodas], fs = fotosDeSesion(s), dest = new Set(s.destacadas || []);
    const m = modal(`<div class="row" style="margin-bottom:8px"><h3 style="margin:0 auto 0 0">${esc(fmtF(s.fecha))} · ${fs.length} fotos</h3><button data-cerrar>Cerrar</button></div><p class="small mut">Toca ★ para destacar.</p><div class="thumbs" style="flex-wrap:wrap">${fs.map(f => `<span class="tf"><img src="${f.thumb}" alt="" style="width:110px;height:146px;object-fit:cover;border-radius:8px"><button class="star${dest.has(f.id) ? ' on' : ''}" data-mstar="${esc(f.id)}">★</button></span>`).join('')}</div>`, true);
    m.addEventListener('click', async ev => { const st = ev.target.closest('[data-mstar]'); if (!st) return; const ss = { ...S.sesiones[s.id] }, d = new Set(ss.destacadas || []); d.has(st.dataset.mstar) ? d.delete(st.dataset.mstar) : d.add(st.dataset.mstar); ss.destacadas = [...d]; await put('sesiones', ss); st.classList.toggle('on'); pintarLinea(S.clientes[CUR]); });
  }
  if (b.id === 'ln-pdf') exportar('pdf', await docTrayectoria(S.clientes[CUR]), 'Trayectoria ' + S.clientes[CUR].nombre);
});
$('#fo-linea').addEventListener('change', async e => { const t = e.target; if (t.dataset.llogro) { await put('sesiones', { ...S.sesiones[t.dataset.llogro], logro: t.value.trim() }); } });
async function docTrayectoria(c) {
  const ss = sesionesDe(c.id).slice().reverse(), bl = [`<div class="cl"><div><small>Atleta</small><b>${esc(c.nombre)}</b></div><div><small>Desde</small><b>${esc(fmtF(ss[0]?.fecha))}</b></div><div><small>Competencias</small><b>${ss.filter(s => s.competencia).length}</b></div></div>`];
  for (const s of ss) {
    const fs = fotosDeSesion(s), d = new Set(s.destacadas || []), elegidas = (fs.filter(f => d.has(f.id)).length ? fs.filter(f => d.has(f.id)) : fs).slice(0, s.competencia ? 4 : 2);
    if (!s.competencia && !d.size) continue;
    const imgs = []; for (const f of elegidas) imgs.push((await getFoto(f.id)) || f.thumb);
    bl.push(`<h2>${s.competencia ? '🏆 ' : ''}${esc(fmtF(s.fecha))} ${s.titulo ? '· <span style="font-weight:500">' + esc(s.titulo) + '</span>' : ''}</h2>${s.logro ? `<p style="margin:0 0 6px"><b>${esc(s.logro)}</b></p>` : ''}<div class="fts">${imgs.map(u => `<figure><img src="${u}" alt=""></figure>`).join('')}</div>`);
  }
  return { titulo: 'Trayectoria', bloques: bl, modelo: 'clasico' };
}

/* =================== APRENDE =================== */
const TEMAS = [
  ['🔥 Calorías: metabolismo basal y gasto del día', `El metabolismo basal (BMR) es lo que el cuerpo gasta en reposo. Se estima con fórmulas: IOM (la de tu Excel), Mifflin-St Jeor (buena para la mayoría) y Katch-McArdle (usa la masa magra; mejor cuando el % graso es confiable).\n\nEl gasto total del día (TDEE) = BMR × factor de actividad: 1,2 trabajo de escritorio; 1,4 camina; 1,6 entrena en gimnasio; 1,8 trabajo físico y entrena.\n\nPara bajar grasa suele usarse un déficit de 10 a 25 %; para ganar músculo, un superávit de 5 a 15 %. Las fórmulas son un punto de partida: ajusta según cómo cambien el peso y las medidas en 2 a 3 semanas.`],
  ['⚖️ Crudo y cocido', `Las tablas de alimentos (como la boliviana) dan los valores del alimento CRUDO.\n\n• Carnes y pescado pierden agua: 100 g crudos quedan en unos 70-80 g cocidos. Por eso 100 g de pollo cocido tienen más calorías que 100 g de pollo crudo.\n• Arroz, fideo, quinua y legumbres absorben agua: 100 g crudos se vuelven 230-280 g cocidos. 100 g de arroz cocido tienen unas 3 veces menos calorías que 100 g crudos.\n• Verduras: casi no cambia.\n\nRegla de oro: decide si el cliente pesa crudo o cocido y sé constante. Pacman convierte solo cuando tocas «Crudo» o «Cocido».`],
  ['🥩 Proteína según el objetivo', `Guía práctica en gramos por kilo de peso al día: 1,2-1,4 actividad general; 1,6-1,8 entrenamiento con pesas; 1,8-2,2 en déficit para cuidar el músculo o en preparación de competencia.\n\nRepartir la proteína en 3-6 comidas (20-40 g cada una) ayuda. En personas con enfermedad renal la proteína la define su médico.`],
  ['📏 Medir bien: perímetros y pliegues', `• Mide siempre del mismo lado, a la misma hora (mejor en ayunas) y con la misma cinta.\n• Cintura: en la parte más estrecha; abdomen: a la altura del ombligo; glúteo: en la parte más saliente.\n• Bíceps relajado y forzado: en el punto más grueso del brazo.\n• Repite cada medida 2 veces y anota el promedio.\n• Los pliegues los debe tomar siempre la misma persona: el error entre evaluadores es grande.`],
  ['📷 Fotos de progreso comparables', `• Misma luz (de frente, sin sombras duras), mismo fondo y misma distancia.\n• La cámara a la altura del ombligo, sin inclinar.\n• Misma ropa o la ropa de competencia.\n• Misma hora del día y misma condición (en ayunas o no).\n• Poses relajadas y luego las de su categoría. Así la comparación —tuya o de la IA— es justa.`],
  ['📅 Ajustar la dieta en el tiempo', `• Evalúa cada 1 a 2 semanas: peso promedio, cintura y fotos.\n• Si en 2 semanas no hay cambio, ajusta 5 a 10 % las calorías (o sube actividad).\n• Pérdida saludable de grasa: cerca de 0,5 a 1 % del peso por semana.\n• Los «días de recarga» o pausas de dieta ayudan a la adherencia en dietas largas.\n• Anota cómo duerme, rinde y se siente el cliente: es tan importante como la balanza.`],
  ['🏆 Preparación para competencia (general)', `• Empieza con tiempo: 16 a 24 semanas según cuánto le falte.\n• Cada categoría premia algo distinto: Bikini (líneas suaves, cintura y glúteo), Wellness (más desarrollo de glúteo y piernas), Figure/Physique (más masa y separación muscular). Revisa siempre el reglamento de la federación (NPC, WFF, NABBA).\n• Practica posing desde temprano y graba videos.\n• La última semana: pequeños ajustes de carbohidratos y sodio. Evita diuréticos y deshidratación extrema: son peligrosos y no mejoran el resultado.`],
  ['🏋️ Series y repeticiones', `• Fuerza: 3-6 repeticiones con descansos de 2-3 min.\n• Hipertrofia: 6-15 repeticiones (hasta 20-30 también sirve si se llega cerca del fallo), descansos de 60-120 s.\n• Resistencia/tono: 15-25 repeticiones, descansos cortos.\n• Progresa poco a poco: más peso, más repeticiones o una serie más.\n• Una pirámide como 20/20/15/12 sube el peso mientras bajan las repeticiones.`],
  ['💧 Hidratación', `• Guía: unos 35 ml por kilo de peso al día, más lo que se pierde entrenando.\n• Orina clara: buena señal.\n• En calor o entrenamientos largos, agrega electrolitos (sodio, potasio).`],
  ['🩺 Cuándo derivar a un médico', `Deriva o pide evaluación médica si el cliente tiene: diabetes, hipertensión, enfermedad renal o del corazón, embarazo, uso de medicamentos, mareos o desmayos, pérdida de la menstruación, dolor en el pecho, o señales de trastorno de la conducta alimentaria (miedo intenso a comer, atracones, vómitos, ejercicio compulsivo). Trabajar junto al médico protege al cliente y a ti.`],
];
function renderAprende() {
  apIniciar(); if (!NV.art && !NV.ocupado && iaLista()) nvSiguiente(); else nvPintar();
  $('#ap-lista').innerHTML = TEMAS.map(([t, x], i) => `<details class="card ap"${i ? '' : ' open'}><summary>${esc(t)}</summary><div>${esc(x).replace(/\n/g, '<br>')}</div></details>`).join('');
}

/* ---------- Aprende en internet (Wikipedia en español) ---------- */
const AP_TEMAS = {
  'Nutrición': ['nutrición deportiva', 'proteína dieta', 'carbohidrato', 'índice glucémico', 'fibra alimentaria', 'ácidos grasos omega-3', 'micronutriente', 'vitamina D', 'hierro nutrición', 'quinua', 'amaranto', 'tarwi', 'ayuno intermitente', 'dieta mediterránea', 'metabolismo basal', 'termogénesis', 'aminoácido esencial', 'densidad energética', 'edulcorante', 'leguminosa', 'calcio dieta', 'magnesio nutrición', 'probiótico', 'hidratación deporte'],
  'Entrenamiento': ['hipertrofia muscular', 'entrenamiento de fuerza', 'sentadilla', 'peso muerto', 'press de banca', 'hip thrust', 'entrenamiento interválico de alta intensidad', 'consumo máximo de oxígeno', 'fibra muscular', 'sobrecarga progresiva', 'periodización deportiva', 'estiramiento', 'calentamiento ejercicio', 'agujetas', 'umbral anaeróbico', 'resistencia aeróbica', 'pliometría', 'core musculatura'],
  'Salud': ['índice de masa corporal', 'tejido adiposo', 'grasa visceral', 'sueño', 'cortisol', 'insulina', 'resistencia a la insulina', 'hipertensión arterial', 'osteoporosis', 'sarcopenia', 'síndrome metabólico', 'colesterol', 'tiroides', 'menstruación deporte', 'estrés'],
  'Suplementos': ['creatina', 'proteína de suero', 'cafeína', 'beta-alanina', 'glutamina', 'aminoácidos de cadena ramificada', 'colágeno', 'L-carnitina', 'citrulina', 'bicarbonato de sodio deporte', 'melatonina', 'electrolito'],
  'Deporte': ['culturismo', 'fisicoculturismo femenino', 'powerlifting', 'halterofilia', 'crossfit', 'atletismo', 'maratón', 'ciclismo', 'natación', 'fútbol preparación física', 'yoga', 'pilates'],
};
let AP = { tema: 'Todo', art: null, vistos: [], ocupado: false };
function apIniciar() {
  $('#ap-temas').innerHTML = ['Todo', ...Object.keys(AP_TEMAS)].map(t => `<button class="mini${t === AP.tema ? ' on' : ''}" data-aptema="${esc(t)}">${esc(t)}</button>`).join('');
  const g = cfg().apGuardados || [];
  $('#ap-guardados').innerHTML = g.length ? `<h3>⭐ Guardados</h3>${g.map((a, i) => `<details class="card ap"><summary>${esc(a.t)}</summary><div>${esc(a.x).replace(/\n/g, '<br>')}<p class="row" style="margin-top:8px"><a href="${esc(a.u)}" target="_blank" rel="noopener">Leer completo</a><button class="mini del" data-apdel="${i}">Quitar</button></p></div></details>`).join('')}` : '';
  if (!AP.art && !AP.ocupado) apSiguiente();
  else apPintar();
}
function apPintar() {
  const a = AP.art, box = $('#ap-art');
  if (AP.ocupado) { box.innerHTML = '<p class="mut">Buscando algo interesante…</p>'; return; }
  if (!a) { box.innerHTML = '<p class="mut">Toca «Siguiente».</p>'; return; }
  if (a.error) { box.innerHTML = `<div class="aviso">${esc(a.error)}</div>`; return; }
  box.innerHTML = `<div class="row" style="align-items:flex-start;gap:14px">${a.img ? `<img src="${esc(a.img)}" alt="" style="width:130px;max-height:150px;object-fit:cover;border-radius:10px">` : ''}<div style="flex:1 1 260px"><span class="mini on" style="display:inline-block;margin-bottom:6px">${esc(a.tema)}</span><h3 style="margin:0 0 6px">${esc(a.t)}</h3><p style="line-height:1.6;margin:0">${esc(a.x)}</p><p class="small mut" style="margin:6px 0 0">Fuente: Wikipedia en español. Es información general; contrástala con tu formación.</p></div></div>`;
}
async function apTraer(q, tema) {
  const api = 'https://es.wikipedia.org/w/api.php?action=query&list=search&format=json&origin=*&srlimit=10&srsearch=' + encodeURIComponent(q);
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 12000);
  try {
    const r = await (await fetch(api, { signal: ctl.signal })).json();
    const res = (r.query?.search || []).filter(x => !AP.vistos.includes(x.title) && !/\(desambiguación\)|^Anexo:|^Lista de/.test(x.title));
    if (!res.length) return null;
    for (const x of res.slice(0, 4).sort(() => Math.random() - 0.5)) {
      const sm = await (await fetch('https://es.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(x.title.replace(/ /g, '_')), { signal: ctl.signal })).json();
      if (sm.type === 'disambiguation' || !sm.extract || sm.extract.length < 120) continue;
      { const qw = nrmE(q).split(/[^a-zñ0-9]+/).filter(w => w.length > 4), tx = nrmE(sm.title + ' ' + sm.extract); if (qw.length && !qw.some(w => tx.includes(w.slice(0, 6)))) continue; if (/personaje ficticio|novela|pelicula|serie de television|videojuego|album|cancion|banda de/.test(tx)) continue; }
      return { t: sm.title, x: sm.extract, img: sm.thumbnail?.source || '', u: sm.content_urls?.desktop?.page || ('https://es.wikipedia.org/wiki/' + encodeURIComponent(sm.title)), tema };
    }
    return null;
  } finally { clearTimeout(to); }
}
async function apSiguiente(consulta) {
  if (AP.ocupado) return;
  AP.ocupado = true; apPintar();
  try {
    let art = null;
    for (let intento = 0; intento < 4 && !art; intento++) {
      let tema = AP.tema, q = consulta;
      if (!q) { if (tema === 'Todo') { const ks = Object.keys(AP_TEMAS); tema = ks[Math.floor(Math.random() * ks.length)]; } const l = AP_TEMAS[tema]; q = l[Math.floor(Math.random() * l.length)]; }
      art = await apTraer(q, consulta ? 'Búsqueda' : tema);
      if (consulta) break;
    }
    AP.art = art || { error: consulta ? `No encontré un artículo sobre «${consulta}». Prueba con otra palabra o toca «Buscar más en Google».` : 'No encontré un artículo nuevo. Toca «Siguiente» otra vez.' };
    if (art) { AP.vistos.push(art.t); if (AP.vistos.length > 200) AP.vistos.shift(); }
  } catch (e) { AP.art = { error: 'Necesitas internet para traer artículos nuevos. Las guías de abajo funcionan sin internet.' }; }
  AP.ocupado = false; apPintar();
}

$('#nv-cats').onclick = e => { const b = e.target.closest('[data-nvc]'); if (!b) return; NV.cat = b.dataset.nvc; NV.art = null; nvSiguiente(); };
$('#nv-sig').onclick = () => nvSiguiente();
$('#nv-yt').onclick = () => window.open('https://www.youtube.com/results?search_query=' + encodeURIComponent(NV.art?.bus || (NV.cat === 'molecular' ? 'cocina molecular fácil' : 'receta fit fácil')), '_blank');
$('#nv-clonar').onclick = async () => { const u = await pedir('Pega el enlace del video de YouTube con la receta:'); if (u?.trim()) clonarRecetaYouTube(u.trim()); };
$('#nv-guardar').onclick = async () => { const a = NV.art; if (!a || a.error) return; const g = cfg().apGuardados || []; if (g.some(x => x.t === a.tit)) return toast('Ya estaba guardado'); await put('config', { ...cfg(), id: 'main', apGuardados: [{ t: a.tit, x: (a.x || '') + (a.ia ? '\n\n' + a.ia : ''), u: a.u || '', tema: NV_CAT[a.cat][0] }, ...g].slice(0, 100) }); toast('⭐ Guardado'); apIniciar(); };
$('#er-supl').onclick = () => { if (!S.clientes[ER.cid]) return toast('Primero elige una clienta'); const d = Object.values(S.dietas).filter(x => x.cid === ER.cid && x.hoja).sort((a, b) => (b.mod || '').localeCompare(a.mod || ''))[0]; sugerirSuplementos(ER.cid, d?.hoja || ''); };
$('#ap-sig').onclick = () => apSiguiente();
$('#ap-buscar').onclick = () => { const q = $('#ap-q').value.trim(); if (q) apSiguiente(q); };
$('#ap-q').onkeydown = e => { if (e.key === 'Enter') $('#ap-buscar').click(); };
$('#ap-temas').onclick = e => { const b = e.target.closest('[data-aptema]'); if (!b) return; AP.tema = b.dataset.aptema; $$('#ap-temas button').forEach(x => x.classList.toggle('on', x === b)); apSiguiente(); };
$('#ap-leer').onclick = () => { if (AP.art?.u) window.open(AP.art.u, '_blank'); };
$('#ap-google').onclick = () => { const q = AP.art?.t || $('#ap-q').value.trim() || 'nutrición deportiva'; window.open('https://www.google.com/search?q=' + encodeURIComponent(q + (AP.art?.tema && AP.art.tema !== 'Búsqueda' ? ' ' + AP.art.tema.toLowerCase() : '')), '_blank'); };
$('#ap-guardar').onclick = async () => { const a = AP.art; if (!a || a.error) return; const g = cfg().apGuardados || []; if (g.some(x => x.t === a.t)) return toast('Ya estaba guardado'); await put('config', { ...cfg(), id: 'main', apGuardados: [{ t: a.t, x: a.x, u: a.u }, ...g].slice(0, 100) }); toast('Guardado ⭐'); apIniciar(); };
$('#ap-guardados').onclick = async e => { const b = e.target.closest('[data-apdel]'); if (!b) return; const g = (cfg().apGuardados || []).slice(); g.splice(+b.dataset.apdel, 1); await put('config', { ...cfg(), id: 'main', apGuardados: g }); apIniciar(); };

/* =================== SUPLEMENTOS =================== */
const SUP_TIPOS = { proteina: '🥤 Proteína', creatina: '⚡ Creatina', vitamina: '💊 Vitamina / mineral', preentreno: '🔥 Pre-entreno', aminoacidos: '🧪 Aminoácidos', otro: '📦 Otro' };
const suplementos = () => alimentos().filter(f => f.sup).sort((a, b) => (a.tipo || '').localeCompare(b.tipo || '') || a.n.localeCompare(b.n));
const esSupl = f => f.sup || /suplement/i.test(f.c || '');
function tarjetaSup(f, mio) {
  const g = f.g || 0, k = Math.round((f.k || 0) * g / 100), p = Math.round((f.p || 0) * g / 10) / 10;
  return `<div class="card sup">${f.img ? `<img src="${f.img}" alt="">` : `<span class="ph0">${(SUP_TIPOS[f.tipo] || '📦').split(' ')[0]}</span>`}<div style="flex:1;min-width:0"><b>${esc(f.nombre || f.n)}</b><span class="mut">${esc([f.marca, SUP_TIPOS[f.tipo]?.replace(/^\S+ /, '')].filter(Boolean).join(' · '))}</span><div class="small" style="margin-top:4px">1 ${esc(f.u || 'porción')}${g ? ` = ${fmt(g)} g` : ''} · ${k} kcal${p ? ` · ${fmt(p)} g prot` : ''}</div>${f.dosis ? `<div class="small" style="color:#0b7285">💡 ${esc(f.dosis)}</div>` : ''}${f.aprox ? '<div class="small mut">Valores típicos de etiqueta: revisa tu sabor.</div>' : ''}
    <div class="row" style="margin-top:6px;gap:6px">${mio ? `<button class="mini" data-sued="${esc(f.id)}">Editar</button><button class="mini del" data-sudel="${esc(f.id)}">Borrar</button>` : `<button class="mini" data-sucopia="${esc(f.id)}">⭐ Agregar a mis suplementos</button>`}</div></div></div>`;
}
function renderCatalogo() {
  const q = C.norm($('#su-q')?.value || '');
  const l = alimentos().filter(f => esSupl(f) && !String(f.id).startsWith('u') && !f.oculto && (!q || C.norm(`${f.n} ${f.marca || ''} ${f.tipo || ''}`).includes(q))).sort((a, b) => (b.cat || 0) - (a.cat || 0) || a.n.localeCompare(b.n));
  $('#su-catl').innerHTML = l.length ? l.slice(0, 80).map(f => tarjetaSup(f, false)).join('') : '<p class="mut">Nada con ese nombre. Agrégalo con 📸 Agregar con fotos.</p>';
}
$('#su-q').addEventListener('input', debounce(renderCatalogo, 200));
$('#su-cat').addEventListener('toggle', renderCatalogo);
$('#su-catl').addEventListener('click', async e => { const b = e.target.closest('[data-sucopia]'); if (!b) return; const f = foodById(b.dataset.sucopia); if (!f) return; const o = { ...f, id: 'u' + nid(), sup: 1, tipo: f.tipo || 'otro', nombre: f.nombre || f.n.replace(/\s*\(.*$/, ''), c: 'Suplementos' }; delete o.base; delete o.cat; await put('alimentos', o); fver++; toast('⭐ Agregado a tus suplementos'); renderSuplementos(); });
function renderSuplementos() {
  if ($('#su-cat').open) renderCatalogo();
  const l = suplementos().filter(f => String(f.id).startsWith('u'));
  $('#su-lista').innerHTML = l.length ? l.map(f => {
    const g = f.g || 0, k = Math.round((f.k || 0) * g / 100), p = Math.round((f.p || 0) * g / 10) / 10;
    return `<div class="card sup">${f.img ? `<img src="${f.img}" alt="">` : `<span class="ph0">${(SUP_TIPOS[f.tipo] || '📦').split(' ')[0]}</span>`}<div style="flex:1;min-width:0"><b>${esc(f.nombre || f.n)}</b><span class="mut">${esc([f.marca, SUP_TIPOS[f.tipo]?.replace(/^\S+ /, '')].filter(Boolean).join(' · '))}</span><div class="small" style="margin-top:4px">1 ${esc(f.u || 'porción')}${g ? ` = ${fmt(g)} g` : ''}${k || p ? ` · ${k} kcal · ${fmt(p)} g prot` : ''}</div>${f.dosis ? `<div class="small mut">${esc(f.dosis)}</div>` : ''}
      <div class="row" style="margin-top:6px;gap:6px"><button class="mini" data-sued="${esc(f.id)}">Editar</button><button class="mini del" data-sudel="${esc(f.id)}">Borrar</button></div></div></div>`;
  }).join('') : '<div class="card"><p style="margin:0">Todavía no tienes suplementos. Toca <b>📸 Agregar con foto</b> y saca una foto a la etiqueta.</p></div>';
}
async function miniatura(file, lado = 360) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = url; });
    const k = Math.min(1, lado / Math.max(img.width, img.height)), cv = document.createElement('canvas');
    cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    return cv.toDataURL('image/jpeg', 0.75);
  } finally { URL.revokeObjectURL(url); }
}
function editarSuplemento(f, leido) {
  const d = f ? { tipo: f.tipo || 'otro', nombre: f.nombre || f.n.replace(/\s*\(.*$/, ''), marca: f.marca || '', unidad: f.u || 'porción', g: f.g || '', kcal: Math.round((f.k || 0) * (f.g || 0)) / 100, p: Math.round((f.p || 0) * (f.g || 0)) / 100, ch: Math.round((f.ch || 0) * (f.g || 0)) / 100, f: Math.round((f.f || 0) * (f.g || 0)) / 100, dosis: f.dosis || '', img: f.img || '', img2: f.img2 || '' } : { tipo: 'otro', unidad: 'scoop', ...leido };
  const v = x => x == null || x === '' ? '' : x;
  const m = modal(`<h3>${f ? 'Editar suplemento' : leido?.leido ? '📸 Esto leí de la etiqueta' : 'Nuevo suplemento'}</h3>
    ${leido?.leido ? '<p class="small" style="margin:0 0 8px"><b>Revisa los números</b> (la foto puede confundir alguno) y toca Guardar. Si falta algo, mira la etiqueta y escríbelo.</p>' : ''}
    <div class="row" style="align-items:flex-start;gap:12px">${d.img || d.img2 ? `<div style="display:flex;flex-direction:column;gap:6px">${[d.img, d.img2].filter(Boolean).map(u => `<img src="${u}" alt="" style="width:110px;border-radius:10px">`).join('')}</div>` : ''}
    <div class="grid" style="flex:1 1 300px"><label>Tipo<select id="s-tipo">${Object.entries(SUP_TIPOS).map(([k, l]) => `<option value="${k}"${k === d.tipo ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      <label>Nombre<input id="s-nombre" value="${esc(v(d.nombre))}" placeholder="Ej. Proteína whey chocolate"></label>
      <label>Marca<input id="s-marca" value="${esc(v(d.marca))}" placeholder="Ej. Optimum Nutrition"></label>
      <label>Se mide en<input id="s-u" list="s-us" value="${esc(v(d.unidad))}"><datalist id="s-us">${['scoop', 'medida', 'cuchara', 'capsula', 'tableta', 'sobre', 'porción'].map(x => `<option value="${x}">`).join('')}</datalist></label>
      <label>Gramos por ${esc(d.unidad || 'porción')}<input id="s-g" type="text" inputmode="decimal" value="${esc(v(d.g))}" placeholder="Ej. 30"></label></div></div>
    <p class="small mut" style="margin:10px 0 4px">Valores <b>por porción</b> (como dice la etiqueta). Las vitaminas pueden quedar en 0.</p>
    <div class="grid"><label>Kcal<input id="s-kcal" type="text" inputmode="decimal" value="${esc(v(d.kcal))}"></label><label>Proteína g<input id="s-p" type="text" inputmode="decimal" value="${esc(v(d.p))}"></label><label>Carbohidratos g<input id="s-ch" type="text" inputmode="decimal" value="${esc(v(d.ch))}"></label><label>Grasa g<input id="s-f" type="text" inputmode="decimal" value="${esc(v(d.f))}"></label></div>
    <label style="margin-top:8px">Cómo tomarlo (opcional)<input id="s-dosis" value="${esc(v(d.dosis))}" placeholder="Ej. 1 scoop después de entrenar con agua"></label>
    <div class="row" style="margin-top:14px"><button class="pri big" id="s-ok">Guardar</button><button data-cerrar>Cancelar</button></div>`, true);
  const q = id => m.querySelector('#s-' + id);
  const ponerNombre = () => { if (!q('nombre').value.trim()) q('nombre').value = { proteina: 'Proteína whey', creatina: 'Creatina', vitamina: 'Vitamina', preentreno: 'Pre-entreno', aminoacidos: 'Aminoácidos' }[q('tipo').value] || ''; };
  q('tipo').onchange = ponerNombre;
  q('ok').onclick = async () => {
    const num = id => aNum(q(id).value) || 0;
    const nombre = q('nombre').value.trim(), marca = q('marca').value.trim(), u = (q('u').value.trim() || 'porción').toLowerCase();
    if (!nombre) return toast('Escribe el nombre');
    const g = num('g') || 1, m100 = 100 / g;
    const o = { ...(f || {}), id: f?.id || ('u' + nid()), sup: 1, tipo: q('tipo').value, nombre, marca, n: `${({ proteina: /prote/i, creatina: /creat/i }[q('tipo').value]?.test(nombre) === false ? ({ proteina: 'Proteína ', creatina: 'Creatina ' })[q('tipo').value] : '')}${nombre}${marca ? ' ' + marca : ''} (1 ${u})`, c: 'Suplementos', u, g,
      k: num('kcal') * m100, p: num('p') * m100, ch: num('ch') * m100, f: num('f') * m100, dosis: q('dosis').value.trim(), img: d.img || '', img2: d.img2 || '' };
    delete o.base;
    await put('alimentos', o); fver++; cerrar(); toast('Suplemento guardado. Ya puedes usarlo en las dietas.', 5000);
    if (VISTA === 'suplementos') renderSuplementos();
  if (VISTA === 'archivos') renderArchivos();
  };
}
$('#su-nuevo').onclick = () => editarSuplemento(null, { tipo: 'proteina', nombre: 'Proteína whey', unidad: 'scoop' });
$('#su-lista').onclick = async e => {
  const ed = e.target.closest('[data-sued]'), dl = e.target.closest('[data-sudel]');
  if (ed) editarSuplemento(foodById(ed.dataset.sued));
  if (dl) { const f = foodById(dl.dataset.sudel); if (f && await confirmar('Borrar suplemento', `¿Borrar «${f.nombre || f.n}»? Las dietas que ya lo tienen no cambian.`)) { await del('alimentos', f.id); fver++; renderSuplementos(); } }
};
$('#su-foto').onclick = () => {
  const F = { frente: null, atras: null };
  const m = modal(`<h3>📸 Agregar suplemento</h3><p class="small mut" style="margin:0 0 10px">Saca 2 fotos: el <b>frente</b> (nombre y marca) y la <b>parte de atrás</b> (información nutricional). Si solo tienes una, también sirve.</p>
    <div class="row" style="gap:12px;align-items:stretch">${[['frente', '1️⃣ Frente', 'nombre y marca'], ['atras', '2️⃣ Atrás', 'información nutricional']].map(([k, t, d]) => `<label class="card" style="flex:1 1 150px;text-align:center;cursor:pointer;margin:0;padding:12px;color:var(--ink)"><input type="file" accept="image/*" data-sf="${k}" hidden><div data-sp="${k}" style="height:130px;display:flex;align-items:center;justify-content:center;font-size:44px;background:var(--soft,#f1f3f5);border-radius:10px">📷</div><b style="display:block;margin-top:8px">${t}</b><span class="mut small">${d}</span></label>`).join('')}</div>
    <div class="row" style="margin-top:14px"><button class="pri big" id="sf-leer" disabled>Leer y continuar</button><button data-cerrar>Cancelar</button></div>`, true);
  m.addEventListener('change', async e => { const i = e.target.closest('[data-sf]'); if (!i || !i.files[0]) return; F[i.dataset.sf] = i.files[0]; try { const u = await miniatura(i.files[0]); m.querySelector(`[data-sp="${i.dataset.sf}"]`).innerHTML = `<img src="${u}" alt="" style="max-height:130px;max-width:100%;border-radius:10px">`; F[i.dataset.sf + 'T'] = u; } catch { } m.querySelector('#sf-leer').disabled = !(F.frente || F.atras); });
  m.querySelector('#sf-leer').onclick = async () => {
    cerrar();
    const img = F.frenteT || F.atrasT || '', img2 = F.frenteT && F.atrasT ? F.atrasT : '';
    try {
      if (!window.Tesseract) { toast('Preparando el lector (la primera vez tarda un poco)…', 20000); await cargarScript('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js'); }
      const leer = async (f, n) => { if (!f) return ''; const r = await Tesseract.recognize(f, 'spa+eng', { logger: x => { if (x.status === 'recognizing text') estado(`📸 Leyendo foto ${n}… ${Math.round(x.progress * 100)} %`); } }); return r.data.text || ''; };
      const tf = await leer(F.frente, 1), ta = await leer(F.atras, F.frente ? 2 : 1); estado('');
      const todo = DICTADO.leerEtiqueta(tf + '\n' + ta), atras = ta ? DICTADO.leerEtiqueta(ta) : todo, frente = tf ? DICTADO.leerEtiqueta(tf) : null;
      const r = { ...todo, g: atras.g || todo.g, kcal: atras.kcal ?? todo.kcal, p: atras.p ?? todo.p, ch: atras.ch ?? todo.ch, f: atras.f ?? todo.f, nombre: (frente && frente.nombre) || todo.nombre, unidad: atras.unidad || todo.unidad };
      editarSuplemento(null, { ...r, img, img2, leido: true });
    } catch (err) { estado(''); toast('No pude leer las fotos (¿sin internet?). Escribe los datos; las fotos quedan guardadas.', 6000); editarSuplemento(null, { tipo: 'proteina', unidad: 'scoop', img, img2 }); }
  };
};

/* =================== LO QUE FALTA: buscar en internet, dictar receta o escribir a mano =================== */
const mayus1 = t => String(t || '').trim().replace(/^\p{L}/u, c => c.toUpperCase());
async function buscarInternet(q) {
  const u = 'https://world.openfoodfacts.org/cgi/search.pl?search_simple=1&json=1&page_size=24&lc=es&fields=product_name,product_name_es,brands,nutriments,serving_size,countries_tags&search_terms=' + encodeURIComponent(q);
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 15000);
  try {
    const j = await (await fetch(u, { signal: ctl.signal })).json();
    const nq = C.norm(q).split(' ')[0];
    return (j.products || []).map(p => { const n = p.nutriments || {}, k = n['energy-kcal_100g'] ?? (n['energy_100g'] != null ? n['energy_100g'] / 4.184 : null);
      return { n: (p.product_name_es || p.product_name || '').trim(), marca: String(p.brands || '').split(',')[0].trim(), k, p: n.proteins_100g ?? 0, ch: n.carbohydrates_100g ?? 0, f: n.fat_100g ?? 0, bo: (p.countries_tags || []).some(c => /bolivia|peru|argentina|chile/.test(c)) }; })
      .filter(x => x.n && x.k != null && x.k >= 0 && x.k < 950 && /[a-záéíóúñ]/i.test(x.n))
      .sort((a, b) => (b.bo - a.bo) || (C.norm(b.n).includes(nq) - C.norm(a.n).includes(nq)))
      .slice(0, 8);
  } finally { clearTimeout(to); }
}
function agregarFaltante(q, alListo, alVolver) {
  { const e0 = DICTADO.leerAlimento(DICTADO.numerosEnTexto(DICTADO.sinAcento(q))); if (e0.q && e0.q.length > 2) q = e0.q; }
  q = mayus1(q.replace(/\s*\([^)]*\)\s*$/, ''));
  const enBase = (() => { const f = DICTADO.buscarAlimento(C, alimentos(), DICTADO.sinAcento(q)); return f && DICTADO.buscarAlimento.ultimo >= 2 ? f : null; })();
  const m = modal(`<h3>➕ «${esc(q)}» no está en tus alimentos</h3><p class="small mut" style="margin:0 0 10px">Elige cómo agregarlo. Después se usa solo en todas tus dietas.</p>
    ${enBase ? `<div class="card" style="padding:10px 12px;margin:0 0 10px;border-left:5px solid #2b8a3e">✅ En tu base ya tienes <b>${esc(enBase.n)}</b> <button class="mini pri" id="af-base">Usar este</button></div>` : ''}
    <div id="af-ia"></div>
    <div class="row" style="gap:8px;margin-bottom:10px"><button class="pri" id="af-rec">📝 Es mi receta (dictar ingredientes)</button><button id="af-mano">✍️ Escribir los valores</button></div>
    <h4 style="margin:6px 0">🌐 Encontrado en internet <span class="small mut">(Open Food Facts, valores por 100 g)</span></h4><div id="af-res" style="display:grid;gap:6px;max-height:42vh;overflow:auto"><p class="mut">Buscando…</p></div>
    <div class="row" style="margin-top:10px"><button id="af-cancel">${alVolver ? '← Volver' : 'Cancelar'}</button></div>`, true);
  m.querySelector('#af-cancel').onclick = () => { cerrar(); alVolver && alVolver(); };
  m.querySelector('#af-base')?.addEventListener('click', async () => { const o = { ...enBase, alias: [...(enBase.alias || []), q] }; delete o.base; await put('alimentos', o); fver++; cerrar(); toast(`Usaré «${enBase.n}» cuando digas «${q}»`, 4000); alListo && alListo(o); });
  if (typeof iaResolverAlimento === 'function' && iaLista()) iaResolverAlimento(q, m.querySelector('#af-ia'), alListo);
  m.querySelector('#af-mano').onclick = () => { cerrar(); editarAlimento(null, q, o => alListo && alListo(o), alVolver); };
  m.querySelector('#af-rec').onclick = () => { cerrar(); dictarReceta(q, alListo, alVolver); };
  let L = [];
  const variantes = [q, q.split(' ').slice(0, 2).join(' '), q.split(' ')[0]].filter((x, i, a) => x && a.indexOf(x) === i);
  const intentar = async () => { for (const v of variantes) { const r = await buscarInternet(v); if (r.length) return r; } return []; };
  intentar().catch(() => new Promise(r => setTimeout(r, 1500)).then(intentar)).then(l => { L = l; const box = m.querySelector('#af-res'); if (!box) return; box.innerHTML = l.length ? l.map((x, i) => `<button data-ai="${i}" style="text-align:left"><b>${esc(x.n)}</b>${x.marca ? ` <span class="mut">· ${esc(x.marca)}</span>` : ''}<br><span class="small">${Math.round(x.k)} kcal · P ${fmt(x.p)} · CH ${fmt(x.ch)} · G ${fmt(x.f)} <span class="mut">por 100 g</span></span></button>`).join('') : '<p class="mut">No encontré nada en internet. Usa «Es mi receta» o «Escribir los valores».</p>'; })
    .catch(err => { const box = m.querySelector('#af-res'); if (box) box.innerHTML = `<p class="mut">La página de alimentos no respondió (${esc(String(err?.name === 'AbortError' ? 'tardó demasiado' : err?.message || 'sin conexión'))}). Usa la IA de Google, «Es mi receta» o «Escribir los valores».</p>`; });
  m.querySelector('#af-res').onclick = async e => {
    const b = e.target.closest('[data-ai]'); if (!b) return; const x = L[+b.dataset.ai];
    const o = { id: 'u' + nid(), n: q + (x.marca ? ` (${x.marca})` : ''), c: 'Mis alimentos', g: 100, k: +x.k, p: +x.p, ch: +x.ch, f: +x.f, fuente: 'Open Food Facts: ' + x.n };
    await put('alimentos', o); fver++; cerrar(); toast(`✅ «${o.n}» agregado: ${Math.round(o.k)} kcal por 100 g`, 4000); alListo && alListo(o);
  };
}
function dictarReceta(nombre, alListo, alVolver, inicial) {
  let porciones = 1;
  const RINDE = /(?:rinde|salen|para|son)\s+(\d+)\s*[a-zñ]*/;
  modalDictado({ titulo: `📝 Receta: ${esc(nombre)}`, boton: 'Guardar receta', alCancelar: alVolver, inicial,
    ejemplo: '200 gramos de queso crema light, 2 huevos, 30 gramos de avena, 1 cucharada de stevia, 100 gramos de frutillas. Rinde 6 porciones',
    vista: (t, box) => {
      const tt = DICTADO.sinAcento(DICTADO.numerosEnTexto(DICTADO.sinAcento(t))), mp = tt.match(RINDE);
      porciones = mp ? Math.max(1, +mp[1]) : 1;
      const texto = mp ? tt.replace(mp[0], ' ') : tt;
      if (!texto.trim()) { box.innerHTML = '<p class="mut small" style="margin:0">Di los ingredientes con sus cantidades y al final «rinde 6 porciones».</p>'; return null; }
      const its = (DICTADO.leerDieta(texto, C, alimentos())[0]?.items) || [];
      const ok = its.filter(i => i.f).map(i => nuevoItem(i.f, i.g, i.modo)), T = C.sumar(ok.map(itemN));
      box.innerHTML = `<ul>${its.map(i => i.f ? `<li>${esc(cant(nuevoItem(i.f, i.g, i.modo)))} <b>${esc(C.nombreLimpio(i.f.n))}</b></li>` : `<li class="no">❓ «${esc(i.q)}» no está <button class="mini" data-falta="${esc(i.q)}">➕ Agregar</button></li>`).join('')}</ul>
        <p style="margin:8px 0 0"><b>Total: ${fmt(T.kcal, 0)} kcal · ${fmt(T.g, 0)} g</b> · rinde <b>${porciones}</b> porción(es) → <b>${fmt(T.kcal / porciones, 0)} kcal</b> cada una</p>`;
      return ok.length && T.g ? { T, texto: t, porciones } : null;
    },
    alListo: async ({ T, texto, porciones: pz }) => {
      const k = 100 / T.g;
      const o = { id: 'u' + nid(), n: `${mayus1(nombre)} (receta)`, c: 'Mis recetas', g: Math.round(T.g / pz), u: 'porción', k: T.kcal * k, p: T.p * k, ch: T.ch * k, f: T.f * k, receta_txt: texto, aprox: 1 };
      await put('alimentos', o); fver++; toast(`✅ Receta «${o.n}» guardada: ${fmt(T.kcal / pz, 0)} kcal por porción`, 5000); alListo && alListo(o);
    } });
}

$('#ed-rev').addEventListener('click', e => {
  const a = e.target.closest('[data-rva]'), x = e.target.closest('[data-rvx]'); if (!a && !x) return;
  const i = +(a || x).dataset[a ? 'rva' : 'rvx'], q = String(ED.revisar[i] || '').replace(/\s*\([^)]*\)\s*$/, '');
  const quitar = () => { ED.revisar.splice(i, 1); marcar(); renderEditor(); };
  if (x) return quitar();
  agregarFaltante(q, () => { quitar(); toast('Agregado. Ya puedes ponerlo en la dieta.'); });
});
// comidas que se repiten (Desayuno… y otra vez Desayuno) = otra opción de día
function agruparOpciones(cs) {
  const dias = []; let cur = null;
  for (const c of cs) { if (!cur || cur.comidas.some(x => C.norm(x.nombre) === C.norm(c.nombre))) { cur = { nombre: 'Opción ' + (dias.length + 1), comidas: [] }; dias.push(cur); } cur.comidas.push(c); }
  if (dias.length === 1) dias[0].nombre = 'Lunes a sábado';
  return dias.length ? dias : [{ nombre: 'Lunes a sábado', comidas: [] }];
}
// «Clonar tal cual»: cada línea queda escrita como en tu Word; Pacman solo calcula por detrás
const CABECERA_COMIDA = /^\s*(?:comida\s*\d+\s*[:.-]?\s*)?(desayuno|media\s*ma[nñ]ana|almuerzo|media\s*tarde|merienda|cena|colaci[oó]n(?:\s*nocturna)?|pre\s*-?\s*entreno|post\s*-?\s*entreno|antes de dormir|antes de entrenar|despu[eé]s de entrenar|refrigerio)\b[^\n]{0,25}$|^\s*comida\s*\d+\s*[:.-]?\s*$/i;
const ORDEN_COMIDAS = ['Desayuno', 'Media mañana', 'Almuerzo', 'Media tarde', 'Cena', 'Antes de dormir'];
/* ---- Cálculo realista de cada línea de una dieta clonada ----
   Separa licuados e ingredientes «a + b», cuenta solo la primera opción de «x o y», no cuenta agua/café/té/estevia/cápsulas,
   usa porciones típicas cuando falta la cantidad (y lo anota para revisar) y une las recetas del documento con sus comidas. */
const CL_TYPO = [[/\bveruras?\b/g, 'verduras'], [/\bpolla\b/g, 'pollo'], [/\bpalata\b/g, 'palta'], [/\bmegnesio\b/g, 'magnesio'], [/\b(sc+o+p+s?|sco+p+s?|scopp)\b/g, 'scoop'], [/\bwaffles?\b|\bwafles?\b/g, 'wafle'], [/\bpanqueques?\b|\bpancakes?\b/g, 'wafle'], [/\bomelett?es?\b|\bomelet\b|\btortilla de huevos?\b/g, 'omelette'], [/\bremocha\b/g, 'remolacha'], [/\bchorrellana\b/g, 'chorrellana']];
const clNorm = t => { let s = String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/(\d),(\d)/g, '$1.$2').replace(/[^a-z0-9ñ./% ]/g, ' ').replace(/\.(?!\d)/g, ' '); for (const [re, v] of CL_TYPO) s = s.replace(re, v); return s.replace(/\s+/g, ' ').trim(); };
const clKeyReceta = t => clNorm(t).replace(/[./%]/g, ' ').replace(/\b(\w{4,})s\b/g, '$1').replace(/\b(de|con|la|el|y|en|a)\b/g, ' ').replace(/\s+/g, ' ').trim();
// lo que no aporta calorías (o casi nada)
const CL_CERO = /^(?:[\d.,\s]*(?:tazas?|vasos?|cucharillas?|cucharitas?|cucharadas?|sobres?|unidad(?:es)?|ml|gr?|gramos)?\s*(?:de\s+)?)?(cafe|te|mate|infusion|agua|flor de jamaica|jamaica|estevia|stevia|edulcorante|sucralosa|vinagre|canela|limon|sal|hielo|oregano|pimienta|comino|ajo)\b/;
const CL_SUPL = /\b(capsulas?|vitaminas?|magnesio|potasio|omega 3|omega|zinc|colageno|creatina|multivitaminico|minerales|electrolitos|cafeina|probiotico)\b/;
// porciones típicas cuando el documento no trae gramos: [regex, id, gramos por unidad o porción, nombre corto]
const CL_REF = [
  [/\bprote\w*\b.*\bscoop\b|\bscoop\b.*\bprote|\bmedida de prote/, 'b426', 30, 'proteína en polvo (1 scoop)'],
  [/\bkefir\b/, 'bcl03', 240, 'kéfir (taza)'],
  [/\bavena\b/, 'btA11', 80, 'avena (taza)', { taza: 80, cuchara: 10, cucharada: 10 }],
  [/\b(pechuga|pollo)\b(?!.*frit)/, 'bcl01', 150, 'pollo cocido', { porcion: 120 }],
  [/\b(bife|lomo|chuleta|res)\b(?!.*(frit|molida))/, 'bcl02', 150, 'carne de res cocida', { porcion: 120 }],
  [/\bcharque\b/, 'btF7', 35, 'charque'],
  [/\bcarne molida\b/, 'b192', 90, 'carne molida'],
  [/\bpalta\b/, 'b144', 40, 'palta (tajada)'],
  [/\bmelon\b/, 'b137', 100, 'melón (tajada)'],
  [/\byogh?urt griego\b/, 'b255', 250, 'yogurt griego (vaso)'],
  [/\bqueso\b/, 'b252', 20, 'queso'],
  [/^(?:[\d.,\s]*(?:unidad(?:es)?\s+de\s+)?)?(fruta|fruta a eleccion|1 fruta)\b|\bfruta a eleccion\b/, 'btC36', 150, 'fruta (1 unidad)'],
  [/\bplatano\b/, 'b154', 100, 'plátano'],
  [/\bsopa de verdura/, 'bcl04', 300, 'sopa de verduras', { plato: 300 }],
  [/\bensalada\b/, null, 0, 'ensalada'],
];
const CL_TAZA = [[/avena/, 80], [/arroz/, 185], [/quinua/, 170], [/kefir|yogh?urt|leche/, 240], [/fruta|papaya|frutilla|pina/, 150]];
function clFrac(s) { return s.replace(/\b(\d+)\s*\/\s*(\d+)\b(?!\s*\/)/g, (m, a, b) => +b ? String(Math.round(+a / +b * 100) / 100) : m).replace(/\b(\d+)\s*a\s*(\d+)\s*(gramos|gr|g)\b/g, (m, a, b, u) => `${(+a + +b) / 2} ${u}`); }
// una parte suelta («1/4 taza de kéfir», «Ensalada variada», «Queso raspado») → { f, g, sup } o { cero } o null
function clParte(txt, foods, idx, sup) {
  const n0 = clFrac(clNorm(txt)); if (!n0 || !/[a-z]{3}/.test(n0)) return null;
  const primera = n0.split(/\s+(?:o|u)\s+/)[0], gTot = (n0.match(/(\d+(?:\.\d+)?)\s*(gramos|gr|g|ml)\b/) || [])[1];
  let t = primera; if (gTot && !/\d+(?:\.\d+)?\s*(gramos|gr|g|ml)\b/.test(t)) t += ` ${gTot} g`;
  if (CL_CERO.test(t.replace(/\b(sin azucar|negro|tinto|verde)\b/g, '').trim()) && !/\b(leche|yogh?urt|avena|prote|fruta|kefir)\b/.test(t)) return { cero: 1 };
  if (CL_SUPL.test(t) && !/prote/.test(t)) return { cero: 1, supl: 1 };
  const e = DICTADO.leerAlimento(DICTADO.numerosEnTexto(t));
  for (const [re, id, gd, nom, por] of CL_REF) { if (!re.test(t)) continue; if (!id) break; const f = foods.find(x => x.id === id); if (!f) break;
    let g; if (e.unidad === 'g') g = e.n;
    else if (e.unidad === 'med') g = (e.n || 1) * (por?.[e.medNom?.replace(/s$/, '')] || (/taza|vaso/.test(e.medNom) ? (CL_TAZA.find(([r]) => r.test(t))?.[1] || e.med) : e.med));
    else if (/\bporcion/.test(t) && por?.porcion) g = (e.n || 1) * por.porcion;
    else g = (e.n || 1) * gd;
    if (e.n == null && e.unidad !== 'g') sup.push(`${nom}: sin cantidad, tomé ${Math.round(g)} g`);
    return { f, g: Math.round(g * 10) / 10 }; }
  if (e.unidad === 'med' && /taza|vaso/.test(e.medNom || '')) { const tz = CL_TAZA.find(([r]) => r.test(t)); if (tz) e.med = tz[1]; }
  const cands = idx.filter(x => t.includes(x.k)).sort((a, b) => b.k.length - a.k.length || (/frit/.test(C.norm(a.f.n)) && !/frit/.test(t) ? 1 : 0) - (/frit/.test(C.norm(b.f.n)) && !/frit/.test(t) ? 1 : 0));
  let f = cands[0]?.f || (e.q ? DICTADO.buscarAlimento(C, foods, e.q) : null); if (!cands.length && f && DICTADO.buscarAlimento.ultimo < 1.2) f = null;
  if (!f) return null;
  if (/frit/.test(C.norm(f.n)) && !/frit/.test(t)) { const otro = DICTADO.buscarAlimento(C, foods.filter(x => !/frit/i.test(x.n)), e.q || t); if (otro && DICTADO.buscarAlimento.ultimo >= 1.2) f = otro; }
  const g = DICTADO.gramosDe(C, f, e); if (e.n == null && e.unidad == null && !C.unidadDe(f)) sup.push(`${C.nombreLimpio(f.n)}: sin cantidad, tomé ${Math.round(g.g)} g`);
  return { f, g: g.g, modo: g.modo };
}
// suma de nutrientes de una parte
const clNut = r => r?.f ? C.nutri(r.f, C.gramosBase(nuevoItem(r.f, r.g, r.modo), r.f)) : { kcal: 0, p: 0, ch: 0, f: 0 };
// una línea completa de la dieta → item de Pacman (simple, compuesto, receta o sin calorías)
function clLinea(linea, foods, idx, recetas, sup) {
  const n = clNorm(linea), base = { texto: linea };
  if (/^\(.*\)\s*$/.test(linea.trim())) return { ...base, fid: '', n: linea, g: 0, k: 0, p: 0, ch: 0, f: 0, cero: 1 };
  // ¿es una receta del documento? «2 unidades de wafle de verdura» → 2 porciones de «Panqueque de verduras»
  const kl = clKeyReceta(linea.split(/\s+(?:o|ó|u)\s+/i)[0]);
  const rec = recetas.find(r => r.key && (` ${kl} `).includes(` ${r.key} `));
  if (rec) { const e = DICTADO.leerAlimento(DICTADO.numerosEnTexto(clFrac(n))), u = e.unidad === 'g' ? e.n / (rec.gPorcion || 100) : (e.n || 1), t = rec.porcion;
    return { ...base, fid: '', n: linea, receta: 1, rec: rec.nombre, uds: u, g: 100, k: t.kcal * u, p: t.p * u, ch: t.ch * u, f: t.f * u }; }
  // partes: lo de dentro del paréntesis con «+» (licuados) o lo separado por «+»
  let partes; const mp = linea.match(/^([^(]*)\((.*?)\)?\s*$/);
  let escalarA = 0;
  if (mp && /\+/.test(mp[2])) { const cab = clParte(mp[1], foods, idx, []); partes = cab?.f && (cab.f.receta || /^\(?r\d/i.test(cab.f.n) || /receta/i.test(cab.f.n)) ? [mp[1]] : mp[2].split('+');
    if (!cab) { const gm = mp[1].match(/^\s*(\d+(?:[.,]\d+)?)\s*(gramos|gr|g)\b/i); if (gm) escalarA = +gm[1].replace(',', '.'); } }
  else partes = linea.replace(/\([^)]*\)/g, m => /\d/.test(m) ? m : ' ').split(/\s\+\s|\s\+|\+\s|\s+con\s+(?=\d|una?\s|media\s)/i);
  const supL = [], rs = partes.map(p => clParte(p, foods, idx, supL)).filter(Boolean), con = rs.filter(r => r.f); if (!escalarA) sup.push(...supL);
  if (!rs.length) return null;
  if (!con.length) return { ...base, fid: '', n: linea, g: 0, k: 0, p: 0, ch: 0, f: 0, cero: 1 };
  if (con.length === 1 && partes.length === 1) return { ...nuevoItem(con[0].f, con[0].g, con[0].modo), ...base };
  let t = C.sumar(con.map(clNut));
  if (escalarA) { const gs = con.reduce((a, r) => a + (+r.g || 0), 0) || 1, k = escalarA / gs; t = { kcal: t.kcal * k, p: t.p * k, ch: t.ch * k, f: t.f * k }; }
  return { ...base, fid: '', n: linea, receta: 1, g: 100, k: t.kcal, p: t.p, ch: t.ch, f: t.f, gReal: escalarA || con.reduce((a, r) => a + (+r.g || 0), 0), partes: con.map(r => `${Math.round(r.g)} g ${C.nombreLimpio(r.f.n)}`) };
}
// recetas escritas en el documento (también en cuadros de texto): título «Nombre:», ingredientes y preparación
function clRecetas(LS, foods, idx, PASO_RE) {
  const out = [], usadas = new Set();
  for (let i = 0; i < LS.length; i++) {
    const h = LS[i]; if (!/^[^\d:]{3,40}:\s*$/.test(h) || CABECERA_COMIDA.test(h) || /^(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo|nombre|inicio|nota|antes|despu)/i.test(h)) continue;
    const ings = [], pasos = []; let j = i + 1;
    while (j < LS.length && ings.length < 12 && !PASO_RE.test(DICTADO.sinAcento(LS[j])) && !CABECERA_COMIDA.test(LS[j]) && !/:\s*$/.test(LS[j])) ings.push(LS[j++]);
    if (ings.length < 2 || j >= LS.length || !PASO_RE.test(DICTADO.sinAcento(LS[j]))) continue;
    while (j < LS.length && (PASO_RE.test(DICTADO.sinAcento(LS[j])) || /porcion|sale|rinde/i.test(LS[j]))) pasos.push(LS[j++]);
    const nombre = h.replace(/[:\s]+$/, ''), key = clKeyReceta(nombre), lineas = []; for (let k = i; k < j; k++) lineas.push(k);
    const dup = out.find(r => r.key === key); if (dup) { lineas.forEach(k => usadas.add(k)); i = j - 1; continue; }
    const sup = [], partes = ings.map(x => ({ x, r: clLinea(x, foods, idx, [], sup) })), tot = C.sumar(partes.map(p => p.r ? itemNdeClon(p.r) : { kcal: 0 }));
    const tp = pasos.join(' '), mr = tp.match(/(\d+)\s*(?:a|-|o)\s*(\d+)\s*porcion/i) || tp.match(/(\d+)\s*porcion/i), porciones = mr ? (mr[2] ? (+mr[1] + +mr[2]) / 2 : +mr[1]) : 1;
    const k1 = x => Math.round(x / porciones * 10) / 10, gTot = Math.round(partes.reduce((a, p) => a + (p.r ? (p.r.fid ? +p.r.g || 0 : +p.r.gReal || 0) : 0), 0));
    out.push({ nombre, key, ings, pasos, porciones, tot, gTot, gPorcion: gTot ? Math.round(gTot / porciones) : 0, porcion: { kcal: k1(tot.kcal), p: k1(tot.p), ch: k1(tot.ch), f: k1(tot.f) }, sup, lineas });
    i = j - 1;
  }
  return { recetas: out, usadas };
}
const itemNdeClon = it => it.fid ? itemN(it) : { kcal: +it.k || 0, p: +it.p || 0, ch: +it.ch || 0, f: +it.f || 0 };

// «Lunes Miércoles y Viernes» → «Martes, Jueves y Sábado» (de lunes a sábado; el domingo no se agrega)
const DIAS_LS = [['lunes', 'Lunes'], ['martes', 'Martes'], ['miercoles', 'Miércoles'], ['jueves', 'Jueves'], ['viernes', 'Viernes'], ['sabado', 'Sábado']];
function diasQueFaltan(nombres) { const usados = new Set(); for (const n of nombres) { const t = C.norm(n); DIAS_LS.forEach(([k]) => { if (new RegExp('\\b' + k).test(t)) usados.add(k); }); const r = t.match(/(lunes|martes|miercoles|jueves|viernes|sabado)\s*(?:a|al|hasta|-)\s*(lunes|martes|miercoles|jueves|viernes|sabado)/); if (r) { const ks = DIAS_LS.map(x => x[0]); for (let i = ks.indexOf(r[1]); i <= ks.indexOf(r[2]) && i >= 0; i++) usados.add(ks[i]); } }
  if (!usados.size) return ''; const f = DIAS_LS.filter(([k]) => !usados.has(k)).map(x => x[1]); return f.length ? f.length === 1 ? f[0] : f.slice(0, -1).join(', ') + ' y ' + f[f.length - 1] : ''; }
// «… ó», «… ó.», «… (ó)», «… /» al final de la línea («1 u» = 1 unidad, NO es opción): lo que sigue es OTRA OPCIÓN (se come una cosa u otra, nunca las dos)
const ALT_FIN = /(?:[\s(\/.,;]+(?:y\s*\/\s*)?(?:o|ó|ò)[\s).,;:…]*|(?<![\d½¼¾][\s.,]*)[\s(\/.,;]+u[\s).,;:…]*|\s*\/[\s.]*)$/i, ALT_INI = /^[\s(]*(?:o|ó|ò)[\s).:,]+(?=\S)/i, ALT_SOLO = /^[\s(\/]*(?:o|ó|ò)?[\s)\/.,:;]*$/i;
const sinAltFin = t => String(t).replace(ALT_FIN, '').trim();
// dietas guardadas antes: si la línea siguiente está marcada como otra opción y se perdió la «ó», se la devuelve
function devolverO(comidas) { for (const c of comidas || []) (c.items || []).forEach((it, k, L) => { const sig = L[k + 1]; if (sig?.alt === 1 && !ALT_INI.test(sig.texto || '') && !ALT_FIN.test(it.texto || it.n || '')) it.texto = (it.texto || it.n) + ' ó'; }); return comidas; }
function clonarTalCual(texto) {
  const foods = alimentos(), comidas = [], notas = [], revisar = []; let cur = null, receta = null;
  const PASO_RE = /^(y\s+|luego\s+|despu[eé]s\s+|finalmente\s+)?(poner|pon|ponga|mezcla|mezclar|licua|licuar|bate|batir|hornea|hornear|cocina|cocinar|agrega|agregar|a[nñ]ade|a[nñ]adir|coloca|colocar|lleva|llevar|deja|dejar|sirve|servir|refrigera|refrigerar|calienta|calentar|prepara|preparar|corta|cortar|pica|picar|incorpora|incorporar|vierte|verter|unta|untar|espolvorea|decora|decorar|retira|retirar|enfr[ií]a|enfriar|en una licuadora|en un bol|en un recipiente|en una sart[eé]n)\b/i;
  const cerrarReceta = () => { if (receta?.pasos.length) notas.push(`📖 Receta de ${receta.nombre}: ${receta.pasos.join(' ')}`); receta = null; };
  const idx = foods.filter(f => !f.oculto).map(f => ({ f, k: C.norm(C.nombreLimpio(f.n).replace(/\(.*?\)/g, ' ')).replace(/\s+/g, ' ').trim() })).filter(x => x.k.length >= 6);
  const LS = String(texto).split('\n').map(l => l.replace(/\s+/g, ' ').trim().replace(/^-?\d{8,}(?=\D)/, '').replace(/^-?\d+(?=\p{Lu}\p{Ll})/u, '').trim()).filter(Boolean); let grupo = null;
  // recetas del documento que otras líneas usan («2 waffles de verdura» → receta «Panqueque de verduras»): se calculan aparte
  const RC = clRecetas(LS, foods, idx, PASO_RE), saltar = new Set(RC.usadas);
  const recetas = RC.recetas.filter(r => LS.some((l, i) => !RC.recetas.some(o => o.lineas.includes(i)) && (` ${clKeyReceta(l.split(/\s+(?:o|ó|(?<![\d½¼¾]\s+)u)\s+/i)[0])} `).includes(` ${r.key} `)));
  for (const r of recetas) r.lineas.forEach(i => saltar.add(i));
  for (const r of RC.recetas) if (!recetas.includes(r)) r.lineas.forEach(i => saltar.delete(i));
  const sup = [], cabecera = []; let altSig = false;
  for (let li = 0; li < LS.length; li++) { const linea0 = LS[li]; if (saltar.has(li)) continue;
    let linea = linea0.replace(/^-?\d{8,}(?=\D)/, '').replace(/^[-•·*–]\s*/, '').replace(/\bscoopes\b/gi, 'scoops').trim(); if (!linea || /^-?\d+$/.test(linea)) continue;
    if (/^prot\s*:/i.test(linea)) continue; // la fila de totales se calcula sola
    let n = DICTADO.sinAcento(linea);
    if (/^opcion\s*\d+\s*[:.]?$/.test(n)) { cerrarReceta(); continue; }
    if (/^revisar \(no estaban en la base\)/.test(n)) { revisar.push(...linea.replace(/^[^:]*:\s*/, '').split(/,\s*/).filter(Boolean)); continue; }
    // receta dentro de la dieta: «Queque fit:» y luego los pasos de preparación
    if (receta && cur && (PASO_RE.test(n) || (/^[a-zñ(]/.test(linea) && !/^\d/.test(linea) && linea.length > 40 && !CABECERA_COMIDA.test(linea)))) { receta.pasos.push(linea.replace(/^\s*[-•]\s*/, '')); continue; }
    if (cur && PASO_RE.test(n) && linea.length > 30) { const it = cur.items[cur.items.length - 1]; receta = { nombre: it ? String(it.texto || it.n).replace(/[:\s]+$/, '') : 'la preparación', pasos: [linea] }; continue; }
    cerrarReceta();
    if (cur && /^[^\d:]{3,40}:\s*$/.test(linea) && !CABECERA_COMIDA.test(linea)) { const nom = linea.replace(/[:\s]+$/, ''); cur.items.push({ fid: '', n: nom, texto: nom, g: 0, k: 0, p: 0, ch: 0, f: 0 }); revisar.push(`${nom} (receta: agrega sus calorías con ➕)`); receta = { nombre: nom, pasos: [] }; continue; }
    if (CABECERA_COMIDA.test(linea)) {
      let nom = linea.replace(/^\s*comida\s*\d+\s*[:.-]?\s*/i, '').replace(/[:.\s]+$/, '').trim();
      if (/^despu[eé]s de entrenar/i.test(nom)) nom = 'Post entreno'; else if (/^antes de entrenar/i.test(nom)) nom = 'Pre entreno';
      if (!nom) { const prev = comidas.filter(c => !/entreno/i.test(c.nombre)).pop(); const k = prev ? ORDEN_COMIDAS.findIndex(x => C.norm(x) === C.norm(prev.nombre)) : -1; nom = ORDEN_COMIDAS[k + 1] || ('Comida ' + (comidas.length + 1)); }
      cur = { nombre: nom.charAt(0).toUpperCase() + nom.slice(1).toLowerCase(), items: [], num: +(linea.match(/comida\s*(\d+)/i)?.[1] || 0) || undefined, grupo: grupo || undefined }; grupo = null; comidas.push(cur); continue;
    }
    // «Después de entrenar: …» en la misma línea
    { const mx = linea.match(/^\s*(despu[eé]s de entrenar|antes de entrenar|post\s*-?\s*entreno|pre\s*-?\s*entreno)\s*:\s*(.+)$/i); if (mx && cur) { cur = { nombre: /antes|pre/i.test(mx[1]) ? 'Pre entreno' : 'Post entreno', items: [] }; comidas.push(cur); linea = mx[2]; n = DICTADO.sinAcento(linea); } }
    // «Lunes a jueves» / «Viernes y sábado» seguido de una comida: empieza un bloque de días
    if (/^(\s*(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bados?|domingos?)\s*(,|y|a|al)?)+\s*(\(.{0,40}\))?\s*:?\s*$/i.test(linea) && CABECERA_COMIDA.test((LS[li + 1] || '').replace(/^[-•·*–]\s*/, ''))) { cerrarReceta(); grupo = linea.replace(/:\s*$/, '').replace(/^./, x => x.toUpperCase()); continue; }
    // «Martes, jueves y viernes» suelto: va con la línea anterior
    if (cur && cur.items.length && /^(\s*(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bados?|domingos?)\s*(,|y)?)+\s*$/i.test(linea)) { const it = cur.items[cur.items.length - 1]; it.texto = `${it.texto} (${linea.toLowerCase()})`; continue; }
    if (!cur) { if (cabecera.length < 8 && !/^(nombre|inicio)\b/i.test(linea) && !/r[eé]gimen nutricional/i.test(linea)) cabecera.push(linea); continue; } // título, nombre, fecha…
    const e = DICTADO.leerAlimento(DICTADO.numerosEnTexto(n));
    const nn = C.norm(linea).replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' '), cont = idx.filter(x => nn.includes(x.k.replace(/[^a-z0-9ñ ]/g, ' ').replace(/\s+/g, ' '))).sort((a, b) => b.k.length - a.k.length)[0];
    if (/^nota\b|^indicaci|^recomendaci/.test(n) || (NOTA_RE.test(n) && !/\d+\s*(g|gr|gramos|ml|unidad|taza|vaso|scoop|rebanada|cuchar)/.test(n)) || (!cont && linea.length > 55 && /\+/.test(linea))) { notas.push(linea); continue; }
    // «sopa … ó» + «guiso …»: la segunda es otra opción, no se suma
    if (cur.items.length && ALT_SOLO.test(linea) && /[oóò\/]/i.test(linea)) { const p = cur.items[cur.items.length - 1]; p.texto = sinAltFin(p.texto || p.n) + ' ó'; altSig = true; continue; }
    if (cur.items.length && ALT_INI.test(linea)) altSig = true;
    if (altSig) { altSig = ALT_FIN.test(linea); if (altSig) linea = sinAltFin(linea) + ' ó'; cur.items.push({ fid: '', n: linea, texto: linea, g: 0, k: 0, p: 0, ch: 0, f: 0, alt: 1 }); continue; }
    altSig = ALT_FIN.test(linea);
    const it = clLinea(altSig ? sinAltFin(linea) : linea, foods, idx, recetas, sup);
    if (altSig) linea = sinAltFin(linea) + ' ó'; // la «ó» NUNCA se borra: sin ella la persona comería las dos cosas
    if (it) cur.items.push({ ...it, ...(altSig ? { texto: linea } : {}), calc: 1 });
    else { cur.items.push({ fid: '', n: linea, texto: linea, g: 0, k: 0, p: 0, ch: 0, f: 0 }); if (/[a-z]{3}/.test(n)) revisar.push(`${linea} (sin calorías)`); }
  }
  cerrarReceta();
  for (const r of recetas) {
    notas.push(`📖 Receta de ${r.nombre}: Ingredientes: ${r.ings.join(', ')}. ${r.pasos.join(' ')}`);
    revisar.push(`📖 ${r.nombre}: ${Math.round(r.tot.kcal)} kcal la receta entera${r.gTot ? ` (≈${r.gTot} g)` : ''}${r.porciones > 1 ? ` · ${String(r.porciones).replace('.', ',')} porciones → ${Math.round(r.porcion.kcal)} kcal, P ${Math.round(r.porcion.p)} g${r.gPorcion ? `, ≈${r.gPorcion} g` : ''} c/u` : ''}`);
    sup.push(...r.sup.map(x => `${r.nombre} · ${x}`));
  }
  if (LS.some(l => /\s(o|ó)\s/i.test(l))) revisar.push('Donde dice «esto o aquello» conté solo la primera opción');
  revisar.push(...[...new Set(sup)].map(x => '≈ ' + x));
  const cs = comidas.filter(c => c.items.length); let dias;
  if (cs.some(c => c.grupo)) { dias = []; for (const c of cs) { const ult = dias[dias.length - 1];
      if (c.grupo || !ult) dias.push({ nombre: c.grupo || 'Lunes a sábado', comidas: [] });
      else if (ult.comidas.some(x => C.norm(x.nombre) === C.norm(c.nombre))) { const nom = diasQueFaltan(dias.map(d => d.nombre)); dias.push({ nombre: nom || 'Otros días', comidas: [] }); revisar.push(nom ? `El segundo menú no decía los días: puse «${nom}» (los que faltaban). Si no es así, toca «Renombrar»` : 'El segundo menú no dice qué días es: lo llamé «Otros días» (toca «Renombrar»)'); }
      delete c.grupo; dias[dias.length - 1].comidas.push(c); } }
  else dias = agruparOpciones(cs);
  return { dias, notas: notas.join('\n'), revisar, cabecera, recetas: recetas.map(({ lineas, sup, ...r }) => r) };
}
/* =================== DIETAS Y RUTINAS MODELO (tus mejores) =================== */
function renderModelosDietas() {
  const ms = Object.values(S.dietas).filter(d => !d.cid).sort((a, b) => (a.titulo || '').localeCompare(b.titulo || '', 'es', { numeric: true }));
  $('#dt-modelos').innerHTML = ms.length ? `<div class="card" style="margin-bottom:14px;border-left:5px solid #f08c00"><h3 style="margin:0 0 8px">⭐ Mis dietas modelo (${ms.length})</h3><div style="display:grid;gap:6px">${ms.map(d => { const k = totDia(d.dias?.[0]).kcal; return `<div class="dh"><span><b>${esc(d.titulo || 'Dieta')}</b> <span class="mut small">· ${k ? fmt(k, 0) + ' kcal' : 'vacía'} · ${(d.dias?.[0]?.comidas || []).length} comidas</span></span><span class="row" style="gap:6px"><button class="mini" data-dv="p:${esc(d.id)}">👁 Ver</button><button class="mini pri" data-dusar="${esc(d.id)}">👤 Usar para una clienta</button><button class="mini del" data-dx="p:${esc(d.id)}" aria-label="Eliminar">✕</button></span></div>`; }).join('')}</div></div>` : '';
}
$('#dt-modelos').addEventListener('click', e => { const b = e.target.closest('[data-dusar]'); if (b) return usarModelo('dieta', b.dataset.dusar); accionDietas(e); });
// ajusta todas las cantidades de un día a unas calorías (verduras y suplementos quedan igual)
function escalarDia(dia, obj) {
  const items = dia.comidas.flatMap(c => c.items).filter(it => it.fid);
  const fijo = items.filter(it => esVerdura(it) || foodById(it.fid)?.sup).reduce((s, it) => s + itemN(it).kcal, 0);
  const mov = items.filter(it => !esVerdura(it) && !foodById(it.fid)?.sup), kMov = mov.reduce((s, it) => s + itemN(it).kcal, 0);
  if (!kMov || !obj) return;
  const k = Math.min(2.5, Math.max(0.4, (obj - fijo) / kMov));
  for (const it of mov) it.g = redondearItem(it, it.g * k);
}
function kcalDeClienta(cid) { const c = S.clientes[cid], u = c && ultima(cid), r = c && u ? C.calcular(c, u) : null; return r?.get ? Math.round(r.get / 10) * 10 : 0; }
function usarModelo(tipo, id) {
  const base = tipo === 'dieta' ? S.dietas[id] : S.rutinas[id]; if (!base) return;
  const cs = clientesActivos().sort(porNombre);
  const m = modal(`<h3>👤 Usar «${esc(base.titulo || '')}»</h3><label>¿Para qué clienta?<select id="um-cli"><option value="">— Elige —</option>${cs.map(c => `<option value="${esc(c.id)}">${esc(c.nombre)}</option>`).join('')}</select></label>
    ${tipo === 'dieta' ? '<label class="row" style="color:var(--ink);margin-top:10px;gap:8px"><input type="checkbox" id="um-aj" checked style="width:22px;height:22px"> <span id="um-txt">Ajustar las cantidades a sus calorías</span></label>' : ''}
    <div class="row" style="margin-top:14px"><button class="pri big" id="um-ok">Crear</button><button data-cerrar>Cancelar</button></div>`);
  const sel = m.querySelector('#um-cli');
  sel.onchange = () => { const k = kcalDeClienta(sel.value), t = m.querySelector('#um-txt'); if (t) t.textContent = k ? `Ajustar las cantidades a sus calorías (${fmt(k, 0)} kcal según su última evaluación)` : 'Ajustar a sus calorías (necesita una evaluación con peso y estatura)'; };
  m.querySelector('#um-ok').onclick = async () => {
    const cid = sel.value; if (!cid) return toast('Elige la clienta');
    cerrar();
    if (tipo === 'rutina') { const r = JSON.parse(JSON.stringify(base)); delete r.mt; r.inicio = C.hoy(); r.titulo = (base.titulo || 'Rutina'); return nuevaRutina(cid, r); }
    const d = copiaDieta(base, cid), k = kcalDeClienta(cid);
    d.titulo = 'Dieta ' + fmtF(C.hoy()) + ' · ' + (base.titulo || 'modelo');
    if (m.querySelector('#um-aj')?.checked && k) { d.kcal = k; d.dias.forEach(dia => escalarDia(dia, k)); }
    await put('dietas', d); ir('d-' + d.id); toast(k && m.querySelector('#um-aj')?.checked ? `Lista y ajustada a ${fmt(k, 0)} kcal ✅` : 'Lista ✅', 4000);
  };
}
// leer un archivo: Word, texto o foto (lectura de texto)
async function leerArchivoTexto(file) {
  if (/\.docx$/i.test(file.name)) { await cargarLib(LIB.zip); const z = await JSZip.loadAsync(await file.arrayBuffer()), x = z.file('word/document.xml'); if (!x) throw new Error('Word sin texto'); return textoDocx(await x.async('string')); }
  if (/\.txt$/i.test(file.name) || file.type === 'text/plain') return await file.text();
  if (/\.pdf$/i.test(file.name) || file.type === 'application/pdf') {
    await cargarLib(LIB.pdfjs); pdfjsLib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';
    const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise; let t = '';
    for (let p = 1; p <= pdf.numPages; p++) { const c = await (await pdf.getPage(p)).getTextContent(); let y = null;
      for (const it of c.items) { const yy = Math.round(it.transform?.[5] ?? 0); if (y !== null && Math.abs(yy - y) > 3 && !t.endsWith('\n')) t += '\n'; t += it.str; if (it.hasEOL && !t.endsWith('\n')) t += '\n'; y = yy; }
      t += '\n'; }
    t = t.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n');
    if (t.replace(/\s/g, '').length < 20) throw new Error('Ese PDF es una foto escaneada: sácale captura o foto y súbela como imagen.');
    return t;
  }
  if (/^image\//.test(file.type) && iaLista()) { try { toast('🤖 La IA está leyendo la foto…', 30000); const t = await iaLeerFoto(file, 'texto'); toast('Listo', 600); if (t && t.length > 10) return t; } catch (e) { toast('🤖 ' + e.message + ' · uso el lector normal', 4000); } }
  if (/^image\//.test(file.type)) {
    if (!window.Tesseract) { toast('Preparando el lector (la primera vez tarda un poco)…', 20000); await cargarScript('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js'); }
    const r = await Tesseract.recognize(file, 'spa', { logger: x => { if (x.status === 'recognizing text') estado(`📸 Leyendo la foto… ${Math.round(x.progress * 100)} %`); } }); estado(''); return r.data.text || '';
  }
  throw new Error('Ese tipo de archivo no lo puedo leer. Usa Word (.docx), PDF, una foto o texto.');
}
const NOTA_RE = /(agua|litro|indicaci|recomend|domingo|nota|importante|evitar|no consumir|dormir|sin excesos|libre)/;
function limpiarTextoDieta(t) {
  const L = String(t).split(/\n/), N = L.map(l => DICTADO.sinAcento(l));
  const i0 = N.findIndex(l => /desayuno|comida (1|uno)\b|media manana|almuerzo/.test(l));
  const cuerpo = [], notas = [];
  L.slice(Math.max(0, i0)).forEach((l, k) => { const n = N[Math.max(0, i0) + k]; if (NOTA_RE.test(n) && !/desayuno|almuerzo|cena|merienda|media/.test(n)) notas.push(l.trim()); else cuerpo.push(l); });
  return { texto: cuerpo.join('\n').trim(), notas: notas.filter(Boolean).join('\n') };
}
// logo del Word (la primera imagen), pequeño, para la vista «con el formato de tu Word»
async function logoDeWord(f) { try { if (!/\.docx$/i.test(f.name)) return ''; await cargarLib(LIB.zip); const z = await JSZip.loadAsync(await f.arrayBuffer()); const im = Object.keys(z.files).filter(n => /^word\/media\/.+\.(png|jpe?g)$/i.test(n)).sort()[0]; if (!im) return '';
  const b = await z.file(im).async('blob'); const bm = await createImageBitmap(b), L = 240, k = Math.min(1, L / Math.max(bm.width, bm.height)), cv = document.createElement('canvas'); cv.width = Math.round(bm.width * k); cv.height = Math.round(bm.height * k); cv.getContext('2d').drawImage(bm, 0, 0, cv.width, cv.height); return cv.toDataURL('image/jpeg', 0.85); } catch (e) { return ''; } }
$('#dt-cargar').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    toast('Leyendo el archivo…', 20000); const crudo = await leerArchivoTexto(f); toast('Listo', 600);
    const nomIni = f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
    const cs = clientesActivos().sort(porNombre);
    const m = modal(`<h3>📥 ${esc(f.name)}</h3><label>Nombre<input id="cg-n" value="${esc(nomIni)}" placeholder="Ej. Dieta 1 – Aumento de masa muscular"></label>
      <label style="margin-top:8px">¿Para quién?<select id="cg-c"><option value="">⭐ Dieta modelo (sin clienta)</option>${cs.map(c => `<option value="${esc(c.id)}">${esc(c.nombre)}</option>`).join('')}</select></label>
      <label class="row" style="margin-top:10px;gap:8px;align-items:center"><input type="checkbox" id="cg-mac" style="width:auto" ${verCalDef() ? 'checked' : ''}> <span><b>📊 Poner datos de calorías</b> al final de cada día (Prot, CH, Grasa, Kcal total)</span></label>
      <p style="margin:14px 0 8px;font-weight:700">¿Cómo la quieres?</p>
      <div style="display:grid;gap:8px"><button class="pri big" id="cg-tal" style="text-align:left">📋 Clonar tal cual<br><span class="small" style="font-weight:400">Tu texto exacto del Word, con el diseño nuevo de Pacman. Las calorías se calculan por detrás.</span></button>
      <button class="pri big" id="cg-hoja" style="text-align:left;background:#0b5d63;border-color:#0b5d63">📝 Abrir como hoja (suma y ajusta sola)<br><span class="small" style="font-weight:400">Queda tu mismo formato; Pacman llena PROT, CH, GR y KCAL y la puedes ajustar a su meta.</span></button>
      <button id="cg-conv" style="text-align:left">🧠 Convertir a alimentos de Pacman<br><span class="small mut" style="font-weight:400">Cada alimento queda en gramos y se puede ajustar, cambiar o escalar a las calorías de la clienta.</span></button>
      <button id="cg-env" style="text-align:left">📤 Enviar tal cual<br><span class="small mut" style="font-weight:400">Se envía tu mismo archivo, sin cambiar nada (dietas especiales). Queda guardado en su historial.</span></button></div>
      <div class="row" style="margin-top:10px"><button data-cerrar>Cancelar</button></div>`, true);
    const datos = () => { const mac = m.querySelector('#cg-mac').checked; if (mac !== verCalDef()) put('config', { ...(S.config.main || {}), id: 'main', macrosDia: mac }).catch(() => {}); return { nombre: m.querySelector('#cg-n').value.trim(), cl: m.querySelector('#cg-c').value, mac }; };
    m.querySelector('#cg-hoja').onclick = () => { const { cl } = datos(); cerrar(); abrirHoja({ cid: cl, texto: limpiarTextoDieta ? crudo : crudo }); };
    m.querySelector('#cg-tal').onclick = async () => {
      const { nombre, cl, mac } = datos(); cerrar();
      const r = clonarTalCual(crudo);
      const d = { id: nid(), cid: cl, titulo: nombre || (cl ? 'Dieta ' + fmtF(C.hoy()) : 'Dieta modelo'), fecha: C.hoy(), kcal: cl ? kcalDeClienta(cl) : 0, dias: r.dias, notas: r.notas || S.config.main?.notas || '', revisar: r.revisar, recetas: r.recetas, cabecera: r.cabecera, logo: await logoDeWord(f), vercal: mac, durSem: durSemDe(crudo.slice(0, 700)), talCual: 1, mod: new Date().toISOString() };
      await put('dietas', d); ir('d-' + d.id); toast(`📋 Clonada tal cual: ${r.dias.reduce((n, x) => n + x.comidas.length, 0)} comidas${r.dias.length > 1 ? ' en ' + r.dias.length + ' opciones' : ''}. Toca «Vista previa» para ver el diseño.`, 6000);
      setTimeout(async () => { if (cl) await ofrecerAviso(S.clientes[cl], d); document.querySelector('.exp [data-exp="ver"]')?.click(); }, 700);
    };
    m.querySelector('#cg-env').onclick = async () => {
      const { nombre, cl } = datos(), cli = S.clientes[cl];
      if (!cli) return toast('Elige para quién es la dieta (arriba, en «¿Para quién?»).', 5000);
      cerrar();
      try {
        await put('documentos', { id: nid(), cid: cl, tipo: 'dieta', titulo: nombre || nomIni, fecha: C.hoy(), archivo: f.name, texto: String(crudo || '').slice(0, 30000), talCual: 1, enviado: new Date().toISOString() });
        await enviarArchivo(cli, f, f.name, `Hola ${separarNombre(cli)[0]}, aquí tienes tu dieta 🥗`);
      } catch (er) { toast('No se pudo enviar: ' + (er.message || er), 6000); }
    };
    m.querySelector('#cg-conv').onclick = () => {
      const { nombre, cl } = datos(); cerrar();
      const { texto, notas } = limpiarTextoDieta(crudo);
      modalDictado({ titulo: '🧠 Revisa la conversión y guarda', cid: cl, conCliente: true, conNombre: 'Nombre', nombreInicial: nombre, boton: 'Guardar dieta', inicial: texto, vista: vistaDieta,
        ejemplo: 'Puedes corregir el texto aquí; lo que no reconozca tiene ➕ para agregarlo',
        alListo: async (comidas, cl2, nombre2) => {
          const { comidas: cs2, faltan } = comidasDeDictado(comidas);
          const d = { id: nid(), cid: cl2 || '', titulo: nombre2 || (cl2 ? 'Dieta ' + fmtF(C.hoy()) : 'Dieta modelo'), fecha: C.hoy(), kcal: cl2 ? kcalDeClienta(cl2) : 0, dias: agruparOpciones(cs2),
            notas: notas || S.config.main?.notas || 'Tomar bastante agua durante el día (en promedio 3 litros).', vercal: verCalDef(), revisar: faltan, mod: new Date().toISOString() };
          await put('dietas', d); toast(cl2 ? 'Dieta guardada para la clienta ✅' : `⭐ «${d.titulo}» guardada en tus dietas modelo`, 4000); ir('d-' + d.id);
        } });
    };
  } catch (err) { estado(''); toast('No pude leer el archivo: ' + (err.message || err), 6000); }
};
$('#ru-cargar').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    toast('Leyendo el archivo…', 20000); const t = await leerArchivoTexto(f); toast('Listo', 600);
    modalDictado({ titulo: '📥 Rutina cargada: revisa y guarda', cid: '', conCliente: true, conNombre: 'Ej. Rutina 1 – Glúteo 4 días', nombreInicial: f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '), boton: 'Guardar rutina', inicial: t, vista: vistaRutina,
      ejemplo: 'Puedes corregir el texto: «Día 1 pierna: sentadilla 4 de 12…»',
      alListo: (dias, cl, nombre) => { nuevaRutina(cl, { titulo: nombre || 'Rutina modelo', inicio: C.hoy(), duracion: 30, objetivo: '', precauciones: '', dias, notas: 'Realizar estiramientos de los músculos trabajados.' }); toast(cl ? 'Rutina guardada ✅' : '⭐ Guardada en tus rutinas modelo', 4000); } });
  } catch (err) { estado(''); toast('No pude leer el archivo: ' + (err.message || err), 6000); }
};

/* =================== EMPEZAR LIMPIO (con respaldo automático) =================== */
$('#aj-limpio').onclick = () => {
  const hoy = C.hoy();
  const cuenta = conHoy => ({
    dietas: Object.values(S.dietas).filter(d => !(conHoy && (d.fecha === hoy || (d.mod || '').startsWith(hoy)))),
    rutinas: Object.values(S.rutinas).filter(r => !(conHoy && (r.inicio === hoy || (r.mod || '').startsWith(hoy)))),
    docs: Object.values(S.documentos || {}),
    evals: Object.values(S.evals).filter(e => !(conHoy && e.fecha === hoy)),
    ses: Object.values(S.sesiones).filter(x => !(conHoy && x.fecha === hoy)),
  });
  const m = modal(`<h3>🧹 Empezar limpio</h3><p>Marca lo que quieres borrar. <b>Tus clientas se quedan</b> (nombre, datos y salud), y también tus alimentos, recetas y suplementos.</p>
    <label class="row" style="color:var(--ink);gap:8px;margin-bottom:8px;font-weight:700"><input type="checkbox" id="lp-hoy" checked style="width:22px;height:22px"> Conservar todo lo de hoy (${esc(fmtF(hoy))})</label>
    <div id="lp-ops" style="display:grid;gap:6px"></div>
    <p class="small" style="margin:12px 0 6px">Primero se descarga un <b>respaldo completo</b> (con fotos). Si algún día lo necesitas, lo subes en Importar y vuelve todo.</p>
    <label>Para confirmar, escribe <b>BORRAR</b><input id="lp-conf" autocomplete="off"></label>
    <div class="row" style="margin-top:12px"><button class="pri" id="lp-ok" disabled style="background:var(--bad);border-color:var(--bad)">Descargar respaldo y borrar</button><button data-cerrar>Cancelar</button></div>`, true);
  const pinta = () => { const c = cuenta(m.querySelector('#lp-hoy').checked);
    m.querySelector('#lp-ops').innerHTML = [['dietas', '🥗 Dietas', c.dietas.length], ['rutinas', '💪 Rutinas', c.rutinas.length], ['docs', '🗂 Archivos traídos de la PC (Word, Excel)', c.docs.length], ['evals', '📋 Evaluaciones', c.evals.length], ['ses', '📷 Fotos de evaluaciones', c.ses.length]]
      .map(([k, l, n]) => `<label class="row" style="color:var(--ink);gap:8px"><input type="checkbox" data-lp="${k}" checked style="width:22px;height:22px"> ${l}: <b>${n}</b></label>`).join(''); };
  pinta(); m.querySelector('#lp-hoy').onchange = pinta;
  m.querySelector('#lp-conf').oninput = e => { m.querySelector('#lp-ok').disabled = e.target.value.trim().toUpperCase() !== 'BORRAR'; };
  m.querySelector('#lp-ok').onclick = async () => {
    const c = cuenta(m.querySelector('#lp-hoy').checked), que = new Set($$('[data-lp]:checked', m).map(i => i.dataset.lp));
    cerrar();
    await respaldoCompleto();
    let n = 0; const paso = t => estado(`🧹 Borrando ${t}… ${n}`);
    try {
      if (que.has('dietas')) for (const d of c.dietas) { await del('dietas', d.id); n++; paso('dietas'); }
      if (que.has('rutinas')) for (const r of c.rutinas) { await del('rutinas', r.id); n++; paso('rutinas'); }
      if (que.has('docs')) for (const d of c.docs) { await del('documentos', d.id); n++; paso('archivos'); }
      if (que.has('evals')) for (const e of c.evals) { await del('evals', e.id); n++; paso('evaluaciones'); }
      if (que.has('ses')) for (const x of c.ses) { for (const f of fotosDeSesion(x)) await delFoto(f.id); await del('sesiones', x.id); n++; paso('fotos'); }
    } finally { estado(''); }
    modal(`<h3>✅ Listo, Pacman quedó limpio</h3><p>Se borraron ${n} registros. El respaldo se descargó por si lo necesitas.</p><p><b>Ahora carga lo mejor:</b></p><ul><li>🥗 <b>Dietas → 📥 Cargar dieta</b>: tu Word o foto. Ponle nombre (ej. «Dieta 1 – Aumento de masa muscular») y déjala <b>sin clienta</b> para que sea modelo.</li><li>💪 <b>Rutinas → 📥 Cargar rutina</b> igual.</li><li>📋 <b>Evaluaciones</b>: ☰ Más → <b>Importar</b> → el Excel de cada clienta. Cada fecha se guarda sola en su historial, sin duplicar.</li></ul><button class="pri" data-cerrar>Entendido</button>`);
    pintar(true);
  };
};

/* =================== RECETAS DESDE FOTO, WORD O DICTADO =================== */
function porcionesDeTexto(t) { const m = DICTADO.sinAcento(DICTADO.numerosEnTexto(DICTADO.sinAcento(t))).match(/(?:rinde|salen|porciones|para|unidades)\D{0,12}(\d+)|(\d+)\s*(?:porciones|unidades|wafles?|panqueques?|tajadas|personas)/); return m ? +(m[1] || m[2]) : 0; }
$('#rc-cargar').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  if (/^image\//.test(f.type) && iaLista()) {
    try { toast('🤖 La IA está mirando tu receta o plato…', 40000); const r = await iaLeerFoto(f, 'receta'); toast(r.nota ? '🤖 ' + r.nota : 'Listo', 4000);
      return dictarReceta(r.nombre || 'Receta', () => { if (VISTA === 'recetas') renderRecetas(); }, null, (r.ingredientes || []).join(', ') + (r.porciones ? `. Rinde ${r.porciones} porciones` : ''));
    } catch (err) { toast('🤖 ' + err.message + ' · uso el lector normal', 5000); }
  }
  try {
    toast('Leyendo la receta…', 20000); const t = await leerArchivoTexto(f); toast('Listo', 600);
    const lineas = t.split('\n').map(x => x.trim()).filter(Boolean);
    const nombre = (lineas.find(l => /[a-záéíóúñ]{3}/i.test(l) && !/\d/.test(l) && l.length < 40) || f.name.replace(/\.[^.]+$/, '')).replace(/^receta(\s+de)?\s*/i, '');
    const cuerpo = lineas.filter(l => l !== nombre && !/^(ingredientes|preparaci|modo de|pasos)/i.test(l)).join(', ');
    const pz = porcionesDeTexto(t);
    dictarReceta(nombre, () => { if (VISTA === 'recetas') renderRecetas(); }, null, cuerpo + (pz && !/rinde/i.test(cuerpo) ? `. Rinde ${pz} porciones` : ''));
  } catch (err) { estado(''); toast('No pude leer la receta: ' + (err.message || err), 6000); }
};
$('#rc-dictar').onclick = () => { const m = modal(`<h3>🎤 Dictar receta</h3><label>Nombre de la receta<input id="rd-n" placeholder="Ej. Wafle proteico"></label><div class="row" style="margin-top:12px"><button class="pri" id="rd-ok">Siguiente</button><button data-cerrar>Cancelar</button></div>`); m.querySelector('#rd-ok').onclick = () => { const n = m.querySelector('#rd-n').value.trim(); if (!n) return toast('Escribe el nombre'); cerrar(); dictarReceta(n, () => { if (VISTA === 'recetas') renderRecetas(); }); }; };

/* =================== REVISOR DE DATOS (corrige lo evidente y avisa lo dudoso) =================== */
const CERO_KCAL = /creatin|glutamin|bcaa|cafeina|beta.?alanin|multivitamin|vitamina [a-z0-9]|magnesio|zinc|carnitin|electrolit/;
function revisarDatos() {
  const auto = [], alertas = [];
  for (const f of alimentos()) {
    if (f.oculto || f.okRev) continue;
    const n = C.norm(f.n), k = +f.k || 0, est = 4 * (+f.p || 0) + 4 * (+f.ch || 0) + 9 * (+f.f || 0);
    if (CERO_KCAL.test(n) && !/prote|omega|colag|barra|gainer|ganador|leche|jugo/.test(n) && k > 20 && est < 0.5 * k) { auto.push({ f, msg: `${f.n}: estos suplementos no aportan calorías (tenía ${Math.round(k)} kcal/100 g)`, fix: { k: 0, p: 0, ch: 0, f: 0 } }); continue; }
    if (!f.tb && k > 50 && est > 0 && Math.abs(est - k) / Math.max(k, est) > 0.3) { alertas.push({ f, msg: `Los números no cuadran: dice ${Math.round(k)} kcal, pero su proteína, carbohidratos y grasa suman ${Math.round(est)} kcal (por 100 g).` }); continue; }
    if (/fruta|verdura|hortaliza/i.test(f.c || '') && k > 130 && !/palta|aguacate|coco|sec|deshidrat|pasa|frit|nuez|mani|almendra|harina|chip|polvo/.test(n)) alertas.push({ f, msg: `Una fruta o verdura con ${Math.round(k)} kcal por 100 g es rara. ¿Es seca, frita o en polvo?` });
  }
  return { auto, alertas };
}
async function aplicarRevisionAuto(silencio) {
  const { auto } = revisarDatos(); if (!auto.length) return 0;
  for (const a of auto) { const o = { ...a.f, ...a.fix, antes: { k: a.f.k, p: a.f.p, ch: a.f.ch, f: a.f.f }, corr: a.msg }; delete o.base; await put('alimentos', o); }
  fver++; if (!silencio) toast(`🧠 Corregí ${auto.length} dato(s) evidente(s) de tus alimentos. Míralos en Alimentos → «Revisar datos».`, 7000);
  return auto.length;
}
$('#al-datos').onclick = async () => {
  await aplicarRevisionAuto(true);
  const { alertas } = revisarDatos(), corr = alimentos().filter(f => f.corr && f.antes);
  const m = modal(`<h3>🧠 Revisión de datos de tus alimentos</h3>
    ${corr.length ? `<h4 style="margin:8px 0 4px">✅ Corregidos automáticamente (${corr.length})</h4><div style="display:grid;gap:6px">${corr.map(f => `<div class="dh"><span class="small">${esc(f.corr)}</span><button class="mini" data-desh="${esc(f.id)}">↩️ Deshacer</button></div>`).join('')}</div>` : ''}
    <h4 style="margin:12px 0 4px">⚠️ Para revisar (${alertas.length})</h4>${alertas.length ? `<div style="display:grid;gap:8px;max-height:52vh;overflow:auto">${alertas.slice(0, 60).map(a => `<div class="card" style="padding:10px 12px;margin:0"><b>${esc(a.f.n)}</b><div class="small">${esc(a.msg)}</div><div class="row" style="gap:6px;margin-top:6px"><button class="mini pri" data-rint="${esc(a.f.id)}">🌐 Buscar el dato real</button><button class="mini" data-red="${esc(a.f.id)}">✍️ Corregir a mano</button><button class="mini" data-rok="${esc(a.f.id)}">👍 Está bien</button></div></div>`).join('')}</div>` : '<p class="mut">Todo se ve bien. ✨</p>'}
    <div class="row" style="margin-top:12px"><button data-cerrar>Cerrar</button></div>`, true);
  m.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return; const id = b.dataset.desh || b.dataset.rint || b.dataset.red || b.dataset.rok; if (!id) return; const f = foodById(id); if (!f) return;
    if (b.dataset.desh) { const o = { ...f, ...f.antes, okRev: 1 }; delete o.antes; delete o.corr; delete o.base; await put('alimentos', o); fver++; cerrar(); toast('Deshecho'); $('#al-datos').click(); }
    if (b.dataset.rok) { const o = { ...f, okRev: 1 }; delete o.base; await put('alimentos', o); fver++; b.closest('.card').remove(); }
    if (b.dataset.red) { cerrar(); editarAlimento(f); }
    if (b.dataset.rint) {
      b.textContent = 'Buscando…'; const q = C.nombreLimpio(f.n).replace(/\(.*?\)/g, ' ').trim();
      try {
        const l = await buscarInternet(q); if (!l.length) { b.textContent = 'Sin resultados en internet'; return; }
        const box = b.closest('.card'); box.insertAdjacentHTML('beforeend', `<div style="display:grid;gap:4px;margin-top:6px">${l.slice(0, 5).map((x, i) => `<button class="mini" style="text-align:left" data-rset="${i}">${esc(x.n)}${x.marca ? ' · ' + esc(x.marca) : ''}: <b>${Math.round(x.k)} kcal</b> · P ${fmt(x.p)} · CH ${fmt(x.ch)} · G ${fmt(x.f)} /100 g</button>`).join('')}</div>`);
        box.onclick = async ev => { const s2 = ev.target.closest('[data-rset]'); if (!s2) return; ev.stopPropagation(); const x = l[+s2.dataset.rset]; const o = { ...f, k: +x.k, p: +x.p, ch: +x.ch, f: +x.f, antes: { k: f.k, p: f.p, ch: f.ch, f: f.f }, corr: `${f.n}: dato tomado de internet (${x.n}${x.marca ? ', ' + x.marca : ''})`, okRev: 1 }; delete o.base; await put('alimentos', o); fver++; box.innerHTML = `<b>✅ ${esc(f.n)}</b> corregido: ${Math.round(x.k)} kcal/100 g`; };
        b.remove();
      } catch { b.textContent = 'Sin internet ahora'; }
    }
  });
};

/* =================== IA DE GOOGLE (Gemini) =================== */
// La clave la pega Rodrigo en Ajustes; se guarda en su nube y vale para PC, celular y tablet.
// Nunca se envía el nombre de la clienta: solo sexo, edad, medidas, objetivo y salud.
const IA_MODELOS = ['gemini-flash-latest', 'gemini-3.8-flash', 'gemini-2.5-flash', 'gemini-flash-lite-latest', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'];
const iaCfg = () => cfg().ia || {};
const iacCfg = () => cfg().iac || {};   // Claude (Anthropic), opcional y de pago con la clave del coach
const iaLista = () => !!(iaCfg().key || iacCfg().key || window.__iaFake);
async function claudePedir(texto, { imagen, json = true, temp = 0.3, largo } = {}) {
  const c = iacCfg(), content = [];
  if (imagen) { const m = String(imagen).match(/^data:([^;]+);base64,(.*)$/); if (m) content.push({ type: 'image', source: { type: 'base64', media_type: /png|gif|webp/.test(m[1]) ? m[1] : 'image/jpeg', data: m[2] } }); }
  content.push({ type: 'text', text: texto + (json ? '\n\nResponde SOLO con el JSON pedido, sin texto antes ni después.' : '') });
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), largo ? 240000 : 120000);
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', signal: ctl.signal, headers: { 'x-api-key': c.key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json', 'anthropic-dangerous-direct-browser-access': 'true' }, body: JSON.stringify({ model: c.modelo || 'claude-sonnet-5-5', max_tokens: largo ? 16000 : 4096, temperature: Math.min(1, temp), messages: [{ role: 'user', content }] }) });
    const j = await r.json().catch(() => ({})), msg = j.error?.message || '';
    if (r.status === 401 || r.status === 403) throw new Error('Claude no aceptó la clave (revisa la clave en Ajustes)');
    if (r.status === 400 && /credit|balance|billing/i.test(msg)) throw new Error('Tu cuenta de Claude no tiene saldo de API');
    if (r.status === 429) throw new Error('Claude: límite de uso por minuto, intenta en un momento');
    if (r.status === 404 || (r.status === 400 && /model/i.test(msg))) { if (c.modelo !== 'claude-sonnet-4-5') { await put('config', { ...cfg(), id: 'main', iac: { ...c, modelo: 'claude-sonnet-4-5' } }); return claudePedir(texto, { imagen, json, temp }); } }
    if (!r.ok) throw new Error('Claude: ' + (msg || 'error ' + r.status));
    const t = (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('').trim();
    if (!json) return t;
    const m = t.match(/[\[{][\s\S]*[\]}]/); try { return JSON.parse(m ? m[0] : t); } catch { throw new Error('Claude respondió algo que no pude leer. Intenta de nuevo.'); }
  } catch (e) { if (e.name === 'AbortError') throw new Error('Claude tardó demasiado en responder.'); throw e; }
  finally { clearTimeout(to); }
}
// sensible: análisis de salud, ciclos y atletas → Claude si está conectada (más cuidadosa y no entrena con tus datos)
async function iaPedir(texto, opts = {}) {
  if (window.__iaFake) return window.__iaFake(texto, opts);   // solo para las pruebas automáticas
  const cc = iacCfg(), g = iaCfg(), usarClaude = cc.key && cc.ok !== false && (cc.uso === 'todo' || opts.sensible || !g.key);
  if (usarClaude) { try { return await claudePedir(texto, opts); } catch (e) { if (!g.key) throw e; toast('🟣 ' + e.message + ' · uso la IA de Google', 5000); } }
  return geminiPedir(texto, opts);
}
async function geminiPedir(texto, { imagen, json = true, temp = 0.3, largo } = {}) {
  const c = iaCfg(); if (!c.key) throw new Error('Falta conectar la IA en Ajustes');
  const parts = [{ text: texto }];
  if (imagen) { const m = String(imagen).match(/^data:([^;]+);base64,(.*)$/); if (m) parts.push({ inline_data: { mime_type: m[1], data: m[2] } }); }
  const body = JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: { temperature: temp, ...(json ? { responseMimeType: 'application/json' } : {}) } });
  const modelos = [...new Set([c.modelo, ...(c.modelos || []), ...IA_MODELOS].filter(Boolean))]; let ultimoError = null;
  for (const mo of modelos) {
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), imagen ? 90000 : largo ? 180000 : 60000);
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${mo}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': c.key }, body, signal: ctl.signal });
      const j = await r.json().catch(() => ({}));
      if (r.status === 404 || r.status === 400 && /model/i.test(j.error?.message || '')) { ultimoError = new Error('modelo no disponible'); continue; }
      if (r.status === 429) throw new Error('Llegaste al límite gratis de la IA por hoy (se renueva mañana).');
      if (r.status === 400 || r.status === 401 || r.status === 403) throw new Error((/key|API_KEY|permission|unauth/i.test(j.error?.message || '') ? 'Google no aceptó la clave' : 'La IA no aceptó la consulta') + ` (${r.status} ${j.error?.status || ''} ${(j.error?.details || []).map(x => x.reason).filter(Boolean).join(' ')}: ${String(j.error?.message || '').slice(0, 160)})`);
      if (!r.ok) { ultimoError = new Error(j.error?.message || 'Error ' + r.status); continue; }
      if (c.modelo !== mo) await put('config', { ...cfg(), id: 'main', ia: { ...c, modelo: mo } });
      const t = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim();
      if (!json) return t;
      try { return JSON.parse(t.replace(/^```(?:json)?\s*|\s*```$/g, '')); } catch { throw new Error('La IA respondió algo que no pude leer. Intenta de nuevo.'); }
    } catch (e) { if (e.name === 'AbortError') throw new Error('Google tardó demasiado en responder. Revisa tu internet e intenta de nuevo.'); if (/límite|clave|aceptó|leer|Google no/.test(e.message)) throw e; if (/fetch|network|Failed/i.test(e.message)) throw new Error('No pude llegar a Google (' + e.message + '). Revisa tu internet o el antivirus.'); ultimoError = e; }
    finally { clearTimeout(to); }
  }
  throw ultimoError || new Error('No pude conectar con la IA');
}
// pregunta a Google qué modelos tiene esta clave y elige el más rápido que sirva
async function iaElegirModelo() {
  const c = iaCfg(), ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': c.key }, signal: ctl.signal });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`Google no aceptó la clave (${r.status} ${j.error?.status || ''} ${(j.error?.details || []).map(x => x.reason).filter(Boolean).join(' ')}: ${String(j.error?.message || '').slice(0, 160)})`);
    const ms = (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => m.name.replace(/^models\//, ''));
    const puntaje = n => (/flash/.test(n) ? 50 : 0) + (/lite/.test(n) ? 8 : 0) + (/latest/.test(n) ? 6 : 0) - (/preview|exp|thinking|image|tts|audio|live|embedding|robotics|computer/.test(n) ? 40 : 0) + (parseFloat((n.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1]) || 0);
    const elegido = ms.filter(n => /^gemini/.test(n)).sort((a, b) => puntaje(b) - puntaje(a))[0];
    if (!elegido) throw new Error('Tu clave no tiene modelos de Gemini disponibles');
    await put('config', { ...cfg(), id: 'main', ia: { ...iaCfg(), modelo: elegido, modelos: ms.filter(n => /^gemini/.test(n) && /flash/.test(n)).slice(0, 8) } });
    return elegido;
  } catch (e) { if (e.name === 'AbortError') throw new Error('Google no respondió en 20 segundos. Revisa tu internet, el antivirus o el firewall de la PC.'); throw e; }
  finally { clearTimeout(to); }
}
function perfilAnonimo(cid) {
  const c = S.clientes[cid]; if (!c) return 'Sin datos de la persona.';
  const u = ultima(cid), r = u ? C.calcular(c, u) : null, edad = C.edadEn(c.fnac || c.nac || '') ?? (+c.edad || null);
  // último análisis de laboratorio: solo lo que hay que vigilar (sin nombre ni productos)
  let lab = ''; try { const an = analisisDe(cid).pop(); if (an) { const ev = evaluarAnalisis(an), fu = ev.filas.filter(x => x.t !== 'v');
    lab = `Último análisis (${an.fecha}): ` + (fu.length ? fu.map(x => `${x.n} ${x.v} ${x.u || ''} (${x.t === 'r' ? 'alerta' : 'vigilar'}${x.ref ? ', rango ' + x.ref : ''})`).join('; ') : 'todo dentro de rango'); } } catch (e) {}
  return [`Sexo: ${c.sexo === 'H' ? 'hombre' : 'mujer'}`, edad ? `Edad: ${edad} años` : '', u?.peso ? `Peso: ${u.peso} kg` : '', u?.est ? `Estatura: ${u.est} m` : '', r?.grasa != null ? `% graso: ${fmt(r.grasa, 1)}` : '', r?.magra ? `Masa magra: ${fmt(r.magra, 1)} kg` : '',
    c.objetivo ? `Objetivo: ${c.objetivo}` : '', c.tipo === 'competidor' ? `Compite (${c.fed || ''} ${c.cat || ''})` : '', c.dias ? `Entrena ${c.dias} días por semana` : '', (c.salud?.texto || '').trim() ? `Salud: ${c.salud.texto.trim()}` : '', r?.get ? `Meta según su evaluación: ${Math.round(r.get)} kcal, proteína ${Math.round(r.protG)} g, carbos ${Math.round(r.chG)} g, grasa ${Math.round(r.fatG)} g` : '', lab, (() => { try { if (!r?.get) return ''; const av = Object.values(avisosPlan(c, u, r, planDe(c))).filter(x => x[0] !== 'v').map(x => x[1]); return av.length ? 'Avisos de su plan (tenlos en cuenta): ' + av.join(' ') : ''; } catch (e) { return ''; } })(), 'Vive en La Paz, Bolivia (unos 3.600 m de altura).'].filter(Boolean).join('\n');
}
const IA_ROL = `Eres el equipo asesor de Rodrigo, coach de nutrición, fitness y fisicoculturismo en La Paz, Bolivia: piensas como nutricionista deportiva, médico deportólogo y entrenador a la vez.
Cómo trabajas con él:
- Usa evidencia científica actual (ISSN, ACSM, NSCA, ADA, OMS), alimentos comunes en Bolivia y porciones realistas (huevos enteros, carne de 10 en 10 g, recetas por porciones).
- Sé transparente con los números: si falta una cantidad, di qué supusiste. Calcula con cuidado y no inventes datos.
- Cruza todo lo que sabes de la persona: evaluación, meta de calorías y macros, análisis de laboratorio, entreno, etapa y salud. Considera la altura de La Paz.
- Da propuestas concretas que Rodrigo pueda aceptar o no: él decide siempre qué se cambia y qué se envía.
- Nunca recomiendes dosis, ciclos, fármacos ni sustancias: para eso, «consultar con su médico».
- Español sencillo, tono cercano, motivador y de equipo, sin juzgar. Breve y práctico.`;
// 1) alimento que falta → la IA da el dato
async function iaResolverAlimento(q, box, alListo) {
  if (!box) return;
  box.innerHTML = '<div class="card" style="padding:10px 12px;margin:0 0 10px;border-left:5px solid #7048e8">🤖 Preguntando a la IA de Google…</div>';
  try {
    const r = await iaPedir(`${IA_ROL}\nAlimento escrito en una dieta: «${q}». Si NO es un alimento (por ejemplo un día de la semana, una indicación o un error), responde {"esAlimento": false, "motivo": "…"}. Si es un alimento o suplemento, corrige la ortografía y responde JSON: {"esAlimento": true, "nombre": "nombre correcto y claro", "por100g": {"kcal": n, "proteina": n, "carbohidratos": n, "grasa": n}, "porcion": {"nombre": "unidad|taza|vaso|rebanada|porción|scoop|cucharada", "gramos": n}, "estado": "listo para comer|crudo|cocido|polvo", "nota": "dato breve útil"}. Los valores deben ser del alimento tal como se come normalmente (ej. gelatina ya preparada, café en taza).`);
    if (!r.esAlimento) { box.innerHTML = `<div class="card" style="padding:10px 12px;margin:0 0 10px;border-left:5px solid #f08c00">🤖 La IA dice que «${esc(q)}» <b>no es un alimento</b>${r.motivo ? ': ' + esc(r.motivo) : ''}.</div>`; return; }
    const v = r.por100g || {}, pg = +r.porcion?.gramos || 100, kp = Math.round((+v.kcal || 0) * pg / 100);
    box.innerHTML = `<div class="card" style="padding:10px 12px;margin:0 0 10px;border-left:5px solid #7048e8">🤖 <b>${esc(r.nombre || q)}</b>: ${Math.round(+v.kcal || 0)} kcal · P ${fmt(+v.proteina || 0)} · CH ${fmt(+v.carbohidratos || 0)} · G ${fmt(+v.grasa || 0)} <span class="mut">por 100 g</span><br><span class="small">1 ${esc(r.porcion?.nombre || 'porción')} ≈ ${pg} g = ${kp} kcal${r.nota ? ' · ' + esc(r.nota) : ''}</span><div class="row" style="margin-top:6px"><button class="mini pri" id="ia-usar">✅ Usar este dato</button></div></div>`;
    box.querySelector('#ia-usar').onclick = async () => {
      const o = { id: 'u' + nid(), n: `${mayus1(r.nombre || q)} (1 ${r.porcion?.nombre || 'porción'})`, c: 'Mis alimentos', g: pg, u: r.porcion?.nombre || 'porción', k: +v.kcal || 0, p: +v.proteina || 0, ch: +v.carbohidratos || 0, f: +v.grasa || 0, alias: [DICTADO.sinAcento(q)], fuente: 'IA de Google' };
      await put('alimentos', o); fver++; cerrar(); toast(`✅ «${o.n}» agregado con la IA`, 4000); alListo && alListo(o);
    };
  } catch (e) { box.innerHTML = `<div class="card" style="padding:10px 12px;margin:0 0 10px">🤖 ${esc(e.message)}</div>`; }
}
// 2) revisar la dieta antes de enviarla
async function iaRevisarDieta(d) {
  const lineas = d.dias.map(dia => `${dia.nombre}:\n` + dia.comidas.map(cm => `- ${cm.nombre}: ${cm.items.map(it => `${it.texto || cant(it) + ' de ' + nomItem(it)} (${Math.round(itemN(it).kcal)} kcal)`).join('; ')}`).join('\n')).join('\n');
  const t = totDia(d.dias[0]);
  const m = modal('<h3>🤖 Revisando con la IA de Google…</h3><p class="mut">Analiza calorías, proteína, verduras, fibra, harinas y su salud. Tarda unos segundos.</p>', true);
  try {
    const r = await iaPedir(`${IA_ROL}\nRevisa esta dieta para la persona descrita. Señala lo que está bien y lo que conviene cambiar (exceso o falta de proteína, verduras, fibra, pan o harinas, azúcar, grasas, agua, reparto de comidas, adecuación a su objetivo y salud).\nPERSONA:\n${perfilAnonimo(d.cid)}\nCalorías objetivo: ${d.kcal || 'no definidas'}\nTOTALES CALCULADOS POR PACMAN (son reales, úsalos): ${d.dias.map(di => { const x = totDia(di); return `${di.nombre}: ${Math.round(x.kcal)} kcal, P ${Math.round(x.p)} g, CH ${Math.round(x.ch)} g, G ${Math.round(x.f)} g`; }).join(' | ')}${(d.recetas || []).length ? `\nRECETAS: ${d.recetas.map(r => `${r.nombre} (${r.porciones} porciones de ≈${r.gPorcion || '?'} g, ${Math.round(r.porcion.kcal)} kcal c/u)`).join('; ')}` : ''}${(d.revisar || []).filter(x => /^≈/.test(x)).length ? `\nSUPUESTOS DE PACMAN: ${d.revisar.filter(x => /^≈/.test(x)).join('; ')}` : ''}\nDIETA:\n${lineas}\nResponde JSON: {"resumen": "1-2 frases", "puntos": [{"nivel": "ok|atencion|alerta", "texto": "…"}], "agua_litros": n, "cambios": ["órdenes cortas en este formato exacto: 'cambia X por Y', 'quita X de la cena', 'agrega 100 gramos de brócoli al almuerzo', 'arroz 100 gramos'"]}`);
    const ic = { ok: '🟢', atencion: '🟡', alerta: '🔴' };
    m.innerHTML = `<div class="row" style="margin-bottom:8px"><h3 style="margin:0 auto 0 0">🤖 Revisión de la IA</h3><button data-cerrar>Cerrar</button></div><p><b>${esc(r.resumen || '')}</b></p>
      <ul style="padding-left:18px">${(r.puntos || []).map(p => `<li style="margin:4px 0">${ic[p.nivel] || '•'} ${esc(p.texto)}</li>`).join('')}</ul>${r.agua_litros ? `<p>💧 Agua recomendada: <b>${esc(String(r.agua_litros))} L al día</b></p>` : ''}
      ${(r.cambios || []).length ? `<p style="margin:10px 0 4px"><b>Cambios sugeridos</b></p><ul style="padding-left:18px">${r.cambios.map(c => `<li>${esc(c)}</li>`).join('')}</ul><div class="row" style="margin-top:10px"><button class="pri big" id="ia-apl">✏️ Aplicar estos cambios (puedes editarlos)</button></div>` : ''}
      <p class="small mut" style="margin-top:10px">Sugerencias de IA: revísalas con tu criterio. Con enfermedades, coordina con su médico.</p>`;
    m.querySelector('#ia-apl')?.addEventListener('click', () => { cerrar(); dictarCambios(d, false, r.cambios.join(', ')); });
  } catch (e) { m.innerHTML = `<h3>🤖 No se pudo revisar</h3><p>${esc(e.message)}</p><button data-cerrar>Cerrar</button>`; }
}
// 3) dieta sugerida por la IA según la clienta
function iaDietaSugerida(cid0) {
  if (!iaLista()) return pedirIA();
  const cs = clientesActivos().sort(porNombre);
  const m = modal(`<h3>🤖 Dieta sugerida con IA</h3><label>Clienta<select id="is-c"><option value="">— Elige —</option>${cs.map(c => `<option value="${esc(c.id)}"${c.id === cid0 ? ' selected' : ''}>${esc(c.nombre)}</option>`).join('')}</select></label>
    <div class="grid" style="margin-top:8px"><label>Objetivo<select id="is-o"><option>Bajar grasa</option><option>Ganar músculo</option><option>Mantener y mejorar salud</option><option>Preparación de competencia</option><option>Rendimiento deportivo</option></select></label>
    <label>Comidas al día<select id="is-n">${[3, 4, 5, 6].map(n => `<option${n === 5 ? ' selected' : ''}>${n}</option>`).join('')}</select></label><label>Calorías objetivo<input id="is-k" inputmode="numeric" placeholder="automático"></label></div>
    <label style="margin-top:8px">Salud, gustos o indicaciones (ej. prediabetes, no come pescado, entrena a las 18:00)<textarea id="is-s" rows="2"></textarea></label>
    <div class="row" style="margin-top:12px"><button class="pri big" id="is-ok">🤖 Armar dieta</button><button data-cerrar>Cancelar</button></div>`, true);
  const sel = m.querySelector('#is-c'), pon = () => { const c = S.clientes[sel.value]; m.querySelector('#is-k').placeholder = kcalDeClienta(sel.value) ? fmt(kcalDeClienta(sel.value), 0) + ' (según su evaluación)' : 'automático'; m.querySelector('#is-s').value = c?.salud?.texto || ''; };
  sel.onchange = pon; pon();
  m.querySelector('#is-ok').onclick = async () => {
    const cid = sel.value; if (!cid) return toast('Elige la clienta');
    const obj = m.querySelector('#is-o').value, n = +m.querySelector('#is-n').value, kc = +m.querySelector('#is-k').value || kcalDeClienta(cid), extra = m.querySelector('#is-s').value.trim();
    m.innerHTML = '<h3>🤖 Armando la dieta…</h3><p class="mut">La IA está calculando porciones, verduras, proteína y agua según su perfil. Tarda unos segundos.</p>';
    try {
      const r = await iaPedir(`${IA_ROL}\nArma la MEJOR dieta de un día para esta persona.\nPERSONA:\n${perfilAnonimo(cid)}\nObjetivo: ${obj}\nComidas al día: ${n}\nCalorías objetivo: ${kc || 'calcúlalas tú'}\nIndicaciones: ${extra || 'ninguna'}\nUsa alimentos comunes en Bolivia (quinua, huevo, pollo, res, trucha, arroz, papa, camote, avena, pan integral, queso criollo, yogurt, frutas y verduras de temporada). Incluye verduras específicas, fibra, proteína suficiente y reparto adecuado. Cada alimento con cantidad clara en gramos, unidades, tazas o cucharadas.\nResponde JSON: {"comidas": [{"nombre": "Desayuno|Media mañana|Almuerzo|Media tarde|Cena|Antes de dormir", "alimentos": ["2 unidades de huevo", "1 rebanada de pan integral", "150 gramos de pechuga de pollo"]}], "agua_litros": n, "indicaciones": ["…"], "por_que": "2-3 frases explicando la estrategia"}`, { temp: 0.5 });
      const texto = (r.comidas || []).map(c => `${c.nombre}: ${(c.alimentos || []).join(', ')}`).join('.\n');
      const notas = [r.agua_litros ? `Tomar ${r.agua_litros} litros de agua al día.` : '', ...(r.indicaciones || [])].filter(Boolean).join('\n');
      cerrar();
      modalDictado({ titulo: '🤖 Dieta sugerida: revisa y guarda', cid, conCliente: true, conNombre: 'Nombre', nombreInicial: `Dieta ${fmtF(C.hoy())} · ${obj}`, boton: 'Guardar dieta', inicial: texto, vista: vistaDieta,
        ejemplo: r.por_que || 'Puedes corregir cualquier línea antes de guardar',
        alListo: async (comidas, cl, nombre) => {
          const { comidas: cs2, faltan } = comidasDeDictado(comidas);
          const d = { id: nid(), cid: cl || cid, titulo: nombre || 'Dieta sugerida', fecha: C.hoy(), kcal: kc || 0, dias: [{ nombre: 'Lunes a sábado', comidas: cs2 }], notas, vercal: verCalDef(), revisar: faltan, ia: r.por_que || '', mod: new Date().toISOString() };
          await put('dietas', d); ir('d-' + d.id); toast('🤖 Dieta sugerida guardada. Revísala con tu criterio.', 5000);
        } });
    } catch (e) { m.innerHTML = `<h3>🤖 No se pudo armar</h3><p>${esc(e.message)}</p><button data-cerrar>Cerrar</button>`; }
  };
}
// 4) foto → texto (dieta escrita a mano) o receta (incluso foto del plato)
async function iaLeerFoto(file, modo) {
  const url = await miniatura(file, 1600);
  if (modo === 'receta') return iaPedir(`${IA_ROL}\nEsta foto es una receta escrita o un plato preparado. Si es una receta, transcribe sus ingredientes con cantidades. Si es un plato, identifica los ingredientes y estima cantidades realistas. Responde JSON: {"nombre": "…", "ingredientes": ["40 gramos de avena", "2 unidades de huevo"], "porciones": n, "nota": "…"}`, { imagen: url });
  return iaPedir('Transcribe EXACTAMENTE el texto de esta imagen (una dieta, rutina o evaluación escrita), línea por línea, corrigiendo solo errores evidentes de ortografía. No agregues nada más.', { imagen: url, json: false, temp: 0 });
}
function pedirIA() { modal(`<h3>🤖 Conecta la IA de Google</h3><p>Para esto necesitas pegar tu clave gratuita de Google AI Studio en <b>Ajustes → 🤖 IA de Google</b>.</p><div class="row"><button class="pri" id="pi-ir">Ir a Ajustes</button><button data-cerrar>Cerrar</button></div>`).querySelector('#pi-ir').onclick = () => { cerrar(); ir('ajustes'); }; }
// Ajustes
function renderIAC() {
  const c = iacCfg(), box = $('#aj-iac'); if (!box) return;
  box.innerHTML = c.key ? `<p style="margin:0 0 8px">${c.ok ? '✅ <b>Conectada</b>' : '🔑 <b>Clave guardada</b> (toca «Probar»)'} · termina en <b>…${esc(c.key.slice(-4))}</b></p>
    <div class="row" style="margin-bottom:8px"><label class="small" style="max-width:340px">Usar Claude para<select id="iac-uso"><option value="sensible"${c.uso !== 'todo' ? ' selected' : ''}>Salud, ciclos y atletas (lo delicado)</option><option value="todo"${c.uso === 'todo' ? ' selected' : ''}>Todo lo que hace la IA en Pacman</option></select></label></div>
    <div class="row"><button id="iac-probar">Probar</button><button class="del" id="iac-quitar">Quitar</button></div>`
    : `<label>Pega aquí tu clave de Claude (empieza con sk-ant-…)<input id="iac-key" type="password" autocomplete="off" placeholder="Pega la clave completa"></label><div class="row" style="margin-top:8px"><button class="pri" id="iac-guardar" style="background:#7048e8;border-color:#7048e8">Guardar y probar</button></div>
    <p class="small mut" style="margin:8px 0 0">La clave se saca en <b>console.anthropic.com → API Keys</b>. La API de Claude <b>es de pago</b> (se cobra por uso, aparte de la suscripción de claude.ai): actívala solo si tú lo decides. Mientras no la pongas, Pacman sigue con la IA gratis de Google.</p>`;
}
$('#aj-iac')?.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'iac-quitar') { if (await confirmar('Quitar Claude', 'Pacman vuelve a usar solo la IA de Google.', 'Quitar')) { await put('config', { ...cfg(), id: 'main', iac: {} }); renderIAC(); } return; }
  if (b.id === 'iac-guardar') { const k = ($('#iac-key').value || '').replace(/[\s\u200B-\u200D\uFEFF]/g, ''); if (!/^sk-ant-/.test(k) || k.length < 30) return toast('Esa no parece una clave de Claude (empieza con sk-ant-).'); await put('config', { ...cfg(), id: 'main', iac: { key: k, uso: 'sensible' } }); }
  b.disabled = true; b.textContent = 'Probando…';
  try { const r = await claudePedir('Responde solo JSON {"ok": true}'); await put('config', { ...cfg(), id: 'main', iac: { ...iacCfg(), ok: !!r.ok } }); toast('✅ Claude conectada'); }
  catch (err) { await put('config', { ...cfg(), id: 'main', iac: { ...iacCfg(), ok: false } }); toast('🟣 ' + err.message, 8000); }
  renderIAC();
});
$('#aj-iac')?.addEventListener('change', async e => { if (e.target.id === 'iac-uso') { await put('config', { ...cfg(), id: 'main', iac: { ...iacCfg(), uso: e.target.value } }); toast('Listo'); } });
function renderIA() {
  renderIAC();
  const c = iaCfg(), box = $('#aj-ia'); if (!box) return;
  box.innerHTML = c.key ? `<p style="margin:0 0 8px">${c.ok ? '✅ <b>Conectada</b>' : '🔑 <b>Clave guardada</b> (toca «Probar»)'}${c.modelo && c.ok ? ` <span class="mut small">(${esc(c.modelo)})</span>` : ''} · empieza con <b>${esc(c.key.slice(0, 3))}</b>… termina en <b>…${esc(c.key.slice(-4))}</b> · ${c.key.length} caracteres. Funciona en tu PC, celular y tablet.</p><p class="small mut" style="margin:-4px 0 8px">Versión de Pacman: ${esc(String(window.PACMAN_V || (PC ? 'escritorio' : '—')))}</p><div class="row"><button id="ia-probar">🔌 Probar</button><button class="del" id="ia-quitar">Quitar clave</button></div>`
    : `<label>Pega aquí tu clave (empieza con AIza…)<input id="ia-key" type="password" autocomplete="off" placeholder="Pega la clave completa"></label><div class="row" style="margin-top:8px"><button class="pri" id="ia-guardar">Guardar y probar</button></div><p class="small mut" style="margin:6px 0 0">La clave queda guardada solo en tu nube privada. No la compartas por WhatsApp.</p>`;
}
$('#aj-ia').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.id === 'ia-quitar') { if (await confirmar('Quitar la IA', 'Pacman dejará de usar la IA de Google en todos tus equipos.', 'Quitar')) { await put('config', { ...cfg(), id: 'main', ia: {} }); renderIA(); } return; }
  if (b.id === 'ia-guardar') { const k = $('#ia-key').value.normalize('NFKC').replace(/[\u2010-\u2015\u2212]/g, '-').replace(/[\s\u200B-\u200D\uFEFF]/g, '').replace(/[^\x21-\x7E]/g, ''); if (k.length < 20) return toast('No encuentro la clave: copia todo el texto largo de la clave y vuelve a pegarlo', 6000); await put('config', { ...cfg(), id: 'main', ia: { key: k, ok: false } }); }
  b.disabled = true; b.textContent = 'Probando…';
  try { b.textContent = 'Conectando con Google…'; const mo = await iaElegirModelo(); b.textContent = 'Probando ' + mo + '…'; const r = await iaPedir('Responde solo JSON {"ok": true, "saludo": "un saludo motivador corto para un coach de nutrición"}'); await put('config', { ...cfg(), id: 'main', ia: { ...iaCfg(), ok: true } }); toast('🤖 ¡IA conectada! ' + (r.saludo || ''), 6000); }
  catch (err) { await put('config', { ...cfg(), id: 'main', ia: { ...iaCfg(), ok: false } }); modal(`<h3>🤖 Google no aceptó la conexión</h3><p class="small" style="background:var(--soft);padding:8px;border-radius:8px">${esc(err.message)}</p><p>Si la clave empieza con <b>AQ.</b> y tiene unos 53 caracteres, falta <b>habilitar la API de Gemini</b> en tu proyecto de Google (es gratis):</p><ol><li>Toca el botón de abajo (se abre Google Cloud con tu cuenta pacmanfitnessbol).</li><li>Toca <b>«Habilitar»</b> (Enable).</li><li>Vuelve aquí y toca <b>«Probar»</b>.</li></ol><div class="row"><button class="pri" id="ia-hab">Abrir y habilitar la API de Gemini</button><button data-cerrar>Cerrar</button></div>`).querySelector('#ia-hab').onclick = () => window.open('https://console.cloud.google.com/apis/library/generativelanguage.googleapis.com', '_blank'); }
  renderIA();
});

/* =================== DICTAR CAMBIOS SOBRE UNA DIETA =================== */
function buscarItemsEn(d, q, comida) {
  const toks = DICTADO.singular(DICTADO.sinAcento(q)).split(' ').filter(w => w.length > 2 && !/^(con|sin|del|las|los|una|uno)$/.test(w));
  if (!toks.length) return [];
  const res = []; let best = 0;
  d.dias.forEach((dia, di) => dia.comidas.forEach((cm, ci) => {
    if (comida && !C.norm(cm.nombre).includes(comida)) return;
    cm.items.forEach((it, ii) => {
      const n = DICTADO.sinAcento(String(it.n || it.texto || '').replace(/\(.*?\)/g, ' '));
      const sc = toks.filter(t => n.includes(t.length > 4 ? t.slice(0, -1) : t)).length / toks.length + (n.startsWith(toks[0]) ? 0.3 : 0);
      if (sc >= 0.5) { res.push({ di, ci, ii, sc }); best = Math.max(best, sc); }
    });
  }));
  return res.filter(r => r.sc >= best - 0.01);
}
function planCambios(base, texto) {
  const d = JSON.parse(JSON.stringify(base)), lineas = [], foods = alimentos(); let hechos = 0;
  const nomIt = it => C.nombreLimpio(it.n || it.texto || '');
  const quitar = []; // índices a borrar al final para no correr posiciones
  for (const o of DICTADO.leerCambios(texto)) {
    if (o.op === '?') { lineas.push(`<li class="no">❓ No entendí: «${esc(o.txt)}»</li>`); continue; }
    if (o.op === 'agregar' && o.sigue && /\d/.test(o.q)) { const e0 = DICTADO.leerAlimento(o.q); if (e0.q && buscarItemsEn(d, e0.q, o.comida).length) { o.op = 'cantidad'; o.cant = o.q.replace(e0.q, ' ').trim(); o.q = e0.q; } }
    if (o.op === 'agregar') {
      const e = DICTADO.leerAlimento(o.q), f = DICTADO.buscarAlimento(C, foods, e.q);
      if (!f) { lineas.push(`<li class="no">❓ «${esc(e.q || o.q)}» no está en tus alimentos <button class="mini" data-falta="${esc(e.q || o.q)}">➕ Agregar</button></li>`); continue; }
      const g = DICTADO.gramosDe(C, f, e); let puesto = '';
      d.dias.forEach(dia => {
        let cm = o.comida ? dia.comidas.find(x => C.norm(x.nombre).includes(o.comida)) : null;
        if (o.comida && !cm) { cm = { nombre: o.comida.replace(/^\w/, c => c.toUpperCase()), items: [] }; dia.comidas.push(cm); }
        cm = cm || dia.comidas[0]; if (!cm) return;
        const it = nuevoItem(f, g.g, g.modo); cm.items.push(it); puesto = cm.nombre; hechos++;
        if (!lineas.some(l => l.includes('data-a="' + f.id + cm.nombre + '"'))) lineas.push(`<li data-a="${esc(f.id + cm.nombre)}">➕ ${esc(cant(it))} de <b>${esc(C.nombreLimpio(f.n))}</b> → ${esc(cm.nombre)}${o.comida ? '' : ' <span class="mut small">(no dijiste la comida)</span>'}</li>`);
      });
      continue;
    }
    const ms = buscarItemsEn(d, o.q, o.comida);
    if (!ms.length) { lineas.push(`<li class="no">❓ No encontré «${esc(o.q)}»${o.comida ? ' en ' + esc(o.comida) : ''} en esta dieta</li>`); continue; }
    for (const m of ms) {
      const cm = d.dias[m.di].comidas[m.ci], it = cm.items[m.ii];
      if (o.op === 'quitar') { quitar.push(m); lineas.push(`<li>❌ Quitar <b>${esc(nomIt(it))}</b> <span class="mut small">(${esc(cm.nombre)})</span></li>`); hechos++; }
      else if (o.op === 'cantidad') {
        const f = foodById(it.fid); const e = DICTADO.leerAlimento(String(o.cant || '')); if (!f || e.n == null) { lineas.push(`<li class="no">❓ No entendí la cantidad para «${esc(o.q)}»</li>`); continue; }
        const g = DICTADO.gramosDe(C, f, e), antes = cant(it); it.g = g.g; it.modo = g.modo; hechos++;
        lineas.push(`<li>⚖️ <b>${esc(nomIt(it))}</b>: ${esc(antes)} → <b>${esc(cant(it))}</b> <span class="mut small">(${esc(cm.nombre)})</span></li>`);
      } else if (o.op === 'cambiar') {
        const e = DICTADO.leerAlimento(o.por), f = DICTADO.buscarAlimento(C, foods, e.q);
        if (!f) { lineas.push(`<li class="no">❓ «${esc(e.q || o.por)}» no está en tus alimentos <button class="mini" data-falta="${esc(e.q || o.por)}">➕ Agregar</button></li>`); break; }
        let ni;
        if (e.n != null) { const g = DICTADO.gramosDe(C, f, e); ni = nuevoItem(f, g.g, g.modo); }
        else { const kc = itemN(it).kcal, k100 = itemN(nuevoItem(f, 100, 'g')).kcal || f.k || 100; ni = nuevoItem(f, 100, 'u'); ni.g = redondearItem(ni, kc * 100 / k100); }
        lineas.push(`<li>🔁 ${esc(cant(it))} <b>${esc(nomIt(it))}</b> → <b>${esc(cant(ni))} ${esc(C.nombreLimpio(f.n))}</b> <span class="mut small">(${esc(cm.nombre)}${e.n == null ? ', mismas calorías' : ''})</span></li>`);
        cm.items[m.ii] = ni; hechos++;
      }
    }
  }
  quitar.sort((a, b) => b.ii - a.ii).forEach(m => d.dias[m.di].comidas[m.ci].items.splice(m.ii, 1));
  return { d, lineas, hechos };
}
function ultimaDieta(cid) { const u = historialDietas(cid)[0]; if (!u) return null; const obj = u.k === 'w' ? S.documentos[u.id] : S.dietas[u.id]; return obj ? { u, base: u.k === 'w' ? dietaDeWord(obj) : copiaDieta(obj), titulo: u.titulo } : null; }
// 🩺 la IA propone cambios a la ÚLTIMA dieta según el análisis y el informe; Rodrigo los revisa antes de crear la nueva
async function ajusteDietaAnalisis(cid) {
  const ud = ultimaDieta(cid); if (!ud) return toast('Esta clienta no tiene dieta para ajustar.', 5000);
  if (!iaLista()) return pedirIA();
  const an = analisisDe(cid).pop(); if (!an) return toast('Primero sube su análisis en 🩺 Salud.', 5000);
  const ev = evaluarAnalisis(an), g = infGeneralDe(cid)?.data, base = ud.base;
  const dieta = (base.dias || []).map(d => ({ dia: d.nombre || '', comidas: (d.comidas || []).filter(cm => cm.items?.length).map(cm => ({ comida: cm.nombre, items: cm.items.map(txtItem) })) }));
  toast('🩺 La IA está ajustando su dieta según el análisis…', 60000);
  try {
    const r = await iaPedir(`Eres nutricionista deportivo de fisicoculturismo. Ajusta la ÚLTIMA DIETA de esta atleta según su ANÁLISIS DE SANGRE y su INFORME (datos anónimos). Cambia SOLO lo necesario (máximo 8 cambios), con alimentos comunes en Bolivia, manteniendo su estructura, sus comidas y sus calorías parecidas salvo que el informe pida otra cosa. Nada de fármacos ni dosis de productos; suplementos solo básicos (omega-3, vitamina D, magnesio, electrolitos).
Escribe los cambios en este formato EXACTO, una orden por línea, SIN comas, y para la comida usa solo: desayuno, media mañana, almuerzo, media tarde, merienda, cena, pre entreno, post entreno o antes de dormir (la que corresponda a la dieta):
- cambia <alimento actual> por <alimento nuevo> en el <comida>
- <alimento> <cantidad> gramos en el <comida>
- quita <alimento> del <comida>
- agrega <cantidad> gramos de <alimento> al <comida>
Responde JSON {"ordenes":["..."],"motivos":["por qué, en 1 frase cada uno, ligado a un valor del análisis"],"notas":["indicaciones generales para la hoja de la dieta: agua, sal, horarios, etc."]}
ANÁLISIS: ${JSON.stringify(ev.filas.map(x => ({ examen: x.n, valor: x.v, unidad: x.u, rango: x.ref, estado: { v: 'normal', a: 'vigilar', r: 'alerta' }[x.t] })))}
INFORME: ${JSON.stringify(g ? { cuidar: g.cuidar, alimentacion: g.alimentacion, hidratacion: g.hidratacion, suplementos: g.suplementos } : {})}
DIETA: ${JSON.stringify(dieta).slice(0, 6000)}`, { temp: 0.3, sensible: true, largo: true });
    const ord = (r.ordenes || []).map(String).filter(Boolean).slice(0, 10); if (!ord.length) return toast('La IA no propuso cambios: su dieta ya va con el análisis.', 6000);
    const num = (S_ => { const n = Math.max(0, ...Object.values(S.dietas).filter(d => d.cid === cid).map(d => +(String(d.titulo || '').match(/dieta\s*(\d+)/i) || [])[1] || 0), +(String(ud.titulo).match(/dieta\s*(\d+)/i) || [])[1] || 0); return n ? n + 1 : ''; })();
    toast('', 1); dictarCambios(base, true, ord.join('\n'), { titulo: `Dieta ${num ? num + ' ' : ''}· Ajuste según análisis ${fmtF(C.hoy())}`, motivos: (r.motivos || []).map(String).slice(0, 8), notas: (r.notas || []).map(String).slice(0, 6) });
  } catch (e) { toast('IA: ' + (e.message || e), 7000); }
}
function dictarCambios(base, esNueva, inicial, extra) {
  modalDictado({ inicial, titulo: '🎤 Dictar cambios' + (esNueva ? ' (nueva dieta a partir de la anterior)' : ''), boton: esNueva ? 'Crear la nueva dieta' : 'Aplicar cambios',
    ejemplo: 'cambia el pollo por atún, arroz 150 gramos, quita el pan de la cena, agrega 2 huevos al desayuno',
    vista: (t, box) => {
      if (extra?.motivos?.length && !box.dataset.mot) { box.dataset.mot = 1; }
      if (!t.trim()) { box.innerHTML = '<p class="mut small" style="margin:0">Di solo lo que cambia: «cambia X por Y», «arroz 150 gramos», «quita X de la cena», «agrega X al desayuno».</p>'; return null; }
      const p = planCambios(base, t), tot = totDia(p.d.dias[0]).kcal;
      box.innerHTML = `${extra?.motivos?.length ? `<div class="pro-alerta pa-aviso" style="margin:0 0 8px"><b>🩺 Por qué estos cambios:</b><br>${extra.motivos.map(x => '• ' + esc(x)).join('<br>')}</div>` : ''}<ul>${p.lineas.join('')}</ul><p style="margin:8px 0 0;font-weight:700">Total del día: ${fmt(totDia(base.dias[0]).kcal, 0)} → ${fmt(tot, 0)} kcal</p>${extra?.notas?.length ? `<p class="small" style="margin:6px 0 0">📝 Se agrega a las notas de la dieta: ${extra.notas.map(esc).join(' · ')}</p>` : ''}`;
      return p.hechos ? p : null;
    },
    alListo: async p => {
      if (extra) { p.d.titulo = extra.titulo || p.d.titulo; if (extra.notas?.length) p.d.notas = [String(p.d.notas || '').trim(), '🩺 Ajuste según análisis (' + fmtF(C.hoy()) + '):', ...extra.notas.map(x => '• ' + x)].filter(Boolean).join('\n'); p.d.ajuste = { fecha: C.hoy(), motivos: extra.motivos || [], de: base.titulo || '' }; }
      if (esNueva) { await put('dietas', p.d); ir('d-' + p.d.id); toast(extra ? '✅ Dieta ajustada creada: revísala y envíala' : 'Nueva dieta creada con tus cambios', 5000); }
      else { ED.dias = p.d.dias; marcar(); renderEditor(); toast('Cambios aplicados'); }
    } });
}
$('#ed-cambios').onclick = () => dictarCambios(ED, false);
$('#ed-orto')?.addEventListener('click', () => revisarOrtografia('dieta'));
$('#rt-orto')?.addEventListener('click', () => revisarOrtografia('rutina'));
$('#ed-ia').onclick = () => iaLista() ? iaRevisarDieta(ED) : pedirIA();

/* =================== EVALUACIONES DEL DÍA (ver, enviar, seguir, borrar) =================== */
function diasEval(cid) {
  const m = new Map();
  for (const e of evalsDe(cid)) { const x = m.get(e.fecha) || { fecha: e.fecha, evs: [], ses: [] }; x.evs.push(e); m.set(e.fecha, x); }
  for (const s of sesionesDe(cid)) { const x = m.get(s.fecha) || { fecha: s.fecha, evs: [], ses: [] }; x.ses.push(s); m.set(s.fecha, x); }
  return [...m.values()].sort((a, b) => b.fecha.localeCompare(a.fecha));
}
let EVS_TODAS = false;
function renderErEvs() {
  const box = $('#er-evs'); if (!box) return;
  const c = S.clientes[ER.cid]; if (!c) { box.innerHTML = ''; return; }
  const ds = diasEval(c.id); if (!ds.length) { box.innerHTML = ''; return; }
  const lista = EVS_TODAS ? ds : ds.slice(0, 6);
  box.innerHTML = `<details class="card" open style="border-left:5px solid #0ca678"><summary style="cursor:pointer;font-weight:800;font-size:17px">📅 Sus evaluaciones (${ds.length})</summary>
    <div style="display:grid;gap:6px;margin-top:8px">${lista.map(x => { const e = x.evs[x.evs.length - 1], nf = x.ses.reduce((n, s) => n + fotosDeSesion(s).length, 0);
      return `<button class="evd" data-evd="${esc(x.fecha)}" style="text-align:left;display:flex;justify-content:space-between;gap:8px"><span><b>${esc(fmtF(x.fecha))}</b>${x.fecha === C.hoy() ? ' <span style="color:#0ca678;font-weight:700">· hoy</span>' : ''}</span><span class="mut">${e?.peso ? fmt(e.peso) + ' kg' : ''}${e?.cintura ? ' · cint. ' + fmt(e.cintura) : ''}${nf ? ` · 📷 ${nf}` : ''}</span></button>`; }).join('')}
    ${ds.length > 6 && !EVS_TODAS ? '<button class="lnk" data-evtodas="1">Ver todas</button>' : ''}</div></details>`;
}
$('#er-evs').addEventListener('click', e => {
  if (e.target.closest('[data-evtodas]')) { EVS_TODAS = true; renderErEvs(); return; }
  const b = e.target.closest('[data-evd]'); if (b) verDiaEval(ER.cid, b.dataset.evd);
});
async function verDiaEval(cid, fecha) {
  const c = S.clientes[cid], x = diasEval(cid).find(y => y.fecha === fecha); if (!c || !x) return;
  const e = x.evs[x.evs.length - 1], fotos = x.ses.flatMap(s => fotosDeSesion(s).map(f => ({ ...f, s })));
  const filas = e ? [...ER_CAMPOS, ...ER_MAS].filter(([k]) => !['fecha', '_bmi'].includes(k) && e[k] != null).map(([k, l, u]) => `<tr><td>${esc(l.replace(/ \(.*/, ''))}</td><td class="q"><b>${DOBLE[k] ? esc(txtDoble(e[k], e[DOBLE[k]])) : fmt(e[k], 2)}</b> ${esc(u || '')}</td></tr>`).join('') : '';
  const r = e ? C.calcular(c, e) : null;
  const m = modal(`<div class="row" style="margin-bottom:8px"><h3 style="margin:0 auto 0 0">📅 ${esc(c.nombre)} · ${esc(fmtF(fecha))}</h3><button data-cerrar>Cerrar</button></div>
    ${e ? `<table style="width:100%;margin-bottom:10px">${filas}${r?.bmi ? `<tr><td>BMI</td><td class="q"><b>${fmt(r.bmi, 1)}</b></td></tr>` : ''}${r?.grasa != null ? `<tr><td>% graso</td><td class="q"><b>${fmt(r.grasa, 1)} %</b></td></tr>` : ''}</table>${e.nota ? `<p class="mut">${esc(e.nota)}</p>` : ''}` : '<p class="mut">Ese día solo tiene fotos.</p>'}
    ${fotos.length ? `<div class="thumbs" style="flex-wrap:wrap;gap:8px">${fotos.map(f => `<button class="th" data-fv="${esc(f.id)}"><img src="${f.thumb}" alt="" style="width:96px;height:128px;object-fit:cover;border-radius:8px"><small>${esc(f.pose ? nomPose(f.s, f.pose) : '')}</small></button>`).join('')}</div>` : ''}
    <div class="row" style="margin-top:14px;gap:8px">${e ? '<button class="pri" id="vd-wa" style="background:#25a35a;border-color:#25a35a">📊 Enviar evaluación</button>' : ''}${fotos.length ? '<button class="pri" id="vd-fotos" style="background:#1c7ed6;border-color:#1c7ed6">📸 Enviar fotos (collage)</button>' : ''}<button id="vd-seguir">✏️ Seguir completando</button><button class="del" id="vd-borrar">✕ Eliminar</button></div>`, true);
  m.addEventListener('click', async ev => { const t = ev.target.closest('[data-fv]'); if (!t) return; const d = await getFoto(t.dataset.fv); if (d) modal(`<div class="row" style="margin-bottom:8px"><button data-cerrar>← Volver</button></div><img src="${d}" alt="" style="width:100%;max-height:78vh;object-fit:contain">`, true); });
  m.querySelector('#vd-wa')?.addEventListener('click', () => { cerrar(); enviarEvaluacion(c, e, fecha); });
  m.querySelector('#vd-fotos')?.addEventListener('click', async () => { cerrar(); const it = []; for (const f of fotos) it.push({ src: (await getFoto(f.id)) || f.thumb, et: f.pose ? nomPose(f.s, f.pose) : '' }); enviarFotos(c, it, fecha); });
  m.querySelector('#vd-seguir').onclick = () => {
    cerrar(); if (ER.cid !== cid) erCambiarCliente(cid);
    const v = { fecha }; if (e) for (const [k, x] of Object.entries(e)) if (!['id', 'cid', 'registrado', 'mt'].includes(k)) v[k] = typeof x === 'number' ? String(x).replace('.', ',') : x;
    ER = { cid, v, eid: e?.id, sid: x.ses[0]?.id }; ERF = { fotos: {}, nombres: {} }; pintarErFotos(); renderEvalRapida(false, true);
    $('#er-ok').innerHTML = `✏️ Completando la evaluación del ${esc(fmtF(fecha))}${fotos.length ? ` (ya tiene ${fotos.length} foto${fotos.length > 1 ? 's' : ''}; las nuevas se suman)` : ''}. Toca «Guardar» cuando termines.`;
    scrollTo(0, 0);
  };
  m.querySelector('#vd-borrar').onclick = async () => {
    cerrar();
    const q = modal(`<h3>Eliminar la evaluación del ${esc(fmtF(fecha))}</h3><p>¿Qué quieres borrar?</p><div class="row" style="gap:8px"><button class="del" id="b-med">Solo las medidas</button><button class="pri" id="b-todo" style="background:var(--bad);border-color:var(--bad)">Medidas y fotos</button><button data-cerrar>Cancelar</button></div>`);
    const borrar = async conFotos => { cerrar(); for (const ee of x.evs) await del('evals', ee.id); if (conFotos) for (const s of x.ses) { for (const f of fotosDeSesion(s)) await delFoto(f.id); await del('sesiones', s.id); } toast('Eliminada'); if (ER.eid && !S.evals[ER.eid]) ER.eid = null; renderEvalRapida(false); renderErEvs(); };
    q.querySelector('#b-med').onclick = () => borrar(false); q.querySelector('#b-todo').onclick = () => borrar(true);
  };
}


/* =================== INFORME DE AVANCE (imagen para enviar) =================== */
// todas las medidas que tenga la clienta: primera y última vez que se midió cada una
function avanceMedidas(c) {
  const evs = evalsDe(c.id).filter(e => e.peso != null || e.cintura != null); if (evs.length < 2) return null;
  const sube = c.objetivo === 'subir' || c.tipo === 'competidor' || c.tipo === 'comp' && c.etapa === 'volumen', H = c.sexo === 'H';
  const calc = evs.map(e => ({ e, r: C.calcular(c, e) }));
  const DEF = [['peso', 'Peso', 'kg', sube ? 1 : -1], ['grasa', '% graso', '%', -1, x => x.r.grasa], ['magra', 'Masa magra', 'kg', 1, x => x.r.magra], ['musculo', 'Masa muscular', 'kg', 1], ['visceral', 'Grasa visceral', '', -1],
    ['cuello', 'Cuello', 'cm', 0], ['hombro', 'Hombro', 'cm', H || sube ? 1 : 0], ['pecho', 'Pecho', 'cm', H || sube ? 1 : 0], ['cintura', 'Cintura', 'cm', -1], ['abdomen', 'Abdomen', 'cm', -1], ['gluteo', 'Glúteo', 'cm', sube ? 1 : 0], ['isquio', 'Isquiotibiales', 'cm', sube ? 1 : 0],
    ['cuadriceps', 'Cuádriceps', 'cm', sube ? 1 : 0], ['pantorrilla', 'Pantorrilla', 'cm', sube ? 1 : 0], ['biceps', 'Bíceps', 'cm', sube ? 1 : 0], ['biceps2', 'Bíceps forzado', 'cm', 1], ['antebrazo', 'Antebrazo', 'cm', sube ? 1 : 0], ['muneca', 'Muñeca', 'cm', 0], ['_bmi', 'IMC', '', sube ? 0 : -1, x => x.r.bmi]];
  const out = [];
  for (const [k, l, u, dir, fn] of DEF) {
    const serie = calc.map(x => [x.e.fecha, fn ? fn(x) : ipNum(x.e[k])]).filter(p => p[1] != null && isFinite(p[1]) && p[1] > 0); if (serie.length < 2) continue;
    const a = serie[0], b = serie[serie.length - 1], d = b[1] - a[1], tol = u === 'kg' || u === '%' ? 0.2 : u === 'cm' ? 0.4 : 0.1;
    const bien = Math.abs(d) < tol ? 0 : dir === 0 ? 2 : Math.sign(d) === dir ? 1 : -1;
    out.push({ k, l, u, a: a[1], b: b[1], fa: a[0], fb: b[0], d, bien, serie });
  }
  return { evs, out, ini: evs[0], fin: evs[evs.length - 1], sube };
}
// las mejores fotos antes / ahora por pose (elige la más nítida entre las 2 primeras y las 2 últimas sesiones)
async function avanceFotos(cid) {
  const ss = sesionesDe(cid).slice().reverse().filter(s => Object.keys(s.fotos || {}).length), out = [];
  const carga = async f => { const d = await getFoto(f.id) || f.thumb; return d ? await mejorarFoto(d, 900).catch(() => d) : null; };
  for (const [p, n] of [['frente', 'Frente'], ['latizq', 'Perfil izquierdo'], ['espalda', 'Espalda'], ['latder', 'Perfil derecho']]) {
    const con = ss.filter(s => s.fotos[p]); if (con.length < 2) continue;
    const pick = async arr => { let best = null; for (const s of arr) { const src = await carga(s.fotos[p]); if (!src) continue; const pts = await calidadFoto(src).catch(() => 50); if (!best || pts > best.pts) best = { src, pts, f: s.fecha }; } return best; };
    const q = Math.min(2, Math.floor(con.length / 2)), A = await pick(con.slice(0, q)), B = await pick(con.slice(-q)); if (A && B && A.f !== B.f) out.push({ pose: n, A, B });
    if (out.length >= 3) break;
  }
  return out;
}
// 🤖 diagnóstico general e inteligente (datos anónimos), guardado para no repetir la consulta
async function avanceDiagnostico(c, med) {
  const firma = med.evs.length + '|' + med.fin.fecha + '|' + med.out.map(x => x.k + x.b).join(',');
  const key = 'pacman-diag-' + c.id; try { const g = JSON.parse(localStorage.getItem(key) || 'null'); if (g && g.firma === firma) return g.data; } catch (e) {}
  if (!iaLista()) return null;
  const cx = contextoSalud(c.id), ent = sesionesEnt(c.id), ult30 = ent.filter(s => diasEntre(s.fecha, C.hoy()) <= 30).length;
  const datos = { sexo: c.sexo === 'H' ? 'hombre' : 'mujer', edad: cx.edad, objetivo: c.objetivo || '', tipo: c.tipo || '', etapa: cx.etapa || '', competencia_en_semanas: cx.sem ?? null,
    semanas_de_proceso: Math.round(diasEntre(med.ini.fecha, med.fin.fecha) / 7), evaluaciones: med.evs.length, kcal_dieta_actual: cx.kcal, entrenos_ultimos_30_dias: ult30,
    medidas: med.out.map(x => ({ medida: x.l, unidad: x.u, inicio: +x.a.toFixed(1), hoy: +x.b.toFixed(1), cambio: +x.d.toFixed(1), evolucion: x.serie.map(p => [p[0], +(+p[1]).toFixed(1)]) })) };
  const r = await iaPedir(`Eres un preparador físico y nutricionista deportivo de élite. Haz un DIAGNÓSTICO GENERAL E INTELIGENTE del avance de esta clienta (datos anónimos) para enviárselo a ella: lee TODAS las medidas juntas (no una por una), su ritmo (evolución), proporciones (cintura/cadera, tren superior vs inferior), composición (grasa vs masa magra) y si el cambio es sano y sostenible. Sé real y honesta pero motivadora, háblale de tú, en español sencillo, sin tecnicismos sin explicar, sin juzgar. Nada de fármacos ni dosis.
Responde JSON {"titular":"frase corta y motivadora","diagnostico":"5-8 líneas con la lectura integral","logros":["3-5 logros concretos con números"],"a_mejorar":["1-4 puntos con número y por qué"],"alimentacion":["2-3 acciones"],"entrenamiento":["2-3 acciones"],"habitos":["2-3 acciones: sueño, agua, pasos"],"proximo_objetivo":"meta concreta y medible para la próxima evaluación"}
DATOS: ${JSON.stringify(datos)}`, { temp: 0.4, sensible: true, largo: true });
  const L = (a, n = 5) => (Array.isArray(a) ? a : []).map(String).filter(Boolean).slice(0, n);
  const data = { titular: String(r.titular || ''), diagnostico: String(r.diagnostico || ''), logros: L(r.logros), a_mejorar: L(r.a_mejorar, 4), alimentacion: L(r.alimentacion, 3), entrenamiento: L(r.entrenamiento, 3), habitos: L(r.habitos, 3), proximo: String(r.proximo_objetivo || '') };
  try { localStorage.setItem(key, JSON.stringify({ firma, data })); } catch (e) {}
  return data;
}
function htmlInformeAvance(c, extra = {}) {
  const med = avanceMedidas(c); if (!med) return null;
  const { evs, ini, fin, out: est } = med, P = cfg(), D = extra.diag, fotos = extra.fotos || [];
  const ok = est.filter(x => x.bien === 1), mal = est.filter(x => x.bien === -1), igual = est.filter(x => x.bien === 0 || x.bien === 2);
  const sem = Math.max(1, Math.round(diasEntre(ini.fecha, fin.fecha) / 7));
  const txtCambio = x => x.k === 'grasa' ? `${x.d > 0 ? 'subió' : 'bajó'} ${fmt(Math.abs(x.d), 1)} % de grasa` : x.k === 'magra' ? `${x.d > 0 ? 'ganó' : 'perdió'} ${fmt(Math.abs(x.d), 1)} kg de masa magra` : `${x.d > 0 ? 'subió' : 'bajó'} ${fmt(Math.abs(x.d), 1)} ${x.u} de ${x.l.toLowerCase()}`;
  const resumen = ok.length ? `En ${sem} semana${sem > 1 ? 's' : ''} ${ok.slice(0, 3).map(txtCambio).join(', ')}.` : `En ${sem} semana${sem > 1 ? 's' : ''} todavía no hay grandes cambios: ¡a seguir con constancia!`;
  const graf = (x, col) => { const pts = x.serie; if (pts.length < 2) return '';
    const W = 360, H = 150, ts = pts.map(p => new Date(p[0] + 'T12:00').getTime()), vs = pts.map(p => p[1]), t0 = Math.min(...ts), t1 = Math.max(...ts), v0 = Math.min(...vs), v1 = Math.max(...vs), pad = (v1 - v0) * 0.2 || 1;
    const X = t => 26 + (t - t0) / ((t1 - t0) || 1) * (W - 52), Y = v => 22 + (1 - (v - v0 + pad) / (v1 - v0 + 2 * pad)) * (H - 50), ptsS = pts.map((p, i) => X(ts[i]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' ');
    return `<div class="ia-g"><b>${x.l}</b><svg viewBox="0 0 ${W} ${H}" width="100%">${[0.25, 0.5, 0.75].map(f => `<line x1="26" x2="${W - 26}" y1="${(22 + f * (H - 50)).toFixed(1)}" y2="${(22 + f * (H - 50)).toFixed(1)}" stroke="#efe7cf"/>`).join('')}<polygon fill="${col}" fill-opacity=".10" points="${X(ts[0]).toFixed(1)},${H - 28} ${ptsS} ${X(ts[ts.length - 1]).toFixed(1)},${H - 28}"/><polyline fill="none" stroke="${col}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round" points="${ptsS}"/>${pts.map((p, i) => `<circle cx="${X(ts[i]).toFixed(1)}" cy="${Y(p[1]).toFixed(1)}" r="5" fill="#fff" stroke="${col}" stroke-width="3"/>`).join('')}
      <text x="${X(ts[0])}" y="${Y(vs[0]) - 10}" font-size="13" font-weight="700" fill="#343a40">${fmt(vs[0], 1)}</text><text x="${X(ts[ts.length - 1])}" y="${Y(vs[vs.length - 1]) - 14}" font-size="14" font-weight="800" fill="${col}" text-anchor="end">${fmt(vs[vs.length - 1], 1)} ${x.u}</text>
      <text x="26" y="${H - 6}" font-size="11" fill="#868e96">${esc(fmtF(pts[0][0]))}</text><text x="${W - 26}" y="${H - 6}" font-size="11" fill="#868e96" text-anchor="end">${esc(fmtF(pts[pts.length - 1][0]))}</text></svg></div>`; };
  const COL = { 1: '#2b8a3e', '-1': '#c0392b', 2: '#1c6e8c', 0: '#8a8f87' }, TX = { 1: 'Mejoró', '-1': 'A mejorar', 2: 'Cambió', 0: 'Estable' };
  const sg = x => (x.d > 0 ? '+' : x.d < 0 ? '−' : '') + fmt(Math.abs(x.d), 1);
  const fila = x => { const col = COL[x.bien]; return `<tr><td class="n">${x.l}</td><td>${fmt(x.a, 1)} <i>${x.u}</i></td><td class="h">${fmt(x.b, 1)} <i>${x.u}</i></td><td><span class="bd" style="background:${col}1a;color:${col};border-color:${col}55">${sg(x)} ${x.u}</span></td><td><span class="es" style="color:${col}"><span style="background:${col}"></span>${TX[x.bien]}</span></td></tr>`; };
  const heroes = ['peso', 'grasa', 'cintura', 'magra', 'abdomen', 'gluteo'].map(k => est.find(x => x.k === k && x.bien === 1)).filter(Boolean).slice(0, 3);
  const hero = (heroes.length ? heroes : est.slice(0, 3)).map(x => `<div class="hs"><b>${sg(x)}<small>${x.u}</small></b><span>${x.k === 'grasa' ? 'de grasa' : x.k === 'magra' ? 'masa magra' : x.l.toLowerCase()}</span></div>`).join('');
  const lst = l => `<ul>${l.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`;
  const gk = ['peso', 'grasa', 'cintura', 'magra', 'abdomen', 'gluteo'].map(k => est.find(x => x.k === k)).filter(Boolean).slice(0, 6), gc = ['#0d3f2b', '#b8902f', '#1c6e8c', '#2b8a3e', '#7a4e9c', '#c0392b'];
  return `<style>.ia-pg{width:1080px;background:#fbf9f2;font-family:Inter,Arial,sans-serif;color:#1d2b24}
.ia-hd{background:radial-gradient(ellipse at 20% 20%,#155238 0,#0c3a29 55%,#072519 100%);color:#fff;padding:30px 40px 28px;position:relative;border-bottom:6px solid #d8b45a}
.ia-top{display:flex;align-items:center;gap:14px}.ia-top img{height:58px}.ia-top span{font:700 13px Inter;letter-spacing:.22em;color:#e9c463}
.ia-hd h1{margin:18px 0 0;font:900 italic 46px/1.05 Montserrat,Manrope,Arial;color:#e9c463;letter-spacing:.5px}.ia-hd p{margin:8px 0 0;font-size:16px;color:#cfe3d8}.ia-hd p b{color:#fff}
.ia-hr{display:flex;gap:14px;margin-top:22px}.hs{flex:1;background:rgba(255,255,255,.06);border:1.5px solid rgba(216,180,90,.55);border-radius:16px;padding:14px 18px}.hs b{display:block;font:900 italic 40px Montserrat,Arial;color:#fff}.hs b small{font:700 18px Inter;color:#e9c463;margin-left:6px;font-style:normal}.hs span{font:600 14px Inter;color:#cfe3d8;text-transform:uppercase;letter-spacing:.08em}
.ia-sec{margin:28px 40px 12px;font:900 italic 22px Montserrat,Arial;color:#0d3f2b;display:flex;align-items:center;gap:12px}.ia-sec:after{content:"";flex:1;height:2px;background:linear-gradient(90deg,#d8b45a,transparent)}
.ia-tx{margin:0 40px;background:#fff;border:1.5px solid #eadfbd;border-left:6px solid #d8b45a;border-radius:14px;padding:16px 20px;font-size:17px;line-height:1.55}
.ia-dg{margin:0 40px;background:#0d3f2b;color:#eef5f0;border-radius:16px;padding:20px 24px;border:2px solid #d8b45a}.ia-dg h3{margin:0 0 8px;font:900 italic 26px Montserrat,Arial;color:#e9c463}.ia-dg p{margin:0;font-size:17px;line-height:1.6}
.ia-2{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:14px 40px 0}.ia-3{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:14px 40px 0}.ia-b{background:#fff;border:1.5px solid #eadfbd;border-radius:14px;padding:14px 18px}.ia-b h4{margin:0 0 6px;font:800 14px Inter;letter-spacing:.1em;text-transform:uppercase}.ia-b ul{margin:0;padding-left:20px}.ia-b li{margin:5px 0;font-size:15.5px;line-height:1.45}
.ia-ob{margin:14px 40px 0;background:linear-gradient(135deg,#d8b45a,#f3d98a);color:#0d3f2b;border-radius:14px;padding:14px 20px;font:800 18px Inter}.ia-ob b{font:900 italic 18px Montserrat,Arial;letter-spacing:.06em;margin-right:8px}
.ia-k{display:flex;gap:10px;margin:14px 40px 0}.ia-k div{flex:1;border-radius:12px;padding:10px 16px;background:#fff;border:1.5px solid #eadfbd;font:700 14px Inter;color:#55615a;display:flex;align-items:center;justify-content:space-between}.ia-k b{font:900 italic 28px Montserrat,Arial}
.ia-t{margin:0 40px;width:calc(100% - 80px);border-collapse:separate;border-spacing:0;background:#fff;border:1.5px solid #eadfbd;border-radius:14px;overflow:hidden;font-size:16px}
.ia-t th{background:#0d3f2b;color:#e9c463;font:800 13px Inter;letter-spacing:.1em;text-transform:uppercase;padding:12px 14px;text-align:left}.ia-t td{padding:10px 14px;border-top:1px solid #f1ead3;text-align:left}.ia-t tr:nth-child(even) td{background:#fdfbf5}
.ia-t td.n{font-weight:800;color:#0d3f2b}.ia-t td.h{font:900 18px Manrope,Arial}.ia-t i{font-style:normal;font-size:13px;color:#8a8f87;font-weight:600}
.bd{display:inline-block;border:1.5px solid;border-radius:999px;padding:3px 12px;font-weight:800;font-size:15px}.es{font-weight:800;font-size:14px;display:inline-flex;align-items:center;gap:7px}.es span{width:9px;height:9px;border-radius:50%;display:inline-block}
.ia-gs{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:0 40px}.ia-g{background:#fff;border:1.5px solid #eadfbd;border-radius:14px;padding:12px 14px 6px}.ia-g b{font:800 15px Inter;color:#0d3f2b;text-transform:uppercase;letter-spacing:.06em}
.ia-fo{margin:0 40px 14px;background:#fff;border:1.5px solid #eadfbd;border-radius:16px;padding:14px}.ia-fo h4{margin:0 0 10px;font:800 15px Inter;letter-spacing:.1em;text-transform:uppercase;color:#0d3f2b}.ia-fo .pr{display:grid;grid-template-columns:1fr 1fr;gap:12px}.ia-fo figure{margin:0;position:relative;border-radius:12px;overflow:hidden;background:#111;aspect-ratio:4/5}.ia-fo img{width:100%;height:100%;object-fit:cover;display:block}.ia-fo figcaption{position:absolute;left:10px;top:10px;background:rgba(7,37,25,.85);color:#e9c463;font:800 14px Inter;padding:5px 12px;border-radius:999px;letter-spacing:.06em}
.ia-ft{background:#0c3a29;color:#cfe3d8;font-size:14px;padding:16px 40px;display:flex;justify-content:space-between;align-items:center;margin-top:28px;border-top:4px solid #d8b45a}.ia-ft b{font:900 italic 18px Montserrat,Arial;color:#e9c463;letter-spacing:.08em}</style>
  <div class="ia-pg"><div class="ia-hd"><div class="ia-top"><img src="rutina/logo.png" alt=""><span>PACMAN FITNESS · INFORME DE AVANCE</span></div>
  <h1>${esc(c.nombre)}</h1><p>Del <b>${esc(fmtF(ini.fecha))}</b> al <b>${esc(fmtF(fin.fecha))}</b> · ${evs.length} evaluaciones · ${sem} semana${sem > 1 ? 's' : ''} de trabajo</p>
  <div class="ia-hr">${hero}</div></div>
  ${D ? `<div class="ia-sec">Diagnóstico de tu coach</div><div class="ia-dg"><h3>${esc(D.titular)}</h3><p>${esc(D.diagnostico).replace(/\n/g, '<br>')}</p></div>
  <div class="ia-2"><div class="ia-b"><h4 style="color:#2b8a3e">✔ Tus logros</h4>${lst(D.logros)}</div><div class="ia-b"><h4 style="color:#b07400">➜ Lo que vamos a mejorar</h4>${lst(D.a_mejorar.length ? D.a_mejorar : ['Seguir con la misma constancia.'])}</div></div>
  <div class="ia-3">${[['🍽 Alimentación', D.alimentacion], ['🏋 Entrenamiento', D.entrenamiento], ['😴 Hábitos', D.habitos]].filter(x => x[1].length).map(([t, l]) => `<div class="ia-b"><h4 style="color:#0d3f2b">${t}</h4>${lst(l)}</div>`).join('')}</div>
  ${D.proximo ? `<div class="ia-ob"><b>PRÓXIMA META</b>${esc(D.proximo)}</div>` : ''}` : `<div class="ia-sec">Tu resumen</div><div class="ia-tx">${esc(resumen)}${mal.length ? ` Lo próximo a trabajar: ${esc(mal.map(x => x.l.toLowerCase()).join(', '))}.` : ' ¡Excelente trabajo, sigue así!'}</div>`}
  <div class="ia-k"><div>Mejoraron <b style="color:#2b8a3e">${ok.length}</b></div><div>A mejorar <b style="color:#c0392b">${mal.length}</b></div><div>Estables o cambios <b style="color:#8a8f87">${igual.length}</b></div></div>
  ${fotos.length ? `<div class="ia-sec">Antes y ahora</div>${fotos.map(f => `<div class="ia-fo"><h4>${esc(f.pose)}</h4><div class="pr"><figure><img src="${f.A.src}" alt=""><figcaption>ANTES · ${esc(fmtF(f.A.f))}</figcaption></figure><figure><img src="${f.B.src}" alt=""><figcaption>AHORA · ${esc(fmtF(f.B.f))}</figcaption></figure></div></div>`).join('')}` : ''}
  <div class="ia-sec">Todas tus medidas · Antes · Hoy · Cambio</div>
  <table class="ia-t"><tr><th>Medida</th><th>Inicio</th><th>Hoy</th><th>Cambio</th><th>Estado</th></tr>${est.map(fila).join('')}</table>
  <div class="ia-sec">Tu evolución</div>
  <div class="ia-gs">${gk.map((x, i) => graf(x, gc[i])).join('')}</div>
  <div class="ia-ft"><span>${esc(P.nombre || 'Pacman')}${P.tel ? ' · WhatsApp ' + esc(P.tel) : ''}</span><b>PACMAN FITNESS</b></div></div>`;
}
async function verInformeAvance(c) {
  if (!avanceMedidas(c)) return toast('Necesita al menos 2 evaluaciones para ver su avance. Carga sus evaluaciones pasadas con «📥 Cargar evaluación».', 7000);
  toast(iaLista() ? '🤖 La IA está analizando todo su avance y eligiendo las mejores fotos…' : 'Armando el informe… (conecta la IA en Ajustes para el diagnóstico)', 60000);
  const med = avanceMedidas(c), [diag, fotos] = await Promise.all([avanceDiagnostico(c, med).catch(e => { console.warn('diag', e); return null; }), avanceFotos(c.id).catch(() => [])]);
  const r = $('#render'); r.innerHTML = htmlInformeAvance(c, { diag, fotos }); await Promise.all([...r.querySelectorAll('img')].map(i => i.complete ? 0 : new Promise(o => { i.onload = i.onerror = o; })));
  const cv = await aCanvas(r.querySelector('.ia-pg'), 2); r.innerHTML = ''; toast('', 1);
  const u = cv.toDataURL('image/jpeg', 0.9);
  const m = modal(`<div class="row" style="margin-bottom:8px"><h3 style="margin:0 auto 0 0">📈 Avance de ${esc(c.nombre)}</h3><button class="pri" id="ia-env" style="background:#25a35a;border-color:#25a35a">📤 Enviar por WhatsApp</button><button id="ia-re" title="Volver a pedir el diagnóstico a la IA">🔄</button><button data-cerrar>Cerrar</button></div>${diag ? '' : '<p class="small mut" style="margin:0 0 8px">Sin diagnóstico de IA (conéctala en Ajustes o revisa internet).</p>'}<img src="${u}" alt="" style="width:100%;border-radius:8px">`, true);
  m.querySelector('#ia-re').onclick = () => { try { localStorage.removeItem('pacman-diag-' + c.id); } catch (e) {} cerrar(); verInformeAvance(c); };
  m.querySelector('#ia-env').onclick = () => { cerrar(); elegirEnvio(c, '📈 Enviar informe de avance', async () => cv, `Hola ${separarNombre(c)[0]}, mira todo tu avance desde que empezaste 💪📈`, `Avance ${c.nombre} ${C.hoy()}`); };
}

/* =================== RESPALDO AUTOMÁTICO SEMANAL (en cada equipo, sin depender de nadie) =================== */
const RESP_DB = () => new Promise((ok, mal) => { const r = indexedDB.open('pacman-respaldos', 1); r.onupgradeneeded = () => r.result.createObjectStore('r'); r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); });
const respTx = async (modo, fn) => { const db = await RESP_DB(); return new Promise((ok, mal) => { const t = db.transaction('r', modo), st = t.objectStore('r'), out = fn(st); t.oncomplete = () => ok(out?.result ?? out); t.onerror = () => mal(t.error); }); };
async function respaldosLista() { try { const db = await RESP_DB(); return await new Promise(ok => { const out = [], c = db.transaction('r').objectStore('r').openCursor(); c.onsuccess = () => { const x = c.result; if (x) { out.push({ fecha: x.key, n: Object.keys(x.value.datos?.clientes || {}).length, e: Object.keys(x.value.datos?.evals || {}).length }); x.continue(); } else ok(out.sort((a, b) => b.fecha.localeCompare(a.fecha))); }; c.onerror = () => ok([]); }); } catch (e) { return []; } }
async function respaldoAuto(forzar) {
  try {
    if (!CARGADO || !Object.keys(S.clientes || {}).length) return;
    const ult = localStorage.getItem('pacman-resp-ult') || '';
    if (!forzar && ult && diasEntre(ult, C.hoy()) < 7) return;
    const datos = JSON.parse(JSON.stringify(S));
    await respTx('readwrite', st => st.put({ fecha: C.hoy(), datos }, C.hoy()));
    localStorage.setItem('pacman-resp-ult', C.hoy());
    const l = await respaldosLista(); for (const x of l.slice(6)) await respTx('readwrite', st => st.delete(x.fecha)); // guarda las últimas 6 semanas
    if (VISTA === 'ajustes') renderRespaldos();
  } catch (e) { console.warn('respaldo', e); }
}
setTimeout(() => respaldoAuto(), 90000); setInterval(() => respaldoAuto(), 6 * 3600 * 1000);
async function renderRespaldos() {
  const box = $('#aj-resp'); if (!box) return; const l = await respaldosLista();
  box.innerHTML = `<p class="small mut" style="margin:4px 0 8px">Cada semana Pacman guarda solo una copia de todo (clientas, evaluaciones, dietas, rutinas) dentro de este equipo. Se guardan las últimas 6 semanas. Si algo se borra por error, descargas la copia y la importas.</p>
    ${l.length ? `<div style="display:grid;gap:6px">${l.map(x => `<div class="dh"><span>📦 <b>${esc(fmtF(x.fecha))}</b> · ${x.n} clientas · ${x.e} evaluaciones</span><button class="mini" data-rsp="${esc(x.fecha)}">⬇ Descargar</button></div>`).join('')}</div>` : '<p class="mut">Todavía no hay copias (la primera se hace sola en unos minutos).</p>'}
    <div class="row" style="margin-top:8px"><button id="rsp-ya">🛟 Hacer una copia ahora</button></div>`;
  box.querySelector('#rsp-ya').onclick = async () => { await respaldoAuto(true); toast('🛟 Copia guardada en este equipo'); };
  box.onclick = async e => { const b = e.target.closest('[data-rsp]'); if (!b) return; const f = b.dataset.rsp; const db = await RESP_DB(); const v = await new Promise(ok => { const r = db.transaction('r').objectStore('r').get(f); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); }); if (!v) return;
    await cargarLib(LIB.zip); const zip = new JSZip(); zip.file('pacman.json', JSON.stringify({ programa: 'Pacman', version: 1, fecha: f, datos: v.datos })); descargar(await zip.generateAsync({ type: 'blob' }), `Pacman copia ${f}.zip`); };
}

/* =================== 🌐 NOVEDADES CON IA + INTERNET (Google) =================== */
// la IA de Google busca en internet (búsqueda de Google) y resume con fuentes
async function iaWeb(prompt) {
  const c = iaCfg(); if (!c.key) throw new Error('Conecta la IA de Google en Más → Ajustes para traer novedades de internet');
  const modelos = [...new Set([c.modelo, ...(c.modelos || []), ...IA_MODELOS].filter(Boolean))]; let err = null;
  let errBus = null;
  for (const conBusqueda of [true, false]) for (const mo of modelos) {
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 70000);
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${mo}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': c.key }, signal: ctl.signal,
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], ...(conBusqueda ? { tools: [{ google_search: {} }] } : {}), generationConfig: { temperature: 0.8 } }) });
      const j = await r.json().catch(() => ({}));
      if (r.status === 429) throw new Error('Llegaste al límite gratis de la IA por hoy (se renueva mañana).');
      if (!r.ok) { err = new Error(j.error?.message || 'HTTP ' + r.status); if (conBusqueda) errBus = err.message; if (r.status === 503 || r.status === 500) await new Promise(ok => setTimeout(ok, 1500)); continue; }
      const cand = j.candidates?.[0], texto = (cand?.content?.parts || []).map(x => x.text || '').join('').trim(); if (!texto) { err = new Error('respuesta vacía'); continue; }
      const fuentes = (cand.groundingMetadata?.groundingChunks || []).map(g => g.web).filter(Boolean).map(w => ({ t: w.title || w.uri, u: w.uri })).slice(0, 5);
      return { texto, fuentes, web: conBusqueda && (fuentes.length > 0 || !!cand.groundingMetadata), errBus };
    } catch (e) { if (/límite/.test(e.message)) throw e; err = e.name === 'AbortError' ? new Error('Google tardó demasiado, intenta otra vez') : e; } finally { clearTimeout(to); }
  }
  throw err || new Error('No se pudo consultar');
}
const NV_CAT = {
  deporte: ['🏆 Deporte', 'una noticia REAL y reciente (de los últimos meses) del deporte mundial o de Bolivia: fútbol, vóley, atletismo, fisicoculturismo, boxeo, ciclismo, etc.'],
  entreno: ['🏋️ Entrenamiento de campeones', 'cómo entrena ACTUALMENTE un atleta de élite conocido (por ejemplo Chris Bumstead, Ramon Dino, Canelo Álvarez, atletas de wellness o bikini como Eduarda Bezerra, velocistas, voleibolistas…): su método, rutina, frecuencia, cardio o circuitos, con datos verificables. Elige un atleta distinto cada vez'],
  medicina: ['🩺 Medicina', 'un avance o recomendación médica reciente y confiable (OMS, FDA, revistas científicas) sobre salud metabólica, obesidad, diabetes, corazón, hormonas o ejercicio, explicado fácil'],
  suple: ['💊 Suplementos y fármacos', 'una novedad o evidencia reciente sobre un suplemento o fármaco que se usa hoy en fitness o para bajar de peso (creatina, proteína whey, cafeína, tirzepatida, semaglutida, etc.): qué es, qué dice la evidencia, efectos adversos y si necesita receta médica'],
  nutri: ['🥗 Nutrición', 'un dato o estudio reciente de nutrición o nutrición deportiva, práctico para un nutricionista en Bolivia'],
  gastro: ['🍽 Gastronomía', 'una novedad o técnica de gastronomía (preferible latinoamericana o boliviana) con una idea para hacerla más saludable'],
  recetas: ['🧁 Recetas fit', 'una receta fit NUEVA y fácil (desayuno, snack, postre proteico o plato) con ingredientes en gramos, pasos cortos y calorías y macros aproximados por porción; menciona un video de YouTube real que la enseñe si existe'],
  auxilios: ['🚑 Primeros auxilios', 'primeros auxilios en el gimnasio y el deporte'],
  estira: ['🧘 Estiramientos', 'estiramientos, flexibilidad y movilidad'],
  molecular: ['🧪 Cocina molecular', 'una técnica de cocina molecular explicada fácil (esferificación, gelificación, espumas, aires, nitrógeno, sous-vide…): qué materiales se usan, dónde conseguirlos y un ejemplo saludable o fit para practicar'],
};
const NV_TEMAS = {
  estira: ['Estiramiento', 'Facilitación neuromuscular propioceptiva', 'Calentamiento', 'Yoga', 'Pilates', 'Isquiotibiales', 'Músculo psoas mayor', 'Músculo cuádriceps femoral', 'Músculo piriforme', 'Músculo glúteo mayor', 'Músculo gastrocnemio', 'Músculo pectoral mayor', 'Músculo trapecio', 'Músculo dorsal ancho', 'Fascia', 'Lumbalgia', 'Cervicalgia', 'Postura (cuerpo humano)', 'Hiperlordosis', 'Cifosis', 'Escoliosis', 'Tendón calcáneo', 'Síndrome de la cintilla iliotibial', 'Flexibilidad (anatomía)', 'Calistenia'],
  auxilios: ['Primeros auxilios', 'Reanimación cardiopulmonar', 'Maniobra de Heimlich', 'Desfibrilador externo automático', 'Posición lateral de seguridad', 'Síncope', 'Hipoglucemia', 'Golpe de calor', 'Deshidratación', 'Calambre', 'Esguince', 'Luxación', 'Fractura ósea', 'Conmoción cerebral', 'Rabdomiólisis', 'Hemorragia', 'Infarto agudo de miocardio', 'Muerte súbita cardíaca', 'Anafilaxia', 'Asma', 'Convulsión', 'Hipotermia', 'Quemadura', 'Epistaxis', 'Contusión'],
  deporte: ['Juegos Olímpicos de Los Ángeles 2028', 'Copa Mundial de la FIFA 2026', 'Maratón', 'Boxeo', 'Atletismo', 'Ciclismo en ruta', 'Halterofilia', 'CrossFit', 'Voleibol', 'Fisicoculturismo', 'Mr. Olympia', 'Selección de fútbol de Bolivia', 'Natación', 'Triatlón', 'Powerlifting', 'Calistenia'],
  entreno: ['Chris Bumstead', 'Ramon Dino', 'Saúl Álvarez', 'Manny Pacquiao', 'Usain Bolt', 'Cristiano Ronaldo', 'Eliud Kipchoge', 'Michael Phelps', 'Simone Biles', 'Ronnie Coleman', 'Arnold Schwarzenegger', 'Mike Tyson', 'Lionel Messi', 'Hipertrofia muscular', 'Entrenamiento de fuerza', 'Entrenamiento interválico de alta intensidad', 'Periodización del entrenamiento', 'Sobrecarga progresiva'],
  medicina: ['Diabetes mellitus tipo 2', 'Hipertensión arterial', 'Resistencia a la insulina', 'Síndrome metabólico', 'Sarcopenia', 'Osteoporosis', 'Enfermedad del hígado graso no alcohólico', 'Colesterol', 'Tendinitis', 'Hernia discal', 'Hipotiroidismo', 'Apnea del sueño', 'Obesidad', 'Síndrome de ovario poliquístico', 'Fascitis plantar'],
  suple: ['Creatina', 'Proteína de suero de leche', 'Cafeína', 'Beta-alanina', 'Tirzepatida', 'Semaglutida', 'Metformina', 'Ácido graso omega-3', 'Vitamina D', 'Magnesio', 'Colágeno', 'L-carnitina', 'Glutamina', 'Melatonina', 'Ashwagandha', 'Citrulina', 'Hierro (suplemento)', 'Zinc'],
  nutri: ['Índice glucémico', 'Ayuno intermitente', 'Dieta mediterránea', 'Proteína (nutriente)', 'Fibra alimentaria', 'Micronutriente', 'Electrolito', 'Quinua', 'Amaranto', 'Cañahua', 'Chía', 'Metabolismo basal', 'Termogénesis', 'Microbiota intestinal', 'Alimento ultraprocesado', 'Hidratación', 'Edulcorante'],
  gastro: ['Gastronomía de Bolivia', 'Salteña', 'Silpancho', 'Sajta de pollo', 'Majadito', 'Pique macho', 'Chairo', 'Api (bebida)', 'Chuño', 'Gastronomía del Perú', 'Ceviche', 'Cocina mediterránea', 'Fermentación de alimentos', 'Charque', 'Sopa de maní', 'Anticucho', 'Fricasé'],
  recetas: ['Avena', 'Panqueque', 'Batido (bebida)', 'Hummus', 'Granola', 'Yogur', 'Tortilla francesa', 'Ensalada', 'Quinua', 'Pollo a la plancha', 'Wrap', 'Gelatina', 'Smoothie', 'Pan integral', 'Mantequilla de cacahuete'],
  molecular: ['Gastronomía molecular', 'Esferificación', 'Ferran Adrià', 'Nitrógeno líquido', 'Alginato de sodio', 'Agar-agar', 'Espuma (gastronomía)', 'Sous-vide', 'Emulsión', 'Reacción de Maillard', 'Gelificante', 'Hervé This', 'Xantana', 'Lecitina'],
};
let NV = { cat: 'entreno', art: null, ocupado: false, vistos: {} };
function nvPintar() {
  const box = $('#nv-art'); if (!box) return;
  $('#nv-cats').innerHTML = Object.entries(NV_CAT).map(([k, [l]]) => `<button class="mini${k === NV.cat ? ' on' : ''}" data-nvc="${k}">${l}</button>`).join('');
  const a = NV.art, rec = NV.cat === 'recetas' || NV.cat === 'molecular';
  $('#nv-yt').classList.toggle('hide', !rec); $('#nv-clonar').classList.toggle('hide', NV.cat !== 'recetas');
  if (NV.ocupado) { box.innerHTML = '<p class="mut">🌐 Buscando en internet…</p>'; return; }
  if (!a) { box.innerHTML = '<p class="mut">Toca «Siguiente ➜».</p>'; return; }
  if (a.error) { box.innerHTML = `<div class="aviso">${esc(a.error)}</div>`; return; }
  box.innerHTML = `<span class="mini on" style="display:inline-block;margin-bottom:6px">${esc(NV_CAT[a.cat][0])}</span>
    <div style="display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap">${a.img ? `<img src="${esc(a.img)}" alt="" style="width:130px;max-height:150px;object-fit:cover;border-radius:12px;flex:none">` : ''}<div style="flex:1;min-width:220px"><h3 style="margin:0 0 6px">${esc(a.tit)}</h3><p style="line-height:1.6;margin:0;max-width:820px">${esc(a.x)}</p></div></div>
    ${a.ia ? `<div class="card" style="margin-top:10px;background:#f3f0ff;border-color:#d0bfff"><b>🤖 Para tu trabajo:</b><div style="line-height:1.55;margin-top:4px">${esc(a.ia).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>')}</div></div>` : ''}
    <p class="small" style="margin:10px 0 0;display:flex;gap:12px;flex-wrap:wrap;align-items:center"><a href="${esc(a.u)}" target="_blank" rel="noopener">📖 Leer completo</a><a href="https://www.google.com/search?q=${encodeURIComponent(a.tit)}" target="_blank" rel="noopener">🔎 Más en Google</a><a href="https://www.youtube.com/results?search_query=${encodeURIComponent(a.tit)}" target="_blank" rel="noopener">▶ Videos</a>${a.ia ? '' : `<button class="mini" id="nv-ia" ${a.cargandoIA ? 'disabled' : ''}>${a.cargandoIA ? '🤖 Pensando…' : '🤖 Explicar para mi trabajo'}</button>`}</p>
    ${a.cat === 'medicina' || a.cat === 'suple' ? '<p class="small mut" style="margin-top:6px">ℹ️ Información para aprender. Los medicamentos (como la tirzepatida) solo con receta y control médico.</p>' : ''}
    ${a.cat === 'estira' ? `<div class="card" style="margin-top:10px;background:#eef7f1;border-color:#b7dfc4"><b>🧘 Para aprender y enseñar</b><div class="small" style="margin-top:4px">Antes de entrenar: estiramientos <b>dinámicos</b> (movimiento). Después: <b>estáticos</b> de 20–30 s por lado, sin rebotes y sin dolor.</div></div>
    <p class="small" style="margin:8px 0 0;display:flex;gap:12px;flex-wrap:wrap"><a href="https://www.youtube.com/results?search_query=${encodeURIComponent(a.tit + ' estiramientos paso a paso')}" target="_blank" rel="noopener">▶ Aprender en YouTube</a><a href="https://www.youtube.com/results?search_query=${encodeURIComponent(a.tit + ' rutina de estiramientos guiada 10 minutos')}" target="_blank" rel="noopener">🧘 Rutina guiada</a><a href="https://www.youtube.com/results?search_query=${encodeURIComponent(a.tit + ' estiramientos errores comunes')}" target="_blank" rel="noopener">⚠ Errores comunes</a><a href="https://wa.me/?text=${encodeURIComponent('🧘 Estiramientos – ' + a.tit + ': https://www.youtube.com/results?search_query=' + encodeURIComponent(a.tit + ' rutina de estiramientos guiada 10 minutos'))}" target="_blank" rel="noopener">📲 Mandar a una clienta</a></p>` : ''}
    ${a.cat === 'auxilios' ? `<div class="card" style="margin-top:10px;background:#fdecea;border-color:#f5b7b1"><b>🚨 En una emergencia real: primero llama</b><div style="margin-top:4px">🚑 Ambulancia <b>118</b> (en La Paz también <b>165</b>) · 👮 Policía <b>110</b> · 🚒 Bomberos <b>119</b></div><div class="small" style="margin-top:4px">Lo de aquí es para aprender. Para practicar de verdad (RCP, Heimlich), lo mejor es un curso presencial de la Cruz Roja Boliviana.</div></div>
    <p class="small" style="margin:8px 0 0;display:flex;gap:12px;flex-wrap:wrap"><a href="https://www.youtube.com/results?search_query=${encodeURIComponent(a.tit + ' primeros auxilios caso práctico')}" target="_blank" rel="noopener">🎥 Ver casos prácticos</a><a href="https://www.youtube.com/results?search_query=${encodeURIComponent(a.tit + ' cómo actuar paso a paso Cruz Roja')}" target="_blank" rel="noopener">🩹 Paso a paso (Cruz Roja)</a><a href="https://wa.me/?text=${encodeURIComponent('🚑 ' + a.tit + ': ' + a.u + '\n🎥 Casos prácticos: https://www.youtube.com/results?search_query=' + encodeURIComponent(a.tit + ' primeros auxilios caso práctico'))}" target="_blank" rel="noopener">📲 Mandar el enlace por WhatsApp</a></p>` : ''}`;
  box.querySelector('#nv-ia')?.addEventListener('click', nvExplicar);
}
// rápido: artículos de internet (Wikipedia) sin gastar la IA; la IA solo si tocas «🤖 Explicar para mi trabajo»
async function nvSiguiente() {
  if (NV.ocupado) return; NV.ocupado = true; nvPintar(); const cat = NV.cat, l = NV_TEMAS[cat] || [];
  try { let art = null;
    const vis = NV.vistos[cat] = NV.vistos[cat] || [], libres = l.filter(x => !vis.includes(x)); if (!libres.length) vis.length = 0;
    for (let i = 0; i < 4 && !art; i++) { const pool = libres.length ? libres : l, q = pool[Math.floor(Math.random() * pool.length)]; vis.push(q);
      try { const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 10000); const sm = await (await fetch('https://es.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(q.replace(/ /g, '_')) + '?redirect=true', { signal: ctl.signal })).json(); clearTimeout(to);
        if (sm.extract && sm.extract.length > 120 && sm.type !== 'disambiguation') art = { t: sm.title, x: sm.extract, img: sm.thumbnail?.source || '', u: sm.content_urls?.desktop?.page || ('https://es.wikipedia.org/wiki/' + encodeURIComponent(sm.title)) }; } catch (e) { if (!navigator.onLine) throw e; } }
    if (art) { AP.vistos.push(art.t); NV.art = { cat, tit: art.t, x: art.x, img: art.img, u: art.u, bus: art.t, wiki: 1 }; }
    else NV.art = { error: 'No encontré un artículo nuevo de este tema. Toca «Siguiente» otra vez.' };
  } catch (e) { NV.art = { error: navigator.onLine ? 'La página de artículos tardó en responder. Toca «Siguiente» otra vez.' : 'Sin conexión: revisa el wifi o los datos del celular.' }; }
  NV.ocupado = false; nvPintar();
}
async function nvExplicar() {
  const a = NV.art; if (!a?.wiki || a.ia) return; if (!iaLista()) return toast('Conecta la IA de Google en Ajustes para esta opción', 5000);
  a.cargandoIA = 1; nvPintar();
  try { const t = await iaPedir(a.cat === 'estira' ? `Eres fisioterapeuta deportivo. Con este texto sobre «${a.tit}», enséñale a un entrenador de gimnasio en Bolivia, en español sencillo: 1) para qué sirve y qué músculos involucra, 2) 4 a 6 estiramientos o ejercicios de movilidad relacionados, cada uno con cómo se hace, tiempo o repeticiones y si va antes (dinámico) o después (estático) del entreno, 3) errores comunes, 4) cuándo NO estirar o derivar al médico o fisioterapeuta. Sin inventar datos.` : a.cat === 'auxilios' ? `Eres instructor de primeros auxilios de la Cruz Roja. Con este texto sobre «${a.tit}», enséñale a un entrenador de gimnasio en Bolivia, en español sencillo: 1) cómo reconocerlo, 2) qué hacer paso a paso (numerado), 3) qué NO hacer, 4) cuándo llamar a la ambulancia (118), y 5) un caso práctico corto de gimnasio con la respuesta correcta. Basado en guías actuales (Cruz Roja, AHA, ERC). Sin inventar datos.` : `Eres un experto que ayuda a un coach de nutrición y fitness en Bolivia. Con este texto sobre «${a.tit}», explícale en español sencillo: 3 a 5 puntos prácticos para su trabajo con clientas (entrenamiento, dieta o salud). Sin inventar datos.\n\nTEXTO: ${a.x}`, { temp: 0.4 }); a.ia = String(t).trim(); }
  catch (e) { toast(/429|límite/i.test(e.message) ? 'La IA gratis llegó a su límite de hoy (se renueva mañana). Los artículos siguen funcionando.' : 'La IA no respondió: ' + e.message, 6000); }
  delete a.cargandoIA; nvPintar();
}
// clonar una receta de YouTube: la IA mira el video y saca ingredientes, porciones y pasos
async function clonarRecetaYouTube(url) {
  if (!/youtu\.?be/.test(url)) return toast('Pega el enlace de un video de YouTube', 5000);
  if (!iaLista()) return toast('Conecta la IA de Google en Ajustes', 5000);
  toast('🤖 La IA está mirando el video… (puede tardar un minuto)', 90000);
  const c = iaCfg(); let r = null, err = null;
  for (const mo of [...new Set([c.modelo, ...(c.modelos || []), ...IA_MODELOS].filter(Boolean))]) {
    try { const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${mo}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': c.key },
        body: JSON.stringify({ contents: [{ role: 'user', parts: [{ file_data: { file_uri: url } }, { text: `${IA_ROL}\nDe este video de receta saca: nombre, ingredientes con cantidades en gramos o medidas caseras, porciones que rinde y los pasos. Responde JSON: {"nombre":"…","ingredientes":["40 gramos de avena","2 unidades de huevo"],"porciones":n,"pasos":["…"],"nota":"…"}` }] }], generationConfig: { temperature: 0.2, responseMimeType: 'application/json' } }) });
      const j = await res.json().catch(() => ({})); if (!res.ok) { err = new Error(j.error?.message || 'HTTP ' + res.status); if (res.status === 429) break; continue; }
      r = JSON.parse((j.candidates?.[0]?.content?.parts || []).map(x => x.text || '').join('')); break;
    } catch (e) { err = e; }
  }
  toast('Listo', 500);
  if (!r?.ingredientes?.length) return toast('No pude leer la receta del video: ' + (err?.message || 'el video no muestra ingredientes'), 7000);
  const nombre = r.nombre || 'Receta de YouTube', pasos = (r.pasos || []).map((x, i) => `${i + 1}. ${x}`).join('\n') + `\n\nVideo: ${url}`;
  dictarReceta(nombre, async () => { const f = alimentos().filter(x => String(x.id).startsWith('u') && x.receta_txt && C.norm(x.n).startsWith(C.norm(nombre).slice(0, 12))).pop(); if (f) await put('alimentos', { ...f, prep: pasos, video: url }); toast('📥 Receta guardada en tu base con sus pasos y el video', 5000); if (VISTA === 'recetas') renderRecetas(); }, null, r.ingredientes.join(', ') + (r.porciones ? `. Rinde ${r.porciones} porciones` : ''));
}

/* =================== 💊 SUGERENCIAS DE SUPLEMENTOS (IA) =================== */
async function sugerirSuplementos(cid, textoDieta, alAgregar) {
  if (!iaLista()) return toast('Conecta la IA de Google en Más → Ajustes', 5000);
  const c = S.clientes[cid]; if (!c) return toast('Elige primero la clienta');
  const m = modal(`<div class="row" style="margin-bottom:6px"><h3 style="margin:0 auto 0 0">💊 Sugerencias para ${esc(c.nombre)}</h3><button id="sp-cerrar">${alAgregar ? '← Volver a la hoja' : 'Cerrar'}</button></div><div id="sp-box"><p class="mut">🤖 Analizando su evaluación, objetivo, salud y la dieta…</p></div>`, true);
  m.querySelector('#sp-cerrar').onclick = () => alAgregar ? alAgregar(null) : cerrar();
  try {
    const dieta = String(textoDieta || '').replace(/^.*NOMBRE:.*$/im, '').slice(0, 9000);
    const r = await iaPedir(`${IA_ROL}\nDatos de la persona (anónimos): ${perfilAnonimo(cid)}\n${dieta ? 'Su dieta actual:\n' + dieta : 'Todavía no hay dieta.'}\nSugiere SOLO los suplementos o vitaminas que tengan sentido para esta persona según evidencia (ISSN, OMS), considerando lo que le falta a su dieta, su sexo, edad, entrenamiento y salud. Máximo 6. Nunca sugieras medicamentos de receta ni sustancias prohibidas en el deporte (si la dieta tiene alguno, avísalo en "alertas"). Responde JSON: {"sugerencias":[{"nombre":"…","motivo":"…","dosis":"dosis habitual de etiqueta","momento":"cuándo tomarlo","prioridad":"alta|media|baja","consultar":"cuándo pedir análisis o consulta médica, o vacío"}],"alertas":["…"]}`, { temp: 0.2 });
    const L = r.sugerencias || [], col = { alta: '#e03131', media: '#f08c00', baja: '#868e96' };
    m.querySelector('#sp-box').innerHTML = `${(r.alertas || []).length ? `<div class="aviso" style="margin-bottom:8px">⚠️ ${r.alertas.map(esc).join('<br>⚠️ ')}</div>` : ''}
      <div style="display:grid;gap:8px">${L.map((x, i) => `<div class="card" style="margin:0;padding:10px 12px;border-left:5px solid ${col[x.prioridad] || '#868e96'}"><div class="row" style="gap:8px"><b style="flex:1 1 200px;font-size:17px">💊 ${esc(x.nombre)}</b><span class="small" style="color:${col[x.prioridad] || '#868e96'};font-weight:800">prioridad ${esc(x.prioridad || '')}</span>${alAgregar ? `<button class="mini pri" data-spa="${i}">➕ Poner en la dieta</button>` : ''}</div>
        <div class="small" style="margin-top:4px"><b>Por qué:</b> ${esc(x.motivo || '')}<br><b>Dosis habitual:</b> ${esc(x.dosis || '')}${x.momento ? ` · <b>Cuándo:</b> ${esc(x.momento)}` : ''}${x.consultar ? `<br>🩺 ${esc(x.consultar)}` : ''}</div></div>`).join('') || '<p>La IA no ve necesario agregar suplementos con lo que come ahora. 👍</p>'}</div>
      <p class="small mut" style="margin-top:8px">Son sugerencias para que tú decidas; no reemplazan análisis ni la indicación médica.</p>`;
    m.querySelector('#sp-box').onclick = e => { const b = e.target.closest('[data-spa]'); if (!b) return; const x = L[+b.dataset.spa]; b.textContent = '✅ Agregado'; b.disabled = true; alAgregar?.(`${x.nombre}: ${x.dosis}${x.momento ? ' (' + x.momento + ')' : ''}`, true); };
  } catch (e) { m.querySelector('#sp-box').innerHTML = `<div class="aviso">${esc(e.message || e)}</div>`; }
}

/* ---- 📱 Mis equipos: cada equipo avisa a tu nube qué versión tiene y cuándo se usó ---- */
function idEquipo() { try { let i = localStorage.getItem('pacman-equipo'); if (!i) { i = 'disp-' + nid(); localStorage.setItem('pacman-equipo', i); } return i; } catch (e) { return 'disp-x'; } }
function nombreEquipo() { const u = navigator.userAgent; if (PC) return '💻 PC'; if (/Tablet|iPad/i.test(u) || (/Android/i.test(u) && !/Mobile/i.test(u))) return '📟 Tablet'; if (/Mobile|Android|iPhone/i.test(u)) return '📱 Celular'; return '🖥 Navegador'; }
async function avisarEquipo() { try { if (MODO === 'local' && !PC) return; await put('config', { id: idEquipo(), tipo: 'dispositivo', nombre: nombreEquipo(), v: window.PACMAN_V || 0, origen: PC ? 'programa de la PC' : location.host, ult: new Date().toISOString() }); } catch (e) {} }
setTimeout(avisarEquipo, 20000); setInterval(avisarEquipo, 30 * 60 * 1000);
function renderEquipos() {
  const box = $('#aj-equipos'); if (!box) return;
  const l = Object.values(S.config || {}).filter(x => x.tipo === 'dispositivo').sort((a, b) => (b.ult || '').localeCompare(a.ult || ''));
  box.innerHTML = l.length ? `<div style="display:grid;gap:6px">${l.map(x => `<div class="dh"><span><b>${esc(x.nombre)}</b>${x.id === idEquipo() ? ' (este)' : ''} · ${/netlify/.test(x.origen || '') ? '⚠️ dirección vieja' : '✅ al día'} · versión ${esc(String(x.v).slice(-5))}<br><span class="small mut">Usado: ${esc(new Date(x.ult).toLocaleString('es-BO', { hourCycle: 'h23' }))}</span></span></div>`).join('')}</div>` : '<p class="mut">Todavía ningún equipo avisó.</p>';
}
/* =================== HOJA DE DIETA (como tu Word): escribes, Pacman suma y ajusta =================== */
const DIA_RE = /^(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bados?|domingos?|opci[oó]n\s*\d+)\b/i;
// nutrientes de cada línea: 1) lo que ya calculó la IA (guardado) 2) reglas seguras 3) tu base de alimentos
const HN_KEY = 'pacman-hojanut';
const hnCache = () => { try { return { ...(cfg().hojaNut || {}), ...JSON.parse(localStorage.getItem(HN_KEY) || '{}') }; } catch (e) { return cfg().hojaNut || {}; } };
let HN = null; const hn = () => HN || (HN = hnCache());
const hnGuardar = debounce(async () => { try { localStorage.setItem(HN_KEY, JSON.stringify(HN)); } catch (e) {} try { await put('config', { ...cfg(), id: 'main', hojaNut: HN }); } catch (e) {} }, 3000);
const hnKey = t => C.norm(String(t || '')).replace(/[^a-z0-9ñ/., ]/g, ' ').replace(/\s+/g, ' ').trim();
const SUPL_RE = /c[aá]psula|\bc[aá]p[a-z]{2,5}a\b|vitamina|enzima|\bzinc\b|omega|clembuterol|creatina|multivitam|magnesio|potasio|silimarina|colageno|col[aá]geno|pastilla|tableta/i;
const fracNum = x => { x = String(x).replace(',', '.'); const m = x.match(/^(\d+)\/(\d+)$/); return m ? +m[1] / +m[2] : +x || 1; };
// ensaladas a elección (valores calculados): cruda 1 panero ≈ 200 g ≈ 50 kcal · cocida 1 porción ≈ 150 g ≈ 65 kcal; el aceite se suma aparte
const ENS = { cruda: { g: 200, kcal: 50, p: 2.4, ch: 9, f: 0.5 }, cocida: { g: 150, kcal: 65, p: 3, ch: 12, f: 0.5 } };
const VERD_RE = /\b(lechuga|tomate|pepino|repollo|vainitas?|zanahorias?|remolacha|brocoli|coliflor|espinaca|acelga|apio|pimenton|morron|cebolla|zapallo|zucchini|verduras?)\b/;
function nutEnsalada(n) {
  if (/fruta/.test(n) || !(/\bensaladas?\b/.test(n) || (/^\d*\s*(porcion|panero|plato)?\s*(de\s+)?verduras?\b/.test(n)) || (VERD_RE.test(n) && !/\d+\s*(g|gr|gramos)\s*(de\s+)?(pollo|carne|res|pescado|arroz)/.test(n) && n.split(/[,+]| y /).every(x => VERD_RE.test(x) || /aceite|vinagre|limon|sal\b|^\s*$|al gusto|necesaria|picad|raspad/.test(x))))) return null;
  const tipo = /cocid|hervid|vapor|sancoch|salte/.test(n) || (/brocoli|coliflor|remolacha/.test(n) && !/crud/.test(n)) ? 'cocida' : 'cruda', b = ENS[tipo];
  let q = 1; const gr = n.match(/(\d+(?:[.,]\d+)?)\s*(?:g|gr|grs|gramos)\b/g);
  if (/medi[oa]\s*(panero|porcion|plato)|1\/2\s*(panero|porcion|plato)/.test(n)) q = 0.5; else if (/1\/4\s*(panero|porcion)|cuarto de (panero|porcion)/.test(n)) q = 0.25;
  else { const m = n.match(/\b(\d+(?:[.,]\d+)?)\s*(paneros?|porcion(?:es)?|platos?)\b/); if (m) q = +m[1].replace(',', '.'); else if (gr && gr.length === 1 && !n.includes('+')) q = +gr[0].match(/[\d.,]+/)[0].replace(',', '.') / b.g; }
  const o = { kcal: b.kcal * q, p: b.p * q, ch: b.ch * q, f: b.f * q };
  const ac = n.match(/(\d+(?:[.,]\d+)?|una?|media)?\s*(cucharillas?|cucharaditas?|cucharas?)\s*de\s*aceite/); if (ac) { const c = ac[1] ? (/media/.test(ac[1]) ? 0.5 : /un/.test(ac[1]) ? 1 : +ac[1].replace(',', '.')) : 1, gA = /cucharas?\b/.test(ac[2]) && !/cucharill|cucharadit/.test(ac[2]) ? 13 : 5; o.kcal += 9 * gA * c; o.f += gA * c; }
  return { ...o, src: 'regla', ens: tipo };
}
/* valores fijos de alimentos comunes (cocidos, Bolivia) para que la suma cuadre siempre, con o sin IA */
const PROT_TAB = [[/pechuga|filete de pollo/, 165, 31, 0, 3.6], [/trucha/, 150, 21, 0, 7], [/tilapia|pejerrey|merluza|pescado|sabalo|surubi|paiche|atun fresco/, 128, 26, 0, 2.7], [/higado/, 175, 27, 5, 5],
  [/carne molida|picadillo/, 250, 26, 0, 15], [/chuleta|bife|lomo|\bres\b|carne/, 220, 27, 0, 12], [/pierna|\bala\b|muslo|pollo/, 190, 27, 0, 8.5]];
function nutRegla(n) {
  const n1 = n.split(/\s+o\s+|\s*\/\s*/)[0].trim(), q1 = x => fracNum(x || 1), N = (k, p, ch, f, q = 1) => ({ kcal: k * q, p: p * q, ch: ch * q, f: f * q });
  // té, café, mate, infusiones (la primera opción manda: «café o cocoa sin azúcar» = café)
  if (/^[\d/]*\s*(?:tazas?|vasos?)?\s*(?:de\s+)?(?:te|mate|cafe|infusion|agua|flor de jamaica|jamaica|manzanilla|anis|cedron|hierba luisa)\b/.test(n1) && !/leche|azucar(?! *\()|miel/.test(n1.replace(/sin azucar/g, ''))) return N(0, 0, 0, 0);
  let m;
  if ((m = n1.match(/^([\d/.,]+)?\s*tazas?\s*de\s*(?:cocoa|cacao)/))) return N(25, 2, 3, 1, q1(m[1]));
  // huevos: «4 huevos duros (2 yemas)» = 2 enteros + 2 claras
  if ((m = n.match(/^(\d+)\s*(?:unidades?\s*de\s*)?huevos?\b/)) && !/\+/.test(n)) { const h = +m[1], y = Math.min(h, +(n.match(/(\d+)\s*yemas?/)?.[1] ?? h)); return { kcal: y * 72 + (h - y) * 17, p: y * 6.3 + (h - y) * 3.6, ch: y * 0.4 + (h - y) * 0.2, f: y * 4.8 + (h - y) * 0.1 }; }
  if ((m = n.match(/^(\d+)\s*claras?\b/))) return N(17, 3.6, 0.2, 0.1, +m[1]);
  // licuado de proteína (+ fruta)
  if (/scoops?\s*de\s*proteina/.test(n) && !/avena|leche|mani|platano.*\+.*\+/.test(n)) { m = n.match(/([\d/.,]+)\s*scoops?/); const q = q1(m?.[1]); const r = N(120, 24, 3, 1.5, q); if (/fruta|platano|banana|manzana|papaya|frutilla/.test(n)) { r.kcal += 70; r.p += 0.5; r.ch += 18; } return r; }
  if ((m = n.match(/^(\d+)\s*reb\w*\s+de\s+pan/))) return /integral/.test(n) ? N(70, 3.5, 12, 1, +m[1]) : N(75, 2.5, 14, 1, +m[1]);
  if ((m = n.match(/^([\d/.,]+)?\s*tajadas?\s*de\s*palta/))) { const g = +(n.match(/(\d+)\s*(?:g|gr|gramos)\b/)?.[1] || 40 * q1(m[1])); return N(1.6, .02, .085, .147, g); }
  if ((m = n.match(/^([\d/.,]+)?\s*(?:tazas?|vasos?)\s*de\s*kefir/))) return N(144, 8, 11, 8, q1(m[1]));
  if ((m = n.match(/^([\d/.,]+)?\s*(?:unidades?\s*de\s*)?(?:waffles?|wafles?|panqueques?|pancakes?)\s*de\s*avena/))) return N(120, 6, 16, 3.5, q1(m[1]));
  if ((m = n.match(/^([\d/.,]+)?\s*(cucharillas?|cucharaditas?|cucharas?|cucharadas?)\s*de\s*aceite/))) { const g = /illa|adita/.test(m[2]) ? 5 : 10; return N(9, 0, 0, 1, g * q1(m[1])); }
  // carnes y pescados: si dice «o», se calcula la primera opción
  if (!/huevo|arroz|fideo|quinua|papa|ensalada|hamburguesa|\+/.test(n1)) { const pr = PROT_TAB.find(([re]) => re.test(n1));
    if (pr) { const gm = n.match(/(\d+(?:[.,]\d+)?)\s*(?:g|gr|grs|gramos)\b/), g = gm ? +gm[1].replace(',', '.') : /porci|filete|presa/.test(n) ? 120 : /^\D/.test(n) ? 100 : 0;
      if (g) return N(pr[1] / 100, pr[2] / 100, pr[3] / 100, pr[4] / 100, g); } }
  return null;
}
function nutItem(it) {
  if (it.calc && it.fid) return { ...itemN(it), src: 'calc' };
  if (!it.fid && (it.receta || it.cero || it.alt)) { const q = (+it.g || 0) / 100; return { kcal: (+it.k || 0) * q, p: (+it.p || 0) * q, ch: (+it.ch || 0) * q, f: (+it.f || 0) * q, src: 'calc' }; }
  const t = sinAltFin(it.texto || it.n || ''), n0 = String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(), en = nutEnsalada(n0); if (en) return en;
  const n = n0, partes = n.split('+').map(x => x.trim()).filter(Boolean);
  { const r = nutRegla(n); if (r) return { ...r, src: 'regla' }; }
  const k = hnKey(t), c = hn()[k]; if (c) return { ...c, src: 'ia' };
  if (partes.length && partes.every(x => SUPL_RE.test(x))) return { kcal: 0, p: 0, ch: 0, f: 0, src: 'regla' };
  let m = n.match(/^([\d/.,]+)?\s*tazas?\s*de\s*cocoa/); if (m) { const q = fracNum(m[1] || 1); return { kcal: 25 * q, p: 2 * q, ch: 3 * q, f: 1 * q, src: 'regla' }; }
  m = n.match(/^([\d/.,]+)\s*scoops?\s*de\s*proteina(?:\s*(?:con|en)\s*agua)?\s*$/); if (m) { const q = fracNum(m[1]); return { kcal: 120 * q, p: 24 * q, ch: 3 * q, f: 1.5 * q, src: 'regla' }; }
  if (!it.fid) return { kcal: 0, p: 0, ch: 0, f: 0, src: 'falta' };
  return { ...itemN(it), src: 'base' };
}
// la IA de Google calcula cada línea (con tu base como referencia) y queda guardado
async function iaNutHoja(info) {
  const its = info.bloques.flatMap(b => b.comidas.flatMap(c => c.items)).filter(it => { const n = nutItem(it); return n.src !== 'ia' && n.src !== 'regla'; });
  const unicos = [...new Map(its.map(it => [hnKey(it.texto), it])).values()]; if (!unicos.length) return 0;
  const ref = it => { const f = it.fid && foodById(it.fid); return f ? ` [base del nutricionista: ${f.n}: ${f.k} kcal, P ${f.p}, CH ${f.ch}, G ${f.f} por 100 g]` : ''; };
  let hechos = 0;
  for (let i = 0; i < unicos.length; i += 40) {
    const lote = unicos.slice(i, i + 40);
    const r = await iaPedir(`${IA_ROL}\nCalcula la información nutricional de cada línea de una dieta (alimentos de Bolivia). Reglas: usa la cantidad escrita en la línea; si dice «o» usa SOLO la primera opción; «peso cocido» = valores del alimento cocido; cápsulas, vitaminas, enzimas y creatina = 0; té, mate o café sin azúcar = 0; «ensalada variada» sin cantidad = 150 g de verduras sin aceite; 1 scoop de proteína whey = 30 g; 1 unidad de plátano = 120 g; 1 cucharilla de aceite = 5 g. Si la línea trae la base del nutricionista y es el mismo alimento, usa esos valores por 100 g; si no coincide, ignórala. «4 huevos (2 yemas)» = 2 huevos enteros + 2 claras. 1 rebanada de pan integral = 70 kcal. 1 tajada de palta = 40 g. Arroz, fideo y quinua en gramos = peso cocido.\nResponde JSON: {"l":[{"i":número,"g":gramos totales,"kcal":número,"p":proteína g,"ch":carbohidratos g,"f":grasa g}]}\nLíneas:\n${lote.map((it, k) => `${k}. ${it.texto}${ref(it)}`).join('\n')}`, { temp: 0.1 });
    for (const x of r.l || r.lineas || []) { const it = lote[+x.i]; if (!it || !isFinite(+x.kcal)) continue; hn()[hnKey(it.texto)] = { kcal: +x.kcal || 0, p: +x.p || 0, ch: +x.ch || 0, f: +x.f || 0 }; hechos++;
      // tu base aprende: si el alimento no estaba, se guarda para la próxima vez (sin internet ni IA)
      try { const g = +x.g || 0, t = String(it.texto || ''); if (!it.fid && g > 0 && +x.kcal > 0 && !/\+|\bo\b|c[aá]psula/i.test(t)) { const q = (DICTADO.leerAlimento(DICTADO.numerosEnTexto(DICTADO.sinAcento(t))).q || '').trim(); const nom = q ? q.charAt(0).toUpperCase() + q.slice(1) : '';
        if (nom.length > 2 && !alimentos().some(f => C.norm(f.n) === C.norm(nom))) { const k100 = v => Math.round((+v || 0) * 1000 / g) / 10; await put('alimentos', { id: 'u' + nid(), n: nom, c: 'Aprendido (IA)', g: Math.round(g), k: k100(x.kcal), p: k100(x.p), ch: k100(x.ch), f: k100(x.f), ia: 1 }); } } } catch (e) {} }
  }
  hnGuardar(); return hechos;
}
const limpiaLineaHoja = l => String(l).replace(/\s+/g, ' ').replace(/^[-•·*–]\s*/, '').trim();
const NOTAS_HOJA = ['Tomar 2.5 litros de agua al día.', 'Priorizar métodos de cocción al vapor, hervido, horno o plancha sin añadir grasas extra.', 'Utilizar especias naturales bolivianas (comino, orégano, ajo, locoto si tolera) para sazonar sin aumentar calorías.'];
function plantillaHoja(c, fecha, tipo = 'semana') {
  const nD = c ? Object.values(S.dietas).filter(d => d.cid === c.id && d.hoja).length + 1 : 1;
  const comidas = (ns, desde = 1) => ns.map((n, k) => `COMIDA ${desde + k}: ${n}\n-\t\n-\t`).join('\n');
  const notas = (cfg().notasHoja || NOTAS_HOJA).join('\n');
  const cab = `NOMBRE: ${c?.nombre || ''}          INICIO: ${fmtF(fecha || C.hoy())}\nRÉGIMEN NUTRICIONAL\nDieta ${nD}:     Objetivo:      1 Semana\n`;
  const T = 'PROT:\tCH:\tGR:\tKCAL:';
  const seis = ['Desayuno', 'Media mañana', 'Almuerzo', 'Media tarde', 'Cena', 'Antes de dormir'];
  if (tipo === 'carga') return `${cab}Lunes a jueves (Descarga)\n${comidas(seis)}\n${T}\n\nViernes desde medio día\n${comidas(['Almuerzo', 'Media tarde', 'Cena', 'Antes de dormir'], 3)}\n${T}\n\nSábado\n${comidas(['Desayuno', 'Media mañana (Después de entrenar)', 'Almuerzo', 'Media tarde', 'Cena'])}\n${T}\n\nDomingo es libre sin excesos\nNota:\n${notas}`;
  if (tipo === 'blanco') return `${cab}Lunes a sábado\n\nNota:\n${notas}`;
  return `${cab}Lunes a sábado\n${comidas(seis.slice(0, 5))}\n${T}\n\nDomingo es libre sin excesos\nNota:\n${notas}`;
}
// convierte lo dictado («comida uno desayuno dos huevos duros, cincuenta gramos de papaya…») a tus líneas
function dictadoAHoja(texto) {
  const t0 = String(texto || '').replace(/\s+/g, ' ').trim(), tn = [...t0].map(ch => ch.normalize('NFD')[0].toLowerCase()).join('');
  const NUMW = { uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7 };
  const M = [['Desayuno', /desayuno/], ['Media mañana', /media manana/], ['Almuerzo', /almuerzo/], ['Media tarde', /media tarde|merienda/], ['Cena', /\bcena\b/], ['Antes de dormir', /antes de dormir/], ['Después de entrenar', /despues de (?:entrenar|entreno)|post ?entreno/]];
  const marcas = [];
  for (const [n, re] of M) { const g = new RegExp(re.source, 'g'); let m; while ((m = g.exec(tn))) marcas.push({ i: m.index, fin: m.index + m[0].length, tipo: 'c', n }); }
  { const g = /\bcomida (\d+|uno|una|dos|tres|cuatro|cinco|seis|siete)\b/g; let m; while ((m = g.exec(tn))) marcas.push({ i: m.index, fin: m.index + m[0].length, tipo: 'num', num: +(NUMW[m[1]] || m[1]) }); }
  { const g = /\b(lunes a (?:jueves|viernes|sabado)|viernes desde (?:el )?medio dia|sabados?|domingos?(?: (?:es )?libre(?: sin excesos)?)?)\b/g; let m; while ((m = g.exec(tn))) marcas.push({ i: m.index, fin: m.index + m[0].length, tipo: 'd', n: t0.slice(m.index, m.index + m[0].length) }); }
  marcas.sort((a, b) => a.i - b.i);
  const out = []; let num = 0, pend = null;
  const items = seg => seg.split(/\s*(?:[,;]|\.\s|\.$|\s+y\s+(?=\d|un\b|una\b|media\b|medio\b|dos\b|tres\b))\s*/i).map(x => x.trim().replace(/^(de|con|y|luego|despues)\s+/i, '')).filter(x => x.replace(/[\s.:-]/g, '').length > 1)
    .map(x => DICTADO.numerosEnTexto(x.charAt(0).toLowerCase() + x.slice(1)).replace(/\b0[.,]5\b/g, '1/2').replace(/\b0[.,]25\b/g, '1/4').replace(/\bgramos\b/gi, 'gr')).map(x => '-\t' + x);
  for (let k = 0; k < marcas.length; k++) {
    const x = marcas[k], sig = marcas[k + 1], seg = t0.slice(x.fin, sig ? sig.i : t0.length).replace(/^[\s:,.-]+/, '');
    if (x.tipo === 'd') { out.push('', x.n.charAt(0).toUpperCase() + x.n.slice(1)); num = 0; if (/domingo/i.test(x.n)) continue; out.push(...items(seg)); continue; }
    if (x.tipo === 'num') { pend = x.num; if (sig && sig.tipo === 'c' && sig.i - x.fin < 4) continue; num = pend; out.push(`COMIDA ${num}: ${M[[0, 0, 1, 2, 3, 4, 5][num] ?? 0]?.[0] || 'Comida'}`); pend = null; out.push(...items(seg)); continue; }
    if (x.n === 'Después de entrenar') out.push('Después de Entrenar:'); else { num = pend || num + 1; pend = null; out.push(`COMIDA ${num}: ${x.n}`); }
    out.push(...items(seg));
  }
  if (!marcas.length) out.push(...items(t0));
  return out.join('\n').replace(/^\n+/, '');
}
// separa la hoja en: datos de arriba, bloques de días (con sus comidas) y notas
function leerHoja(texto) {
  const L = String(texto || '').split('\n'), info = { nombre: '', inicio: '', objetivo: '', duracion: '', dieta: '', libre: '', notas: [], bloques: [] };
  let blq = null, enNotas = false;
  const nuevoBloque = (nombre, i) => { blq = { nombre, ini: i, fin: i, lineas: [] }; info.bloques.push(blq); };
  const siguienteUtil = i => { for (let j = i + 1; j < L.length; j++) { const t = limpiaLineaHoja(L[j]); if (t) return t; } return ''; };
  for (let i = 0; i < L.length; i++) {
    const raw = L[i], t = limpiaLineaHoja(raw); if (!t) continue;
    let m;
    if ((m = raw.match(/NOMBRE:\s*(.*?)(?:\s*INICIO:|$)/i))) info.nombre = m[1].trim();
    if ((m = raw.match(/INICIO:\s*([\d/.-]+)/i))) info.inicio = m[1];
    if ((m = raw.match(/Objetivo:\s*(.*?)(?:\s{2,}|\s+\d+\s*(?:semanas?|mes(?:es)?|d[ií]as)\b|$)/i)) && !/^\d+\s*(semanas?|mes|d[ií]as)/i.test(m[1].trim())) info.objetivo = m[1].trim();
    if ((m = raw.match(/(\d+\s*(?:semanas?|mes(?:es)?|d[ií]as))\s*$/i)) && /dieta|objetivo/i.test(raw)) info.duracion = m[1];
    if ((m = raw.match(/^\s*(Dieta\s*\d+)/i))) info.dieta = m[1];
    if (/^(nombre|r[eé]gimen|dieta\s*\d)/i.test(t)) continue;
    if (/^notas?\s*:?\s*$/i.test(t)) { enNotas = true; continue; }
    if (enNotas) { info.notas.push(t.replace(/^notas?\s*:\s*/i, '')); continue; }
    if (DIA_RE.test(t) && t.length < 70 && !/^\d/.test(t)) {
      if (/libre/i.test(t)) { info.libre = t; blq = null; continue; }
      if (CABECERA_COMIDA.test(siguienteUtil(i)) || !blq) { nuevoBloque(t, i); continue; }
    }
    if (/^comida\s*\d/i.test(t) && !blq) nuevoBloque('', i);
    if (blq) { blq.lineas.push({ i, t }); blq.fin = i; }
  }
  for (const b of info.bloques) {
    const r = clonarTalCual(b.lineas.map(x => x.t).join('\n'));
    b.comidas = (r.dias || []).flatMap(d => d.comidas); b.revisar = r.revisar || []; b.notas = r.notas;
    b.tot = C.sumar(b.comidas.flatMap(cm => cm.items).map(nutItem)); b.fuentes = b.comidas.flatMap(cm => cm.items).map(nutItem).map(x => x.src);
    const pm = b.nombre.match(/^([^()]+?)\s*\((.+)\)\s*$/) || b.nombre.match(/^((?:lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bados?|domingos?)(?:\s*(?:,|y|a)\s*(?:lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bados?|domingos?))*)(?:\s+(.+))?$/i);
    b.titulo = (pm ? pm[1] : b.nombre || 'Lunes a sábado').trim(); b.sub = pm && pm[2] ? pm[2].replace(/^\(|\)$/g, '').trim() : '';
    b.nComidas = b.comidas.length;
  }
  try { sacarRecetas(info); info.bloques.forEach(b => { b.nComidas = b.comidas.length; b.fuentes = b.comidas.flatMap(cm => cm.items).map(nutItem).map(x => x.src); }); } catch (e) {}
  // revisión: cada línea del original tiene que estar en la dieta armada, con las mismas palabras
  { const pl = x => ' ' + String(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
    info.perdidas = []; for (const b of info.bloques) { const todo = pl([b.nombre, b.notas, ...b.comidas.flatMap(c => [c.nombre, ...c.items.map(i => (i.texto || i.n) + ' |')]), ...info.bloques.map(x => x.notas), ...info.notas, info.libre].join(' ')), tl = todo.replace(/ /g, '');
      for (const { t } of b.lineas) { if (/^prot\s*:/i.test(t) || DIA_RE.test(t) || CABECERA_COMIDA.test(t)) continue; const p = pl(t); if (p.trim() && !tl.includes(p.replace(/ /g, ''))) info.perdidas.push(t); } } }
  info.principal = info.bloques.slice().sort((a, b) => b.nComidas - a.nComidas)[0] || null;
  return info;
}
const filaTotales = t => `PROT:${fmt(t.p, 0)}\tCH:${fmt(t.ch, 0)}\tGR:${fmt(t.f, 0)}\tKCAL:${fmt(t.kcal, 0)}`.replace(/\./g, '');
// escribe (o actualiza) la fila PROT/CH/GR/KCAL de cada bloque
function ponerTotales(texto) {
  const info = leerHoja(texto), L = String(texto).split('\n');
  for (const b of info.bloques.slice().reverse()) {
    if (!b.comidas.length) continue;
    let k = -1; for (let i = b.ini; i <= Math.min(L.length - 1, b.fin + 3); i++) if (/^\s*prot\s*:/i.test(L[i])) { k = i; break; }
    if (k >= 0) L[k] = filaTotales(b.tot); else L.splice(b.fin + 1, 0, filaTotales(b.tot));
  }
  return L.join('\n');
}
// meta de la clienta según su última evaluación
function metaClienta(cid) {
  const c = S.clientes[cid], u = c && ultima(cid), r = c && u ? C.calcular(c, u) : null;
  if (!r?.get) return null;
  return { bmr: r.bmr, tdee: r.tdee, factor: r.factor, act: (C.ACTIVIDAD.find(a => a[0] === r.factor) || [0, 'Factor ' + r.factor])[1], obj: C.OBJETIVOS[r.objetivo][0], ajuste: r.ajuste, kcal: r.get, p: r.protG, f: r.fatG, ch: r.chG, protKg: r.protKg, fecha: u.fecha, peso: r.peso };
}
// ajusta cantidades: primero la proteína a su meta y luego el resto hasta las calorías.
// Usa el bloque principal como referencia y aplica lo mismo a todos (se respeta tu descarga/carga).
function ajustarHoja(texto, meta) {
  const info = leerHoja(texto), b0 = info.principal; if (!b0 || !meta) return { texto, ok: false };
  const esProt = n => n.kcal > 0 && n.p * 4 >= 0.42 * n.kcal;
  const fijo = it => { const n = nutItem(it); return n.src === 'regla' || n.src === 'falta' || (it.fid && (esVerdura(it) || foodById(it.fid)?.sup)) || /ensalada|verdura/i.test(it.texto || ''); };
  const its = b0.comidas.flatMap(c => c.items), N = its.map(nutItem);
  let kP = 0, kO = 0, kF = 0, pP = 0, pOtro = 0;
  its.forEach((it, i) => { const n = N[i]; if (fijo(it)) { kF += n.kcal; pOtro += n.p; } else if (esProt(n)) { kP += n.kcal; pP += n.p; } else { kO += n.kcal; pOtro += n.p; } });
  const fP = pP ? Math.min(1.6, Math.max(0.6, (meta.p - pOtro) / pP)) : 1;
  const resto = meta.kcal - kF - kP * fP, fO = kO ? Math.min(2.5, Math.max(0.4, resto / kO)) : 1;
  const L = String(texto).split('\n');
  const red = (v, paso) => Math.max(paso, Math.round(v / paso) * paso);
  for (const b of info.bloques) for (const cm of b.comidas) for (const it of cm.items) {
    if (fijo(it)) continue;
    const n0 = nutItem(it), f = esProt(n0) ? fP : fO; if (Math.abs(f - 1) < 0.03) continue;
    const x = b.lineas.find(l => l.t === it.texto); if (!x) continue;
    const antes = L[x.i];
    L[x.i] = L[x.i].replace(/(\d+(?:[.,]\d+)?)(\s*)(g|gr|grs|gramos|ml)\b/gi, (m0, n, sp, u) => `${red(+n.replace(',', '.') * f, 5)}${sp}${u}`)
      .replace(/^(\s*[-•]?\s*)(\d+(?:[.,]\d+)?)(\s+(?:unidad(?:es)?|cucharas?|cucharadas?|tajadas?|rebanadas?|tazas?|vasos?|porci[oó]n(?:es)?))/i, (m0, a, n, rest) => /\d+\s*(g|gr|ml)\b/i.test(L[x.i]) ? m0 : `${a}${String(red(+n.replace(',', '.') * f, 0.5)).replace('.', ',')}${rest}`);
    if (L[x.i] !== antes && n0.src === 'ia') { const nums = s0 => (s0.match(/\d+(?:[.,]\d+)?/g) || []).map(v => +v.replace(',', '.')); const a0 = nums(antes)[0], a1 = nums(L[x.i])[0], r = a0 ? a1 / a0 : f; hn()[hnKey(limpiaLineaHoja(L[x.i]))] = { kcal: n0.kcal * r, p: n0.p * r, ch: n0.ch * r, f: n0.f * r }; hnGuardar(); }
  }
  return { texto: ponerTotales(L.join('\n')), ok: true, fP, fO };
}
function infoHojaParaDieta(info) {
  return { dias: info.bloques.filter(b => b.comidas.length).map(b => ({ nombre: b.nombre || 'Lunes a sábado', comidas: b.comidas })), notas: [...info.bloques.map(b => b.notas).filter(Boolean), ...info.notas, info.libre].filter(Boolean).join('\n'), revisar: [...new Set(info.bloques.flatMap(b => b.revisar))] };
}
// Word con tu mismo formato
async function wordHoja(texto, nombre) {
  await cargarLib(LIB.docx);
  const { Document, Packer, Paragraph, TextRun, AlignmentType } = window.docx;
  const P = (runs, o = {}) => new Paragraph({ spacing: { after: o.after ?? 40 }, alignment: o.centro ? AlignmentType.CENTER : AlignmentType.LEFT, children: runs });
  const T = (t, o = {}) => new TextRun({ text: t, bold: !!o.b, color: o.color, size: o.size || 22, underline: o.u ? {} : undefined, font: 'Calibri' });
  const hijos = [];
  for (const raw of ponerTotales(texto).split('\n')) {
    const t = raw.replace(/\s+$/, ''), tl = limpiaLineaHoja(t);
    if (!tl) { hijos.push(P([T('')], { after: 0 })); continue; }
    if (/^nombre:/i.test(tl)) hijos.push(P([T(t.replace(/\s{2,}/g, '          '), { b: true, size: 24 })]));
    else if (/^r[eé]gimen/i.test(tl)) hijos.push(P([T(tl, { b: true, size: 28, color: '0B5D63' })], { centro: true, after: 120 }));
    else if (/^dieta\s*\d/i.test(tl)) hijos.push(P([T(t.replace(/\s{2,}/g, '     '), { b: true })], { after: 120 }));
    else if (/^prot\s*:/i.test(tl)) hijos.push(P([T(tl.replace(/\t/g, '     '), { b: true, color: 'C2255C' })], { after: 160 }));
    else if (CABECERA_COMIDA.test(tl)) hijos.push(P([T(tl, { b: true, color: '0B5D63' })]));
    else if (DIA_RE.test(tl) && tl.length < 70) hijos.push(P([T(tl, { b: true, u: true, size: 24 })], { after: 80 }));
    else if (/^notas?\s*:/i.test(tl)) hijos.push(P([T(tl, { b: true })]));
    else hijos.push(P([T((/^\s*[-•]/.test(t) ? '-   ' : '') + tl)]));
  }
  const doc = new Document({ sections: [{ properties: { page: { margin: { top: 900, bottom: 900, left: 1000, right: 1000 } } }, children: hijos }] });
  return Packer.toBlob(doc);
}

/* ---- fotos reales de cada comida: Pacman lee la comida y busca una foto libre que le corresponda (Wikimedia Commons) ---- */
const FOTO_KW = [[/\bavena\b/, 'oatmeal'], [/huevo|omelet/, 'boiled eggs'], [/platano|banana/, 'banana'], [/yogur|yogurt/, 'yogurt bowl'], [/\bpollo|pechuga|pierna de pollo/, 'grilled chicken'], [/\batun\b/, 'tuna salad'], [/trucha|tilapia|pescado|sabalo|salmon|paiche/, 'grilled fish'], [/\bres\b|bife|chuleta|filete de res|carne molida|higado|carne/, 'grilled steak'], [/hamburguesa/, 'burger patty'],
  [/quinua|quinoa/, 'quinoa'], [/\barroz\b/, 'rice'], [/fideo|pasta/, 'pasta'], [/camote/, 'sweet potato'], [/\bpapa\b/, 'boiled potato'], [/ensalada de fruta|fruta|manzana|papaya|naranja|frutilla/, 'fruit salad'], [/ensalada|verdura|lechuga|brocoli/, 'salad'], [/kefir|leche/, 'glass of milk'], [/proteina|scoop|batido/, 'protein shake'], [/gelatina/, 'jelly dessert'], [/palta|aguacate/, 'avocado'], [/pan\b|tostada|wafle|panqueque/, 'toast']];
const FOTO_TIPO = [[/desayun/, 'healthy breakfast'], [/media manana|refrigerio/, 'healthy snack'], [/almuerz/, 'healthy lunch plate'], [/media tarde|merienda/, 'healthy snack'], [/cena/, 'healthy dinner plate'], [/dormir/, 'glass of milk']];
function consultaFoto(cm) {
  const t = String(cm.items.map(i => i.texto || i.n).join(' ')).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), kw = [];
  for (const [re, en] of FOTO_KW) if (re.test(t) && !kw.includes(en)) kw.push(en);
  if (kw.length) return kw.slice(0, 2).join(' ');
  const n = C.norm(cm.nombre || ''); return (FOTO_TIPO.find(([re]) => re.test(n)) || [, 'healthy food plate'])[1];
}
const FOTO_KEY = 'pacman-fotos-comida';
const fotosCache = () => { try { return JSON.parse(localStorage.getItem(FOTO_KEY) || '{}'); } catch (e) { return {}; } };
async function fotoComida(q) {
  const c = fotosCache(); if (c[q]) return c[q];
  const api = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent('filetype:bitmap ' + q + ' food -nude -raw')}&gsrnamespace=6&gsrlimit=10&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=420&iiextmetadatafilter=LicenseShortName|Artist&format=json&origin=*`;
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 9000);
  try {
    const j = await (await fetch(api, { signal: ctl.signal })).json();
    const ps = Object.values(j.query?.pages || {}).sort((a, b) => a.index - b.index).map(p => ({ p, ii: p.imageinfo?.[0] })).filter(x => x.ii?.thumburl && /cc|public|pd/i.test(x.ii.extmetadata?.LicenseShortName?.value || '') && x.ii.thumbwidth / x.ii.thumbheight > 0.7 && x.ii.thumbwidth / x.ii.thumbheight < 1.8);
    for (const { ii } of ps.slice(0, 3)) {
      try {
        const b = await (await fetch(ii.thumburl, { signal: ctl.signal })).blob(), im = await createImageBitmap(b), L = Math.min(im.width, im.height), cv = document.createElement('canvas'); cv.width = cv.height = 300;
        cv.getContext('2d').drawImage(im, (im.width - L) / 2, (im.height - L) / 2, L, L, 0, 0, 300, 300);
        const autor = String(ii.extmetadata?.Artist?.value || '').replace(/<[^>]+>/g, '').trim().slice(0, 40);
        const r = { u: cv.toDataURL('image/jpeg', 0.82), cr: `${autor || 'Wikimedia'} (${ii.extmetadata?.LicenseShortName?.value || 'CC'})` };
        const c2 = fotosCache(); c2[q] = r; const ks = Object.keys(c2); if (ks.length > 60) delete c2[ks[0]]; try { localStorage.setItem(FOTO_KEY, JSON.stringify(c2)); } catch (e) {}
        return r;
      } catch (e) { }
    }
  } catch (e) { } finally { clearTimeout(to); }
  return null;
}
async function fotosHoja(info) {
  const out = {}; const qs = [...new Set(info.bloques.flatMap(b => b.comidas.filter(cm => !/entreno/i.test(cm.nombre) || cm.num).map(consultaFoto)))];
  await Promise.all(qs.map(async q => { const f = await fotoComida(q); if (f) out[q] = f; }));
  return out;
}

/* ---- recetas dentro de una comida (ej. «Waffle de avena…» o «Licuado verde» con sus ingredientes) → cuadro aparte ---- */
const RECETA_KW = /^(receta|waffle|wafle|panqueque|pancake|crepe|licuado|batido|smoothie|jugo|torta|queque|bizcocho|galleta|muffin|brownie|budin|pud[ií]n|omelet|tortilla de|pan de|wrap|bowl|hamburguesa casera|helado|mousse|porridge|overnight)/i;
const txtItem = i => String(i.texto || (i.n ? `${cant(i)} de ${nomItem(i)}` : '')).trim();
const nIngr = t => 1 + (String(t).match(/\s\+\s/g) || []).length;
function sacarRecetas(info) {
  const recetas = [], nk = t => nrmF(t).replace(/[^a-z0-9ñ]+/g, ' ').trim();
  const notasR = [], otras = [];
  for (const t of info.notas || []) { const m = String(t).match(/^📖?\s*Receta de (.+?):\s*(.+)$/i); m ? notasR.push({ n: m[1].trim(), p: m[2].trim() }) : otras.push(t); }
  const titulos = new Set(notasR.map(x => nk(x.n)));
  const esTitulo = t => t && !/\d/.test(t) && t.split(/\s+/).length <= 8 && (RECETA_KW.test(t) || titulos.has(nk(t)));
  for (const b of info.bloques) { let cambio = false;
    for (const cm of b.comidas) { const its = cm.items, quedan = []; let k = 0;
      while (k < its.length) { const t = txtItem(its[k]).replace(/:$/, '');
        if (!its[k].rec && !its[k].receta && !its[k].cero && (!its[k].fid || titulos.has(nk(t))) && esTitulo(t)) { let j = k + 1, n = 0; while (j < its.length && !esTitulo(txtItem(its[j]).replace(/:$/, ''))) { n += nIngr(txtItem(its[j])); j++; }
          if (n >= 3 || titulos.has(nk(t))) { recetas.push({ n: t.replace(/^receta( de)?\s*/i, '').replace(/^./, x => x.toUpperCase()), ings: its.slice(k + 1, j).map(txtItem).filter(Boolean), pasos: [] }); k = j; cambio = true; continue; } }
        quedan.push(its[k]); k++; }
      cm.items = quedan; }
    b.comidas = b.comidas.filter(cm => cm.items.length);
    if (cambio) { try { b.tot = C.sumar(b.comidas.flatMap(c => c.items).map(nutItem)); } catch (e) {} } }
  // pasos de preparación: van a la receta que tiene ese título o esa línea de ingredientes (nunca en cuadro aparte)
  for (const x of notasR) { const q = nk(x.n);
    const r = recetas.find(r => nk(r.n) === q) || recetas.find(r => r.ings.some(i => nk(i) === q || (q.length > 12 && (nk(i).startsWith(q) || q.startsWith(nk(i)))))) || recetas.find(r => r.ings.some(i => nk(i).includes(q) || q.includes(nk(i))));
    if (r) { if (!r.pasos.includes(x.p)) r.pasos.push(x.p); } else recetas.push({ n: x.n.replace(/^./, c => c.toUpperCase()), ings: [], pasos: [x.p] }); }
  // notas sueltas que hablan de una receta (ej. «la masa debe estar al dente») van dentro de esa receta
  const quedanN = [];
  for (const t of otras) { const n = nk(t); let r = null;
    if (/\bmasa\b|waflera|wafle|sarten/.test(n)) r = recetas.find(r => /waffle|wafle|panqueque|pancake|crepe|torta|queque|pan |galleta|muffin|brownie/i.test(r.n));
    if (!r && /licu|refriger/.test(n) && !/agua durante|litros/.test(n)) r = recetas.find(r => /licuado|batido|smoothie|jugo/i.test(r.n));
    if (r && recetas.length) { const v = (/^nota/i.test(String(t).trim()) ? '' : 'Nota: ') + String(t).trim(); if (!r.pasos.includes(v)) r.pasos.push(v); } else quedanN.push(t); }
  const vistas = new Set(); info.notas = quedanN; info.recetas = recetas.filter(r => (r.ings.length || r.pasos.length) && !vistas.has(nk(r.n)) && vistas.add(nk(r.n))); return info;
}
/* ---- fotos de platos del modelo de Silvia (profesionales, incluidas en Pacman, funcionan sin internet) ---- */
const PLATOS = [['pollo_arroz_ensalada', 'pollo arroz ensalada', 'pollo con arroz y ensalada'], ['pollo_quinua', 'pollo quinua ensalada', 'pollo con quinua y ensalada'], ['pierna_pollo', 'pollo quinua', 'pierna de pollo con quinua'],
  ['pollo_mani', 'pollo ensalada mani', 'pollo con ensalada y maní'], ['bife_arroz', 'res arroz ensalada', 'carne con arroz y ensalada'], ['chuleta_fideo', 'res fideo', 'carne con fideo'], ['hamburguesa', 'hamburguesa ensalada', 'hamburguesa con ensalada'],
  ['pescado', 'pescado ensalada', 'pescado con ensalada'], ['higado_gelatina', 'higado ensalada gelatina', 'hígado con ensalada'], ['desayuno', 'huevo avena fruta', 'huevo, avena y fruta'], ['huevo_pan', 'huevo pan ensalada palta', 'huevo con pan'],
  ['waffle', 'waffle', 'waffles'], ['licuado_verde', 'licuado verde', 'licuado verde'], ['fruta_yogurt', 'fruta yogur', 'fruta con yogur'], ['kefir', 'yogur', 'yogur/kéfir'], ['kefir_limon', 'yogur', 'kéfir'],
  ['pollo_ensalada', 'pollo ensalada', 'pollo con ensalada'], ['carne_ensalada', 'res ensalada', 'carne con ensalada'], ['atun_ensalada', 'atun ensalada', 'atún con ensalada'], ['sopa_pollo', 'sopa', 'sopa de pollo'], ['taco', 'taco', 'taco de carne'], ['licuado_fruta', 'licuado', 'licuado de fruta'],
  ['papaya', 'papaya', 'papaya'], ['pina', 'pina', 'piña'], ['melon', 'melon', 'melón'], ['manzana', 'manzana', 'manzana'], ['platano', 'platano', 'plátano'], ['frutilla', 'frutilla', 'frutilla'], ['naranja', 'naranja', 'naranja'], ['fruta', 'fruta', 'fruta picada'],
  ['huevos', 'huevo', 'huevos duros'], ['avena', 'avena', 'avena'], ['gelatina', 'gelatina', 'gelatina'], ['capsulas', 'capsula', 'cápsulas'], ['cafe', 'infusion', 'café o infusión'],
  ['arroz', 'arroz', 'arroz'], ['quinua', 'quinua', 'quinua'], ['fideo', 'fideo', 'fideo'], ['papa', 'papa', 'papa'], ['camote', 'camote', 'camote'], ['choclo', 'choclo', 'choclo'], ['pan', 'pan', 'pan'], ['queso', 'queso', 'queso'], ['leche', 'leche', 'leche'], ['mani', 'mani', 'maní'], ['almendras', 'almendra', 'almendras'], ['galletas', 'galleta', 'galletas'], ['sandwich', 'sandwich', 'sándwich'], ['sandia', 'sandia', 'sandía'], ['kiwi', 'kiwi', 'kiwi'], ['mango', 'mango', 'mango'], ['uva', 'uva', 'uva'], ['durazno', 'durazno', 'durazno'], ['legumbres', 'lenteja', 'legumbres'], ['palta', 'palta', 'palta'], ['brocoli', 'brocoli', 'verduras cocidas'], ['ensalada', 'ensalada', 'ensalada'], ['higado', 'higado ensalada', 'hígado con ensalada']];
function platoModelo(M, usados = new Set()) {
  let mejor = null, ms = 0;
  for (const [id, tg, nom] of PLATOS) { let sc = puntajeExacto(tagsTexto(tg), M); if (sc < 1.4) continue; if (usados.has(id)) sc -= 0.5; if (sc > ms) { ms = sc; mejor = [id, nom]; } }
  if (!mejor) return null; if (!usados.soloVer) usados.add(mejor[0]); return { u: 'platos/' + mejor[0] + '.jpg', cr: '', fuente: 'pacman', nom: mejor[1], sc: ms, id: mejor[0], tags: tagsTexto(PLATOS.find(p => p[0] === mejor[0])[1]) };
}
// 1) la foto que mejor coincide con el plato; 2) si la comida trae otra cosa principal (sopa + carne, papaya o piña, melón + kéfir) se ponen las dos
const SEGUNDA = ['sopa', 'yogur', 'licuado', 'waffle', 'taco', 'huevo', 'avena', 'fruta', 'papaya', 'pina', 'melon', 'manzana', 'platano', 'frutilla', 'naranja', 'sandia', 'kiwi', 'mango', 'uva', 'durazno', 'sandwich', 'pan', 'galleta', 'queso', 'leche', 'palta', 'almendra', 'mani', 'arroz', 'quinua', 'papa', 'camote', 'fideo', 'choclo', 'legumbre'];
function fotoDe(M, mias, usados) {
  const a = fotoPropia(M, Object.assign(new Set(mias), { soloVer: 1 })), b = platoModelo(M, Object.assign(new Set(usados), { soloVer: 1 }));
  return a && (!b || a.sc >= b.sc) ? a : b;
}
// si una línea empieza con «ó…», es la otra opción de la línea de arriba
function unirOpciones(cm) { const L = []; for (const it of cm.items) { const t = String(it.texto || it.n || ''), p = L[L.length - 1]; if (p && (it.alt === 1 || ALT_INI.test(t) || ALT_FIN.test(p.texto))) p.texto = sinAltFin(p.texto) + ' o ' + t.replace(ALT_INI, ''); else L.push({ texto: t }); } return { nombre: cm.nombre, items: L }; }
// f.partes = [[foto, foto…], [foto]]: dentro de una parte son OPCIONES (se dibujan con «ó»); partes distintas se comen juntas
function elegirFoto(cm, mias = new Set(), usados = new Set()) {
  cm = unirOpciones(cm);
  const M0 = tagsComida(cm), hayProt = [...M0.T].some(g => esProt(g) && g !== 'huevo');
  const solo = g => ({ T: new Set(g === 'licuado' && M0.T.has('verde') ? ['licuado', 'verde'] : [g]), primero: new Set() });
  const alt = cm.items.map(i => nrmF(i.texto)).filter(t => !SUPL_RE.test(t) && !IGNORAR_LINEA.test(t)).map(t => alternativas(t, hayProt)).filter(x => x.length)
    .sort((a, b) => (esProt(b[0].m) - esProt(a[0].m)) || (hayProt ? esCarb(b[0].m) - esCarb(a[0].m) : 0))[0] || [];
  // el plato con la PRIMERA opción
  const otras = new Set(alt.slice(1).flatMap(o => o.T).filter(g => !alt[0].T.includes(g)));
  const M = { T: new Set([...M0.T].filter(g => !otras.has(g))), primero: M0.primero }, ordenT = [...M.T];
  const marcar = f => { if (f.fuente === 'tuya') { const d = fotosPropias().find(x => x.img === f.u); if (d) mias.add(d.id); } else usados.add(f.id); };
  // sopa junto con otro plato: la sopa va en su propia foto
  const conSopa = M.T.has('sopa') && ordenT.some(esProt), base = conSopa ? { T: new Set(ordenT.filter(g => g !== 'sopa')), primero: M.primero } : M;
  let f = fotoDe(base, mias, usados);
  if (!f) for (const g of ordenT) { if (g === 'verde') continue; f = fotoDe(solo(g), mias, usados); if (f) break; }
  if (!f) return null;
  const cubre = new Set(f.tags || []), partes = [[f]];
  if (alt.length) {
    let fila = partes[0];
    if (!cubre.has(alt[0].m)) { const fa = fotoDe(solo(alt[0].m), mias, usados); if (fa) { fila = [fa]; partes.push(fila); cubre.add(alt[0].m); } }
    if (cubre.has(alt[0].m)) for (const o of alt.slice(1)) {
      const B = { T: new Set([...base.T].filter(g => !alt[0].T.includes(g)).concat(o.T)), primero: new Set(o.T) };
      let fb = fila === partes[0] ? fotoDe(B, mias, usados) : null; if (!fb?.tags?.has(o.m)) fb = fotoDe(solo(o.m), mias, usados);
      if (fb && !fila.some(x => x.u === fb.u)) fila.push(fb); cubre.add(o.m);
    }
  }
  if (partes.length < 2) {
    const g2 = conSopa ? 'sopa' : ordenT.find(g => SEGUNDA.includes(g) && !cubre.has(g) && !(g === 'fruta' && ESPECIFICAS.some(e => cubre.has(e))) && (g === 'sopa' || !hayProt || (esCarb(g) && g !== 'avena' && g !== 'pan' && ![...cubre].some(esCarb))));
    const f2 = g2 && fotoDe(solo(g2), mias, usados);
    if (f2 && !partes[0].some(x => x.u === f2.u)) { if (g2 === 'sopa') partes.unshift([f2]); else partes.push([f2]); }
  }
  marcar(f);
  return { ...f, u: partes[0][0].u, partes: partes.map(p => p.map(x => x.u)), nom: partes.map(p => p.map(x => x.nom).join(' ó ')).join(' y ') };
}
/* ---- 📸 Mis fotos de comidas: tus fotos van primero; si no hay una que coincida, se usa una de internet ---- */
const fotosPropias = () => Object.values(S.documentos || {}).filter(d => d.tipo === 'fotocomida' && d.img);
const nrmF = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const PAL_VACIA = new Set(['con', 'de', 'del', 'la', 'el', 'y', 'a', 'al', 'en', 'los', 'las', 'una', 'un', 'o', 'plato', 'foto']);
// grupos para elegir bien la foto: la carne y el acompañamiento de la foto deben ser los de la comida
const F_PROT = [['pollo', /pollo|pechuga|pavo|ala\b|pierna/], ['pescado', /trucha|tilapia|pescado|sabalo|sardina|ceviche|salmon|pejerrey|merluza|surubi|paiche/], ['atun', /\batun\b/], ['hamburguesa', /hamburguesa/], ['res', /\bres\b|bife|chuleta|carne(?! de soya)|lomo|molida|bistec|churrasco|asado|charque|corazon|jigote|milanesa(?! de (?:pollo|pechuga|soya))/], ['higado', /higado/], ['huevo', /huevo|omelet|clara/], ['cerdo', /cerdo|chancho/]];
const F_CARB = [['arroz', /arroz/], ['quinua', /quinua|quinoa/], ['fideo', /fideo|pasta|tallarin|spaghetti/], ['papa', /\bpapa/], ['camote', /camote/], ['avena', /avena|granola|\bcereal\b/], ['pan', /\bpan\b|tostada/], ['yuca', /yuca/], ['choclo', /choclo|\bmaiz\b|\bmote\b/], ['legumbre', /lenteja|garbanzo|frijol|poroto|\bhabas?\b/]];
const F_OTRO = [['brocoli', /brocoli|coliflor|vainita|verduras? (?:al vapor|cocidas?|salteadas?|hervidas?)/], ['queso', /queso|requeson|quesillo/], ['leche', /\bleche\b/], ['galleta', /galleta/], ['almendra', /almendra|nuez|nueces|frutos secos/], ['ensalada', /ensalada(?! de frutas?)|verdura|lechuga|brocoli|espinaca/], ['yogur', /yogur|kefir/], ['papaya', /papaya/], ['pina', /\bpinas?\b/], ['melon', /\bmelon/], ['manzana', /manzana/], ['platano', /platano|banana|guineo/], ['frutilla', /frutilla|fresa/], ['naranja', /naranja|mandarina/], ['sandia', /sandia/], ['kiwi', /kiwi/], ['mango', /\bmango/], ['uva', /\buvas?\b/], ['durazno', /durazno/], ['fruta', /\bfrutas?\b(?! secos)|\bpera|arandano|granadilla|tumbo|chirimoya/], ['palta', /palta|aguacate/], ['mani', /\bmani\b|almendra|nuez|nueces/], ['gelatina', /gelatina/]];
// platos que mandan: si la línea es una sopa, un taco, un licuado o un waffle, lo demás son sus ingredientes
const F_PLATO = [['licuado', /licuado|batido|smoothie|\bjugo\b|\bwhey\b|\bshake\b|proteina en polvo|\bscoops?\b|caseina/], ['sandwich', /sandwich|sanduich|emparedado|\bwraps?\b/], ['sopa', /\bsopa|\bcaldo|chairo|\blawa\b|\bcrema de/], ['taco', /\btacos?\b|burrito|fajita/], ['waffle', /waffle|wafle|panqueque|pancake/]];
const grupos = (t, G) => new Set(G.filter(([, re]) => re.test(t)).map(([k]) => k));
// etiquetas de una comida (sin cápsulas, café, té ni condimentos) y de una foto
const IGNORAR_LINEA = /^\s*[\d/.,]*\s*(?:tazas?|vasos?)?\s*(?:de\s+)?(?:te|mate|cafe|infusion|agua|flor de jamaica)\b/, CONDIMENTO = /aceite|vinagre|estevia|canela|\bsal\b|limon/;
const ESPECIFICAS = ['papaya', 'pina', 'melon', 'manzana', 'platano', 'frutilla', 'naranja', 'sandia', 'kiwi', 'mango', 'uva', 'durazno'];
// «papaya ó 2 rodajas de piña», «pollo/trucha», «quinua o arroz» → las opciones por separado
const opcionesDe = t => t.split(/\s+(?:o|(?<![\d½¼¾]\s+)u)\s+(?:u\s+)?|(?<=[a-z)])\s*\/\s*(?:o\s+)?(?=[a-z\d])/).map(x => x.trim()).filter(Boolean);
const ENVASE = ['licuado', 'sopa', 'taco', 'waffle', 'sandwich', 'galleta', 'pan', 'yogur', 'leche', 'gelatina'];
// devuelve [[tags opción 1], [tags opción 2], …] solo si de verdad son comidas distintas («sopa de pollo/verduras» es UNA sopa)
function alternativas(t, hayProt) {
  const O = []; let a = null, ult = null;
  for (const o of opcionesDe(t)) { const T = tagsLinea(o), m = T.find(g => esProt(g)) || T.find(g => ENVASE.includes(g)) || T.find(g => esCarb(g)) || T.find(g => SEGUNDA.includes(g) || g === 'ensalada' || g === 'brocoli');
    if (!m) { if (!O.length) return []; continue; }
    if (hayProt && !esProt(m) && !esCarb(m) && !ENVASE.slice(0, 5).includes(m)) { if (!O.length) return []; continue; }
    if (!a) a = m; else if (ENVASE.includes(ult) && !ENVASE.includes(m) && !/^(?:\d|una?\b|medi[ao]\b)/.test(o)) continue;
    ult = m; if (!O.some(x => x.m === m)) O.push({ m, T }); }
  return O.length > 1 ? O.slice(0, 3) : [];
}
// lee UNA línea («150 gr de papaya ó 2 rodajas de piña») → qué comida es
function tagsLinea(t) { const T = [];
  const uno = opcionesDe(t)[0];
  const pl = F_PLATO.find(([, re]) => re.test(uno)); if (pl) { T.push(pl[0]); if (pl[0] === 'licuado' && /verde|espinaca|pepino|apio|kale/.test(t)) T.push('verde'); return T; }
  const limpio = x => x.split(/\s*\+\s*/).filter(p => !CONDIMENTO.test(p)).join(' + ').replace(/(galletas?|pan|tortillas?)\s+de\s+(avena|quinua|arroz)/g, '$1');
  const t1 = limpio(uno), tf = limpio(t);
  for (const G of [F_PROT, F_CARB, F_OTRO]) for (const [g, re] of G) if (re.test(ESPECIFICAS.includes(g) ? tf : t1)) T.push(g);
  return T; }
function tagsComida(cm) { const T = new Set(), primero = new Set(); let supl = 0, infus = 0;
  cm.items.forEach((i, k) => { const t = nrmF(i.texto || i.n || ''); if (!t) return;
    if ((SUPL_RE.test(t) || /bcaa|glutamina/.test(t)) && !/\b(?:huevos?|pollo|arroz|whey|licuado)\b/.test(t)) { supl++; return; }
    if (IGNORAR_LINEA.test(t)) { infus++; return; }
    for (const g of tagsLinea(t)) { T.add(g); if (k === 0) primero.add(g); } });
  if (!T.size) { if (supl) T.add('capsula'); else if (infus) T.add('infusion'); }
  return { T, primero }; }
const tagsTexto = t => { t = nrmF(t); return new Set(/^(capsula|infusion)$/.test(t) ? [t] : tagsLinea(t)); };
const esProt = g => F_PROT.some(([k]) => k === g), esCarb = g => F_CARB.some(([k]) => k === g);
// puntaje exacto: la foto NO puede tener nada que la comida no tenga (salvo un poco de verdura o palta)
function puntajeExacto(P, M) {
  if (!P.size) return -1; let sc = 0;
  for (const g of P) { if (M.T.has(g)) sc += esProt(g) ? 3 : esCarb(g) ? 2 : 1.5; else if (g === 'ensalada') sc -= 1; else if (g === 'palta') sc -= 0.5; else return -1; if (M.primero.has(g)) sc += 1.5; if (M.T.has(g)) sc -= 0.01 * [...M.T].indexOf(g); }
  const mp = [...M.T].filter(esProt); if (mp.length && ![...P].some(g => esProt(g) && M.T.has(g))) return -1;
  for (const g of M.T) if (esCarb(g) && !P.has(g)) sc -= 1;
  return sc;
}
function puntajeFoto(titulo, t) { return puntajeExacto(tagsTexto(titulo), { T: tagsTexto(t), primero: new Set() }); }
function fotoPropia(M, usados) {
  let mejor = null, ms = 0;
  for (const d of fotosPropias()) { let sc = puntajeExacto(tagsTexto(d.titulo), M); if (sc < 1.4) continue; sc += 0.5; if (usados?.has(d.id)) sc -= 0.5; if (sc > ms) { ms = sc; mejor = d; } }
  if (mejor && !usados?.soloVer) usados?.add(mejor.id);
  return mejor ? { u: mejor.img, cr: '', fuente: 'tuya', nom: mejor.titulo, sc: ms, tags: tagsTexto(mejor.titulo) } : null;
}
const tituloDeArchivo = n => { const t = String(n).replace(/\.[^.]+$/, '').replace(/[_\-]+/g, ' ').replace(/\b(img|image|imagen|foto|photo|whatsapp|wa\d+|dsc|pxl|screenshot|captura)\b/gi, ' ').replace(/\b\d[\d.: ]*\b/g, ' ').replace(/\(\s*\)/g, '').replace(/\s+/g, ' ').trim(); return /[a-zñáéíóú]{3}/i.test(t) ? t.charAt(0).toUpperCase() + t.slice(1) : ''; };
async function achicarFoto(file, lado = 520) {
  const im = await createImageBitmap(file), L = Math.min(im.width, im.height), cv = document.createElement('canvas'); cv.width = cv.height = lado;
  cv.getContext('2d').drawImage(im, (im.width - L) / 2, (im.height - L) / 2, L, L, 0, 0, lado, lado); return cv.toDataURL('image/jpeg', 0.88);
}
function verFotosComida(volver) {
  const l = fotosPropias().sort((a, b) => (a.titulo || '').localeCompare(b.titulo || '', 'es'));
  const m = modal(`<div class="row" style="margin-bottom:8px"><h3 style="margin:0 auto 0 0">📸 Mis fotos de comidas (${l.length})</h3>${volver ? '<button id="fc-volver">← Volver a la hoja</button>' : '<button data-cerrar>Cerrar</button>'}</div>
    <p class="small mut" style="margin-top:0">Sube <b>todas tus fotos de una vez</b>: el nombre del archivo es el nombre de la comida (ej. «trucha con ensalada.jpg», «licuado verde 1 vaso.jpg»). Al armar la dieta, Pacman elige solo la foto que coincide con la carne y el acompañamiento de cada comida; si ninguna coincide, usa una de las fotos profesionales de Pacman.</p>
    <label class="btn pri" style="display:inline-block;cursor:pointer;margin-bottom:10px">➕ Subir fotos<input type="file" id="fc-sub" accept="image/*" multiple hidden></label>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px">${l.map(d => `<div class="card" style="margin:0;padding:8px;text-align:center"><img src="${d.img}" alt="" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:50%"><div class="small" style="margin:6px 0;font-weight:700">${esc(d.titulo)}</div><button class="mini" data-fcn="${esc(d.id)}">🏷</button> <button class="mini del" data-fcx="${esc(d.id)}">✕</button></div>`).join('') || '<p class="mut">Todavía no tienes fotos.</p>'}</div><p class="small mut" style="margin:12px 0 0">Algunas fotos de Pacman vienen de Wikimedia Commons. <a href="platos/CREDITOS.txt" target="_blank">Ver créditos</a></p>`, true);
  m.querySelector('#fc-volver')?.addEventListener('click', volver);
  m.querySelector('#fc-sub').onchange = async e => { const fs = [...e.target.files]; let n = 0; toast(`📸 Guardando ${fs.length} foto(s)…`, 20000);
    for (const f of fs) { let nom = tituloDeArchivo(f.name); if (!nom) nom = (await pedir(`¿Qué comida es esta foto? (${f.name})`, ''))?.trim(); if (!nom) continue;
      try { const ya = fotosPropias().find(d => C.norm(d.titulo) === C.norm(nom)); await put('documentos', { id: ya?.id || 'fc' + nid(), tipo: 'fotocomida', titulo: nom, img: await achicarFoto(f), fecha: C.hoy() }); n++; } catch (err) { toast('No pude leer ' + f.name); } }
    toast(`📸 ${n} foto(s) guardadas con su nombre. Pacman las usa solas cuando la comida coincide.`, 5000); verFotosComida(volver); };
  m.onclick = async e => { const x = e.target.closest('[data-fcx]'), r = e.target.closest('[data-fcn]');
    if (x) { await del('documentos', x.dataset.fcx); verFotosComida(volver); }
    if (r) { const d = S.documentos[r.dataset.fcn], n = await pedir('Nombre de la comida:', d.titulo); if (n?.trim()) { await put('documentos', { ...d, titulo: n.trim() }); verFotosComida(volver); } } };
}
// imagen profesional (modelo Elegante: verde y dorado, como tu ejemplo)
async function imagenHoja(texto, cid) { const i = leerHoja(texto); i.macros = verCalDef(); return imagenElegante(i, cid); }
// cualquier dieta del editor → modelo Elegante (el de Silvia)
function infoDeDieta(d) {
  const notas = String(d.notas || '').split('\n').map(x => x.replace(/^nota:\s*/i, '').trim()).filter(Boolean);
  const libre = notas.find(n => /domingo|libre/i.test(n)) || '';
  const bloques = (d.dias || []).filter(x => x.comidas?.some(c => c.items.length)).map(x => { const comidas = x.comidas.filter(c => c.items.length).map((c, i) => ({ ...c, num: c.num || (/entreno/i.test(c.nombre) ? undefined : i + 1 - x.comidas.slice(0, i).filter(cc => /entreno/i.test(cc.nombre)).length) }));
    const nombre = x.nombre || 'Lunes a sábado', pm = nombre.match(/^([^()]+?)\s*\((.+)\)\s*$/);
    return { nombre, titulo: pm ? pm[1] : nombre, sub: pm ? pm[2] : '', comidas, tot: C.sumar(comidas.flatMap(c => c.items).map(nutItem)), nComidas: comidas.length }; });
  const cl = S.clientes[d.cid], objC = cl?.objetivo && C.OBJETIVOS?.[cl.objetivo] ? C.OBJETIVOS[cl.objetivo][0] : '';
  return { macros: !!d.vercal, nombre: cl?.nombre || '', inicio: fmtF(d.fecha || C.hoy()), objetivo: d.objHoja || objC || '', duracion: d.duracionHoja || '', libre, notas: notas.filter(n => n !== libre), bloques, principal: bloques[0] };
}
// ✔ revisión de la dieta antes de mandarla: fotos exactas y alimentos sin calorías
function htmlRevision() {
  const r = window.REVISION; if (!r) return '';
  const sin = r.fotos.filter(x => !x.f), ok = r.fotos.length - sin.length;
  const sug = [...new Set(sin.map(x => x.tags.filter(g => g !== 'fruta').join(' con ').replace(/ con ([^ ]+)$/, ' y $1')).filter(Boolean))];
  return `<div class="card" style="margin:0 0 10px;padding:10px 12px;border-left:5px solid ${sin.length || r.faltan.length ? '#f08c00' : '#2b8a3e'};font-size:14px"><b>✔ Revisé la dieta antes de mostrártela</b><br>
    ${r.perdidas ? (r.perdidas.length ? `<b style="color:#c92a2a">🛑 Antes de enviar, mira estas líneas: no quedaron igual que en tu original: ${r.perdidas.slice(0, 6).map(x => `«${esc(x)}»`).join(' · ')}</b><br>` : '✅ Comparé con tu original: todas las líneas están completas, con sus «ó»<br>') : ''}
    ${ok ? `✅ ${ok} comida${ok > 1 ? 's' : ''} con foto de lo que escribiste (${r.fotos.filter(x => x.f).map(x => `${esc(x.c)}: ${esc(x.f.nom || '')}${x.f.fuente === 'tuya' ? ' (tu foto)' : ''}`).join(' · ')})<br>` : ''}
    ${sin.length ? `🍽 ${sin.length} con un plato neutro porque no tengo foto de eso (${sin.map(x => esc(x.c)).join(', ')}). Sube en «📸 Mis fotos de comidas» una foto llamada: ${sug.map(x => `<b>«${esc(x)}»</b>`).join(', ')}<br>` : ''}
    ${r.faltan.length ? `⚠️ Sin calorías: ${r.faltan.slice(0, 6).map(esc).join(' · ')}` : '✅ Todas las líneas tienen sus calorías'}</div>`;
}
async function imagenElegante(info, cid) {
  const cli = S.clientes[cid];
  if (!info.bloques.some(b => b.comidas.some(cm => cm.items.length))) throw new Error('La hoja todavía no tiene comidas con alimentos: escribe o dicta la dieta antes de enviarla.');
  sacarRecetas(info);
  if (iaLista()) { try { toast('🤖 Calculando calorías con la IA de Google…', 9000); const n = await Promise.race([iaNutHoja(info), new Promise(r => setTimeout(() => r(-1), 25000))]); if (n) info.bloques.forEach(b => { b.tot = C.sumar(b.comidas.flatMap(c => c.items).map(nutItem)); }); } catch (e) {} }
  info.bloques.forEach(b => devolverO(b.comidas));
  const rev = { fotos: [], faltan: [], perdidas: info.perdidas || null };
  info.bloques.forEach(b => { const usados = new Set(), mias = new Set(); b.comidas.forEach(cm => { if (/entreno/i.test(cm.nombre) && !cm.num) return; cm.foto = elegirFoto(cm, mias, usados); cm.tags = [...tagsComida(cm).T];
    rev.fotos.push({ b: b.titulo, c: cm.nombre, f: cm.foto, tags: [...tagsComida(cm).T] });
    for (const it of cm.items) { const n = nutItem(it); if (n.src === 'falta' && !SUPL_RE.test(it.texto || '')) rev.faltan.push(it.texto || it.n); } }); });
  window.REVISION = rev;
  const r = $('#render'); r.innerHTML = `<style>${window.DISENOS ? DISENOS.CSS : ''}</style>` + DISENOS.hojaElegante(info, { cliente: cli?.nombre || info.nombre, prof: cfg(), sexo: cli?.sexo });
  try { await Promise.all(['500 16px "Barlow Condensed"', '600 16px "Barlow Condensed"', '700 16px "Barlow Condensed"', 'italic 800 16px Montserrat', 'italic 900 16px Montserrat'].map(f => document.fonts.load(f))); } catch (e) {}
  await Promise.all([...r.querySelectorAll('img')].map(im => im.complete ? 0 : new Promise(ok => { im.onload = im.onerror = ok; })));
  const el = r.querySelector('.el-pg'); const cv = await aCanvas(el, 2); r.innerHTML = ''; return cv;
}
let HJ = null; // hoja abierta
function abrirHoja(opts = {}) {
  const d0 = opts.id ? S.dietas[opts.id] : null;
  if (!d0 && !opts.texto && !opts.tipo) { const q = modal(`<h3>📝 Nueva hoja de dieta</h3><p class="mut small" style="margin-top:0">Elige cómo empezar; viene lista con tu formato para que solo pongas los alimentos.</p><div style="display:grid;gap:8px">
      <button class="big" data-ht="semana" style="text-align:left">📅 Semana igual<br><span class="small mut" style="font-weight:400">Lunes a sábado con 5 comidas, domingo libre y tus notas.</span></button>
      <button class="big" data-ht="carga" style="text-align:left">🔄 Descarga y carga<br><span class="small mut" style="font-weight:400">Lunes a jueves (Descarga) · Viernes desde medio día · Sábado, como la de Silvia.</span></button>
      <button class="big" data-ht="blanco" style="text-align:left">✍️ Solo el encabezado<br><span class="small mut" style="font-weight:400">Pones tú las comidas con los botones o dictando.</span></button></div><div class="row" style="margin-top:10px"><button data-cerrar>Cancelar</button></div>`);
    q.onclick = e => { const b = e.target.closest('[data-ht]'); if (b) { cerrar(); abrirHoja({ ...opts, tipo: b.dataset.ht }); } }; return; }
  HJ = { id: d0?.id || null, cid: d0?.cid ?? opts.cid ?? '', texto: opts.texto || d0?.hoja || plantillaHoja(S.clientes[opts.cid], C.hoy(), opts.tipo) };
  if (!d0 && !opts.reabrir && opts.texto && opts.cid) HJ.texto = renombrarHoja(HJ.texto, S.clientes[opts.cid]);
  const cls = clientesActivos().sort(porNombre);
  const m = modal(`<div class="row" style="margin-bottom:6px"><h3 style="margin:0 auto 0 0">📝 Hoja de dieta</h3><button id="hj-cerrar">Cerrar</button></div>
    <div class="row" style="gap:8px;margin-bottom:8px"><select id="hj-cli" style="flex:1 1 220px"><option value="">— Elige la clienta —</option>${cls.map(c => `<option value="${esc(c.id)}" ${c.id === HJ.cid ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('')}</select></div>
    <div id="hj-meta"></div>
    <p class="small mut" style="margin:6px 0">Escribe como en tu Word: «Lunes a jueves (Descarga)», «COMIDA 1: Desayuno», «- 2 unidades de huevo duro»… Pacman suma solo.</p>
    <div id="hj-dp" class="card hide" style="margin:6px 0;padding:10px 12px;border-left:5px solid #d9480f"><b>🎤 Dicta como hablas</b><p class="small mut" style="margin:2px 0 6px">Ej.: «Lunes a jueves. Comida uno desayuno dos unidades de huevo duro, cincuenta gramos de papaya. Después de entrenar un scoop de proteína con agua…»</p><textarea id="hd-t" rows="3" style="width:100%"></textarea><div class="row" style="margin:6px 0"><button class="pri" id="hd-mic">🎤 Dictar</button><button class="pri" id="hd-ok" style="background:#0b5d63;border-color:#0b5d63">✅ Poner en la hoja</button></div><pre id="hd-v" style="background:#f8f9fa;border-radius:8px;padding:8px;white-space:pre-wrap;max-height:26vh;overflow:auto;font-size:13px;margin:0">…</pre></div>
    <div class="row" id="hj-bar" style="gap:6px;margin:4px 0 6px">${[['Desayuno', '☕'], ['Media mañana', '🍎'], ['Almuerzo', '🍽'], ['Media tarde', '🥤'], ['Cena', '🌙'], ['Antes de dormir', '😴']].map(([n, e]) => `<button class="mini" data-hc="${n}">${e} ${n}</button>`).join('')}<button class="mini" data-hx="post">💪 Después de entrenar</button><button class="mini" data-hx="dias">📅 Días</button><button class="mini" data-hx="item">➕ Alimento</button></div>
    <textarea id="hj-txt" rows="18" style="width:100%;font:15px/1.5 Consolas,monospace;white-space:pre"></textarea>
    <div id="hj-estado" class="small" style="margin-top:6px;color:#7048e8;font-weight:600"></div><div id="hj-falta"></div>
    <div class="row" style="gap:8px;margin-top:10px">
      <button id="hj-dictar">🎤 Dictar</button><button id="hj-calc">🔄 Calcular totales</button><button class="pri" id="hj-ajustar" style="background:#f08c00;border-color:#f08c00">⚖️ Ajustar a su meta</button>
    </div>
    <div class="row" style="gap:8px;margin-top:8px">
      <button class="pri" id="hj-guardar">💾 Guardar</button><button id="hj-word">📄 Word</button><button id="hj-img">🖼 Ver imagen</button><button class="pri" id="hj-wa" style="background:#25a35a;border-color:#25a35a">📤 Enviar por WhatsApp</button><button id="hj-modelo">⭐ Guardar como modelo</button><button id="hj-supl" style="background:#7048e8;border-color:#7048e8;color:#fff">💊 Sugerir suplementos</button><button id="hj-fotos">📸 Mis fotos de comidas</button>
    </div>`, true);
  const ta = m.querySelector('#hj-txt'); ta.value = HJ.texto;
  const pintar = () => {
    HJ.texto = ta.value; const info = leerHoja(ta.value), meta = metaClienta(HJ.cid), b0 = info.principal;
    const dif = (a, b, u = 'g') => { if (a == null || b == null) return ''; const d = Math.round(a - b); return `<span style="color:${Math.abs(d) <= (u === 'kcal' ? 60 : 8) ? '#2b8a3e' : d > 0 ? '#c92a2a' : '#1971c2'};font-weight:800">${d > 0 ? '+' : ''}${d} ${u}</span>`; };
    const fila = (b, prin) => `<tr${prin ? ' style="background:#fff9db"' : ''}><td><b>${esc(b.nombre || 'Lunes a sábado')}</b>${prin ? ' <span class="small mut">(referencia)</span>' : ''}</td><td class="q">${fmt(b.tot.p, 0)} g</td><td class="q">${fmt(b.tot.ch, 0)} g</td><td class="q">${fmt(b.tot.f, 0)} g</td><td class="q"><b>${fmt(b.tot.kcal, 0)}</b></td></tr>`;
    m.querySelector('#hj-meta').innerHTML = `<div class="card" style="padding:12px 14px;margin:0;border-left:5px solid #0b5d63">
      ${meta ? `<div style="display:flex;flex-wrap:wrap;gap:6px 16px;font-size:14px;margin-bottom:8px"><span>🔥 Metabolismo basal: <b>${fmt(meta.bmr, 0)} kcal</b></span><span>🏃 Actividad: <b>${esc(meta.act)}</b> (×${meta.factor})</span><span>🎯 Objetivo: <b>${esc(meta.obj)}</b>${meta.ajuste ? ` (${meta.ajuste > 0 ? '+' : ''}${meta.ajuste}%)` : ''}</span><span class="mut">Evaluación del ${esc(fmtF(meta.fecha))}</span></div>
      ${b0 ? (() => { const dk = b0.tot.kcal - meta.kcal, dp = b0.tot.p - meta.p, dg = b0.tot.f - meta.f; const okK = Math.abs(dk) <= meta.kcal * 0.05, okP = Math.abs(dp) <= 10, okG = Math.abs(dg) <= 8;
        const t = (ok, bien, d, u, nom) => ok ? `✅ ${nom} bien` : `⚠️ <b>${d < 0 ? 'Te faltan' : 'Sobran'} ${fmt(Math.abs(d), 0)} ${u} de ${nom.toLowerCase()}</b>`;
        return `<div style="font-size:15px;margin:0 0 8px;padding:8px 10px;border-radius:10px;background:${okK && okP && okG ? '#ebfbee' : '#fff4e6'}">${[t(okK, 0, dk, 'kcal', 'Calorías'), t(okP, 0, dp, 'g', 'Proteína'), t(okG, 0, dg, 'g', 'Grasa')].join(' · ')}${okK && okP && okG ? ' — ¡lista para enviar!' : ' — toca <b>⚖️ Ajustar a su meta</b>'}</div>`; })() : ''}
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;text-align:center;margin-bottom:8px">${[['Calorías', meta.kcal, b0?.tot.kcal, 'kcal'], ['Proteína', meta.p, b0?.tot.p, 'g'], ['Carbohidratos', meta.ch, b0?.tot.ch, 'g'], ['Grasa', meta.f, b0?.tot.f, 'g']].map(([l, a, b, u]) => `<div style="background:#f1f8f8;border-radius:10px;padding:6px 4px"><small class="mut">${l}</small><br>Meta <b>${fmt(a, 0)}</b> ${u === 'kcal' ? '' : 'g'}<br>Dieta <b>${b != null ? fmt(b, 0) : '—'}</b><br>${b != null ? dif(b, a, u) : ''}</div>`).join('')}</div>`
        : `<p style="margin:0 0 8px">${HJ.cid ? '⚠️ Esta clienta no tiene evaluación con peso: evalúala para ver su meta de calorías.' : 'Elige la clienta para ver cuánto necesita (metabolismo, actividad y objetivo).'}</p>`}
      ${info.bloques.length ? `<table style="width:100%;font-size:14px"><tr><th style="text-align:left">Días</th><th class="q">Prot</th><th class="q">CH</th><th class="q">Grasa</th><th class="q">Kcal</th></tr>${info.bloques.filter(b => b.comidas.length).map(b => fila(b, b === b0)).join('')}</table>` : ''}</div>`;
    const todos = info.bloques.flatMap(b => b.comidas.flatMap(c => c.items)), fu = todos.map(nutItem);
    const nIA = fu.filter(x => x.src === 'ia').length, nB = fu.filter(x => x.src === 'base').length;
    m.querySelector('#hj-meta').insertAdjacentHTML('beforeend', todos.length ? `<details style="margin-top:6px"><summary class="small" style="cursor:pointer">${nIA ? `🤖 ${nIA} líneas calculadas con la IA de Google` : ''}${nIA && nB ? ' · ' : ''}${nB ? `📚 ${nB} con tu base` : ''} — ver detalle</summary><table style="width:100%;font-size:12.5px;margin-top:4px">${todos.map((it, k) => `<tr><td>${fu[k].ens ? (fu[k].ens === 'cruda' ? '🥗' : '🥕') : { ia: '🤖', base: '📚', regla: '✔️', falta: '⚠️' }[fu[k].src]} ${esc(it.texto)}${fu[k].ens ? ` <span class="mut">(ensalada ${fu[k].ens})</span>` : ''}</td><td class="q">${fmt(fu[k].p, 0)}P · ${fmt(fu[k].ch, 0)}CH · ${fmt(fu[k].f, 0)}G</td><td class="q"><b>${fmt(fu[k].kcal, 0)}</b></td></tr>`).join('')}</table></details>` : '');
    const falta = todos.filter((it, k) => fu[k].src === 'falta').map(it => it.texto);
    m.querySelector('#hj-falta').innerHTML = falta.length ? `<div class="aviso" style="margin-top:8px">No encontré en tu base (no suman todavía): ${falta.slice(0, 12).map(x => `<button class="mini" data-hjf="${esc(x)}">➕ ${esc(x.slice(0, 40))}</button>`).join(' ')}</div>` : '';
  };
  const pintarD = debounce(pintar, 500); ta.addEventListener('input', pintarD); pintar();
  const conIA = async (aviso) => { if (!iaLista()) { if (aviso) toast('Conecta la IA de Google (Ajustes) para cálculos más exactos', 5000); return; } try { m.querySelector('#hj-estado').textContent = '🤖 La IA de Google está calculando cada línea…'; const n = await iaNutHoja(leerHoja(ta.value)); m.querySelector('#hj-estado').textContent = n ? `🤖 Listo: ${n} línea(s) calculadas con la IA` : ''; pintar(); } catch (e) { m.querySelector('#hj-estado').textContent = '⚠️ ' + (e.message || e); } };
  conIA(false);
  m.querySelector('#hj-cli').onchange = e => { HJ.cid = e.target.value; ta.value = renombrarHoja(ta.value, S.clientes[HJ.cid]); pintar(); };
  m.querySelector('#hj-falta').onclick = e => { const b = e.target.closest('[data-hjf]'); if (!b) return; const h = { ...HJ, texto: ta.value }; agregarFaltante(b.dataset.hjf, () => abrirHoja({ ...h, reabrir: 1 }), () => abrirHoja({ ...h, reabrir: 1 })); };
  // botones: insertan en la línea donde estás, con el número de comida que sigue
  const posIns = () => { let p = ta.selectionStart ?? ta.value.length; const lim = ta.value.search(/^Domingo|^Nota:/im); if (lim > 0 && p >= lim) p = lim - 1; return p; };
  const insertar = txt => { const p = posIns(), fin = ta.value.indexOf('\n', p), at = fin < 0 ? ta.value.length : fin; ta.value = ta.value.slice(0, at) + '\n' + txt + ta.value.slice(at); const c = at + 1 + txt.length; ta.focus(); ta.setSelectionRange(c, c); pintarD(); autoG(); };
  const sigNum = () => { const antes = ta.value.slice(0, posIns()).split('\n'); let n = 0; for (let i = antes.length - 1; i >= 0; i--) { const t = limpiaLineaHoja(antes[i]); const m2 = t.match(/^comida\s*(\d+)/i); if (m2) { n = +m2[1]; break; } if (DIA_RE.test(t)) break; } return n + 1; };
  m.querySelector('#hj-bar').onclick = async e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.hc) return insertar(`COMIDA ${sigNum()}: ${b.dataset.hc}\n-\t`);
    if (b.dataset.hx === 'post') return insertar('Después de Entrenar:\n-\t');
    if (b.dataset.hx === 'item') return insertar('-\t');
    const n = await pedir('¿Qué días? (ej. Lunes a jueves (Descarga), Viernes desde medio día, Sábado)', 'Sábado'); if (n?.trim()) insertar('\n' + n.trim() + '\nCOMIDA 1: Desayuno\n-\t'); };
  m.querySelector('#hj-dictar').onclick = () => { const p = m.querySelector('#hj-dp'); p.classList.toggle('hide'); if (!p.classList.contains('hide')) p.querySelector('#hd-t').focus(); };
  { const p = m.querySelector('#hj-dp'), qt = p.querySelector('#hd-t'), ver = () => { p.querySelector('#hd-v').textContent = dictadoAHoja(qt.value) || '…'; };
    qt.addEventListener('input', ver); p.querySelector('#hd-mic').onclick = e => dictar(e.target, qt, ver);
    p.querySelector('#hd-ok').onclick = () => { const r = dictadoAHoja(qt.value); if (!r) return; const vacia = !/^-\t\S/m.test(ta.value);
      if (vacia) { const k = ta.value.search(/^(Lunes|Martes|Mi[eé]rcoles|Jueves|Viernes|S[aá]bado)/im), n = ta.value.search(/domingo/i.test(r) ? /^Nota:/im : /^Domingo|^Nota:/im); ta.value = k >= 0 ? ta.value.slice(0, k) + r.trim() + '\n\n' + (n > k ? ta.value.slice(n) : '') : ta.value + '\n' + r; } else insertar(r);
      qt.value = ''; ver(); p.classList.add('hide'); pintar(); autoG(); conIA(false); toast('🎤 Listo: revisa y ajusta', 4000); }; }
  m.querySelector('#hj-calc').onclick = async () => { await conIA(true); ta.value = ponerTotales(ta.value); pintar(); toast('✅ Totales puestos en cada bloque'); };
  m.querySelector('#hj-ajustar').onclick = () => { const meta = metaClienta(HJ.cid); if (!meta) return toast('Elige una clienta con evaluación (peso) para ajustar', 5000); const r = ajustarHoja(ta.value, meta); if (!r.ok) return toast('Primero escribe las comidas'); ta.value = r.texto; pintar(); toast(`⚖️ Ajustado: proteína ×${fmt(r.fP, 2)} · resto ×${fmt(r.fO, 2)}. Revisa y guarda.`, 6000); };
  const guardar = async (modelo) => {
    ta.value = ponerTotales(ta.value); HJ.texto = ta.value; const info = leerHoja(ta.value), x = infoHojaParaDieta(info);
    const d = { ...(HJ.id && !modelo ? S.dietas[HJ.id] : {}), id: HJ.id && !modelo ? HJ.id : nid(), cid: modelo ? '' : HJ.cid, titulo: (modelo ? '⭐ ' : '') + (info.dieta || 'Dieta') + ' ' + fmtF(C.hoy()) + (info.objetivo ? ' · ' + info.objetivo : ''), fecha: C.hoy(), hoja: ta.value, ...x, talCual: 1, modelo: 'elegante', kcalHoja: Math.round(info.principal?.tot.kcal || 0), objHoja: info.objetivo, durSem: durSemDe(info.duracion) || undefined, duracionHoja: info.duracion || undefined, mod: new Date().toISOString() };
    await put('dietas', d); if (!modelo) HJ.id = d.id; return d;
  };
  const autoG = debounce(async () => { if (!HJ.cid || !document.body.contains(ta)) return; try { await guardar(); const e = m.querySelector('#hj-estado'); if (e && !/IA/.test(e.textContent)) e.textContent = '💾 Guardado solo · ' + new Date().toLocaleTimeString('es-BO', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); } catch (e) {} }, 4000);
  ta.addEventListener('input', autoG);
  m.querySelector('#hj-guardar').onclick = async () => { if (!HJ.cid) return toast('Elige la clienta (o guárdala como modelo ⭐)'); await guardar(); toast('💾 Dieta guardada'); };
  m.querySelector('#hj-modelo').onclick = async () => { await guardar(true); toast('⭐ Guardada como modelo: te la sugeriré para clientas con calorías parecidas', 6000); };
  const nombreArch = () => { const info = leerHoja(ta.value); return `Dieta ${S.clientes[HJ.cid]?.nombre || info.nombre || ''} ${C.hoy()}`.trim(); };
  m.querySelector('#hj-word').onclick = async () => { try { toast('Preparando el Word…'); const b = await wordHoja(ta.value); if (HJ.cid) return enviarArchivo(S.clientes[HJ.cid], b, nombreArch() + '.docx', `Hola ${separarNombre(S.clientes[HJ.cid])[0]}, aquí tienes tu dieta 🥗`); descargar(b, nombreArch() + '.docx'); } catch (e) { toast('No se pudo crear el Word: ' + (e.message || e), 6000); } };
  m.querySelector('#hj-img').onclick = async () => { toast('Armando la imagen con sus fotos…', 9000); let cv; try { cv = await imagenHoja(ta.value, HJ.cid); } catch (e) { return toast(e.message, 7000); } const u = cv.toDataURL('image/jpeg', 0.9); const h = { id: HJ.id, cid: HJ.cid, texto: ta.value, reabrir: 1 }, nm = nombreArch(); const v = modal(`<div class="row" style="margin-bottom:8px"><button id="vh-v">← Volver a la hoja</button><h3 style="margin:0 auto 0 8px">🖼 Vista de la dieta</h3><button id="vh-g">⬇ Guardar</button></div>${htmlRevision()}<img src="${u}" alt="" style="width:100%;border-radius:8px">`, true); v.querySelector('#vh-g').onclick = async () => descargar(await (await fetch(u)).blob(), nm + '.jpg'); v.querySelector('#vh-v').onclick = () => abrirHoja(h); };
  m.querySelector('#hj-wa').onclick = async () => { if (!HJ.cid) return toast('Elige la clienta'); const c = S.clientes[HJ.cid]; await guardar(); elegirEnvio(c, '📤 Enviar dieta', () => imagenHoja(ta.value, HJ.cid), `Hola ${separarNombre(c)[0]}, aquí tienes tu dieta 🥗`, nombreArch()); };
  m.querySelector('#hj-cerrar').onclick = () => cerrar();
  m.querySelector('#hj-fotos').onclick = () => { const h = { id: HJ.id, cid: HJ.cid, texto: ta.value, reabrir: 1 }; verFotosComida(() => abrirHoja(h)); };
  m.querySelector('#hj-supl').onclick = () => { if (!HJ.cid) return toast('Elige la clienta'); const h = { id: HJ.id, cid: HJ.cid, texto: ta.value, reabrir: 1 }, nuevos = [];
    sugerirSuplementos(HJ.cid, ta.value, (linea, seguir) => { if (seguir) { nuevos.push(linea); return; }
      if (nuevos.length) { const t = h.texto; h.texto = /\nNota:/i.test(t) ? t.replace(/(\nNota:[^\n]*)/i, `$1\nSuplementos: ${nuevos.join('; ')}.`) : t + `\nNota:\nSuplementos: ${nuevos.join('; ')}.`; }
      abrirHoja(h); }); };
}
// cambia nombre y fecha de inicio al usar una dieta para otra clienta
function renombrarHoja(texto, c, fecha) {
  let t = String(texto || '');
  if (c) t = /NOMBRE:/i.test(t) ? t.replace(/(NOMBRE:\s*)(.+?)(\s{2,}INICIO:|\s+INICIO:|$)/im, (m0, a, b, z) => a + c.nombre + (z || '')) : `NOMBRE: ${c.nombre}          INICIO: ${fmtF(fecha || C.hoy())}\n` + t;
  t = t.replace(/(INICIO:\s*)[\d/.-]+/i, '$1' + fmtF(fecha || C.hoy()));
  return t;
}
// dietas sugeridas según la meta de la clienta (modelos y dietas guardadas con calorías parecidas)
function sugerenciasHoja(cid) {
  const meta = metaClienta(cid); if (!meta) return [];
  return Object.values(S.dietas).filter(d => d.hoja && d.kcalHoja && d.cid !== cid).map(d => ({ d, dif: Math.abs(d.kcalHoja - meta.kcal) / meta.kcal })).filter(x => x.dif <= 0.15).sort((a, b) => (b.d.cid ? 0 : 1) - (a.d.cid ? 0 : 1) || a.dif - b.dif).slice(0, 4).map(x => x.d);
}
function pintarSugerencias(cid, box) {
  if (!box) return; const meta = metaClienta(cid), l = sugerenciasHoja(cid);
  box.innerHTML = meta ? `<div class="card" style="margin-top:10px;border-left:5px solid #2b8a3e"><b>🥗 Dietas sugeridas</b> <span class="small mut">para ~${fmt(meta.kcal, 0)} kcal · ${esc(meta.obj)}</span>
    <div class="row" style="gap:8px;margin-top:8px">${l.map(d => `<button class="mini" data-hjusar="${esc(d.id)}" style="padding:8px 12px">📄 ${esc(d.titulo.replace(/^⭐\s*/, '⭐ '))}<br><span class="mut small">${fmt(d.kcalHoja, 0)} kcal${d.cid && S.clientes[d.cid] ? ' · de ' + esc(S.clientes[d.cid].nombre) : ''}</span></button>`).join('')}<button class="mini" data-hjnueva="1" style="padding:8px 12px">📝 Crear hoja nueva</button></div>${l.length ? '' : '<p class="small mut" style="margin:6px 0 0">Aún no tengo dietas guardadas con esas calorías. Las que guardes en «📝 Hoja de dieta» aparecerán aquí.</p>'}</div>` : '';
}
document.addEventListener('click', e => {
  const u = e.target.closest('[data-hjusar]'); if (u) { const d = S.dietas[u.dataset.hjusar], cid = ER?.cid || u.closest('[data-cid]')?.dataset.cid || ''; abrirHoja({ cid, texto: d.hoja }); return; }
  const n = e.target.closest('[data-hjnueva]'); if (n) abrirHoja({ cid: ER?.cid || '' });
});


/* ---- ⭐ Biblioteca de dietas modelo: cargar varios Word, editar, ajustar, renombrar y reenviar ---- */
function verMisModelos() {
  const ms = Object.values(S.dietas).filter(d => !d.cid && !d.borrado).sort((a, b) => (a.titulo || '').localeCompare(b.titulo || '', 'es', { numeric: true }));
  const m = modal(`<div class="row" style="margin-bottom:8px"><h3 style="margin:0 auto 0 0">⭐ Mis dietas modelo (${ms.length})</h3><button data-cerrar>Cerrar</button></div>
    <button class="pri big" id="mm-cargar" style="width:100%;background:#f08c00;border-color:#f08c00">📥 Cargar mis dietas modelo (puedes elegir varios Word a la vez)</button>
    <p class="small mut">Cada modelo se puede abrir, editar, ajustar a las calorías de una clienta y enviar. Al usarlo para una clienta, el nombre y la fecha cambian solos; tu modelo queda igual.</p>
    <div style="display:grid;gap:8px;max-height:60vh;overflow:auto">${ms.map(d => `<div class="card" style="margin:0;padding:10px 12px;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span style="flex:1 1 220px"><b>${esc(String(d.titulo || 'Dieta').replace(/^⭐\s*/, ''))}</b><br><span class="small mut">${d.kcalHoja ? fmt(d.kcalHoja, 0) + ' kcal' : d.dias?.[0] ? fmt(totDia(d.dias[0]).kcal, 0) + ' kcal' : ''}${d.objHoja ? ' · ' + esc(d.objHoja) : ''}</span></span>
      <button class="pri" data-mmu="${esc(d.id)}">👤 Usar para una clienta</button><button data-mme="${esc(d.id)}">✏️ Editar</button><button data-mmr="${esc(d.id)}">🏷 Nombre</button><button class="del" data-mmx="${esc(d.id)}">✕</button></div>`).join('') || '<p class="mut">Todavía no tienes modelos. Toca «📥 Cargar mis dietas modelo».</p>'}</div>`, true);
  m.querySelector('#mm-cargar').onclick = () => $('#dt-modfiles').click();
  m.onclick = async e => {
    const b = e.target.closest('[data-mmu],[data-mme],[data-mmr],[data-mmx]'); if (!b) return; const id = b.dataset.mmu || b.dataset.mme || b.dataset.mmr || b.dataset.mmx, d = S.dietas[id]; if (!d) return;
    if (b.dataset.mme) { cerrar(); return d.hoja ? abrirHoja({ id }) : abrirDieta(id); }
    if (b.dataset.mmx) { if (await confirmar('Eliminar modelo', `Se elimina «${d.titulo}» de Pacman. Tus archivos originales no se tocan.`)) { await del('dietas', id); cerrar(); verMisModelos(); } return; }
    if (b.dataset.mmr) { const n = await pedir('Nuevo nombre del modelo:', String(d.titulo || '').replace(/^⭐\s*/, '')); if (n?.trim()) { await put('dietas', { ...d, titulo: '⭐ ' + n.trim() }); cerrar(); verMisModelos(); } return; }
    // usar para una clienta: elegir, y se abre la hoja con su nombre, fecha de hoy y su meta para ajustar
    const cs = clientesActivos().sort(porNombre);
    cerrar(); const q = modal(`<h3>👤 ¿Para quién es «${esc(String(d.titulo).replace(/^⭐\s*/, ''))}»?</h3><select id="mm-c" style="width:100%">${cs.map(c => `<option value="${esc(c.id)}">${esc(c.nombre)}${metaClienta(c.id) ? ` · meta ${fmt(metaClienta(c.id).kcal, 0)} kcal` : ''}</option>`).join('')}</select>
      <label style="display:flex;gap:8px;align-items:center;margin-top:10px"><input type="checkbox" id="mm-aj" checked style="width:22px;height:22px"> Ajustar sola a sus calorías y proteína</label>
      <div class="row" style="margin-top:12px"><button class="pri big" id="mm-ok">Abrir su dieta</button><button data-cerrar>Cancelar</button></div>`);
    q.querySelector('#mm-ok').onclick = () => { const cid = q.querySelector('#mm-c').value, aj = q.querySelector('#mm-aj').checked; cerrar();
      let t = d.hoja || textoDeDieta(d); t = renombrarHoja(t, S.clientes[cid]); const meta = metaClienta(cid);
      if (aj && meta) { t = ajustarHoja(t, meta).texto; toast('⚖️ Ajustada a su meta. Revisa y envía.', 5000); } else if (aj) toast('Esa clienta no tiene evaluación con peso: la abrí sin ajustar', 6000);
      abrirHoja({ cid, texto: t, reabrir: 1 }); };
  };
}
// dietas viejas (sin hoja) se pasan a texto con tu formato
function textoDeDieta(d) {
  const L = [`NOMBRE:           INICIO: ${fmtF(C.hoy())}`, 'RÉGIMEN NUTRICIONAL', ''];
  for (const dia of d.dias || []) { L.push(dia.nombre || 'Lunes a sábado'); (dia.comidas || []).forEach((cm, i) => { L.push(`COMIDA ${i + 1}: ${cm.nombre}`); for (const it of cm.items) L.push('-\t' + (it.texto || `${cant(it)} de ${nomItem(it)}`)); }); L.push(''); }
  if (d.notas) L.push('Nota:', ...String(d.notas).split('\n'));
  return L.join('\n');
}
$('#dt-mismod').onclick = verMisModelos;
$('#dt-modfiles').onchange = async e => {
  const fs = [...e.target.files]; e.target.value = ''; if (!fs.length) return; let n = 0;
  for (const f of fs) {
    try { toast(`Cargando ${n + 1} de ${fs.length}: ${f.name}`, 20000); const t = await leerArchivoTexto(f); if (!t?.trim()) continue;
      const info = leerHoja(t), x = infoHojaParaDieta(info), nombre = f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      await put('dietas', { id: nid(), cid: '', titulo: '⭐ ' + nombre, fecha: C.hoy(), hoja: ponerTotales(t), ...x, talCual: 1, modelo: 'elegante', kcalHoja: Math.round(info.principal?.tot.kcal || 0), objHoja: info.objetivo, mod: new Date().toISOString() }); n++;
    } catch (err) { toast(`No pude leer ${f.name}: ${err.message || err}`, 5000); }
  }
  toast(`⭐ ${n} dieta(s) modelo cargadas`, 5000); verMisModelos();
};
/* =================== ARCHIVOS: ver y borrar lo que no corresponde =================== */
let AR_FIL = 'todos', AR_SEL = new Set();
const pareceRaro = d => LEGAL.test(C.norm(`${d.titulo || ''} ${d.carpeta || ''} ${String(d.texto || '').slice(0, 400)}`));
function archivosVisibles() {
  const q = C.norm($('#ar-q').value || '');
  return Object.values(S.documentos || {}).filter(d => !['fotocomida', 'entreno', 'fotoatl', 'figura', 'maquina', 'comidaatl', 'pose', 'analisis', 'protocolo', 'infgeneral'].includes(d.tipo) && (AR_FIL !== 'raros' || pareceRaro(d)) && (AR_FIL !== 'sin' || !S.clientes[d.cid]) && (!q || C.norm(`${d.titulo} ${nombreCli(d.cid)} ${d.carpeta || ''}`).includes(q)))
    .sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
}
function renderArchivos() {
  const l = archivosVisibles(), ico = { dieta: '🥗', word: '📄', excel: '📊', archivo: '📎' };
  $('#ar-borrar').textContent = `🗑 Eliminar marcados (${AR_SEL.size})`;
  $('#ar-lista').innerHTML = l.length ? `<p class="small mut">${l.length} archivo(s)${l.length > 300 ? ' · se muestran los primeros 300, usa el buscador' : ''}</p><div style="display:grid;gap:6px">${l.slice(0, 300).map(d => `<label class="card" style="display:flex;gap:10px;align-items:center;padding:10px 12px;color:var(--ink);margin:0"><input type="checkbox" data-ar="${esc(d.id)}" ${AR_SEL.has(d.id) ? 'checked' : ''} style="width:24px;height:24px;flex:none"><span style="flex:1;min-width:0"><b>${ico[d.tipo] || '📎'} ${esc(d.titulo || 'Archivo')}</b>${pareceRaro(d) ? ' <span style="color:var(--bad);font-size:12px">⚠️ parece de otra cosa</span>' : ''}<br><span class="mut small">${esc(S.clientes[d.cid] ? nombreCli(d.cid) : 'sin clienta')} · ${esc(fmtF(d.fecha))}${d.carpeta ? ' · ' + esc(d.carpeta) : ''}</span></span>${d.texto ? `<button class="mini" data-arv="${esc(d.id)}">Ver</button>` : ''}</label>`).join('')}</div>` : '<div class="card">No hay archivos con ese filtro. ✨</div>';
}
$('#ar-q').addEventListener('input', debounce(renderArchivos, 200));
$('#ar-fil').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; AR_FIL = b.dataset.f; $$('#ar-fil button').forEach(x => x.classList.toggle('on', x === b)); renderArchivos(); };
$('#ar-lista').addEventListener('change', e => { const i = e.target.closest('[data-ar]'); if (!i) return; i.checked ? AR_SEL.add(i.dataset.ar) : AR_SEL.delete(i.dataset.ar); $('#ar-borrar').textContent = `🗑 Eliminar marcados (${AR_SEL.size})`; });
$('#ar-lista').addEventListener('click', e => { const b = e.target.closest('[data-arv]'); if (b) { e.preventDefault(); verDocTexto(S.documentos[b.dataset.arv]); } });
$('#ar-todos').onclick = () => { archivosVisibles().slice(0, 300).forEach(d => AR_SEL.add(d.id)); renderArchivos(); };
$('#ar-ninguno').onclick = () => { AR_SEL.clear(); renderArchivos(); };
$('#ar-borrar').onclick = async () => {
  const ids = [...AR_SEL].filter(id => S.documentos[id]); if (!ids.length) return toast('Marca primero los archivos a eliminar');
  if (!(await confirmar('Eliminar archivos', `Se eliminarán ${ids.length} archivo(s) de Pacman y de tu nube. Tus archivos originales del disco E no se tocan.`))) return;
  for (const id of ids) await del('documentos', id);
  AR_SEL.clear(); toast(`🗑 ${ids.length} archivo(s) eliminados`); renderArchivos();
};

/* =================== EVALUACIÓN: DICTADO Y AVISOS =================== */
$('#er-dictar').onclick = () => {
  if (!S.clientes[ER.cid]) return toast('Primero elige o crea la clienta', 4000);
  const nombres = [...ER_CAMPOS, ...ER_MAS, ['pecho2', 'Pecho inspirado'], ['biceps2', 'Bíceps forzado']];
  modalDictado({ titulo: '🎤 Dictar medidas de ' + esc(S.clientes[ER.cid].nombre), boton: 'Poner en la evaluación',
    ejemplo: 'peso 56,7, cintura 65, abdomen 70, cadera 92, pecho 86 y 90, bíceps 28 y 30, % graso 22',
    vista: (t, box) => {
      const v = t.trim() ? leerTextoEval(DICTADO.medidasATexto(t)) : {}; delete v.fecha;
      const n = Object.keys(v).length;
      box.innerHTML = n ? `<ul>${Object.entries(v).map(([k, x]) => `<li>${esc((nombres.find(c => c[0] === k) || [k, k])[1].replace(/ \(.*/, ''))}: <b>${esc(fmt(x, 2))}</b></li>`).join('')}</ul>` : '<p class="mut small" style="margin:0">Di el nombre de la medida y su número: «peso 56,7 cintura 65…».</p>';
      return n ? v : null;
    },
    alListo: v => { ER.v = { ...ER.v, ...Object.fromEntries(Object.entries(v).map(([k, x]) => [k, String(x)])) }; renderEvalRapida(false, true); toast('Medidas puestas. Revisa y toca Guardar.', 5000); } });
};
const diasEntre = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
function pendientesEval() {
  const hoy = C.hoy(), cada = +cfg().cadaDias || 15, out = [];
  for (const c of clientesActivos()) { const u = ultima(c.id); if (!u?.fecha) continue; const d = diasEntre(u.fecha, hoy); if (d >= cada && d <= 75) out.push({ c, d }); }
  return out.sort((a, b) => b.d - a.d);
}
function siNo(txt, si = 'Sí', no = 'No') {
  return new Promise(ok => { const o = document.createElement('div'); o.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px';
    o.innerHTML = `<div style="background:#fff;border-radius:16px;padding:18px;max-width:520px;width:100%"><p style="margin:0 0 12px;font-size:17px;line-height:1.35">${txt}</p><div class="row" style="gap:8px;justify-content:flex-end"><button data-no>${esc(no)}</button><button class="pri" data-si>${esc(si)}</button></div></div>`;
    document.body.appendChild(o); o.querySelector('[data-si]').onclick = () => { o.remove(); ok(true); }; o.querySelector('[data-no]').onclick = () => { o.remove(); ok(false); }; });
}
async function ofrecerAviso(c, d) {
  if (!c || !d?.fecha) return; const sem = durDieta(d); if (!sem) return;
  const hora = await horaDe(c), venc = sumarDias(d.fecha, sem * 7);
  if (await siNo(`⏰ La dieta de <b>${esc(c.nombre)}</b> dura <b>${sem} semana${sem > 1 ? 's' : ''}</b>: Pacman te avisará con sonido el <b>${esc(fmtF(venc))} a las ${esc(hora)}</b> (cuando Pacman esté abierto).<br><br>¿Pongo también el aviso en el calendario de tu celular para que suene aunque Pacman esté cerrado?`, '📅 Sí, en mi celular', 'Solo en Pacman')) abrirExterno(enlaceCalendario(`🥗 Pacman: cambiar dieta a ${c.nombre}`, venc, hora, `Su dieta de ${sem} semana(s) del ${fmtF(d.fecha)} vence hoy.\nAbrir Pacman: ${PAC_WEB}?cli=${c.id}`));
}
// ⏰ duración de la dieta en semanas («2 a 3 semanas» → 2, «1 mes» → 4)
function durSemDe(t) { t = nrmF(t || ''); let m = t.match(/(\d+)\s*(?:a|-|o)?\s*(\d+)?\s*semanas?/); if (m) return +m[1]; if ((m = t.match(/(\d+)\s*mes(?:es)?/))) return +m[1] * 4; if ((m = t.match(/(\d+)\s*dias/)) && +m[1] >= 5) return Math.max(1, Math.round(+m[1] / 7)); if (/una semana/.test(t)) return 1; if (/un mes/.test(t)) return 4; return 0; }
const sumarDias = (f, n) => { const d = new Date(f + 'T12:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
function durDieta(d) { return +d.durSem || durSemDe(d.duracionHoja) || (d.hoja ? durSemDe((leerHoja(d.hoja).duracion || '') + ' ' + d.hoja.split('\n').slice(0, 3).join(' ')) : 0) || durSemDe(d.titulo) || 0; }
function avisosDieta() {
  const hoy = C.hoy(), out = [], hechos = cfg().avisosHechos || {};
  for (const c of clientesActivos()) {
    const d = Object.values(S.dietas).filter(x => x.cid === c.id && x.fecha).sort((a, b) => (b.fecha + (b.mod || '')).localeCompare(a.fecha + (a.mod || '')))[0]; if (!d) continue;
    const sem = durDieta(d); if (!sem) continue; const venc = sumarDias(d.fecha, sem * 7), falta = diasEntre(hoy, venc);
    if (falta <= 1 && falta >= -30 && !hechos['dieta-' + d.id]) out.push({ k: 'dieta-' + d.id, tipo: 'dieta', c, d, venc, falta, sem });
  }
  return out.sort((a, b) => a.falta - b.falta);
}
function pendientesEval() {
  const hoy = C.hoy(), out = [];
  for (const c of clientesActivos()) { const u = ultima(c.id); if (!u?.fecha) continue; const cada = +c.evalCada || +cfg().cadaDias || 15, d = diasEntre(u.fecha, hoy); if (d >= cada && d <= 75) out.push({ c, d, cada, k: 'eval-' + c.id + '-' + u.fecha }); }
  return out.sort((a, b) => b.d - a.d);
}
const cuandoTxt = f => f > 1 ? `en ${f} días` : f === 1 ? 'mañana' : f === 0 ? 'hoy' : `hace ${-f} día${f === -1 ? '' : 's'}`;
function renderAvisos() {
  const box = $('#er-avisos'); if (!box) return;
  const l = pendientesEval(), dl = avisosDieta(), cada = +cfg().cadaDias || 15, n = l.length + dl.length;
  const svA = svAvisos();
  box.innerHTML = (svA.length ? `<a href="#servicios" class="card" style="display:block;margin-bottom:10px;border-left:5px solid #d8b45a;text-decoration:none;color:inherit"><b>💼 ${svA.length} ${svA.length === 1 ? 'aviso' : 'avisos'} de tus servicios</b><div class="small">${svA.slice(0, 3).map(x => esc(x.c.nombre) + ': ' + x.txt).join(' · ')}</div></a>` : '') + `<details class="card" style="margin-bottom:14px;border-left:5px solid #f08c00"${n && !AV_CERRADO ? ' open' : ''}><summary style="cursor:pointer;font-weight:700;font-size:17px">🔔 ${n ? `Tienes ${n} ${n === 1 ? 'aviso' : 'avisos'}${dl.length ? ` · 🥗 ${dl.length} cambio${dl.length > 1 ? 's' : ''} de dieta` : ''}${l.length ? ` · 📋 ${l.length} evaluaci${l.length > 1 ? 'ones' : 'ón'}` : ''}` : 'Nadie pendiente: dietas y evaluaciones al día'}</summary>
    ${dl.length ? `<p style="margin:8px 0 4px;font-weight:700">🥗 Toca cambiar la dieta</p><div style="display:grid;gap:6px">${dl.map(x => `<div class="row" style="gap:8px;align-items:center;flex-wrap:wrap"><b style="margin-right:auto">${esc(x.c.nombre)} <span class="small" style="font-weight:400;color:${x.falta < 0 ? '#c92a2a' : '#e8590c'}">su dieta de ${x.sem} semana${x.sem > 1 ? 's' : ''} vence ${cuandoTxt(x.falta)} (${esc(fmtF(x.venc))})</span></b><button class="mini pri" data-avdieta="${esc(x.c.id)}">🥗 Nueva dieta</button><button class="mini" data-avcal="${esc(x.k)}">📅 Aviso en mi cel</button><button class="mini" data-avok="${esc(x.k)}">✓ Listo</button></div>`).join('')}</div>` : ''}
    ${l.length ? `<p style="margin:10px 0 4px;font-weight:700">📋 Toca evaluar</p>` : ''}
    <p class="small mut" style="margin:6px 0">Evalúo cada <select id="av-cada" style="width:auto;display:inline-block;padding:2px 6px">${[7, 10, 14, 15, 21, 30].map(n => `<option${n === cada ? ' selected' : ''}>${n}</option>`).join('')}</select> días (en la ficha de cada clienta puedes poner otro). Te aviso con sonido a la hora en que entrena cada clienta.</p>
    <div style="display:grid;gap:6px;max-height:300px;overflow:auto">${l.slice(0, 30).map(({ c, d, cada: cd }) => `<div class="row" style="gap:8px;align-items:center;flex-wrap:wrap"><b style="margin-right:auto">${esc(c.nombre)} <span class="mut small" style="font-weight:400">hace ${d} días (cada ${cd})</span></b><button class="mini pri" data-aveval="${esc(c.id)}">Evaluar</button><button class="mini" data-avwa="${esc(c.id)}">📲 Recordar</button></div>`).join('')}</div>
    ${'Notification' in window && Notification.permission !== 'granted' ? `<button class="mini" id="av-perm" style="margin-top:8px">🔔 Permitir avisos con sonido en este equipo</button>` : ''}</details>`;
}
// 📅 aviso en el calendario del celular (suena aunque Pacman esté cerrado)
function enlaceCalendario(titulo, fecha, hora, detalle) {
  const [h, m] = String(hora || '09:00').split(':').map(Number), ini = new Date(fecha + 'T00:00'); ini.setHours(h || 9, m || 0); const fin = new Date(ini.getTime() + 30 * 60000);
  const z = d => d.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(titulo)}&dates=${z(ini)}/${z(fin)}&details=${encodeURIComponent(detalle)}`;
}
function abrirExterno(u) { if (PC && window.pacman?.abrirEnlace) return pacman.abrirEnlace(u); window.open(u, '_blank'); }
async function horaDe(c) {
  if (c.horaEnt) return c.horaEnt;
  const h = (await pedir(`¿A qué hora entrena ${c.nombre.split(' ')[0]}? Te aviso a esa hora (ej. 18:00)`, '18:00'))?.trim();
  if (h && /^\d{1,2}(:\d{2})?$/.test(h)) { const hh = h.includes(':') ? h.padStart(5, '0') : h.padStart(2, '0') + ':00'; await put('clientes', { ...c, horaEnt: hh }); return hh; }
  return cfg().horaAviso || '09:00';
}
async function avisoDietaEnCalendario(c, d) {
  const sem = durDieta(d); if (!sem) return toast('Esta dieta no dice cuántas semanas dura. Ponlo en «⏰ Avisarme en … semanas».', 5000);
  const venc = sumarDias(d.fecha, sem * 7), hora = await horaDe(c);
  abrirExterno(enlaceCalendario(`🥗 Pacman: cambiar dieta a ${c.nombre}`, venc, hora, `Su dieta de ${sem} semana(s) del ${fmtF(d.fecha)} vence hoy.\nAbrir Pacman: ${PAC_WEB}?cli=${c.id}`));
}
// 🔔 alarma con sonido cuando Pacman está abierto: suena hasta que abras el aviso
let ALARMA = null;
// campana de ring de box: «¡ding-ding-ding!» metálico, como al empezar el round
function sonarAlarma() {
  try { const ac = ALARMA?.ac || new (window.AudioContext || window.webkitAudioContext)(); const t0 = ac.currentTime + 0.05, out = ac.createGain(); out.gain.value = 0.55; out.connect(ac.destination);
    const golpe = t => { const f = 1320; [[1, 1, 1.6], [2.76, 0.55, 1.1], [5.4, 0.35, 0.7], [8.93, 0.2, 0.45], [1.003, 0.6, 1.6]].forEach(([r, a, d]) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f * r; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(a * 0.5, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + 0.05); });
      const n = ac.createBufferSource(), bf = ac.createBuffer(1, ac.sampleRate * 0.03, ac.sampleRate), dd = bf.getChannelData(0); for (let i = 0; i < dd.length; i++) dd[i] = (Math.random() * 2 - 1) * (1 - i / dd.length); n.buffer = bf; const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3000; const gn = ac.createGain(); gn.gain.value = 0.25; n.connect(hp).connect(gn).connect(out); n.start(t); };
    for (let i = 0; i < 4; i++) golpe(t0 + i * 0.32);
    return ac; } catch (e) { return null; }
}
function pararAlarma() { if (!ALARMA) return; clearInterval(ALARMA.t); try { ALARMA.ac?.close(); } catch (e) {} document.getElementById('alarma-pac')?.remove(); ALARMA = null; }
function mostrarAlarma(av) {
  const txt = av.tipo === 'dieta' ? `Toca cambiar la dieta a ${av.c.nombre} (vence ${cuandoTxt(av.falta)})` : `Toca evaluar a ${av.c.nombre} (hace ${av.d} días)`;
  try { if ('Notification' in window && Notification.permission === 'granted') navigator.serviceWorker?.getRegistration().then(r => r ? r.showNotification('🔔 Pacman', { body: txt, tag: av.k, requireInteraction: true, data: { url: location.pathname + '?cli=' + av.c.id }, icon: 'icon-192.png' }) : new Notification('🔔 Pacman', { body: txt, tag: av.k })).catch(() => { try { new Notification('🔔 Pacman', { body: txt }); } catch (e) {} }); } catch (e) {}
  if (!ALARMA) { ALARMA = { ac: sonarAlarma() }; ALARMA.t = setInterval(() => { if (ALARMA) ALARMA.ac = sonarAlarma() || ALARMA.ac; }, 4000); setTimeout(pararAlarma, 10 * 60000); }
  let o = document.getElementById('alarma-pac'); if (!o) { o = document.createElement('div'); o.id = 'alarma-pac'; o.style.cssText = 'position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:99998;background:#0d3f2b;color:#fff;border:3px solid #d8b45a;border-radius:18px;padding:14px 18px;box-shadow:0 10px 40px rgba(0,0,0,.35);max-width:92vw;display:grid;gap:8px'; document.body.appendChild(o); }
  o.innerHTML += `<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="font-size:26px">🔔</span><b style="font-size:17px;margin-right:auto">${esc(txt)}</b><button class="pri" data-alab="${esc(av.c.id)}" data-altipo="${av.tipo}" style="background:#e8c05a;border-color:#e8c05a;color:#13241c">Abrir</button></div>`;
  o.onclick = e => { const b = e.target.closest('[data-alab]'); if (!b) return; pararAlarma(); abrirAviso(b.dataset.alab, b.dataset.altipo); };
}
function abrirAviso(cid, tipo) { if (!S.clientes[cid]) return; if (tipo === 'eval') { ir('evaluacion'); setTimeout(() => erCambiarCliente(cid), 80); } else { CUR = cid; ir('c-' + cid); } }
function revisarAlarmas() {
  if (!S.clientes || !Object.keys(S.clientes).length) return;
  const hoy = C.hoy(), ahora = new Date(), hm = String(ahora.getHours()).padStart(2, '0') + ':' + String(ahora.getMinutes()).padStart(2, '0');
  let ya = {}; try { ya = JSON.parse(localStorage.getItem('pacman-alarmas') || '{}'); } catch (e) {}
  const avs = [...avisosDieta().filter(x => x.falta <= 0), ...pendientesEval().map(x => ({ ...x, tipo: 'eval' }))];
  for (const av of avs) { const hora = av.c.horaEnt || cfg().horaAviso || '09:00'; if (hm < hora || ya[av.k] === hoy) continue; ya[av.k] = hoy; mostrarAlarma(av); }
  try { localStorage.setItem('pacman-alarmas', JSON.stringify(ya)); } catch (e) {}
}
setInterval(revisarAlarmas, 30000); setTimeout(revisarAlarmas, 8000);
// abrir desde un aviso (?cli=…)
(() => { let cli = null; try { cli = new URLSearchParams(location.search).get('cli'); } catch (e) {} if (!cli) return; let n = 0; const t = setInterval(() => { if (S.clientes?.[cli]) { clearInterval(t); history.replaceState(null, '', location.pathname + location.hash); pararAlarma(); CUR = cli; ir('c-' + cli); } else if (++n > 40) clearInterval(t); }, 300); })();
let AV_CERRADO = false;
$('#er-avisos').addEventListener('toggle', e => { AV_CERRADO = !e.target.open; }, true);
$('#er-avisos').addEventListener('change', async e => { if (e.target.id === 'av-cada') { await put('config', { ...cfg(), id: 'main', cadaDias: +e.target.value }); renderAvisos(); } });
$('#er-avisos').addEventListener('click', e => {
  const dn = e.target.closest('[data-avdieta]'), ok = e.target.closest('[data-avok]'), ca = e.target.closest('[data-avcal]'), pm = e.target.closest('#av-perm');
  if (pm) { Notification.requestPermission().then(() => renderAvisos()); sonarAlarma(); return; }
  if (dn) { CUR = dn.dataset.avdieta; ir('dietas'); setTimeout(() => toast(`Crea o clona la nueva dieta de ${S.clientes[dn.dataset.avdieta]?.nombre || ''}`, 4000), 200); return; }
  if (ok) { put('config', { ...cfg(), id: 'main', avisosHechos: { ...(cfg().avisosHechos || {}), [ok.dataset.avok]: C.hoy() } }).then(renderAvisos); return; }
  if (ca) { const x = avisosDieta().find(v => v.k === ca.dataset.avcal); if (x) avisoDietaEnCalendario(x.c, x.d); return; }
  const ev = e.target.closest('[data-aveval]'), wa = e.target.closest('[data-avwa]');
  if (ev) { erCambiarCliente(ev.dataset.aveval); scrollTo(0, 0); }
  if (wa) {
    const c = S.clientes[wa.dataset.avwa], num = numeroWA(c?.tel), txt = `Hola ${String(c?.nombre || '').split(' ')[0]} 👋 Ya toca tu evaluación de control 💪 ¿Qué día y hora te queda bien?`;
    if (PC) pacman.abrirWhatsApp(num || '', txt); else window.open(`https://wa.me/${num || ''}?text=${encodeURIComponent(txt)}`, '_blank');
    if (!num) toast('No tiene celular guardado: elige su chat en WhatsApp', 5000);
  }
});

/* =================== DIETA: AJUSTAR A KCAL Y CAMBIAR ALIMENTO =================== */
const esVerdura = it => { const f = foodById(it.fid) || it; return C.coccion(f)?.tipo === 'verdura' || /verdura|hortaliza/i.test(f.c || ''); };
function redondearItem(it, g) {
  const un = unidadItem(it);
  if (un && g / un.g <= 4) { const x = Math.max(0.5, Math.round(g / un.g * 2) / 2); return x * un.g; }
  if (un) it.modo = 'g';
  return Math.max(5, Math.round(g / 5) * 5);
}
$('#ed-ajustar').onclick = async () => {
  const dia = ED.dias[DIA], obj = +ED.kcal || 0;
  if (!obj) return toast('Primero escribe las «Kcal objetivo por día»', 4000);
  const items = dia.comidas.flatMap(c => c.items).filter(it => it.fid);
  const fijo = items.filter(it => esVerdura(it) || foodById(it.fid)?.sup).reduce((s, it) => s + itemN(it).kcal, 0);
  const mov = items.filter(it => !esVerdura(it) && !foodById(it.fid)?.sup), kMov = mov.reduce((s, it) => s + itemN(it).kcal, 0), tot = fijo + kMov;
  if (!kMov) return toast('No hay alimentos para ajustar en este día');
  const k = Math.min(2.5, Math.max(0.4, (obj - fijo) / kMov));
  if (Math.abs(tot - obj) < 15) return toast('Este día ya está en ' + Math.round(tot) + ' kcal');
  if (!await confirmar('⚖️ Ajustar cantidades', `Este día tiene ${Math.round(tot)} kcal y tu objetivo es ${obj} kcal. ¿Ajusto las cantidades de todos los alimentos? (verduras y suplementos quedan igual)`, 'Sí, ajustar')) return;
  for (const it of mov) it.g = redondearItem(it, it.g * k);
  marcar(); renderEditor();
  toast(`Listo: ahora ${Math.round(totDia(dia).kcal)} kcal`, 4000);
};
$('#ed-comidas').addEventListener('click', e => {
  const b = e.target.closest('[data-swi]'); if (!b) return;
  e.stopPropagation();
  const [ci, ii] = b.dataset.swi.split('-').map(Number), it = ED.dias[DIA].comidas[ci].items[ii], f0 = foodById(it.fid), kc = itemN(it).kcal;
  const opciones = q => {
    const base = q ? C.buscar(alimentos(), q, 25) : alimentos().filter(f => f.c === f0.c && f.id !== f0.id && !f.oculto && +f.k > 0);
    return base.filter(f => +f.k > 0 && f.id !== f0.id).map(f => {
      const k100 = itemN(nuevoItem(f, 100, 'g')).kcal || f.k, nuevo = nuevoItem(f, 100, 'u');
      nuevo.g = redondearItem(nuevo, kc * 100 / k100);
      const n = itemN(nuevo), dif = Math.abs((n.p || 0) - (itemN(it).p || 0));
      return { f, nuevo, n, dif };
    }).sort((a, b) => q ? 0 : a.dif - b.dif).slice(0, 14);
  };
  const m = modal(`<h3>⇄ Cambiar «${esc(C.nombreLimpio(it.n))}»</h3><p class="small mut" style="margin:0 0 8px">${esc(cant(it))} = ${Math.round(kc)} kcal. Elige otro y Pacman pone la cantidad para tener las mismas calorías.</p>
    <input id="sw-q" placeholder="Buscar otro alimento…" autocomplete="off"><div id="sw-l" style="margin-top:8px;display:grid;gap:6px;max-height:50vh;overflow:auto"></div><div class="row" style="margin-top:10px"><button data-cerrar>Cancelar</button></div>`, true);
  let L = [];
  const pintarL = q => { L = opciones(q); m.querySelector('#sw-l').innerHTML = L.length ? L.map((o, i) => `<button data-sw="${i}" style="text-align:left">${esc(cant(o.nuevo))} de <b>${esc(C.nombreLimpio(o.f.n))}</b> <span class="mut small">· ${Math.round(o.n.kcal)} kcal · ${fmt(o.n.p)} g prot</span></button>`).join('') : '<p class="mut">Escribe para buscar.</p>'; };
  pintarL('');
  m.querySelector('#sw-q').addEventListener('input', debounce(e2 => pintarL(e2.target.value.trim()), 250));
  m.querySelector('#sw-l').onclick = e2 => { const x = e2.target.closest('[data-sw]'); if (!x) return; ED.dias[DIA].comidas[ci].items[ii] = L[+x.dataset.sw].nuevo; cerrar(); marcar(); renderEditor(); toast('Cambiado'); };
}, true);

if (window.DISENOS) DISENOS.usar({ C, cfg, esc, fmt, fmtF, cant, nomItem, itemN, totDia, getFoto, finRutina, S: () => S });
/* ---------- saludo alegre al abrir ---------- */
// frase motivadora: cambia cada vez que abres Pacman (deporte, mente, amor, disciplina, salud…)
const FRASES = [
 '🏋️ El músculo crece en el descanso, pero se gana en el esfuerzo de hoy.', '🔥 No esperes ganas: la disciplina llega primero y las ganas la siguen.', '🥇 Los campeones se hacen en los días que nadie ve.', '💪 Una repetición más es donde empieza el cambio.',
 '🏃 No importa la velocidad, importa no detenerse.', '🥊 Caer no es perder; quedarse en el suelo, sí.', '⚽ El talento gana partidos, el trabajo en equipo gana campeonatos.', '🏐 Cada punto se juega como si fuera el último.',
 '🧠 Tu mente se rinde antes que tu cuerpo: entrénala también.', '🌱 Ser mejor que ayer ya es una victoria.', '🧘 Respira. Un mal día no borra todo tu progreso.', '🎯 La meta se alcanza con pasos pequeños, repetidos cada día.',
 '❤️ Cuidar tu cuerpo es una forma de quererte.', '💞 Quien te ama de verdad celebra tus metas como si fueran suyas.', '🤍 Amar también es enseñar con paciencia: así ayudas a tus clientas.', '💛 Tu energía contagia: hoy alguien se motiva gracias a ti.',
 '🥗 Comer bien no es castigo, es respeto por tu cuerpo.', '🍎 Lo que comes hoy se ve en el espejo de mañana.', '💧 Un vaso de agua más también es entrenamiento.', '😴 Dormir bien es el suplemento más barato del mundo.',
 '📈 El progreso no es una línea recta, pero siempre va hacia arriba si no te rindes.', '⏳ Los resultados tardan; la constancia nunca falla.', '🌄 Cada mañana es una nueva oportunidad para empezar.', '🏆 El éxito es la suma de pequeños esfuerzos repetidos día tras día.',
 '👊 Hazlo con miedo, pero hazlo.', '🦁 La comodidad no construye campeones.', '🧗 Si fuera fácil, todos lo harían: por eso vale la pena.', '⚡ Tu único rival es la persona que fuiste ayer.',
 '🙌 Ayudar a otros a cambiar su vida es el mejor trabajo del mundo.', '🌟 Hoy transformas vidas, una evaluación a la vez.', '📋 Detrás de cada dieta hay una historia de esfuerzo: hónrala.', '🤝 La confianza de tus clientas se gana con resultados y cariño.',
 '🧩 La paciencia también es parte del plan.', '🌈 Después del cansancio siempre viene la satisfacción.', '🔋 Recarga tu energía: también eres importante.', '🙏 Agradece a tu cuerpo todo lo que hace por ti.',
 '🎶 Entrena con alegría: el cuerpo responde mejor cuando la mente disfruta.', '🏔️ Bolivia tiene altura, y tú también: ¡a subir de nivel!', '🌞 Haz que hoy cuente.', '💥 La motivación te hace empezar; el hábito te hace llegar.',
 '🥋 La técnica vence a la fuerza; la constancia vence a la técnica.', '🚴 Pedalea aunque sea cuesta arriba: la vista desde arriba lo vale.', '🏊 Cuando te cansas, aprendes; cuando sigues, creces.', '🧡 Sé amable contigo: estás haciendo lo mejor que puedes.',
 '📚 Aprende algo nuevo cada día: el mejor coach nunca deja de estudiar.', '🪴 Lo que cuidas, crece: tu cuerpo, tu negocio y tu familia.', '✨ Cree en el proceso, aunque todavía no veas el resultado.', '🎖️ No te compares: tu camino es único.',
];
let FRASE_SES = null;
function fraseDelMomento() { if (FRASE_SES) return FRASE_SES; let i = 0; try { const ult = +localStorage.getItem('pacman-frase') || 0; i = (ult + 1 + Math.floor(Math.random() * 7)) % FRASES.length; localStorage.setItem('pacman-frase', i); } catch (e) { i = Math.floor(Math.random() * FRASES.length); } return (FRASE_SES = FRASES[i]); }
function renderSaludo() {
  const box = $('#saludo'); if (!box) return;
  const h = new Date().getHours(), hola = h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
  const nom = (cfg().nombre || '').trim().split(/\s+/)[0] || 'coach';
  const fecha = new Date().toLocaleDateString('es-BO', { weekday: 'long', day: 'numeric', month: 'long' });
  const mes = C.hoy().slice(0, 7), act = clientesActivos().length, evm = Object.values(S.evals).filter(e => (e.fecha || '').startsWith(mes)).length, pend = pendientesEval().length;
  const frases = FRASES;
  box.innerHTML = `<div class="tx"><div class="k">🥊 Pacman · ${h < 12 ? 'a entrenar' : h < 19 ? 'round de la tarde' : 'cierre del día'}</div><h2>${hola}, ${esc(nom)} 👋</h2><p class="fe">${esc(fecha.charAt(0).toUpperCase() + fecha.slice(1))}</p>
    <div class="frs">${esc(fraseDelMomento())}</div>
    <div class="ch"><span>👥 ${act} clientas</span><span>📋 ${evm} evaluaciones este mes</span>${pend ? `<span class="al">🔔 ${pend} por evaluar</span>` : '<span>✅ Todo al día</span>'}${(n => n ? `<a class="al" href="#negocio" style="text-decoration:none">💰 ${n} por cobrar</a>` : '')(porCobrar().length)}${(n => n ? `<a class="al" href="#negocio" style="text-decoration:none">🧊 ${n} enfriándose</a>` : '')(enfriandose().length)}</div></div>`;
}
/* =================== 🛒 LISTA DE COMPRAS y 🔁 CAMBIOS DE COMIDA (desde la dieta) =================== */
const GRUPOS_COMPRA = [
  ['🍗 Proteínas', /\b(pollo|pechuga|muslo|carne|res|lomo|bistec|molida|cerdo|pavo|pescado|trucha|atun|tilapia|sabalo|surubi|pejerrey|salmon|merluza|sardina|huevos?|claras?|queso|quesillo|requeson|proteina|whey|scoop|higado|chorizo|jamon)\b/],
  ['🥛 Lácteos', /\b(leche|yogur|yogurt|kefir|kéfir)\b/],
  ['🍚 Carbohidratos', /\b(arroz|quinua|avena|pan|panes|tostadas?|galletas?|fideos?|pasta|tallarin|papas?|camote|yuca|choclo|maiz|tortillas?|waffles?|panqueques?|cereal|granola|mote|chuno|tunta|harina|lentejas?|frejol|garbanzos?|arvejas?|habas?)\b/],
  ['🥦 Verduras', /\b(ensalada|lechuga|tomate|zanahoria|pepino|espinaca|brocoli|coliflor|zapallo|zucchini|cebolla|pimenton|vainitas?|acelga|repollo|apio|verduras?|beterraga|remolacha|champinones|hongos)\b/],
  ['🍎 Frutas', /\b(manzana|platano|banana|guineo|frutilla|fresas?|papaya|pina|naranja|mandarina|kiwi|sandia|melon|uvas?|pera|durazno|mango|arandanos|frutos rojos|fruta|frutas|maracuya|limon|tuna|chirimoya)\b/],
  ['🥑 Grasas buenas', /\b(palta|aguacate|aceite|mani|almendras?|nuez|nueces|chia|linaza|mantequilla de mani|semillas|aceitunas|coco)\b/],
];
const DIAS_SEM = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
function vecesDia(nombre, total) {
  const n = C.norm(nombre || ''), idx = DIAS_SEM.map((d, i) => n.includes(d) ? i : -1).filter(i => i >= 0);
  if (idx.length >= 2 && /\ba\b|hasta|-/.test(n.replace(/\s+y\s+/g, ' , '))) { const r = n.match(/(lunes|martes|miercoles|jueves|viernes|sabado|domingo)\s*(?:a|hasta|-)\s*(lunes|martes|miercoles|jueves|viernes|sabado|domingo)/); if (r) return DIAS_SEM.indexOf(r[2]) - DIAS_SEM.indexOf(r[1]) + 1; }
  if (idx.length) return idx.length;
  return total === 1 ? 7 : Math.max(1, Math.round(7 / total));
}
// «150 g de pechuga de pollo» → { q:150, u:'g', n:'pechuga de pollo' }
function leerCompra(txt) {
  let t = String(txt || '').toLowerCase().replace(/\(.*?\)/g, ' ').replace(/\s+/g, ' ').trim(); const tn = C.norm(t); if (!t || SUPL_RE.test(tn) && !/scoop|proteina/.test(tn)) return null;
  t = t.split(/\s+o\s+|\s*\/\s*(?=[a-z])/)[0];  // «o» = primera opción
  const m = t.match(/^(\d+(?:[.,]\d+)?(?:\/\d+)?|medi[oa]|un[oa]?|dos|tres|cuatro|cinco|seis)\s*(kg|gr?s?|gramos?|ml|l|litros?|tazas?|vasos?|cucharadas?|cdas?|cucharitas?|cditas?|cucharillas?|scoops?|rebanadas?|tajadas?|unidad(?:es)?|porci[oó]n(?:es)?|filetes?|latas?|sobres?)?\.?\s*(?:de\s+)?(.*)$/);
  const NUM = { medio: 0.5, media: 0.5, un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6 };
  let q = 1, u = 'u', n = t;
  if (m) { q = NUM[m[1]] ?? fracNum(m[1]); u = m[2] || 'u'; n = m[3] || ''; }
  u = /^(gr?s?|gramos?)$/.test(u) ? 'g' : u === 'kg' ? 'g' : u === 'ml' ? 'ml' : /^(l|litros?)$/.test(u) ? 'ml' : /^taza/.test(u) ? 'taza' : /^vaso/.test(u) ? 'vaso' : /^(cucharadas?|cdas?)$/.test(u) ? 'cda' : /^(cucharitas?|cditas?|cucharillas?)$/.test(u) ? 'cdta' : /^scoop/.test(u) ? 'scoop' : /^(rebanada|tajada)/.test(u) ? 'rebanada' : /^lata/.test(u) ? 'lata' : /^filete/.test(u) ? 'filete' : 'u';
  if (m && m[2] === 'kg') q *= 1000; if (m && /^(l|litros?)$/.test(m[2] || '')) q *= 1000;
  n = n.replace(/(^|\s)(cocid[oa]s?|crud[oa]s?|a la plancha|plancha|al horno|hervid[oa]s?|sancochad[oa]s?|picad[oa]s?|en cubos|natural|sin piel|deshuesad[oa]|median[oa]|grande|pequeñ[oa]|chic[oa]|enter[oa]s?)(?=\s|$)/g, ' ').replace(/\s+/g, ' ').replace(/^(de|del)\s+/, '').trim();
  if (!n || n.length < 3) return null;
  return { q, u, n };
}
function listaCompras(d, semanas = 1) {
  const dias = (d.dias || []).filter(x => (x.comidas || []).some(c => c.items?.length)), acc = new Map();
  for (const dia of dias) { const v = vecesDia(dia.nombre, dias.length) * semanas;
    for (const cm of dia.comidas || []) for (const it of cm.items || []) { const p = leerCompra(txtItem(it)); if (!p) continue; const k = C.norm(p.n).replace(/s\b/g, '') + '|' + p.u, a = acc.get(k) || { n: p.n, u: p.u, q: 0 }; a.q += p.q * v; acc.set(k, a); } }
  const grupos = GRUPOS_COMPRA.map(([g]) => ({ g, l: [] })), otros = { g: '🧂 Otros', l: [] };
  for (const a of acc.values()) { const gi = GRUPOS_COMPRA.findIndex(([, re]) => re.test(C.norm(a.n))); (gi >= 0 ? grupos[gi] : otros).l.push(a); }
  const fq = a => a.u === 'g' ? (a.q >= 1000 ? fmt(Math.ceil(a.q / 100) / 10, 1) + ' kg' : Math.ceil(a.q / 10) * 10 + ' g') : a.u === 'ml' ? (a.q >= 1000 ? fmt(Math.ceil(a.q / 100) / 10, 1) + ' litros' : Math.ceil(a.q / 10) * 10 + ' ml') : `${fmt(Math.ceil(a.q * 2) / 2, 1)} ${{ u: /ensalada|verdura/.test(C.norm(a.n)) ? 'porciones' : 'unid.', taza: 'tazas', vaso: 'vasos', cda: 'cucharadas', cdta: 'cucharitas', scoop: 'scoops', rebanada: 'rebanadas', lata: 'latas', filete: 'filetes' }[a.u] ?? a.u}`.replace(/\s+$/, '');
  return [...grupos, otros].filter(g => g.l.length).map(g => ({ g: g.g, l: g.l.sort((a, b) => a.n.localeCompare(b.n)).map(a => ({ n: a.n.charAt(0).toUpperCase() + a.n.slice(1), q: fq(a) })) }));
}
function verListaCompras(d) {
  const cli = S.clientes[d.cid]; let sem = 1;
  const m = modal(`<h3>🛒 Lista de compras</h3><p class="small mut" style="margin-top:0">${cli ? 'Para <b>' + esc(cli.nombre) + '</b> · ' : ''}Sale de su dieta, sumando los días de la semana. Revisa y ajusta si hace falta.</p>
    <div class="row" id="lc-sem">${[1, 2, 4].map(n => `<button class="mini${n === 1 ? ' pri' : ''}" data-ls="${n}">${n === 1 ? '1 semana' : n + ' semanas'}</button>`).join('')}</div><div id="lc-l" style="max-height:52vh;overflow:auto;margin:10px 0"></div>
    <div class="row"><button class="pri" id="lc-wa" style="background:#25a35a;border-color:#25a35a">📲 Enviar por WhatsApp</button><button id="lc-img">🖼 Imagen</button><button id="lc-cp">📋 Copiar</button><button data-cerrar>Cerrar</button></div>`, true);
  const texto = () => { const l = listaCompras(d, sem); return `🛒 *Lista de compras* (${sem === 1 ? '1 semana' : sem + ' semanas'})${cli ? ' – ' + separarNombre(cli)[0] : ''}\n\n` + l.map(g => `*${g.g}*\n` + g.l.map(x => `▫️ ${x.n}: ${x.q}`).join('\n')).join('\n\n') + '\n\n💪 Pacman Fitness'; };
  const pintarL = () => { const l = listaCompras(d, sem); m.querySelector('#lc-l').innerHTML = l.map(g => `<div class="lc-g"><b>${g.g}</b>${g.l.map(x => `<label class="lc-i"><input type="checkbox" checked> <span>${esc(x.n)}</span><em>${esc(x.q)}</em></label>`).join('')}</div>`).join('') || '<p class="mut">No encontré alimentos con cantidad en esta dieta.</p>'; };
  pintarL();
  m.querySelector('#lc-sem').onclick = e => { const b = e.target.closest('[data-ls]'); if (!b) return; sem = +b.dataset.ls; m.querySelectorAll('[data-ls]').forEach(x => x.classList.toggle('pri', x === b)); pintarL(); };
  const marcadas = () => { const t = texto(), quitar = [...m.querySelectorAll('.lc-i')].filter(x => !x.querySelector('input').checked).map(x => x.querySelector('span').textContent); return t.split('\n').filter(l => !quitar.some(q => l.startsWith(`▫️ ${q}:`))).join('\n'); };
  m.querySelector('#lc-wa').onclick = () => cli ? waTexto(cli, marcadas()) : window.open('https://wa.me/?text=' + encodeURIComponent(marcadas()), '_blank');
  m.querySelector('#lc-cp').onclick = async () => { try { await navigator.clipboard.writeText(marcadas()); toast('📋 Copiada'); } catch (e) { toast('No se pudo copiar'); } };
  m.querySelector('#lc-img').onclick = async () => { await cargarLib(LIB.h2c); const l = listaCompras(d, sem), box = $('#render');
    box.innerHTML = `<div class="lc-card"><div class="lc-h"><img src="rutina/logo.png" alt=""><div><b>LISTA DE COMPRAS</b><span>${cli ? esc(cli.nombre) + ' · ' : ''}${sem === 1 ? '1 semana' : sem + ' semanas'}</span></div></div><div class="lc-cols">${l.map(g => `<div class="lc-cg"><h4>${g.g}</h4>${g.l.map(x => `<p><span>☐ ${esc(x.n)}</span><b>${esc(x.q)}</b></p>`).join('')}</div>`).join('')}</div><div class="lc-f">💪 PACMAN FITNESS · 📱 ${esc(cfg().telLibro || '62275500')}</div></div>`;
    const cv = await aCanvas(box.querySelector('.lc-card'), 2); box.innerHTML = ''; const b = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', 0.92));
    if (cli) enviarArchivo(cli, b, `Lista de compras ${cli.nombre}.jpg`.replace(/[^\p{L}\p{N} ._-]/gu, ''), `Hola ${separarNombre(cli)[0]}, aquí tienes tu lista de compras 🛒`); else descargar(b, 'Lista de compras.jpg'); };
}
// 🔁 equivalentes con las mismas calorías (valores por 100 g, cocidos/listos para comer)
const EQUIV = {
  prot: [['Pechuga de pollo', 165, 31], ['Trucha', 150, 22], ['Atún en agua', 116, 26], ['Carne magra de res', 180, 27], ['Pescado blanco (tilapia/sábalo)', 128, 26], ['Pavo', 135, 29], ['Huevo entero', 143, 13, 50, 'huevo'], ['Claras de huevo', 52, 11, 33, 'clara'], ['Lomo de cerdo magro', 160, 27], ['Queso fresco/quesillo', 200, 18]],
  carb: [['Arroz blanco', 130, 2.7], ['Arroz integral', 123, 2.7], ['Quinua', 120, 4.4], ['Fideo/pasta', 158, 5.8], ['Papa', 87, 1.9], ['Camote', 90, 2], ['Yuca', 160, 1.4], ['Choclo', 96, 3.4], ['Avena (cruda)', 389, 17], ['Pan integral', 247, 13, 30, 'rebanada'], ['Tortilla de trigo', 300, 8, 45, 'tortilla']],
  fruta: [['Manzana', 52, 0.3, 180, 'unidad'], ['Plátano', 89, 1.1, 120, 'unidad'], ['Papaya', 43, 0.5], ['Frutilla', 32, 0.7], ['Piña', 50, 0.5], ['Naranja', 47, 0.9, 150, 'unidad'], ['Mandarina', 53, 0.8, 90, 'unidad'], ['Sandía', 30, 0.6], ['Uva', 69, 0.7], ['Kiwi', 61, 1.1, 75, 'unidad'], ['Pera', 57, 0.4, 170, 'unidad']],
  grasa: [['Palta', 160, 2], ['Maní', 567, 26], ['Almendras', 579, 21], ['Nueces', 654, 15], ['Aceite de oliva', 884, 0, 5, 'cucharilla'], ['Mantequilla de maní', 588, 25, 16, 'cucharada'], ['Chía', 486, 17, 10, 'cucharada']],
  lacteo: [['Yogur griego natural', 97, 9], ['Kéfir', 60, 3.3], ['Leche descremada', 35, 3.4], ['Leche entera', 61, 3.2]],
};
const EQ_KW = { prot: /pollo|pechuga|trucha|atun|res\b|carne|pescado|tilapia|sabalo|pavo|huevo|clara|cerdo|queso|quesillo/, carb: /arroz|quinua|fideo|pasta|papa|camote|yuca|choclo|avena|pan\b|tortilla/, fruta: /manzana|platano|banana|papaya|frutilla|fresa|pina|naranja|mandarina|sandia|uva|kiwi|pera/, grasa: /palta|aguacate|mani|almendra|nuez|nueces|aceite|chia/, lacteo: /yogur|kefir|leche/ };
function gramosDe(p) { if (!p) return 0; if (p.u === 'g' || p.u === 'ml') return p.q; for (const g of Object.values(EQUIV)) for (const e of g) if (e[3] && C.norm(p.n).includes(C.norm(e[0]).split(' ')[0])) return p.q * e[3]; if (p.u === 'taza') return p.q * 150; return 0; }
function equivalentesDe(txt) {
  const p = leerCompra(txt); if (!p) return null; const nn = C.norm(p.n);
  const grp = Object.keys(EQ_KW).find(k => EQ_KW[k].test(nn)); if (!grp) return null;
  const base = EQUIV[grp].find(e => nn.includes(C.norm(e[0]).split(/[ /(]/)[0])) || null, g = gramosDe(p); if (!base || !g) return null;
  const kcal = base[1] * g / 100;
  const ops = EQUIV[grp].filter(e => e !== base).map(e => { const gg = kcal / e[1] * 100, un = e[3] ? gg / e[3] : 0; return { n: e[0], g: Math.round(gg / 5) * 5, un: un ? Math.round(un * 2) / 2 : 0, unom: e[4], p: Math.round(e[2] * gg / 100), dp: Math.abs(e[2] * gg / 100 - base[2] * g / 100) }; });
  if (grp === 'prot') ops.sort((a, b) => a.dp - b.dp);
  return { orig: txt, kcal: Math.round(kcal), grp, ops: ops.slice(0, 4) };
}
function verCambios(d) {
  const cli = S.clientes[d.cid], vistos = new Set(), filas = [];
  for (const dia of d.dias || []) for (const cm of dia.comidas || []) for (const it of cm.items || []) { const t = txtItem(it), k = C.norm(t); if (vistos.has(k)) continue; vistos.add(k); const e = equivalentesDe(t); if (e) filas.push(e); }
  const txOp = o => o.un ? `${fmt(o.un, 1)} ${o.unom}${o.un > 1 && !/s$/.test(o.unom) ? (o.unom.endsWith('a') || o.unom.endsWith('o') ? 's' : 'es') : ''} de ${o.n.toLowerCase()}` : `${o.g} g de ${o.n.toLowerCase()}`;
  const texto = () => `🔁 *Cambios de comida* (mismas calorías)${cli ? ' – ' + separarNombre(cli)[0] : ''}\n\n` + filas.map(f => `*Si no tienes ${f.orig}* (~${f.kcal} kcal):\n` + f.ops.slice(0, 3).map(o => `▫️ ${txOp(o)}`).join('\n')).join('\n\n') + '\n\n💪 Pacman Fitness';
  modal(`<h3>🔁 Cambios de comida equivalentes</h3><p class="small mut" style="margin-top:0">Opciones con las <b>mismas calorías</b> para cada alimento de la dieta (en proteínas, también parecida proteína). Así ${cli ? esc(separarNombre(cli)[0]) : 'tu clienta'} puede cambiar sin salirse del plan.</p>
    <div style="max-height:55vh;overflow:auto">${filas.map(f => `<div class="lc-g"><b>${esc(f.orig)}</b> <span class="small mut">~${f.kcal} kcal</span>${f.ops.map(o => `<div class="lc-i"><span>🔁 ${esc(txOp(o))}</span>${f.grp === 'prot' ? `<em>${o.p} g prot</em>` : ''}</div>`).join('')}</div>`).join('') || '<p class="mut">No encontré alimentos con cantidad para calcular cambios (pollo, arroz, fruta, palta, etc.).</p>'}</div>
    <div class="row" style="margin-top:10px">${filas.length ? '<button class="pri" id="cc-wa" style="background:#25a35a;border-color:#25a35a">📲 Enviar por WhatsApp</button><button id="cc-cp">📋 Copiar</button>' : ''}<button data-cerrar>Cerrar</button></div>`, true);
  const w = $('#cc-wa'); if (w) w.onclick = () => cli ? waTexto(cli, texto()) : window.open('https://wa.me/?text=' + encodeURIComponent(texto()), '_blank');
  const c2 = $('#cc-cp'); if (c2) c2.onclick = async () => { try { await navigator.clipboard.writeText(texto()); toast('📋 Copiado'); } catch (e) {} };
}
/* =================== 💰 NEGOCIO: cobros, clientas que se enfrían y resumen del mes =================== */
// en la clienta: pago = { monto, cada: 'mes'|'quincena'|'semana'|'unico', vence: 'AAAA-MM-DD' } y pagos = [{ fecha, monto, medio, hasta }]
const CICLOS = { mes: 'Cada mes', quincena: 'Cada 15 días', semana: 'Cada semana', unico: 'Pago único' };
function masCiclo(f, cada) { const d = new Date(f + 'T12:00'); if (cada === 'semana') d.setDate(d.getDate() + 7); else if (cada === 'quincena') d.setDate(d.getDate() + 15); else { const dia = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + 1); d.setDate(Math.min(dia, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); } return d.toISOString().slice(0, 10); }
function estadoPago(c) {
  const p = c.pago; if (!p || !+p.monto) return { k: 'sin', txt: 'Sin plan de pago', ord: 4 };
  if (p.cada === 'unico' && (c.pagos || []).length) return { k: 'ok', txt: 'Pagado (pago único)', ord: 3 };
  if (!p.vence) return { k: 'sin', txt: 'Falta la fecha de cobro', ord: 4 };
  const d = diasEntre(C.hoy(), p.vence);
  return d < 0 ? { k: 'mal', txt: `Venció hace ${-d} día${d === -1 ? '' : 's'}`, ord: 0, d } : d <= 5 ? { k: 'pron', txt: d === 0 ? 'Vence hoy' : `Vence en ${d} día${d === 1 ? '' : 's'}`, ord: 1, d } : { k: 'ok', txt: `Al día · vence el ${fmtF(p.vence)}`, ord: 2, d };
}
const porCobrar = () => clientesActivos().filter(c => ['mal', 'pron'].includes(estadoPago(c).k));
function ultimaActividad(c) {
  const f = [c.creado || ''];
  for (const e of Object.values(S.evals)) if (e.cid === c.id) f.push(e.fecha || '');
  for (const d of Object.values(S.dietas)) if (d.cid === c.id) f.push(d.fecha || '');
  for (const r of Object.values(S.rutinas)) if (r.cid === c.id) f.push(r.inicio || r.fecha || '');
  for (const d of Object.values(S.documentos || {})) if (d.cid === c.id && d.tipo === 'entreno') f.push(d.fecha || '');
  for (const x of c.pagos || []) f.push(x.fecha || '');
  if (c.enfriaOk) f.push(c.enfriaOk);
  return f.filter(Boolean).sort().pop() || '';
}
const umbralEnfria = () => +cfg().enfria || 21;
const setCfg = o => put('config', { ...(S.config.main || {}), id: 'main', ...o }).catch(() => {});
function enfriandose() {
  const hoy = C.hoy(), u = umbralEnfria();
  return clientesActivos().map(c => ({ c, ult: ultimaActividad(c) })).filter(x => x.ult && diasEntre(x.ult, hoy) >= u).map(x => ({ ...x, dias: diasEntre(x.ult, hoy) })).sort((a, b) => a.dias - b.dias);
}
function waTexto(c, txt) {
  const num = numeroWA(c?.tel); if (!num) return toast(`${c?.nombre || 'La clienta'} no tiene celular guardado. Ponlo en su ficha (pestaña Datos).`, 6000);
  if (PC) pacman.abrirWhatsApp(num, txt); else window.open(`https://wa.me/${num}?text=${encodeURIComponent(txt)}`, '_blank');
}
const msgCobro = c => { const p = c.pago || {}, e = estadoPago(c); return `Hola ${separarNombre(c)[0]} 👋, te escribo de Pacman Fitness. Te recuerdo que tu mensualidad de Bs ${fmt(+p.monto || 0, 0)} ${e.k === 'mal' ? 'venció el ' + fmtF(p.vence) : 'vence el ' + fmtF(p.vence)}. Puedes pagar por QR o transferencia y me mandas el comprobante 🙌. ¡Gracias por seguir entrenando conmigo! 💪`; };
const msgEnfria = c => `Hola ${separarNombre(c)[0]} 👋, ¿cómo vas? Hace tiempo no sé de ti y quería saber cómo te sientes con tu plan. ¿Agendamos tu próxima evaluación esta semana? 💪`;
function planPago(cid) {
  const c = S.clientes[cid]; if (!c) return; const p = c.pago || {};
  const m = modal(`<h3>💰 Plan de pago · ${esc(c.nombre)}</h3>
    <div class="row"><label style="max-width:160px">Monto (Bs)<input type="number" inputmode="decimal" id="pp-m" value="${p.monto || cfg().montoBase || ''}" placeholder="Ej: 250"></label>
    <label style="max-width:200px">Frecuencia<select id="pp-c">${Object.entries(CICLOS).map(([k, l]) => `<option value="${k}"${(p.cada || 'mes') === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
    <label style="max-width:190px">Próximo cobro<input type="date" id="pp-v" value="${p.vence || C.hoy()}"></label></div>
    <label>Celular (WhatsApp)<input id="pp-t" value="${esc(c.tel || '')}" placeholder="Ej: 70012345"></label>
    ${(c.pagos || []).length ? `<h4 style="margin:12px 0 4px">Pagos registrados</h4><div class="small" style="max-height:180px;overflow:auto">${c.pagos.slice().reverse().map((x, i) => `<div class="dh"><span>${fmtF(x.fecha)} · <b>Bs ${fmt(+x.monto, 0)}</b> · ${esc(x.medio || '')}</span><button class="mini del" data-pdel="${c.pagos.length - 1 - i}">🗑</button></div>`).join('')}</div>` : ''}
    <div class="row" style="margin-top:12px"><button class="pri" id="pp-ok">💾 Guardar</button><button data-cerrar>Cancelar</button></div>`);
  m.onclick = async e => { const b = e.target.closest('[data-pdel]'); if (!b) return; const pg = [...(c.pagos || [])]; pg.splice(+b.dataset.pdel, 1); await put('clientes', { ...S.clientes[cid], pagos: pg }); cerrar(); planPago(cid); };
  m.querySelector('#pp-ok').onclick = async () => {
    const monto = +m.querySelector('#pp-m').value || 0; if (monto < 0) return toast('El monto no puede ser negativo.'); if (monto) setCfg({ montoBase: monto });
    await put('clientes', { ...S.clientes[cid], tel: m.querySelector('#pp-t').value.trim(), pago: { monto, cada: m.querySelector('#pp-c').value, vence: m.querySelector('#pp-v').value || C.hoy() } });
    cerrar(); toast('✅ Plan de pago guardado'); pintar();
  };
}
function registrarPago(cid) {
  const c = S.clientes[cid]; if (!c) return; if (!c.pago?.monto) return planPago(cid);
  const m = modal(`<h3>✔ Registrar pago · ${esc(c.nombre)}</h3><div class="row"><label style="max-width:160px">Monto (Bs)<input type="number" inputmode="decimal" id="rp-m" value="${c.pago.monto}"></label><label style="max-width:180px">Fecha<input type="date" id="rp-f" value="${C.hoy()}"></label></div>
    <div class="row" id="rp-md" style="margin:8px 0">${['QR', 'Efectivo', 'Transferencia'].map((x, i) => `<button class="mini${i === 0 ? ' pri' : ''}" data-md="${x}">${x}</button>`).join('')}</div>
    <p class="small mut">El próximo cobro pasa solo al ${fmtF(c.pago.cada === 'unico' ? C.hoy() : masCiclo(diasEntre(c.pago.vence || C.hoy(), C.hoy()) > 31 ? C.hoy() : (c.pago.vence || C.hoy()), c.pago.cada))}.</p>
    <div class="row"><button class="pri big" id="rp-ok" style="background:#25a35a;border-color:#25a35a">✔ Guardar pago</button><button data-cerrar>Cancelar</button></div>`);
  let medio = 'QR'; m.querySelector('#rp-md').onclick = e => { const b = e.target.closest('[data-md]'); if (!b) return; medio = b.dataset.md; m.querySelectorAll('[data-md]').forEach(x => x.classList.toggle('pri', x === b)); };
  m.querySelector('#rp-ok').onclick = async () => {
    const c0 = S.clientes[cid], p = c0.pago, base = diasEntre(p.vence || C.hoy(), C.hoy()) > 31 ? C.hoy() : (p.vence || C.hoy()), vence = p.cada === 'unico' ? p.vence : masCiclo(base, p.cada);
    const monto = +m.querySelector('#rp-m').value || 0; if (!(monto > 0)) return toast('Pon un monto mayor a 0.');
    const pg = [...(c0.pagos || []), { fecha: m.querySelector('#rp-f').value || C.hoy(), monto, medio, hasta: vence }];
    await put('clientes', { ...c0, pagos: pg, pago: { ...p, vence } }); cerrar(); toast(`✅ Pago guardado. Próximo cobro: ${fmtF(vence)}`); pintar();
  };
}
let NEG_MES = '';
function renderNegocio() {
  const box = $('#neg-box'); if (!box) return;
  const mes = NEG_MES || C.hoy().slice(0, 7), act = clientesActivos(), nuevas = act.filter(c => (c.creado || '').startsWith(mes)).length;
  let ing = 0, npag = 0; for (const c of Object.values(S.clientes)) for (const x of c.pagos || []) if ((x.fecha || '').startsWith(mes)) { ing += +x.monto || 0; npag++; }
  const cob = act.map(c => ({ c, e: estadoPago(c) })).sort((a, b) => a.e.ord - b.e.ord || (a.e.d ?? 0) - (b.e.d ?? 0) || porNombre(a.c, b.c));
  const debe = cob.filter(x => x.e.k === 'mal').reduce((a, x) => a + (+x.c.pago.monto || 0), 0), enf = enfriandose(), evm = Object.values(S.evals).filter(e => (e.fecha || '').startsWith(mes)).length;
  const meses = []; { const d = new Date(C.hoy().slice(0, 7) + '-15T12:00'); for (let i = 0; i < 12; i++) { meses.push(d.toISOString().slice(0, 7)); d.setMonth(d.getMonth() - 1); } }
  const nomMes = m => new Date(m + '-15T12:00').toLocaleDateString('es-BO', { month: 'long', year: 'numeric' });
  const filtro = NEG_F || 'cobrar', vis = cob.filter(x => filtro === 'todas' ? true : filtro === 'cobrar' ? ['mal', 'pron'].includes(x.e.k) : filtro === 'sin' ? x.e.k === 'sin' : x.e.k === 'ok');
  box.innerHTML = `<div class="neg-kp"><div><small>Clientas activas</small><b>${act.length}</b></div><div><small>Nuevas en el mes</small><b>${nuevas}</b></div><div><small>Cobrado en el mes</small><b>Bs ${fmt(ing, 0)}</b><small>${npag} pago${npag === 1 ? '' : 's'}</small></div><div class="${debe ? 'neg-r' : ''}"><small>Vencido por cobrar</small><b>Bs ${fmt(debe, 0)}</b></div><div><small>Evaluaciones del mes</small><b>${evm}</b></div><div class="${enf.length ? 'neg-a' : ''}"><small>Se están enfriando</small><b>${enf.length}</b></div></div>
    <label class="small" style="max-width:240px">Mes del resumen<select id="neg-mes">${meses.map(m => `<option value="${m}"${m === mes ? ' selected' : ''}>${nomMes(m)}</option>`).join('')}</select></label>
    <div class="card"><h3 style="margin-top:0">💰 Cobros</h3><div class="row" style="margin-bottom:8px">${[['cobrar', `🔔 Por cobrar (${cob.filter(x => ['mal', 'pron'].includes(x.e.k)).length})`], ['ok', `✅ Al día (${cob.filter(x => x.e.k === 'ok').length})`], ['sin', `⚪ Sin plan (${cob.filter(x => x.e.k === 'sin').length})`], ['todas', 'Todas']].map(([k, l]) => `<button class="mini${filtro === k ? ' pri' : ''}" data-nf="${k}">${l}</button>`).join('')}</div>
    ${vis.map(({ c, e }) => `<div class="neg-row neg-${e.k}"><div><b>${esc(c.nombre)}</b><small>${c.pago?.monto ? `Bs ${fmt(+c.pago.monto, 0)} · ${CICLOS[c.pago.cada] || ''} · ` : ''}${e.txt}</small></div><div class="row">${e.k !== 'sin' ? `<button class="mini pri" data-np="${c.id}" style="background:#25a35a;border-color:#25a35a">✔ Pagó</button>` : ''}${['mal', 'pron'].includes(e.k) ? `<button class="mini" data-nr="${c.id}">📲 Recordar</button>` : ''}<button class="mini" data-nplan="${c.id}">${e.k === 'sin' ? '➕ Poner plan' : '⚙ Plan'}</button></div></div>`).join('') || `<p class="mut">${filtro === 'cobrar' ? '🎉 Nadie debe por ahora.' : 'No hay clientas en esta lista.'}</p>`}</div>
    <div class="card"><h3 style="margin-top:0">🧊 Clientas que se están enfriando</h3><p class="small mut" style="margin-top:0">Sin evaluación, dieta, rutina, entreno ni pago hace <select id="neg-umb" style="width:auto;display:inline-block;padding:2px 6px;margin:0 4px">${[14, 21, 30, 45, 60].map(d => `<option${d === umbralEnfria() ? ' selected' : ''}>${d}</option>`).join('')}</select> días o más. Escríbeles antes de que abandonen.</p>
    ${enf.map(x => `<div class="neg-row neg-${x.dias >= umbralEnfria() * 2 ? 'mal' : 'pron'}"><div><b>${esc(x.c.nombre)}</b><small>Última actividad hace ${x.dias} días (${fmtF(x.ult)})</small></div><div class="row"><button class="mini pri" data-ne="${x.c.id}">📲 Escribirle</button><button class="mini" data-nok="${x.c.id}">👍 Ya hablé</button><button class="mini" data-narch="${x.c.id}">📦 Ya no entrena</button></div></div>`).join('') || '<p class="mut">✅ Todas tus clientas tienen actividad reciente.</p>'}</div>`;
}
let NEG_F = '';
/* =================== 💼 TUS SERVICIOS: planes, calendario con asistencia, cobros con tacto y recibos =================== */
// Todo vive en la ficha de cada clienta: c.serv = { planes:[…], asist:{fecha:'ok'|'falta'|'perm'}, reprog:[{de,a}], rec:{clave:fecha} } · los pagos usan c.pagos (con plan: id)
const SV_TIPOS = { pres: '🏋 Clases presenciales', online: '💻 Entrenamiento online', dieta: '🥗 Solo dieta y seguimiento', prep: '🏆 Preparación para competir' };
const SV_FORMAS = { adel: 'Todo adelantado', mitad: 'Mitad al inicio y mitad a mitad del plan', clase: 'Por clase' };
const SV_DIAS = [['1', 'Lun'], ['2', 'Mar'], ['3', 'Mié'], ['4', 'Jue'], ['5', 'Vie'], ['6', 'Sáb'], ['0', 'Dom']];
let SV_SEM = 0, SV_F = 'avisos';
const svDe = c => ({ planes: [], asist: {}, reprog: [], rec: {}, ...(c.serv || {}) });
const svOculto = () => !!cfg().svOcultar, svBs = n => svOculto() ? 'Bs •••' : 'Bs ' + fmt(+n || 0, 0);
const dow = f => new Date(f + 'T12:00').getDay();
function svPlan(c) { const pl = svDe(c).planes; return pl.length ? pl[pl.length - 1] : null; }
function svFechas(c, p) {
  const sv = svDe(c), out = new Set(); if (!p?.inicio) return [];
  for (let f = p.inicio, n = 0; f <= (p.fin || p.inicio) && n < 400; f = sumarDias(f, 1), n++) if ((p.dias || []).includes(String(dow(f)))) out.add(f);
  for (const r of sv.reprog) { if (r.plan && r.plan !== p.id) continue; out.delete(r.de); if (r.a) out.add(r.a); }
  return [...out].sort();
}
function svEstado(c, p = svPlan(c)) {
  if (!p) return null; const sv = svDe(c), hoy = C.hoy(), fechas = svFechas(c, p), dadas = fechas.filter(f => sv.asist[f] === 'ok').length, faltas = fechas.filter(f => sv.asist[f] === 'falta').length;
  const perms = sv.reprog.filter(r => (!r.plan || r.plan === p.id)).length, usadas = dadas + faltas, total = +p.clases || fechas.length, quedan = Math.max(0, total - usadas);
  const pagado = (c.pagos || []).filter(x => x.plan === p.id).reduce((a, x) => a + (+x.monto || 0), 0), precio = +p.precio || 0, debe = Math.max(0, precio - pagado);
  const mitadF = p.mitadFecha || (p.inicio && p.fin ? sumarDias(p.inicio, Math.round(diasEntre(p.inicio, p.fin) / 2)) : '');
  const prox = fechas.find(f => f >= hoy && !sv.asist[f]) || '', ult2 = fechas.filter(f => f < hoy && sv.asist[f]).slice(-2);
  return { p, fechas, dadas, faltas, perms, usadas, total, quedan, pagado, precio, debe, mitadF, prox, faltasSeguidas: ult2.length === 2 && ult2.every(f => sv.asist[f] === 'falta'), vence: p.fin, dVence: p.fin ? diasEntre(hoy, p.fin) : null };
}
// lo bueno de su avance, para abrir cada mensaje con su progreso (nunca un cobro frío)
function svLogro(c) { const med = avanceMedidas(c); if (!med) return ''; const x = ['cintura', 'grasa', 'peso', 'abdomen', 'gluteo', 'magra'].map(k => med.out.find(o => o.k === k && o.bien === 1)).find(Boolean); if (!x) return '';
  return x.k === 'grasa' ? `bajaste ${fmt(Math.abs(x.d), 1)} % de grasa` : x.k === 'magra' ? `ganaste ${fmt(Math.abs(x.d), 1)} kg de masa magra` : `tu ${x.l.toLowerCase()} ${x.d < 0 ? 'bajó' : 'subió'} ${fmt(Math.abs(x.d), 1)} ${x.u}`; }
const svDiasTxt = p => SV_DIAS.filter(([k]) => (p.dias || []).includes(k)).map(x => x[1].toLowerCase()).join(', ');
const SV_MSG = {
  bienvenida: (c, e) => `Hola ${separarNombre(c)[0]} 😊 ¡Bienvenida al equipo Pacman! Te dejo tu plan para que lo tengas a mano:\n📅 ${e.p.porSem || (e.p.dias || []).length} clases por semana (${svDiasTxt(e.p)}) · del ${fmtF(e.p.inicio)} al ${fmtF(e.p.fin)} · ${e.total} clases\n💳 Bs ${fmt(e.precio, 0)}${e.p.forma === 'mitad' ? `: mitad al inicio y mitad el ${fmtF(e.mitadF)}` : e.p.forma === 'clase' ? ` en total, pagando por clase (Bs ${fmt(e.precio / (e.total || 1), 0)} cada una)` : ' al inicio'}\n🔄 Si no puedes venir, avísame hasta ${e.p.avisoH ?? 12} h antes y reprogramamos tu clase. Sin aviso, la clase se cuenta.\n¡Vamos con todo! 💪`,
  quedan: (c, e) => { const l = svLogro(c), dias = e.fechas.filter(f => f >= C.hoy() && !svDe(c).asist[f]).slice(0, 2).map(f => new Date(f + 'T12:00').toLocaleDateString('es-BO', { weekday: 'long' })); return `Hola ${separarNombre(c)[0]} 💪 ¡Qué buen mes! Ya llevamos ${e.usadas} de ${e.total} clases${l ? ` y ${l}` : ''}. ${e.quedan ? `Te ${e.quedan === 1 ? 'queda 1 clase' : `quedan ${e.quedan} clases`}${dias.length ? ` (${dias.join(' y ')})` : ''}.` : '¡Completaste todas tus clases del plan! 🎉'} ¿Seguimos con el próximo mes? Así te reservo tus mismos horarios 📅`; },
  mitad: (c, e) => `Hola ${separarNombre(c)[0]} 😊 Te recuerdo que este ${fmtF(e.mitadF)} corresponde la segunda parte de tu plan (Bs ${fmt(e.debe, 0)}). Puedes pagarme en la clase o por QR, como te quede mejor. ¡Vas excelente!`,
  pendiente: (c, e) => `Hola ${separarNombre(c)[0]} 😊 Para dejar tu plan en orden: queda pendiente Bs ${fmt(e.debe, 0)} de tu plan del ${fmtF(e.p.inicio)} al ${fmtF(e.p.fin)}. Puedes pagarme en la clase o por QR, como te quede mejor 🙌`,
  vencio: (c, e) => `Hola ${separarNombre(c)[0]}, ¿cómo estás? 😊 Tu plan terminó el ${fmtF(e.p.fin)} y quería saber si seguimos, para guardarte tus horarios${svDiasTxt(e.p) ? ' de ' + svDiasTxt(e.p) : ''}. Si este mes prefieres pausar, también está bien, solo avísame 🙌`,
  faltas: c => `Hola ${separarNombre(c)[0]} 😊 Te extrañamos en las últimas clases. ¿Todo bien? Si necesitas cambiar tus horarios, dime y lo acomodamos 💪`,
  gracias: (c, e, x) => `¡Gracias, ${separarNombre(c)[0]}! 🙌 Te envío tu comprobante. ${e ? `Tu plan va del ${fmtF(e.p.inicio)} al ${fmtF(e.p.fin)} · ${e.total} clases. ` : ''}¡A seguir rompiéndola! 💪`,
};
// avisos de cobro y de seguimiento, ordenados por urgencia
function svAvisos() {
  const out = [], hoy = C.hoy();
  for (const c of clientesActivos()) { const e = svEstado(c); if (!e) continue;
    const nueva = svDe(c).planes.some(p => p !== e.p && p.inicio > e.p.inicio);
    if (e.dVence != null && e.dVence < 0 && !nueva) { if (-e.dVence <= 45) out.push({ c, e, k: 'vencio', ord: 0, txt: `Su plan terminó el ${fmtF(e.p.fin)} y no renovó`, col: 'mal' }); continue; }
    if (e.p.forma === 'mitad' && e.debe > 0 && e.mitadF && hoy >= sumarDias(e.mitadF, -2) && e.pagado > 0) out.push({ c, e, k: 'mitad', ord: hoy > e.mitadF ? 1 : 3, txt: `Segunda mitad: ${svBs(e.debe)} ${hoy > e.mitadF ? 'desde el ' + fmtF(e.mitadF) : 'el ' + fmtF(e.mitadF)}`, col: hoy > e.mitadF ? 'mal' : 'pron' });
    else if (e.debe > 0 && e.p.forma !== 'clase' && diasEntre(e.p.inicio, hoy) >= (e.p.forma === 'mitad' ? 0 : 3)) out.push({ c, e, k: 'pendiente', ord: 2, txt: `Pendiente ${svBs(e.debe)} de su plan`, col: 'mal' });
    if (e.quedan <= 2 && e.quedan > 0 && !nueva) out.push({ c, e, k: 'quedan', ord: 4, txt: `Le ${e.quedan === 1 ? 'queda 1 clase' : `quedan ${e.quedan} clases`}: momento de renovar`, col: 'pron' });
    else if (e.dVence != null && e.dVence <= 3 && e.dVence >= 0 && !nueva) out.push({ c, e, k: 'quedan', ord: 4, txt: `Su plan vence ${cuandoTxt(e.dVence)}`, col: 'pron' });
    if (e.faltasSeguidas) out.push({ c, e, k: 'faltas', ord: 5, txt: 'Faltó 2 veces seguidas sin avisar', col: 'pron' });
  }
  return out.sort((a, b) => a.ord - b.ord);
}
function svEditar(cid, renovar) {
  const c = S.clientes[cid]; if (!c) return; const prev = svPlan(c), base = renovar && prev ? { ...prev, id: '', inicio: sumarDias(prev.fin, 1), fin: sumarDias(prev.fin, diasEntre(prev.inicio, prev.fin) + 1), mitadFecha: '' } : prev && !renovar ? prev : { tipo: 'pres', dias: ['1', '3', '5'], inicio: C.hoy(), fin: sumarDias(C.hoy(), 29), precio: cfg().montoBase || '', forma: 'mitad', avisoH: cfg().svAvisoH || 12, maxPerm: cfg().svMaxPerm ?? 2 };
  const m = modal(`<h3>💼 ${renovar ? 'Renovar plan' : prev ? 'Editar plan' : 'Nuevo plan'} · ${esc(c.nombre)}</h3>
    <label>Servicio<select id="sv-t">${Object.entries(SV_TIPOS).map(([k, l]) => `<option value="${k}"${base.tipo === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
    <div class="small" style="margin:8px 0 4px;font-weight:700">Días de clase</div><div class="chips" id="sv-d">${SV_DIAS.map(([k, l]) => `<button class="mini${(base.dias || []).includes(k) ? ' on' : ''}" data-dd="${k}">${l}</button>`).join('')}</div>
    <div class="row"><label style="max-width:170px">Inicio<input type="date" id="sv-i" value="${base.inicio}"></label><label style="max-width:170px">Fin<input type="date" id="sv-f" value="${base.fin}"></label><label style="max-width:130px">N.º de clases<input type="number" id="sv-n" value="${base.clases || ''}" placeholder="auto"></label></div>
    <div class="row"><label style="max-width:160px">Precio (Bs)<input type="number" inputmode="decimal" id="sv-p" value="${base.precio || ''}" placeholder="Ej: 400"></label><label style="flex:1 1 220px">Forma de pago<select id="sv-fp">${Object.entries(SV_FORMAS).map(([k, l]) => `<option value="${k}"${base.forma === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label></div>
    <div class="row"><label style="max-width:200px">Aviso para permiso (horas antes)<input type="number" id="sv-ah" value="${base.avisoH ?? 12}"></label><label style="max-width:200px">Permisos por plan<input type="number" id="sv-mp" value="${base.maxPerm ?? 2}"></label></div>
    <label>Nota (opcional)<input id="sv-no" value="${esc(base.nota || '')}" placeholder="Ej: horario 7:00"></label>
    <p class="small mut" id="sv-cal"></p>
    <div class="row"><button class="pri" id="sv-ok">💾 Guardar${prev && !renovar ? '' : ' y enviar bienvenida'}</button>${prev && !renovar ? '<button id="sv-del" style="color:#c0392b">🗑 Borrar plan</button>' : ''}<button data-cerrar>Cancelar</button></div>`);
  const lee = () => { const dias = [...m.querySelectorAll('#sv-d .on')].map(b => b.dataset.dd); return { ...base, id: base.id || 'pl' + nid(), tipo: m.querySelector('#sv-t').value, dias, porSem: dias.length, inicio: m.querySelector('#sv-i').value, fin: m.querySelector('#sv-f').value, clases: +m.querySelector('#sv-n').value || 0, precio: +m.querySelector('#sv-p').value || 0, forma: m.querySelector('#sv-fp').value, avisoH: m.querySelector('#sv-ah').value === '' ? 12 : Math.max(0, +m.querySelector('#sv-ah').value || 0), maxPerm: m.querySelector('#sv-mp').value === '' ? 2 : Math.max(0, Math.round(+m.querySelector('#sv-mp').value || 0)), nota: m.querySelector('#sv-no').value.trim() }; };
  const calc = () => { const p = lee(), n = svFechas({ ...c, serv: { ...svDe(c), reprog: [] } }, p).length; m.querySelector('#sv-cal').textContent = `📅 ${n} clases en ese periodo${p.clases && p.clases !== n ? ` (pusiste ${p.clases})` : ''}${p.precio && (p.clases || n) ? ` · ${svBs(p.precio / (p.clases || n))} por clase` : ''}.`; };
  m.querySelector('#sv-d').onclick = e => { const b = e.target.closest('[data-dd]'); if (b) { b.classList.toggle('on'); calc(); } };
  m.addEventListener('input', calc); calc();
  m.querySelector('#sv-del')?.addEventListener('click', async () => { if (!await confirmar('Borrar plan', 'Se borra este plan (los pagos quedan guardados).')) return; const sv = svDe(S.clientes[cid]); await put('clientes', { ...S.clientes[cid], serv: { ...sv, planes: sv.planes.filter(x => x.id !== prev.id) } }); cerrar(); pintar(); });
  m.querySelector('#sv-ok').onclick = async () => { const p = lee(); if (!p.dias.length) return toast('Elige los días de clase.'); if (!p.inicio || !p.fin || p.fin < p.inicio) return toast('Revisa las fechas de inicio y fin.');
    if (!p.clases) p.clases = svFechas({ ...c, serv: { ...svDe(c), reprog: [] } }, p).length;
    const sv = svDe(S.clientes[cid]), planes = prev && !renovar ? sv.planes.map(x => x.id === prev.id ? p : x) : [...sv.planes, p];
    setCfg({ montoBase: p.precio || cfg().montoBase, svAvisoH: p.avisoH, svMaxPerm: p.maxPerm });
    await put('clientes', { ...S.clientes[cid], serv: { ...sv, planes }, pago: { monto: p.precio, cada: 'mes', vence: p.fin } }); cerrar(); toast('✅ Plan guardado'); pintar();
    if (!(prev && !renovar)) { const c2 = S.clientes[cid]; svMensaje(c2, 'bienvenida', svEstado(c2, p)); } };
}
function svMensaje(c, k, e) {
  const sv = svDe(c), clave = k + '-' + (e?.p?.id || ''), ya = sv.rec[clave], hace = ya ? diasEntre(ya, C.hoy()) : null;
  const enPersona = ya && hace < 7 && k !== 'bienvenida' && k !== 'gracias';
  const m = modal(`<h3>💬 Mensaje para ${esc(c.nombre)}</h3>
    ${enPersona ? `<div class="pro-alerta pa-aviso">Ya le escribiste ${hace === 0 ? 'hoy' : `hace ${hace} día${hace > 1 ? 's' : ''}`}. Mejor <b>díselo en persona${e?.prox ? ` en su próxima clase (${fmtF(e.prox)})` : ''}</b>, con naturalidad. Insistir por mensaje se siente a presión.</div>` : ''}
    <textarea id="sv-tx" rows="8" style="width:100%">${esc(SV_MSG[k](c, e))}</textarea><p class="small mut">Puedes cambiar el texto antes de enviarlo. Pacman no envía nada solo.</p>
    <div class="row"><button class="pri" id="sv-wa" style="background:#25a35a;border-color:#25a35a">📤 ${enPersona ? 'Enviar igual por WhatsApp' : 'Enviar por WhatsApp'}</button><button id="sv-cp">📋 Copiar</button><button data-cerrar>Cerrar</button></div>`);
  const marca = async () => { const c2 = S.clientes[c.id], s2 = svDe(c2); await put('clientes', { ...c2, serv: { ...s2, rec: { ...s2.rec, [clave]: C.hoy() } } }); };
  m.querySelector('#sv-wa').onclick = async () => { waTexto(c, m.querySelector('#sv-tx').value); await marca(); cerrar(); };
  m.querySelector('#sv-cp').onclick = async () => { try { await navigator.clipboard.writeText(m.querySelector('#sv-tx').value); toast('Copiado'); } catch (er) {} await marca(); };
}
async function svRecibo(c, pago, e) {
  const P = cfg(), r = $('#render');
  r.innerHTML = `<div class="sv-rc" style="width:760px;background:#fbf9f2;font-family:Inter,Arial;color:#1d2b24;border-radius:0;overflow:hidden">
    <div style="background:radial-gradient(ellipse at 20% 20%,#155238 0,#0c3a29 60%,#072519 100%);padding:26px 34px;border-bottom:6px solid #d8b45a;display:flex;align-items:center;gap:16px"><img src="rutina/logo.png" style="height:56px"><div><div style="font:700 12px Inter;letter-spacing:.22em;color:#e9c463">PACMAN FITNESS</div><div style="font:900 italic 30px Montserrat,Arial;color:#e9c463;white-space:nowrap">Comprobante de pago</div></div></div>
    <div style="padding:24px 34px;font-size:17px;line-height:1.7"><div><b>Clienta:</b> ${esc(c.nombre)}</div><div><b>Fecha:</b> ${esc(fmtF(pago.fecha))}</div><div><b>Medio:</b> ${esc(pago.medio || '')}</div>${e ? `<div><b>Servicio:</b> ${esc((SV_TIPOS[e.p.tipo] || '').replace(/^\S+\s/, ''))} · ${e.total} clases (${esc(svDiasTxt(e.p))})</div><div><b>Periodo:</b> ${esc(fmtF(e.p.inicio))} al ${esc(fmtF(e.p.fin))}</div>` : ''}
    <div style="margin-top:16px;background:#0d3f2b;color:#fff;border-radius:14px;padding:16px 22px;display:flex;justify-content:space-between;align-items:center;border:2px solid #d8b45a"><span style="font:700 15px Inter;letter-spacing:.1em;color:#e9c463">MONTO RECIBIDO</span><b style="font:900 italic 36px Montserrat,Arial">Bs ${fmt(+pago.monto, 0)}</b></div>
    ${e && e.debe > 0 ? `<div style="margin-top:10px;font-size:15px">Saldo pendiente del plan: <b>Bs ${fmt(e.debe, 0)}</b>${e.p.forma === 'mitad' ? ` (hasta el ${esc(fmtF(e.mitadF))})` : ''}</div>` : e ? '<div style="margin-top:10px;font-size:15px;color:#2b8a3e;font-weight:800">✔ Plan pagado por completo</div>' : ''}</div>
    <div style="background:#0c3a29;color:#cfe3d8;padding:14px 34px;display:flex;justify-content:space-between;font-size:14px;border-top:4px solid #d8b45a"><span>${esc(P.nombre || 'Rodrigo Chura')}${P.tel ? ' · WhatsApp ' + esc(P.tel) : ''}</span><b style="font:900 italic 16px Montserrat,Arial;color:#e9c463">¡Gracias por tu confianza!</b></div></div>`;
  await Promise.all([...r.querySelectorAll('img')].map(i => i.complete ? 0 : new Promise(o => { i.onload = i.onerror = o; })));
  const cv = await aCanvas(r.querySelector('.sv-rc'), 2); r.innerHTML = ''; return cv;
}
function svPago(cid) {
  const c = S.clientes[cid], e = svEstado(c); if (!e) return svEditar(cid);
  const sug = e.p.forma === 'mitad' && !e.pagado ? Math.round(e.precio / 2) : e.p.forma === 'clase' ? Math.round(e.precio / (e.total || 1)) : e.debe || e.precio;
  const m = modal(`<h3>✔ Registrar pago · ${esc(c.nombre)}</h3><p class="small mut" style="margin-top:0">Plan ${fmtF(e.p.inicio)} – ${fmtF(e.p.fin)} · ${svBs(e.precio)} · pagado ${svBs(e.pagado)} · debe ${svBs(e.debe)}</p>
    <div class="row"><label style="max-width:160px">Monto (Bs)<input type="number" inputmode="decimal" id="sp-m" value="${sug}"></label><label style="max-width:180px">Fecha<input type="date" id="sp-f" value="${C.hoy()}"></label></div>
    <div class="row" id="sp-md" style="margin:8px 0">${['QR', 'Efectivo', 'Transferencia'].map((x, i) => `<button class="mini${i === 0 ? ' pri' : ''}" data-md="${x}">${x}</button>`).join('')}</div>
    <div class="row"><button class="pri big" id="sp-ok" style="background:#25a35a;border-color:#25a35a">✔ Guardar y enviar comprobante</button><button id="sp-ok2">Solo guardar</button><button data-cerrar>Cancelar</button></div>`);
  let medio = 'QR'; m.querySelector('#sp-md').onclick = ev => { const b = ev.target.closest('[data-md]'); if (!b) return; medio = b.dataset.md; m.querySelectorAll('[data-md]').forEach(x => x.classList.toggle('pri', x === b)); };
  const guarda = async env => { const pago = { fecha: m.querySelector('#sp-f').value || C.hoy(), monto: +m.querySelector('#sp-m').value || 0, medio, plan: e.p.id, hasta: e.p.fin }; if (!(pago.monto > 0)) return toast('Pon un monto mayor a 0.');
    const c0 = S.clientes[cid]; await put('clientes', { ...c0, pagos: [...(c0.pagos || []), pago], pago: { monto: e.precio, cada: 'mes', vence: e.p.fin } }); cerrar(); toast('✅ Pago guardado'); pintar();
    if (env) { const c2 = S.clientes[cid], e2 = svEstado(c2); elegirEnvio(c2, '🧾 Enviar comprobante', () => svRecibo(c2, pago, e2), SV_MSG.gracias(c2, e2), `Comprobante ${c2.nombre} ${pago.fecha}`); } };
  m.querySelector('#sp-ok').onclick = () => guarda(true); m.querySelector('#sp-ok2').onclick = () => guarda(false);
}
async function svMarcar(cid, f, k) {
  const c = S.clientes[cid], sv = svDe(c), e = svEstado(c);
  if (k === 'perm') {
    const usados = e ? e.perms : 0, max = e?.p?.maxPerm ?? 2;
    const m = modal(`<h3>🔄 Permiso · ${esc(c.nombre)} · ${fmtF(f)}</h3>${usados >= max ? `<div class="pro-alerta pa-aviso">Ya usó ${usados} de ${max} permisos de este plan. Según tu regla, esta clase se cuenta como falta (puedes reprogramar igual si lo ves justo).</div>` : `<p class="small">Permisos usados: ${usados} de ${max}. Regla: avisar hasta ${e?.p?.avisoH ?? 12} h antes.</p>`}
      <label>Nueva fecha de la clase<input type="date" id="pm-a" value="${sumarDias(f, 1)}"></label>
      <div class="row"><label><input type="checkbox" id="pm-t" checked> Avisó a tiempo</label></div>
      <div class="row"><button class="pri" id="pm-ok">🔄 Reprogramar</button><button id="pm-f">❌ Contar como falta</button><button data-cerrar>Cancelar</button></div>`);
    m.querySelector('#pm-ok').onclick = async () => { if (!m.querySelector('#pm-t').checked) return toast('Si no avisó a tiempo, según tu regla se cuenta como falta: usa «Contar como falta».', 6000); const a = m.querySelector('#pm-a').value; if (!a || a === f) return toast('Elige la nueva fecha de la clase (distinta a la original).'); const c0 = S.clientes[cid], s0 = svDe(c0); await put('clientes', { ...c0, serv: { ...s0, asist: { ...s0.asist, [f]: 'perm' }, reprog: [...s0.reprog, { de: f, a, plan: e?.p?.id || '' }] } }); cerrar(); toast(`🔄 Clase pasada al ${fmtF(a)}`); pintar(); };
    m.querySelector('#pm-f').onclick = async () => { cerrar(); svMarcar(cid, f, 'falta'); };
    return;
  }
  const asist = { ...sv.asist }; if (asist[f] === k) delete asist[f]; else asist[f] = k;
  await put('clientes', { ...c, serv: { ...sv, asist } }); pintar();
}
function renderServicios() {
  const box = $('#sv-box'); if (!box) return;
  const hoy = C.hoy(), act = clientesActivos(), conPlan = act.filter(c => svPlan(c)), av = svAvisos(), evs = pendientesEval(), dts = avisosDieta();
  const lunes = sumarDias(hoy, -((dow(hoy) + 6) % 7) + SV_SEM * 7), semana = [...Array(7)].map((_, i) => sumarDias(lunes, i));
  const delDia = f => conPlan.filter(c => { const e = svEstado(c); return e && e.fechas.includes(f); }).map(c => ({ c, st: svDe(c).asist[f] }));
  const mes = hoy.slice(0, 7); let cob = 0, dadasMes = 0; const porTipo = {};
  for (const c of act) { for (const x of c.pagos || []) if ((x.fecha || '').startsWith(mes)) { cob += +x.monto || 0; const p = svDe(c).planes.find(q => q.id === x.plan); const t = p?.tipo || 'otro'; porTipo[t] = (porTipo[t] || 0) + (+x.monto || 0); } for (const [f, v] of Object.entries(svDe(c).asist)) if (f.startsWith(mes) && v === 'ok') dadasMes++; }
  const deben = conPlan.map(c => svEstado(c)).reduce((a, e) => a + (e.dVence >= -45 ? e.debe : 0), 0);
  const chip = (cid, f, st) => `<div class="row" style="gap:4px">${[['ok', '✅'], ['perm', '🔄'], ['falta', '❌']].map(([k, ic]) => `<button class="mini${st === k ? ' pri' : ''}" data-sva="${cid}|${f}|${k}" title="${{ ok: 'Asistió', perm: 'Pidió permiso: reprogramar', falta: 'Faltó sin avisar (cuenta)' }[k]}">${ic}</button>`).join('')}</div>`;
  const hoyL = delDia(hoy);
  box.innerHTML = `<div class="row" style="justify-content:flex-end;margin:-4px 0 6px"><button class="mini" id="sv-ojo">${svOculto() ? '👁 Mostrar montos' : '🙈 Ocultar montos'}</button></div>
  <div class="neg-kp"><div><small>Cobrado en el mes</small><b>${svBs(cob)}</b></div><div${deben > 0 ? ' class="neg-r"' : ''}><small>Por cobrar</small><b>${svBs(deben)}</b></div><div><small>Clases dadas en el mes</small><b>${dadasMes}</b></div><div><small>Por clase (promedio)</small><b>${dadasMes ? svBs(cob / dadasMes) : '—'}</b></div></div>
  <div class="chips" style="margin:10px 0">${[['avisos', `🔔 Avisos (${av.length + evs.length + dts.length})`], ['hoy', `📅 Hoy (${hoyL.length})`], ['semana', '🗓 Semana'], ['planes', `👥 Planes (${conPlan.length})`], ['mes', '📊 Mes']].map(([k, l]) => `<button class="mini${SV_F === k ? ' on' : ''}" data-svf="${k}">${l}</button>`).join('')}</div>
  ${SV_F === 'avisos' ? `<div class="card"><h3 style="margin-top:0">💳 Cobros con tacto</h3>${av.length ? av.map(x => `<div class="neg-row neg-${x.col}"><div><b>${esc(x.c.nombre)}</b><small>${x.txt}</small></div><div class="row"><button class="mini pri" data-svm="${x.c.id}|${x.k}">💬 Mensaje</button><button class="mini" data-svp="${x.c.id}">✔ Pago</button>${['vencio', 'quedan'].includes(x.k) ? `<button class="mini" data-svr="${x.c.id}">🔁 Renovar</button>` : ''}</div></div>`).join('') : '<p class="small mut">Todo al día 👏</p>'}</div>
    <div class="card"><h3 style="margin-top:0">📋 Seguimiento</h3>${evs.map(x => `<div class="neg-row neg-pron"><div><b>${esc(x.c.nombre)}</b><small>📏 Toca evaluar: última hace ${x.d} días (cada ${x.cada})</small></div><div class="row"><button class="mini" data-sve="${x.c.id}">Evaluar</button></div></div>`).join('')}${dts.map(x => `<div class="neg-row neg-${x.falta < 0 ? 'mal' : 'pron'}"><div><b>${esc(x.c.nombre)}</b><small>🥗 Su dieta de ${x.sem} semana${x.sem > 1 ? 's' : ''} termina ${cuandoTxt(x.falta)}</small></div><div class="row"><button class="mini" data-svd="${x.d.id}">Ver dieta</button></div></div>`).join('') || (evs.length ? '' : '<p class="small mut">Nada pendiente.</p>')}</div>` : ''}
  ${SV_F === 'hoy' ? `<div class="card"><h3 style="margin-top:0">📅 Hoy · ${fmtF(hoy)}</h3>${hoyL.length ? hoyL.map(({ c, st }) => { const e = svEstado(c); return `<div class="neg-row"><div><b>${esc(c.nombre)}</b><small>${e.usadas} de ${e.total} clases · quedan ${e.quedan}${e.debe ? ' · debe ' + svBs(e.debe) : ''}</small></div>${chip(c.id, hoy, st)}</div>`; }).join('') : '<p class="small mut">Hoy no hay clases programadas.</p>'}</div>` : ''}
  ${SV_F === 'semana' ? `<div class="card"><div class="row" style="align-items:center"><button class="mini" data-svs="-1">◀</button><h3 style="margin:0 auto">Semana del ${fmtF(lunes)}</h3><button class="mini" data-svs="1">▶</button></div>${semana.map(f => { const l = delDia(f); return `<div style="margin-top:10px"><b style="${f === hoy ? 'color:#0d3f2b;text-decoration:underline' : ''}">${new Date(f + 'T12:00').toLocaleDateString('es-BO', { weekday: 'long', day: 'numeric', month: 'short' })}</b>${l.length ? l.map(({ c, st }) => `<div class="neg-row"><div><b>${esc(c.nombre)}</b></div>${chip(c.id, f, st)}</div>`).join('') : '<div class="small mut">Sin clases</div>'}</div>`; }).join('')}</div>` : ''}
  ${SV_F === 'planes' ? `<div class="card"><div class="row" style="align-items:center"><h3 style="margin:0 auto 0 0">👥 Planes</h3><select id="sv-nueva"><option value="">➕ Nuevo plan para…</option>${act.filter(c => !svPlan(c)).sort(porNombre).map(c => `<option value="${c.id}">${esc(c.nombre)}</option>`).join('')}</select></div>
    ${conPlan.sort(porNombre).map(c => { const e = svEstado(c), pct = Math.min(100, Math.round(e.usadas / (e.total || 1) * 100)); return `<div class="neg-row" style="display:block"><div class="row" style="align-items:center"><b style="margin-right:auto">${esc(c.nombre)}</b><span class="small">${SV_TIPOS[e.p.tipo] || ''}</span></div>
      <div class="small">${esc(svDiasTxt(e.p))} · ${fmtF(e.p.inicio)} → ${fmtF(e.p.fin)} · ${svBs(e.precio)} (${SV_FORMAS[e.p.forma] || ''})</div>
      <div style="height:10px;background:light-dark(#eef1ef,#2a2f2c);border-radius:6px;margin:6px 0;overflow:hidden"><i style="display:block;height:100%;width:${pct}%;background:linear-gradient(90deg,#0d3f2b,#25a35a)"></i></div>
      <div class="small">✅ ${e.dadas} asistió · ❌ ${e.faltas} faltas · 🔄 ${e.perms} permisos · <b>quedan ${e.quedan}</b> · pagado ${svBs(e.pagado)}${e.debe ? ` · <b style="color:#c0392b">debe ${svBs(e.debe)}</b>` : ' · ✔ pagado'}</div>
      <div class="row" style="margin-top:6px"><button class="mini" data-svp="${c.id}">✔ Pago</button><button class="mini" data-svx="${c.id}">✏ Editar</button><button class="mini" data-svr="${c.id}">🔁 Renovar</button><button class="mini" data-svm="${c.id}|bienvenida">💬 Bienvenida</button></div></div>`; }).join('') || '<p class="small mut">Todavía no hay planes. Crea el primero arriba.</p>'}</div>` : ''}
  ${SV_F === 'mes' ? `<div class="card"><h3 style="margin-top:0">📊 Tu mes</h3><div class="small">Cobrado: <b>${svBs(cob)}</b> · Por cobrar: <b>${svBs(deben)}</b> · Clases dadas: <b>${dadasMes}</b></div>
    ${Object.keys(porTipo).length ? `<h4 style="margin:10px 0 4px">Por servicio</h4>${Object.entries(porTipo).map(([t, v]) => `<div class="neg-row"><div><b>${SV_TIPOS[t] || 'Otros pagos'}</b></div><b>${svBs(v)}</b></div>`).join('')}` : ''}
    <h4 style="margin:10px 0 4px">Asistencia por clienta</h4>${conPlan.map(c => { const e = svEstado(c), pas = e.fechas.filter(f => f < hoy).length, a = e.fechas.filter(f => f < hoy && svDe(c).asist[f] === 'ok').length; return `<div class="neg-row"><div><b>${esc(c.nombre)}</b><small>${a} de ${pas} clases pasadas</small></div><b>${pas ? Math.round(a / pas * 100) + ' %' : '—'}</b></div>`; }).join('')}
    <div class="pro-alerta pa-aviso" style="margin-top:10px">💡 <b>Consejos para cobrar sin estrés:</b> cobra por adelantado o la mitad al empezar · usa paquetes de clases con fecha de fin · recuerda 3 días antes, no después · deja escrita la regla de permisos en la bienvenida · un solo recordatorio por mensaje, el siguiente en persona.</div></div>` : ''}`;
}
$('#sv-box')?.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.svf) { SV_F = d.svf; return renderServicios(); }
  if (d.svs) { SV_SEM += +d.svs; return renderServicios(); }
  if (b.id === 'sv-ojo') { await setCfg({ svOcultar: !svOculto() }); return setTimeout(renderServicios, 150); }
  if (d.sva) { const [cid, f, k] = d.sva.split('|'); return svMarcar(cid, f, k); }
  if (d.svm) { const [cid, k] = d.svm.split('|'), c = S.clientes[cid]; return svMensaje(c, k, svEstado(c)); }
  if (d.svp) return svPago(d.svp); if (d.svx) return svEditar(d.svx); if (d.svr) return svEditar(d.svr, true);
  if (d.sve) return ir('c-' + d.sve); if (d.svd) return ir('d-' + d.svd);
});
$('#sv-box')?.addEventListener('change', e => { if (e.target.id === 'sv-nueva' && e.target.value) svEditar(e.target.value); });

/* =================== 🩺 SALUD: análisis médicos leídos con criterio de atleta =================== */
// Cada análisis es un documento tipo 'analisis' (solo números, sin nombre ni carnet). Los ciclos/protocolos son tipo 'protocolo'.
const SISTEMAS = { sangre: '🩸 Sangre', higado: '🧪 Hígado', rinon: '💧 Riñón', lipidos: '❤️ Corazón y grasas', azucar: '🍬 Azúcar y metabolismo', hormonas: '⚡ Hormonas', tiroides: '🦋 Tiroides', minerales: '🧂 Minerales y vitaminas', musculo: '💪 Músculo e inflamación' };
// [clave, nombre, sistema, unidad, sinónimos (regex), rango mujer, rango hombre]
const SAL_CAT = [
  ['hba1c', 'Hemoglobina glicosilada (HbA1c)', 'azucar', '%', /hemoglobina\s+glicosilada|hb\s*a1c|hba1c|glicohemoglobina/, [4, 5.6], [4, 5.6]],
  ['hb', 'Hemoglobina', 'sangre', 'g/dL', /\bhemoglobina\b|\bhb\b|\bhgb\b/, [12, 16], [13.5, 17.5]],
  ['hto', 'Hematocrito', 'sangre', '%', /hematocrito|\bhto\b|\bhct\b/, [36, 46], [41, 52]],
  ['gr', 'Glóbulos rojos', 'sangre', 'mill/µL', /globulos\s+rojos|eritrocitos|hematies|\brbc\b/, [4.1, 5.1], [4.5, 5.9]],
  ['gb', 'Glóbulos blancos', 'sangre', 'mil/µL', /globulos\s+blancos|leucocitos|\bwbc\b/, [4, 10.5], [4, 10.5]],
  ['plaq', 'Plaquetas', 'sangre', 'mil/µL', /plaquetas|\bplt\b/, [150, 400], [150, 400]],
  ['vcm', 'VCM (tamaño del glóbulo)', 'sangre', 'fL', /\bvcm\b|\bmcv\b|volumen\s+corpuscular/, [80, 100], [80, 100]],
  ['glu', 'Glucosa en ayunas', 'azucar', 'mg/dL', /glucosa|glicemia|glucemia/, [70, 99], [70, 99]],
  ['insu', 'Insulina', 'azucar', 'µUI/mL', /insulina/, [2, 25], [2, 25]],
  ['urea', 'Urea', 'rinon', 'mg/dL', /\burea\b/, [15, 45], [15, 45]],
  ['bun', 'Nitrógeno ureico (BUN)', 'rinon', 'mg/dL', /\bbun\b|nitrogeno\s+ureico/, [7, 20], [7, 20]],
  ['crea', 'Creatinina', 'rinon', 'mg/dL', /creatinina(?!\s*(cinasa|quinasa|kinasa|fosfoquinasa))/, [0.5, 1.0], [0.7, 1.3]],
  ['tfg', 'Filtrado glomerular (TFG)', 'rinon', 'mL/min', /filtrado\s+glomerular|\btfg\b|\begfr\b|\bfge\b/, [90, 999], [90, 999]],
  ['urico', 'Ácido úrico', 'rinon', 'mg/dL', /acido\s+urico/, [2.4, 6], [3.4, 7]],
  ['hdl', 'Colesterol HDL (bueno)', 'lipidos', 'mg/dL', /\bhdl\b/, [50, 999], [40, 999]],
  ['ldl', 'Colesterol LDL (malo)', 'lipidos', 'mg/dL', /\bldl\b/, [0, 129], [0, 129]],
  ['vldl', 'Colesterol VLDL', 'lipidos', 'mg/dL', /\bvldl\b/, [2, 30], [2, 30]],
  ['col', 'Colesterol total', 'lipidos', 'mg/dL', /colesterol(\s+total)?(?!\s*(hdl|ldl|vldl))/, [0, 199], [0, 199]],
  ['tg', 'Triglicéridos', 'lipidos', 'mg/dL', /trigliceridos/, [0, 149], [0, 149]],
  ['ast', 'TGO / AST', 'higado', 'U/L', /\btgo\b|\bast\b|aspartato|transaminasa\s+oxalac/, [0, 32], [0, 40]],
  ['alt', 'TGP / ALT', 'higado', 'U/L', /\btgp\b|\balt\b|alanina|transaminasa\s+piruv/, [0, 33], [0, 41]],
  ['ggt', 'GGT', 'higado', 'U/L', /\bggt\b|gamma\s*glutamil/, [0, 40], [0, 60]],
  ['fal', 'Fosfatasa alcalina', 'higado', 'U/L', /fosfatasa\s+alcalina|\bfal\b|\balp\b/, [35, 105], [40, 130]],
  ['bil', 'Bilirrubina total', 'higado', 'mg/dL', /bilirrubina\s+total/, [0.1, 1.2], [0.1, 1.2]],
  ['alb', 'Albúmina', 'higado', 'g/dL', /albumina/, [3.5, 5.2], [3.5, 5.2]],
  ['prot', 'Proteínas totales', 'higado', 'g/dL', /proteinas\s+totales/, [6.4, 8.3], [6.4, 8.3]],
  ['ck', 'CK / CPK (enzima muscular)', 'musculo', 'U/L', /\bcpk\b|\bck\b|creatin(a|in)?\s*(fosfo)?(qu|k|c)inasa|creatinfosfoquinasa/, [26, 192], [39, 308]],
  ['ldh', 'LDH', 'musculo', 'U/L', /\bldh\b|lactato\s+deshidrogenasa|deshidrogenasa\s+lactica/, [135, 214], [135, 225]],
  ['pcr', 'PCR (inflamación)', 'musculo', 'mg/L', /\bpcr\b|proteina\s+c\s+reactiva/, [0, 5], [0, 5]],
  ['vsg', 'VSG (eritrosedimentación)', 'musculo', 'mm/h', /\bvsg\b|eritrosedimentacion|velocidad\s+de\s+sedimentacion/, [0, 20], [0, 15]],
  ['na', 'Sodio', 'minerales', 'mEq/L', /\bsodio\b|\bna\+?\b/, [135, 145], [135, 145]],
  ['k', 'Potasio', 'minerales', 'mEq/L', /\bpotasio\b|\bk\+?\b/, [3.5, 5.1], [3.5, 5.1]],
  ['cl', 'Cloro', 'minerales', 'mEq/L', /\bcloro\b|cloruro/, [98, 107], [98, 107]],
  ['ca', 'Calcio', 'minerales', 'mg/dL', /\bcalcio\b/, [8.6, 10.2], [8.6, 10.2]],
  ['mg', 'Magnesio', 'minerales', 'mg/dL', /magnesio/, [1.6, 2.6], [1.6, 2.6]],
  ['p', 'Fósforo', 'minerales', 'mg/dL', /fosforo/, [2.5, 4.5], [2.5, 4.5]],
  ['ferr', 'Ferritina (reservas de hierro)', 'minerales', 'ng/mL', /ferritina/, [15, 150], [30, 400]],
  ['fe', 'Hierro', 'minerales', 'µg/dL', /\bhierro\b|\bfe\b/, [50, 170], [65, 175]],
  ['vitd', 'Vitamina D', 'minerales', 'ng/mL', /vitamina\s+d|25\s*-?\s*oh|calcidiol/, [30, 100], [30, 100]],
  ['b12', 'Vitamina B12', 'minerales', 'pg/mL', /vitamina\s+b\s*12|cobalamina/, [200, 900], [200, 900]],
  ['tsh', 'TSH', 'tiroides', 'µUI/mL', /\btsh\b|tirotropina/, [0.4, 4.2], [0.4, 4.2]],
  ['t4l', 'T4 libre', 'tiroides', 'ng/dL', /t4\s+libre|tiroxina\s+libre|\bft4\b/, [0.9, 1.7], [0.9, 1.7]],
  ['t3', 'T3', 'tiroides', 'ng/dL', /\bt3\b|triyodotironina/, [80, 200], [80, 200]],
  ['testl', 'Testosterona libre', 'hormonas', 'pg/mL', /testosterona\s+libre/, [0.3, 3.2], [47, 244]],
  ['test', 'Testosterona total', 'hormonas', 'ng/dL', /testosterona(\s+total)?/, [8, 60], [264, 916]],
  ['e2', 'Estradiol', 'hormonas', 'pg/mL', /estradiol|\be2\b/, [12, 400], [10, 40]],
  ['lh', 'LH', 'hormonas', 'mUI/mL', /\blh\b|luteinizante/, [1, 60], [1.7, 8.6]],
  ['fsh', 'FSH', 'hormonas', 'mUI/mL', /\bfsh\b|foliculo\s*estimulante/, [1, 20], [1.5, 12.4]],
  ['prl', 'Prolactina', 'hormonas', 'ng/mL', /prolactina/, [4.8, 23.3], [4, 15.2]],
  ['prog', 'Progesterona', 'hormonas', 'ng/mL', /progesterona/, [0.1, 25], [0.1, 0.2]],
  ['shbg', 'SHBG', 'hormonas', 'nmol/L', /\bshbg\b|globulina\s+fijadora/, [18, 144], [10, 57]],
  ['cort', 'Cortisol', 'hormonas', 'µg/dL', /cortisol/, [6, 23], [6, 23]],
  ['igf1', 'IGF-1', 'hormonas', 'ng/mL', /igf\s*-?\s*1|somatomedina/, [100, 300], [100, 300]],
  ['psa', 'PSA (próstata)', 'hormonas', 'ng/mL', /\bpsa\b|antigeno\s+prostatico/, [0, 4], [0, 4]],
];
const SAL_MAP = Object.fromEntries(SAL_CAT.map(m => [m[0], m]));
const analisisDe = cid => Object.values(S.documentos || {}).filter(d => d.tipo === 'analisis' && d.cid === cid).sort((a, b) => (a.fecha || '').localeCompare(b.fecha || ''));
const protocolosDe = cid => Object.values(S.documentos || {}).filter(d => d.tipo === 'protocolo' && d.cid === cid).sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
const numLab = s => { const m = String(s ?? '').replace(/(\d)\.(\d{3})(?!\d)/g, '$1$2').replace(',', '.').match(/-?\d+(\.\d+)?/); return m ? +m[0] : null; };
// --- leer el texto de un análisis (PDF con texto) ---
async function textoLab(file) {
  await cargarLib(LIB.pdfjs); pdfjsLib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise, lineas = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const c = await (await pdf.getPage(p)).getTextContent(), filas = new Map();
    for (const it of c.items) { if (!it.str?.trim()) continue; const y = Math.round((it.transform?.[5] ?? 0) / 3); const f = filas.get(y) || []; f.push([it.transform?.[4] ?? 0, it.str]); filas.set(y, f); }
    [...filas.entries()].sort((a, b) => b[0] - a[0]).forEach(([, f]) => lineas.push(f.sort((a, b) => a[0] - b[0]).map(x => x[1]).join('  ')));
  }
  return lineas;
}
// rangos con sexo: «M: (47 – 55)  F: (43 – 49)», «Hombres 14-18 Mujeres 12-16», «Varones…». En el laboratorio M = masculino.
// el PDF a veces separa los dígitos: «( 4  3 – 49 )», «332  .000» → los junta
const compactaLab = t => t.replace(/\(([^()]*)\)/g, (m, x) => '(' + x.replace(/(\d)\s+(?=[\d.])/g, '$1').replace(/\.\s+(?=\d)/g, '.') + ')').replace(/(\d)\s+\.(\d{3})\b/g, '$1.$2');
function rangoSexo(t, sexo) {
  const N = '(\\d+(?:[.,]\\d+)?)\\s*(?:-|–|a|al)\\s*(\\d+(?:[.,]\\d+)?)';
  const fem = t.match(new RegExp('(?:\\bf\\b|\\bfem\\w*|mujer\\w*)\\s*[:.]?\\s*\\(?\\s*' + N)), mas = t.match(new RegExp('(?:\\bm\\b|\\bh\\b|\\bmasc\\w*|hombre\\w*|varon\\w*)\\s*[:.]?\\s*\\(?\\s*' + N));
  if (!fem || !mas) return null; const r = sexo === 'H' ? mas : fem; const lo = numLab(r[1]), hi = numLab(r[2]); return lo != null && hi != null && lo < hi ? [lo, hi] : null;
}
function leerValoresLab(lineas, sexo) {
  const out = {}, usados = new Set(); let fecha = '';
  for (let li = 0; li < lineas.length; li++) {
    const L = lineas[li], t = compactaLab(DICTADO.sinAcento(L).toLowerCase()), t3 = [t, ...(() => { const o = []; for (const x of lineas.slice(li + 1, li + 3)) { const y = compactaLab(DICTADO.sinAcento(x).toLowerCase().trim()); if (!/^(f|m|h|fem\w*|masc\w*|mujer\w*|hombre\w*|varon\w*)\b/.test(y)) break; o.push(y); } return o; })()].join(' ');
    if (!fecha) { const f = t.match(/(fecha[^0-9]{0,30})?(\d{1,2})[\/.-](\d{1,2})[\/.-](20\d{2})/); if (f && +f[3] <= 12) fecha = `${f[4]}-${String(f[3]).padStart(2, '0')}-${String(f[2]).padStart(2, '0')}`; }
    for (const m of SAL_CAT) {
      if (usados.has(m[0])) continue; const mm = t.match(m[4]); if (!mm) continue;
      if (m[0] === 'hb' && /glicosilada|a1c|corpuscular|media/.test(t)) continue;
      if (m[0] === 'col' && /\b(hdl|ldl|vldl)\b/.test(t)) continue;
      if (m[0] === 'test' && /libre/.test(t)) continue;
      if (m[0] === 'crea' && /depuracion|orina|urinaria/.test(t)) continue;
      const resto = t.slice(mm.index + mm[0].length).replace(/^[\s:.\-*]+/, '').replace(/^\(?\s*25\s*-?\s*(oh|hidroxi\w*)\s*\)?\s*(vitamina\s*d\s*)?/, '');
      const nums = [...resto.matchAll(/(?<![a-z])(\d+(?:[.,]\d+)?)/g)]; if (!nums.length) continue;
      const v = numLab(nums[0][1]); if (v == null) continue;
      const tras = resto.slice(nums[0].index + nums[0][0].length);
      const r = tras.match(/(\d+(?:[.,]\d+)?)\s*(?:-|–|a|hasta)\s*(\d+(?:[.,]\d+)?)/), menor = tras.match(/(?:<|menor\s+(?:a|de)|hasta:?)\s*(\d+(?:[.,]\d+)?)/), mayor = tras.match(/(?:>|mayor\s+(?:a|de))\s*(\d+(?:[.,]\d+)?)/);
      const u = (tras.match(/^\s*([a-zµμ%\/.³0-9^]+(?:\/[a-zµμ.]+)?)/i) || [])[1] || '';
      const uc = m[3] && m[3].toLowerCase() === u.toLowerCase() ? m[3] : u, o = { k: m[0], v, u: /\d/.test(uc) && !/10\^|mm3|µl/.test(uc) ? '' : uc };
      if (r) { o.lo = numLab(r[1]); o.hi = numLab(r[2]); } else if (menor) { o.lo = 0; o.hi = numLab(menor[1]); } else if (mayor) { o.lo = numLab(mayor[1]); o.hi = null; }
      const rs = rangoSexo(t3, sexo); if (rs) { o.lo = rs[0]; o.hi = rs[1]; }
      // formatos de «límites»: «Limites: 200-239» (zona de riesgo, no el normal), «Bajo: < 35», «Elevado: > 160», «Menor a 30 Deficiente»
      if (/limites?\s*:/.test(tras)) { delete o.lo; delete o.hi; }
      let q; if ((q = tras.match(/bajo\s*:?\s*<\s*(\d+(?:[.,]\d+)?)/))) { o.lo = numLab(q[1]); delete o.hi; }
      if ((q = tras.match(/elevado\s*:?\s*>\s*(\d+(?:[.,]\d+)?)/))) { o.lo = 0; o.hi = numLab(q[1]); }
      if ((q = tras.match(/menor\s+a\s+(\d+(?:[.,]\d+)?)\s*deficien/))) { o.lo = numLab(q[1]); delete o.hi; }
      if (o.lo != null && o.hi != null && v > 0) { let n = 0; while (o.lo > v * 50 && n++ < 3) { o.lo /= 1000; o.hi /= 1000; } while (o.hi < v / 50 && n++ < 3) { o.lo *= 1000; o.hi *= 1000; } }
      if (/^m$|^f$|^h$/.test(o.u)) o.u = '';
      // recuentos: 332.000 → 332 mil/µL · 5.350.000 → 5,35 mill/µL
      const tope = m[3] === 'mil/µL' ? 1000 : m[3] === 'mill/µL' ? 100 : 0; if (tope) { let n = 0; while (o.v >= tope && n++ < 3) { o.v = Math.round(o.v / 1000 * 1000) / 1000; if (o.lo != null) o.lo /= 1000; if (o.hi != null) o.hi /= 1000; } o.u = m[3]; }
      if (o.lo != null && o.hi != null && o.lo > o.hi) { delete o.lo; delete o.hi; }
      out[m[0]] = o; usados.add(m[0]); break;
    }
  }
  return { fecha, valores: Object.values(out) };
}
// --- semáforo con criterio de atleta ---
function refDe(x, sexo) { const m = SAL_MAP[x.k]; const d = m ? (sexo === 'H' ? m[6] : m[5]) : [null, null]; return { lo: x.lo ?? d[0], hi: x.hi ?? (x.lo != null && x.hi == null && x.u ? null : d[1]) }; }
function estadoValor(x, sexo, ctx = {}) {
  const v = +x.v, { lo, hi } = refDe(x, sexo), H = sexo === 'H', M = !H, k = x.k, P = ctx.prods || {};
  const R = (t, nota) => ({ t, nota });
  const fuera = (lo != null && v < lo) ? 'bajo' : (hi != null && hi < 999 && v > hi) ? 'alto' : '';
  switch (k) {
    case 'hto': if (v >= (H ? 54 : 52)) return R('r', 'Sangre muy espesa: riesgo de trombosis. Médico pronto (puede indicar flebotomía) y mucha hidratación.'); if (v > (H ? 52 : 48)) return R('a', 'Hematocrito alto: vigilar. Hidratación y control en 4–6 semanas.' + (P.andro ? ' Con andrógenos es un efecto esperable que hay que controlar.' : '')); break;
    case 'hb': if (v >= (H ? 18.5 : 17)) return R('r', 'Hemoglobina muy alta: revisar con el médico.'); if (v > (H ? 17.5 : 16)) return R('a', 'Hemoglobina alta: hidratación y control.'); if (v < (H ? 12.5 : 11)) return R('r', 'Anemia: revisar hierro y con el médico.'); if (v < (H ? 13.5 : 12)) return R('a', 'Hemoglobina algo baja: hierro en la dieta y control.'); break;
    case 'ck': { const u = hi || (H ? 308 : 192), x2 = v / u, rec = ctx.diasEntreno != null && ctx.diasEntreno <= 3; if (x2 > 10) return R('r', 'CK muy alta: si tiene orina oscura, dolor fuerte o hinchazón es urgencia (rabdomiólisis). Hidratación y reposo.'); if (x2 > 3) return R('a', `CK alta${rec ? `: entrenó fuerte hace ${ctx.diasEntreno} día(s), es la causa más probable` : ''}. Repetir con 72 h sin entrenar pesado.`); if (x2 > 1) return R('v', 'CK algo alta: normal en atleta que entrena fuerte.'); return R('v', ''); }
    case 'ast': { const u = hi || 35; if (v > u * 5) return R('r', 'AST muy alta: médico.'); if (v > u) return R('a', (ctx.ckAlta ? 'AST alta junto con CK alta: probablemente viene del músculo (entreno). ' : 'AST alta: revisar hígado. ') + (P.oral ? 'Con orales hay que vigilar el hígado.' : '')); return R('v', ''); }
    case 'alt': { const u = hi || 35; if (v > u * 3) return R('r', 'ALT más de 3 veces lo normal: daño en el hígado. Conviene verlo con el médico para cuidar el hígado y seguir rindiendo.' + (P.oral ? ' Con orales, es el valor a cuidar de cerca.' : '')); if (v > u) return R('a', 'ALT algo alta: el hígado está trabajando de más. Cero alcohol, hidratación y repetir.' + (P.oral ? ' Con orales es normal que suba: lo cuidamos con controles.' : '')); return R('v', ''); }
    case 'ggt': if (v > (hi || 40) * 3) return R('r', 'GGT muy alta: médico (hígado o vías biliares).'); break;
    case 'crea': if (v > (H ? 1.6 : 1.3)) return R('r', 'Creatinina alta: revisar riñón con el médico (pedir cistatina C).'); if (fuera === 'alto') return R('a', 'Creatinina algo alta: en atletas suele ser por masa muscular, mucha proteína o creatina. Hidratación y confirmar con cistatina C.'); break;
    case 'tfg': if (v < 60) return R('r', 'Filtrado del riñón bajo: médico.'); if (v < 90) return R('a', 'Filtrado algo bajo: en atletas musculosos la fórmula subestima; hidratación y control.'); return R('v', '');
    case 'urea': case 'bun': if (fuera === 'alto') return R('a', 'Urea alta: común con dieta alta en proteína o poca agua. Más agua y repartir la proteína.'); break;
    case 'hdl': if (v < 30) return R('r', 'HDL muy bajo: riesgo para el corazón.' + (P.andro || P.oral ? ' Es típico con orales/andrógenos: control médico, omega-3 y cardio.' : '')); if (v < (H ? 40 : 50)) return R('a', 'HDL bajo: más pescado, frutos secos, avena y cardio.' + (P.oral ? ' Los orales lo bajan.' : '')); return R('v', '');
    case 'ldl': if (v >= 190) return R('r', 'LDL muy alto: médico.'); if (v >= 160) return R('a', 'LDL alto: menos grasa saturada, más fibra y omega-3.'); if (v >= 130) return R('a', 'LDL límite alto: cuidar grasas y fibra.'); return R('v', '');
    case 'tg': if (v >= 500) return R('r', 'Triglicéridos muy altos: médico.'); if (v >= 150) return R('a', 'Triglicéridos altos: menos azúcar y harinas, más omega-3.'); return R('v', '');
    case 'col': if (v >= 240) return R('a', 'Colesterol total alto: mirar HDL y LDL.'); return R('v', '');
    case 'glu': if (v >= 126) return R('r', 'Glucosa en ayunas en rango de diabetes: repetir y ver al médico.'); if (v >= 100) return R('a', 'Glucosa algo alta: revisar horarios de carbohidratos y sueño.' + (P.gh || P.insu ? ' GH/insulina alteran la glucosa.' : '')); if (v < 65) return R('a', 'Glucosa baja: revisar el déficit y no entrenar en ayunas largas.'); return R('v', '');
    case 'hba1c': if (v >= 6.5) return R('r', 'HbA1c en rango de diabetes: médico.'); if (v >= 5.7) return R('a', 'HbA1c en prediabetes: cuidar azúcar y harinas.'); return R('v', '');
    case 'k': if (v < 3.0 || v > 5.8) return R('r', 'Potasio fuera de lo seguro para el corazón: médico hoy.' + (P.diur ? ' Con diuréticos hay que ajustar sales con el médico.' : '')); if (v < 3.5 || v > 5.1) return R('a', 'Potasio fuera de rango: revisar con el médico.' + (P.diur ? ' Atención con diuréticos.' : '')); return R('v', '');
    case 'na': if (v < 130 || v > 150) return R('r', 'Sodio muy alterado: médico.'); if (fuera) return R('a', fuera === 'bajo' ? 'Sodio bajo: no tomar mucha agua sin sales.' : 'Sodio alto: hidratación.'); return R('v', '');
    case 'ferr': if (v < (H ? 20 : 15)) return R('r', 'Sin reservas de hierro: rinde menos y se cansa. Médico y hierro en la dieta.'); if (v < (H ? 50 : 30)) return R('a', 'Reservas de hierro bajas: típico en déficit y en mujeres. Carne roja magra, lentejas con vitamina C.'); return R('v', '');
    case 'vitd': if (v < 20) return R('r', 'Vitamina D muy baja: médico (suplemento).'); if (v < 30) return R('a', 'Vitamina D baja: sol 15 min y control.'); return R('v', '');
    case 'tsh': if (fuera) return R('a', fuera === 'bajo' ? 'TSH baja' + (P.tiro ? ': esperable con hormona tiroidea; vigilar pulso y T4.' : ': revisar tiroides con el médico.') : 'TSH alta: revisar tiroides con el médico.'); break;
    case 'test': if (M && v > (hi || 60) * 1.5) return R('a', 'Testosterona por encima del rango femenino' + (P.andro ? ': esperable con andrógenos. Vigilar voz, acné, vello y ciclo.' : ': revisar con el médico.')); if (H && v < 264 && !P.andro) return R('a', 'Testosterona baja: sueño, déficit y estrés influyen.'); break;
    case 'lh': case 'fsh': if (fuera === 'bajo' && (P.andro)) return R('a', 'LH/FSH bajas: el cuerpo frenó su propia producción por los andrógenos.'); break;
    case 'psa': if (v > 4) return R('r', 'PSA alto: urólogo.'); break;
    case 'pcr': if (v > 10) return R('a', 'Inflamación alta: revisar lesiones, infecciones o sobreentrenamiento.'); break;
  }
  if (fuera) { const d = fuera === 'alto' ? (v - hi) / (hi || 1) : (lo - v) / (lo || 1); return R(d > 0.5 ? 'r' : 'a', `${fuera === 'alto' ? 'Alto' : 'Bajo'} para el rango del laboratorio.`); }
  return R('v', '');
}
// productos del ciclo/protocolo (solo nombres y categorías, para leer bien los análisis)
const PROD_KW = [
  ['andro', 'Andrógenos / esteroides', /testosterona|enantato|cipionato|propionato|sustanon|nandrolona|deca|boldenona|equipoise|trembolona|masteron|drostanolona|primobolan|metenolona|anabolic|esteroide/],
  ['oral', 'Orales (vigilar hígado y HDL)', /oxandrolona|anavar|winstrol|estanozolol|stanozolol|dianabol|metandrostenolona|turinabol|anadrol|oximetolona|superdrol|halotestin/],
  ['diur', 'Diuréticos', /furosemida|espironolactona|hidroclorotiazida|torasemida|diuretico|indapamida/],
  ['tiro', 'Hormona tiroidea', /\bt3\b|liotironina|cytomel|levotiroxina|\bt4\b|eutirox/],
  ['clen', 'Clenbuterol / beta-agonistas', /clenbuterol|salbutamol/],
  ['gh', 'Hormona de crecimiento', /\bgh\b|somatropina|hormona de crecimiento|hgh/],
  ['insu', 'Insulina', /insulina/],
  ['glp', 'GLP-1 (tirzepatida, semaglutida)', /tirzepatida|semaglutida|mounjaro|ozempic|liraglutida/],
  ['estr', 'Control de estrógenos', /anastrozol|letrozol|exemestano|tamoxifeno|clomifeno|raloxifeno/],
  ['hcg', 'HCG', /\bhcg\b|gonadotropina/],
  ['termo', 'Termogénicos', /efedrina|yohimbina|cafeina|quemador|l-?carnitina/],
];
function productosDe(cid) {
  const c = S.clientes[cid], txt = DICTADO.sinAcento([c?.salud?.protocolo || '', ...protocolosDe(cid).map(p => (p.productos || []).join(' ') + ' ' + (p.texto || ''))].join(' ')).toLowerCase(), out = {};
  for (const [k, n, re] of PROD_KW) if (re.test(txt)) out[k] = n;
  if (out.oral) out.andro = out.andro || 'Andrógenos / esteroides';
  return out;
}
function contextoSalud(cid, fecha) {
  const c = S.clientes[cid], f = fecha || C.hoy(), ent = sesionesEnt(cid).filter(s => s.fecha <= f), ult = ent[ent.length - 1];
  const ev = evalsDe(cid).filter(e => e.fecha <= f).pop(), ds = dietasAtl(cid).filter(d => d.fecha <= f), dAct = ds[ds.length - 1], dAnt = ds[ds.length - 2];
  return { diasEntreno: ult ? diasEntre(ult.fecha, f) : null, ultEnt: ult, edad: C.edadEn(c.fnac, f) ?? (+c.edad || null), peso: ev ? ipNum(ev.peso) : null, grasa: ev ? ipNum(ev.grasa) : null, kcal: dAct?.kcal || null, kcalAnt: dAnt?.kcal || null, dietaDesde: dAct?.fecha || '', fase: faseCiclo(c, f), etapa: (ETAPAS.find(x => x[0] === c.etapa) || [0, ''])[1], comp: c.tipo === 'comp', sem: semanasComp(c), acwr: acwr(cid), prods: productosDe(cid) };
}
function evaluarAnalisis(an) {
  const c = S.clientes[an.cid], sexo = c?.sexo === 'H' ? 'H' : 'M', ctx = contextoSalud(an.cid, an.fecha);
  const ck = an.valores.find(x => x.k === 'ck'); ctx.ckAlta = ck && +ck.v > (refDe(ck, sexo).hi || 200);
  const prev = analisisDe(an.cid).filter(a => a.fecha < an.fecha).pop();
  const filas = an.valores.filter(x => x.v != null && x.v !== '').map(x => { const e = estadoValor(x, sexo, ctx), m = SAL_MAP[x.k], r = refDe(x, sexo), pv = prev?.valores.find(y => y.k === x.k);
    return { ...x, n: m?.[1] || x.n || x.k, sis: m?.[2] || 'otros', ref: r.lo != null && r.hi != null && r.hi < 999 ? `${r.lo} – ${r.hi}` : r.hi != null && r.hi < 999 ? `< ${r.hi}` : r.lo != null ? `> ${r.lo}` : '', u: x.u || m?.[3] || '', t: e.t, nota: e.nota, ant: pv?.v ?? null }; });
  const sis = Object.entries(SISTEMAS).map(([k, n]) => { const f = filas.filter(x => x.sis === k); if (!f.length) return null; const t = f.some(x => x.t === 'r') ? 'r' : f.some(x => x.t === 'a') ? 'a' : 'v'; return { k, n, t, txt: t === 'v' ? 'Todo en orden' : f.filter(x => x.t !== 'v').map(x => x.n.split(' (')[0]).join(', ') }; }).filter(Boolean);
  return { c, sexo, ctx, filas, sis, prev, rojos: filas.filter(x => x.t === 'r'), amarillos: filas.filter(x => x.t === 'a') };
}
// recomendaciones (reglas propias; la IA las amplía si está conectada)
const REC_ALIM = {
  ferr: 'Hierro: carne roja magra 3 veces por semana, hígado 1 vez, lentejas o espinaca con limón o naranja; café y té lejos de las comidas.', hb: 'Hierro y B12: carnes, huevos y legumbres con vitamina C.', fe: 'Hierro en la dieta: carne magra, lentejas con vitamina C.',
  hdl: 'Para subir HDL: pescado graso (trucha, sardina) 3 veces por semana, frutos secos, palta, aceite de oliva y cardio 3–4 veces.', ldl: 'Para bajar LDL: avena y fibra soluble a diario, menos grasa saturada (fritos, embutidos, piel del pollo), más legumbres.', tg: 'Para triglicéridos: menos azúcar, jugos y harinas blancas; omega-3 y carbohidratos alrededor del entreno.', col: 'Cuidar grasas: más pescado, frutos secos y fibra.',
  glu: 'Glucosa: carbohidratos integrales y con fibra, repartidos en el día y más cerca del entreno; no saltar comidas.', hba1c: 'Azúcar: menos dulces y harinas, más fibra y verduras.',
  alt: 'Hígado: cero alcohol, priorizar solo los suplementos esenciales, verduras crucíferas (brócoli, coliflor) y buena hidratación.', ast: 'Si la AST está alta por el músculo: 72 h sin pierna pesada antes del próximo análisis.', ggt: 'Hígado: cero alcohol y menos frituras.',
  crea: 'Riñón: 35–40 ml de agua por kg de peso, evitar ibuprofeno y similares, y no pasar de 2,2–2,5 g de proteína por kg.', tfg: 'Riñón: buena hidratación y evitar antiinflamatorios.', urea: 'Urea: más agua y proteína repartida en 4–5 comidas.', bun: 'Más agua y proteína repartida.', urico: 'Ácido úrico: más agua, menos vísceras y mariscos, sin alcohol.',
  k: 'Potasio: plátano, papa, palta, tomate y verduras (si está bajo). Si está alto, nada de suplementos de potasio.', na: 'Sodio: no tomar mucha agua sin sales; usar sal yodada con moderación.', mg: 'Magnesio: frutos secos, cacao amargo, avena y verduras verdes.', ca: 'Calcio: lácteos, yogur, kéfir y sardinas.',
  vitd: 'Vitamina D: 15 minutos de sol al día, huevo y pescado; el suplemento lo indica el médico.', b12: 'B12: huevos, lácteos, carne y pescado.',
  hto: 'Sangre espesa: 3–4 litros de agua al día, cuidado con la sauna y la deshidratación del peak week.', ck: 'Músculo: hidratación, sueño 8 h y 48–72 h de descanso del grupo muscular más castigado.', pcr: 'Inflamación: dormir bien, omega-3, frutas y verduras de colores, y revisar lesiones.',
};
function recomendaciones(ev) {
  const { filas, ctx } = ev, malos = filas.filter(x => x.t !== 'v'), al = [], hi = [], en = [], med = [];
  for (const x of malos) { const r = REC_ALIM[x.k]; if (r && !al.includes(r)) al.push(r); if (x.t === 'r') med.push(`${x.n}: ${x.v} ${x.u}. ${x.nota}`); }
  hi.push(`Agua: ${ctx.peso ? Math.round(ctx.peso * 0.035 * 10) / 10 + '–' + Math.round(ctx.peso * 0.04 * 10) / 10 + ' litros al día' : '35–40 ml por kg de peso al día'}, más en días de entreno y calor.`);
  if (filas.some(x => ['hto', 'crea', 'urea', 'bun', 'na', 'k'].includes(x.k) && x.t !== 'v')) hi.push('Agregar sales (una pizca de sal o un electrolito) cuando entrena mucho o suda mucho.');
  if (ctx.kcal && ctx.kcalAnt && ctx.kcal < ctx.kcalAnt * 0.95) al.push(`Está en déficit (${fmt(ctx.kcal, 0)} kcal desde ${fmtF(ctx.dietaDesde)}): priorizar alimentos densos en nutrientes (huevos, carne, pescado, verduras de colores, frutas) para no perder hierro, B12 ni vitamina D.`);
  if (!al.length) al.push('Mantener la dieta actual: los análisis acompañan bien al plan. Seguir con variedad de verduras, frutas y proteína de calidad.');
  if (ev.rojos.some(x => ['hto', 'alt', 'k', 'crea', 'tfg'].includes(x.k))) en.push('Hasta ver al médico: bajar la intensidad, sin sauna ni deshidratación y sin entrenar al fallo.');
  if (filas.some(x => x.k === 'ck' && x.t !== 'v')) en.push('Antes del próximo análisis: 72 h sin entreno pesado de pierna para que la CK y la AST salgan reales.');
  if (ctx.acwr && ctx.acwr.r > 1.3) en.push('La carga de la semana está alta frente a su promedio: conviene una semana más suave.');
  en.push('Dormir 7–9 horas: es cuando se recuperan el músculo, las hormonas y el hígado.');
  if (ctx.prods && Object.keys(ctx.prods).length) med.push('Mostrar al médico la lista completa de lo que toma, para que interprete bien los resultados y pida los controles adecuados.');
  if (!med.length) med.push('Nada urgente. Llevar este informe al próximo control de rutina.');
  return { al, hi, en, med };
}
function proximoAnalisis(cid) { const c = S.clientes[cid], u = analisisDe(cid).pop(); if (!u) return null; const sem = +c?.salud?.cada || (Object.keys(productosDe(cid)).length ? 10 : 24); return new Date(+new Date(u.fecha + 'T12:00') + sem * 7 * 864e5).toISOString().slice(0, 10); }
// --- subir un análisis ---
async function subirAnalisis(cid, file) {
  const c = S.clientes[cid]; if (!c) return; let lect = { fecha: '', valores: [] };
  try {
    if (/\.pdf$/i.test(file.name) || file.type === 'application/pdf') {
      toast('🩺 Leyendo el análisis en tu equipo…', 20000); const lin = await textoLab(file);
      if (lin.join('').replace(/\s/g, '').length < 30) { toast('Ese PDF es una imagen escaneada: lo leo como foto.', 4000); return subirAnalisisFoto(cid, await pdfAFoto(file)); }
      lect = leerValoresLab(lin, c.sexo);
    } else if (/^image\//.test(file.type)) return subirAnalisisFoto(cid, file);
    else return toast('Sube el análisis en PDF o como foto.');
  } catch (e) { return toast('No pude leer el archivo: ' + (e.message || e), 7000); }
  toast(`🩺 Encontré ${lect.valores.length} valores. Revísalos antes de guardar.`, 4000);
  editorAnalisis({ id: 'an' + nid(), tipo: 'analisis', cid, fecha: lect.fecha || C.hoy(), lab: '', valores: lect.valores });
}
async function pdfAFoto(file) {
  await cargarLib(LIB.pdfjs); pdfjsLib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';
  const pdf = await pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise, pg = await pdf.getPage(1), vp = pg.getViewport({ scale: 2 }), cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height;
  await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise; const b = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', 0.9)); return new File([b], 'analisis.jpg', { type: 'image/jpeg' });
}
async function subirAnalisisFoto(cid, file) {
  if (!iaLista()) { toast('Para leer fotos conecta la IA de Google en Ajustes. Mientras, carga los valores a mano.', 7000); return editorAnalisis({ id: 'an' + nid(), tipo: 'analisis', cid, fecha: C.hoy(), lab: '', valores: [] }); }
  if (!await siNo('🔒 Privacidad', (iacCfg().key && iacCfg().ok !== false ? 'Para leer una FOTO, la imagen completa se envía a Claude (no usa tus datos para entrenarse) y puede incluir el nombre de la clienta.' : 'Para leer una FOTO, la imagen completa se envía a la IA de Google y puede incluir el nombre de la clienta.') + ' Si tienes el PDF original, es mejor subir el PDF (se lee en tu equipo). ¿Enviar la foto igual?', 'Sí, leer la foto', 'No')) return;
  toast('🤖 Leyendo la foto del análisis…', 30000);
  try {
    const r = await iaPedir(`Lee este análisis de laboratorio. NO escribas el nombre del paciente ni datos personales. Responde JSON {"fecha":"AAAA-MM-DD o vacío","valores":[{"nombre":"nombre del examen tal cual","valor":número,"unidad":"","min":número o null,"max":número o null}]}. Incluye todos los exámenes con resultado numérico.`, { imagen: await achicarFoto(file, 1600), temp: 0, sensible: true });
    const vals = []; for (const x of r.valores || []) { const t = DICTADO.sinAcento(String(x.nombre || '')).toLowerCase(), m = SAL_CAT.find(m => m[4].test(t) && !(m[0] === 'hb' && /glicosilada|a1c|corpuscular/.test(t)) && !(m[0] === 'col' && /hdl|ldl/.test(t)) && !(m[0] === 'test' && /libre/.test(t))); if (!m || vals.some(v => v.k === m[0]) || numLab(x.valor) == null) continue; vals.push({ k: m[0], v: numLab(x.valor), u: x.unidad || '', ...(x.min != null ? { lo: +x.min } : {}), ...(x.max != null ? { hi: +x.max } : {}) }); }
    toast(`🩺 Encontré ${vals.length} valores. Revísalos antes de guardar.`, 4000);
    editorAnalisis({ id: 'an' + nid(), tipo: 'analisis', cid, fecha: /^\d{4}-\d{2}-\d{2}$/.test(r.fecha || '') ? r.fecha : C.hoy(), lab: '', valores: vals });
  } catch (e) { toast('IA: ' + (e.message || e), 7000); }
}
function editorAnalisis(an) {
  const c = S.clientes[an.cid]; an = JSON.parse(JSON.stringify(an));
  const fila = (x, i) => { const m = SAL_MAP[x.k]; return `<tr><td>${esc(m?.[1] || x.k)}</td><td><input type="number" step="any" inputmode="decimal" data-av="${i}|v" value="${x.v ?? ''}"></td><td><input data-av="${i}|u" value="${esc(x.u || m?.[3] || '')}" style="width:80px"></td><td><input type="number" step="any" data-av="${i}|lo" value="${x.lo ?? ''}" placeholder="${m ? (c.sexo === 'H' ? m[6] : m[5])[0] : ''}" style="width:70px"> – <input type="number" step="any" data-av="${i}|hi" value="${x.hi ?? ''}" placeholder="${m ? (c.sexo === 'H' ? m[6] : m[5])[1] : ''}" style="width:70px"></td><td><button class="mini del" data-adel="${i}">✕</button></td></tr>`; };
  const m = modal(`<h3>🩺 Análisis de ${esc(c.nombre)}</h3><p class="small mut" style="margin-top:0">Revisa que cada valor esté bien leído. El rango vacío usa el rango normal; si el laboratorio trae otro, ponlo. No se guarda su nombre ni su carnet.</p>
    <div class="row"><label style="max-width:180px">Fecha del análisis<input type="date" id="an-f" value="${an.fecha}"></label><label style="max-width:260px">Laboratorio (opcional)<input id="an-l" value="${esc(an.lab || '')}"></label></div>
    <div style="max-height:48vh;overflow:auto;margin:8px 0"><table class="pro-tb an-tb"><tr><th>Examen</th><th>Resultado</th><th>Unidad</th><th>Rango</th><th></th></tr><tbody id="an-rows">${an.valores.map(fila).join('')}</tbody></table></div>
    <div class="row"><select id="an-add" style="max-width:300px"><option value="">➕ Agregar examen…</option>${SAL_CAT.filter(x => !an.valores.some(v => v.k === x[0])).map(x => `<option value="${x[0]}">${esc(x[1])}</option>`).join('')}</select></div>
    <div class="row" style="margin-top:10px"><button class="pri" id="an-ok">💾 Guardar análisis</button><button data-cerrar>Cancelar</button></div>`, true);
  const repinta = () => { m.querySelector('#an-rows').innerHTML = an.valores.map(fila).join(''); };
  m.addEventListener('input', e => { const t = e.target.dataset.av; if (!t) return; const [i, k] = t.split('|'); an.valores[+i][k] = e.target.value === '' ? (k === 'u' ? '' : null) : k === 'u' ? e.target.value : +e.target.value; });
  m.addEventListener('click', e => { const b = e.target.closest('[data-adel]'); if (b) { an.valores.splice(+b.dataset.adel, 1); repinta(); } });
  m.querySelector('#an-add').onchange = e => { if (!e.target.value) return; an.valores.push({ k: e.target.value, v: null, u: SAL_MAP[e.target.value][3] }); e.target.value = ''; repinta(); };
  m.querySelector('#an-ok').onclick = async () => {
    an.fecha = m.querySelector('#an-f').value || C.hoy(); an.lab = m.querySelector('#an-l').value.trim(); an.valores = an.valores.filter(x => x.v != null && x.v !== '' && !isNaN(+x.v)).map(x => { const o = { k: x.k, v: +x.v, u: x.u || '' }; if (x.lo != null && x.lo !== '') o.lo = +x.lo; if (x.hi != null && x.hi !== '') o.hi = +x.hi; return o; });
    if (!an.valores.length) return toast('No hay valores para guardar.'); an.titulo = 'Análisis ' + fmtF(an.fecha); delete an.ia;
    await put('documentos', an); cerrar(); SAL_VER = an.id; pintarSaludDonde();
    if (iaLista()) { toast('✅ Análisis guardado · 🤖 la IA lo está revisando con todo su historial…', 30000); try { const ia = await iaSalud(an); await put('documentos', { ...S.documentos[an.id], ia }); toast('✅ La IA terminó de revisar el análisis'); } catch (e) { toast('IA: ' + (e.message || e) + ' · puedes tocar «🤖 Análisis profesional con IA» después', 7000); } pintarSaludDonde(); }
    else toast('✅ Análisis guardado. Conecta la IA en Ajustes para el análisis profesional.', 6000);
  };
}
// --- protocolo / ciclos (Atletas Pro y ficha) ---
async function subirProtocolo(cid, files) {
  for (const f of files) {
    toast(`📁 Leyendo ${f.name}…`, 20000); let texto = '', th = '', fid = '';
    try {
      if (/\.xlsx?$/i.test(f.name)) { await cargarLib(LIB.xlsx); const wb = XLSX.read(await f.arrayBuffer()); texto = wb.SheetNames.map(n => XLSX.utils.sheet_to_csv(wb.Sheets[n], { FS: ' | ' })).join('\n'); }
      else if (/^image\//.test(f.type)) { const big = await blobAUrl(await comprimir(f, 1400, 0.85)); th = await blobAUrl(await comprimir(urlABlob(big), 300, 0.8)); fid = nid(); await putFoto({ id: fid, data: big, cid }); }
      else texto = await leerArchivoTexto(f);
    } catch (e) { toast('No pude leer ' + f.name + ': ' + (e.message || e), 6000); continue; }
    texto = String(texto || '').replace(/\s+\n/g, '\n').slice(0, 8000);
    let productos = [], desde = '', hasta = '';
    if (iaLista()) { try { const r = await iaPedir(`Este es el protocolo/ciclo de un atleta (texto o foto). Lista SOLO los nombres de los productos, suplementos o fármacos que aparecen y las fechas de inicio y fin si están. NO des dosis ni recomendaciones. JSON {"productos":["nombre"],"desde":"AAAA-MM-DD o vacío","hasta":"AAAA-MM-DD o vacío"}.${texto ? '\n\nTEXTO:\n' + texto.slice(0, 5000) : ''}`, fid ? { imagen: await achicarFoto(f, 1400), temp: 0, sensible: true } : { temp: 0, sensible: true }); productos = (r.productos || []).map(String).slice(0, 40); desde = r.desde || ''; hasta = r.hasta || ''; } catch (e) {} }
    if (!productos.length) { const tx = DICTADO.sinAcento(texto).toLowerCase(); productos = PROD_KW.filter(([, , re]) => re.test(tx)).map(([, n]) => n); }
    await put('documentos', { id: 'pt' + nid(), tipo: 'protocolo', cid, fecha: C.hoy(), titulo: f.name.replace(/\.[^.]+$/, ''), archivo: f.name, texto, productos, desde, hasta, foto: fid ? { id: fid, thumb: th } : null });
  }
  toast('✅ Ciclo guardado. Pacman lo usa para leer sus análisis.'); pintarSaludDonde();
}

// ---------- 🌟 INFORME GENERAL: análisis + ciclo + dieta + entreno + evolución + competencia ----------
const infGeneralDe = cid => Object.values(S.documentos || {}).filter(d => d.tipo === 'infgeneral' && d.cid === cid).sort((a, b) => (b.creado || '').localeCompare(a.creado || ''))[0];
function firmaGeneral(cid) { const c = S.clientes[cid], an = analisisDe(cid).pop(), d = Object.values(S.dietas).filter(x => x.cid === cid).sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''))[0]; return [an?.id, an?.valores?.length, protocolosDe(cid).map(p => p.id).join(','), (c.salud?.protocolo || '').length, d?.id, evalsDe(cid).length].join('|'); }
function datosGenerales(cid) {
  const c = S.clientes[cid], an = analisisDe(cid).pop(), ev = an ? evaluarAnalisis(an) : null, ctx = contextoSalud(cid), evs = evalsDe(cid).filter(e => e.fecha);
  const med = k => { const l = evs.map(e => ipNum(e[k])).filter(x => x != null); return l.length ? { inicio: l[0], hoy: l[l.length - 1] } : null; };
  const d = Object.values(S.dietas).filter(x => x.cid === cid).sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''))[0];
  const dietaTxt = d ? (d.dias || []).slice(0, 2).map(x => (x.nombre || '') + ': ' + (x.comidas || []).filter(cm => cm.items?.length).map(cm => cm.nombre + ' ' + cm.items.map(txtItem).join(' + ')).join(' | ')).join('\n').slice(0, 1500) : '';
  const cb = sesionesEnt(cid).length ? cubos(cid, 'mes') : null;
  return { sexo: c.sexo === 'H' ? 'hombre' : 'mujer', edad: ctx.edad, compite: c.tipo === 'comp', categoria: c.cat || '', etapa: ctx.etapa, semanas_para_competir: ctx.sem, objetivo: (C.OBJETIVOS[c.objetivo] || [''])[0],
    evolucion: { peso: med('peso'), grasa: med('grasa'), cintura: med('cintura'), cadera_gluteo: med('gluteo'), evaluaciones: evs.length, desde: evs[0]?.fecha || '' },
    dieta: d ? { kcal: kcalDieta(d), kcal_anterior: ctx.kcalAnt, desde: d.fecha, ejemplo: dietaTxt } : null, cumplimiento_dieta_7d: cumplSemana(cid),
    entrenamiento: cb ? { lectura: lecturaPeriodo(cid, cb), sesiones_mes: cb.reduce((a, x) => a + x.n, 0), carga_semanal_vs_promedio: ctx.acwr ? Math.round(ctx.acwr.r * 100) / 100 : null } : null,
    ciclo_menstrual: ctx.fase ? `día ${ctx.fase.dia}, fase ${ctx.fase.fase}` : null,
    analisis: an ? { fecha: an.fecha, resultados: ev.filas.map(x => ({ examen: x.n, valor: x.v, unidad: x.u, rango: x.ref, anterior: x.ant, estado: { v: 'normal', a: 'vigilar', r: 'alerta' }[x.t] })) } : null,
    productos: Object.values(ctx.prods), protocolo_notas: (c.salud?.protocolo || '').slice(0, 800), protocolo_archivos: protocolosDe(cid).slice(0, 3).map(p => ({ archivo: p.titulo, productos: p.productos, desde: p.desde, hasta: p.hasta, texto: (p.texto || '').slice(0, 1200) })) };
}
async function iaGeneral(cid) {
  const datos = datosGenerales(cid);
  const r = await iaPedir(`Eres el preparador de élite de este atleta: médico deportólogo, nutricionista deportivo y entrenador de fisicoculturismo a la vez. Con TODO lo que sigue (análisis de sangre, ciclo/productos que usa, dieta, entrenamiento, evolución de medidas y su competencia) arma un INFORME GENERAL claro, bonito y fácil de entender, en español sencillo (sin palabras técnicas sin explicar).
TONO: motivador, cercano y de equipo. NO juzgues ni cuestiones su protocolo ni sus decisiones: el objetivo es cuidar su salud para que llegue a tarima en su mejor versión. Empieza por lo que está bien.
LÍMITES: no recomiendes dosis, ciclos, cambios de fármacos ni sustancias nuevas; para eso: "conversarlo con el médico". En suplementos solo básicos de salud (omega-3, vitamina D, magnesio, electrolitos, etc.) y siempre "según indique el médico" cuando haga falta.
Usa los números reales que te doy. Responde JSON:
{"titular":"frase motivadora corta","estado":"5-7 líneas: cómo está hoy, cruzando todo","fortalezas":["4-6 cosas que están muy bien"],"cuidar":[{"tema":"corto","que_pasa":"explicado simple","por_que":"posible causa (entreno, dieta, etapa o protocolo) sin juzgar","que_hacer":"acción concreta"}],"alimentacion":["4-7 recomendaciones concretas con alimentos de Bolivia"],"hidratacion":["2-3"],"suplementos_basicos":["0-4"],"entrenamiento":["3-5"],"descanso":["2-3"],"plan_4_semanas":[{"semana":"Semana 1","foco":"","acciones":["2-4"]}],"controles":["exámenes o controles a pedir y cuándo"],"senales_alerta":["síntomas para avisar de inmediato"],"coach_detalle":"8-12 líneas técnicas SOLO para el entrenador: lectura fina de cada valor relevante, relación con su protocolo, etapa, déficit y carga, tendencias frente al análisis anterior y riesgos a prevenir","vigilancia":[{"que":"marcador, signo o síntoma","por_que":"relación con su protocolo, dieta o entreno","cada_cuanto":"frecuencia de control"}],"cliente":{"titular":"","mensaje":"4-6 líneas para el atleta, SIN mencionar fármacos ni productos","consejos":["4-6 consejos simples"]},"atleta":{"titular":"frase motivadora para ella","estado":"lo MISMO que 'estado' pero explicado como a alguien que no sabe de medicina ni de nutrición, 6-9 líneas, hablándole de tú","valores":[{"examen":"nombre EXACTO del examen como viene en resultados","significa":"1 frase: qué mide, con un ejemplo cotidiano","su_valor":"1 frase: qué quiere decir SU resultado y si está bien"}],"cuidar":[{"tema":"","que_pasa":"","por_que":"","que_hacer":""}],"alimentacion":[],"hidratacion":[],"suplementos_basicos":[],"entrenamiento":[],"descanso":[],"plan_4_semanas":[{"semana":"","foco":"","acciones":[]}],"controles":["los mismos controles explicados: qué examen es y para qué sirve"],"senales_alerta":[],"glosario":[{"termino":"palabra técnica usada","significa":"explicación en 1 frase simple"}]}}
VERSIÓN ATLETA ("atleta"): debe tener EXACTAMENTE la misma información que la del coach (todos los valores de "resultados", todos los puntos a cuidar, el mismo plan y los mismos controles), solo que traducida a palabras simples para que la atleta entienda su propio cuerpo, con tono motivador y sin asustar. Cada recomendación con el "para qué". En "por_que" explica la causa en palabras simples; si la causa es el protocolo, NUNCA nombres productos ni fármacos: di "lo que usamos en la preparación". Explica toda sigla (T3, TGO, HDL, LDL, VLDL...) y ponla en el glosario.
DATOS: ${JSON.stringify(datos)}`, { temp: 0.4, sensible: true, largo: true });
  const L = (a, n = 8) => (Array.isArray(a) ? a : []).map(x => typeof x === 'string' ? x : JSON.stringify(x)).filter(Boolean).slice(0, n);
  return { titular: String(r.titular || ''), estado: String(r.estado || ''), fortalezas: L(r.fortalezas), cuidar: (r.cuidar || []).slice(0, 6).map(x => ({ tema: String(x.tema || ''), que_pasa: String(x.que_pasa || ''), por_que: String(x.por_que || ''), que_hacer: String(x.que_hacer || '') })),
    alimentacion: L(r.alimentacion), hidratacion: L(r.hidratacion, 4), suplementos: L(r.suplementos_basicos, 5), entrenamiento: L(r.entrenamiento, 6), descanso: L(r.descanso, 4), plan: (r.plan_4_semanas || []).slice(0, 4).map(x => ({ semana: String(x.semana || ''), foco: String(x.foco || ''), acciones: L(x.acciones, 5) })),
    controles: L(r.controles, 8), alertas: L(r.senales_alerta, 8), detalle: String(r.coach_detalle || ''), vigilancia: (r.vigilancia || []).slice(0, 12).map(x => ({ que: String(x.que || ''), por_que: String(x.por_que || ''), cada: String(x.cada_cuanto || '') })), cliente: { titular: String(r.cliente?.titular || ''), mensaje: String(r.cliente?.mensaje || ''), consejos: L(r.cliente?.consejos, 7) }, atleta: atletaDe(r.atleta, L) };
}
function atletaDe(a, L) {
  if (!a || typeof a !== 'object') return null; const S_ = x => String(x || '');
  return { titular: S_(a.titular), estado: S_(a.estado), valores: (a.valores || []).slice(0, 60).map(x => ({ examen: S_(x.examen), significa: S_(x.significa), su_valor: S_(x.su_valor) })), cuidar: (a.cuidar || []).slice(0, 8).map(x => ({ tema: S_(x.tema), que_pasa: S_(x.que_pasa), por_que: S_(x.por_que), que_hacer: S_(x.que_hacer) })),
    alimentacion: L(a.alimentacion), hidratacion: L(a.hidratacion, 4), suplementos: L(a.suplementos_basicos, 5), entrenamiento: L(a.entrenamiento, 6), descanso: L(a.descanso, 4), plan: (a.plan_4_semanas || []).slice(0, 4).map(x => ({ semana: S_(x.semana), foco: S_(x.foco), acciones: L(x.acciones, 5) })),
    controles: L(a.controles, 8), alertas: L(a.senales_alerta, 8), glosario: (a.glosario || []).slice(0, 16).map(x => ({ t: S_(x.termino), s: S_(x.significa) })).filter(x => x.t && x.s) };
}
// sin IA: armado con las reglas de Pacman
const VIGILA = { andro: [['Hematocrito y hemoglobina', 'los andrógenos espesan la sangre', 'cada 6–8 semanas'], ['HDL y LDL', 'bajan el colesterol bueno', 'cada 8 semanas'], ['Presión arterial', 'puede subir', 'semanal']], oral: [['TGO, TGP y GGT (hígado)', 'los orales cargan el hígado', 'cada 6 semanas'], ['HDL', 'los orales lo bajan mucho', 'cada 6–8 semanas']], diur: [['Potasio y sodio', 'los diuréticos los alteran', 'antes y durante su uso'], ['Creatinina', 'deshidratación', 'antes y durante su uso']], tiro: [['TSH y T4 libre', 'hormona tiroidea externa', 'cada 6–8 semanas'], ['Pulso en reposo', 'puede subir', 'diario']], clen: [['Pulso y presión', 'acelera el corazón', 'diario'], ['Potasio', 'puede bajar', 'cada 4–6 semanas']], gh: [['Glucosa y HbA1c', 'la GH sube el azúcar', 'cada 8 semanas']], insu: [['Glucosa', 'riesgo de bajones', 'diario en la fase de uso']], glp: [['Glucosa y apetito', 'baja el apetito y la glucosa', 'cada control']], estr: [['Estradiol y lípidos', 'cambia el balance hormonal', 'cada 8 semanas']] };
function vigilanciaLocal(cid) { const p = productosDe(cid), out = []; for (const k of Object.keys(p)) for (const [que, por_que, cada] of VIGILA[k] || []) if (!out.some(x => x.que === que)) out.push({ que, por_que, cada }); return out; }
function generalLocal(cid) {
  const c = S.clientes[cid], an = analisisDe(cid).pop(), ev = an ? evaluarAnalisis(an) : null, rec = ev ? recomendaciones(ev) : { al: [], hi: [], en: [], med: [] }, n1 = separarNombre(c)[0];
  const fort = ev ? ev.sis.filter(x => x.t === 'v').map(x => `${x.n}: todo en orden`) : []; const g = datosGenerales(cid).evolucion;
  if (g.grasa && g.grasa.hoy < g.grasa.inicio) fort.unshift(`Bajaste ${Math.round((g.grasa.inicio - g.grasa.hoy) * 10) / 10} % de grasa desde que empezamos`);
  return { titular: `${n1}, vas por muy buen camino 💪`, estado: ev ? `Revisamos ${ev.filas.length} valores de tu análisis del ${fmtF(an.fecha)} junto con tu dieta y tu entrenamiento. ${ev.rojos.length ? 'Hay ' + ev.rojos.length + ' punto(s) para ver con el médico pronto.' : 'No hay alertas rojas.'} ${ev.amarillos.length ? 'Hay ' + ev.amarillos.length + ' detalle(s) que vamos a cuidar.' : ''}` : 'Todavía no hay análisis cargado.',
    fortalezas: fort.slice(0, 6), cuidar: ev ? [...ev.rojos, ...ev.amarillos].slice(0, 6).map(x => ({ tema: x.n.split(' (')[0], que_pasa: `Salió ${x.v} ${x.u} (rango ${x.ref}).`, por_que: '', que_hacer: x.nota })) : [],
    alimentacion: rec.al, hidratacion: rec.hi, suplementos: [], entrenamiento: rec.en, descanso: ['Dormir 7–9 horas y un día completo de descanso por semana.'],
    plan: [{ semana: 'Semana 1', foco: 'Agua y orden', acciones: [rec.hi[0], 'Seguir la dieta al pie de la letra y anotar cómo se siente.'].filter(Boolean) }, { semana: 'Semana 2', foco: 'Alimentación que cuida', acciones: rec.al.slice(0, 2) }, { semana: 'Semana 3', foco: 'Recuperación', acciones: [...rec.en.slice(0, 1), 'Dormir 7–9 horas todos los días.'] }, { semana: 'Semana 4', foco: 'Control', acciones: ['Nueva evaluación de medidas y fotos.', ev && (ev.rojos.length || ev.amarillos.length) ? 'Repetir los valores a vigilar (y 72 h sin pierna pesada antes del análisis).' : 'Mantener el plan.'] }].map(w => ({ ...w, acciones: w.acciones.filter(Boolean) })), detalle: ev ? ev.filas.filter(x => x.t !== 'v').map(x => `${x.n}: ${x.v} ${x.u} (rango ${x.ref}${x.ant != null ? ', antes ' + x.ant : ''}). ${x.nota}`).join('\n') : '', vigilancia: vigilanciaLocal(cid), controles: rec.med, alertas: ['Orina muy oscura, dolor muscular fuerte o hinchazón', 'Palpitaciones, dolor de pecho o falta de aire', 'Dolor de cabeza fuerte o visión borrosa', 'Piel u ojos amarillos'],
    cliente: { titular: `${n1}, vas por muy buen camino 💪`, mensaje: 'Tu cuerpo está respondiendo al trabajo. Vamos a cuidar algunos detalles de alimentación, agua y descanso para que llegues en tu mejor versión.', consejos: [] } };
}
async function hacerGeneral(cid, conIA) {
  let data, ia = false;
  if (conIA && iaLista()) { try { data = await iaGeneral(cid); ia = true; } catch (e) { toast('IA: ' + (e.message || e) + ' · lo armo con las reglas de Pacman', 6000); } }
  if (!data) data = generalLocal(cid);
  const doc = { id: 'ig' + nid(), tipo: 'infgeneral', cid, fecha: C.hoy(), creado: new Date().toISOString(), titulo: 'Informe general ' + fmtF(C.hoy()), firma: firmaGeneral(cid), ia, data };
  const viejo = infGeneralDe(cid); if (viejo) await del('documentos', viejo.id).catch(() => {});
  await put('documentos', doc); return doc;
}
// para la atleta: quita toda frase que mencione productos, fármacos o protocolo
const RE_FARMA = /andr[oó]gen|esteroid|anab[oó]lic|oral(es)?\b|oxandrol|anavar|winstrol|estanozol|dianabol|turinabol|trembol|nandrol|testosterona (ex|inyect)|enantato|cipionato|propionato|sustanon|boldenon|masteron|primobolan|clenbuter|diur[eé]tic|furosemid|espironol|t3\b|liotiron|levotirox|hormona tiroidea|hormona de crecimiento|\bgh\b|insulina|hcg|anastrozol|letrozol|tamoxif|clomif|protocolo|ciclo de|f[aá]rmac|qu[ií]mica/i;
const limpiarAtleta = t => String(t || '').split(/(?<=[.!?])\s+/).filter(x => !RE_FARMA.test(x)).join(' ').trim();
const limpiarLista = l => (l || []).map(limpiarAtleta).filter(Boolean);
// versión atleta completa: solo saca NOMBRES de productos/fármacos (deja los exámenes como T3 o insulina)
const RE_PROD = /andr[oó]gen|esteroid|\borales?\b|anab[oó]lic|oxandrol|anavar|winstrol|estanozol|dianabol|turinabol|trembol|nandrol|testosterona (ex|inyect)|enantato|cipionato|propionato|sustanon|boldenon|masteron|primobolan|clenbuter|yohimb|furosemid|espironol|liotiron|levotirox|cytomel|t3 (extern|ex[oó]gen|que (us|tom))|hormona tiroidea extern|hormona de crecimiento|\bgh\b|\bhcg\b|anastrozol|letrozol|tamoxif|clomif|tirzepat|semaglut|f[aá]rmac/i;
const limpiarProd = t => String(t || '').split(/(?<=[.!?])\s+/).filter(x => !RE_PROD.test(x)).join(' ').trim();
async function pdfGeneral(doc, modo, version, opc = {}) {
  const c = S.clientes[doc.cid], ctx = contextoSalud(doc.cid), an = analisisDe(doc.cid).pop(), ev = an ? evaluarAnalisis(an) : null, coach = version !== 'cliente', g = datosGenerales(doc.cid).evolucion, D = doc.data;
  const info = [['EDAD', ctx.edad ? ctx.edad + ' años' : '—'], ['ETAPA', ctx.etapa || (ctx.comp ? 'Competidora' : 'Entrena')], ['COMPETENCIA', ctx.sem != null ? (ctx.sem > 0 ? `faltan ${ctx.sem} sem` : 'ya compitió') : '—'], ['DIETA', ctx.kcal ? fmt(ctx.kcal, 0) + ' kcal' : '—']];
  const evo = [g.peso && ['⚖ Peso', `${g.peso.inicio} → ${g.peso.hoy} kg`], g.grasa && ['🔥 % graso', `${g.grasa.inicio} → ${g.grasa.hoy} %`], g.cintura && ['📏 Cintura', `${g.cintura.inicio} → ${g.cintura.hoy} cm`], g.cadera_gluteo && ['🍑 Glúteo', `${g.cadera_gluteo.inicio} → ${g.cadera_gluteo.hoy} cm`]].filter(Boolean);
  const o = { cliente: c.nombre, sexo: c.sexo === 'H' ? 'H' : 'M', cel: cfg().telLibro || '62275500', coach, fecha: fmtF(doc.fecha), info, evo, sistemas: ev?.sis || [],
    titular: coach ? D.titular : limpiarAtleta(D.cliente?.titular || D.titular), estado: coach ? D.estado : limpiarAtleta(D.cliente?.mensaje || D.estado), fortalezas: coach ? D.fortalezas : limpiarLista(D.fortalezas), cuidar: D.cuidar.map(x => coach ? x : { tema: x.tema, que_pasa: limpiarAtleta(x.que_pasa), por_que: '', que_hacer: limpiarAtleta(x.que_hacer) }),
    recs: [['🍽 Alimentación', D.alimentacion], ['💧 Hidratación', D.hidratacion], ['💊 Suplementos básicos', D.suplementos], ['🏋 Entrenamiento', D.entrenamiento], ['😴 Descanso', D.descanso]].map(([t, l]) => [t, coach ? l : limpiarLista(l)]).filter(x => x[1]?.length),
    plan: coach ? D.plan : D.plan.map(w => ({ semana: w.semana, foco: limpiarAtleta(w.foco), acciones: limpiarLista(w.acciones) })), controles: D.controles, alertas: D.alertas, consejos: coach ? [] : limpiarLista(D.cliente?.consejos || []), productos: coach ? Object.values(ctx.prods) : [],
    detalle: coach ? (D.detalle || '') : '', vigilancia: coach ? (D.vigilancia?.length ? D.vigilancia : vigilanciaLocal(doc.cid)) : [], notaProt: coach ? (c.salud?.protocolo || '') : '',
    tabla: coach && ev ? Object.entries(SISTEMAS).map(([k, n]) => ({ n, filas: ev.filas.filter(x => x.sis === k).map(x => ({ n: x.n, v: x.v, u: x.u, ref: x.ref, ant: x.ant, t: x.t, nota: x.t !== 'v' ? x.nota : '' })) })).filter(g => g.filas.length) : [], prox: proximoAnalisis(doc.cid) ? fmtF(proximoAnalisis(doc.cid)) : '' };
  if (!coach) atletaCompleto(o, doc, ev, !!opc.productos, ctx);
  await cargarLib(LIB.h2c); const pags = DISENOS.informeGeneral(o), out = [], box = $('#render');
  try { await Promise.all(['800 16px Manrope', '500 16px Inter', '700 16px "Barlow Condensed"', 'italic 900 16px Montserrat'].map(f => document.fonts.load(f))); } catch (e) {}
  for (const h of pags) { box.innerHTML = h; await Promise.all([...box.querySelectorAll('img')].map(im => im.complete ? 0 : new Promise(ok => { im.onload = im.onerror = ok; }))); const cv = await aCanvas(box.querySelector('.ip'), 2); cv._ancho = 1024; out.push(cv); }
  box.innerHTML = ''; if (modo === 'canvas') return out;
  const nom = `${coach ? 'Informe coach' : 'Informe atleta'} ${c.nombre} ${doc.fecha}`.replace(/[^\p{L}\p{N} ._-]/gu, ''), txt = `Hola ${separarNombre(c)[0]} 👋, aquí tienes tu informe general 🌟💪`;
  if (modo === 'img') { for (let i = 0; i < out.length; i++) await descargar(await new Promise(ok => out[i].toBlob(ok, 'image/jpeg', 0.92)), `${nom} ${i + 1}.jpg`); if (!coach) waTexto(c, txt); return; }
  const pdf = await pdfLibro(out); if (modo === 'ver' || coach) return descargar(pdf, nom + '.pdf');
  return enviarArchivo(c, pdf, nom + '.pdf', txt);
}
// versión atleta: la MISMA información que la del coach, explicada en palabras simples
function atletaCompleto(o, doc, ev, conProd, ctx) {
  const D = doc.data, A = D.atleta, lim = conProd ? (t => String(t || '')) : limpiarProd, limL = l => (l || []).map(lim).filter(Boolean);
  o.completo = true; o.productos = conProd ? Object.values(ctx.prods) : []; o.fortalezas = limL(D.fortalezas);
  const exp = {}; for (const v of A?.valores || []) exp[C.norm(v.examen)] = v;
  const buscaExp = n => { const k = C.norm(n); if (exp[k]) return exp[k]; const k1 = C.norm(n.split(' (')[0]); return Object.entries(exp).find(([e]) => e.includes(k1) || k1.includes(e))?.[1]; };
  o.tablaAtl = ev ? Object.entries(SISTEMAS).map(([k, n]) => ({ n, filas: ev.filas.filter(x => x.sis === k).map(x => { const e = buscaExp(x.n); return { n: x.n, v: x.v, u: x.u, ref: x.ref, t: x.t, sig: lim(e?.significa || ''), suyo: lim(e?.su_valor || (x.t !== 'v' ? x.nota : '')) }; }) })).filter(g => g.filas.length) : [];
  if (!A) { o.cuidar = D.cuidar.map(x => ({ tema: x.tema, que_pasa: lim(x.que_pasa), por_que: lim(x.por_que), que_hacer: lim(x.que_hacer) })); o.recs = [['🍽 Alimentación', D.alimentacion], ['💧 Hidratación', D.hidratacion], ['💊 Suplementos básicos', D.suplementos], ['🏋 Entrenamiento', D.entrenamiento], ['😴 Descanso', D.descanso]].map(([t, l]) => [t, limL(l)]).filter(x => x[1].length); o.plan = D.plan.map(w => ({ ...w, foco: lim(w.foco), acciones: limL(w.acciones) })); o.controles = limL(D.controles); o.alertas = D.alertas; o.glosario = []; return; }
  o.titular = lim(A.titular || o.titular); o.estado = lim(A.estado || o.estado);
  o.cuidar = A.cuidar.map(x => ({ tema: lim(x.tema), que_pasa: lim(x.que_pasa), por_que: lim(x.por_que), que_hacer: lim(x.que_hacer) })).filter(x => x.tema);
  o.recs = [['🍽 Alimentación', A.alimentacion], ['💧 Hidratación', A.hidratacion], ['💊 Suplementos básicos', A.suplementos], ['🏋 Entrenamiento', A.entrenamiento], ['😴 Descanso', A.descanso]].map(([t, l]) => [t, limL(l)]).filter(x => x[1].length);
  o.plan = A.plan.map(w => ({ semana: w.semana, foco: lim(w.foco), acciones: limL(w.acciones) })); o.controles = limL(A.controles); o.alertas = limL(A.alertas).length ? limL(A.alertas) : D.alertas;
  o.glosario = A.glosario.filter(g => conProd || !RE_PROD.test(g.t + ' ' + g.s)); o.consejos = [];
}
function menuGeneral(doc) {
  const c = S.clientes[doc.cid], hayDieta = !!ultimaDieta(doc.cid);
  const m = modal(`<h3>📘 Informe final · ${esc(c.nombre)}</h3><p class="small mut" style="margin-top:0">Hecho el ${fmtF(doc.fecha)}${doc.ia ? ' con IA' : ' con las reglas de Pacman'}.</p>
    <div class="sal-ver"><label><input type="radio" name="gv" value="coach" checked> <b>🔒 Coach</b><small>Todo al detalle y técnico: lectura fina, todos los valores con nota, mapa de vigilancia por producto, controles y plan. Solo se descarga.</small></label><label><input type="radio" name="gv" value="cliente"> <b>💪 Atleta</b><small>La MISMA información, explicada en palabras simples: cada valor con lo que significa, cada punto con su causa y qué hacer, su plan, sus controles y un glosario.</small></label></div>
    <label class="small" id="gv-prod" style="display:none;margin-top:8px"><input type="checkbox" id="gv-p"> Mostrar nombres de productos en la versión atleta</label>
    <div style="display:grid;gap:10px;margin-top:10px"><button class="pri big" data-gm="pdf" style="background:#25a35a;border-color:#25a35a">📖 PDF en libro (WhatsApp)</button><button data-gm="img">🖼 Imágenes (una por página)</button><button data-gm="ver">👀 Ver / descargar el PDF</button>
    <div class="card" style="margin:4px 0 0;padding:10px 12px;background:#f6efd9"><b>✨ Cambios sugeridos por el informe</b><div class="row" style="margin-top:8px">${hayDieta ? '<button data-gm="dieta" style="background:#d9480f;border-color:#d9480f;color:#fff">🩺 Ajustar su dieta según el análisis</button>' : '<span class="small mut">Sin dieta cargada para ajustar.</span>'}<button data-gm="ent">🏋 Enfoque de entreno a su ficha</button></div></div>
    <button data-cerrar>Cancelar</button></div>`);
  m.addEventListener('change', () => { m.querySelector('#gv-prod').style.display = m.querySelector('input[name=gv]:checked').value === 'cliente' ? '' : 'none'; });
  m.onclick = async e => { const b = e.target.closest('[data-gm]'); if (!b) return; const v = m.querySelector('input[name=gv]:checked').value, k = b.dataset.gm;
    if (k === 'dieta') { cerrar(); return ajusteDietaAnalisis(doc.cid); }
    if (k === 'ent') { const D = doc.data, cc = S.clientes[doc.cid]; await put('clientes', { ...cc, salud: { ...(cc.salud || {}), enfoque: { fecha: C.hoy(), entreno: D.entrenamiento || [], descanso: D.descanso || [], controles: D.controles || [] } } }); toast('✅ Guardado en su ficha: lo verás al registrar sus entrenos', 5000); return; }
    cerrar(); toast('📘 Armando el informe final…', 30000); pdfGeneral(doc, k, v, { productos: m.querySelector('#gv-p').checked }).catch(er => toast('No se pudo: ' + (er.message || er), 7000)); };
}
function htmlGeneral(cid) {
  const g = infGeneralDe(cid), viejo = g && g.firma !== firmaGeneral(cid), D = g?.data, an = analisisDe(cid).length;
  let h = `<div class="card ig-card" style="border:2px solid #d8b45a"><div class="row" style="align-items:center"><h3 style="margin:0">📘 Informe final</h3><span class="small mut">evaluaciones + análisis + ciclo + dieta + entreno + competencia</span></div>
    <p style="margin:6px 0 10px">${an ? 'Pacman junta <b>todo</b> lo de la clienta y arma el informe con IA: versión <b>coach</b> (técnica) o <b>atleta</b> (lo mismo, explicado para que ella entienda).' : 'Funciona mejor con su análisis cargado, pero ya puedes hacerlo con sus evaluaciones, dieta y entrenos.'}</p>
    ${viejo ? '<div class="pro-alerta pa-aviso">🔄 Hay datos nuevos desde el último informe: se actualiza solo al tocar el botón.</div>' : ''}
    <button class="pri big" data-sal="final" style="background:linear-gradient(135deg,#0d3f2b,#25a35a);border-color:#d8b45a;width:100%">📘 Informe final${iaLista() ? '' : ' (conecta la IA en Ajustes para el informe completo)'}</button>`;
  if (g) h += `<details style="margin-top:10px"><summary class="small" style="cursor:pointer;font-weight:700">👀 Vista rápida del último (${fmtF(g.fecha)}${g.ia ? ', con IA' : ''})</summary><p class="ig-tit">${esc(D.titular)}</p><p>${esc(D.estado).replace(/\n/g, '<br>')}</p>${D.cuidar.length ? D.cuidar.map(x => `<div class="ig-cu"><b>${esc(x.tema)}</b>${x.que_hacer ? `<div>👉 ${esc(x.que_hacer)}</div>` : ''}</div>`).join('') : ''}</details>`;
  return h + '</div>';
}
// --- pantalla Salud (en la ficha y en Atletas Pro) ---
let SAL_VER = '', SAL_BOX = null;
function pintarSaludDonde() { if (SAL_BOX && document.body.contains(SAL_BOX) && SAL_BOX.dataset.cid) renderSalud(SAL_BOX.dataset.cid, SAL_BOX); else if (VISTA === 'pro') renderPro(); else renderFicha(true); }
function renderSalud(cid, box) {
  const c = S.clientes[cid]; if (!c || !box) return; SAL_BOX = box; box.dataset.cid = cid;
  const ans = analisisDe(cid), ver = ans.find(a => a.id === SAL_VER) || ans[ans.length - 1], prox = proximoAnalisis(cid), prods = productosDe(cid), pts = protocolosDe(cid), sl = c.salud || {};
  let h = `<div class="row" style="margin:6px 0 12px;align-items:center"><label class="btn pri big" style="cursor:pointer;margin:0">📄 Subir análisis (PDF o foto)<input type="file" accept="application/pdf,image/*" class="vh" data-sal="file"></label><button data-sal="mano">✍ Cargar a mano</button>${prox ? `<span class="sal-prox${prox <= C.hoy() ? ' ya' : ''}">🗓 Próximo análisis: <b>${fmtF(prox)}</b>${prox <= C.hoy() ? ' · ¡toca!' : ''}</span>` : ''}</div>`;
  if (ver) {
    const ev = evaluarAnalisis(ver);
    h += `<div class="card sal-card"><div class="row" style="align-items:center"><h3 style="margin:0">🩺 Análisis del ${fmtF(ver.fecha)}${ver.lab ? ' · ' + esc(ver.lab) : ''}</h3>${ans.length > 1 ? `<select data-sal="ver" style="max-width:200px;margin-left:auto">${ans.slice().reverse().map(a => `<option value="${a.id}"${a.id === ver.id ? ' selected' : ''}>${fmtF(a.fecha)}</option>`).join('')}</select>` : ''}</div>
      <div class="sal-sis">${ev.sis.map(s => `<div class="sal-s s-${s.t}"><b>${s.n}</b><small>${esc(s.txt)}</small></div>`).join('')}</div>
      ${ev.rojos.length ? `<div class="pro-alerta pa-mal">🚨 ${ev.rojos.map(x => `<b>${esc(x.n)}</b> ${x.v} ${esc(x.u)}: ${esc(x.nota)}`).join('<br>🚨 ')}</div>` : ''}
      <table class="pro-tb sal-tb"><tr><th>Examen</th><th>Resultado</th><th>Rango</th><th>Antes</th><th></th></tr>${ev.filas.map(x => `<tr class="st-${x.t}"><td>${esc(x.n)}</td><td><b>${x.v}</b> <small>${esc(x.u)}</small></td><td><small>${esc(x.ref)}</small></td><td><small>${x.ant != null ? x.ant + (x.ant !== x.v ? (x.v > x.ant ? ' ↑' : ' ↓') : '') : '—'}</small></td><td><span class="dot d-${x.t}"></span></td></tr>${x.nota && x.t !== 'v' ? `<tr class="st-${x.t}"><td colspan="5" class="small">↳ ${esc(x.nota)}</td></tr>` : ''}`).join('')}</table>
      ${ver.ia ? htmlEquipoSalud(ver) : ''}
      <div class="row" style="margin-top:10px"><button data-sal="chat">💬 Conversar sobre este análisis</button><button data-sal="ia">🤖 ${ver.ia ? 'Rehacer' : 'Análisis profesional con'} IA</button><button data-sal="edit">✏ Corregir valores</button><button class="del" data-sal="del">🗑</button></div></div>`;
  } else h += '<p class="mut">Todavía no hay análisis. Sube el PDF que te mandó (se lee en tu equipo) o carga los valores a mano.</p>';
  h = htmlGeneral(cid) + h;
  h += `<div class="card"><h3 style="margin-top:0">📁 Ciclos, productos y protocolo <span class="small mut">🔒 solo tú lo ves; no va en el informe de la clienta</span></h3>
    <div class="row" style="align-items:center"><label class="btn big" style="cursor:pointer;margin:0">📁 Subir ciclo (foto, Excel, Word o PDF)<input type="file" multiple accept="image/*,application/pdf,.doc,.docx,.xls,.xlsx,.txt" class="vh" data-sal="prot"></label><label class="small" style="max-width:220px">Analizar cada<select data-sal="cada">${[[0, 'Automático'], [6, '6 semanas'], [8, '8 semanas'], [10, '10 semanas'], [12, '12 semanas'], [16, '16 semanas'], [24, '6 meses'], [52, '1 año']].map(([v, l]) => `<option value="${v}"${(+sl.cada || 0) === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label></div>
    <label style="margin-top:8px">Notas del protocolo actual (lo que usa ahora y desde cuándo)<textarea data-sal="proto" rows="2" placeholder="Ej: desde 01/11 · productos que usa · suplementos">${esc(sl.protocolo || '')}</textarea></label>
    ${Object.keys(prods).length ? `<div class="sal-prods">Pacman lo tiene en cuenta: ${Object.values(prods).map(p => `<span>${esc(p)}</span>`).join('')}</div>` : ''}
    ${pts.map(p => `<div class="pro-hs">${p.foto?.thumb ? `<img src="${p.foto.thumb}" style="width:54px;height:54px;object-fit:cover;border-radius:8px">` : '📄'}<b>${esc(p.titulo)}</b><span class="small">${fmtF(p.fecha)}${p.desde ? ' · desde ' + fmtF(p.desde) : ''}${p.hasta ? ' hasta ' + fmtF(p.hasta) : ''}</span><span class="small mut">${esc((p.productos || []).slice(0, 8).join(', '))}</span><button class="mini del" data-ptd="${p.id}">🗑</button></div>`).join('')}</div>
    ${ans.length >= 2 ? `<div class="card"><h3 style="margin-top:0">📈 Evolución</h3><div class="ip-gr" style="margin:0">${graficosSalud(cid).map(g => `<div class="ip-g"><b>${esc(g.l)}</b>${DISENOS.ipGraf(g.s, '')}</div>`).join('')}</div></div>` : ''}`;
  box.innerHTML = h;
}
function graficosSalud(cid) {
  const ans = analisisDe(cid), out = [];
  for (const k of ['hto', 'hdl', 'ldl', 'alt', 'ast', 'crea', 'ferr', 'glu', 'tg', 'hb', 'test', 'tsh']) { const s = ans.map(a => [a.fecha.slice(5).split('-').reverse().join('/'), a.valores.find(x => x.k === k)?.v]).filter(x => x[1] != null); if (s.length >= 2) out.push({ l: SAL_MAP[k][1] + ' (' + SAL_MAP[k][3] + ')', s }); if (out.length >= 6) break; }
  return out;
}
async function iaSalud(an) {
  const ev = evaluarAnalisis(an), c = ev.c, ctx = ev.ctx;
  const datos = { sexo: ev.sexo === 'H' ? 'hombre' : 'mujer', edad: ctx.edad, atleta: ctx.comp ? 'compite (fisicoculturismo)' : 'entrena en gimnasio', etapa: ctx.etapa, semanas_para_competir: ctx.sem, peso: ctx.peso, grasa: ctx.grasa, dieta_kcal: ctx.kcal, dieta_kcal_anterior: ctx.kcalAnt, dias_desde_ultimo_entreno: ctx.diasEntreno, fase_ciclo: ctx.fase?.fase || null, productos_que_usa: Object.values(ctx.prods), notas_protocolo: (c.salud?.protocolo || '').slice(0, 600),
    resultados: ev.filas.map(x => ({ examen: x.n, valor: x.v, unidad: x.u, rango: x.ref, anterior: x.ant, estado: { v: 'normal', a: 'vigilar', r: 'alerta' }[x.t] })) };
  const r = await iaPedir(`Eres médico deportólogo y nutricionista de atletas de fisicoculturismo, con enfoque de cuidado de la salud y reducción de riesgos. Analiza estos resultados de laboratorio de un atleta (datos anónimos) cruzándolos con su dieta, su entrenamiento, su etapa y los productos que usa. Interpreta con criterio de atleta (CK, AST, creatinina y urea suben por entrenamiento, masa muscular y proteína). Sé claro y honesto con los riesgos. NO recomiendes dosis, ciclos, cambios de fármacos ni sustancias nuevas: para eso deriva al médico. Español sencillo. TONO: motivador, respetuoso y de equipo; NO juzgues ni cuestiones las decisiones del atleta ni su protocolo: el objetivo es cuidar su salud para que siga compitiendo y rindiendo. Empieza resaltando lo que está bien.
Responde JSON {"resumen":["4-6 frases cortas del estado general"],"como":"un párrafo de 5-8 líneas: cómo lo ves cruzando análisis, dieta, entreno y protocolo","alimentacion":["3-6 recomendaciones de alimentación concretas"],"hidratacion":["1-3"],"entrenamiento":["2-4 sobre entreno y recuperación"],"medico":["lo que debe revisar el médico, controles a pedir"],"cliente":["4-6 frases simples para la clienta, SIN mencionar fármacos ni productos"]}
DATOS: ${JSON.stringify(datos)}`, { temp: 0.3, sensible: true });
  const L = a => (Array.isArray(a) ? a : []).map(String).filter(Boolean).slice(0, 8);
  return { resumen: L(r.resumen), como: String(r.como || ''), al: L(r.alimentacion), hi: L(r.hidratacion), en: L(r.entrenamiento), med: L(r.medico), cli: L(r.cliente), fecha: C.hoy() };
}
// 👥 los 3 asesores: lo que marques ☑ es lo que va en el informe de la clienta
const elegidos = (an, sec, lista) => { const e = (S.documentos[an.id] || an).envio?.[sec]; return e ? lista.filter((_, i) => e.includes(i)) : lista; };
function htmlEquipoSalud(an) {
  const ia = an.ia || {}, e = an.envio || {}, chk = (sec, i) => `<input type="checkbox" data-env="${sec}|${i}" ${!e[sec] || e[sec].includes(i) ? 'checked' : ''} style="width:20px;height:20px;flex:none;margin-top:2px" aria-label="Enviar a la clienta">`;
  const lista = (sec, arr, env) => (arr || []).map((t, i) => `<label style="display:flex;gap:8px;align-items:flex-start;margin:4px 0;font-weight:400;color:var(--ink)">${env ? chk(sec, i) : '<span style="width:20px;flex:none">•</span>'}<span>${esc(t)}</span></label>`).join('');
  const caja = (t, col, h) => `<div style="border-left:4px solid ${col};padding:8px 12px;margin-top:8px;border-radius:8px;background:light-dark(#fafafa,#1a1d21)"><b>${t}</b>${h}</div>`;
  return `<div style="margin-top:12px"><b>👥 Tu equipo revisó el análisis</b> <span class="mut small">· marca ☑ lo que quieres que vaya en el informe de ella (sin productos ni términos técnicos)</span>
    ${caja('🩺 Médico deportólogo', '#c92a2a', lista('', ia.resumen, 0) + (ia.med?.length ? `<div class="small mut" style="margin-top:4px">Para su médico:</div>${lista('', ia.med, 0)}` : ''))}
    ${caja('🏋 Entrenador', '#0b7285', lista('en', ia.en, 1) + lista('hi', ia.hi, 1))}
    ${caja('🤝 Tu asesor', '#2b8a3e', (ia.como ? `<p style="margin:4px 0">${esc(ia.como).replace(/\n/g, '<br>')}</p>` : '') + lista('al', ia.al, 1))}
    ${ia.cli?.length ? caja('💬 Para ella (frases del informe)', '#f08c00', lista('cli', ia.cli, 1)) : ''}</div>`;
}
document.addEventListener('change', e => { const t = e.target.closest('[data-env]'); if (!t) return; const box = t.closest('[data-cid]'); const an = (S.documentos[SAL_VER]?.tipo === 'analisis' && S.documentos[SAL_VER]) || analisisDe(box?.dataset.cid || '').pop(); if (!an) return;
  const envio = {}; for (const sec of ['cli', 'al', 'hi', 'en']) envio[sec] = [...document.querySelectorAll(`[data-env^="${sec}|"]`)].filter(x => x.checked).map(x => +x.dataset.env.split('|')[1]);
  put('documentos', { ...an, envio }).then(() => toast('✅ Listo: el informe de ella lleva solo lo marcado', 2500)); });
async function informeSalud(an, modo, version) {
  const ev = evaluarAnalisis(an), c = ev.c, ctx = ev.ctx, rec = recomendaciones(ev), ia = an.ia, coach = version !== 'cliente';
  const okSis = ev.sis.filter(x => x.t === 'v').map(x => x.n.replace(/^\S+\s/, '').toLowerCase()), nom1 = separarNombre(c)[0];
  const resumenLocal = [`💪 ${nom1}, tu cuerpo está respondiendo al trabajo${okSis.length ? `: ${okSis.join(', ')} en orden` : ''}. Vamos a cuidar los detalles para que sigas rindiendo al máximo.`, ev.rojos.length ? `🚨 ${ev.rojos.length} valor(es) para ver con el médico: ${ev.rojos.map(x => x.n.split(' (')[0]).join(', ')}.` : '✅ Ningún valor en alerta roja.', ev.amarillos.length ? `🟡 ${ev.amarillos.length} valor(es) para vigilar: ${ev.amarillos.map(x => x.n.split(' (')[0]).join(', ')}.` : '🟢 Sin valores para vigilar.', `📊 ${ev.filas.length} exámenes revisados${ev.prev ? ` y comparados con el análisis del ${fmtF(ev.prev.fecha)}` : ''}.`];
  const cruce = [['🍽 Dieta', ctx.kcal ? `${fmt(ctx.kcal, 0)} kcal${ctx.kcalAnt ? ` (antes ${fmt(ctx.kcalAnt, 0)})` : ''}` : 'Sin dieta con calorías'], ['🏋 Último entreno', ctx.ultEnt ? `${fmtF(ctx.ultEnt.fecha)} (${ctx.diasEntreno} día(s) antes del análisis)` : 'Sin registro'], ['⚖ Peso / % graso', ctx.peso ? `${ctx.peso} kg${ctx.grasa ? ' · ' + ctx.grasa + ' %' : ''}` : '—'], ['🏆 Etapa', ctx.etapa || (ctx.comp ? 'Competidora' : 'Entrena')]];
  if (ctx.fase) cruce.push(['🩸 Ciclo', `Día ${ctx.fase.dia} · fase ${ctx.fase.fase}`]);
  const tabla = Object.entries(SISTEMAS).map(([k, n]) => ({ n, filas: ev.filas.filter(x => x.sis === k).map(x => ({ n: x.n, v: x.v, u: x.u, ref: x.ref, ant: x.ant, t: x.t })) })).filter(g => g.filas.length);
  const o = { cliente: c.nombre, sexo: ev.sexo, cel: cfg().telLibro || '62275500', fecha: fmtF(an.fecha), lab: an.lab || '', edad: ctx.edad ? ctx.edad + ' años' : '—', etapa: ctx.etapa || (ctx.comp ? 'Competidora' : 'Entrena'), kcal: ctx.kcal ? fmt(ctx.kcal, 0) + ' kcal' : '—', coach,
    sistemas: ev.sis, resumen: coach ? (ia?.resumen?.length ? ia.resumen : resumenLocal) : limpiarLista(ia?.cli?.length ? elegidos(an, 'cli', ia.cli) : resumenLocal), como: coach ? (ia?.como || '') : '', cruce: coach ? cruce : cruce.filter(x => !/Ciclo/.test(x[0])), tabla, graficos: graficosSalud(an.cid).slice(0, 4),
    recs: { al: (coach ? x => x : limpiarLista)(ia?.al?.length ? (coach ? ia.al : elegidos(an, 'al', ia.al)) : rec.al), hi: (coach ? x => x : limpiarLista)(ia?.hi?.length ? (coach ? ia.hi : elegidos(an, 'hi', ia.hi)) : rec.hi), en: (coach ? x => x : limpiarLista)(ia?.en?.length ? (coach ? ia.en : elegidos(an, 'en', ia.en)) : rec.en), med: coach ? (ia?.med?.length ? ia.med : rec.med) : rec.med.filter(x => !/lo que toma/.test(x)) },
    protocolo: coach ? Object.values(ctx.prods) : [], notaProt: coach ? (c.salud?.protocolo || '') : '', prox: proximoAnalisis(an.cid) ? fmtF(proximoAnalisis(an.cid)) : '' };
  await cargarLib(LIB.h2c); const pags = DISENOS.informeSalud(o), out = [], box = $('#render');
  try { await Promise.all(['800 16px Manrope', '500 16px Inter', '700 16px "Barlow Condensed"', 'italic 900 16px Montserrat'].map(f => document.fonts.load(f))); } catch (e) {}
  for (const h of pags) { box.innerHTML = h; await Promise.all([...box.querySelectorAll('img')].map(im => im.complete ? 0 : new Promise(ok => { im.onload = im.onerror = ok; }))); const cv = await aCanvas(box.querySelector('.ip'), 2); cv._ancho = 1024; out.push(cv); }
  box.innerHTML = ''; if (modo === 'canvas') return out;
  const nom = `Salud ${c.nombre} ${an.fecha}${coach ? ' (coach)' : ''}`.replace(/[^\p{L}\p{N} ._-]/gu, ''), txt = `Hola ${separarNombre(c)[0]} 👋, aquí tienes tu informe de salud 🩺💪`;
  if (modo === 'img') { for (let i = 0; i < out.length; i++) await descargar(await new Promise(ok => out[i].toBlob(ok, 'image/jpeg', 0.92)), `${nom} ${i + 1}.jpg`); if (!coach) waTexto(c, txt); return; }
  const pdf = await pdfLibro(out); if (modo === 'ver' || coach) return descargar(pdf, nom + '.pdf');
  return enviarArchivo(c, pdf, nom + '.pdf', txt);
}
function menuInformeSalud(an) {
  const c = S.clientes[an.cid];
  const m = modal(`<h3>📖 Informe de salud · ${esc(c.nombre)}</h3><p class="small mut" style="margin-top:0">Análisis del ${fmtF(an.fecha)}${an.ia ? ' · con análisis de IA' : ' · toca «🤖 Análisis profesional con IA» antes para un informe más completo'}</p>
    <div class="sal-ver"><label><input type="radio" name="sv" value="cliente" checked> <b>Para la clienta</b><small>Simple y claro. Sin productos ni farmacología.</small></label><label><input type="radio" name="sv" value="coach"> <b>Para ti (coach)</b><small>Completo, con su protocolo y la lectura técnica. Solo se descarga.</small></label></div>
    <div style="display:grid;gap:10px;margin-top:10px"><button class="pri big" data-im="pdf" style="background:#25a35a;border-color:#25a35a">📖 PDF en libro (WhatsApp)</button><button data-im="img">🖼 Imágenes (una por página)</button><button data-im="ver">👀 Ver / descargar el PDF</button><button data-cerrar>Cancelar</button></div>`);
  m.onclick = async e => { const b = e.target.closest('[data-im]'); if (!b) return; const v = m.querySelector('input[name=sv]:checked').value; cerrar(); let a2 = S.documentos[an.id] || an; if (!a2.ia && iaLista()) { toast('🤖 Primero la IA revisa el análisis…', 30000); try { const ia = await iaSalud(a2); a2 = { ...a2, ia }; await put('documentos', a2); } catch (er) { toast('IA: ' + (er.message || er) + ' · sigo con las reglas de Pacman', 6000); } } toast('📖 Armando el informe de salud…', 30000); informeSalud(a2, b.dataset.im, v).catch(er => toast('No se pudo: ' + (er.message || er), 7000)); };
}
function eventosSalud(box) {
  box.addEventListener('click', async e => {
    const b = e.target.closest('[data-sal],[data-ptd]'); if (!b) return; const cid = box.dataset.cid, ans = analisisDe(cid), ver = ans.find(a => a.id === SAL_VER) || ans[ans.length - 1];
    if (b.dataset.ptd) { if (await confirmar('Borrar ciclo', 'Se borra este archivo del protocolo.', 'Borrar')) { await del('documentos', b.dataset.ptd); renderSalud(cid, box); } return; }
    const k = b.dataset.sal;
    if (k === 'gen') { b.disabled = true; b.textContent = '🌟 Revisando todo junto…'; try { await hacerGeneral(cid, true); toast('✅ Informe general listo'); } catch (er) { toast('No se pudo: ' + (er.message || er), 7000); } return renderSalud(cid, box); }
    if (k === 'final' || k === 'genpdf') { let g = infGeneralDe(cid); if (!g || g.firma !== firmaGeneral(cid) || (iaLista() && (!g.ia || !g.data?.atleta))) { b.disabled = true; b.textContent = '📘 Revisando todo junto… (1–2 min)'; toast('🤖 Pacman está revisando todo lo de la clienta…', 60000); try { g = await hacerGeneral(cid, true); toast('✅ Informe final listo', 2000); } catch (er) { toast('No se pudo: ' + (er.message || er), 7000); } renderSalud(cid, box); } if (g) menuGeneral(g); return; }
    if (k === 'mano') return editorAnalisis({ id: 'an' + nid(), tipo: 'analisis', cid, fecha: C.hoy(), lab: '', valores: [] });
    if (!ver) return;
    if (k === 'edit') return editorAnalisis(ver);
    if (k === 'del') { if (await confirmar('Borrar análisis', `Se borra el análisis del ${fmtF(ver.fecha)}.`, 'Borrar')) { await del('documentos', ver.id); SAL_VER = ''; renderSalud(cid, box); } return; }
    if (k === 'inf') return menuInformeSalud(ver);
    if (k === 'chat') return chatAnalisis(ver);
    if (k === 'ia') { if (!iaLista()) return toast('Conecta la IA de Google en Ajustes.'); b.disabled = true; b.textContent = '🤖 Analizando…'; try { const ia = await iaSalud(ver); await put('documentos', { ...S.documentos[ver.id], ia }); toast('✅ Análisis profesional listo'); } catch (er) { toast('IA: ' + (er.message || er), 7000); } return renderSalud(cid, box); }
  });
  box.addEventListener('change', async e => {
    const t = e.target, cid = box.dataset.cid, c = S.clientes[cid]; if (!t.dataset.sal) return;
    if (t.dataset.sal === 'file' && t.files[0]) { const f = t.files[0]; t.value = ''; subirAnalisis(cid, f); }
    if (t.dataset.sal === 'prot' && t.files.length) { const fs = [...t.files]; t.value = ''; subirProtocolo(cid, fs); }
    if (t.dataset.sal === 'ver') { SAL_VER = t.value; renderSalud(cid, box); }
    if (t.dataset.sal === 'cada') { await put('clientes', { ...c, salud: { ...(c.salud || {}), cada: +t.value } }); renderSalud(cid, box); }
    if (t.dataset.sal === 'proto') { await put('clientes', { ...S.clientes[cid], salud: { ...(S.clientes[cid].salud || {}), protocolo: t.value } }); }
  });
}
/* =================== 🏆 ATLETAS PRO (solo competidoras) =================== */
// Cada sesión es un documento tipo 'entreno' y cada foto de la atleta un documento tipo 'fotoatl' (se sincronizan como todo en Pacman)
const PRO = { cid: '', tab: 'ent', per: 'mes', ses: null, ia: {} };
const atletasPro = () => clientesActivos().filter(c => c.tipo === 'comp').sort((a, b) => (a.fcomp || '9').localeCompare(b.fcomp || '9'));
const sesionesEnt = cid => Object.values(S.documentos || {}).filter(d => d.tipo === 'entreno' && d.cid === cid).sort((a, b) => (a.fecha + (a.ini || '')).localeCompare(b.fecha + (b.ini || '')));
const fotosAtl = cid => Object.values(S.documentos || {}).filter(d => d.tipo === 'fotoatl' && d.cid === cid).sort((a, b) => (a.fecha || '').localeCompare(b.fecha || ''));
const ETAPAS = [['off', 'Off-season (fuera de temporada)'], ['volumen', 'Volumen / ganancia muscular'], ['definicion', 'Definición'], ['peak', 'Peak week (semana final)'], ['post', 'Post-competencia (recuperación)']];
const keyEj = n => C.norm(n).replace(/\b(de|en|con|la|el|a)\b/g, ' ').replace(/\s+/g, ' ').trim();
const e1rm = (kg, r) => !kg ? 0 : !r || r <= 1 ? kg : kg * (1 + Math.min(r, 15) / 30);   // fórmula de Epley (más de 15 reps no aporta)
const SENS = { suave: 4, medio: 6, fuerte: 8.5 };
function semanasComp(c) { if (!c.fcomp) return null; return Math.ceil((new Date(c.fcomp + 'T12:00') - new Date(C.hoy() + 'T12:00')) / (7 * 864e5)); }
// números dictados: «uno dos tres» son 3 números (1, 2, 3) y «ciento cuarenta» es uno solo (140)
function numsDictados(t) {
  const U = { cero: 0, un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9 }, D = { diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, veintiuno: 21, veintiun: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29 }, T = { treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90 }, C0 = { cien: 100, ciento: 100, doscientos: 200, doscientas: 200, trescientos: 300, trescientas: 300, cuatrocientos: 400, quinientos: 500 };
  const ws = t.split(/\s+/), out = []; let cur = null, st = 0;   // st: 0 nada, 1 centena, 2 decena, 3 decena+y, 4 completo
  const cierra = () => { if (cur != null) out.push(String(cur)); cur = null; st = 0; };
  for (let i = 0; i < ws.length; i++) { const w = ws[i];
    if (w === 'y' && st === 2 && U[ws[i + 1]] != null) { st = 3; continue; }
    if (C0[w] != null) { cierra(); cur = C0[w]; st = 1; if (w === 'cien') st = 4; continue; }
    if (T[w] != null) { if (st === 1) { cur += T[w]; st = 2; } else { cierra(); cur = T[w]; st = 2; } continue; }
    if (D[w] != null) { if (st === 1) { cur += D[w]; st = 4; } else { cierra(); cur = D[w]; st = 4; } continue; }
    if (U[w] != null) { if (st === 1 || st === 3) { cur += U[w]; st = 4; } else { cierra(); cur = U[w]; st = 4; } continue; }
    cierra(); out.push(w);
  }
  cierra(); return out.join(' ');
}
// ---------- leer «Prensa 45 · 20/18/15/12/10/8 · 100/140/180/220/260/300 kg · 1/2/3/3/3 min» (escrito o dictado) ----------
function leerLineaEj(L0) {
  const t0 = DICTADO.sinAcento(String(L0 || '')), sen = (t0.match(/\b(suave|medio|media|fuerte|muy fuerte|al fallo)\b/) || [])[1];
  let t = DICTADO.numerosEnTexto(numsDictados(t0.replace(/\b(sensacion|muy fuerte|suave|medio|media|fuerte|al fallo)\b/g, ' '))).replace(/(\d),(\d)/g, '$1.$2').replace(/[·|;]/g, ' · ').replace(/\s+/g, ' ').trim();
  if (!t) return null;
  const out = { n: '', s: [], sen: sen ? (sen === 'suave' ? 'suave' : /medi/.test(sen) ? 'medio' : 'fuerte') : '' };
  // pares 100x20, 140×18
  const pares = [...t.matchAll(/(\d+(?:\.\d+)?)\s*(?:kg|kilos?|lbs?|libras?)?\s*[x×]\s*(\d+)/g)];
  if (pares.length >= 1 && !/\d\s*\/\s*\d/.test(t)) {
    out.n = t.slice(0, pares[0].index).replace(/[·\s]+$/, '').trim();
    out.s = pares.map(m => ({ kg: +m[1], r: +m[2], d: null }));
  } else {
    // grupos con / o listas después de una palabra clave (dictado)
    const KW = /\b(repeticiones|repeticion|reps?|kilos?|kg|lbs?|libras?|pesos?|cargas?|descansos?|minutos?|min|maximo|max)\b/g;
    const grupos = []; let m; const reG = /(\d+(?:\.\d+)?(?:\s*\/\s*\d+(?:\.\d+)?)+)/g;
    while ((m = reG.exec(t))) grupos.push({ i: m.index, f: m.index + m[0].length, v: m[1].split('/').map(x => +x.trim()) });
    if (!grupos.length) { // dictado: «prensa reps 20 18 15 kilos 100 140 180 descanso 1 2 3»
      const kws = [...t.matchAll(KW)];
      for (let k = 0; k < kws.length; k++) { const ini = kws[k].index + kws[k][0].length, fin = k + 1 < kws.length ? kws[k + 1].index : t.length, nums = (t.slice(ini, fin).match(/\d+(?:\.\d+)?/g) || []).map(Number); if (nums.length) grupos.push({ i: kws[k].index, f: fin, v: nums, kw: kws[k][1] }); }
    }
    const tipoDe = g => { if (g.kw) return /rep/.test(g.kw) ? 'r' : /kil|kg|lb|libra|peso|carga/.test(g.kw) ? 'kg' : /desc|min/.test(g.kw) ? 'd' : /max/.test(g.kw) ? 'max' : ''; const antes = t.slice(Math.max(0, g.i - 14), g.i), desp = t.slice(g.f, g.f + 10); if (/(kg|kilos?|lbs?|libras?|pesos?|cargas?)\s*$/.test(antes) || /^\s*(kg|kilos?|lbs?|libras?)/.test(desp)) return 'kg'; if (/(descansos?|desc)\s*$/.test(antes) || /^\s*(min|minutos?|')/.test(desp)) return 'd'; if (/(reps?|repeticiones)\s*$/.test(antes) || /^\s*(reps?|repeticiones)/.test(desp)) return 'r'; return ''; };
    const asig = { r: null, kg: null, d: null, max: null }; const sinTipo = [];
    for (const g of grupos) { const k = tipoDe(g); if (k && !asig[k]) asig[k] = g.v; else sinTipo.push(g.v); }
    for (const k of ['r', 'kg', 'd']) if (!asig[k] && sinTipo.length) asig[k] = sinTipo.shift();
    const primero = grupos.length ? Math.min(...grupos.map(g => g.i)) : -1, kw0 = t.search(KW);
    let corte = [primero, kw0].filter(x => x >= 0); corte = corte.length ? Math.min(...corte) : t.length;
    out.n = t.slice(0, corte).replace(/[·\s]+$/, '').trim();
    // «máx 300 kg» sin series
    const mx = t.match(/\bmax(?:imo)?\s*(\d+(?:\.\d+)?)/);
    if (asig.max && !asig.kg) asig.kg = asig.max;
    const n = Math.max(asig.r?.length || 0, asig.kg?.length || 0);
    if (n) out.s = Array.from({ length: n }, (_, i) => ({ r: asig.r?.[i] ?? null, kg: asig.kg?.[i] ?? (asig.kg?.length === 1 ? asig.kg[0] : null), d: asig.d?.[i] ?? null }));
    else if (mx) { out.s = [{ r: null, kg: +mx[1], d: null }]; out.soloMax = true; }
    if (mx && n <= 1 && !asig.r) out.soloMax = true;
  }
  out.n = out.n.replace(/^\s*(ejercicio|y)\s+/, '').trim(); if (!out.n) return null;
  out.n = corrNombreEj(out.n);
  if (/\b(lb|lbs|libras?)\b/.test(t)) out.u = 'lb';
  // repeticiones que faltan: de su rutina
  if (out.s.some(s => s.r == null)) { const pl = planDeRutina(PRO.cid, out.n); if (pl) out.s.forEach((s, i) => { if (s.r == null && pl[i] != null) s.r = pl[i]; }); }
  return out;
}
// las repeticiones del plan del ejercicio en su rutina más nueva
function planDeRutina(cid, nombre) {
  if (!cid) return null;
  const r = Object.values(S.rutinas).filter(x => x.cid === cid).sort((a, b) => (b.inicio || b.fecha || '').localeCompare(a.inicio || a.fecha || ''))[0]; if (!r) return null;
  const q = keyEj(nombre); let mejor = null, pts = 0;
  for (const d of r.dias || []) for (const it of d.items || []) if (it.tipo === 'ej') { const k = keyEj(it.nombre), p = k === q ? 10 : (k.includes(q) || q.includes(k)) ? 6 : parecida(k, q) ? 4 : 0; if (p > pts) { pts = p; mejor = it; } }
  return mejor ? (mejor.series || []).map(x => { const n = parseFloat(String(x).replace(',', '.')); return isNaN(n) ? null : n; }) : null;
}
// ---------- números de cada ejercicio y de la sesión ----------
const LB = 0.45359237;
// peso real en kg de una serie: lo que dice la máquina (kg o lb) + el carro de la máquina (prensa)
const kgReal = (e, x) => { const v = +x?.kg || 0; if (!v) return 0; return Math.round(((e.u === 'lb' ? v * LB : v) + (+e.carro || 0)) * 10) / 10; };
const enU = (e, kg) => { const v = Math.max(0, kg - (+e.carro || 0)); return e.u === 'lb' ? Math.round(v / LB) : Math.round(v * 2) / 2; };
const txU = (e, v) => e.u === 'lb' ? `${v} lb (${fmt(v * LB + (+e.carro || 0), 1)} kg)` : `${v} kg`;
const tonEj = e => (e.s || []).reduce((a, s) => a + kgReal(e, s) * (+s.r || 0), 0);
const maxKgEj = e => Math.max(0, ...(e.s || []).map(s => kgReal(e, s)));
const maxUEj = e => Math.max(0, ...(e.s || []).map(s => +s.kg || 0));
const e1Ej = e => Math.max(0, ...(e.s || []).filter(s => s.r).map(s => e1rm(kgReal(e, s), +s.r || 0)));
const pasoEj = e => { const m = S.documentos?.[e.maq]; return +m?.paso || (e.u === 'lb' ? 10 : maxUEj(e) >= 100 ? 5 : 2.5); };
function durSes(s) { if (s.dur) return +s.dur; const des = (s.ejs || []).reduce((a, e) => a + (e.s || []).reduce((b, x) => b + (+x.d || 1.5), 0), 0); return Math.round(des + (s.ejs || []).reduce((a, e) => a + (e.s || []).length, 0) * 0.8); }
const cargaSes = s => Math.round(durSes(s) * (+s.sens || 6));   // carga interna (minutos × esfuerzo, método de Foster)
const tonSes = s => (s.ejs || []).reduce((a, e) => a + tonEj(e), 0);
// historial de un ejercicio antes de una fecha
function histEj(cid, nombre, antesDe, sinId) {
  const k = keyEj(nombre), out = [];
  for (const s of sesionesEnt(cid)) { if (s.id === sinId || (antesDe && s.fecha > antesDe)) continue; for (const e of s.ejs || []) if (keyEj(e.n) === k && !e.soloMax) out.push({ fecha: s.fecha, e, maxKg: maxKgEj(e), e1: e1Ej(e), ton: tonEj(e), sen: e.sen || '' }); else if (keyEj(e.n) === k) out.push({ fecha: s.fecha, e, maxKg: maxKgEj(e), e1: 0, ton: 0, sen: e.sen || '', soloMax: 1 }); }
  return out;
}
// 🧠 ¿es mucho peso o puede más? (todo calculado con su propio registro)
function analizarEj(cid, e, ses) {
  const h = histEj(cid, e.n, ses.fecha, ses.id), out = [], kg = maxKgEj(e), e1 = e1Ej(e), r1 = x => Math.round(x * 10) / 10;
  if (!(e.s || []).some(s => +s.kg)) return [];
  const uTx = e.u === 'lb' || e.carro ? ` (en kg reales${e.u === 'lb' ? ', convertido de libras' : ''}${e.carro ? ', con carro de ' + e.carro + ' kg' : ''})` : '';
  const mejKg = Math.max(0, ...h.map(x => x.maxKg)), mejE1 = Math.max(0, ...h.map(x => x.e1)), ult = h[h.length - 1];
  if (!h.length) { out.push(['neu', `Primera vez que registras ${e.n}: esta es su marca base (${kg} kg${e1 ? `, fuerza máxima estimada ${Math.round(e1)} kg` : ''})${uTx}.`]); }
  else {
    if (kg > mejKg && mejKg) { const p = (kg / mejKg - 1) * 100; out.push(p > 10 ? ['mal', `⚠ ${kg} kg es ${Math.round(p)} % más que su máximo (${mejKg} kg). Es un salto grande: lo seguro es subir máximo 5–10 % por vez (${r1(mejKg * 1.05)}–${r1(mejKg * 1.1)} kg).`] : ['ok', `🏅 ¡Récord de peso! ${kg} kg (antes ${mejKg} kg).`]); }
    if (e1 && mejE1) { const p = (e1 / mejE1 - 1) * 100; if (p > 1) out.push(['ok', `🏅 Su fuerza máxima estimada subió a ${Math.round(e1)} kg (+${r1(p)} %).`]); else if (p < -7) out.push(['mal', `📉 Rindió ${Math.round(-p)} % menos que su mejor día (${Math.round(mejE1)} kg estimados). Revisa sueño, descanso entre sesiones y calorías.`]); }
    if (ult && ult.ton && tonEj(e)) { const p = (tonEj(e) / ult.ton - 1) * 100; if (Math.abs(p) >= 5) out.push([p > 0 ? 'ok' : 'neu', `Volumen ${p > 0 ? '+' : ''}${Math.round(p)} % frente a la sesión anterior (${fmt(tonEj(e), 0)} kg movidos).`]); }
  }
  const freno = out.some(x => x[0] === 'mal');
  // próxima sesión
  const plan = planDeRutina(cid, e.n), cumple = !plan || (e.s || []).every((s, i) => plan[i] == null || (+s.r || 0) >= plan[i]);
  const sen = e.sen || '', paso = pasoEj(e), ku = maxUEj(e);
  if (freno) out.push(['neu', `👉 Próxima vez: no subas; repite ${txU(e, enU(e, Math.min(kg, mejKg || kg)))} con buena técnica y recuperación antes de volver a subir.`]);
  else if (sen === 'fuerte' && !cumple) out.push(['neu', `👉 Próxima vez: mantén ${txU(e, ku)} hasta completar todas las repeticiones del plan.`]);
  else if (sen === 'fuerte') out.push(['neu', `👉 Próxima vez: repite ${txU(e, ku)}; cuando lo sienta medio, sube ${paso} ${e.u === 'lb' ? 'lb' : 'kg'}.`]);
  else if (cumple && (sen === 'suave' || sen === 'medio')) out.push(['ok', `💪 Puede más: la próxima sesión prueba ${ku + paso}–${ku + paso * 2} ${e.u === 'lb' ? 'lb' : 'kg'} en la serie más pesada.`]);
  else if (!sen) out.push(['neu', 'Marca cómo lo sintió (suave, medio o fuerte) para decirte si puede subir.']);
  return out;
}
// ---------- calorías de sus dietas (para cruzar con el rendimiento) ----------
function kcalDieta(d) {
  const ds = (d.dias || []).filter(x => (x.comidas || []).some(c => c.items?.length));
  if (ds.length) { const v = ds.map(x => totNutDia(x).kcal).filter(Boolean); if (v.length) return Math.round(v.reduce((a, b) => a + b, 0) / v.length); }
  return Math.round(d.kcalHoja || d.kcal || 0) || null;
}
const dietasAtl = cid => Object.values(S.dietas).filter(d => d.cid === cid && d.fecha).sort((a, b) => a.fecha.localeCompare(b.fecha)).map(d => ({ fecha: d.fecha, kcal: kcalDieta(d), titulo: d.titulo })).filter(x => x.kcal);
const kcalEn = (cid, f) => { const l = dietasAtl(cid).filter(x => x.fecha <= f); return l.length ? l[l.length - 1].kcal : null; };
// índice de fuerza de la sesión: promedio de cada ejercicio frente a su primera marca (100 = como empezó)
function indiceFuerza(cid) {
  const base = {}, out = {};
  for (const s of sesionesEnt(cid)) { const v = []; for (const e of s.ejs || []) { if (e.soloMax) continue; const x = e1Ej(e); if (!x) continue; const k = keyEj(e.n); if (!base[k]) base[k] = x; v.push(x / base[k] * 100); } if (v.length) out[s.id] = v.reduce((a, b) => a + b, 0) / v.length; }
  return out;
}
// 📊 supercompensación: semana (días), mes y trimestre (semanas), año (meses)
function cubos(cid, per) {
  const ses = sesionesEnt(cid), idx = indiceFuerza(cid), hoy = new Date(C.hoy() + 'T12:00'), dia = 864e5, iso = d => d.toISOString().slice(0, 10);
  const lunes = d => { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  let bs = [];
  if (per === 'semana') { const l = lunes(hoy); for (let i = 0; i < 7; i++) { const a = new Date(+l + i * dia); bs.push({ l: ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'][i], a: iso(a), b: iso(a) }); } }
  else if (per === 'anio') { for (let i = 11; i >= 0; i--) { const a = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1), b = new Date(hoy.getFullYear(), hoy.getMonth() - i + 1, 0); bs.push({ l: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'][a.getMonth()], a: iso(a), b: iso(b) }); } }
  else { const n = per === 'mes' ? 5 : 13, l = lunes(hoy); for (let i = n - 1; i >= 0; i--) { const a = new Date(+l - i * 7 * dia), b = new Date(+a + 6 * dia); bs.push({ l: `${a.getDate()}/${a.getMonth() + 1}`, a: iso(a), b: iso(b) }); } }
  return bs.map(b => { const en = ses.filter(s => s.fecha >= b.a && s.fecha <= b.b), iv = en.map(s => idx[s.id]).filter(x => x != null);
    return { ...b, n: en.length, carga: en.reduce((a, s) => a + cargaSes(s), 0), ton: en.reduce((a, s) => a + tonSes(s), 0), ind: iv.length ? iv.reduce((a, x) => a + x, 0) / iv.length : null, kcal: kcalEn(cid, b.b) }; });
}
function acwr(cid) {
  const ses = sesionesEnt(cid), h = new Date(C.hoy() + 'T12:00'), d = n => new Date(+h - n * 864e5).toISOString().slice(0, 10);
  if (!ses.some(s => s.fecha <= d(14))) return null;   // con menos de 2 semanas de historial la comparación engaña
  const ag = ses.filter(s => s.fecha > d(7)).reduce((a, s) => a + cargaSes(s), 0), cr = ses.filter(s => s.fecha > d(28)).reduce((a, s) => a + cargaSes(s), 0) / 4;
  return cr ? { r: ag / cr, ag, cr } : null;
}
// aviso de calorías: si bajaron, cómo va su rendimiento desde entonces
function avisoCalorias(cid) {
  const ds = dietasAtl(cid); if (ds.length < 2) return null;
  const a = ds[ds.length - 2], b = ds[ds.length - 1], p = (b.kcal / a.kcal - 1) * 100; if (Math.abs(p) < 4) return null;
  const idx = indiceFuerza(cid), ses = sesionesEnt(cid), antes = ses.filter(s => s.fecha < b.fecha && s.fecha >= new Date(+new Date(b.fecha + 'T12:00') - 21 * 864e5).toISOString().slice(0, 10)).map(s => idx[s.id]).filter(x => x != null), despues = ses.filter(s => s.fecha >= b.fecha).map(s => idx[s.id]).filter(x => x != null);
  const pr = v => v.reduce((x, y) => x + y, 0) / v.length;
  let rend = '', t = 'neu';
  if (antes.length && despues.length) { const q = (pr(despues) / pr(antes) - 1) * 100; if (p < 0) { if (q <= -5) { rend = `y su fuerza bajó ${Math.round(-q)} %. Considera un día de recarga de carbohidratos, más descanso o bajar un poco el volumen.`; t = 'mal'; } else { rend = `y mantiene su fuerza (${q >= 0 ? '+' : ''}${Math.round(q)} %). ¡Va muy bien!`; t = 'ok'; } } else rend = `y su fuerza cambió ${q >= 0 ? '+' : ''}${Math.round(q)} %.`; }
  else rend = despues.length ? '' : 'Registra sus próximas sesiones para ver si mantiene la fuerza.';
  return { t: p < 0 ? (t === 'neu' ? 'aviso' : t) : t, txt: `${p < 0 ? '📉 Bajaron sus calorías' : '📈 Subieron sus calorías'} el ${fmtF(b.fecha)}: de ${fmt(a.kcal, 0)} a ${fmt(b.kcal, 0)} kcal (${p > 0 ? '+' : ''}${Math.round(p)} %) ${rend}` };
}
// lectura del entrenador (reglas propias, sin internet)
function lecturaPeriodo(cid, cb) {
  const out = [], con = cb.filter(x => x.n), r1 = x => Math.round(x * 10) / 10;
  if (!con.length) return ['Todavía no hay sesiones en este periodo. Registra sus entrenamientos y aquí verás su carga, su fuerza y la supercompensación.'];
  const iv = con.filter(x => x.ind != null);
  if (iv.length >= 2) { const q = iv[iv.length - 1].ind - iv[0].ind; out.push(q >= 1 ? `💪 Su fuerza subió ${r1(q)} puntos en el periodo (de ${r1(iv[0].ind)} a ${r1(iv[iv.length - 1].ind)}).` : q <= -2 ? `📉 Su fuerza bajó ${r1(-q)} puntos en el periodo: hay fatiga o le falta energía.` : '➖ Su fuerza se mantiene estable en el periodo.'); }
  // supercompensación: una descarga seguida de fuerza más alta
  for (let i = 1; i < cb.length - 1; i++) {
    const prev = cb.slice(Math.max(0, i - 3), i).filter(x => x.n), pc = prev.length ? prev.reduce((a, x) => a + x.carga, 0) / prev.length : 0;
    if (!pc || cb[i].carga > pc * 0.7) continue;
    const antes = Math.max(...prev.map(x => x.ind ?? -1)), desp = Math.max(...cb.slice(i + 1, i + 3).map(x => x.ind ?? -1));
    if (antes > 0 && desp > 0) out.push(desp > antes ? `✅ Supercompensación: después de la descarga de ${cb[i].l} su fuerza subió a ${r1(desp)} (antes ${r1(antes)}). La descarga funcionó.` : `⚠ Después de la descarga de ${cb[i].l} su fuerza no superó lo anterior: puede necesitar más descanso, sueño o comida.`);
  }
  const ult = con.slice(-3); if (ult.length === 3 && ult[2].carga > ult[0].carga && ult[2].ind != null && ult[0].ind != null && ult[2].ind < ult[0].ind - 1) out.push('🛑 La carga sigue subiendo pero su fuerza baja: fatiga acumulada. Conviene una semana de descarga (40–50 % menos volumen).');
  const a = acwr(cid); if (a) out.push(a.r > 1.5 ? `🛑 Esta semana entrenó ${r1(a.r)} veces su promedio del mes: riesgo alto de sobrecarga o lesión. Baja la intensidad.` : a.r > 1.3 ? `⚠ Carga alta esta semana (${r1(a.r)} veces su promedio). Vigila su recuperación.` : a.r < 0.8 ? `ℹ Esta semana entrenó menos que su promedio (${r1(a.r)}): bien si es descarga; si no, está perdiendo estímulo.` : `✅ Carga semanal en zona óptima (${r1(a.r)} veces su promedio del mes).`);
  const k = avisoCalorias(cid); if (k) out.push(k.txt);
  const rf = rindePorFase(cid); if (rf) out.push(rf);
  const cs = cumplSemana(cid); if (cs != null) out.push(cs >= 85 ? `🍽 Cumplió su dieta al ${cs} % esta semana: excelente.` : cs >= 70 ? `🍽 Cumplió su dieta al ${cs} % esta semana: bien, pero hay comidas que se saltan.` : `🍽 Cumplió su dieta solo al ${cs} % esta semana: revisa qué comidas falla antes de cambiar el entrenamiento.`);
  return out;
}
function grafPro(cb, alto = 230) {
  const W = 940, H = alto, p = 44, n = cb.length, bw = Math.min(60, (W - 2 * p) / n * 0.6), mx = Math.max(1, ...cb.map(x => x.carga));
  const iv = cb.map(x => x.ind).filter(x => x != null), mn = iv.length ? Math.min(...iv) - 3 : 90, mxI = iv.length ? Math.max(...iv) + 3 : 110;
  const kv = cb.map(x => x.kcal).filter(Boolean), kmn = kv.length ? Math.min(...kv) * 0.95 : 0, kmx = kv.length ? Math.max(...kv) * 1.05 : 1;
  const X = i => p + (i + 0.5) * (W - 2 * p) / n, Yb = v => H - 34 - (H - 70) * v / mx, Yi = v => H - 34 - (H - 70) * (v - mn) / ((mxI - mn) || 1), Yk = v => H - 34 - (H - 70) * (v - kmn) / ((kmx - kmn) || 1);
  const bars = cb.map((x, i) => `<rect x="${X(i) - bw / 2}" y="${Yb(x.carga)}" width="${bw}" height="${H - 34 - Yb(x.carga)}" rx="5" fill="${x.carga ? '#2c8a55' : '#dfe6df'}"/><text x="${X(i)}" y="${H - 12}" text-anchor="middle" font-size="13" font-family="Inter,Arial" fill="#555">${esc(x.l)}</text>`).join('');
  const lin = (vals, Y, col, dash) => { const pts = vals.map((v, i) => v == null ? null : `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).filter(Boolean); return pts.length > 1 ? `<polyline points="${pts.join(' ')}" fill="none" stroke="${col}" stroke-width="4" ${dash ? 'stroke-dasharray="8 6"' : ''} stroke-linecap="round" stroke-linejoin="round"/>` : ''; };
  const dots = cb.map((x, i) => x.ind == null ? '' : `<circle cx="${X(i)}" cy="${Yi(x.ind)}" r="6" fill="#d8b45a" stroke="#0d3f2b" stroke-width="2"/>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block">${bars}${lin(cb.map(x => x.kcal), Yk, '#c0392b', 1)}${lin(cb.map(x => x.ind), Yi, '#0d3f2b')}${dots}</svg><div class="pro-ley"><span><i style="background:#2c8a55"></i>Carga (exigencia)</span><span><i style="background:#d8b45a;border:2px solid #0d3f2b"></i>Fuerza</span>${kv.length ? '<span><i style="background:#c0392b"></i>Calorías de su dieta</span>' : ''}</div>`;
}
// ---------- 📸 elegir las mejores fotos (nitidez + luz) ----------
async function calidadFoto(src) {
  const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const k = 320 / Math.max(im.width, im.height), w = Math.max(8, Math.round(im.width * k)), h = Math.max(8, Math.round(im.height * k)), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const x = cv.getContext('2d'); x.drawImage(im, 0, 0, w, h); const p = x.getImageData(0, 0, w, h).data, g = new Float32Array(w * h);
  let suma = 0, alto = 0, bajo = 0; for (let i = 0, j = 0; i < p.length; i += 4, j++) { const v = (p[i] * 77 + p[i + 1] * 150 + p[i + 2] * 29) >> 8; g[j] = v; suma += v; if (v > 248) alto++; if (v < 8) bajo++; }
  let lap = 0, n = 0; for (let y = 1; y < h - 1; y++) for (let xx = 1; xx < w - 1; xx++) { const j = y * w + xx, l = 4 * g[j] - g[j - 1] - g[j + 1] - g[j - w] - g[j + w]; lap += l * l; n++; }
  const nit = Math.min(1, Math.sqrt(lap / n) / 28), media = suma / (w * h) / 255, luz = 1 - Math.min(1, Math.abs(media - 0.5) * 2.2), quem = Math.min(1, (alto + bajo) / (w * h) * 8);
  return Math.round((nit * 0.6 + luz * 0.3 + (1 - quem) * 0.1) * 100);
}
async function subirFotosAtl(files) {
  const cid = PRO.cid; if (!cid || !files.length) return;
  toast(`📸 Revisando ${files.length} foto(s)…`, 8000);
  const lst = [];
  for (const f of files) { try { const src = await blobAUrl(await comprimir(f, 1600, 0.86)); lst.push({ src, pts: await calidadFoto(src), nombre: f.name }); } catch (e) {} }
  if (!lst.length) return toast('No pude leer esas fotos');
  const orden = [...lst].sort((a, b) => b.pts - a.pts), elegir = Math.min(6, Math.max(1, Math.ceil(lst.length / 2)));
  orden.forEach((x, i) => x.ok = i < elegir && x.pts >= 35 || i === 0);
  const m = modal(`<h3>📸 Las mejores fotos</h3><p class="small mut" style="margin-top:0">Pacman marcó las más nítidas y con mejor luz. Toca una foto para marcarla o desmarcarla. Las borrosas no se guardan.</p>
    <label style="max-width:220px">Fecha de las fotos<input type="date" id="pf-fecha" value="${C.hoy()}"></label>
    <div id="pf-g" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px;margin:10px 0">${orden.map((x, i) => `<button class="pf-it${x.ok ? ' on' : ''}" data-i="${i}" style="padding:0;position:relative;border-radius:12px;overflow:hidden;border:3px solid ${x.ok ? '#2b8a3e' : '#ccc'};background:#111"><img src="${x.src}" style="width:100%;height:170px;object-fit:cover;display:block;opacity:${x.ok ? 1 : .45}"><span style="position:absolute;left:6px;top:6px;background:${x.pts >= 60 ? '#2b8a3e' : x.pts >= 35 ? '#e8a33d' : '#c0392b'};color:#fff;border-radius:10px;padding:2px 8px;font-weight:800;font-size:12px">${x.pts >= 60 ? '⭐ ' : ''}${x.pts}</span></button>`).join('')}</div>
    <div class="row"><button class="pri" id="pf-ok">💾 Guardar las marcadas</button><button data-cerrar>Cancelar</button></div>`, true);
  m.querySelector('#pf-g').onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; const x = orden[+b.dataset.i]; x.ok = !x.ok; b.style.borderColor = x.ok ? '#2b8a3e' : '#ccc'; b.querySelector('img').style.opacity = x.ok ? 1 : .45; };
  m.querySelector('#pf-ok').onclick = async () => {
    const fecha = m.querySelector('#pf-fecha').value || C.hoy(), sel = orden.filter(x => x.ok); cerrar(); let n = 0;
    for (const x of sel) { const id = nid(), th = await blobAUrl(await comprimir(urlABlob(x.src), 300, 0.8)); await putFoto({ id, data: x.src, cid }); await put('documentos', { id: 'fa' + id, tipo: 'fotoatl', cid, fecha, titulo: 'Foto ' + fmtF(fecha), foto: { id, thumb: th }, pts: x.pts }); n++; }
    toast(`✅ ${n} foto(s) guardadas en su ficha de atleta`); renderPro();
  };
}
// ---------- sesión ----------
function nuevaSesion() { const c = S.clientes[PRO.cid]; if (!c) return; PRO.ses = { id: 'en' + nid(), tipo: 'entreno', cid: c.id, fecha: C.hoy(), ini: new Date().toTimeString().slice(0, 5), titulo: 'Entrenamiento ' + fmtF(C.hoy()), ejs: [], sens: 7, nota: '' }; PRO.tab = 'ent'; renderPro(); }
const sesLimpia = s => ({ ...s, titulo: 'Entrenamiento ' + fmtF(s.fecha), ejs: s.ejs.map(({ bor, ...e }) => e) });
const guardarSes = debounce(async () => { const s = PRO.ses; if (!s || !s.ejs.length) return; try { await put('documentos', sesLimpia(s)); } catch (e) {} }, 900);
function agregarLineas(txt) {
  const s = PRO.ses; if (!s) return 0; let n = 0, mal = [];
  for (const L of String(txt).split(/\n|(?<=\d)\s*\.\s+(?=[a-záéíóúñ])/i)) { if (!L.trim()) continue; const e = leerLineaEj(L); if (e && (e.s.length || e.n)) { s.ejs.push(e); n++; } else mal.push(L.trim()); }
  if (mal.length) toast('No entendí: ' + mal.slice(0, 2).join(' / '), 6000);
  guardarSes(); return n;
}
function traerRutina() {
  const r = Object.values(S.rutinas).filter(x => x.cid === PRO.cid).sort((a, b) => (b.inicio || b.fecha || '').localeCompare(a.inicio || a.fecha || ''))[0];
  if (!r) return toast('Esta atleta no tiene rutina en Pacman. Escribe o dicta los ejercicios.', 6000);
  const m = modal(`<h3>📋 ¿Qué día de su rutina entrena hoy?</h3><div style="display:grid;gap:8px">${(r.dias || []).map((d, i) => `<button class="big" data-d="${i}">${esc(d.nombre || 'Día ' + (i + 1))} · ${esc(d.titulo || DISENOS.zonasDia(d))}</button>`).join('')}<button data-cerrar>Cancelar</button></div>`);
  m.onclick = e => { const b = e.target.closest('[data-d]'); if (!b) return; const d = r.dias[+b.dataset.d]; cerrar();
    for (const it of d.items || []) if (it.tipo === 'ej') { const reps = (it.series || []).map(x => parseFloat(String(x).replace(',', '.'))).filter(x => !isNaN(x)); PRO.ses.ejs.push({ n: corrNombreEj(it.nombre), s: (reps.length ? reps : [null, null, null]).map(r => ({ r: isNaN(r) ? null : r, kg: null, d: null })), sen: '' }); }
    PRO.ses.titulo = d.nombre || ''; guardarSes(); renderPro(); };
}
const corrNombreEj = n => String(n || '').replace(/[,;:.·]+\s*$/g, '').replace(/\s*[,;:]+\s*(?=\S)/g, ' ').replace(/\(\s*/g, '(').replace(/\s*\)/g, ')').replace(/([^\s(])\(/g, '$1 (').replace(/\s+/g, ' ').trim().replace(/^./, c => c.toUpperCase());
let DESC = null;
const guardarPeak = debounce((cid, pk) => put('clientes', { ...S.clientes[cid], peak: pk }).catch(() => {}), 800);
function descanso(min) {
  clearInterval(DESC?.t); document.getElementById('pro-desc')?.remove();
  const fin = Date.now() + min * 60000, o = document.createElement('div'); o.id = 'pro-desc'; o.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:9999;background:#0d3f2b;color:#fff;border:3px solid #d8b45a;border-radius:18px;padding:12px 18px;font:800 30px Manrope,Arial;box-shadow:0 8px 24px rgba(0,0,0,.35);display:flex;gap:12px;align-items:center';
  o.innerHTML = `<span>⏱</span><b id="pd-t">${min}:00</b><button style="font-size:15px" id="pd-x">✕</button>`; document.body.appendChild(o);
  o.querySelector('#pd-x').onclick = () => { clearInterval(DESC?.t); o.remove(); };
  DESC = { t: setInterval(() => { const r = Math.max(0, fin - Date.now()), s = Math.ceil(r / 1000); o.querySelector('#pd-t').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (!r) { clearInterval(DESC.t); o.querySelector('#pd-t').textContent = '¡A la serie! 🔔'; o.style.background = '#c0392b'; const ac = sonarAlarma(); setTimeout(() => { try { ac?.close(); } catch (e) {} }, 3000); try { navigator.vibrate?.([400, 200, 400]); } catch (e) {} setTimeout(() => o.remove(), 8000); } }, 250) };
}
let WAKE = null; async function pantallaEncendida(on) { try { if (on && !WAKE && navigator.wakeLock) WAKE = await navigator.wakeLock.request('screen'); if (!on && WAKE) { await WAKE.release(); WAKE = null; } } catch (e) {} }
async function terminarSesion() {
  const s = PRO.ses; if (!s) return; if (!s.ejs.length) { PRO.ses = null; renderPro(); return; }
  s.fin = new Date().toTimeString().slice(0, 5);
  if (!s.dur && s.ini && s.fecha === C.hoy()) { const [h1, m1] = s.ini.split(':').map(Number), [h2, m2] = s.fin.split(':').map(Number), d = (h2 * 60 + m2) - (h1 * 60 + m1); if (d > 10 && d < 300) s.dur = d; }
  await put('documentos', sesLimpia(s)); pantallaEncendida(false);
  const res = resumenSesion(s); PRO.ses = null; renderPro();
  modal(`<h3>✅ Sesión guardada</h3>${res}<div class="row" style="margin-top:12px"><button class="pri" data-cerrar>Listo</button></div>`, true);
}
function resumenSesion(s) {
  const c = S.clientes[s.cid], rec = [], lineas = [];
  for (const e of s.ejs) { const a = analizarEj(s.cid, e, s); if (a.some(x => /Récord|subió/.test(x[1]))) rec.push(e.n); lineas.push(`<div class="pro-an"><b>${esc(e.n)}</b> · ${fmt(tonEj(e), 0)} kg movidos · máx ${maxKgEj(e)} kg${e1Ej(e) ? ` · fuerza estimada ${Math.round(e1Ej(e))} kg` : ''}${a.map(x => `<div class="pa-${x[0]}">${esc(x[1])}</div>`).join('')}</div>`); }
  const a = acwr(s.cid);
  const tm = tiemposSes(s), kc = kcalSes(s);
  return `<div class="pro-kp"><div><small>Peso total movido</small><b>${fmt(tonSes(s), 0)} kg</b></div><div><small>Duración</small><b>${durSes(s)} min</b></div><div><small>Gasto ${kc.reloj ? '(reloj)' : 'estimado'}</small><b>${kc.v} kcal</b></div><div><small>Descanso real</small><b>${tm.desc != null ? tm.desc + ' min' : '—'}</b><small>${tm.trans != null ? 'cambio de máquina ' + tm.trans + ' min' : ''}</small></div><div><small>Exigencia</small><b>${cargaSes(s)}</b><small>${+s.sens >= 8 ? 'Fuerte' : +s.sens >= 6 ? 'Media' : 'Suave'}</small></div><div><small>Récords</small><b>${rec.length}</b></div></div>${a ? `<p class="small">${a.r > 1.5 ? '🛑' : a.r > 1.3 ? '⚠' : '✅'} Carga de la semana: ${Math.round(a.r * 100) / 100} veces su promedio del mes.</p>` : ''}${lineas.join('')}`;
}

// ---------- 🏋 máquinas de tu gimnasio (foto + unidad kg/lb + carro) y registro rápido ----------
const maquinas = () => Object.values(S.documentos || {}).filter(d => d.tipo === 'maquina').sort((a, b) => (b.uso || 0) - (a.uso || 0) || porNombre(a, b));
async function nuevaMaquina(file) {
  let th = '', fid = '', sug = { ejercicio: '', unidad: '', carro_kg: 0 };
  if (file) { try { const big = await blobAUrl(await comprimir(file, 900, 0.82)); th = await blobAUrl(await comprimir(urlABlob(big), 260, 0.8)); fid = nid(); await putFoto({ id: fid, data: big }); } catch (e) {} }
  const m = modal(`<h3>🏋 Nueva máquina o equipo</h3>${th ? `<img src="${th}" style="width:150px;height:150px;object-fit:cover;border-radius:14px;float:right;margin-left:10px">` : ''}
    <p class="small mut" id="nm-ia" style="margin-top:0">${file && iaLista() ? '🤖 Reconociendo la máquina…' : 'Escribe el nombre del ejercicio.'}</p>
    <label>Ejercicio<input id="nm-n" placeholder="Ej: Prensa 45, Sentadilla Smith, Mancuernas"></label>
    <div class="row" style="margin:8px 0"><span class="small">Sus pesos están en:</span><button class="mini" data-nu="kg">⚖ Kilos (kg)</button><button class="mini" data-nu="lb">🇺🇸 Libras (lb)</button></div>
    <div class="row"><label style="max-width:170px">Sube de a<input type="number" id="nm-p" inputmode="decimal" placeholder="5"></label><label style="max-width:200px">Peso del carro / barra (kg)<input type="number" id="nm-c" inputmode="decimal" placeholder="0"></label></div>
    <p class="small mut">El carro de la prensa o la barra olímpica (20 kg) se suman solos al peso real. Si no sabes, déjalo en 0.</p>
    <div class="row"><button class="pri" id="nm-ok">💾 Guardar y usar</button><button data-cerrar>Cancelar</button></div>`, true);
  let u = 'kg'; const marcaU = () => m.querySelectorAll('[data-nu]').forEach(b => b.classList.toggle('pri', b.dataset.nu === u)); marcaU();
  m.querySelectorAll('[data-nu]').forEach(b => b.onclick = () => { u = b.dataset.nu; if (!m.querySelector('#nm-p').value) m.querySelector('#nm-p').placeholder = u === 'lb' ? '10' : '5'; marcaU(); });
  if (file && iaLista()) iaPedir('Mira esta foto de una máquina o equipo de gimnasio. Responde JSON {"ejercicio":"nombre corto en español como lo diría un entrenador (ej: Prensa 45, Sentadilla Smith, Hack squat, Extensión de cuádriceps, Polea alta, Mancuernas)","unidad":"kg o lb si se ve escrito en discos, placas o mancuernas; vacío si no se ve","carro_kg":0}', { imagen: await achicarFoto(file, 512) }).then(r => {
    if (r.ejercicio && !m.querySelector('#nm-n').value) m.querySelector('#nm-n').value = corrNombreEj(r.ejercicio);
    if (/^(kg|lb)$/.test(r.unidad)) { u = r.unidad; marcaU(); }
    m.querySelector('#nm-ia').textContent = r.ejercicio ? '🤖 Revisa que el nombre y la unidad estén bien.' : 'No reconocí la máquina: escribe el nombre.';
  }).catch(() => { m.querySelector('#nm-ia').textContent = 'Escribe el nombre del ejercicio (la IA no respondió).'; });
  m.querySelector('#nm-ok').onclick = async () => {
    const n = corrNombreEj(m.querySelector('#nm-n').value); if (!n) return toast('Pon el nombre del ejercicio');
    const doc = { id: 'mq' + nid(), tipo: 'maquina', nombre: n, unidad: u, paso: +m.querySelector('#nm-p').value || (u === 'lb' ? 10 : 5), carro: +m.querySelector('#nm-c').value || 0, foto: fid ? { id: fid, thumb: th } : null, uso: 1 };
    await put('documentos', doc); cerrar(); usarMaquina(doc);
  };
}
function usarMaquina(mq) {
  const s = PRO.ses; if (!s) return;
  const e = { n: mq.nombre, maq: mq.id, u: mq.unidad || 'kg', carro: +mq.carro || 0, s: [], sen: '' }; s.ejs.push(e);
  put('documentos', { ...mq, uso: (mq.uso || 0) + 1 }).catch(() => {});
  guardarSes(); renderPro(); setTimeout(() => document.querySelectorAll('.pro-ej')[s.ejs.length - 1]?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
}
// lo que sigue en el ejercicio: reps del plan y el peso de la vez anterior (misma serie)
function sigSerie(e) {
  const i = e.s.length, plan = planDeRutina(PRO.cid, e.n), h = histEj(PRO.cid, e.n, PRO.ses.fecha, PRO.ses.id).filter(x => !x.soloMax), ant = h[h.length - 1]?.e;
  const r = plan?.[i] ?? e.s[i - 1]?.r ?? ant?.s?.[i]?.r ?? 12;
  let kg = e.s[i - 1]?.kg ?? null; const ka = ant?.s?.[i]?.kg; if (ka != null && (ant.u || 'kg') === (e.u || 'kg')) kg = ka;
  return { r, kg };
}
function serieHecha(i) {
  const s = PRO.ses, e = s.ejs[i], b = e.bor || sigSerie(e), ahora = Date.now();
  if (!(+b.kg) && b.kg !== 0) return toast('Pon el peso de la serie');
  if (e.s.length && e.ult) { const min = (ahora - e.ult) / 60000 - 0.6; if (min > 0 && min < 15) e.s[e.s.length - 1].d = Math.max(0.5, Math.round(min * 2) / 2); }
  else if (!e.s.length && PRO.ultT && ahora - PRO.ultT < 20 * 60000) e.trans = Math.round((ahora - PRO.ultT) / 6000) / 10;
  e.s.push({ r: +b.r || null, kg: +b.kg, d: null, t: ahora }); e.ult = ahora; PRO.ultT = ahora; e.bor = null;
  // descanso: el de la sesión anterior en esa serie, o 2 min
  const h = histEj(PRO.cid, e.n, s.fecha, s.id), ant = h[h.length - 1]?.e, dd = +ant?.s?.[e.s.length - 1]?.d || +e.s[e.s.length - 2]?.d || 2;
  descanso(dd); guardarSes(); renderPro();
}
function pesoCorp(cid) { const ev = evalsDe(cid).filter(e => ipNum(e.peso)).pop(); return ev ? ipNum(ev.peso) : null; }
function kcalSes(s) { if (+s.kcalReloj) return { v: +s.kcalReloj, reloj: 1 }; const p = pesoCorp(s.cid) || (S.clientes[s.cid]?.sexo === 'H' ? 78 : 62), met = +s.sens >= 8 ? 6 : +s.sens >= 6 ? 5 : 3.5; return { v: Math.round(met * p * durSes(s) / 60), reloj: 0 }; }
function tiemposSes(s) {
  const ds = (s.ejs || []).flatMap(e => (e.s || []).map(x => +x.d).filter(Boolean)), tr = (s.ejs || []).map(e => +e.trans).filter(Boolean);
  return { desc: ds.length ? Math.round(ds.reduce((a, b) => a + b, 0) / ds.length * 10) / 10 : null, trans: tr.length ? Math.round(tr.reduce((a, b) => a + b, 0) / tr.length * 10) / 10 : null };
}

// ---------- 🩸 ciclo menstrual (mujeres) ----------
// duración del ciclo: 20 a 45 días; otro número (0, negativo, 3, 280…) se toma como 28
const durCiclo = v => (+v >= 20 && +v <= 45) ? Math.round(+v) : 28;
function faseCiclo(c, f) {
  const ci = c.ciclo; if (!ci?.ultimo || c.sexo === 'H') return null; const dur = durCiclo(ci.dur);
  const d = diasEntre(ci.ultimo, f || C.hoy()); if (d < 0) return null; const dia = (d % dur) + 1, ov = dur - 14;
  const fase = dia <= 5 ? 'menstrual' : dia < ov - 1 ? 'folicular' : dia <= ov + 1 ? 'ovulación' : 'lútea';
  return { dia, fase, dur };
}
const FASE_TX = { menstrual: '🩸 Menstrual: energía más baja; prioriza técnica, sueño y hierro.', folicular: '🌱 Folicular: mejor momento para cargas altas y récords.', 'ovulación': '⚡ Ovulación: fuerza alta; cuida rodillas y calentamiento.', 'lútea': '🌙 Lútea: más retención de líquido y hambre; normal ver el peso subir 0,5–1,5 kg.' };
function rindePorFase(cid) {
  const c = S.clientes[cid], idx = indiceFuerza(cid), g = {};
  for (const s of sesionesEnt(cid)) { const f = faseCiclo(c, s.fecha), v = idx[s.id]; if (!f || v == null) continue; (g[f.fase] = g[f.fase] || []).push(v); }
  const pr = Object.entries(g).filter(([, v]) => v.length >= 2).map(([k, v]) => [k, v.reduce((a, b) => a + b, 0) / v.length]);
  if (pr.length < 2) return null; pr.sort((a, b) => b[1] - a[1]);
  return `🩸 Por su ciclo: rinde más en fase ${pr[0][0]} (${Math.round(pr[0][1])}) y menos en fase ${pr[pr.length - 1][0]} (${Math.round(pr[pr.length - 1][1])}). Planifica los días pesados en su fase ${pr[0][0]}.`;
}
// ---------- 🍽 collage de comidas vs su dieta (IA) ----------
const comidasAtl = cid => Object.values(S.documentos || {}).filter(d => d.tipo === 'comidaatl' && d.cid === cid).sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
function diaDeDieta(d, fecha) {
  const dias = (d.dias || []).filter(x => (x.comidas || []).some(c => c.items?.length)); if (!dias.length) return null;
  const wd = (new Date(fecha + 'T12:00').getDay() + 6) % 7, nom = DIAS_SEM[wd];
  for (const x of dias) { const n = C.norm(x.nombre || ''); if (n.includes(nom)) return x; const r = n.match(/(lunes|martes|miercoles|jueves|viernes|sabado|domingo)\s*(?:a|hasta|-)\s*(lunes|martes|miercoles|jueves|viernes|sabado|domingo)/); if (r && wd >= DIAS_SEM.indexOf(r[1]) && wd <= DIAS_SEM.indexOf(r[2])) return x; }
  return dias[0];
}
async function analizarCollage(file, fecha) {
  const cid = PRO.cid, c = S.clientes[cid]; if (!c) return;
  const d = Object.values(S.dietas).filter(x => x.cid === cid && x.fecha && x.fecha <= fecha).sort((a, b) => b.fecha.localeCompare(a.fecha))[0] || Object.values(S.dietas).filter(x => x.cid === cid).sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''))[0];
  if (!d) return toast('Esta atleta no tiene dieta en Pacman: clona o crea su dieta primero.', 7000);
  if (!iaLista()) return toast('Para analizar el collage conecta la IA de Google en Ajustes.', 7000);
  const dia = diaDeDieta(d, fecha), plan = (dia?.comidas || []).filter(x => x.items?.length).map(cm => `${cm.nombre}: ${cm.items.map(txtItem).join(' + ')}`).join('\n');
  toast('🍽 Analizando el collage con su dieta…', 30000);
  const big = await blobAUrl(await comprimir(file, 1400, 0.85)), th = await blobAUrl(await comprimir(urlABlob(big), 300, 0.8));
  let r; try { r = await iaPedir(`Eres nutricionista deportivo. Esta imagen es un collage con las comidas que una atleta de fisicoculturismo comió en un día. Compáralo con su dieta del día y evalúa el cumplimiento con criterio profesional (porciones aproximadas por foto; cambios equivalentes cuentan como cumplidos). Responde JSON {"cumplimiento":0-100,"comidas":[{"comida":"nombre de la comida del plan","plan":"lo planificado resumido","visto":"lo que se ve en la foto","estado":"ok|parcial|falta|extra","nota":"corto"}],"resumen":"2 frases para el entrenador","kcal_estimadas":número}.\n\nDIETA DEL DÍA (${dia?.nombre || ''}):\n${plan}`, { imagen: await achicarFoto(file, 1024), temp: 0.2 }); }
  catch (e) { return toast('IA: ' + (e.message || e), 7000); }
  const fid = nid(); await putFoto({ id: fid, data: big, cid });
  await put('documentos', { id: 'ca' + fid, tipo: 'comidaatl', cid, fecha, titulo: 'Comidas ' + fmtF(fecha), foto: { id: fid, thumb: th }, res: { cumplimiento: Math.max(0, Math.min(100, +r.cumplimiento || 0)), comidas: (r.comidas || []).slice(0, 10), resumen: String(r.resumen || ''), kcal: +r.kcal_estimadas || null }, dieta: d.titulo || '', dia: dia?.nombre || '' });
  toast(`✅ Cumplimiento del día: ${Math.round(+r.cumplimiento || 0)} %`); renderPro();
}
function cumplSemana(cid) { const desde = new Date(+new Date(C.hoy() + 'T12:00') - 7 * 864e5).toISOString().slice(0, 10), l = comidasAtl(cid).filter(x => x.fecha > desde); return l.length ? Math.round(l.reduce((a, x) => a + (+x.res?.cumplimiento || 0), 0) / l.length) : null; }
// ---------- 🎯 peak week (plan de los últimos 7 días + checklist) ----------
const PEAK_CAMPOS = [['agua', '💧 Agua'], ['carb', '🍚 Carbohidratos'], ['sodio', '🧂 Sodio / sal'], ['ent', '🏋 Entrenamiento'], ['cardio', '🚶 Cardio'], ['poses', '🧍 Poses'], ['nota', '📝 Notas']];
const PEAK_CHECK = [['comidas', 'Comidas del plan'], ['agua', 'Agua'], ['ent', 'Entreno / bombeo'], ['poses', 'Práctica de poses'], ['sueno', 'Durmió 7 h+']];
function htmlPeak(c) {
  if (!c.fcomp) return '<p class="mut" style="margin-top:12px">Pon arriba la fecha de su competencia y aquí aparece su plan de los últimos 7 días.</p>';
  const pk = c.peak || {}, hoy = C.hoy();
  const dias = Array.from({ length: 8 }, (_, i) => { const f = new Date(+new Date(c.fcomp + 'T12:00') - (7 - i) * 864e5).toISOString().slice(0, 10); return { k: i === 7 ? 'D0' : 'D-' + (7 - i), f }; });
  return `<p class="small mut" style="margin:10px 0">Tú decides el protocolo: escribe el plan de cada día y Pacman lo guarda, se lo puedes mandar y marcas lo que cumplió. El día de hoy sale resaltado.</p>
    <div class="row" style="margin-bottom:8px"><button class="pri" id="pk-wa" style="background:#25a35a;border-color:#25a35a">📲 Enviar su peak week por WhatsApp</button><button id="pk-copiar">📋 Copiar el plan de otra atleta</button></div>
    ${dias.map(x => { const v = pk[x.k] || {}, esHoy = x.f === hoy; return `<details class="pk-d${esHoy ? ' hoy' : ''}"${esHoy ? ' open' : ''}><summary><b>${x.k === 'D0' ? '🏆 Día de la competencia' : x.k === 'D-1' ? 'Falta 1 día' : x.k.replace('D-', 'Faltan ') + ' días'}</b> · ${fmtF(x.f)}${esHoy ? ' · <span class="pk-hoy">HOY</span>' : ''}<span class="pk-ok">${PEAK_CHECK.filter(([k]) => v.chk?.[k]).length}/${PEAK_CHECK.length} ✔</span></summary>
      <div class="pk-g">${PEAK_CAMPOS.map(([k, l]) => `<label>${l}<input data-pk="${x.k}|${k}" value="${esc(v[k] || '')}" placeholder="${k === 'agua' ? 'Ej: 6 litros' : k === 'carb' ? 'Ej: 150 g' : ''}"></label>`).join('')}<label>⚖ Peso de la mañana<input type="number" inputmode="decimal" data-pk="${x.k}|peso" value="${esc(v.peso || '')}"></label></div>
      <div class="row" style="margin-top:6px">${PEAK_CHECK.map(([k, l]) => `<label class="pk-c"><input type="checkbox" data-pkc="${x.k}|${k}"${v.chk?.[k] ? ' checked' : ''}> ${l}</label>`).join('')}</div></details>`; }).join('')}`;
}
// ---------- 🧍 práctica de poses ----------
const POSES_COMP = ['Frente', 'Espalda', 'Lado derecho', 'Lado izquierdo', 'Cuarto de vuelta', 'Doble bíceps', 'Abdominales y muslos', 'Pasarela / caminata', 'Pose libre'];
const posesAtl = cid => Object.values(S.documentos || {}).filter(d => d.tipo === 'pose' && d.cid === cid).sort((a, b) => (a.fecha || '').localeCompare(b.fecha || ''));
async function subirPose(files) {
  const cid = PRO.cid; if (!files.length) return;
  const lst = []; for (const f of files) { try { const src = await blobAUrl(await comprimir(f, 1400, 0.85)); lst.push({ src, th: await blobAUrl(await comprimir(urlABlob(src), 300, 0.8)) }); } catch (e) {} }
  if (!lst.length) return;
  const m = modal(`<h3>🧍 Práctica de poses</h3><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">${lst.map(x => `<img src="${x.th}" style="height:110px;border-radius:10px">`).join('')}</div>
    <div class="row"><label style="max-width:220px">Pose<select id="po-p">${POSES_COMP.map(p => `<option>${p}</option>`).join('')}</select></label><label style="max-width:170px">Fecha<input type="date" id="po-f" value="${C.hoy()}"></label><label style="max-width:150px">Nota (1–10)<input type="number" min="1" max="10" id="po-n" placeholder="7"></label></div>
    <label>Corrección para la atleta<textarea id="po-c" rows="2" placeholder="Ej: abrir más los dorsales, bajar hombros, sonreír, girar la cadera"></textarea></label>
    <div class="row" style="margin-top:8px"><button class="pri" id="po-ok">💾 Guardar</button><button id="po-dic">🎤 Dictar corrección</button><button data-cerrar>Cancelar</button></div>`, true);
  m.querySelector('#po-dic').onclick = e => dictar(e.currentTarget, m.querySelector('#po-c'));
  m.querySelector('#po-ok').onclick = async () => { const pose = m.querySelector('#po-p').value, fecha = m.querySelector('#po-f').value || C.hoy(), nota = +m.querySelector('#po-n').value || null, cor = m.querySelector('#po-c').value.trim(); cerrar();
    for (const x of lst) { const id = nid(); await putFoto({ id, data: x.src, cid }); await put('documentos', { id: 'po' + id, tipo: 'pose', cid, fecha, titulo: pose + ' ' + fmtF(fecha), pose, nota, cor, foto: { id, thumb: x.th } }); }
    toast('✅ Pose guardada'); renderPro(); };
}
function htmlPoses(cid) {
  const l = posesAtl(cid); if (!l.length) return '<p class="mut">Sin fotos de poses todavía.</p>';
  const g = {}; for (const p of l) (g[p.pose] = g[p.pose] || []).push(p);
  return Object.entries(g).map(([pose, v]) => `<div class="card"><h4 style="margin:0 0 6px">${esc(pose)} <span class="small mut">${v.length} práctica${v.length === 1 ? '' : 's'}${v.length > 1 && v[0].nota && v[v.length - 1].nota ? ` · nota ${v[0].nota} → ${v[v.length - 1].nota}` : ''}</span></h4><div style="display:flex;gap:10px;overflow-x:auto">${v.slice().reverse().map(p => `<div class="pro-fo" style="flex:0 0 150px"><img src="${p.foto?.thumb || ''}" alt=""><small>${fmtF(p.fecha)}${p.nota ? ' · ⭐' + p.nota : ''}${p.cor ? '<br>' + esc(p.cor) : ''}</small><button class="mini del" data-pod="${p.id}">🗑</button></div>`).join('')}</div>${v[v.length - 1].cor ? `<button class="mini" data-powa="${v[v.length - 1].id}" style="margin-top:6px">📲 Mandarle la corrección</button>` : ''}</div>`).join('');
}
// ---------- pantalla ----------
function renderPro() {
  const box = $('#pro-box'); if (!box) return;
  const at = atletasPro();
  if (!PRO.cid || !S.clientes[PRO.cid] || S.clientes[PRO.cid].tipo !== 'comp') PRO.cid = at[0]?.id || '';
  $('#pro-chips').innerHTML = at.map(c => { const s = semanasComp(c); return `<button class="pro-chip${c.id === PRO.cid ? ' on' : ''}" data-pc="${c.id}"><b>${esc(c.nombre)}</b><small>${s == null ? 'sin fecha de competencia' : s >= 0 ? `faltan ${s} sem` : 'ya compitió'}</small></button>`; }).join('') || '<p class="mut">Todavía no tienes atletas. Toca «➕ Agregar atleta» y elige a tu competidora (por ejemplo Gabi).</p>';
  const c = S.clientes[PRO.cid]; if (!c) { box.innerHTML = ''; return; }
  const sem = semanasComp(c), k = avisoCalorias(c.id), kc = dietasAtl(c.id).slice(-1)[0], ses = sesionesEnt(c.id), a = acwr(c.id);
  const ult = ses[ses.length - 1], fotos = fotosAtl(c.id);
  const semaf = a ? (a.r > 1.5 ? 'r' : a.r > 1.3 || a.r < 0.8 ? 'a' : 'v') : 'n';
  let h = `<div class="pro-top"><div><h3 style="margin:0">🏆 ${esc(c.nombre)}</h3><div class="small mut">${esc(c.cat || '')}${c.fed ? ' · ' + esc(c.fed) : ''}</div></div>
    <div class="pro-cd"><b>${sem == null ? '—' : Math.max(0, sem)}</b><small>${sem == null ? 'pon su fecha de competencia' : (Math.max(0, sem) === 1 ? 'semana para competir' : 'semanas para competir') + (c.fcomp ? ' · ' + fmtF(c.fcomp) : '')}</small></div>
    <label class="small">Etapa<select id="pro-etapa">${ETAPAS.map(([v, l]) => `<option value="${v}"${(c.etapa || '') === v ? ' selected' : ''}>${l}</option>`).join('')}<option value=""${!c.etapa ? ' selected' : ''}>— Elegir —</option></select></label>
    <label class="small">Competencia<input type="date" id="pro-fcomp" value="${c.fcomp || ''}"></label>
    <div class="pro-sem s-${semaf}" title="Carga de la semana">${{ v: '🟢 Carga óptima', a: '🟡 Vigilar carga', r: '🔴 Sobrecarga', n: '⚪ Sin datos' }[semaf]}</div></div>
    <div class="pro-av">${(mp => mp ? `<span>🎯 Su plan: <b>${fmt(mp.kcal, 0)} kcal</b> · P ${fmt(mp.p, 0)} · CH ${fmt(mp.ch, 0)} · G ${fmt(mp.f, 0)} g${kc ? (Math.abs(kc.kcal - mp.kcal) > 60 ? ` <span style="color:#b35c00">(la dieta da ${fmt(Math.abs(kc.kcal - mp.kcal), 0)} kcal ${kc.kcal > mp.kcal ? 'de más' : 'de menos'})</span>` : ' ✓') : ''}</span>` : '')(metaClienta(c.id))}${kc ? `<span>🍽 Dieta actual: <b>${fmt(kc.kcal, 0)} kcal</b> (${fmtF(kc.fecha)})</span>` : '<span>🍽 Sin dieta con calorías en Pacman</span>'}${ult ? `<span>🏋 Último entreno: <b>${fmtF(ult.fecha)}</b></span>` : ''}<span>📸 ${fotos.length} fotos</span>${(v => v != null ? `<span>🍽 Dieta cumplida (7 días): <b>${v} %</b></span>` : '')(cumplSemana(c.id))}</div>
    ${c.salud?.enfoque?.entreno?.length ? `<details class="pro-alerta pa-aviso" style="margin:8px 0"><summary style="cursor:pointer"><b>📘 Enfoque del informe final (${fmtF(c.salud.enfoque.fecha)})</b></summary>${c.salud.enfoque.entreno.map(x => '🏋 ' + esc(x)).join('<br>')}${(c.salud.enfoque.descanso || []).map(x => '<br>😴 ' + esc(x)).join('')}</details>` : ''}
    ${c.sexo !== 'H' ? (() => { const f = faseCiclo(c); return `<div class="pro-ciclo">${f ? `<b>🩸 Día ${f.dia} de su ciclo · fase ${f.fase}</b><span>${esc(FASE_TX[f.fase])}</span>` : '<b>🩸 Ciclo menstrual</b><span>Anota cuándo empezó su último periodo para cruzarlo con su fuerza y su peso.</span>'}<div class="row"><button class="mini" id="cic-hoy">🩸 Hoy le empezó</button><label class="small" style="max-width:160px">Último inicio<input type="date" id="cic-ult" value="${c.ciclo?.ultimo || ''}"></label><label class="small" style="max-width:110px">Dura (días)<input type="number" id="cic-dur" min="20" max="45" inputmode="numeric" value="${c.ciclo?.dur || 28}"></label></div></div>`; })() : ''}
    ${k ? `<div class="pro-alerta pa-${k.t}">${esc(k.txt)}</div>` : ''}
    <div class="tabs" id="pro-tabs">${[['ent', '🏋 Entrenamiento'], ['sup', '📈 Supercompensación'], ['sal', '🩺 Salud y ciclos'], ['com', '🍽 Comidas'], ['peak', '🎯 Peak week'], ['pos', '🧍 Poses'], ['fot', '📸 Fotos'], ['inf', '📖 Informe']].map(([t, l]) => `<button data-pt="${t}" class="${PRO.tab === t ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  if (PRO.tab === 'ent') h += PRO.ses ? htmlSesion() : `<div class="row" style="margin:12px 0"><button class="pri big" id="pro-nueva">▶ Empezar sesión de hoy</button></div>${ses.length ? `<div class="card"><h3 style="margin-top:0">Sus sesiones</h3>${ses.slice().reverse().slice(0, 30).map(s => `<div class="pro-hs"><b>${fmtF(s.fecha)}</b> <span>${esc((s.ejs || []).map(e => e.n).slice(0, 4).join(', '))}${(s.ejs || []).length > 4 ? '…' : ''}</span><span class="small">${fmt(tonSes(s), 0)} kg · ${durSes(s)} min · ${kcalSes(s).v} kcal</span><button class="mini" data-pse="${s.id}">✏ Abrir</button><button class="mini del" data-psd="${s.id}">🗑</button></div>`).join('')}</div>` : '<p class="mut">Aún no hay sesiones. Toca «▶ Empezar sesión de hoy».</p>'}`;
  if (PRO.tab === 'sup') { const cb = cubos(c.id, PRO.per); h += `<div class="row" style="margin:12px 0">${[['semana', 'Semana'], ['mes', 'Mes'], ['trim', 'Trimestre'], ['anio', 'Año']].map(([p, l]) => `<button class="${PRO.per === p ? 'pri' : ''}" data-pp="${p}">${l}</button>`).join('')}</div>
    <div class="card">${grafPro(cb)}</div><div class="card"><h3 style="margin-top:0">🧠 Lectura del entrenador</h3>${lecturaPeriodo(c.id, cb).map(t => `<p style="margin:6px 0">${esc(t)}</p>`).join('')}<div id="pro-ia">${PRO.ia[c.id] ? `<div class="pro-iatx">${esc(PRO.ia[c.id]).replace(/\n/g, '<br>')}</div>` : ''}</div><button id="pro-iab">🤖 Análisis detallado con IA</button></div>${htmlRecords(c.id)}`; }
  if (PRO.tab === 'com') { const l = comidasAtl(c.id); h += `<div class="row" style="margin:12px 0;align-items:flex-end"><label style="max-width:180px">Fecha de las comidas<input type="date" id="pc-f" value="${C.hoy()}"></label><label class="btn pri big" style="cursor:pointer;margin:0">🍽 Subir collage del día<input type="file" accept="image/*" id="pc-file" class="vh"></label></div><p class="small mut">La IA compara el collage con su dieta de ese día y te dice qué cumplió, qué cambió y qué faltó.</p>
    ${l.map(x => `<div class="card pc-it"><img src="${x.foto?.thumb || ''}" alt=""><div><b>${fmtF(x.fecha)} · <span class="pc-p p${x.res.cumplimiento >= 85 ? 'v' : x.res.cumplimiento >= 70 ? 'a' : 'r'}">${x.res.cumplimiento} % cumplido</span></b><div class="small mut">${esc(x.dieta)}${x.dia ? ' · ' + esc(x.dia) : ''}${x.res.kcal ? ' · ~' + fmt(x.res.kcal, 0) + ' kcal' : ''}</div><p style="margin:6px 0">${esc(x.res.resumen)}</p>${(x.res.comidas || []).map(cm => `<div class="small">${{ ok: '✅', parcial: '🟡', falta: '❌', extra: '➕' }[cm.estado] || '•'} <b>${esc(cm.comida)}</b>: ${esc(cm.visto || '')}${cm.nota ? ' — ' + esc(cm.nota) : ''}</div>`).join('')}<button class="mini del" data-pcd="${x.id}" style="margin-top:6px">🗑</button></div></div>`).join('') || '<p class="mut">Todavía no hay collages.</p>'}`; }
  if (PRO.tab === 'peak') h += htmlPeak(c);
  if (PRO.tab === 'sal') h += '<div id="pro-sal" style="margin-top:10px"></div>';
  if (PRO.tab === 'pos') h += `<div class="row" style="margin:12px 0"><label class="btn pri big" style="cursor:pointer;margin:0">🧍 Subir fotos de poses<input type="file" accept="image/*" multiple id="po-file" class="vh"></label><span class="small mut">Guarda cada práctica con su nota y tu corrección para ver cómo mejora.</span></div>${htmlPoses(c.id)}`;
  if (PRO.tab === 'fot') h += `<div class="row" style="margin:12px 0"><label class="btn pri big" style="cursor:pointer;margin:0">📸 Sacar o subir fotos<input type="file" id="pro-fot" accept="image/*" multiple class="vh"></label><span class="small mut">Sube todas: Pacman guarda solo las mejores (más nítidas y con buena luz).</span></div>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:10px">${fotos.slice().reverse().map(f => `<div class="pro-fo"><img src="${f.foto?.thumb || ''}" alt=""><small>${fmtF(f.fecha)} · ⭐${f.pts || ''}</small><button class="mini del" data-pfd="${f.id}">🗑</button></div>`).join('') || '<p class="mut">Sin fotos todavía.</p>'}</div>`;
  if (PRO.tab === 'inf') h += `<div class="card"><h3 style="margin-top:0">📖 Informe de atleta en libro</h3><p>Portada con su etapa y semanas para competir, resumen del entrenador, récords y fuerza por ejercicio, supercompensación con calorías, y sus mejores fotos (mejoradas en luz y nitidez, sin cambiar cara ni silueta).</p>
    <label class="small">Periodo<select id="pro-iper">${[['mes', 'Último mes'], ['trim', 'Último trimestre'], ['anio', 'Último año']].map(([p, l]) => `<option value="${p}">${l}</option>`).join('')}</select></label>
    <div style="display:grid;gap:10px;margin-top:10px"><button class="pri big" id="pro-inf-pdf" style="background:#25a35a;border-color:#25a35a">📖 Enviar libro PDF por WhatsApp</button><button id="pro-inf-ver">👀 Ver / descargar el PDF primero</button></div></div>`;
  box.innerHTML = h;
  if (PRO.tab === 'sal') { const sb = $('#pro-sal'); if (!sb.dataset.ev) { eventosSalud(sb); sb.dataset.ev = 1; } renderSalud(c.id, sb); }
}
function htmlRecords(cid) {
  const m = {}; for (const s of sesionesEnt(cid)) for (const e of s.ejs || []) { const k = keyEj(e.n), x = m[k] || (m[k] = { n: e.n, kg: 0, e1: 0, f0: s.fecha, e10: 0, ult: s.fecha, ses: 0 }); x.ses++; x.ult = s.fecha; if (maxKgEj(e) > x.kg) x.kg = maxKgEj(e); const v = e1Ej(e); if (v) { if (!x.e10) x.e10 = v; if (v > x.e1) x.e1 = v; } }
  const l = Object.values(m).sort((a, b) => b.ses - a.ses).slice(0, 12); if (!l.length) return '';
  return `<div class="card"><h3 style="margin-top:0">🏅 Récords por ejercicio</h3><table class="pro-tb"><tr><th>Ejercicio</th><th>Máx. peso</th><th>Fuerza máx. estimada</th><th>Cambio</th><th>Sesiones</th></tr>${l.map(x => `<tr><td>${esc(x.n)}</td><td>${x.kg} kg</td><td>${x.e1 ? Math.round(x.e1) + ' kg' : '—'}</td><td>${x.e10 && x.e1 > x.e10 ? '+' + Math.round((x.e1 / x.e10 - 1) * 100) + ' %' : '—'}</td><td>${x.ses}</td></tr>`).join('')}</table></div>`;
}
function htmlSesion() {
  const s = PRO.ses;
  return `<div class="card pro-ses"><div class="row" style="align-items:flex-end"><label style="max-width:170px">Fecha<input type="date" id="ps-fecha" value="${s.fecha}"></label><label style="max-width:140px">Duración (min)<input type="number" id="ps-dur" value="${s.dur || ''}" placeholder="auto"></label><label style="max-width:240px">Esfuerzo de la sesión: <b id="ps-sv">${s.sens}</b>/10<input type="range" min="1" max="10" id="ps-sens" value="${s.sens}"></label><label style="max-width:150px">🔥 kcal del reloj<input type="number" inputmode="numeric" id="ps-kc" value="${s.kcalReloj || ''}" placeholder="opcional"></label><label style="max-width:150px">❤ FC media<input type="number" inputmode="numeric" id="ps-fc" value="${s.fc || ''}" placeholder="opcional"></label></div>
    <div class="small" style="font-weight:700;margin-top:8px">🏋 Toca la máquina (o agrega una nueva):</div><div class="pro-maqs">${maquinas().slice(0, 24).map(m => `<button class="pro-mq" data-maq="${m.id}">${m.foto?.thumb ? `<img src="${m.foto.thumb}" alt="">` : '<span>🏋</span>'}<small>${esc(m.nombre)}</small><em>${m.unidad === 'lb' ? 'lb' : 'kg'}</em></button>`).join('')}<label class="pro-mq pro-mqn"><span>📸</span><small>Nueva máquina (foto)</small><input type="file" accept="image/*" capture="environment" id="ps-mqf" class="vh"></label><button class="pro-mq pro-mqn" id="ps-mqs"><span>✍</span><small>Sin foto</small></button></div>
    <div class="pro-in"><textarea id="ps-txt" rows="2" placeholder="Escribe o dicta: Prensa 45 · 20/18/15/12/10/8 · 100/140/180/220/260/300 kg · 1/2/3/3/3 min · medio"></textarea><div class="row"><button class="pri" id="ps-add">➕ Agregar</button><button id="ps-dic">🎤 Dictar</button><button id="ps-rut">📋 Traer de su rutina</button></div></div>
    <div class="row" style="margin:8px 0"><span class="small mut">Descanso:</span>${[1, 1.5, 2, 3].map(m => `<button class="mini" data-pdm="${m}">⏱ ${m} min</button>`).join('')}</div>
    ${s.ejs.map((e, i) => { const a = analizarEj(s.cid, e, s); return `<div class="pro-ej"><div class="row" style="align-items:center"><input class="pe-n" data-en="${i}" value="${esc(e.n)}"><button class="mini del" data-edel="${i}" style="margin-left:auto">🗑</button></div>
      <div class="row" style="align-items:center;gap:6px;margin:4px 0"><button class="mini${e.u !== 'lb' ? ' pri' : ''}" data-eu="${i}|kg">kg</button><button class="mini${e.u === 'lb' ? ' pri' : ''}" data-eu="${i}|lb">lb</button><label class="small" style="max-width:150px;display:flex;align-items:center;gap:4px">+ carro<input type="number" inputmode="decimal" data-ec="${i}" value="${e.carro || ''}" placeholder="0" style="width:70px;padding:6px">kg</label><span class="small mut">${fmt(tonEj(e), 0)} kg movidos · máx ${maxKgEj(e)} kg${e1Ej(e) ? ` · fuerza est. ${Math.round(e1Ej(e))} kg` : ''}${e.trans ? ` · llegó en ${e.trans} min` : ''}</span></div>
      ${(() => { const b = e.bor || (e.bor = sigSerie(e)), un = e.u === 'lb' ? 'lb' : 'kg'; return `<div class="pro-rap"><b>Serie ${e.s.length + 1}</b><div class="pr-c"><small>Reps</small><button data-rp="${i}|r|-1">−</button><input type="number" inputmode="numeric" data-rb="${i}|r" value="${b.r ?? ''}"><button data-rp="${i}|r|1">+</button></div><div class="pr-c"><small>Peso (${un})</small><button data-rp="${i}|kg|-1">−</button><input type="number" inputmode="decimal" data-rb="${i}|kg" value="${b.kg ?? ''}"><button data-rp="${i}|kg|1">+</button></div><button class="pri pr-ok" data-sok="${i}">✔ Serie hecha</button></div>`; })()}
      <table class="pro-tb"><tr><th>Serie</th><th>Reps</th><th>${e.u === 'lb' ? 'Lb' : 'Kg'}</th><th>Descanso (min)</th><th></th></tr>${e.s.map((x, j) => `<tr><td>${j + 1}</td><td><input type="number" inputmode="decimal" data-e="${i}" data-s="${j}" data-k="r" value="${x.r ?? ''}"></td><td><input type="number" inputmode="decimal" data-e="${i}" data-s="${j}" data-k="kg" value="${x.kg ?? ''}"></td><td><input type="number" inputmode="decimal" step="0.5" data-e="${i}" data-s="${j}" data-k="d" value="${x.d ?? ''}"></td><td><button class="mini" data-sdel="${i}|${j}">✕</button></td></tr>`).join('')}</table>
      <div class="row"><button class="mini" data-sadd="${i}">+ Serie</button><span class="small mut">¿Cómo lo sintió?</span>${['suave', 'medio', 'fuerte'].map(v => `<button class="mini${e.sen === v ? ' pri' : ''}" data-esen="${i}|${v}">${{ suave: '🟢 Suave', medio: '🟡 Medio', fuerte: '🔴 Fuerte' }[v]}</button>`).join('')}</div>
      ${a.length ? `<div class="pro-an">${a.map(x => `<div class="pa-${x[0]}">${esc(x[1])}</div>`).join('')}</div>` : ''}</div>`; }).join('')}
    <div class="row" style="margin-top:12px"><button class="pri big" id="ps-fin" style="background:#25a35a;border-color:#25a35a">✅ Terminar y guardar sesión</button><button id="ps-cancel">Salir sin cambios</button></div></div>`;
}
// ---------- informe de atleta en libro ----------
async function informeAtleta(cid, per, modo) {
  const c = S.clientes[cid]; await cargarLib(LIB.h2c); toast('📖 Armando el informe de atleta (mejorando las fotos)…', 30000);
  const cb = cubos(cid, per), lect = lecturaPeriodo(cid, cb), ses = sesionesEnt(cid), sem = semanasComp(c), kc = dietasAtl(cid).slice(-1)[0];
  const desde = cb[0].a, enP = ses.filter(s => s.fecha >= desde), idx = indiceFuerza(cid), iv = enP.map(s => idx[s.id]).filter(x => x != null);
  const rec = []; const m = {}; for (const s of ses) for (const e of s.ejs || []) { const k = keyEj(e.n), x = m[k] || (m[k] = { n: e.n, kg: 0, e1: 0, e10: 0, ses: 0, serie: [] }); x.ses++; x.kg = Math.max(x.kg, maxKgEj(e)); const v = e1Ej(e); if (v) { if (!x.e10) x.e10 = v; x.e1 = Math.max(x.e1, v); x.serie.push([s.fecha.slice(5).split('-').reverse().join('/'), Math.round(v)]); } }
  const ejs = Object.values(m).sort((a, b) => b.ses - a.ses).slice(0, 10);
  const fsel = fotosAtl(cid).filter(f => f.fecha >= desde).sort((a, b) => (b.pts || 0) - (a.pts || 0)).slice(0, 8).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const fotos = []; for (const f of fsel) { const d = await getFoto(f.foto?.id) || f.foto?.thumb; if (d) fotos.push({ src: await mejorarFoto(d, 1500, 'pro').catch(() => d), f: fmtF(f.fecha) }); }
  const o = { cliente: c.nombre, sexo: c.sexo === 'H' ? 'H' : 'M', cel: cfg().telLibro || '62275500', etapa: (ETAPAS.find(x => x[0] === c.etapa) || [0, '—'])[1], comp: c.fcomp ? fmtF(c.fcomp) : '—', faltan: sem == null ? '—' : Math.max(0, sem) + ' semanas', sesiones: enP.length, kcal: kc ? fmt(kc.kcal, 0) + ' kcal' : '—',
    periodo: { mes: 'Último mes', trim: 'Último trimestre', anio: 'Último año' }[per], kpi: [['Sesiones', enP.length], ['Tonelaje', (t => t >= 10000 ? fmt(t / 1000, 1) + ' t' : fmt(t, 0) + ' kg')(enP.reduce((a, s) => a + tonSes(s), 0))], ['Fuerza', iv.length >= 2 ? (iv[iv.length - 1] - iv[0] >= 0 ? '+' : '') + Math.round((iv[iv.length - 1] - iv[0]) * 10) / 10 + ' pts' : '—'], ['Récords', ejs.filter(x => x.e1 > x.e10).length]],
    lectura: lect, ia: PRO.ia[cid] || '', ejs: ejs.map(x => ({ n: x.n, kg: x.kg, e1: x.e1 ? Math.round(x.e1) : 0, cam: x.e10 && x.e1 > x.e10 ? '+' + Math.round((x.e1 / x.e10 - 1) * 100) + ' %' : '—', serie: x.serie.slice(-12) })), graf: grafPro(cb, 300), fotos };
  const pags = DISENOS.informeAtleta(o), out = [], box = $('#render');
  try { await Promise.all(['800 16px Manrope', '500 16px Inter', '700 16px "Barlow Condensed"', 'italic 900 16px Montserrat'].map(f => document.fonts.load(f))); } catch (e) {}
  for (const h of pags) { box.innerHTML = h; await Promise.all([...box.querySelectorAll('img')].map(im => im.complete ? 0 : new Promise(ok => { im.onload = im.onerror = ok; }))); const cv = await aCanvas(box.querySelector('.ip'), 2); cv._ancho = 1024; out.push(cv); }
  box.innerHTML = ''; if (modo === 'canvas') return out;
  const blob = await pdfLibro(out), nom = `Atleta ${c.nombre} ${C.hoy()}`.replace(/[^\p{L}\p{N} ._-]/gu, '');
  if (modo === 'ver') return descargar(blob, nom + '.pdf');
  return enviarArchivo(c, blob, nom + '.pdf', `Hola ${separarNombre(c)[0]}, aquí tienes tu informe de atleta 🏆💪`);
}
async function iaAtleta(cid) {
  const c = S.clientes[cid], cb = cubos(cid, 'trim'), ses = sesionesEnt(cid).slice(-12), sem = semanasComp(c);
  const datos = { sexo: c.sexo === 'H' ? 'hombre' : 'mujer', categoria: c.cat || '', etapa: (ETAPAS.find(x => x[0] === c.etapa) || [0, 'sin definir'])[1], semanas_para_competir: sem, calorias_dietas: dietasAtl(cid).slice(-4).map(x => ({ fecha: x.fecha, kcal: x.kcal })), semanas: cb.filter(x => x.n).map(x => ({ semana: x.l, sesiones: x.n, carga: x.carga, tonelaje: Math.round(x.ton), fuerza: x.ind && Math.round(x.ind * 10) / 10 })),
    sesiones: ses.map(s => ({ fecha: s.fecha, esfuerzo: s.sens, min: durSes(s), ejercicios: (s.ejs || []).map(e => ({ n: e.n, series: (e.s || []).map(x => `${x.kg ?? '?'}kg x ${x.r ?? '?'}${x.d ? ' desc ' + x.d + 'min' : ''}`).join(', '), sensacion: e.sen || '' })) })), lectura_reglas: lecturaPeriodo(cid, cb) };
  const r = await iaPedir(`Eres el mejor preparador físico del mundo en fisicoculturismo femenino y masculino (NPC/IFBB). Analiza de forma minuciosa y profesional el entrenamiento de una atleta que compite (datos anónimos abajo). Escribe en español sencillo, para el entrenador, en 8 a 12 viñetas cortas que empiecen con un emoji: 1) cómo va según su etapa y las semanas que faltan, 2) supercompensación y fatiga, 3) qué ejercicios progresan y cuáles se estancan (con números), 4) si los pesos son demasiado o puede más (con kg concretos para la próxima sesión), 5) relación entre las calorías de la dieta y su rendimiento, 6) recomendación para la próxima semana (volumen, intensidad, descarga, cardio, descanso). No inventes datos que no estén. Responde JSON {"analisis":"texto con viñetas separadas por saltos de línea"}.\n\nDATOS:\n${JSON.stringify(datos)}`, { temp: 0.4, sensible: true });
  return String(r.analisis || '').trim();
}


eventosSalud($('#sal-box'));
// conexiones de Negocio
$('#neg-box').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.nf) { NEG_F = d.nf; return renderNegocio(); }
  if (d.np) return registrarPago(d.np);
  if (d.nplan) return planPago(d.nplan);
  if (d.nr) return waTexto(S.clientes[d.nr], msgCobro(S.clientes[d.nr]));
  if (d.ne) return waTexto(S.clientes[d.ne], msgEnfria(S.clientes[d.ne]));
  if (d.nok) { await put('clientes', { ...S.clientes[d.nok], enfriaOk: C.hoy() }); toast('👍 Anotado. Te vuelvo a avisar si sigue sin actividad.'); return renderNegocio(); }
  if (d.narch) { const c = S.clientes[d.narch]; if (await confirmar('Ya no entrena', `${c.nombre} pasa a «Archivadas» (no se borra nada; vuelve sola si la evalúas otra vez).`, 'Archivar')) { await put('clientes', { ...c, archivado: true }); renderNegocio(); } }
});
$('#neg-box').addEventListener('change', e => { if (e.target.id === 'neg-mes') { NEG_MES = e.target.value; renderNegocio(); } if (e.target.id === 'neg-umb') { setCfg({ enfria: +e.target.value }); renderNegocio(); } });
// conexiones de la pantalla Atletas Pro
$('#pro-agregar').onclick = () => {
  const ya = new Set(atletasPro().map(c => c.id)), ls = clientesActivos().filter(c => !ya.has(c.id)).sort(porNombre);
  const m = modal(`<h3>➕ Agregar atleta que compite</h3><input id="pa-q" placeholder="Busca el nombre: ej. Gabi" style="margin-bottom:8px"><div id="pa-l" style="display:grid;gap:6px;max-height:50vh;overflow:auto"></div><div class="row" style="margin-top:10px"><button data-cerrar>Cancelar</button></div>`);
  const pintarL = () => { const q = C.norm(m.querySelector('#pa-q').value); m.querySelector('#pa-l').innerHTML = ls.filter(c => !q || C.norm(c.nombre).includes(q)).slice(0, 40).map(c => `<button data-pa="${c.id}" style="text-align:left">${esc(c.nombre)}</button>`).join('') || '<p class="mut">No encontré a nadie con ese nombre.</p>'; };
  m.querySelector('#pa-q').oninput = pintarL; pintarL();
  m.querySelector('#pa-l').onclick = async e => { const b = e.target.closest('[data-pa]'); if (!b) return; const c = S.clientes[b.dataset.pa]; cerrar(); await put('clientes', { ...c, tipo: 'comp' }); PRO.cid = c.id; renderPro(); toast(`🏆 ${c.nombre} ya está en Atletas Pro`); };
};
$('#pro-chips').onclick = e => { const b = e.target.closest('[data-pc]'); if (!b) return; if (PRO.ses && PRO.ses.cid !== b.dataset.pc) PRO.ses = null; PRO.cid = b.dataset.pc; renderPro(); };
$('#pro-box').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const c = S.clientes[PRO.cid], s = PRO.ses;
  if (b.dataset.pt) { PRO.tab = b.dataset.pt; return renderPro(); }
  if (b.dataset.pp) { PRO.per = b.dataset.pp; return renderPro(); }
  if (b.id === 'pro-nueva') { nuevaSesion(); pantallaEncendida(true); return; }
  if (b.id === 'ps-add') { const n = agregarLineas($('#ps-txt').value); if (n) { $('#ps-txt').value = ''; renderPro(); } return; }
  if (b.id === 'ps-dic') return dictar(b, $('#ps-txt'), fin => { if (fin && $('#ps-txt').value.trim()) { const n = agregarLineas($('#ps-txt').value); if (n) { $('#ps-txt').value = ''; renderPro(); } } });
  if (b.id === 'ps-rut') return traerRutina();
  if (b.id === 'ps-fin') return terminarSesion();
  if (b.id === 'ps-cancel') { PRO.ses = null; pantallaEncendida(false); return renderPro(); }
  if (b.dataset.pdm) return descanso(+b.dataset.pdm);
  if (b.dataset.maq) { const mq = S.documentos[b.dataset.maq]; if (mq) usarMaquina(mq); return; }
  if (b.id === 'ps-mqs') return nuevaMaquina(null);
  if (b.dataset.sok != null) return serieHecha(+b.dataset.sok);
  if (b.dataset.rp) { const [i, k, d] = b.dataset.rp.split('|'), e = s.ejs[+i], bo = e.bor || (e.bor = sigSerie(e)), paso = k === 'r' ? 1 : pasoEj(e); bo[k] = Math.max(0, Math.round(((+bo[k] || 0) + paso * +d) * 10) / 10); const inp = $(`[data-rb="${i}|${k}"]`); if (inp) inp.value = bo[k]; return; }
  if (b.dataset.eu) { const [i, u] = b.dataset.eu.split('|'), e = s.ejs[+i]; e.u = u; e.bor = null; if (e.maq && S.documentos[e.maq]) put('documentos', { ...S.documentos[e.maq], unidad: u }); guardarSes(); return renderPro(); }
  if (b.dataset.sadd != null) { const ej = s.ejs[+b.dataset.sadd], u = ej.s[ej.s.length - 1] || {}; ej.s.push({ r: u.r ?? null, kg: u.kg ?? null, d: u.d ?? null }); guardarSes(); return renderPro(); }
  if (b.dataset.sdel) { const [i, j] = b.dataset.sdel.split('|').map(Number); s.ejs[i].s.splice(j, 1); guardarSes(); return renderPro(); }
  if (b.dataset.edel != null) { s.ejs.splice(+b.dataset.edel, 1); guardarSes(); return renderPro(); }
  if (b.dataset.esen) { const [i, v] = b.dataset.esen.split('|'); s.ejs[+i].sen = s.ejs[+i].sen === v ? '' : v; guardarSes(); return renderPro(); }
  if (b.dataset.pse) { PRO.ses = JSON.parse(JSON.stringify(S.documentos[b.dataset.pse])); return renderPro(); }
  if (b.dataset.psd) { if (await confirmar('Borrar sesión', 'Se borra esta sesión de entrenamiento de Pacman.', 'Borrar')) { await del('documentos', b.dataset.psd); renderPro(); } return; }
  if (b.dataset.pfd) { const d = S.documentos[b.dataset.pfd]; if (await confirmar('Borrar foto', 'Se quita esta foto de su ficha de atleta.', 'Borrar')) { try { await delFoto(d.foto?.id); } catch (er) {} await del('documentos', d.id); renderPro(); } return; }
  if (b.id === 'cic-hoy' && c) { await put('clientes', { ...c, ciclo: { ...(c.ciclo || {}), ultimo: C.hoy(), dur: durCiclo(c.ciclo?.dur) } }); toast('🩸 Anotado'); return renderPro(); }
  if (b.dataset.pcd) { if (await confirmar('Borrar collage', 'Se borra este análisis de comidas.', 'Borrar')) { await del('documentos', b.dataset.pcd); renderPro(); } return; }
  if (b.dataset.pod) { if (await confirmar('Borrar pose', 'Se borra esta foto de práctica.', 'Borrar')) { await del('documentos', b.dataset.pod); renderPro(); } return; }
  if (b.dataset.powa) { const p = S.documentos[b.dataset.powa]; return waTexto(c, `Hola ${separarNombre(c)[0]} 👋 Corrección de tu pose *${p.pose}*: ${p.cor} 💪`); }
  if (b.id === 'pk-wa') { const pk = c.peak || {}, l = Object.keys(pk).sort((a, b2) => (b2 === 'D0' ? -99 : +b2.slice(2)) - (a === 'D0' ? -99 : +a.slice(2))); const tx = `🎯 *Tu peak week*\n\n` + l.map(k => `*${k === 'D0' ? '🏆 Día de la competencia' : 'Faltan ' + k.slice(2) + ' días'}*\n` + PEAK_CAMPOS.filter(([f]) => pk[k][f]).map(([f, n]) => `${n}: ${pk[k][f]}`).join('\n')).filter(x => x.includes(':')).join('\n\n'); return tx.length > 30 ? waTexto(c, tx) : toast('Primero escribe el plan de algún día.'); }
  if (b.id === 'pk-copiar') { const otras = atletasPro().filter(x => x.id !== c.id && x.peak && Object.keys(x.peak).length); if (!otras.length) return toast('Ninguna otra atleta tiene peak week escrito.'); const m = modal(`<h3>📋 Copiar peak week de…</h3><div style="display:grid;gap:6px">${otras.map(x => `<button data-pkc2="${x.id}">${esc(x.nombre)}</button>`).join('')}<button data-cerrar>Cancelar</button></div>`); m.onclick = async ev => { const bb = ev.target.closest('[data-pkc2]'); if (!bb) return; const o = S.clientes[bb.dataset.pkc2], nuevo = {}; for (const [k, v] of Object.entries(o.peak)) { const { chk, peso, ...resto } = v; nuevo[k] = resto; } cerrar(); await put('clientes', { ...S.clientes[c.id], peak: nuevo }); renderPro(); }; return; }
  if (b.id === 'pro-iab') { b.disabled = true; b.textContent = '🤖 Analizando…'; try { PRO.ia[PRO.cid] = await iaAtleta(PRO.cid); } catch (er) { toast('IA: ' + (er.message || er), 7000); } return renderPro(); }
  if (b.id === 'pro-inf-pdf' || b.id === 'pro-inf-ver') { const per = $('#pro-iper').value; informeAtleta(PRO.cid, per, b.id === 'pro-inf-ver' ? 'ver' : 'pdf').catch(er => toast('No se pudo: ' + (er.message || er), 7000)); return; }
});
$('#pro-box').addEventListener('input', e => {
  const t = e.target, s = PRO.ses, c = S.clientes[PRO.cid];
  if (t.id === 'pro-fcomp' && c) { put('clientes', { ...c, fcomp: t.value }); return; }
  if (t.dataset.pk && c) { const [d, k] = t.dataset.pk.split('|'), c0 = S.clientes[c.id], pk = { ...(c0.peak || {}) }; pk[d] = { ...(pk[d] || {}), [k]: t.value }; guardarPeak(c.id, pk); return; }
  if (!s) return;
  if (t.dataset.k) { const v = t.value === '' ? null : +String(t.value).replace(',', '.'); s.ejs[+t.dataset.e].s[+t.dataset.s][t.dataset.k] = v; guardarSes(); return; }
  if (t.dataset.en != null) { s.ejs[+t.dataset.en].n = t.value; guardarSes(); return; }
  if (t.dataset.rb) { const [i, k] = t.dataset.rb.split('|'), e = s.ejs[+i]; (e.bor || (e.bor = sigSerie(e)))[k] = t.value === '' ? null : +String(t.value).replace(',', '.'); return; }
  if (t.dataset.ec != null) { const e = s.ejs[+t.dataset.ec]; e.carro = +t.value || 0; if (e.maq && S.documentos[e.maq]) put('documentos', { ...S.documentos[e.maq], carro: e.carro }); guardarSes(); return; }
  if (t.id === 'ps-kc') { s.kcalReloj = +t.value || null; guardarSes(); return; }
  if (t.id === 'ps-fc') { s.fc = +t.value || null; guardarSes(); return; }
  if (t.id === 'ps-fecha') { s.fecha = t.value || C.hoy(); guardarSes(); }
  if (t.id === 'ps-dur') { s.dur = t.value ? +t.value : null; guardarSes(); }
  if (t.id === 'ps-sens') { s.sens = +t.value; $('#ps-sv').textContent = t.value; guardarSes(); }
});
$('#pro-box').addEventListener('change', e => {
  const t = e.target, c = S.clientes[PRO.cid];
  if (t.id === 'pro-etapa' && c) { put('clientes', { ...c, etapa: t.value }).then(renderPro); }
  if (t.id === 'pro-fot') { subirFotosAtl([...t.files]); t.value = ''; }
  if (t.id === 'pc-file' && t.files[0]) { const f = t.files[0]; t.value = ''; analizarCollage(f, $('#pc-f')?.value || C.hoy()); }
  if (t.id === 'po-file' && t.files.length) { const fs = [...t.files]; t.value = ''; subirPose(fs); }
  if (t.dataset.pkc && c) { const [d, k] = t.dataset.pkc.split('|'), c0 = S.clientes[c.id], pk = { ...(c0.peak || {}) }; pk[d] = { ...(pk[d] || {}), chk: { ...(pk[d]?.chk || {}), [k]: t.checked } }; put('clientes', { ...c0, peak: pk }).then(renderPro); }
  if ((t.id === 'cic-ult' || t.id === 'cic-dur') && c) { put('clientes', { ...c, ciclo: { ultimo: $('#cic-ult').value || c.ciclo?.ultimo || '', dur: durCiclo($('#cic-dur').value) } }).then(renderPro); if (t.id === 'cic-dur' && $('#cic-dur').value && durCiclo($('#cic-dur').value) !== Math.round(+$('#cic-dur').value)) toast('El ciclo suele durar entre 20 y 45 días: dejé 28. Corrígelo si hace falta.', 4500); }
  if (t.id === 'ps-mqf' && t.files[0]) { const f = t.files[0]; t.value = ''; nuevaMaquina(f); }
  if (t.dataset.ec != null) renderPro();
  if (t.dataset.k) renderPro();   // al salir de la casilla: recalcula el análisis
});
/* =================== NAVEGACIÓN =================== */
const VISTAS = ['servicios', 'negocio', 'pro', 'archivos', 'suplementos', 'clientes', 'evaluacion', 'aprende', 'cliente', 'dietas', 'dieta', 'rutinas', 'rutina', 'recetas', 'alimentos', 'precios', 'importar', 'ajustes'];
let VISTA = '';
function ir(h) { if (location.hash === '#' + h) ruta(); else location.hash = h; }
function ruta() {
  const h = location.hash.slice(1) || 'evaluacion';
  let v = h;
  if (h.startsWith('c-')) { v = 'cliente'; if (CUR !== h.slice(2)) { CUR = h.slice(2); EV_EDIT = null; AV_TODAS = false; if (EVD?.cid !== CUR) EVD = null; TAB = 'tablero'; } }
  else if (h.startsWith('d-')) { v = 'dieta'; if (!ED || ED.id !== h.slice(2)) abrirDieta(h.slice(2)); }
  else if (h.startsWith('r-')) { v = 'rutina'; if (!RT || RT.id !== h.slice(2)) abrirRutina(h.slice(2)); }
  if (!VISTAS.includes(v)) v = 'evaluacion';
  VISTA = v;
  $$('.view').forEach(s => s.classList.toggle('hide', s.id !== 'v-' + v));
  const navv = { cliente: 'clientes', dieta: 'dietas', rutina: 'rutinas' }[v] || v;
  $$('#nav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + navv));
  $$('#atajos a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + navv));
  $('#mas').classList.toggle('on', ['negocio', 'archivos', 'suplementos', 'recetas', 'alimentos', 'precios', 'importar', 'ajustes'].includes(navv)); $('#mas').open = false;
  if (v !== 'dieta') ED = null;
  if (v !== 'rutina') RT = null;
  pintar(true); aplicarTitulos();
  scrollTo(0, 0);
}
function pintar(full) {
  if (VISTA === 'clientes') renderClientes();
  if (VISTA === 'cliente') { if (full) tab(TAB); else renderFicha(false); }
  if (VISTA === 'dietas') renderDietas();
  if (VISTA === 'recetas') renderRecetas();
  if (VISTA === 'alimentos') renderAlimentos();
  if (VISTA === 'ajustes') renderAjustes();
  if (VISTA === 'precios') renderPrecios();
  if (VISTA === 'evaluacion') renderEvalRapida(full);
  if (VISTA === 'rutinas') renderRutinas();
  if (VISTA === 'aprende') renderAprende();
  if (VISTA === 'suplementos') renderSuplementos();
  if (VISTA === 'pro' && (full || !$('#v-pro').contains(document.activeElement))) renderPro();
  if (VISTA === 'negocio') renderNegocio();
  if (VISTA === 'servicios') renderServicios();
  if (VISTA === 'dieta' && ED && !S.dietas[ED.id] && MODO !== 'cargando') { /* se borró en otro dispositivo */ }
}
addEventListener('hashchange', ruta);
// llega un cambio de la base: refresca solo lo que no está siendo editado
const cambioD = debounce(() => {
  pintarProf(); if (CARGADO) revisarCandado(); pintarSync();
  if (VISTA === 'dieta') {
    if (!ED && location.hash.startsWith('#d-') && S.dietas[location.hash.slice(3)]) abrirDieta(location.hash.slice(3));
    else if (ED && !$('#v-dieta').contains(document.activeElement)) numeros();
    return;
  }
  if (VISTA === 'recetas') { renderRecetasLista(); return; }
  if (VISTA === 'cliente' && TAB === 'evaluar') { renderFicha(!$('#ev-form').children.length); return; }
  if (VISTA === 'cliente' && TAB === 'datos') { renderFicha(false); return; }
  if (VISTA === 'cliente' && TAB === 'fotos') { if (!$('#v-cliente [data-p=fotos]').contains(document.activeElement) || document.activeElement?.tagName === 'BUTTON') renderFicha(false); return; }
  if (VISTA === 'ajustes') { renderCandadoAjustes(); return; }
  if (VISTA === 'precios') { if (!$('#v-precios').contains(document.activeElement)) renderPrecios(); return; }
  if (VISTA === 'evaluacion') { if (!$('#v-evaluacion').contains(document.activeElement)) { erOpciones(); renderErFicha(); } return; }
  if (VISTA === 'rutina') { if (!RT && location.hash.startsWith('#r-') && S.rutinas[location.hash.slice(3)]) abrirRutina(location.hash.slice(3)); return; }
  pintar(false);
}, 120);
const cambio = () => cambioD();

// conservar el borrador de evaluación si la página se recarga
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ evd: EVD }));

async function iniciar(data) {
  if (data?.evd) { EVD = data.evd; EV_EDIT = data.evd.edit || null; }
  ruta();
  try { const r = await fetch('alimentos.json'); BASE_FOODS = await r.json(); fver++; } catch (e) { toast('No se pudo cargar la tabla de alimentos'); }
  await conectar();
  setTimeout(limpiezaAuto, 800);
  // si la dieta abierta no estaba aún cargada, ábrela ahora
  if (VISTA === 'dieta' && (!ED) && location.hash.startsWith('#d-')) abrirDieta(location.hash.slice(3));
  pintar(true);
}
hot?.ready ? hot.ready(iniciar) : iniciar(hot?.data ?? {});
// acceso para pruebas automáticas
window.__p = { enviarEvaluacion, enviarFotos, paginasRegistroTotal, fotosPorFecha, fotosComparadas, fotosTodas, fraseNueva, FRASES_CLI, analisisProceso, imagenRegistro, enviarRegistro, menuAnual, planillaEvaluacion, devolverO, elegirFoto, tagsComida, ortoTxt, ortoRutina, revisarOrtografia, svEstado, svAvisos, svEditar, svPago, svMarcar, svMensaje, svRecibo, renderServicios, SV_MSG, boletin, asesorDatos, avanceMedidas, avanceFotos, avanceDiagnostico, htmlInformeAvance, verInformeAvance, textoLab, ajusteDietaAnalisis, dictarCambios, menuGeneral, atletaCompleto, ultimaDieta, rangoSexo, planCambios, htmlGeneral, hacerGeneral, pdfGeneral, infGeneralDe, firmaGeneral, generalLocal, subirAnalisis, leerValoresLab, evaluarAnalisis, informeSalud, renderSalud, editorAnalisis, recomendaciones, productosDe, estadoValor, analisisDe, faseCiclo, diaDeDieta, htmlPeak, cumplSemana, listaCompras, leerCompra, equivalentesDe, vecesDia, verListaCompras, verCambios, renderNegocio, estadoPago, enfriandose, masCiclo, kgReal, serieHecha, usarMaquina, kcalSes, tiemposSes, leerLineaEj, analizarEj, cubos, lecturaPeriodo, informeAtleta, renderPro, PRO, sesionesEnt, avisoCalorias, calidadFoto, putFoto, paginasInforme, datosInforme, mejorarFoto, puntajeFig, fotoUnica, pdfLibro, imagenesLibro, figuraEj, rutinaDeArchivo, fotoPropia, platoModelo, elegirFoto, nutItem, sacarRecetas, imagenElegante, infoDeDieta, imagenEvaluacion, respaldoAuto, respaldosLista, verInformeAvance, htmlInformeAvance, importarEvaluaciones, abrirHoja, leerHoja, ponerTotales, ajustarHoja, imagenHoja, metaClienta, wordHoja, sugerenciasHoja, get ED() { return ED; }, docDieta: (...a) => docDieta(...a), docRutina: (...a) => docRutina(...a), get S() { return S; }, get ER() { return ER; }, get RT() { return RT; }, get VISTA() { return VISTA; }, put, del, nid, ir, nuevoItem, alimentos, evalsDe, LEGAL, C, NUBE, nubeCfg, leerConfigFirebase, docEvalDia, limpiezaAuto, clientesActivos, paginar, aCanvas };
}
