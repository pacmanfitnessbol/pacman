/* Diseños de documentos Pacman: Fresco (dieta verde/naranja), Vital (dieta fucsia/amarillo) y Power (rutina oscura neón).
   Los dibujos son originales de Pacman (SVG), no fotos de internet. Usa funciones globales de app.js. */
(function () {
  let H = null; // funciones de app.js (se pasan con DISENOS.usar)
  const C = { norm: t => H.C.norm(t), sumar: a => H.C.sumar(a), textoSeries: x => H.C.textoSeries(x) };
  const cfg = () => H.cfg(), esc = x => H.esc(x), fmt = (a, b) => H.fmt(a, b), fmtF = x => H.fmtF(x), cant = x => H.cant(x), nomItem = x => H.nomItem(x), itemN = x => H.itemN(x), totDia = x => H.totDia(x), getFoto = x => H.getFoto(x);
  const ilu = {
    // tazón de ensalada
    bowl: `<svg viewBox="0 0 200 150" xmlns="http://www.w3.org/2000/svg"><ellipse cx="100" cy="132" rx="78" ry="10" fill="#000" opacity=".08"/><circle cx="62" cy="62" r="22" fill="#40c057"/><circle cx="90" cy="50" r="24" fill="#2f9e44"/><circle cx="122" cy="56" r="22" fill="#69db7c"/><circle cx="142" cy="72" r="16" fill="#e03131"/><circle cx="74" cy="78" r="13" fill="#fab005"/><circle cx="108" cy="76" r="12" fill="#ff922b"/><circle cx="128" cy="84" r="9" fill="#e03131"/><path d="M22 82h156c0 30-34 50-78 50S22 112 22 82z" fill="#fff" stroke="#e9ecef" stroke-width="3"/><path d="M30 92h140" stroke="#b2f22e" stroke-width="6" stroke-linecap="round"/></svg>`,
    cafe: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="104" rx="46" ry="8" fill="#000" opacity=".08"/><path d="M24 46h56v34c0 14-12 24-28 24S24 94 24 80z" fill="#ff7a1a"/><path d="M80 54h8a12 12 0 0 1 0 24h-8" fill="none" stroke="#ff7a1a" stroke-width="7"/><ellipse cx="52" cy="46" rx="28" ry="6" fill="#6b3e1f"/><path d="M42 20c-4 6 4 10 0 16M56 16c-4 6 4 10 0 16" stroke="#adb5bd" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="98" cy="96" r="14" fill="#fff" stroke="#e9ecef" stroke-width="2"/><circle cx="98" cy="96" r="6" fill="#fab005"/></svg>`,
    yogur: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="106" rx="42" ry="7" fill="#000" opacity=".08"/><path d="M22 50h76l-8 50H30z" fill="#fff" stroke="#dee2e6" stroke-width="3"/><path d="M22 50c10-14 66-14 76 0" fill="#f8f9fa" stroke="#dee2e6" stroke-width="3"/><circle cx="46" cy="44" r="8" fill="#e03131"/><circle cx="62" cy="40" r="7" fill="#5f3dc4"/><circle cx="76" cy="45" r="8" fill="#c2255c"/><ellipse cx="54" cy="34" rx="5" ry="3" fill="#d9a066"/><ellipse cx="70" cy="32" rx="5" ry="3" fill="#d9a066"/><path d="M30 70h60" stroke="#b2f22e" stroke-width="5"/></svg>`,
    plato: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="104" rx="48" ry="8" fill="#000" opacity=".08"/><circle cx="60" cy="62" r="46" fill="#fff" stroke="#dee2e6" stroke-width="3"/><circle cx="60" cy="62" r="36" fill="#f8f9fa"/><path d="M34 52c10-14 34-14 40 2-6 12-32 12-40-2z" fill="#e8a25c"/><path d="M40 52l26 0" stroke="#c97a35" stroke-width="3"/><circle cx="52" cy="80" r="10" fill="#fff4cc"/><circle cx="60" cy="84" r="9" fill="#fff4cc"/><circle cx="80" cy="68" r="9" fill="#40c057"/><circle cx="86" cy="80" r="7" fill="#2f9e44"/><circle cx="76" cy="82" r="6" fill="#e03131"/></svg>`,
    batido: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="108" rx="34" ry="6" fill="#000" opacity=".08"/><path d="M34 34h52l-7 70H41z" fill="#f783ac"/><path d="M34 34h52l-2 18H36z" fill="#fff" opacity=".5"/><path d="M70 34l12-24" stroke="#ff7a1a" stroke-width="6" stroke-linecap="round"/><circle cx="84" cy="34" r="10" fill="#b2f22e"/><path d="M46 70h28" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".6"/></svg>`,
    cena: `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="104" rx="48" ry="8" fill="#000" opacity=".08"/><circle cx="60" cy="62" r="46" fill="#1e2a2a"/><circle cx="60" cy="62" r="36" fill="#263636"/><path d="M36 60c12-16 36-12 42 2-8 12-32 14-42-2z" fill="#ff922b"/><circle cx="50" cy="80" r="7" fill="#40c057"/><circle cx="62" cy="84" r="7" fill="#69db7c"/><circle cx="76" cy="78" r="7" fill="#fab005"/><path d="M84 40l8-10M92 46l10-6" stroke="#b2f22e" stroke-width="4" stroke-linecap="round"/></svg>`,
    pesas: `<svg viewBox="0 0 220 120" xmlns="http://www.w3.org/2000/svg"><rect x="20" y="56" width="180" height="8" rx="4" fill="#ced4da"/><rect x="30" y="26" width="16" height="68" rx="4" fill="#b2f22e"/><rect x="50" y="34" width="12" height="52" rx="4" fill="#2ee6c8"/><rect x="174" y="26" width="16" height="68" rx="4" fill="#b2f22e"/><rect x="158" y="34" width="12" height="52" rx="4" fill="#2ee6c8"/><rect x="8" y="52" width="14" height="16" rx="3" fill="#868e96"/><rect x="198" y="52" width="14" height="16" rx="3" fill="#868e96"/></svg>`,
    pulso: `<svg viewBox="0 0 400 60" xmlns="http://www.w3.org/2000/svg"><path d="M0 34h120l14-26 18 48 16-36 10 14h222" fill="none" stroke="#b2f22e" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/></svg>`,
  };
  // íconos a todo color (Fluent Emoji de Microsoft, licencia MIT)
  const fl = (n, st = '') => window.FLU?.[n] ? `<img class="flu" src="${window.FLU[n]}" style="${st}" alt="">` : '';
  const ICO_TIPO = [[/desayun/, ['hot-beverage', 'egg', 'bread']], [/media manana|colacion de la manana|refrigerio/, ['green-apple', 'kiwi-fruit', 'strawberry']], [/almuerz/, ['fork-and-knife-with-plate', 'poultry-leg', 'green-salad']], [/pre.?entren|antes de entrenar/, ['banana', 'fire', 'droplet']], [/post.?entren|despues de entrenar/, ['flexed-biceps', 'glass-of-milk', 'banana']], [/media tarde|merienda/, ['cup-with-straw', 'banana', 'blueberries']], [/cena/, ['steaming-bowl', 'fish', 'crescent-moon']], [/dormir|nocturna/, ['glass-of-milk', 'sleeping-face', 'crescent-moon']]];
  const icosDe = (nombre, i) => { const n = C.norm(nombre || ''); const t = ICO_TIPO.find(([re]) => re.test(n)); return t ? t[1] : [['hot-beverage', 'egg'], ['red-apple', 'kiwi-fruit'], ['fork-and-knife-with-plate', 'green-salad'], ['cup-with-straw', 'banana'], ['steaming-bowl', 'fish']][i % 5]; };
  // composición de alimentos para la portada
  const collage = (lista, tam = 300) => {
    if (!window.FLU) return ilu.bowl;
    const pos = [[50, 52, 44], [17, 26, 22], [83, 24, 21], [15, 76, 21], [84, 78, 22], [50, 13, 17], [34, 88, 15], [67, 90, 15]];
    return `<div class="flc" style="width:${tam}px;height:${tam * .78}px">${lista.slice(0, pos.length).map((n, k) => { const [x, y, w] = pos[k]; return fl(n, `left:${x}%;top:${y}%;width:${w}%;transform:translate(-50%,-50%) rotate(${[0, -12, 10, 8, -8, 0, -6, 6][k]}deg)`); }).join('')}</div>`;
  };
  const DIETA_C = ['green-salad', 'avocado', 'fish', 'egg', 'strawberry', 'broccoli', 'blueberries', 'banana'];
  const RUT_C = ['person-lifting-weights', 'flexed-biceps', 'stopwatch', 'fire', 'droplet', 'banana', 'glass-of-milk', 'green-apple'];
  const iconoComida = (nombre, i) => {
    if (window.FLU) { const ic = icosDe(nombre, i); return `<div class="flm">${fl(ic[0], 'width:78%')}${ic[1] ? fl(ic[1], 'position:absolute;right:-4px;bottom:-4px;width:40%') : ''}</div>`; }
    const n = C.norm(nombre || '');
    if (/desayun/.test(n)) return ilu.cafe;
    if (/media manana|colacion|snack|refrigerio/.test(n)) return ilu.yogur;
    if (/almuerz/.test(n)) return ilu.plato;
    if (/tarde|merienda|entren|post|pre/.test(n)) return ilu.batido;
    if (/cena|dormir|noche/.test(n)) return ilu.cena;
    return [ilu.cafe, ilu.yogur, ilu.plato, ilu.batido, ilu.cena][i % 5];
  };
  const HORAS = [[/desayun/, '07:00'], [/media manana/, '10:00'], [/almuerz/, '13:00'], [/media tarde|merienda/, '17:00'], [/cena/, '20:00'], [/dormir/, '22:00']];
  // cada tipo de comida con su color e ícono, igual en todos los diseños
  const TIPOS_C = [[/desayun/, '☕', '#f76707', '#fff0e0'], [/media manana|colacion de la manana|refrigerio/, '🍎', '#e8a400', '#fff6cc'], [/almuerz/, '🍽', '#2b8a3e', '#e3f7e6'], [/pre.?entren|antes de entrenar/, '⚡', '#e6286f', '#fde3ec'], [/post.?entren|despues de entrenar/, '💪', '#c2255c', '#fce4ef'], [/media tarde|merienda/, '🥤', '#0c8599', '#ddf4f7'], [/cena/, '🌙', '#5f3dc4', '#ece6ff'], [/dormir|nocturna/, '😴', '#364fc7', '#e5eaff']];
  const tipoC = (nombre, i) => { const n = C.norm(nombre || ''); const t = TIPOS_C.find(([re]) => re.test(n)); return t ? { emo: t[1], col: t[2], sua: t[3] } : [{ emo: '🍴', col: '#495057', sua: '#f1f3f5' }][0]; };
  const horaDe = (nombre, h) => { if (h) return h; const n = C.norm(nombre || ''); const x = HORAS.find(([re]) => re.test(n)); return x ? x[1] : ''; };

  const CSS = `
/* ===== FRESCO ===== */
.pg.m-fresco,.pg.m-vital{padding-bottom:78px}.pg.m-power,.pg.m-pclaro{padding-bottom:56px}.pg.largo .ft{position:static!important}
.m-fresco{font-family:Inter,Arial,sans-serif}.m-fresco .bd{display:flex;flex-wrap:wrap;gap:14px 16px;align-content:flex-start;padding:18px 40px 0}
.m-fresco .bk{width:100%}.m-fresco .bk.mitad{width:calc(50% - 8px)}
.flu{display:block}.rc-box{border:2px solid;border-radius:14px;overflow:hidden;background:#fff;margin:4px 0 10px}.rc-h{display:flex;align-items:center;gap:10px;color:#fff;padding:8px 16px;font:800 18px Manrope,Arial}.rc-i{padding:10px 18px;border-top:1px dashed #dee2e6}.rc-i:first-of-type{border-top:0}.rc-i b{font:800 15px Manrope,Arial}.rc-i p{margin:4px 0 0;font-size:12.5px;line-height:1.55;color:#343a40}.flc{position:relative}.flc .flu{position:absolute;filter:drop-shadow(0 6px 8px rgba(0,0,0,.14))}.flm{position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center}.flm .flu{filter:drop-shadow(0 3px 4px rgba(0,0,0,.12))}
.fz-hero{display:flex;gap:20px;padding:34px 40px 0;align-items:flex-start}.fz-hero .tx{flex:1}
.fz-hero .mk{font:800 13px Manrope,Arial;color:#ff7a1a;letter-spacing:.06em}.fz-hero .sub{font-size:12px;color:#495057;margin-top:2px}
.fz-hero h1{font:800 44px/1.02 Manrope,Arial;color:#14201c;margin:16px 0 10px;letter-spacing:-.01em}.fz-hero p{margin:0;color:#495057;font-size:14px}
.fz-hero .fzw{position:relative;width:300px;height:210px;flex:none}.fz-hero .fzw .fzb{position:absolute;left:12px;top:12px;right:0;bottom:0;background:#b2f22e;border-radius:14px}.fz-hero .fzp{position:absolute;left:0;top:0;right:12px;bottom:12px;border-radius:14px;background:#f1f8e9;display:flex;align-items:center;justify-content:center}.fz-hero .fzp svg{width:250px}
.fz-band{background:#b2f22e;border-radius:14px;padding:14px 18px;display:flex;gap:26px;flex-wrap:wrap}.fz-band small{display:block;font:700 9px Inter;letter-spacing:.08em;color:#2b3a12;text-transform:uppercase}.fz-band b{font:800 18px Manrope,Arial;color:#14201c}
.fz-mac{display:flex;gap:12px}.fz-mac div{flex:1;border-radius:12px;padding:10px 14px;color:#fff}.fz-mac small{display:block;font:700 9px Inter;letter-spacing:.08em;text-transform:uppercase;opacity:.9}.fz-mac b{font:800 26px Manrope,Arial}
.fz-mac .a{background:#ff7a1a}.fz-mac .b{background:#b2f22e;color:#14201c}.fz-mac .c{background:#14201c}.fz-mac .c small{color:#b2f22e}
.fz-dia{font:800 20px Manrope,Arial;color:#14201c;border-left:6px solid #ff7a1a;padding-left:10px;margin:6px 0 0}.fz-dia span{font:600 13px Inter;color:#ff7a1a;margin-left:8px}
.fz-card{background:#f3f9ec;border-radius:14px;padding:12px;display:flex;gap:12px;height:100%}.fz-card .ic{width:84px;height:84px;flex:none;background:#fff;border-radius:12px;display:flex;align-items:center;justify-content:center}.fz-card .ic svg{width:72px}
.fz-card .t{flex:1;min-width:0}.fz-card .h{display:flex;justify-content:space-between;align-items:baseline}.fz-card .n{font:700 10px Inter;letter-spacing:.08em;color:#ff7a1a;text-transform:uppercase}.fz-card .k{font:800 17px Manrope,Arial;color:#ff7a1a}
.fz-card h3{font:800 19px/1.1 Manrope,Arial;margin:2px 0 6px;color:#14201c}.fz-card ul{margin:0;padding-left:16px;font-size:12.5px;line-height:1.5;color:#212529}.fz-card li b{font-weight:600}
.fz-ind{background:#14201c;color:#fff;border-radius:14px;padding:14px 18px}.fz-ind h3{font:800 19px Manrope,Arial;color:#b2f22e;margin:0 0 6px}.fz-ind ul{margin:0;padding-left:18px;font-size:13px;line-height:1.6}
.m-fresco .ft{left:0;right:0;bottom:0;background:#ff7a1a;color:#fff;padding:12px 40px;font:600 12px Inter}.m-fresco .ft b{font:800 15px Manrope}
/* ===== VITAL ===== */
.m-vital{font-family:Inter,Arial,sans-serif;background:#fff8fb!important}.m-vital .bd{padding:18px 40px 0}
.vt-hero{display:flex;min-height:330px}.vt-hero .l{flex:1;background:#e6286f;color:#fff;padding:30px 30px 26px 40px;display:flex;flex-direction:column}
.vt-hero .mk{font:700 11px Inter;letter-spacing:.08em;text-transform:uppercase;opacity:.95}.vt-hero h1{font:800 46px/1 Manrope,Arial;margin:22px 0 auto}
.vt-hero .pl small{display:block;font:700 10px Inter;letter-spacing:.08em;text-transform:uppercase;opacity:.85;margin-top:18px}.vt-hero .pl b{font:800 24px Manrope,Arial}
.vt-hero .pills{display:flex;gap:10px;margin-top:14px;flex-wrap:wrap}.vt-hero .pills span{background:#ffd43b;color:#2b2140;border-radius:30px;padding:8px 18px;font:800 14px Manrope,Arial}
.vt-hero .r{width:350px;background:linear-gradient(135deg,#ffe066,#ff8fab 55%,#20c997);position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden}.vt-hero .r svg{width:300px;position:relative}
.vt-hero .r:before{content:"";position:absolute;width:260px;height:260px;border-radius:50%;background:#fff;opacity:.25;right:-60px;bottom:-80px}
.vt-stripe{height:10px;background:linear-gradient(90deg,#ffd43b 0 60%,#20c997 60% 100%)}
.vt-h2{font:800 24px Manrope,Arial;color:#2b2140;margin:8px 0 10px}.vt-h2 span{font:600 13px Inter;color:#e6286f;margin-left:8px}
.vt-row{display:flex;margin-bottom:8px;border-radius:6px;overflow:hidden}.vt-row .hr{width:92px;flex:none;color:#fff;font:800 20px Manrope,Arial;display:flex;align-items:center;justify-content:center;padding:10px 0}
.vt-row .tx{flex:1;padding:9px 16px}.vt-row h3{font:800 17px Manrope,Arial;color:#2b2140;margin:0 0 2px;display:flex;justify-content:space-between}.vt-row h3 span{font:600 12px Inter;color:#868e96}.vt-ul{margin:2px 0 0;padding-left:17px;font-size:12.5px;line-height:1.5;color:#343a40}.vt-ul li{margin:1px 0}.vt-row p{margin:0;font-size:12.5px;color:#343a40;line-height:1.5}
.vt-pie{display:flex;gap:18px;align-items:flex-start;margin-top:8px}.vt-mac small{display:block;font:800 11px Inter;letter-spacing:.06em;text-transform:uppercase;color:#2b2140;margin-bottom:8px}
.vt-mac .cs{display:flex;gap:14px}.vt-mac .c{width:92px;height:92px;border-radius:50%;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font:800 24px Manrope}.vt-mac .c i{font:700 10px Inter;font-style:normal}
.vt-tips{flex:1;background:#2b2140;color:#fff;border-radius:12px;padding:14px 18px}.vt-tips h3{font:800 20px Manrope;color:#ffd43b;margin:0 0 6px}.vt-tips div{font-size:13px;line-height:1.6;white-space:pre-wrap}
.m-vital .ft{left:0;right:0;bottom:0;background:#e6286f;color:#fff;padding:10px 40px;font:600 11px Inter}.m-vital .ft b{font:800 16px Manrope;letter-spacing:.04em}
/* ===== POWER (rutina oscura) y CLARA ===== */
.m-power,.m-pclaro{font-family:Inter,Arial,sans-serif}.m-power{background:#16191d!important;color:#f1f3f5}.m-pclaro{background:#f8f9fa!important;color:#1b1f23}
.m-power .bd,.m-pclaro .bd{display:flex;flex-wrap:wrap;gap:14px 16px;align-content:flex-start;padding:16px 40px 0}.m-power .bk,.m-pclaro .bk{width:100%}.m-power .bk.mitad,.m-pclaro .bk.mitad{width:calc(50% - 8px)}
.pw-top{height:190px;background:linear-gradient(120deg,#ff6b35,#c2255c 55%,#2b2140);position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;border-bottom:4px solid #b2f22e}
.pw-top .pe{width:330px;position:relative}.pw-top .pu{position:absolute;left:0;right:0;bottom:16px;opacity:.55}.pw-top:before{content:"";position:absolute;width:330px;height:330px;border-radius:50%;border:40px solid rgba(255,255,255,.08);left:-90px;top:-80px}
.m-pclaro .pw-top{background:linear-gradient(120deg,#20c997,#1c7ed6 60%,#5f3dc4)}
.pw-hd{padding:20px 40px 0}.pw-hd .mk{font:800 11px Inter;letter-spacing:.1em;color:#2ee6c8;text-transform:uppercase}.m-pclaro .pw-hd .mk{color:#1c7ed6}
.pw-hd h1{font:900 40px/1.02 Manrope,Arial;color:#b2f22e;margin:8px 0 4px;text-transform:uppercase;letter-spacing:-.01em}.pw-hd h1 span{color:#fff;display:block}.m-pclaro .pw-hd h1{color:#1c7ed6}.m-pclaro .pw-hd h1 span{color:#14201c}
.pw-hd .cl2{font:700 17px Inter;margin-top:10px}.pw-hd .ob{color:#adb5bd;font-size:13.5px;margin-top:2px}.m-pclaro .pw-hd .ob{color:#5b6670}
.pw-dia{background:#22262b;border-radius:14px;padding:16px 18px;height:100%}.m-pclaro .pw-dia{background:#fff;box-shadow:0 1px 0 #dee2e6,0 0 0 1px #e9ecef}
.pw-dia .h{display:flex;justify-content:space-between;align-items:baseline}.pw-dia .d{font:800 11px Inter;letter-spacing:.3em;color:#b2f22e}.m-pclaro .pw-dia .d{color:#1c7ed6}.pw-dia .ca{font:700 11px Inter;color:#2ee6c8}.m-pclaro .pw-dia .ca{color:#0ca678}
.pw-dia h3{font:800 20px/1.15 Manrope,Arial;margin:6px 0 8px;color:#fff}.m-pclaro .pw-dia h3{color:#14201c}.pw-dia .g{font:800 12px Inter;color:#2ee6c8;letter-spacing:.06em;text-transform:uppercase;margin:8px 0 2px}.m-pclaro .pw-dia .g{color:#0ca678}
.pw-ej{display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid #343a40;font-size:13px}.m-pclaro .pw-ej{border-color:#e9ecef}.pw-ej:last-child{border:0}.pw-ej b{font:800 14px Manrope,Arial;color:#b2f22e;white-space:nowrap}.m-pclaro .pw-ej b{color:#1c7ed6}
.pw-ej small{display:block;color:#868e96;font-size:11px}.pw-ej img{width:40px;height:40px;object-fit:cover;border-radius:6px;float:left;margin-right:8px}
.pw-nt{background:#22262b;border-radius:12px;padding:12px 18px;display:flex;gap:18px;align-items:flex-start}.m-pclaro .pw-nt{background:#e7f5ff}.pw-nt b{font:900 16px Manrope;color:#b2f22e;text-transform:uppercase}.m-pclaro .pw-nt b{color:#1c7ed6}.pw-nt div{font-size:13px;white-space:pre-wrap;flex:1}
.m-power .ft,.m-pclaro .ft{border-top:1px solid #343a40;padding-top:10px;font:600 11px Inter;color:#868e96}.m-pclaro .ft{border-color:#dee2e6}.m-power .ft b,.m-pclaro .ft b{font:800 13px Manrope;letter-spacing:.35em;color:#fff}.m-pclaro .ft b{color:#14201c}
`;

  const prof = () => { const c = cfg(); return { nom: c.nombre || 'Pacman', tit: c.titulo || 'Nutrición y entrenamiento', tel: c.tel || '', red: c.red || '' }; };
  const series = sr => { const t = C.textoSeries(sr) || ''; const v = String(t).split('/').map(x => x.trim()).filter(Boolean); return v.length > 1 && v.every(x => x === v[0]) ? `${v.length} × ${v[0]}` : t.replace(/x/g, ' × '); };
  // recetas («📖 Receta de X: …») van en un recuadro aparte, bonito
  const separarRecetas = notas => { const rs = [], otras = []; for (const l of String(notas || '').split('\n').map(x => x.trim()).filter(Boolean)) { const m = l.match(/^📖\s*Receta de ([^:]+):\s*(.+)$/); m ? rs.push({ n: m[1], t: m[2] }) : otras.push(l); } return { rs, otras }; };
  const cajaRecetas = (rs, col) => rs.length ? `<div class="rc-box" style="border-color:${col}"><div class="rc-h" style="background:${col}">${fl('bowl-with-spoon', 'width:34px;height:34px')}<span>Recetas</span></div>${rs.map(r => `<div class="rc-i"><b style="color:${col}">${esc(r.n)}</b><p>${esc(r.t)}</p></div>`).join('')}</div>` : '';
  const lista = it => it.texto ? esc(it.texto) : `${esc(cant(it))} de <b>${esc(nomItem(it))}</b>`;

  function dietaFresco(d, ver, o, cli) {
    const P = prof(), bl = [];
    const hero = `<div class="fz-hero"><div class="tx"><div class="mk">PACMAN FITNESS</div><div class="sub">${esc(P.nom)} · ${esc(P.tit)}</div><h1>PLAN DE<br>ALIMENTACIÓN</h1><p>${ver ? `Tu guía diaria de ${fmt(o.kcal, 0)} kcal` : 'Tu guía diaria'}${d.titulo ? ' · ' + esc(d.titulo) : ''}</p></div><div class="fzw"><div class="fzb"></div><div class="fzp">${collage(DIETA_C, 260)}</div></div></div>`;
    bl.push(`<div class="fz-band"><div><small>Nombre</small><b>${esc(cli?.nombre || '—')}</b></div><div><small>Plan</small><b>${esc(d.titulo || '—')}</b></div>${ver ? `<div><small>Calorías</small><b>${fmt(o.kcal, 0)} kcal/día</b></div>` : ''}<div><small>Inicio</small><b>${esc(fmtF(d.fecha))}</b></div></div>`);
    if (ver) bl.push(`<div class="fz-mac"><div class="a"><small>Proteína</small><b>${fmt(o.p, 0)} g</b></div><div class="b"><small>Carbohidratos</small><b>${fmt(o.ch, 0)} g</b></div><div class="c"><small>Grasas</small><b>${fmt(o.f, 0)} g</b></div></div>`);
    for (const dia of d.dias) {
      if (d.dias.length > 1) bl.push(`<div class="keep"></div><div class="fz-dia">${esc(dia.nombre)}${ver ? `<span>${fmt(totDia(dia).kcal, 0)} kcal</span>` : ''}</div>`);
      dia.comidas.filter(cm => cm.items.length).forEach((cm, i) => {
        const t = C.sumar(cm.items.map(itemN));
        const tc = tipoC(cm.nombre, i);
        bl.push({ cls: 'mitad', h: `<div class="fz-card" style="border-left:6px solid ${tc.col}"><div class="ic">${iconoComida(cm.nombre, i)}</div><div class="t"><div class="h"><span class="n" style="color:${tc.col}">Comida ${i + 1}</span>${ver ? `<span class="k">${fmt(t.kcal, 0)} kcal</span>` : ''}</div><h3 style="color:${tc.col}">${esc(cm.nombre)}</h3><ul>${cm.items.map(it => `<li>${lista(it)}</li>`).join('')}</ul></div></div>` });
      });
    }
    const { rs, otras: notas } = separarRecetas(d.notas);
    if (rs.length) bl.push(cajaRecetas(rs, '#2b8a3e'));
    const ult = d.dias[d.dias.length - 1], impar = ult && ult.comidas.filter(cm => cm.items.length).length % 2 === 1;
    if (notas.length) bl.push(impar ? { cls: 'mitad', h: `<div class="fz-ind" style="height:100%"><h3>Indicaciones</h3><ul>${notas.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` } : `<div class="fz-ind"><h3>Indicaciones</h3><ul>${notas.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`);
    return { hero, bloques: bl, pie: `<span>Escríbeme por WhatsApp${P.tel ? ' · ' + esc(P.tel) : ''}${P.red ? ' · ' + esc(P.red) : ''}<br>${esc(P.nom)} · ${esc(P.tit)}</span><b>PACMAN FITNESS</b>` };
  }
  function dietaVital(d, ver, o, cli) {
    const P = prof(), bl = [], cols = ['#e6286f', '#ff6b35', '#fab005', '#20c997', '#e6286f', '#7048e8'], suaves = ['#fde3ec', '#ffe8dc', '#fff3c4', '#d8f5ec', '#fde3ec', '#ebe5ff'];
    const hero = `<div class="vt-hero"><div class="l"><div class="mk">Pacman Fitness · ${esc(P.tit)}</div><h1>MI PLAN<br>NUTRICIONAL</h1><div class="pl"><small>Plan para</small><b>${esc(cli?.nombre || '—')}</b></div><div class="pills">${d.titulo ? `<span>${esc(d.titulo)}</span>` : ''}${ver ? `<span>${fmt(o.kcal, 0)} kcal/día</span>` : ''}<span>${esc(fmtF(d.fecha))}</span></div></div><div class="r">${collage(DIETA_C, 320)}</div></div><div class="vt-stripe"></div>`;
    d.dias.forEach((dia, di) => {
      bl.push(`<div class="keep"></div><div class="vt-h2">${d.dias.length > 1 ? esc(dia.nombre) : 'Tu horario de comidas'}${ver ? `<span>${fmt(totDia(dia).kcal, 0)} kcal</span>` : ''}</div>`);
      dia.comidas.filter(cm => cm.items.length).forEach((cm, i) => {
        const t = C.sumar(cm.items.map(itemN)), h = horaDe(cm.nombre, cm.hora);
        const tc = tipoC(cm.nombre, i);
        bl.push(`<div class="vt-row" style="background:${tc.sua}"><div class="hr" style="background:${tc.col};flex-direction:column;gap:2px">${window.FLU ? fl(icosDe(cm.nombre, i)[0], 'width:44px;height:44px') : `<span style="font-size:22px;line-height:1">${tc.emo}</span>`}${h ? `<span style="font-size:15px">${esc(h)}</span>` : ''}</div><div class="tx"><h3 style="color:${tc.col}">${esc(cm.nombre)}${ver ? `<span>${fmt(t.kcal, 0)} kcal</span>` : ''}</h3><ul class="vt-ul">${cm.items.map(it => `<li>${lista(it)}</li>`).join('')}</ul></div></div>`);
      });
    });
    const tot = o.p * 4 + o.ch * 4 + o.f * 9 || 1, pc = x => Math.round(x * 100 / tot);
    const mac = ver ? `<div class="vt-mac"><small>Macronutrientes del día</small><div class="cs"><div class="c" style="background:#e6286f">${pc(o.p * 4)}%<i>Proteína</i></div><div class="c" style="background:#fab005;color:#2b2140">${pc(o.ch * 4)}%<i>Carbohidratos</i></div><div class="c" style="background:#20c997">${pc(o.f * 9)}%<i>Grasas</i></div></div></div>` : '';
    const sr = separarRecetas(d.notas), nt = sr.otras.join('\n');
    if (sr.rs.length) bl.push(cajaRecetas(sr.rs, '#e6286f'));
    if (mac || nt) bl.push(`<div class="vt-pie">${mac}${nt ? `<div class="vt-tips"><h3>Tips</h3><div>${esc(nt)}</div></div>` : ''}</div>`);
    return { hero, bloques: bl, pie: `<b>PACMAN</b><span>${esc(P.nom)}${P.tel ? ' · WhatsApp ' + esc(P.tel) : ''}${P.red ? ' · ' + esc(P.red) : ''}</span>` };
  }
  async function rutinaPower(r, claro) {
    const P = prof(), cli = H.S().clientes[r.cid], bl = [];
    const fin = H.finRutina(r);
    const hero = `<div class="pw-top"><div class="pu">${ilu.pulso}</div><div class="pe">${window.FLU ? collage(RUT_C, 250) : ilu.pesas}</div></div><div class="pw-hd"><div class="mk">Pacman Fitness · Rutina personal</div><h1>Rutina de entrenamiento<span>${r.dias.length} ${r.dias.length === 1 ? 'día' : 'días'}</span></h1><div class="cl2">${cli ? 'Para: ' + esc(cli.nombre) : esc(r.titulo || '')}</div><div class="ob">${[r.objetivo && 'Objetivo: ' + esc(r.objetivo), r.inicio && 'Inicio: ' + esc(fmtF(r.inicio)), fin && 'Fin: ' + esc(fmtF(fin)), r.precauciones && '⚠ ' + esc(r.precauciones)].filter(Boolean).join(' · ')}</div></div>`;
    for (let i = 0; i < r.dias.length; i++) {
      const d = r.dias[i], cardio = d.items.filter(x => x.tipo === 'cardio'), grupos = d.items.filter(x => x.tipo === 'grupo');
      const nm = String(d.nombre || '').replace(/^d[ií]a\s*\d+\s*[:·-]?\s*/i, '').trim();
      const titulo = nm || grupos.map(g => g.nombre).join(' y ') || 'Entrenamiento';
      let cuerpo = '', primero = true;
      for (const it of d.items) {
        if (it.tipo === 'grupo') { if (!(primero && !nm && grupos.length === 1)) cuerpo += `<div class="g">${esc(it.nombre)}</div>`; primero = false; continue; }
        primero = false;
        if (it.tipo === 'cardio') continue;
        if (it.tipo !== 'ej') { cuerpo += `<div class="pw-ej"><span>${esc(it.nombre)}</span></div>`; continue; }
        let foto = ''; if (it.foto) { const dd = await getFoto(it.foto); if (dd) foto = `<img src="${dd}" alt="">`; }
        const ex = [it.detalle, it.peso, it.indic, it.descanso && 'Descanso ' + it.descanso].filter(Boolean).join(' · ');
        cuerpo += `<div class="pw-ej"><span>${foto}${esc(it.nombre || '')}${ex ? `<small>${esc(ex)}</small>` : ''}</span><b>${esc(series(it.series)) || '—'}</b></div>`;
      }
      bl.push({ cls: 'mitad', h: `<div class="pw-dia"><div class="h"><span class="d">DÍA ${i + 1}</span>${cardio.length ? `<span class="ca">+ ${esc(cardio.map(c => c.nombre).join(', ')).slice(0, 40)}</span>` : ''}</div><h3>${esc(titulo)}</h3>${cuerpo}</div>` });
    }
    if (r.notas) bl.push(`<div class="pw-nt"><b>Notas</b><div>${esc(r.notas)}</div></div>`);
    return { hero, bloques: bl, pie: `<b>PACMAN FITNESS</b><span>${esc(P.nom)} · ${esc(P.tit)}${P.tel ? ' · ' + esc(P.tel) : ''}</span>`, modelo: claro ? 'pclaro' : 'power' };
  }

  // ===== Rutina en formato LIBRO (una página por día) — modelo Rodrigo Chura =====
  const LB_CSS = `.lb{width:1024px;background:#0a2f22;font-family:Manrope,Inter,Arial,sans-serif;color:#13241c;padding-bottom:18px}
.lb-hd{position:relative;height:418px;overflow:hidden;background:radial-gradient(ellipse at 40% 40%,#155238 0,#0c3a29 50%,#072519 100%)}
.lb-hd:before{content:"";position:absolute;left:-60px;top:-40px;width:260px;height:120px;transform:rotate(-38deg);background:linear-gradient(90deg,transparent,#c9a24a 45%,#2c8a55 55%,transparent);opacity:.85}
.lb-hero{position:absolute;right:0;top:0;height:318px}
.lb-logo{position:absolute;left:190px;top:22px;height:110px}
.lb-pt{position:absolute;left:372px;top:70px;width:340px;color:#fff;font:italic 600 12.5px/1 Manrope,Arial;letter-spacing:.14em;white-space:nowrap}.lb-cel{position:absolute;left:372px;top:126px;width:330px;text-align:center;color:#e8c05a;font:700 14px Manrope,Arial;letter-spacing:.08em}
.lb-vid{display:inline-block;margin-top:6px;padding:4px 10px;border-radius:12px;background:linear-gradient(180deg,#f3dd9a,#d2a74e);color:#0d3f2b;font:800 10.5px Manrope,Arial;text-decoration:none;border:1px solid #b98a2e}
.lb-t{position:absolute;left:0;width:760px;top:156px;text-align:center;color:#fff;font:800 44px/1 Manrope,Arial;letter-spacing:.01em}
.lb-nm{position:absolute;left:115px;width:530px;top:222px;height:74px;border-radius:40px;background:#d9b25c;border:3px solid #f2dc9c;box-shadow:0 4px 14px rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;font:800 40px/1 Manrope,Arial;color:#0d3f2b;letter-spacing:.02em;text-transform:uppercase;white-space:nowrap}
.lb-info{position:absolute;left:12px;right:12px;top:318px;height:80px;border-radius:16px;background:linear-gradient(180deg,#fffdf6,#f3ecd9);border:2px solid #d8b45a;display:flex;align-items:center}
.lb-info>div{flex:1;display:flex;gap:10px;align-items:center;padding:0 12px;border-left:1px solid #cdbb8c}.lb-info>div:first-child{border-left:0}
.lb-info svg{width:42px;height:42px;flex:none}.lb-info b{display:block;font-size:15px;font-weight:800;color:#0d3f2b}.lb-info span{font-size:17px;color:#222}
.lb-dia{margin:18px 22px 0;height:70px;border-radius:20px;background:linear-gradient(180deg,#e9cc84,#cfa955);display:flex;align-items:center;padding:6px}
.lb-dia b{display:flex;align-items:center;justify-content:center;height:58px;min-width:158px;padding:0 18px;border-radius:14px;background:#0d3f2b;color:#fff;font:800 19px Manrope,Arial;letter-spacing:.03em;white-space:nowrap}
.lb-dia span{flex:1;text-align:center;font:800 20px Manrope,Arial;color:#0d3f2b;letter-spacing:.03em;text-transform:uppercase}
.lb-tb{margin:16px 22px 0;border-radius:16px;overflow:hidden;border:1px solid #c9a24a;background:#fbf9f2}
.lb-th,.lb-r{display:grid;grid-template-columns:148px 170px 160px 72px 165px 1fr}
.lb-th{background:#0d3f2b;color:#fff;font:800 10.5px Manrope,Arial;letter-spacing:.03em;text-align:center;padding:16px 0}
.lb-g{background:#f0d892;color:#0d3f2b;font:800 12px Manrope,Arial;padding:8px 12px;text-transform:uppercase}
.lb-r{min-height:112px;border-top:1px solid #ddd6c3}.lb-r:nth-child(odd){background:#efeee7}.lb-r>div{padding:8px;border-left:1px solid #ddd6c3}.lb-r>div:first-child{border-left:0}
.lb-fig{display:flex;align-items:center;justify-content:center}.lb-fig i{display:flex;width:132px;height:100px;border:1.5px solid #d8b45a;border-radius:10px;overflow:hidden;background:#fff;align-items:center;justify-content:center}.lb-fig img{width:100%;height:100%;object-fit:cover}
.lb-n{font:800 14px Manrope,Arial;color:#111;display:flex;flex-direction:column;justify-content:center}.lb-n small{display:block;font:500 10.5px Inter,Arial;color:#777;margin-top:3px}
.lb-e{font:500 11.5px Inter,Arial;color:#666;display:flex;align-items:center}
.lb-s{display:flex;align-items:center;justify-content:center;font:800 18px Manrope,Arial;color:#222}
.lb-rp{text-align:center;display:flex;flex-direction:column;justify-content:center}.lb-rp b{font:800 12.5px Manrope,Arial;color:#222}.lb-rp small{font:500 9.5px Inter,Arial;color:#999;margin-top:5px}
.lb-o{font:800 11px Manrope,Arial;color:#0f5a3a;display:flex;align-items:center}
.lb-ft{margin:16px 22px 0;border-radius:16px;background:#fbf9f2;border:1px solid #c9a24a;display:flex;padding:14px 4px}.lb-ft>div{flex:1;padding:0 18px;border-left:2px solid #d8b45a}.lb-ft>div:first-child{border-left:0}.lb-ft b{display:block;font:800 11.5px Manrope,Arial;color:#0d3f2b;margin-bottom:8px;letter-spacing:.03em}.lb-ft span{font:500 11.5px Inter,Arial;color:#222}
.lb-lema{margin-top:14px;text-align:center;font:800 10.5px Manrope,Arial;color:#d8b45a;letter-spacing:.35em}`;
  const LB_IC = { obj: '<circle cx="24" cy="15" r="8"/><path d="M8 42c1-10 8-15 16-15s15 5 16 15z"/>', cal: '<rect x="6" y="9" width="36" height="33" rx="4"/><path d="M6 18h36M15 5v8M33 5v8M13 25h4M22 25h4M31 25h4M13 33h4M22 33h4"/>', fin: '<rect x="6" y="9" width="36" height="33" rx="4"/><path d="M6 18h36M15 5v8M33 5v8M16 30l6 6 11-12"/>', prec: '<circle cx="21" cy="10" r="5"/><path d="M12 42V26c0-5 4-8 9-8s9 3 9 8v4M10 30h8M30 34c4 0 7 3 7 7M24 41c4-6 10-8 14-6"/>' };
  const lbIco = k => `<svg viewBox="0 0 48 48" fill="none" stroke="#0d3f2b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${LB_IC[k]}</svg>`;
  const ZONAS = [['GLÚTEOS', /glute|hip|patada|abduct|puente|peso muerto/], ['CUÁDRICEPS', /cuadri|cudri|prensa|hack|sentadilla|extension(?:es)? de pierna|zancada|estocada/], ['PIERNAS', /isquio|femoral|aductor|pantorrilla|gemelo/], ['HOMBROS', /hombro|vuelo|elevaci\w* lateral|vuelos laterales|militar|frontal|deltoide|copa|arnold/], ['ESPALDA', /espalda|jalon|remo|pull ?over|dominada|dorsal/], ['PECHO', /pecho|press de banca|press plano|apertura|pec deck|fondos/], ['BRAZOS', /bicep|curl|martillo|marillo/], ['TRÍCEPS', /tricep|rompe|frances|patada de tricep/], ['ABDOMEN', /abd|crunch|plancha|dragon|oblicuo|core/]];
  function zonasDia(d) { const gr = (d.items || []).filter(i => i.tipo === 'grupo').map(i => i.nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase());
    if (gr.length) { const z = [...new Set(gr.map(g => (ZONAS.find(([, re]) => re.test(g)) || [g.toUpperCase()])[0]))]; return z.length > 1 ? z.slice(0, -1).join(', ') + ' Y ' + z.at(-1) : z[0]; }
    return zonasDia2(d); }
  function zonasDia2(d) { const t = (d.items || []).filter(i => i.tipo === 'ej' || i.tipo === 'grupo').map(i => (i.nombre + ' ' + (i.detalle || '')).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()).join(' | ');
    const z = ZONAS.filter(([, re]) => re.test(t)).map(([n]) => n); if (z.includes('TRÍCEPS') && z.includes('BRAZOS')) z.splice(z.indexOf('TRÍCEPS'), 1); return z.length > 1 ? z.slice(0, -1).join(', ') + ' Y ' + z.at(-1) : z[0] || 'ENTRENAMIENTO'; }
  const TYPOS = [[/\bmarillo\b/i, 'martillo'], [/\bextesnion/i, 'extension'], [/\btrusht\b/i, 'thrust'], [/\bcudriceps\b/i, 'cuádriceps'], [/\bcuadriceps\b/i, 'cuádriceps'], [/\bjalon\b/i, 'jalón'], [/\belevacion\b/i, 'elevación'], [/\bgluteo\b/i, 'glúteo'], [/\babd\.\s*/i, 'abdominal ']];
  const corrEj = t => TYPOS.reduce((s, [re, v]) => s.replace(re, v), String(t || '')).replace(/^./, x => x.toUpperCase());
  function rutinaLibro(r, o) {
    const ex = it => it.tipo === 'ej', calen = r.dias.flatMap(d => d.items.filter(i => i.tipo === 'cardio')).map(i => i.nombre)[0] || '';
    const cab = `<div class="lb-hd"><img class="lb-hero" src="rutina/${o.sexo === 'H' ? 'hero_hombre' : 'hero_mujer'}.png" alt=""><img class="lb-logo" src="rutina/logo.png" alt=""><div class="lb-pt">PERSONAL TRAINER / PREPARADOR FÍSICO</div><div class="lb-cel">📱 Cel. ${esc(o.cel || '62275500')}</div><div class="lb-t">PLAN DE ENTRENAMIENTO</div><div class="lb-nm" style="font-size:${Math.max(24, 40 - Math.max(0, (o.cliente || '').length - 16) * 1.6)}px">${esc(o.cliente || '')}</div>
      <div class="lb-info"><div>${lbIco('obj')}<p style="margin:0"><b>OBJETIVO</b><span>${esc(o.objetivo || '—')}</span></p></div><div>${lbIco('cal')}<p style="margin:0"><b>DURACIÓN</b><span>${r.duracion ? esc(r.duracion + ' días') : '—'}</span></p></div><div>${lbIco('cal')}<p style="margin:0"><b>INICIO</b><span>${esc(o.inicio || '—')}</span></p></div><div>${lbIco('fin')}<p style="margin:0"><b>FIN</b><span>${esc(o.fin || '—')}</span></p></div><div>${lbIco('prec')}<p style="margin:0"><b>PRECAUCIÓN</b><span>${esc(r.precauciones || 'Ninguna')}</span></p></div></div></div>`;
    return r.dias.map((d, k) => {
      const filas = d.items.filter(i => i.tipo !== 'cardio').map(it => {
        if (it.tipo === 'grupo') return `<div class="lb-g">${esc(it.nombre)}</div>`;
        if (!ex(it)) return `<div class="lb-g" style="background:#fbf3dc;text-transform:none;font-weight:600">📝 ${esc(it.nombre)}</div>`;
        const s = (it.series || []).filter(x => x !== '' && x != null), ps = it.pesos || [], n = s.length || (/(\d+)\s*vuel/i.test(it.indic || '') ? 1 : 0);
        const rep = s.length ? s.join(' / ') : esc(it.indic || '—'), kg = s.length ? 'KG: ' + s.map((_, i) => ps[i] || it.peso || '—').join(' / ') : 'KG: —';
        const obs = [s.length ? it.indic : '', it.nota].filter(Boolean).join(' · ').replace(/^\(|\)$/g, '') || '—';
        return `<div class="lb-r"><div class="lb-fig"><i>${it._fig ? `<img src="${it._fig}" alt="">` : fl(o.sexo === 'H' ? 'man-lifting-weights-medium' : 'woman-lifting-weights-medium', 'width:46px')}</i></div><div class="lb-n">${esc(corrEj(it.nombre))}${it.video ? `<br><a class="lb-vid" data-url="${esc(it.video)}">▶ Ver cómo se hace</a>` : ''}</div><div class="lb-e">${esc(it.detalle || '—')}</div><div class="lb-s">${n || '—'}</div><div class="lb-rp"><b>${rep}</b><small>${esc(kg)}</small></div><div class="lb-o">${esc(obs)}</div></div>`;
      }).join('');
      const pie = k === 0 && calen ? `<div><b>CALENTAMIENTO</b><span>${esc(calen.replace(/^calentamiento\s*/i, '') || calen)}</span></div><div><b>FINAL</b><span>${esc(r.notas || 'Estiramiento de músculos trabajados')}</span></div>` : `<div><b>INDICACIÓN</b><span>${esc(k === 0 ? (r.notas || 'Respetar las técnicas, tiempos y agrupaciones indicadas.') : 'Respetar las técnicas, tiempos y agrupaciones indicadas.')}</span></div>`;
      const nom = String(d.nombre || 'Día ' + (k + 1)).toUpperCase().replace(/\bDIA\b/, 'DÍA');
      return `<style>${LB_CSS}</style><div class="lb">${cab}<div class="lb-dia"><b>${esc(nom)}</b><span>${esc(d.titulo || zonasDia(d))}</span></div><div class="lb-tb"><div class="lb-th"><span></span><span>EJERCICIO</span><span>EQUIPO</span><span>SERIES</span><span>REPETICIONES / PESO</span><span>OBSERVACIONES</span></div>${filas}</div><div class="lb-ft">${pie}</div><div class="lb-lema">TÉCNICA • CONTROL • PROGRESIÓN</div></div>`;
    });
  }
  // ===== Rutina en UNA SOLA FOTO (para quien no usa PDF) =====
  const UF_CSS = `.uf .lb-hd{height:418px}.uf-ancha{width:1640px;background:radial-gradient(ellipse at 50% 0,#155238 0,#0a2f22 45%)}.uf-2c{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:0 8px}.uf-2c .uf-dia{margin:22px 14px 0}.uf-2c .uf-tb{margin:12px 14px 0}.uf-2c .uf-h,.uf-2c .uf-r{grid-template-columns:300px 120px 70px 130px 1fr}.uf-2c .uf-r{min-height:96px}.uf-2c .uf-r i{width:132px;height:88px}.uf-2c .uf-r .nm{font-size:24px}.uf-2c .uf-r>div{font-size:21px}.uf-2c .uf-h{font-size:21px}.uf-2c .uf-dl{min-width:190px;padding:0 22px}.uf-2c .uf-dl b{font-size:32px}.uf-2c .uf-dr{padding:0 100px 0 24px}.uf-2c .uf-dr b{font-size:21px!important;line-height:1.05}.uf-ancha .uf-ft{margin:26px 120px 0}.uf-dia{position:relative;margin:26px 22px 0;height:78px;display:flex;align-items:center}
.uf-dl{position:relative;z-index:2;height:74px;min-width:250px;padding:0 34px;display:flex;align-items:center;justify-content:center;background:#0d3f2b;border:3px solid #d8b45a;border-radius:12px;transform:skewX(-14deg);box-shadow:0 4px 10px rgba(0,0,0,.35)}
.uf-dl b{transform:skewX(14deg);font:italic 900 40px/1 Montserrat,Arial;color:#e9c463;white-space:nowrap}
.uf-dr{flex:1;margin-left:-18px;height:62px;display:flex;align-items:center;justify-content:center;padding:0 70px 0 30px;background:linear-gradient(180deg,#f6e3a6,#d6ad55);border-radius:0 40px 40px 0;transform:skewX(-14deg)}
.uf-dr b{transform:skewX(14deg);font:italic 900 30px/1 Montserrat,Arial;color:#0d3f2b;text-transform:uppercase;text-align:center}
.uf-ic{position:absolute;right:6px;top:-6px;width:90px;height:90px;border-radius:50%;background:#0d3f2b;border:4px solid #d8b45a;display:flex;align-items:center;justify-content:center;z-index:3}
.uf-tb{margin:16px 22px 0;border-radius:18px;overflow:hidden;border:3px solid #d8b45a;background:#f7f5ee}
.uf-h,.uf-r{display:grid;grid-template-columns:400px 140px 90px 170px 1fr}
.uf-h{background:#0d3f2b;color:#fff;font:700 24px 'Barlow Condensed',Arial;text-align:center}.uf-h div{padding:14px 4px;border-left:1px solid #2f6b50}.uf-h div:first-child{border-left:0}
.uf-g{background:#f0d892;color:#0d3f2b;font:700 19px 'Barlow Condensed',Arial;padding:5px 16px;text-transform:uppercase;letter-spacing:.04em}
.uf-r{min-height:122px;border-top:1px solid #d9d3c2;background:#faf9f4}.uf-r:nth-child(even){background:#efede4}.uf-r>div{display:flex;align-items:center;justify-content:center;text-align:center;border-left:1px solid #d9d3c2;padding:4px 6px;font:500 24px 'Barlow Condensed',Arial;color:#222}.uf-r>div:first-child{justify-content:flex-start;border-left:0;text-align:left;gap:14px;padding-left:8px}
.uf-r i{flex:none;width:180px;height:112px;border-radius:12px;overflow:hidden;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.18);display:flex;align-items:center;justify-content:center}.uf-r i img{width:100%;height:100%;object-fit:cover}
.uf-r .nm{font:700 27px/1.02 'Barlow Condensed',Arial;color:#111}.uf-r .se{font:700 34px 'Barlow Condensed',Arial}.uf-r .re{font:700 28px 'Barlow Condensed',Arial}
.uf-ft{margin:26px 42px 0;border-radius:24px;background:linear-gradient(180deg,#fffdf6,#f1ead6);display:flex;align-items:center;padding:20px 10px}.uf-ft>div{flex:1;display:flex;gap:16px;align-items:center;padding:0 22px;border-left:2px solid #d8b45a}.uf-ft>div:first-child{border-left:0}
.uf-ft b{display:block;font:700 32px/1 'Barlow Condensed',Arial;color:#111}.uf-ft span{font:500 23px/1.15 'Barlow Condensed',Arial;color:#0d3f2b}
.uf-lema{margin:30px 0 8px;text-align:center;font:600 22px Manrope,Arial;color:#fff;letter-spacing:.45em}.uf-lema:before,.uf-lema:after{content:"";display:block;height:2px;margin:0 60px 14px;background:linear-gradient(90deg,transparent,#d8b45a,transparent)}.uf-lema:after{margin:14px 60px 0}`;
  const UF_SV = p => `<svg viewBox="0 0 48 48" width="52" height="52" fill="none" stroke="#e9c463" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  const UF_ZONA = { 'GLÚTEOS': '<path d="M12 6c-2 12-3 20 0 28 3 6 9 7 12 2 3 5 9 4 12-2 3-8 2-16 0-28"/><path d="M24 22v14"/>', 'ABDOMEN': '<path d="M14 6v36M34 6v36M18 12h12M18 20h12M18 28h12M24 9v30"/>', 'HOMBROS': '<circle cx="24" cy="10" r="5"/><path d="M8 30c0-9 6-14 16-14s16 5 16 14M14 22v18M34 22v18"/>', 'ESPALDA': '<path d="M24 6v36M10 14c6 2 10 6 14 14 4-8 8-12 14-14M12 30c4 2 8 4 12 10 4-6 8-8 12-10"/>', 'PECHO': '<path d="M6 16c6-6 12-6 18 0 6-6 12-6 18 0v12c-6 4-12 4-18 0-6 4-12 4-18 0z"/>', 'BRAZOS': '<path d="M8 38c0-8 4-12 11-12l3-9c2-4 8-4 10 0 4 0 8 5 7 12-1 6-7 9-16 9z"/>', 'CUÁDRICEPS': '<path d="M16 6c-4 12-3 24 3 36M32 6c4 12 3 24-3 36M22 12c-1 8 0 16 3 22"/>', 'PIERNAS': '<path d="M16 6c-4 12-3 24 3 36M32 6c4 12 3 24-3 36"/>' };
  const ufIco = t => UF_SV(UF_ZONA[Object.keys(UF_ZONA).find(k => String(t).includes(k))] || '<path d="M6 24h36M10 16v16M38 16v16M4 20v8M44 20v8"/>');
  function rutinaUnaFoto(r, o) {
    const pg = rutinaLibro(r, o)[0], cab = pg.slice(pg.indexOf('<div class="lb-hd">'), pg.indexOf('<div class="lb-dia">'));
    const calen = r.dias.flatMap(d => d.items.filter(i => i.tipo === 'cardio')).map(i => i.nombre)[0] || 'Calentamiento 5 minutos';
    const dias = r.dias.map((d, k) => {
      const filas = d.items.filter(i => i.tipo !== 'cardio').map(it => {
        if (it.tipo === 'grupo') return `<div class="uf-g">${esc(it.nombre)}</div>`;
        if (it.tipo !== 'ej') return `<div class="uf-g" style="background:#fbf3dc;text-transform:none">📝 ${esc(it.nombre)}</div>`;
        const s = (it.series || []).filter(x => x !== '' && x != null), rep = s.length ? (new Set(s).size === 1 ? s[0] : s.join(' / ')) : (it.indic || '—');
        const obs = [s.length ? it.indic : '', it.nota].filter(Boolean).join(' · ').replace(/^\(|\)$/g, '') || '—';
        return `<div class="uf-r"><div><i>${it._fig ? `<img src="${it._fig}" alt="">` : fl(o.sexo === 'H' ? 'man-lifting-weights-medium' : 'woman-lifting-weights-medium', 'width:56px')}</i><span class="nm">${esc(corrEj(it.nombre))}</span></div><div>${esc((it.detalle || '—').replace(/^./, x => x.toUpperCase()))}</div><div class="se">${s.length || '—'}</div><div class="re">${esc(rep)}</div><div>${esc(obs.replace(/^./, x => x.toUpperCase()))}</div></div>`;
      }).join('');
      const z = d.titulo || zonasDia(d), nom = String(d.nombre || 'Día ' + (k + 1)).toUpperCase().replace(/\bDIA\b/, 'DÍA');
      return `<div class="uf-dia"><div class="uf-dl"><b>${esc(nom)}</b></div><div class="uf-dr"><b style="font-size:${z.length > 26 ? 22 : 30}px">${esc(z)}</b></div><div class="uf-ic">${ufIco(z)}</div></div><div class="uf-tb"><div class="uf-h"><div>EJERCICIO</div><div>EQUIPO</div><div>SERIES</div><div>REPETICIONES</div><div>OBSERVACIONES</div></div>${filas}</div>`;
    }).join('');
    // dos columnas para que la foto tenga un formato estándar (≈ A4 vertical) y se lea en cualquier celular
    const bloques = dias.split('<div class="uf-dia">').filter(Boolean).map(x => '<div class="uf-dia">' + x), alto = r.dias.map(dd => 150 + dd.items.filter(i => i.tipo !== 'cardio').length * 92);
    const col = [[], []], h = [0, 0]; bloques.forEach((b, i) => { const k = h[0] <= h[1] ? 0 : 1; col[k].push(b); h[k] += alto[i]; });
    const cuerpo = r.dias.length > 1 ? `<div class="uf-2c"><div>${col[0].join('')}</div><div>${col[1].join('')}</div></div>` : dias;
    return `<style>${LB_CSS}${UF_CSS}</style><div class="lb uf${r.dias.length > 1 ? ' uf-ancha' : ''}"><div style="position:relative;width:1024px;margin:0 auto">${cab}</div>${cuerpo}<div class="uf-ft"><div>${fl('fire', 'width:64px')}<p style="margin:0"><b>CALENTAMIENTO</b><span>${esc(calen.replace(/^calentamiento\s*/i, '') || calen)}</span></p></div><div>${fl('person-lifting-weights', 'width:64px')}<p style="margin:0"><b>FINAL</b><span>${esc(r.notas || 'Estiramiento de músculos trabajados')}</span></p></div></div><div class="uf-lema">TÉCNICA • CONTROL • PROGRESIÓN</div></div>`;
  }
  // plato creado con los alimentos exactos de la comida (cuando no hay foto que coincida)
  const ICO_TAG = { pollo: 'poultry-leg', pescado: 'fish', atun: 'fish', res: 'cut-of-meat', hamburguesa: 'cut-of-meat', higado: 'cut-of-meat', cerdo: 'cut-of-meat', huevo: 'egg', arroz: 'cooked-rice', quinua: 'cooked-rice', fideo: 'steaming-bowl', papa: 'roasted-sweet-potato', camote: 'roasted-sweet-potato', yuca: 'roasted-sweet-potato', avena: 'bowl-with-spoon', pan: 'bread', waffle: 'bread', ensalada: 'green-salad', licuado: 'cup-with-straw', yogur: 'glass-of-milk', fruta: 'red-apple', palta: 'avocado' };
  // cuando no hay ninguna foto que corresponda: plato sobrio de la marca (nunca un dibujo que no sea lo que se come)
  // varias fotos: las OPCIONES («papaya ó piña») van juntas con una «ó» en medio; lo que se come junto va aparte
  const fotosComida = f => { const P = f.partes || [[f.u]]; if (P.length === 1 && P[0].length === 1) return `<img src="${f.u}" alt="">`;
    const im = u => `<i style="background-image:url('${u}')"></i>`, fila = us => us.map((u, n) => (n ? '<b><span>ó</span></b>' : '') + im(u)).join('');
    if (P.every(p => p.length === 1)) return `<div class="el-dos">${P.map(p => im(p[0])).join('<s></s>')}</div>`;
    // tres opciones: la primera arriba y las otras dos abajo, siempre con su «ó»
    const filas = P.flatMap(p => p.length > 2 ? [{ us: p.slice(0, 1) }, { us: p.slice(1), o: 1 }] : [{ us: p }]);
    return `<div class="el-filas${filas.length > 1 ? ' dos' : ''}">${filas.map(x => `${x.o ? '<div class="el-ov"><span>ó</span></div>' : ''}<div class="el-dos">${fila(x.us)}</div>`).join('')}</div>`; };
  const PLATO_LIMPIO = `<svg viewBox="0 0 160 124" width="150" height="116"><rect x="2" y="2" width="156" height="120" rx="16" fill="#eef5f0"/><circle cx="80" cy="62" r="38" fill="#fff" stroke="#0d3b2a" stroke-width="3"/><circle cx="80" cy="62" r="25" fill="none" stroke="#c9a227" stroke-width="2"/><path d="M26 32v18m6-18v18m6-18v18M26 50q6 7 12 0M32 54v38M128 32q-9 14 0 30v30" fill="none" stroke="#0d3b2a" stroke-width="3" stroke-linecap="round"/></svg>`;
  const platoDibujo = tags => { const ic = [...new Set(tags.map(t => ICO_TAG[t]).filter(Boolean))].slice(0, 4); const pos = [[[50, 50, 46]], [[36, 52, 40], [66, 48, 36]], [[34, 58, 36], [66, 58, 34], [50, 28, 30]], [[32, 36, 30], [68, 36, 30], [34, 70, 30], [68, 70, 30]]][ic.length - 1] || [];
    return `<div style="position:relative;width:150px;height:128px"><div style="position:absolute;left:10px;top:2px;width:130px;height:124px;border-radius:50%;background:radial-gradient(circle,#fff 0 55%,#eef1ef 56% 62%,#fff 63%);box-shadow:0 4px 10px rgba(0,0,0,.12)"></div>${ic.map((n, i) => fl(n, `position:absolute;left:${pos[i][0]}%;top:${pos[i][1]}%;width:${pos[i][2]}%;transform:translate(-50%,-50%)`)).join('')}</div>`; };
  // ===== Modelo ELEGANTE (hoja de dieta): idéntico al modelo de dieta de Rodrigo — verde oscuro y dorado, foto real arriba, fotos de platos =====
  const EL_CSS = `.el-pg{width:1200px;background:#0b3a28;font-family:'Barlow Condensed',Inter,Arial,sans-serif;color:#13241c}
.el-hd{position:relative;height:250px;background:radial-gradient(ellipse at 55% 35%,#17573d 0,#0d3f2b 45%,#082c1e 100%);color:#fff;overflow:hidden}
.el-hd:before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(115deg,rgba(255,255,255,.025) 0 2px,transparent 2px 22px)}
.el-hd:after{content:"";position:absolute;left:-40px;right:-40px;bottom:-30px;height:60px;border-radius:50%;border-top:3px solid #d8b45a;background:#f2f4f3}
.el-t{position:absolute;left:40px;top:22px;width:450px;z-index:2}
.el-t h1{margin:0;font:italic 900 41px/1 Montserrat,Arial;letter-spacing:.01em;color:#fff}
.el-t h2{margin:4px 0 0;font:italic 800 56px/1.05 Montserrat,Arial;color:#ebc463;text-shadow:0 2px 0 #8a6a22;white-space:nowrap}
.el-sw{height:4px;width:330px;margin:6px 0 0;border-radius:4px;background:linear-gradient(90deg,#c99a35,#f7dc8a 60%,transparent)}
.el-ch{display:flex;gap:0;margin-top:20px}.el-ch>div{display:flex;gap:9px;align-items:center;padding:0 16px;border-left:1px solid rgba(232,192,90,.55);font-size:16px;line-height:1.1;max-width:190px}.el-ch>div:first-child{padding-left:0;border-left:0}
.el-ch svg{width:38px;height:38px;flex:none}.el-ch b{display:block;font-weight:600;font-size:17px}.el-ch span{font-weight:500}
.el-ph{position:absolute;left:492px;top:0;height:250px;z-index:1}
.el-res{position:absolute;right:16px;top:20px;width:466px;z-index:2;background:#0d3f2b;border:2px solid #f2f4f3;border-radius:22px;padding:10px 12px 8px;box-shadow:0 0 0 1px rgba(255,255,255,.25)}
.el-res h3{margin:0;text-align:center;font:700 25px 'Barlow Condensed',Arial;color:#fff;letter-spacing:.02em}.el-res p{margin:0 0 6px;text-align:center;font-size:18px;color:#e9efe9}
.el-res table{width:100%;border-collapse:separate;border-spacing:0;font-size:19px;background:#fff;border-radius:6px;overflow:hidden}
.el-res th{background:#145c3e;color:#fff;padding:5px 4px;font-weight:600;font-size:18px;border-left:1px solid #fff}.el-res th:first-child{background:linear-gradient(180deg,#f3dd9a,#d9b660);color:#13241c;border-left:0}
.el-res td{padding:4px 4px;text-align:center;border-top:1px solid #cfd8d2;border-left:1px solid #cfd8d2;font-weight:600;color:#13241c}.el-res td:first-child{border-left:0;font-weight:600}
.el-res small{display:block;color:#fff;font-size:15px;margin:5px 0 0 6px}
.el-body{background:#f2f4f3;padding:6px 10px 12px}
.el-cols{display:grid;gap:12px}
.el-col{background:#fff;border-radius:22px;overflow:hidden;border:1px solid #d9e2dc;box-shadow:0 2px 6px rgba(0,0,0,.08);padding-bottom:6px}
.el-ch2{background:radial-gradient(ellipse at 50% 0,#1d6a48,#0d3f2b 80%);color:#fff;text-align:center;padding:10px 8px 12px;border-radius:22px 22px 0 0}.el-ch2 b{display:block;font:700 34px/1 'Barlow Condensed',Arial;text-transform:uppercase;letter-spacing:.02em}.el-ch2 span{display:block;font-size:24px;font-weight:500;margin-top:2px}
.el-cm{display:flex;gap:6px;align-items:center;margin:7px 7px 0;padding:6px 8px 6px 4px;border-radius:16px;background:#fff;border:1px solid #e3e8e5;min-height:112px}
.el-ph2{width:160px;flex:none;display:flex;align-items:center;justify-content:center}.el-ph2 img{max-width:160px;max-height:130px;display:block;border-radius:14px}.el-dos{display:flex;width:160px;height:124px;border-radius:14px;overflow:hidden}.el-dos i{flex:1;background-size:cover;background-position:center}.el-dos s{width:4px;flex:none}.el-dos b{width:4px;flex:none;position:relative;z-index:2}.el-dos b span{position:absolute;left:-17px;top:50%;margin-top:-19px;width:34px;height:34px;border:2px solid #fff;border-radius:50%;background:#0d3b2a;color:#f0c95a;font:700 28px/25px 'Barlow Condensed',sans-serif;text-align:center}.el-filas.dos .el-dos{height:78px}.el-filas.dos .el-dos+.el-dos{margin-top:4px}.el-ov{height:4px;position:relative;z-index:3}.el-ov span{position:absolute;left:61px;top:-15px;width:34px;height:34px;border:2px solid #fff;border-radius:50%;background:#0d3b2a;color:#f0c95a;font:700 28px/25px 'Barlow Condensed',sans-serif;text-align:center;box-sizing:border-box}.el-o{display:inline-block;background:#0d3b2a;color:#f0c95a;border-radius:6px;padding:0 9px 3px;margin-left:4px;font-weight:700}
.el-cm h4{margin:0 0 3px;font:700 24px/1.05 'Barlow Condensed',Arial;color:#111}.el-cm h4 small{display:block;font-size:19px;font-weight:500}
.el-cm ul{margin:0;padding-left:17px;font-size:16.5px;line-height:1.13;font-weight:500;color:#1b1b1b}
.el-pe{display:flex;gap:12px;align-items:center;margin:6px 7px 0;padding:6px 14px;border-radius:14px;background:#e5f0ea;border:1px solid #d3e4da;font-size:17px;font-weight:500}.el-pe svg{width:34px;height:40px;flex:none}.el-pe b{display:block;font-size:22px;font-weight:700}
.el-ft{position:relative;background:#0b3a28;padding:14px 14px 16px;display:flex;align-items:center}
.el-lb{position:relative;z-index:1;display:flex;gap:14px;align-items:center;padding:14px 46px 14px 26px;margin-right:-30px;background:radial-gradient(ellipse at 30% 30%,#17573d,#0b3a28 80%);border:2px solid #d8b45a;border-radius:0 60px 60px 0;min-width:340px}
.el-lb svg{width:56px;height:56px}.el-lb b{display:block;font:italic 800 32px/1 Montserrat,Arial;color:#e8c05a}.el-lb span{font-size:28px;color:#fff;font-weight:500}
.el-nt{flex:1;display:flex;align-items:center;background:#fff;border-radius:22px;padding:12px 14px 12px 46px}.el-nt>div{flex:1;display:flex;gap:12px;align-items:center;padding:4px 14px;border-left:1px solid #c9d3cd;font-size:18px;line-height:1.12;font-weight:500}.el-nt>div:first-child{border-left:0}.el-nt svg{width:52px;height:52px;flex:none}.el-nt b{display:block;font-size:21px;font-weight:700}.el-mc{display:flex;margin:8px 7px 2px;border-radius:14px;overflow:hidden;border:2px solid #d8b45a;background:#0d3f2b;color:#fff}.el-mc div{flex:1;text-align:center;padding:5px 2px;border-left:1px solid rgba(232,192,90,.5);font-size:16px;font-weight:500;line-height:1.1}.el-mc div:first-child{border-left:0}.el-mc b{display:block;font-size:21px;font-weight:700;color:#f3d98a}.el-mc div:last-child{background:linear-gradient(180deg,#f3dd9a,#d9b660);color:#13241c}.el-mc div:last-child b{color:#0d3f2b}
.el-rc{background:#f2f4f3;padding:0 10px 12px}.el-rch{display:flex;align-items:center;gap:10px;background:radial-gradient(ellipse at 50% 0,#1d6a48,#0d3f2b 80%);color:#fff;border-radius:18px 18px 0 0;padding:8px 18px}.el-rch svg{width:34px;height:34px}.el-rch b{font:700 28px 'Barlow Condensed',Arial;letter-spacing:.03em}.el-rch span{font-size:18px;opacity:.9;margin-left:auto}
.el-rcg{display:grid;gap:10px;background:#fff;border:1px solid #d9e2dc;border-top:0;border-radius:0 0 18px 18px;padding:10px}
.el-rci{border:2px solid #d8b45a;border-radius:16px;padding:8px 14px 10px;background:linear-gradient(180deg,#fffdf6,#fff)}.el-rci h4{margin:0 0 4px;font:700 23px/1.05 'Barlow Condensed',Arial;color:#0d3f2b}.el-rci h4 small{font-size:16px;color:#8a6a22;font-weight:600;margin-left:6px}.el-rci ul{margin:0;padding-left:18px;font-size:17px;line-height:1.2;font-weight:500}.el-rci p{margin:5px 0 0;font-size:17px;line-height:1.2;font-weight:600;color:#0d3f2b}`;
  const SV = (p, c = '#d8b45a', w = 2.4) => `<svg viewBox="0 0 48 48" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
  const IC = {
    cal: c => SV('<rect x="6" y="9" width="36" height="33" rx="4"/><path d="M6 18h36M15 5v8M33 5v8"/><path d="M13 25h4M22 25h4M31 25h4M13 33h4M22 33h4M31 33h4"/>', c),
    obj: c => SV('<circle cx="22" cy="26" r="16"/><circle cx="22" cy="26" r="10"/><circle cx="22" cy="26" r="4"/><path d="M22 26L40 8M34 8h6v6"/>', c),
    dur: c => SV('<path d="M12 5h24M12 43h24M14 5c0 11 8 13 8 19s-8 8-8 19M34 5c0 11-8 13-8 19s8 8 8 19"/><path d="M18 38c2-3 10-3 12 0"/>', c),
    gota: c => SV('<path d="M24 5C16 16 10 23 10 30a14 14 0 0 0 28 0C38 23 32 16 24 5z"/><path d="M17 31a7 7 0 0 0 6 7"/>', c),
    olla: c => SV('<path d="M8 20h32v14a8 8 0 0 1-8 8H16a8 8 0 0 1-8-8z"/><path d="M4 22h4M40 22h4M14 20v-3a10 3 0 0 1 20 0v3M24 11v3M21 11h6"/>', c),
    hoja: c => SV('<path d="M40 8C20 8 8 18 8 32c0 4 1 7 3 9 16 0 29-12 29-33z"/><path d="M11 41L30 20M19 33h-8M24 28v-9"/>', c),
    vaso: c => SV('<path d="M14 12h20l-3 32H17z"/><path d="M12 12h24M20 4h8v8M16 24h16"/>', c, 2.2),
    nota: c => SV('<rect x="10" y="6" width="28" height="36" rx="3"/><path d="M16 16h16M16 23h16M16 30h10"/>', c),
    supl: c => SV('<rect x="8" y="18" width="32" height="13" rx="6.5" transform="rotate(-35 24 24)"/><path d="M19 17l10 14"/>', c),
  };
  const ICO_NOTA = [[/agua|litro|hidrat/i, 'gota', 'Hidratación'], [/cocci|vapor|hervid|horno|plancha/i, 'olla', 'Métodos de cocción'], [/especia|comino|or[eé]gano|ajo|sazon/i, 'hoja', 'Especias recomendadas'], [/suplement|c[aá]psula|vitamina/i, 'supl', 'Suplementos'], [/./, 'nota', 'Recomendación']];
  function hojaElegante(info, o) {
    const bs = info.bloques.filter(b => b.comidas.length), n = Math.min(3, bs.length || 1);
    const nomC = cm => /post entreno/i.test(cm.nombre) ? 'Después de entrenar' : /pre entreno/i.test(cm.nombre) ? 'Antes de entrenar' : cm.nombre;
    const it = i => i.texto ? esc(i.texto).replace(/\s+ó$/, ' <b class="el-o">ó</b>') : `${esc(cant(i))} de ${esc(nomItem(i))}`;
    const tit = cm => { const m = String(nomC(cm)).match(/^([^()]+?)\s*(\(.+\))\s*$/); return `${cm.num ? `Comida ${cm.num}: ` : ''}${esc(m ? m[1] : nomC(cm))}${m ? `<small>${esc(m[2])}</small>` : ''}`; };
    const col = b => `<div class="el-col"><div class="el-ch2"><b>${esc(b.titulo)}</b>${b.sub ? `<span>(${esc(b.sub)})</span>` : ''}</div>${b.comidas.map((cm, k) => /entreno/i.test(cm.nombre) && !cm.num
        ? `<div class="el-pe">${IC.vaso('#145c3e')}<div><b>${esc(nomC(cm))}:</b><ul style="margin:0;padding-left:17px">${cm.items.map(x => `<li>${it(x)}</li>`).join('')}</ul></div></div>`
        : `<div class="el-cm"><div class="el-ph2">${cm.foto ? fotosComida(cm.foto) : PLATO_LIMPIO}</div><div><h4>${tit(cm)}</h4><ul>${cm.items.map(x => `<li>${it(x)}</li>`).join('')}</ul></div></div>`).join('')}${info.macros ? `<div class="el-mc"><div>Prot:<b>${fmt(b.tot.p, 0)} g</b></div><div>CH:<b>${fmt(b.tot.ch, 0)} g</b></div><div>Grasa:<b>${fmt(b.tot.f, 0)} g</b></div><div>Kcal total:<b>${fmt(b.tot.kcal, 0)}</b></div></div>` : ''}</div>`;
    const notas = info.notas.map(t => { const m = ICO_NOTA.find(([re]) => re.test(t)); return `<div>${IC[m[1]]('#145c3e')}<span><b>${m[2]}:</b>${esc(t.replace(/^[^:]{3,28}:\s*/, ''))}</span></div>`; }).slice(0, 3).join('');
    const lib = info.libre ? info.libre.replace(/\bes\b\s*/i, '').trim() : '';
    const nota = bs.map(b => b.sub && /desde|medio d[ií]a/i.test(b.sub) ? `*${esc(b.titulo.replace(/^./, x => x.toUpperCase()).toLowerCase().replace(/^./, x => x.toUpperCase()))}: ${esc(b.sub.toLowerCase())}.` : '').filter(Boolean).join(' ');
    const ficha = (ic, l, v) => v ? `<div>${IC[ic]()}<span>${l}:<b>${esc(v)}</b></span></div>` : '';
    const torso = o.sexo === 'H' ? 'platos/torso_hombre.png' : 'platos/torso_mujer.png';
    return `<style>${EL_CSS}</style><div class="el-pg">
      <div class="el-hd"><div class="el-t"><h1>PLAN NUTRICIONAL</h1><h2 style="font-size:${(o.cliente || '').length > 15 ? Math.max(38, 56 - ((o.cliente || '').length - 15) * 2.2) : 56}px">${esc(o.cliente || '—')}</h2><div class="el-sw"></div>
        <div class="el-ch">${ficha('cal', 'Inicio', info.inicio)}${ficha('obj', 'Objetivo', info.objetivo)}${ficha('dur', 'Duración', info.duracion)}</div></div>
        <img class="el-ph" src="${torso}" alt="">
        <div class="el-res"><h3>RESUMEN NUTRICIONAL</h3><p>(Macronutrientes por día)</p><table><tr><th>Día</th><th>Proteína</th><th>Carbohidratos</th><th>Grasas</th><th>Energía</th></tr>${bs.map(b => `<tr><td>${esc(b.titulo)}${nota && /desde|medio d[ií]a/i.test(b.sub || '') ? '*' : ''}</td><td>${fmt(b.tot.p, 0)} g</td><td>${fmt(b.tot.ch, 0)} g</td><td>${fmt(b.tot.f, 0)} g</td><td>${fmt(b.tot.kcal, 0)} kcal</td></tr>`).join('')}</table>${nota ? `<small>${nota}</small>` : ''}</div></div>
      <div class="el-body"><div class="el-cols" style="grid-template-columns:${n === 3 ? '1.04fr .93fr 1.03fr' : `repeat(${n},1fr)`}">${bs.map(col).join('')}</div></div>
      ${info.recetas?.length ? `<div class="el-rc"><div class="el-rch">${IC.olla('#e8c05a')}<b>RECETAS</b><span>Cómo preparar lo que va en tu plan</span></div><div class="el-rcg" style="grid-template-columns:repeat(${Math.min(info.recetas.length, 2)},1fr)">${info.recetas.map(r => `<div class="el-rci"><h4>${esc(r.n)}<small>(receta)</small></h4>${r.ings.length ? `<ul>${r.ings.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${r.pasos.map(x => `<p>${esc(x)}</p>`).join('')}</div>`).join('')}</div></div>` : ''}
      ${lib || notas ? `<div class="el-ft">${lib ? `<div class="el-lb">${IC.cal()}<div><b>${esc((lib.match(DIA) || ['Libre'])[0].toUpperCase())}</b><span>${esc(lib.replace(DIA, '').replace(/^[\s:.,-]+/, '').trim().replace(/^./, x => x.toUpperCase()))}</span></div></div>` : ''}${notas ? `<div class="el-nt" ${lib ? '' : 'style="padding-left:14px"'}>${notas}</div>` : ''}</div>` : ''}</div>`;
  }
  const DIA = /^(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bados?|domingos?)/i;

  // ===== 📈 INFORME DE PROGRESO en libro (portada, resumen, tablas, gráficos y fotos cronológicas) =====
  const IP_CSS = `.ip{width:1024px;min-height:1400px;background:#0a2f22;font-family:Manrope,Inter,Arial,sans-serif;color:#13241c;padding-bottom:26px;position:relative}
.ip-hd{position:relative;height:300px;overflow:hidden;background:radial-gradient(ellipse at 40% 40%,#155238 0,#0c3a29 50%,#072519 100%)}
.ip-hd .lb-hero{height:300px}.ip-hd .lb-t{top:150px;font-size:40px}.ip-hd .lb-nm{top:206px;height:64px}
.ip-sec{margin:26px 22px 0;display:flex;align-items:center;gap:14px}.ip-sec b{background:#0d3f2b;border:2px solid #d8b45a;color:#e9c463;font:900 italic 26px Montserrat,Arial;padding:10px 22px;border-radius:12px;white-space:nowrap}.ip-sec span{flex:1;height:3px;background:linear-gradient(90deg,#d8b45a,transparent)}
.ip-card{margin:16px 22px 0;border-radius:18px;background:#fbf9f2;border:2px solid #d8b45a;padding:18px 20px}
.ip-kp{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin:16px 22px 0}
.ip-k{border-radius:18px;background:#fbf9f2;border:2px solid #d8b45a;padding:16px 16px 14px;text-align:center}
.ip-k small{display:block;font:800 15px Manrope,Arial;color:#0d3f2b;letter-spacing:.06em;text-transform:uppercase}
.ip-k .vv{display:flex;justify-content:center;align-items:baseline;gap:10px;margin:10px 0 8px;font:700 22px 'Barlow Condensed',Arial;color:#666}.ip-k .vv b{font:700 40px 'Barlow Condensed',Arial;color:#111}
.ip-k .df{display:inline-block;padding:5px 14px;border-radius:20px;font:800 17px Manrope,Arial;color:#fff}
.ip-ok{background:#2b8a3e}.ip-mal{background:#c0392b}.ip-neu{background:#1c6e8c}
.ip-txt{font:500 20px/1.5 Inter,Arial;color:#1d2b24}.ip-txt li{margin:6px 0}.ip-txt b{color:#0d3f2b}
.ip-tb{margin:16px 22px 0;border-radius:16px;overflow:hidden;border:2px solid #d8b45a;background:#fbf9f2}
.ip-tb table{width:100%;border-collapse:collapse;font:600 19px 'Barlow Condensed',Arial;color:#222}
.ip-tb th{background:#0d3f2b;color:#fff;font:700 19px 'Barlow Condensed',Arial;padding:12px 6px}
.ip-tb td{text-align:center;padding:10px 6px;border-top:1px solid #ddd6c3}.ip-tb tr:nth-child(even) td{background:#efeee7}
.ip-tb td:first-child{text-align:left;padding-left:16px;font-weight:700;color:#0d3f2b}.ip-tb td.cb{font-weight:800}
.ip-gr{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:16px 22px 0}
.ip-g{border-radius:16px;background:#fbf9f2;border:2px solid #d8b45a;padding:12px 14px}.ip-g b{font:800 17px Manrope,Arial;color:#0d3f2b}
.ip-av{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:16px 22px 0}
.ip-ph{border-radius:18px;overflow:hidden;background:#fbf9f2;border:3px solid #d8b45a;position:relative}
.ip-ph img{display:block;width:100%;height:640px;object-fit:contain;background:#111}
.ip-ph p{margin:0;padding:12px;text-align:center;font:800 22px Manrope,Arial;color:#0d3f2b}.ip-ph p small{display:block;font:600 16px Inter,Arial;color:#666;margin-top:2px}
.ip-tag{position:absolute;left:14px;top:14px;padding:6px 16px;border-radius:20px;font:900 italic 20px Montserrat,Arial;color:#0d3f2b;background:#e9c463}
.ip-cr{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:16px 22px 0}
.ip-cr .ip-ph img{height:400px}
.ip-a{min-height:0;padding-bottom:60px}.ip-pie{position:absolute;left:0;right:0;bottom:10px;text-align:center;font:800 13px Manrope,Arial;color:#d8b45a;letter-spacing:.35em}`;
  function ipGraf(serie, unidad) {
    const W = 440, Hh = 190, p = 34, xs = serie.map(s => s[1]), mn = Math.min(...xs), mx = Math.max(...xs), rg = (mx - mn) || 1;
    const X = i => p + (serie.length < 2 ? (W - 2 * p) / 2 : i * (W - 2 * p) / (serie.length - 1)), Y = v => 38 + (Hh - 68) * (1 - (v - mn) / rg);
    const pts = serie.map((s, i) => `${X(i).toFixed(1)},${Y(s[1]).toFixed(1)}`).join(' ');
    return `<svg viewBox="0 0 ${W} ${Hh}" width="100%" height="${Hh}"><polyline points="${pts}" fill="none" stroke="#0d3f2b" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>${serie.map((s, i) => `<circle cx="${X(i)}" cy="${Y(s[1])}" r="6" fill="#d8b45a" stroke="#0d3f2b" stroke-width="2"/>${i === 0 || i === serie.length - 1 || serie.length <= 6 ? `<text x="${X(i)}" y="${Y(s[1]) - 12}" text-anchor="middle" font-family="Barlow Condensed,Arial" font-weight="700" font-size="17" fill="#111">${s[1]}${unidad}</text><text x="${X(i)}" y="${Hh - 6}" text-anchor="middle" font-family="Inter,Arial" font-size="12" fill="#666">${esc(s[0])}</text>` : ''}`).join('')}</svg>`;
  }
  function informeProgreso(o) {
    const cab = t => `<div class="ip-hd"><img class="lb-hero" src="rutina/${o.sexo === 'H' ? 'hero_hombre' : 'hero_mujer'}.png" alt=""><img class="lb-logo" src="rutina/logo.png" alt=""><div class="lb-pt">PERSONAL TRAINER / PREPARADOR FÍSICO</div><div class="lb-cel">📱 Cel. ${esc(o.cel || '62275500')}</div><div class="lb-t">${t}</div><div class="lb-nm" style="font-size:${Math.max(24, 38 - Math.max(0, (o.cliente || '').length - 16) * 1.6)}px">${esc(o.cliente || '')}</div></div>`;
    const sec = t => `<div class="ip-sec"><b>${t}</b><span></span></div>`, pie = n => `<div class="ip-pie">PÁGINA ${n} • CONSTANCIA • DISCIPLINA • RESULTADOS</div>`;
    const pags = [];
    // 1) portada + resumen
    const kp = o.claves.map(k => `<div class="ip-k"><small>${esc(k.l)}</small><div class="vv">${k.a}<span>→</span><b>${k.b}</b></div>${k.d ? `<span class="df ip-${k.t}">${esc(k.d)}</span>` : ''}</div>`).join('');
    pags.push(`<div class="ip">${cab(o.titulo || 'INFORME DE PROGRESO')}
      <div class="lb-info" style="position:relative;left:auto;right:auto;top:auto;margin:16px 22px 0"><div>${lbIco('obj')}<p style="margin:0"><b>OBJETIVO</b><span>${esc(o.objetivo || '—')}</span></p></div><div>${lbIco('cal')}<p style="margin:0"><b>INICIO</b><span>${esc(o.inicio)}</span></p></div><div>${lbIco('fin')}<p style="margin:0"><b>ÚLTIMA</b><span>${esc(o.fin)}</span></p></div><div>${lbIco('cal')}<p style="margin:0"><b>TIEMPO</b><span>${esc(o.tiempo)}</span></p></div><div>${lbIco('obj')}<p style="margin:0"><b>EVALUACIONES</b><span>${o.n}</span></p></div></div>
      ${sec('TU AVANCE EN NÚMEROS')}<div class="ip-kp">${kp}</div>
      ${sec('LO QUE LOGRASTE')}<div class="ip-card ip-txt"><ul style="margin:0;padding-left:26px">${o.logros.map(x => `<li>${x}</li>`).join('')}</ul></div>
      <div class="ip-card ip-txt" style="font-size:17px;background:#f6efd9"><b>¿Cómo leer este informe?</b> Las etiquetas <span class="df ip-ok" style="padding:2px 10px;border-radius:12px;color:#fff;font-weight:800">verdes</span> son avances hacia tu objetivo, las <span style="padding:2px 10px;border-radius:12px;color:#fff;font-weight:800;background:#1c6e8c">azules</span> son cambios normales del proceso y las <span style="padding:2px 10px;border-radius:12px;color:#fff;font-weight:800;background:#c0392b">rojas</span> son puntos a mejorar juntos.</div>
      ${pie(1)}</div>`);
    let np = 2;
    // 1b) análisis escrito para la clienta (informe anual / completo)
    if (o.analisis?.length) pags.push(`<div class="ip">${cab('CÓMO TE FUE')}${sec('ANÁLISIS DE TU PROCESO')}<div class="ip-card ip-txt" style="font-size:21px;line-height:1.55">${o.analisis.map(x => `<p style="margin:0 0 14px">${x}</p>`).join('')}</div>${pie(np++)}</div>`);
    // 2) tabla (de 6 en 6 fechas si son muchas) + gráficos
    const grs = o.graficos.map(g => `<div class="ip-g"><b>${esc(g.l)}</b>${ipGraf(g.s, g.u)}</div>`).join('');
    const tablaDe = (i0, i1) => `<div class="ip-tb"><table><tr><th style="text-align:left;padding-left:16px">Medida</th>${o.fechas.slice(i0, i1).map(f => `<th>${esc(f)}</th>`).join('')}<th>Cambio${o.fechas.length > 6 ? ' total' : ''}</th></tr>${o.tabla.map(r => `<tr><td>${esc(r.l)}</td>${r.v.slice(i0, i1).map(v => `<td>${v}</td>`).join('')}<td class="cb" style="color:${r.t === 'ok' ? '#2b8a3e' : r.t === 'mal' ? '#c0392b' : '#1c6e8c'}">${esc(r.d || '—')}</td></tr>`).join('')}</table></div>`;
    if (o.fechas.length <= 6) pags.push(`<div class="ip">${cab('TUS MEDIDAS')}${sec('EVALUACIONES')}${tablaDe(0, 6)}${grs ? sec('CÓMO FUE TU CAMBIO') + `<div class="ip-gr">${grs}</div>` : ''}${pie(np++)}</div>`);
    else {
      const tot = Math.ceil(o.fechas.length / 6);
      for (let i = 0, k = 1; i < o.fechas.length; i += 6, k++) pags.push(`<div class="ip">${cab('TUS MEDIDAS')}${sec(`EVALUACIONES ${k} DE ${tot}`)}${tablaDe(i, i + 6)}${k === tot && grs ? sec('CÓMO FUE TU CAMBIO') + `<div class="ip-gr">${grs}</div>` : ''}${pie(np++)}</div>`);
    }
    // 3) antes / ahora por pose
    for (let i = 0; i < o.antesAhora.length; i += 1) {
      const a = o.antesAhora[i];
      pags.push(`<div class="ip">${cab('ANTES Y AHORA')}${sec(esc(a.pose.toUpperCase()))}<div class="ip-av"><div class="ip-ph"><span class="ip-tag">ANTES</span><img src="${a.antes.src}" alt=""><p>${esc(a.antes.f)}</p></div><div class="ip-ph"><span class="ip-tag" style="background:#2b8a3e;color:#fff">AHORA</span><img src="${a.ahora.src}" alt=""><p>${esc(a.ahora.f)}<small>${esc(a.dif || '')}</small></p></div></div>${pie(np++)}</div>`);
    }
    // 4) evolución cronológica (6 por página)
    for (let i = 0; i < o.crono.length; i += 6) {
      const g = o.crono.slice(i, i + 6).map(x => `<div class="ip-ph"><img src="${x.src}" alt=""><p>${esc(x.f)}<small>${esc(x.det || '')}</small></p></div>`).join('');
      pags.push(`<div class="ip">${cab('TU EVOLUCIÓN EN FOTOS')}${sec('DE LA PRIMERA A LA ÚLTIMA')}<div class="ip-cr">${g}</div>${pie(np++)}</div>`);
    }
    // 5) cierre
    pags[pags.length - 1] = pags[pags.length - 1].replace(/<div class="ip-pie">/, `<div class="ip-card ip-txt" style="text-align:center;font-size:21px;margin-top:22px">💪 <b>${esc(o.mensaje)}</b><br><span style="font-size:16px;color:#555">Sigamos con el plan. Cualquier duda, escríbeme al ${esc(o.cel || '62275500')}.</span>${o.frase ? `<div style="margin-top:12px;font:800 italic 22px Montserrat,Arial;color:#0d3f2b">«${esc(o.frase)}»</div>` : ''}</div><div class="ip-pie">`);
    return pags.map(h => `<style>${LB_CSS}${IP_CSS}</style>${h}`);
  }
  // ===== 📋 REGISTRO: sus últimas evaluaciones en una sola página =====
  function registroEvals(o) {
    const cab = `<div class="ip-hd"><img class="lb-hero" src="rutina/${o.sexo === 'H' ? 'hero_hombre' : 'hero_mujer'}.png" alt=""><img class="lb-logo" src="rutina/logo.png" alt=""><div class="lb-pt">PERSONAL TRAINER / PREPARADOR FÍSICO</div><div class="lb-cel">📱 Cel. ${esc(o.cel || '62275500')}</div><div class="lb-t">REGISTRO DE EVALUACIONES</div><div class="lb-nm" style="font-size:${Math.max(24, 38 - Math.max(0, (o.cliente || '').length - 16) * 1.6)}px">${esc(o.cliente || '')}</div></div>`;
    const sec = t => `<div class="ip-sec"><b>${t}</b><span></span></div>`;
    const th = o.fechas.map(f => `<th>${esc(f)}</th>`).join('');
    const filas = o.tabla.map(r => `<tr><td>${esc(r.l)}</td>${r.v.map(v => `<td>${v}</td>`).join('')}<td class="cb" style="color:${r.t === 'ok' ? '#2b8a3e' : r.t === 'mal' ? '#c0392b' : '#1c6e8c'}">${esc(r.d || '—')}${r.t === 'ok' ? ' ✓' : ''}</td></tr>`).join('');
    const grs = o.graficos.slice(0, 4).map(g => `<div class="ip-g"><b>${esc(g.l)}</b>${ipGraf(g.s, g.u)}</div>`).join('');
    const ok = o.tabla.filter(r => r.t === 'ok').length, mal = o.tabla.filter(r => r.t === 'mal').length;
    return [`<style>${LB_CSS}${IP_CSS}</style><div class="ip ip-a">${cab}
      <div class="lb-info" style="position:relative;left:auto;right:auto;top:auto;margin:16px 22px 0"><div>${lbIco('cal')}<p style="margin:0"><b>DESDE</b><span>${esc(o.inicio)}</span></p></div><div>${lbIco('fin')}<p style="margin:0"><b>HASTA</b><span>${esc(o.fin)}</span></p></div><div>${lbIco('cal')}<p style="margin:0"><b>TIEMPO</b><span>${esc(o.tiempo)}</span></p></div><div>${lbIco('obj')}<p style="margin:0"><b>EVALUACIONES</b><span>${o.n}</span></p></div></div>
      ${sec(o.titSec || `TUS ÚLTIMAS ${o.n} EVALUACIONES`)}<div class="ip-tb"><table><tr><th style="text-align:left;padding-left:16px">Medida</th>${th}<th>Cambio</th></tr>${filas}</table></div>
      ${o.soloTabla ? '<div class="ip-card ip-txt" style="text-align:center;font-size:17px">Sigue en la página siguiente ➜</div>' : `
      <div class="ip-card ip-txt" style="font-size:19px"><b>${ok ? `✅ Mejoraste en ${ok} medida${ok > 1 ? 's' : ''}` : '✅ Mantuviste tus medidas'}</b>${mal ? ` · <span style="color:#c0392b;font-weight:800">${mal} por mejorar</span>` : ''}<ul style="margin:8px 0 0;padding-left:26px">${o.logros.slice(0, 3).map(x => `<li>${x}</li>`).join('')}</ul></div>
      ${grs ? sec('CÓMO VA TU CAMBIO') + `<div class="ip-gr">${grs}</div>` : ''}
      <div class="ip-card ip-txt" style="text-align:center;font-size:16px;background:#f6efd9"><span style="color:#2b8a3e;font-weight:800">Verde</span>: avance hacia tu objetivo · <span style="color:#1c6e8c;font-weight:800">Azul</span>: cambio normal · <span style="color:#c0392b;font-weight:800">Rojo</span>: lo mejoramos juntos${o.frase ? `<div style="margin-top:10px;font:800 italic 22px Montserrat,Arial;color:#0d3f2b">«${esc(o.frase)}»</div>` : ''}</div>
`}
      <div class="ip-pie">CONSTANCIA • DISCIPLINA • RESULTADOS</div></div>`];
  }

  // ===== 🏆 INFORME DE ATLETA PRO =====
  function informeAtleta(o) {
    const cab = t => `<div class="ip-hd"><img class="lb-hero" src="rutina/${o.sexo === 'H' ? 'hero_hombre' : 'hero_mujer'}.png" alt=""><img class="lb-logo" src="rutina/logo.png" alt=""><div class="lb-pt">PERSONAL TRAINER / PREPARADOR FÍSICO</div><div class="lb-cel">📱 Cel. ${esc(o.cel)}</div><div class="lb-t">${t}</div><div class="lb-nm" style="font-size:${Math.max(24, 38 - Math.max(0, (o.cliente || '').length - 16) * 1.6)}px">${esc(o.cliente || '')}</div></div>`;
    const sec = t => `<div class="ip-sec"><b>${t}</b><span></span></div>`; let np = 1; const pie = () => `<div class="ip-pie">PÁGINA ${np++} • ATLETA PRO • DISCIPLINA • RESULTADOS</div>`;
    const pags = [];
    const kp = o.kpi.map(([l, v]) => `<div class="ip-k"><small>${esc(l)}</small><div class="vv"><b>${esc(String(v))}</b></div></div>`).join('');
    const lect = [...o.lectura, ...(o.ia ? o.ia.split('\n').filter(x => x.trim()) : [])].slice(0, 14);
    pags.push(`<div class="ip ip-a">${cab('INFORME DE ATLETA PRO')}
      <div class="lb-info" style="position:relative;left:auto;right:auto;top:auto;margin:16px 22px 0"><div>${lbIco('obj')}<p style="margin:0"><b>ETAPA</b><span>${esc(o.etapa)}</span></p></div><div>${lbIco('fin')}<p style="margin:0"><b>COMPETENCIA</b><span>${esc(o.comp)}</span></p></div><div>${lbIco('cal')}<p style="margin:0"><b>FALTAN</b><span>${esc(o.faltan)}</span></p></div><div>${lbIco('cal')}<p style="margin:0"><b>CALORÍAS</b><span>${esc(o.kcal)}</span></p></div></div>
      ${sec(esc(o.periodo.toUpperCase()))}<div class="ip-kp" style="grid-template-columns:repeat(4,1fr)">${kp}</div>
      ${sec('ANÁLISIS DEL ENTRENADOR')}<div class="ip-card ip-txt" style="font-size:18px"><ul style="margin:0;padding-left:24px">${lect.map(x => `<li>${esc(x.replace(/^[-•*]\s*/, ''))}</li>`).join('')}</ul></div>${pie()}</div>`);
    const filas = o.ejs.map(x => `<tr><td>${esc(x.n)}</td><td>${x.kg} kg</td><td>${x.e1 ? x.e1 + ' kg' : '—'}</td><td class="cb" style="color:${x.cam !== '—' ? '#2b8a3e' : '#555'}">${esc(x.cam)}</td></tr>`).join('');
    const grs = o.ejs.filter(x => x.serie.length > 1).slice(0, 4).map(x => `<div class="ip-g"><b>${esc(x.n)} · fuerza estimada (kg)</b>${ipGraf(x.serie, '')}</div>`).join('');
    pags.push(`<div class="ip ip-a">${cab('FUERZA Y RÉCORDS')}${sec('SUS EJERCICIOS')}<div class="ip-tb"><table><tr><th style="text-align:left;padding-left:16px">Ejercicio</th><th>Máx. peso</th><th>Fuerza máx. estimada</th><th>Progreso</th></tr>${filas || '<tr><td colspan="4">Sin sesiones registradas</td></tr>'}</table></div>${grs ? sec('CÓMO PROGRESA') + `<div class="ip-gr">${grs}</div>` : ''}${sec('SUPERCOMPENSACIÓN')}<div class="ip-card" style="padding:14px">${o.graf}</div><div class="ip-card ip-txt" style="font-size:17px"><b>¿Qué es la supercompensación?</b> Después de entrenar fuerte y descansar bien, el cuerpo se recupera por encima de su nivel anterior. Las barras verdes son la exigencia de cada periodo, la línea dorada su fuerza y la roja punteada las calorías de su dieta. Cuando la fuerza sube después de una semana más liviana, la descarga funcionó.</div>${pie()}</div>`);
    for (let i = 0; i < o.fotos.length; i += 4) { const g = o.fotos.slice(i, i + 4).map(x => `<div class="ip-ph"><img src="${x.src}" alt="" style="height:560px"><p>${esc(x.f)}</p></div>`).join(''); pags.push(`<div class="ip">${cab('SU FÍSICO')}${sec('MEJORES FOTOS DEL PERIODO')}<div class="ip-av">${g}</div>${pie()}</div>`); }
    return pags.map(h => `<style>${LB_CSS}${IP_CSS}</style>${h}`);
  }

  // ===== 🩺 INFORME DE SALUD =====
  const IS_CSS = `.is-sis{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:16px 22px 0}.is-s{border-radius:16px;background:#fbf9f2;border:2px solid #d8b45a;padding:12px 14px;position:relative;padding-left:52px;min-height:74px}.is-s:before{content:'';position:absolute;left:14px;top:16px;width:26px;height:26px;border-radius:50%;box-shadow:0 0 0 4px rgba(0,0,0,.06)}.is-s.s-v:before{background:#2b8a3e}.is-s.s-a:before{background:#e8a33d}.is-s.s-r:before{background:#c0392b}.is-s b{display:block;font:800 18px Manrope,Arial;color:#0d3f2b}.is-s small{display:block;font:600 14px Inter,Arial;color:#555;margin-top:3px;line-height:1.3}
.is-tb td .dt{display:inline-block;width:16px;height:16px;border-radius:50%}.is-tb .t-v .dt{background:#2b8a3e}.is-tb .t-a .dt{background:#e8a33d}.is-tb .t-r .dt{background:#c0392b}.is-tb tr.t-r td{background:#fdecea!important}.is-tb tr.t-a td{background:#fff6e0!important}.is-tb tr.grp td{background:#d8b45a!important;color:#0d3f2b;font:800 17px Manrope,Arial;text-align:left;padding:8px 16px}
.is-cr{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:16px 22px 0}.is-cr div{background:#fbf9f2;border:2px solid #d8b45a;border-radius:14px;padding:10px 14px}.is-cr small{display:block;font:800 14px Manrope,Arial;color:#0d3f2b}.is-cr b{font:700 22px 'Barlow Condensed',Arial;color:#111}
.is-rc{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:16px 22px 0}.is-r{border-radius:18px;background:#fbf9f2;border:2px solid #d8b45a;overflow:hidden}.is-r h4{margin:0;padding:12px 16px;background:#0d3f2b;color:#e9c463;font:900 italic 22px Montserrat,Arial}.is-r ul{margin:10px 0 12px;padding-left:34px;font:500 17px/1.45 Inter,Arial;color:#1d2b24}.is-r li{margin:5px 0}.is-r.med h4{background:#8e2b20;color:#fff}
.is-pr{margin:16px 22px 0;border-radius:16px;background:#1d1d1d;color:#f3d98a;padding:12px 16px;font:600 16px Inter,Arial}.is-pr b{color:#fff}.is-pr span{display:inline-block;margin:4px 6px 0 0;background:#333;border:1px solid #d8b45a;border-radius:12px;padding:3px 10px;color:#fff;font-size:14px}
.is-disc{margin:16px 22px 0;font:600 13px Inter,Arial;color:#cfe3d8;text-align:center;line-height:1.4}`;
  function informeSalud(o) {
    const cab = t => `<div class="ip-hd"><img class="lb-hero" src="rutina/${o.sexo === 'H' ? 'hero_hombre' : 'hero_mujer'}.png" alt=""><img class="lb-logo" src="rutina/logo.png" alt=""><div class="lb-pt">PERSONAL TRAINER / PREPARADOR FÍSICO</div><div class="lb-cel">📱 Cel. ${esc(o.cel)}</div><div class="lb-t">${t}</div><div class="lb-nm" style="font-size:${Math.max(24, 38 - Math.max(0, (o.cliente || '').length - 16) * 1.6)}px">${esc(o.cliente || '')}</div></div>`;
    const sec = t => `<div class="ip-sec"><b>${t}</b><span></span></div>`; let np = 1; const pie = () => `<div class="ip-pie">PÁGINA ${np++} • SALUD • RENDIMIENTO • CONSTANCIA</div>`;
    const P = (h, alto) => `<div class="ip${alto ? '' : ' ip-a'}">${h}${pie()}</div>`, pags = [];
    // 1) portada + semáforo + resumen
    pags.push(P(`${cab('INFORME DE SALUD')}
      <div class="lb-info" style="position:relative;left:auto;right:auto;top:auto;margin:16px 22px 0"><div>${lbIco('cal')}<p style="margin:0"><b>ANÁLISIS</b><span>${esc(o.fecha)}</span></p></div><div>${lbIco('obj')}<p style="margin:0"><b>EDAD</b><span>${esc(o.edad)}</span></p></div><div>${lbIco('fin')}<p style="margin:0"><b>ETAPA</b><span>${esc(o.etapa)}</span></p></div><div>${lbIco('cal')}<p style="margin:0"><b>DIETA</b><span>${esc(o.kcal)}</span></p></div></div>
      ${sec('TU SALUD DE UN VISTAZO')}<div class="is-sis">${o.sistemas.map(s => `<div class="is-s s-${s.t}"><b>${s.n}</b><small>${esc(s.txt)}</small></div>`).join('')}</div>
      ${sec('RESUMEN')}<div class="ip-card ip-txt" style="font-size:18px"><ul style="margin:0;padding-left:24px">${o.resumen.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
      ${o.coach && (o.protocolo.length || o.notaProt) ? `<div class="is-pr">🔒 <b>Solo para el coach · lo que considera este análisis:</b><br>${o.protocolo.map(p => `<span>${esc(p)}</span>`).join('')}${o.notaProt ? `<div style="margin-top:6px;color:#ddd">${esc(o.notaProt)}</div>` : ''}</div>` : ''}
      <div class="ip-card ip-txt" style="font-size:15px;background:#f6efd9"><b>¿Cómo leer este informe?</b> <span style="color:#2b8a3e;font-weight:800">● Verde</span> en orden · <span style="color:#b07400;font-weight:800">● Amarillo</span> para vigilar · <span style="color:#c0392b;font-weight:800">● Rojo</span> conversar con el médico. Se interpreta con criterio de atleta: entrenar fuerte sube algunos valores (CK, AST, creatinina) y eso es normal.</div>`));
    // 2) resultados por sistema (paginado)
    const filas = []; for (const g of o.tabla) { filas.push(`<tr class="grp"><td colspan="5">${g.n}</td></tr>`); for (const f of g.filas) filas.push(`<tr class="t-${f.t}"><td>${esc(f.n)}</td><td><b>${f.v}</b> <small>${esc(f.u)}</small></td><td>${esc(f.ref)}</td><td>${f.ant != null ? f.ant + (f.ant !== f.v ? (f.v > f.ant ? ' ↑' : ' ↓') : '') : '—'}</td><td><span class="dt"></span></td></tr>`); }
    const cortes = []; for (let i = 0; i < filas.length;) { let j = Math.min(filas.length, i + 26); if (j < filas.length && filas[j - 1].includes('class="grp"')) j--; cortes.push([i, j]); i = j; }
    for (const [i, j] of cortes) pags.push(P(`${cab('TUS RESULTADOS')}${sec(i ? 'RESULTADOS (CONTINUACIÓN)' : 'RESULTADOS POR SISTEMA')}<div class="ip-tb is-tb"><table><tr><th style="text-align:left;padding-left:16px">Examen</th><th>Resultado</th><th>Rango normal</th><th>Anterior</th><th></th></tr>${filas.slice(i, j).join('')}</table></div>`));
    // 3) evolución + cruce + cómo lo veo
    pags.push(P(`${cab('TU SALUD Y TU ENTRENAMIENTO')}${sec('CRUCE CON TU DIETA Y ENTRENAMIENTO')}<div class="is-cr">${o.cruce.map(([l, v]) => `<div><small>${l}</small><b>${esc(v)}</b></div>`).join('')}</div>
      ${o.graficos.length ? sec('CÓMO CAMBIARON TUS VALORES') + `<div class="ip-gr">${o.graficos.map(g => `<div class="ip-g"><b>${esc(g.l)}</b>${ipGraf(g.s, '')}</div>`).join('')}</div>` : ''}
      ${o.como ? sec('CÓMO LO VEO') + `<div class="ip-card ip-txt" style="font-size:18px">${esc(o.como).replace(/\n/g, '<br>')}</div>` : ''}`));
    // 4) recomendaciones
    const caja = (t, l, cl) => l.length ? `<div class="is-r ${cl || ''}"><h4>${t}</h4><ul>${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '';
    pags.push(P(`${cab('RECOMENDACIONES')}${sec('QUÉ HACER AHORA')}<div class="is-rc">${caja('🍽 Alimentación', o.recs.al)}${caja('💧 Hidratación', o.recs.hi)}${caja('🏋 Entreno y descanso', o.recs.en)}${caja('🩺 Para el médico', o.recs.med, 'med')}</div>
      ${o.prox ? `<div class="ip-card ip-txt" style="text-align:center;font-size:20px">🗓 <b>Próximo análisis recomendado: ${esc(o.prox)}</b></div>` : ''}
      <div class="is-disc">Este informe orienta sobre tu salud y tu plan de entrenamiento y alimentación. No reemplaza la consulta médica ni es un diagnóstico.</div>`));
    return pags.map(h => `<style>${LB_CSS}${IP_CSS}${IS_CSS}</style>${h}`);
  }

  // ===== 🌟 INFORME GENERAL =====
  const IG_CSS = `.ig-hero{margin:16px 22px 0;border-radius:20px;background:linear-gradient(135deg,#d8b45a,#f3d98a);padding:18px 22px;color:#0d3f2b;font:900 italic 30px/1.2 Montserrat,Arial;text-align:center;box-shadow:0 6px 18px rgba(0,0,0,.25)}
.ig-evo{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:14px 22px 0}.ig-evo div{background:#0d3f2b;border:2px solid #d8b45a;border-radius:14px;padding:10px;text-align:center;color:#fff}.ig-evo small{display:block;font:800 14px Manrope,Arial;color:#f3d98a}.ig-evo b{font:700 24px 'Barlow Condensed',Arial}
.ig-ok{margin:16px 22px 0;display:grid;grid-template-columns:1fr 1fr;gap:10px}.ig-ok div{background:#e8f5ec;border:2px solid #2b8a3e;border-radius:14px;padding:10px 14px;font:700 17px/1.35 Inter,Arial;color:#164d26}
.ig-cu{margin:12px 22px 0;border-radius:18px;background:#fbf9f2;border:2px solid #d8b45a;overflow:hidden}.ig-cu h4{margin:0;padding:10px 16px;background:#e8a33d;color:#fff;font:900 italic 22px Montserrat,Arial}.ig-cu .f{display:grid;grid-template-columns:150px 1fr;border-top:1px solid #eadfbe}.ig-cu .f span{background:#f3ead0;padding:9px 12px;font:800 15px Manrope,Arial;color:#0d3f2b}.ig-cu .f p{margin:0;padding:9px 14px;font:500 17px/1.4 Inter,Arial;color:#1d2b24}
.ig-pl{margin:16px 22px 0;display:grid;grid-template-columns:repeat(2,1fr);gap:12px}.ig-w{border-radius:18px;border:2px solid #d8b45a;background:#fbf9f2;overflow:hidden}.ig-w h4{margin:0;padding:10px 14px;background:#0d3f2b;color:#e9c463;font:900 italic 20px Montserrat,Arial}.ig-w h4 small{display:block;font:700 14px Inter,Arial;color:#fff;font-style:normal;margin-top:2px}.ig-w ul{margin:8px 0 10px;padding-left:30px;font:500 16px/1.4 Inter,Arial}
.ig-al{margin:16px 22px 0;border-radius:18px;background:#fdecea;border:2px solid #c0392b;padding:12px 16px}.ig-al b{font:900 italic 20px Montserrat,Arial;color:#8e2b20}.ig-al ul{margin:6px 0 0;padding-left:26px;font:600 16px/1.4 Inter,Arial;color:#5a1c14}
.ig-fin{margin:18px 22px 0;text-align:center;font:900 italic 26px Montserrat,Arial;color:#e9c463}
.ip.ig-pg{min-height:1448px}.ig-gl{margin:16px 22px 0;display:grid;grid-template-columns:1fr 1fr;gap:12px}.ig-gl div{background:#fbf9f2;border:2px solid #d8b45a;border-radius:14px;padding:10px 14px}.ig-gl b{font:900 italic 20px Montserrat,Arial;color:#0d3f2b}.ig-gl p{margin:4px 0 0;font:500 16px/1.4 Inter,Arial;color:#1d2b24}`;
  function informeGeneral(o) {
    const cab = t => `<div class="ip-hd"><img class="lb-hero" src="rutina/${o.sexo === 'H' ? 'hero_hombre' : 'hero_mujer'}.png" alt=""><img class="lb-logo" src="rutina/logo.png" alt=""><div class="lb-pt">PERSONAL TRAINER / PREPARADOR FÍSICO</div><div class="lb-cel">📱 Cel. ${esc(o.cel)}</div><div class="lb-t">${t}</div><div class="lb-nm" style="font-size:${Math.max(24, 38 - Math.max(0, (o.cliente || '').length - 16) * 1.6)}px">${esc(o.cliente || '')}</div></div>`;
    const sec = t => `<div class="ip-sec"><b>${t}</b><span></span></div>`; let np = 1; const pie = () => `<div class="ip-pie">PÁGINA ${np++} • TU EQUIPO • TU SALUD • TU MEJOR VERSIÓN</div>`;
    const P = h => `<div class="ip ip-a ig-pg">${h}${pie()}</div>`, pags = [], lis = l => `<ul>${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`, full = o.coach || o.completo;
    // 1) portada
    pags.push(P(`${cab(o.coach ? 'INFORME COACH' : 'TU INFORME')}
      <div class="lb-info" style="position:relative;left:auto;right:auto;top:auto;margin:16px 22px 0">${o.info.map(([l, v], i) => `<div>${lbIco(['obj', 'fin', 'cal', 'cal'][i])}<p style="margin:0"><b>${l}</b><span>${esc(v)}</span></p></div>`).join('')}</div>
      ${o.titular ? `<div class="ig-hero">${esc(o.titular)}</div>` : ''}
      ${sec('CÓMO ESTÁS HOY')}<div class="ip-card ip-txt" style="font-size:19px">${esc(o.estado).replace(/\n/g, '<br>')}</div>
      ${o.evo.length ? `<div class="ig-evo" style="grid-template-columns:repeat(${o.evo.length},1fr)">${o.evo.map(([l, v]) => `<div><small>${l}</small><b>${esc(v)}</b></div>`).join('')}</div>` : ''}
      ${o.fortalezas.length ? sec('LO QUE ESTÁ MUY BIEN') + `<div class="ig-ok">${o.fortalezas.slice(0, full ? 8 : 4).map(x => `<div>✅ ${esc(x)}</div>`).join('')}</div>` : ''}
      ${o.sistemas.length ? `<div class="is-sis" style="grid-template-columns:repeat(3,1fr)">${o.sistemas.map(s => `<div class="is-s s-${s.t}"><b>${s.n}</b><small>${esc(s.t === 'v' ? 'En orden' : s.t === 'a' ? 'A cuidar' : 'Ver con el médico')}</small></div>`).join('')}</div>` : ''}`));
    if (o.coach) {
      if (o.detalle || o.notaProt) pags.push(P(`${cab('LECTURA TÉCNICA')}${o.detalle ? sec('LO QUE VEO, AL DETALLE') + `<div class="ip-card ip-txt" style="font-size:17px">${esc(o.detalle).replace(/\n/g, '<br>')}</div>` : ''}${o.notaProt || o.productos.length ? `<div class="is-pr">🔒 <b>Protocolo considerado:</b><br>${o.productos.map(p => `<span>${esc(p)}</span>`).join('')}${o.notaProt ? `<div style="margin-top:6px;color:#ddd">${esc(o.notaProt)}</div>` : ''}</div>` : ''}`));
      const fl = []; for (const g of o.tabla) { fl.push(`<tr class="grp"><td colspan="5">${g.n}</td></tr>`); for (const f of g.filas) { fl.push(`<tr class="t-${f.t}"><td>${esc(f.n)}</td><td><b>${f.v}</b> <small>${esc(f.u)}</small></td><td>${esc(f.ref)}</td><td>${f.ant != null ? f.ant + (f.ant !== f.v ? (f.v > f.ant ? ' ↑' : ' ↓') : '') : '—'}</td><td><span class="dt"></span></td></tr>`); if (f.nota) fl.push(`<tr class="t-${f.t}"><td colspan="5" style="text-align:left;font:500 14px Inter,Arial;padding-left:24px">↳ ${esc(f.nota)}</td></tr>`); } }
      const cortes = []; for (let i = 0; i < fl.length;) { let j = Math.min(fl.length, i + 24); if (j < fl.length && fl[j - 1].includes('class="grp"')) j--; cortes.push([i, j]); i = j; }
      for (const [i, j] of cortes) pags.push(P(`${cab('TODOS LOS VALORES')}${sec(i ? 'CONTINUACIÓN' : 'ANÁLISIS COMPLETO CON NOTAS')}<div class="ip-tb is-tb"><table><tr><th style="text-align:left;padding-left:16px">Examen</th><th>Resultado</th><th>Rango</th><th>Anterior</th><th></th></tr>${fl.slice(i, j).join('')}</table></div>`));
      if (o.vigilancia.length) pags.push(P(`${cab('MAPA DE VIGILANCIA')}${sec('QUÉ CONTROLAR Y CADA CUÁNTO')}<div class="ip-tb"><table><tr><th style="text-align:left;padding-left:16px">Qué vigilar</th><th>Por qué</th><th>Cada cuánto</th></tr>${o.vigilancia.map(v => `<tr><td>${esc(v.que)}</td><td style="text-align:left">${esc(v.por_que)}</td><td>${esc(v.cada)}</td></tr>`).join('')}</table></div>`));
    }
    if (!o.coach && o.tablaAtl?.length) {
      const fl = []; for (const g of o.tablaAtl) { fl.push(`<tr class="grp"><td colspan="4">${g.n}</td></tr>`); for (const f of g.filas) { fl.push(`<tr class="t-${f.t}"><td>${esc(f.n)}</td><td><b>${f.v}</b> <small>${esc(f.u)}</small></td><td>${esc(f.ref)}</td><td><span class="dt"></span></td></tr>`); const ex = [f.sig, f.suyo].filter(Boolean).join(' '); if (ex) fl.push(`<tr class="t-${f.t}"><td colspan="4" style="text-align:left;font:500 15px/1.4 Inter,Arial;padding:6px 16px 10px 24px">💬 ${esc(ex)}</td></tr>`); } }
      const cortes = []; for (let i = 0; i < fl.length;) { let j = Math.min(fl.length, i + 22); if (j < fl.length && fl[j - 1].includes('class="grp"')) j--; cortes.push([i, j]); i = j; }
      for (const [i, j] of cortes) pags.push(P(`${cab('TUS VALORES')}${sec(i ? 'CONTINUACIÓN' : 'CADA VALOR, EXPLICADO')}<div class="ip-tb is-tb"><table><tr><th style="text-align:left;padding-left:16px">Examen</th><th>Tu resultado</th><th>Rango normal</th><th></th></tr>${fl.slice(i, j).join('')}</table></div>${i ? '' : '<div class="ip-card ip-txt" style="font-size:15px;background:#f6efd9"><span style="color:#2b8a3e;font-weight:800">● Verde</span> en orden · <span style="color:#b07400;font-weight:800">● Amarillo</span> lo vamos a cuidar · <span style="color:#c0392b;font-weight:800">● Rojo</span> lo vemos con el médico.</div>'}`));
    }
    // 2) lo que vamos a cuidar
    const cu = full ? o.cuidar : o.cuidar.slice(0, 3).map(x => ({ ...x, por_que: '' }));
    if (cu.length) for (let i = 0; i < cu.length; i += 3) pags.push(P(`${cab('LO QUE VAMOS A CUIDAR')}${sec(i ? 'CONTINUACIÓN' : o.coach ? 'CADA PUNTO, CON SU CAUSA' : 'CADA PUNTO, EXPLICADO PARA TI')}${cu.slice(i, i + 3).map(x => `<div class="ig-cu"><h4>🛡 ${esc(x.tema)}</h4>${x.que_pasa ? `<div class="f"><span>📌 Qué pasa</span><p>${esc(x.que_pasa)}</p></div>` : ''}${x.por_que ? `<div class="f"><span>🔎 Por qué</span><p>${esc(x.por_que)}</p></div>` : ''}${x.que_hacer ? `<div class="f"><span>👉 Qué hacemos</span><p>${esc(x.que_hacer)}</p></div>` : ''}</div>`).join('')}`));
    // 3) recomendaciones
    pags.push(P(`${cab('TUS RECOMENDACIONES')}${sec(o.coach ? 'PLAN DE CUIDADO COMPLETO' : 'TU PLAN DE CUIDADO')}<div class="is-rc">${(full ? o.recs : o.recs.filter(x => !/Suplementos/.test(x[0])).map(([t, l]) => [t, l.slice(0, 3)])).map(([t, l]) => `<div class="is-r"><h4>${t}</h4>${lis(l)}</div>`).join('')}${o.consejos.length ? `<div class="is-r"><h4>⭐ Tus 5 claves</h4>${lis(o.consejos)}</div>` : ''}</div>`));
    // 4) plan de 4 semanas + controles + alertas
    pags.push(P(`${cab('TU PLAN DE 4 SEMANAS')}${o.plan.length ? sec('PASO A PASO') + `<div class="ig-pl">${o.plan.map(w => `<div class="ig-w"><h4>${esc(w.semana)}<small>${esc(w.foco)}</small></h4>${lis(full ? w.acciones : w.acciones.slice(0, 2))}</div>`).join('')}</div>` : ''}
      ${full && o.controles.length ? sec('CONTROLES') + `<div class="is-rc" style="grid-template-columns:1fr"><div class="is-r med"><h4>🩺 ${o.coach ? 'Para conversar con el médico' : 'Tus próximos controles'}</h4>${lis(o.controles)}</div></div>` : ''}
      ${full && o.alertas.length ? `<div class="ig-al"><b>🚨 Avísame de inmediato si aparece:</b>${lis(o.alertas)}</div>` : ''}
      ${o.productos.length ? `<div class="is-pr">${o.coach ? '🔒 <b>Solo coach · este informe considera:</b>' : '<b>Lo que usamos en tu preparación:</b>'}<br>${o.productos.map(p => `<span>${esc(p)}</span>`).join('')}</div>` : ''}
      ${o.prox ? `<div class="ip-card ip-txt" style="text-align:center;font-size:19px">🗓 <b>Próximo análisis: ${esc(o.prox)}</b></div>` : ''}
      <div class="ig-fin">💪 Vamos juntos por tu mejor versión</div><div class="is-disc">Este informe orienta tu entrenamiento, alimentación y cuidados. No reemplaza la consulta médica.</div>`));
    if (!o.coach && o.glosario?.length) pags.push(P(`${cab('PALABRAS CLAVE')}${sec('PARA QUE ENTIENDAS TODO')}<div class="ig-gl">${o.glosario.map(g => `<div><b>${esc(g.t)}</b><p>${esc(g.s)}</p></div>`).join('')}</div><div class="ig-fin">💪 Tu cuerpo, explicado. Vamos juntos.</div>`));
    return pags.map(h => `<style>${LB_CSS}${IP_CSS}${IS_CSS}${IG_CSS}</style>${h}`);
  }
  window.DISENOS = { usar: h => { H = h; }, CSS, dietaFresco, dietaVital, rutinaPower, ilu, hojaElegante, rutinaLibro, rutinaUnaFoto, zonasDia, informeProgreso, registroEvals, informeAtleta, informeSalud, informeGeneral, ipGraf, lbIco };
})();
