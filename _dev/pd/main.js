// Pacman Escritorio — proceso principal (Electron)
const { app, BrowserWindow, ipcMain, dialog, shell, safeStorage, Menu, clipboard, nativeImage } = require('electron');
const { spawn } = require('child_process');
const os = require('os');
const path = require('path');
const fs = require('fs');
const fsp = fs.promises;

const COLS = ['clientes', 'evals', 'dietas', 'recetas', 'alimentos', 'config', 'sesiones', 'precios', 'rutinas', 'documentos'];
const CONF = () => path.join(app.getPath('userData'), 'ajustes-pc.json');
let ajustes = {}, win = null, watcher = null, propios = new Map();

function leerAjustes() { try { ajustes = JSON.parse(fs.readFileSync(CONF(), 'utf8')); } catch (e) { ajustes = {}; } }
function guardarAjustes() { fs.mkdirSync(path.dirname(CONF()), { recursive: true }); fs.writeFileSync(CONF(), JSON.stringify(ajustes, null, 2)); }
const carpeta = () => ajustes.carpeta || null;
const idSeguro = id => String(id).replace(/[^A-Za-z0-9_.~:@+-]/g, '_');
const colSegura = c => { if (!COLS.includes(c)) throw new Error('Colección desconocida'); return c; };
const rutaDoc = (c, id) => path.join(carpeta(), 'datos', colSegura(c), idSeguro(id) + '.json');
const rutaFoto = (id, ext) => path.join(carpeta(), 'fotos', idSeguro(id) + '.' + ext);

async function escribirAtomico(ruta, datos) {
  await fsp.mkdir(path.dirname(ruta), { recursive: true });
  const tmp = ruta + '.tmp-' + process.pid;
  await fsp.writeFile(tmp, datos);
  await fsp.rename(tmp, ruta);
  propios.set(path.normalize(ruta), Date.now());
}

function sugerirCarpetas() {
  const home = app.getPath('home'), docs = app.getPath('documents'), out = [];
  const cand = [
    process.env.OneDrive && [path.join(process.env.OneDrive, 'Pacman Datos'), 'OneDrive'],
    process.env.OneDriveConsumer && [path.join(process.env.OneDriveConsumer, 'Pacman Datos'), 'OneDrive'],
    [path.join('G:\\', 'Mi unidad', 'Pacman Datos'), 'Google Drive'],
    [path.join('G:\\', 'My Drive', 'Pacman Datos'), 'Google Drive'],
    [path.join(home, 'Google Drive', 'Pacman Datos'), 'Google Drive'],
    [path.join(home, 'Mi unidad', 'Pacman Datos'), 'Google Drive'],
  ].filter(Boolean);
  const vistos = new Set();
  for (const [p, n] of cand) { if (vistos.has(p)) continue; vistos.add(p); if (fs.existsSync(path.dirname(p))) out.push({ ruta: p, nombre: n }); }
  out.push({ ruta: path.join(docs, 'Pacman Datos'), nombre: 'Solo esta PC (Documentos)' });
  return out;
}

function vigilar() {
  if (watcher) { try { watcher.close(); } catch (e) {} watcher = null; }
  if (!carpeta()) return;
  const raiz = path.join(carpeta(), 'datos');
  fs.mkdirSync(raiz, { recursive: true });
  const pend = new Map(); let t = null;
  try {
    watcher = fs.watch(raiz, { recursive: true }, (ev, archivo) => {
      if (!archivo || !archivo.endsWith('.json')) return;
      const full = path.normalize(path.join(raiz, archivo));
      const p = propios.get(full); if (p && Date.now() - p < 3000) return;
      const partes = archivo.split(/[\\/]/); if (partes.length !== 2) return;
      pend.set(full, { col: partes[0], id: partes[1].replace(/\.json$/, '') });
      clearTimeout(t);
      t = setTimeout(() => { const lista = [...pend.values()]; pend.clear(); win?.webContents.send('pacman:cambios', lista); }, 700);
    });
  } catch (e) { /* sin vigilancia: se recarga al abrir */ }
}

// ---------- IA con la clave del usuario (opcional) ----------
function clave() {
  if (!ajustes.claveCifrada) return null;
  try { return safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(Buffer.from(ajustes.claveCifrada, 'base64')) : Buffer.from(ajustes.claveCifrada, 'base64').toString(); } catch (e) { return null; }
}
async function llamarIA({ prompt, images = [], webSearch = false }) {
  const key = clave();
  if (!key) throw { code: 'sin_clave', message: 'Pon tu clave de IA en Ajustes.' };
  const contenido = [...images.map(im => ({ type: 'image', source: { type: 'base64', media_type: im.mime, data: im.b64 } })), { type: 'text', text: prompt }];
  const cuerpo = { model: ajustes.modelo || 'claude-sonnet-5-5', max_tokens: 4096, messages: [{ role: 'user', content: contenido }] };
  if (webSearch) cuerpo.tools = [{ type: 'web_search_20250305', name: 'web_search', max_uses: 8 }];
  const pedir = async b => fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' }, body: JSON.stringify(b) });
  let r;
  try { r = await pedir(cuerpo); } catch (e) { throw { code: 'sin_internet', message: 'No hay conexión a internet.' }; }
  if (r.status === 400 && webSearch) { const t = await r.text(); if (/tool|web_search/i.test(t)) { delete cuerpo.tools; r = await pedir(cuerpo); } else throw { code: 'invalid_request', message: t.slice(0, 300) }; }
  if (r.status === 401 || r.status === 403) throw { code: 'clave', message: 'La clave de IA no es válida.' };
  if (r.status === 429) throw { code: 'rate_limited', message: 'Límite de uso alcanzado.' };
  if (!r.ok) throw { code: 'upstream_error', message: 'Error ' + r.status + ': ' + (await r.text()).slice(0, 200) };
  const j = await r.json();
  return { text: (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n') };
}

// ---------- IPC ----------
ipcMain.handle('pacman:info', () => ({ carpeta: carpeta(), sugerencias: sugerirCarpetas(), version: app.getVersion(), tieneClave: !!ajustes.claveCifrada, modelo: ajustes.modelo || 'claude-sonnet-5-5', iaModo: ajustes.iaModo || 'cuenta', iaProveedor: ajustes.iaProveedor || 'claude' }));
const WEB_IA = { claude: 'https://claude.ai/new', chatgpt: 'https://chatgpt.com/', gemini: 'https://gemini.google.com/app' };
ipcMain.handle('pacman:iaModo', (e, modo, prov) => { if (['cuenta', 'clave'].includes(modo)) ajustes.iaModo = modo; if (WEB_IA[prov]) ajustes.iaProveedor = prov; guardarAjustes(); return true; });
ipcMain.handle('pacman:abrirWeb', (e, prov) => { if (WEB_IA[prov]) shell.openExternal(WEB_IA[prov]); return true; });
ipcMain.handle('pacman:copiar', (e, txt) => { clipboard.writeText(String(txt)); return true; });
ipcMain.handle('pacman:copiarImagen', (e, dataUrl) => { clipboard.writeImage(nativeImage.createFromDataURL(String(dataUrl))); return true; });
ipcMain.handle('pacman:abrirWhatsApp', (e, num, texto) => { const n = String(num).replace(/\D/g, ''); shell.openExternal(n ? `https://wa.me/${n}?text=${encodeURIComponent(String(texto || ''))}` : `https://wa.me/?text=${encodeURIComponent(String(texto || ''))}`); return true; });
// ---------- actualizaciones: busca un instalador más nuevo en Descargas o en <datos>/Actualizaciones ----------
const verNum = v => String(v).split('.').map(x => parseInt(x, 10) || 0).reduce((s, x) => s * 1000 + x, 0);
async function buscarActualizacion() {
  const dirs = [app.getPath('downloads'), carpeta() && path.join(carpeta(), 'Actualizaciones')].filter(Boolean);
  let mejor = null;
  for (const d of dirs) {
    let fs2 = []; try { fs2 = await fsp.readdir(d); } catch (e) { continue; }
    for (const f of fs2) {
      const mm = /^Pacman-Instalador-(\d+\.\d+\.\d+)\.exe$/i.exec(f); if (!mm) continue;
      if (verNum(mm[1]) > verNum(app.getVersion()) && (!mejor || verNum(mm[1]) > verNum(mejor.version))) mejor = { version: mm[1], ruta: path.join(d, f) };
    }
  }
  return mejor;
}
ipcMain.handle('pacman:buscarActualizacion', () => buscarActualizacion());
// ---------- actualización de pantallas desde tu sitio de Netlify (sin reinstalar) ----------
const WEBDIR = () => path.join(app.getPath('userData'), 'web');
const BUILTIN = path.join(__dirname, 'app');
const SITIO = process.env.PACMAN_SITIO || 'https://pacmanfitnessbol.github.io/pacman/';
function webVer(dir) { try { return JSON.parse(fs.readFileSync(path.join(dir, 'version.json'), 'utf8')).v || 0; } catch (e) { return 0; } }
const webCompleta = w => ['index.html', 'app.js', 'core.js', 'disenos.js'].every(f => fs.existsSync(path.join(w, f)));
function rutaIndex() { const w = WEBDIR(); return webVer(w) > webVer(BUILTIN) && webCompleta(w) ? path.join(w, 'index.html') : path.join(BUILTIN, 'index.html'); }
let ACT_EN_CURSO = null;
function actualizarWeb(base) { return ACT_EN_CURSO || (ACT_EN_CURSO = actualizarWeb0(base).finally(() => { ACT_EN_CURSO = null; })); }
async function actualizarWeb0(base) {
  base = String(base || SITIO).replace(/[?#].*$/, '').replace(/\/?$/, '/');
  if (!/^https:\/\/([a-z0-9-]+\.netlify\.app|pacmanfitnessbol\.github\.io\/pacman)\/$/.test(base) || /netlify/.test(base) || process.env.PACMAN_SITIO) base = SITIO;
  const r = await fetch(base + 'version.json', { cache: 'no-store' }); if (!r.ok) return false;
  const m = await r.json(), actual = Math.max(webCompleta(WEBDIR()) ? webVer(WEBDIR()) : 0, webVer(BUILTIN));
  if (!(m.v > actual) || !Array.isArray(m.files)) return false;
  if (m.minApp && verNum(m.minApp) > verNum(app.getVersion())) return false;
  const tmp = WEBDIR() + '-nuevo'; fs.rmSync(tmp, { recursive: true, force: true });
  for (const f of m.files) {
    if (typeof f !== 'string' || f.includes('..') || path.isAbsolute(f)) return false;
    const rr = await fetch(base + f.split('/').map(encodeURIComponent).join('/'), { cache: 'no-store' }); if (!rr.ok) return false;
    const dest = path.join(tmp, f); fs.mkdirSync(path.dirname(dest), { recursive: true }); fs.writeFileSync(dest, Buffer.from(await rr.arrayBuffer()));
  }
  fs.writeFileSync(path.join(tmp, 'version.json'), JSON.stringify(m));
  if (!webCompleta(tmp)) return false;
  const viejo = WEBDIR() + '-viejo-' + Date.now(); try { if (fs.existsSync(WEBDIR())) fs.renameSync(WEBDIR(), viejo); } catch (e) { fs.rmSync(WEBDIR(), { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); }
  fs.renameSync(tmp, WEBDIR()); try { fs.rmSync(viejo, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch (e) {}
  return m.v;
}
ipcMain.handle('pacman:actualizarWeb', (e, base) => actualizarWeb(base).catch(() => false));
ipcMain.handle('pacman:recargar', () => { if (win) win.loadFile(rutaIndex()); return true; });
// ---------- importar carpetas completas (solo lectura) ----------
const raicesImport = new Set();
const dentroDeRaiz = r => { const n = path.resolve(r); for (const x of raicesImport) if (n === x || n.startsWith(x + path.sep)) return true; return false; };
ipcMain.handle('pacman:elegirCarpetaImport', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Elige la carpeta con tus evaluaciones, dietas y fotos', properties: ['openDirectory'] });
  if (r.canceled || !r.filePaths[0]) return null;
  raicesImport.add(path.resolve(r.filePaths[0])); return r.filePaths[0];
});
ipcMain.handle('pacman:escanear', async (e, raiz) => {
  if (!dentroDeRaiz(raiz)) throw new Error('Carpeta no autorizada');
  const out = [];
  async function rec(d, rel) {
    let ents = []; try { ents = await fsp.readdir(d, { withFileTypes: true }); } catch (err) { return; }
    for (const en of ents) {
      if (/^(\$RECYCLE\.BIN|System Volume Information|desktop\.ini|~\$.*|Thumbs\.db)$/i.test(en.name)) continue;
      const full = path.join(d, en.name), r2 = rel ? rel + '/' + en.name : en.name;
      if (en.isDirectory()) { if (out.length < 20000) await rec(full, r2); }
      else { let st = null; try { st = await fsp.stat(full); } catch (err) { continue; } out.push({ ruta: full, rel: r2, size: st.size, mtime: st.mtimeMs }); }
    }
  }
  await rec(path.resolve(raiz), '');
  return out;
});
ipcMain.handle('pacman:leerArchivo', async (e, ruta) => { if (!dentroDeRaiz(ruta)) throw new Error('Archivo no autorizado'); const b = await fsp.readFile(ruta); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); });
ipcMain.handle('pacman:abrirOriginal', async (e, ruta) => { if (typeof ruta === 'string' && fs.existsSync(ruta)) { const err = await shell.openPath(ruta); return !err; } return false; });
ipcMain.handle('pacman:instalarActualizacion', async (e, ruta) => {
  const u = await buscarActualizacion(); if (!u || u.ruta !== ruta) return false;
  spawn(ruta, ['/S'], { detached: true, stdio: 'ignore' }).unref();
  setTimeout(() => app.quit(), 800);
  return true;
});
ipcMain.handle('pacman:fotosTemp', async (e, lista) => {
  const dir = path.join(os.tmpdir(), 'Pacman fotos para la IA', String(Date.now()));
  await fsp.mkdir(dir, { recursive: true });
  for (const { nombre, data } of lista || []) {
    const m2 = /^data:image\/(webp|jpeg|png);base64,(.+)$/.exec(data || ''); if (!m2) continue;
    await fsp.writeFile(path.join(dir, String(nombre).replace(/[\\/:*?"<>|]/g, '') + '.' + (m2[1] === 'jpeg' ? 'jpg' : m2[1])), Buffer.from(m2[2], 'base64'));
  }
  shell.openPath(dir); return dir;
});
ipcMain.handle('pacman:usarCarpeta', async (e, ruta) => {
  if (!ruta) {
    const r = await dialog.showOpenDialog(win, { title: 'Elige la carpeta de datos de Pacman', properties: ['openDirectory', 'createDirectory'] });
    if (r.canceled || !r.filePaths[0]) return null;
    ruta = r.filePaths[0];
  }
  await fsp.mkdir(path.join(ruta, 'datos'), { recursive: true }); await fsp.mkdir(path.join(ruta, 'fotos'), { recursive: true });
  ajustes.carpeta = ruta; guardarAjustes(); vigilar();
  return ruta;
});
ipcMain.handle('pacman:cargarTodo', async () => {
  const out = {};
  for (const c of COLS) {
    out[c] = {};
    const dir = path.join(carpeta(), 'datos', c);
    let archivos = []; try { archivos = await fsp.readdir(dir); } catch (e) {}
    for (const a of archivos) {
      if (!a.endsWith('.json')) continue;
      try { const o = JSON.parse(await fsp.readFile(path.join(dir, a), 'utf8')); const id = a.slice(0, -5); out[c][id] = { ...o, id }; } catch (e) { /* archivo a medio sincronizar */ }
    }
  }
  return out;
});
ipcMain.handle('pacman:leer', async (e, c, id) => { try { return JSON.parse(await fsp.readFile(rutaDoc(c, id), 'utf8')); } catch (err) { return null; } });
ipcMain.handle('pacman:escribir', async (e, c, id, obj) => { await escribirAtomico(rutaDoc(c, id), JSON.stringify(obj)); return true; });
ipcMain.handle('pacman:borrar', async (e, c, id) => { try { propios.set(path.normalize(rutaDoc(c, id)), Date.now()); await fsp.unlink(rutaDoc(c, id)); } catch (err) {} return true; });
ipcMain.handle('pacman:fotoEscribir', async (e, id, dataUrl) => {
  const m = /^data:image\/(webp|jpeg|png);base64,(.+)$/.exec(dataUrl); if (!m) throw new Error('Imagen no válida');
  await escribirAtomico(rutaFoto(id, m[1] === 'jpeg' ? 'jpg' : m[1]), Buffer.from(m[2], 'base64')); return true;
});
ipcMain.handle('pacman:fotoLeer', async (e, id) => {
  for (const [ext, mime] of [['webp', 'image/webp'], ['jpg', 'image/jpeg'], ['png', 'image/png']]) {
    try { const b = await fsp.readFile(rutaFoto(id, ext)); return `data:${mime};base64,${b.toString('base64')}`; } catch (err) {}
  }
  return null;
});
ipcMain.handle('pacman:fotoBorrar', async (e, id) => { for (const ext of ['webp', 'jpg', 'png']) { try { await fsp.unlink(rutaFoto(id, ext)); } catch (err) {} } return true; });
ipcMain.handle('pacman:guardarArchivo', async (e, nombre, datos) => {
  const r = await dialog.showSaveDialog(win, { title: 'Guardar archivo', defaultPath: path.join(app.getPath('documents'), String(nombre).replace(/[\\/:*?"<>|]/g, '')) });
  if (r.canceled || !r.filePath) return null;
  await fsp.writeFile(r.filePath, typeof datos === 'string' ? datos : Buffer.from(datos));
  return r.filePath;
});
ipcMain.handle('pacman:mostrar', (e, ruta) => { if (ruta) shell.showItemInFolder(ruta); else if (carpeta()) shell.openPath(carpeta()); });
ipcMain.handle('pacman:iaGuardar', (e, key, modelo) => {
  if (key === '') delete ajustes.claveCifrada;
  else if (key) ajustes.claveCifrada = (safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(key) : Buffer.from(key)).toString('base64');
  if (modelo) ajustes.modelo = modelo;
  guardarAjustes(); return { tieneClave: !!ajustes.claveCifrada, modelo: ajustes.modelo || 'claude-sonnet-5-5' };
});
ipcMain.handle('pacman:ia', async (e, opts) => { try { return { ok: true, ...(await llamarIA(opts)) }; } catch (err) { return { ok: false, code: err.code || 'upstream_error', message: err.message || String(err) }; } });

function crearVentana() {
  win = new BrowserWindow({
    width: 1300, height: 860, minWidth: 380, title: 'Pacman', icon: path.join(__dirname, 'app', 'icono.png'), backgroundColor: '#0b5d63',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.loadFile(rutaIndex());
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file://')) { e.preventDefault(); if (/^https:\/\//.test(url)) shell.openExternal(url); } });
}
const unaVez = app.requestSingleInstanceLock();
if (!unaVez) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(Menu.buildFromTemplate([
      { label: 'Archivo', submenu: [{ label: 'Abrir carpeta de datos', click: () => carpeta() && shell.openPath(carpeta()) }, { type: 'separator' }, { role: 'quit', label: 'Salir' }] },
      { label: 'Editar', submenu: [{ role: 'undo', label: 'Deshacer' }, { role: 'redo', label: 'Rehacer' }, { type: 'separator' }, { role: 'cut', label: 'Cortar' }, { role: 'copy', label: 'Copiar' }, { role: 'paste', label: 'Pegar' }, { role: 'selectAll', label: 'Seleccionar todo' }] },
      { label: 'Ver', submenu: [{ role: 'reload', label: 'Recargar' }, { role: 'zoomIn', label: 'Acercar' }, { role: 'zoomOut', label: 'Alejar' }, { role: 'resetZoom', label: 'Tamaño normal' }, { role: 'togglefullscreen', label: 'Pantalla completa' }] },
    ]));
    leerAjustes(); vigilar(); crearVentana();
  });
  app.on('window-all-closed', () => app.quit());
}
