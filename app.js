// Caja para kioscos y almacenes. Los datos compartidos van por almacen.js.
{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pesos = n => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('es-AR');
const cant = n => n.toLocaleString('es-AR', {maximumFractionDigits: 3});
const numero = v => { const n = parseFloat(String(v).replace(/[$\s]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')); return isFinite(n) ? n : 0; };
const campo = n => String(n ?? '').replace('.', ','); // con coma, para que 3,125 kg no se lea como 3125
const hora = f => new Date(f).toLocaleTimeString('es-AR', {hour: '2-digit', minute: '2-digit', hour12: false});
const dia = f => new Date(f).toLocaleDateString('es-AR');
const id = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const suma = (l, f) => l.reduce((s, x) => s + f(x), 0);
const MEDIOS = {efectivo: 'Efectivo', transferencia: 'Transferencia o QR', debito: 'Tarjeta', fiado: 'Fiado'};

/* ---------- Códigos EAN-13 ---------- */
const control = d => (10 - [...d].reduce((s, c, i) => s + c * (i % 2 ? 3 : 1), 0) % 10) % 10;
function barras(c) { // devuelve el dibujo del código, listo para escanear
  const L = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
  const P = ['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'][c[0]];
  const R = d => L[d].replace(/./g, b => 1 - b), G = d => [...R(d)].reverse().join('');
  let b = '101';
  for (let i = 1; i < 7; i++) b += P[i - 1] === 'L' ? L[c[i]] : G(c[i]);
  b += '01010';
  for (let i = 7; i < 13; i++) b += R(c[i]);
  b += '101';
  return [...b].map((x, i) => x === '1' ? `<rect x="${i + 9}" width="1.02" height="60"/>` : '').join('');
}
const dibujo = (c, k = '') => `<svg class="${k}" viewBox="0 0 113 60" preserveAspectRatio="none" fill="currentColor" aria-hidden="true">${barras(c)}</svg>`;

/* ---------- Datos ---------- */
// Los códigos de ejemplo empiezan con 20, el rango de uso interno de los comercios: no chocan con productos reales.
function ejemplo() {
  const l = [], P = {}, G = 'Golosinas y snacks';
  const poner = (i, d) => { P[i] = d; l.push(['prods', i, d]); };
  [['Gaseosa cola 500 ml','Bebidas',900,1500,24,6],['Gaseosa cola 2,25 l','Bebidas',2300,3600,4,4],['Agua mineral 500 ml','Bebidas',500,1000,30,8],
    ['Cerveza lata 473 ml','Bebidas',1300,2100,18,6],['Papas fritas 85 g',G,1400,2300,12,5],['Alfajor triple',G,750,1300,36,10],
    ['Chocolate con leche 25 g',G,700,1200,3,8],['Chicles menta',G,300,600,40,10],['Yerba mate 500 g','Almacén',2200,3300,9,4],
    ['Azúcar 1 kg','Almacén',950,1500,14,5],['Fideos tirabuzón 500 g','Almacén',900,1450,16,6],['Leche entera 1 l','Almacén',1250,1800,2,6],
    ['Galletitas de agua x3','Almacén',1300,2000,4,4]
  ].forEach((p, i) => { const b = '2000000000' + (i + 11); poner('p' + i, {cod: b + control(b), nom: p[0], rub: p[1], costo: p[2], precio: p[3], base: p[4], min: p[5], prov: p[1] === 'Bebidas' ? 'd2' : 'd1', bulto: p[5] >= 6 ? 6 : 1}); });
  poner('s1', {cod: '', nom: 'Pan', rub: 'Almacén', costo: 1500, precio: 2600, base: 6, min: 2, kg: true, rapido: true});
  poner('s2', {cod: '', nom: 'Jamón cocido', rub: 'Almacén', costo: 9500, precio: 15000, base: 3.2, min: 1, kg: true, rapido: true});
  poner('s3', {cod: '', nom: 'Queso cremoso', rub: 'Almacén', costo: 6800, precio: 10500, base: 4.5, min: 1, kg: true, rapido: true});
  poner('s4', {cod: '', nom: 'Caramelo suelto', rub: G, costo: 40, precio: 100, base: 200, min: 50, rapido: true});
  const ya = Date.now(), escala = Math.min(1, (ya - hoy()) / (240 * 6e4)); // que todas caigan hoy
  let n = 0;
  const v = (min, medio, its, cli = '', nico) => {
    const items = its.map(([i, q]) => ({id: i, nom: P[i].nom, q, kg: P[i].kg, precio: P[i].precio, costo: P[i].costo}));
    items.forEach(i => P[i.id].base = +(P[i.id].base + i.q).toFixed(3));
    l.push(['movs', 'e' + ++n, {t: 'venta', n, fecha: ya - min * escala * 6e4, items, total: suma(items, i => Math.round(i.q * i.precio)), medio, cli, caja: nico ? 'ej3' : 'ej', cajero: nico ? 'Nico' : 'Caro'}]);
  };
  v(214, 'efectivo', [['p5', 2], ['p2', 1]]); v(171, 'transferencia', [['p8', 1], ['p9', 1], ['s1', .5]], '', 1); v(126, 'efectivo', [['p0', 2], ['p4', 1]]);
  v(82, 'fiado', [['p11', 2], ['s2', .2]], 'c1'); v(47, 'debito', [['p1', 1], ['p3', 4]], '', 1); v(15, 'efectivo', [['p5', 3], ['s4', 5]]);
  l.push(['clis', 'c1', {nom: 'Marta, 3.º B', tel: '', ini: 8400, cod: 'MAR482', acepta: ya, alta: ya}], ['clis', 'c3', {nom: 'Raúl', tel: '', ini: 0, cod: 'RAU175', padrino: 'c1', acepta: ya, alta: ya}], ['clis', 'c2', {nom: 'Taller de la esquina', tel: '', ini: 15200}],
    ['movs', 'e90', {t: 'puntos', fecha: ya, total: 0, items: [], cli: 'c1', pts: 64, por: 'De ejemplo'}], ['movs', 'e91', {t: 'puntos', fecha: ya, total: 0, items: [], cli: 'c3', pts: 12, por: 'De ejemplo'}],
    ['provs', 'd1', {nom: 'Distribuidora (ejemplo)', tel: '', mail: '', dias: [2, 5], min: 0, max: 0}], ['provs', 'd2', {nom: 'Bebidas (ejemplo)', tel: '', mail: '', dias: [4], min: 0, max: 0}],
    ['config', 'compras', {...Compras.BASE, activo: true}], ['config', 'gastos', {...GASTOS_EJEMPLO}], ['config', 'club', {...Club.BASE, premios: [{id: 'p5', p: 65}]}],
    ['cajas', 'ej', {num: 2, nom: 'Caja 2 (ejemplo)', cajero: 'Caro', fondo: 20000, apertura: ya - 240 * escala * 6e4}],
    ['cajas', 'ej3', {num: 3, nom: 'Caja 3 (ejemplo)', cajero: 'Nico', fondo: 15000, apertura: ya - 200 * escala * 6e4}]);
  return l;
}
const GASTOS_EJEMPLO = {fijos: [{n: 'Alquiler', v: 120000}, {n: 'Luz e internet', v: 40000}, {n: 'Sueldo', v: 100000}], dias: 26, com: {debito: 3, transferencia: 0.8}, imp: 0};
const hoy = () => new Date().setHours(0, 0, 0, 0);

// La demo de la tienda (?demo) no se mezcla con un negocio real cargado en el mismo navegador
const DEMO = new URLSearchParams(location.search).has('demo'), EQUIPO = DEMO ? 'caja-demo-equipo' : 'caja-equipo';
if (DEMO) Almacen.LOCAL = 'caja-demo';
// Lo propio de este equipo: qué caja es, el estilo y la venta sin cobrar.
let L = {usuario: '', caja: '', estilo: 'papel', venta: [], ingreso: []};
try { L = {...L, ...JSON.parse(localStorage.getItem(EQUIPO))}; } catch {}
const guardar = () => { try { localStorage.setItem(EQUIPO, JSON.stringify(L)); } catch {} };
const S = Almacen.datos, poner = (c, i, x) => Almacen.poner(c, i, x);

let vista = '', modo = 'venta', filtro = '', soloPoco = false, verCat = false, rubCat = '', hasta = 60, recien = '', gastado = {};
const prod = i => S.prods.find(p => p.id === i);
const miCaja = () => S.cajas.find(c => c.id === L.caja);
const yo = () => S.users.find(u => u.id === L.usuario && u.activo !== false);
const controlo = () => yo()?.rol === 'control';
const enCaja = () => { const c = miCaja(); return c && c.cajero === yo()?.nom ? c : null; }; // la caja abierta por quien entró
const datosNeg = () => S.config.find(c => c.id === 'negocio') || {}, negocio = () => datosNeg().nom || 'Mi negocio';
const lista = () => L[modo];
const imp = r => Math.round(r.q * r.precio);
const total = l => suma(l, imp);
const NUBE = !DEMO && window.Nube || null; // la web con Firebase; sin ella, los datos quedan en el equipo
const debe = c => Almacen.saldos ? (+c.ini || 0) + (Almacen.saldos.fiado[c.id] || 0) : S.movs.reduce((s, m) => m.cli !== c.id || m.anulada ? s : m.t === 'cobro' ? s - m.total : m.medio === 'fiado' ? s + m.total : s, +c.ini || 0);
const sinTilde = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const uni = p => p.kg ? 'kg' : 'u.';
// El stock no se guarda: es la base menos todo lo vendido. Así dos cajas pueden vender lo mismo a la vez sin pisarse.
function contarStock() {
  if (Almacen.saldos) return gastado = Almacen.saldos.stock;
  gastado = {};
  for (const m of S.movs) if (!m.anulada && m.t !== 'cobro') for (const r of m.items) if (r.id) gastado[r.id] = (gastado[r.id] || 0) + (m.t === 'ingreso' ? -r.q : r.q);
}
const stock = p => +(p.base - (gastado[p.id] || 0)).toFixed(3);
const foto = p => !p?.foto ? '' : NUBE && !p.foto.startsWith('data:') ? NUBE.foto(p.foto) : p.foto.startsWith('data:image/') ? p.foto : /^\w+$/.test(p.foto) ? '/_blob/' + p.foto : '';

let reloj;
// Una ventana abierta tapa todo lo demás: el aviso tiene que volver a subir arriba de ella cada vez
function subirAviso() { const a = $('aviso'); if (!a.showPopover) return; if (a.matches(':popover-open')) a.hidePopover(); a.showPopover(); }
function avisar(t) { const a = $('aviso'); a.textContent = t; a.hidden = false; subirAviso(); clearTimeout(reloj); reloj = setTimeout(() => { a.hidden = true; if (a.hidePopover && a.matches(':popover-open')) a.hidePopover(); }, 3200 + t.length * 25); }

/* ---------- Vender ---------- */
function pintarVenta() {
  const l = lista(), ing = modo === 'ingreso';
  $('ingreso').hidden = !ing;
  $('renglones').innerHTML = l.length ? [...l].reverse().map(r => {
    const p = prod(r.id), hay = p ? stock(p) : 0, falta = !ing && p && r.q > hay, f = foto(p);
    return `<li class="${r.k === recien ? 'nuevo' : ''} ${f ? 'confoto' : ''}">${f ? `<img src="${esc(f)}" alt="">` : ''}<b>${esc(r.nom)}</b><span class="imp num">${ing ? '+' + cant(r.q) + (r.kg ? ' kg' : '') : pesos(imp(r))}</span>
    <span class="det num ${falta ? 'falta' : ''}">${falta ? 'Quedan ' + cant(Math.max(0, hay)) + ' en stock' : ing ? 'Hoy hay ' + cant(hay) : pesos(r.precio) + (r.kg ? ' el kg' : ' c/u')}</span>
    <span class="cant num">${r.kg ? `<button class="peso" data-a="peso" data-v="${r.k}">${cant(r.q)} kg</button><button data-a="quitar" data-v="${r.k}" aria-label="Quitar ${esc(r.nom)}">×</button>`
      : `<button data-a="menos" data-v="${r.k}" aria-label="Uno menos de ${esc(r.nom)}">−</button><span>${r.q}</span><button data-a="mas" data-v="${r.k}" aria-label="Uno más de ${esc(r.nom)}">+</button>`}</span></li>`;
  }).join('') : `<li class="vacio" style="display:block;border:0">${ing ? 'Escaneá lo que llegó del proveedor.' : 'Todavía no hay productos en esta venta.'}</li>`;
  recien = '';
  const u = l.reduce((s, r) => s + (r.kg ? 1 : r.q), 0);
  $('sumatxt').textContent = ing ? 'Unidades' : u ? `Total, ${u} ${u === 1 ? 'producto' : 'productos'}` : 'Total';
  $('total').textContent = ing ? u : pesos(total(l));
  $('cobrar').textContent = ing ? 'Sumar al stock' : 'Cobrar';
  $('cobrar').disabled = !l.length;
  pintarGrilla();
  $('sueltos').innerHTML = (ing ? '' : '<button data-a="importe">Otro importe</button>') + S.prods.filter(p => p.rapido).map(p => `<button data-a="agregar" data-v="${p.id}">${esc(p.nom)}</button>`).join('');
}
// En pantallas grandes se vende tocando: rubros arriba y productos en renglones cortos
let rubVenta = '', grillaVista = '';
const ancha = matchMedia('(min-width:1000px)');
function pintarGrilla() {
  if (!ancha.matches) return;
  const rub = [...new Set(S.prods.map(p => p.rub))].sort((a, b) => a.localeCompare(b, 'es')); if (!rub.includes(rubVenta)) rubVenta = '';
  const l = S.prods.filter(p => !rubVenta || p.rub === rubVenta).sort((a, b) => a.nom.localeCompare(b.nom, 'es')).slice(0, 120);
  const h = `<div class="rubros" role="group" aria-label="Rubro">${['', ...rub].map(x => `<button data-a="rubVenta" data-v="${esc(x)}" aria-pressed="${x === rubVenta}">${esc(x || 'Todo')}</button>`).join('')}</div>
  <div class="tocar">${l.map(p => `<button data-a="agregar" data-v="${esc(p.id)}">${foto(p) ? `<img src="${esc(foto(p))}" alt="" loading="lazy">` : ''}<span>${esc(p.nom)}</span><b class="num">${pesos(p.precio)}${p.kg ? ' /kg' : ''}</b>${stock(p) <= p.min ? `<small>Quedan ${cant(stock(p))}</small>` : ''}</button>`).join('')}</div>`;
  if (h !== grillaVista) $('grilla').innerHTML = grillaVista = h;
}
ancha.addEventListener('change', () => { if (vista === 'vender') pintarVenta(); });
function agregar(p, q) {
  if (p.kg && !q) return pedirPeso(p);
  const l = lista(); let r = !p.kg && l.find(x => x.id === p.id);
  if (r) { r.q += q || 1; l.splice(l.indexOf(r), 1); l.push(r); }
  else l.push(r = {k: 'r' + Date.now() + Math.random().toString(36).slice(2, 5), id: p.id, nom: p.nom, q: q || 1, kg: p.kg, precio: p.precio, costo: p.costo});
  recien = r.k; guardar(); pintarVenta();
}
function pedirPeso(p, r) {
  abrir(`<form data-f="peso"><h2>${esc(p.nom)}</h2><p class="sv">${pesos(p.precio)} el kilo</p>
  <label>Peso en gramos<input name="g" inputmode="numeric" required value="${r ? Math.round(r.q * 1000) : ''}" autofocus></label>
  <div class="billetes">${[100, 200, 250, 500, 1000].map(g => `<button type="button" data-a="gramos" data-v="${g}">${g === 1000 ? '1 kg' : g + ' g'}</button>`).join('')}</div>
  <div class="botones"><button type="button" class="sec" data-a="cerrar">Cancelar</button><button class="pri">Listo</button></div></form>`,
  f => { const q = numero(f.g) / 1000; if (!(q > 0)) return avisar('Poné el peso en gramos.'); cerrar(); if (r) { r.q = q; guardar(); pintarVenta(); } else agregar(p, q); });
}
function buscar() {
  const q = sinTilde($('buscar').value.trim());
  $('hallados').innerHTML = !q ? '' : (S.prods.filter(p => sinTilde(p.nom).includes(q) || (p.cod && p.cod.includes(q))).slice(0, 6)
    .map(p => `<button data-a="agregar" data-v="${p.id}"><span>${esc(p.nom)}</span><b class="num">${pesos(p.precio)}</b></button>`).join('')
    || `<button data-a="nuevo" data-v="${esc($('buscar').value.trim())}"><span>No está cargado. Agregarlo</span></button>`);
}

/* ---------- Cámara y lector ---------- */
let zoom = 1, lente = null; // lente: acercamiento de la propia cámara, si lo tiene
function aplicarZoom() {
  if (lente) lente.pista.applyConstraints({advanced: [{zoom: Math.min(lente.max, lente.min * zoom)}]}).catch(() => { lente = null; aplicarZoom(); });
  $('video').style.transform = !lente && zoom > 1 ? `scale(${zoom})` : '';
  $('zoom').textContent = zoom > 1 ? 'Alejar' : 'Acercar';
}
let flujo = null, listo = null, leyendo = false, ultimo = '', visto = 0, previo = '', audio, candado;
const FORMATOS = ['EAN13', 'EAN8', 'UPCA', 'UPCE', 'Code128'];
function lector() {
  return listo ||= (async () => {
    const b = Uint8Array.from(atob(window.ZXING_WASM), c => c.charCodeAt(0));
    await ZXingWASM.prepareZXingModule({overrides: {wasmBinary: b.buffer}, fireImmediately: true});
  })();
}
async function leer(img, fuerte) {
  await lector();
  const r = await ZXingWASM.readBarcodes(img, {formats: FORMATOS, tryHarder: !!fuerte, tryRotate: true, tryInvert: !!fuerte, maxNumberOfSymbols: 1});
  const t = r.find(x => x.isValid)?.text;
  return t && /^\d{12}$/.test(t) ? '0' + t : t; // UPC-A pasa a EAN-13
}
const lienzo = document.createElement('canvas'), g = lienzo.getContext('2d', {willReadFrequently: true});
function pitido(ok) {
  try {
    audio ||= new AudioContext(); const o = audio.createOscillator(), v = audio.createGain(), t = audio.currentTime;
    o.frequency.value = ok ? 1850 : 420; v.gain.setValueAtTime(.16, t); v.gain.exponentialRampToValueAtTime(.001, t + (ok ? .11 : .28));
    o.connect(v).connect(audio.destination); o.start(t); o.stop(t + .3);
  } catch {}
  try { navigator.vibrate?.(ok ? 45 : [60, 50, 60]); } catch {}
}
function mostrarCamara(si) {
  $('video').hidden = $('guia').hidden = $('parar').hidden = !si; $('apagada').hidden = si;
  if (!si) { $('luz').hidden = $('zoom').hidden = $('leido').hidden = true; $('cam').classList.remove('leyo'); }
}
async function encender() {
  try { audio ||= new AudioContext(); audio.resume(); } catch {}
  $('camtxt').textContent = 'Abriendo la cámara…';
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw {name: 'NotAllowedError'};
    flujo = await navigator.mediaDevices.getUserMedia({audio: false, video: {facingMode: {ideal: 'environment'}, width: {ideal: 1920}, height: {ideal: 1080}}});
    const pista = flujo.getVideoTracks()[0], c = pista.getCapabilities?.() || {};
    if (c.focusMode?.includes('continuous')) pista.applyConstraints({advanced: [{focusMode: 'continuous'}]}).catch(() => {});
    $('video').srcObject = flujo; mostrarCamara(true); await $('video').play();
    $('luz').hidden = !c.torch;
    lente = c.zoom?.max > (c.zoom?.min || 1) ? {pista, min: Math.max(1, c.zoom.min), max: c.zoom.max} : null; zoom = 1; $('zoom').hidden = false; aplicarZoom();
    navigator.wakeLock?.request('screen').then(w => candado = w).catch(() => {});
    if (!leyendo) ciclo();
  } catch (e) {
    apagar(); $('foto').hidden = false;
    $('camtxt').textContent = e.name === 'NotFoundError' ? 'Este equipo no tiene cámara. Podés buscar el producto por nombre.'
      : 'Acá no se pudo abrir la cámara. Si estás en la app de Claude, abrí el enlace en Chrome o Safari y dale permiso. Si no, sacale una foto al código:';
  }
}
function apagar() {
  flujo?.getTracks().forEach(t => t.stop()); flujo = null; $('video').srcObject = null;
  candado?.release?.().catch(() => {}); candado = null; mostrarCamara(false);
  $('camtxt').textContent = 'Apuntá al código de barras y el producto entra solo.';
}
async function ciclo() {
  leyendo = true;
  const v = $('video'); let vuelta = 0;
  while (flujo) {
    if (v.readyState >= 2 && !$('dlg').open) {
      // Se lee solo lo que se ve en el recuadro (igual que object-fit: cover)
      const W = v.videoWidth, H = v.videoHeight, a = v.clientWidth / v.clientHeight || 1.6;
      // Una lectura rápida y, si no sale, otra a fondo del centro con todo el detalle: para códigos chicos, curvos o brillosos
      const z = lente ? 1 : zoom, w = Math.min(W, H * a) / z, h = Math.min(H, W / a) / z;
      const mirar = (parte, tope, fuerte) => {
        const pw = w * parte, ph = h * parte, k = Math.min(1, tope / pw);
        lienzo.width = pw * k; lienzo.height = ph * k;
        g.drawImage(v, (W - pw) / 2, (H - ph) / 2, pw, ph, 0, 0, lienzo.width, lienzo.height);
        return leer(g.getImageData(0, 0, lienzo.width, lienzo.height), fuerte);
      };
      let c; try { c = await mirar(1, 960); if (!c && ++vuelta % 2 && !ultimo) c = await mirar(.7, 1300, true); } catch (e) { console.error(e); }
      const ya = Date.now();
      if (c && flujo) {
        // Dos lecturas iguales seguidas para confirmar. El mismo código vuelve a entrar cuando sale de cuadro.
        if (c === ultimo) visto = ya; else if (c === previo) { ultimo = c; visto = ya; llego(c); }
        previo = c;
      } else if (ultimo && ya - visto > 900) { ultimo = previo = ''; }
    }
    await new Promise(r => setTimeout(r, 70));
  }
  leyendo = false; ultimo = previo = '';
}
let tleido;
function llego(c) {
  const p = S.prods.find(x => x.cod === c);
  pitido(!!p);
  if (!p) return editar(null, c, true);
  agregar(p);
  const l = $('leido'); l.textContent = modo === 'ingreso' ? `${p.nom}, suma 1` : `${p.nom}, ${pesos(p.precio)}`; l.hidden = false; $('cam').classList.add('leyo');
  clearTimeout(tleido); tleido = setTimeout(() => { l.hidden = true; $('cam').classList.remove('leyo'); }, 1300);
}
$('fotoin').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const b = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(b.width, b.height));
    lienzo.width = b.width * k; lienzo.height = b.height * k; g.drawImage(b, 0, 0, lienzo.width, lienzo.height);
    const c = await leer(g.getImageData(0, 0, lienzo.width, lienzo.height), true);
    c ? llego(c) : avisar('No encontré un código en la foto. Probá más cerca y con luz.');
  } catch { avisar('No pude abrir esa foto. Probá con otra.'); }
};
document.addEventListener('visibilitychange', () => { if (document.hidden && flujo) apagar(); });

/* ---------- Ventanas ---------- */
let alEnviar = null;
function abrir(html, fn) { const d = $('dlg'); d.innerHTML = html; alEnviar = fn || null; if (!d.open) { d.showModal(); if (!$('aviso').hidden) subirAviso(); } d.scrollTop = 0; }
function cerrar() { if ($('dlg').open) $('dlg').close(); }
$('dlg').addEventListener('submit', e => { e.preventDefault(); alEnviar?.(Object.fromEntries(new FormData(e.target)), e.target); });
$('dlg').addEventListener('click', e => { if (e.target === $('dlg')) cerrar(); });

/* ---------- Cobrar ---------- */
let pago;
function cobrar() {
  if (modo === 'ingreso') {
    const n = L.ingreso.length;
    poner('movs', id('i'), {t: 'ingreso', fecha: Date.now(), total: 0, caja: L.caja, items: L.ingreso.map(r => ({id: r.id, nom: r.nom, q: r.q}))});
    L.ingreso = []; modo = 'venta'; guardar(); ir('productos');
    return avisar(n === 1 ? 'Stock actualizado en 1 producto.' : `Stock actualizado en ${n} productos.`);
  }
  if (vencida()) return avisarVencida();
  pago = {medio: 'efectivo', con: 0, cli: '', socio: '', canje: ''}; pintarCobro();
}
function pintarCobro() {
  const t = aPagar(), so = socio(), b = [...new Set([1000, 2000, 10000, 20000].map(x => Math.ceil(t / x) * x))].filter(x => x > t).slice(0, 4);
  const detalle = pago.medio === 'efectivo' ? `<div><p class="sv" style="margin-bottom:6px">¿Con cuánto paga?</p><div class="billetes">
      <button type="button" data-a="con" data-v="${t}" aria-pressed="${pago.con === t}">Justo</button>${b.map(x => `<button type="button" class="num" data-a="con" data-v="${x}" aria-pressed="${pago.con === x}">${pesos(x)}</button>`).join('')}</div></div>
      <label>Otro monto<input id="con" name="con" inputmode="numeric" value="${pago.con || ''}"></label>
      <div class="vuelto"><span id="vtxt">Vuelto</span><strong class="num" id="vuelto"></strong></div>`
    : pago.medio === 'fiado' && so ? `<p>Se lo anotás a <b>${esc(so.nom)}</b>, que hoy debe ${pesos(debe(so))}.</p>`
    : pago.medio === 'fiado' ? `<label>¿A quién se lo anotás?<select id="cli" name="cli"><option value="">Elegí un cliente</option>${S.clis.map(c => `<option value="${esc(c.id)}" ${pago.cli === c.id ? 'selected' : ''}>${esc(c.nom)} (debe ${pesos(debe(c))})</option>`).join('')}<option value="+" ${pago.cli === '+' ? 'selected' : ''}>Cliente nuevo</option></select></label>
      ${pago.cli === '+' ? '<label>Nombre<input name="nom" required autocomplete="off"></label>' : ''}`
    : `<p class="sv">${pago.medio === 'debito' ? 'Cobrá con tu posnet y confirmá acá.' : 'Fijate que el pago haya entrado en tu cuenta antes de confirmar.'}</p>`;
  abrir(`<form data-f="cobro"><div class="ent" style="align-items:baseline"><h2>Cobrar</h2><span class="grande num">${pesos(t)}</span></div>${pintarSocio()}
  <div class="medios">${Object.entries(MEDIOS).map(([k, n]) => `<button type="button" data-a="medio" data-v="${k}" aria-pressed="${pago.medio === k}">${n}</button>`).join('')}</div>${detalle}
  <div class="botones"><button type="button" class="sec" data-a="cerrar">Volver</button><button class="pri">Confirmar venta</button></div></form>`, confirmar);
  if (pago.medio === 'efectivo') calcularVuelto();
}
function calcularVuelto() {
  const d = pago.con - aPagar();
  $('vtxt').textContent = pago.con && d < 0 ? 'Falta' : 'Vuelto'; $('vuelto').textContent = pesos(pago.con ? Math.abs(d) : 0);
}
function confirmar(f) {
  const t = aPagar(), so = socio(), can = canjeElegido(), C = club(); let cli = so?.id || '';
  if (pago.medio === 'efectivo' && pago.con && pago.con < t) return avisar('Lo que paga no alcanza para el total.');
  if (pago.medio === 'fiado' && !so) {
    if (!f.cli) return avisar('Elegí a quién se lo anotás.');
    cli = f.cli;
    if (cli === '+') { if (!f.nom.trim()) return avisar('Poné el nombre del cliente.'); cli = id('c'); poner('clis', cli, {nom: f.nom.trim(), tel: '', ini: 0}); }
  }
  const c = miCaja(), n = 1 + Math.max(0, ...S.movs.filter(m => m.caja === L.caja && m.t === 'venta').map(m => m.n));
  const v = {id: id('v'), t: 'venta', n, fecha: Date.now(), items: L.venta.map(({k, ...r}) => r), total: t, medio: pago.medio, cli, con: pago.medio === 'efectivo' ? pago.con : 0, caja: L.caja, cajero: c?.cajero || ''};
  if (so && C.activo) {
    v.pts = Club.porCompra(C, renglonesClub(), t, pago.medio, so.cumple); if (can) v.canje = {p: can.p, d: can.d, nom: can.nom};
    v.quedan = puntos(so).puntos + v.pts - (can?.p || 0);
  }
  poner('movs', v.id, v); if (so) trasVenta(v, so); L.venta = []; guardar(); pintarVenta(); pitido(true); verTicket(v, true);
}

/* ---------- Comprobante ---------- */
// Apagado hasta tener la factura de ARCA: la venta se ve como control interno y no se imprime ni se le manda al cliente.
const ENTREGAR = false;
const caja = i => S.cajas.find(c => c.id === i);
const nro = v => String(caja(v.caja)?.num || 0).padStart(2, '0') + '-' + String(v.n).padStart(6, '0');
const renglonTxt = r => `${cant(r.q)}${r.kg ? ' kg' : ' x'} ${r.nom}`;
const datosTicket = v => ({logo: datosNeg().logo?.src, negocio: negocio(), cabeza: [...[datosNeg().dir, datosNeg().tel].filter(Boolean), `${dia(v.fecha)} ${hora(v.fecha)}`, `N.º ${nro(v)}`, ...(v.cajero ? [`Te atendió ${v.cajero}`] : [])],
  filas: [...v.items.map(r => [renglonTxt(r), pesos(imp(r))]), ...(v.canje ? [[`Clientes de la casa, ${v.canje.p} puntos`, pesos(-v.canje.d)]] : [])], total: pesos(v.total),
  pie: [[MEDIOS[v.medio] || '', v.con ? pesos(v.con) : ''], ...(v.con > v.total ? [['Vuelto', pesos(v.con - v.total)]] : [])], cierre: [...(v.pts || v.canje ? [`${v.pts ? `Sumaste ${v.pts} ${v.pts === 1 ? 'punto' : 'puntos'}. ` : ''}Tenés ${v.quedan}.`] : []), 'Documento no válido como factura', '¡Gracias por tu compra!']});
function textoTicket(v) {
  const t = datosTicket(v);
  return [`*${t.negocio}*`, ...t.cabeza, '', ...t.filas.map(f => f.join(': ')), '', `*Total: ${t.total}*`, `Pago: ${MEDIOS[v.medio]}`, '', ...t.cierre].join('\n');
}
function enlaceWa(txt, tel) {
  let d = String(tel || '').replace(/\D/g, '').replace(/^0/, '');
  if (d && !d.startsWith('54')) d = '549' + d;
  return `https://wa.me/${d}?text=${encodeURIComponent(txt)}`;
}
let actual, png, pdf;
const suelta = self === top; // abierta como web propia, sin el marco de Claude
const puedeCompartir = f => { try { return (suelta || document.featurePolicy?.allowsFeature('web-share')) && navigator.canShare?.({files: [f]}); } catch { return false; } };
async function guardarArchivo(f) {
  const d = await window.claude?.use?.('downloads').catch(() => null);
  if (d) return d.save({filename: f.name, data: f});
  if (!suelta) throw {code: 'unavailable'};
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const errorArchivo = e => { if (e.code !== 'declined' && e.name !== 'AbortError') avisar(e.code === 'host_unavailable' || e.code === 'unavailable' ? 'Acá no se pueden guardar archivos. Abrí el enlace en Chrome.' : 'No se pudo guardar. Probá de nuevo.'); };
// La venta en pantalla, para el negocio
function detalleVenta(v, conNro) {
  const f = (a, b, k = '') => `<li class="${k}"><span>${a}</span><b class="num">${b}</b></li>`, n = v.quedan;
  return `<p class="sv">${[`${dia(v.fecha)} ${hora(v.fecha)}`, conNro ? 'Venta ' + nro(v) : '', v.cajero ? 'Cobró ' + esc(v.cajero) : ''].filter(Boolean).join(', ')}</p>
  <ul class="detalle">${v.items.map(r => f(esc(renglonTxt(r)), pesos(imp(r)))).join('')}${v.canje ? f(`Clientes de la casa, ${v.canje.p} puntos`, pesos(-v.canje.d)) : ''}${f('Total', pesos(v.total), 'fin')}${f(v.con ? 'Pagó en efectivo' : 'Pago', v.con ? pesos(v.con) : MEDIOS[v.medio] || '')}${v.con > v.total ? f('Vuelto', pesos(v.con - v.total)) : ''}</ul>
  ${v.pts || v.canje ? `<p class="sv">${v.pts ? `Sumó ${txtPuntos(v.pts)}. ` : ''}Tiene ${n}.</p>` : ''}${quedaVenta(v)}<p class="sv">Control interno. No es un comprobante para el cliente.</p>`;
}
async function verTicket(v, nueva) {
  actual = v; png = pdf = null; const c = S.clis.find(x => x.id === v.cli);
  abrir(`<div class="in"><h2>${v.anulada ? 'Venta anulada' : nueva ? 'Venta cobrada' : 'Venta ' + nro(v)}</h2>
  ${nueva && v.con > v.total ? `<div class="vuelto"><span>Dale de vuelto</span><strong class="num">${pesos(v.con - v.total)}</strong></div>` : ''}
  ${c ? `<p class="sv">${v.medio === 'fiado' ? 'Anotado a' : 'Cliente:'} ${esc(c.nom)}</p>` : ''}${!ENTREGAR ? detalleVenta(v, nueva || v.anulada) : `<div id="papel"></div>
  <div class="botones"><button class="sec" id="bimg" data-a="mandar">Mandar imagen</button><button class="sec" data-a="imprimir">${suelta ? 'Imprimir' : 'PDF para imprimir'}</button>
  <button class="sec" data-a="copiarImagen">Copiar imagen</button><a class="sec" target="_blank" rel="noopener" href="${esc(enlaceWa(textoTicket(v), c?.tel))}">Mandar solo texto</a></div>${c && !v.anulada ? '<button class="sec" data-a="mail">Mandar por mail</button>' : ''}
  <p class="sv" id="ayuda"></p>`}
  <div class="botones">${nueva ? '<span></span><button class="pri" data-a="otra">Nueva venta</button>'
    : `${v.anulada ? '<span></span>' : '<button class="sec" data-a="anular">Anular venta</button>'}<button class="pri" data-a="cerrar">Cerrar</button>`}</div></div>`);
  if (!ENTREGAR) return;
  // Se preparan de antemano: el teléfono exige que compartir salga directo del toque
  const t = datosTicket(v), liso = await Ticket.dibujar(t), nom = 'ticket-' + nro(v);
  if (actual !== v || !$('papel')) return;
  liso.setAttribute('role', 'img'); liso.setAttribute('aria-label', textoTicket(v).replace(/\*/g, '')); $('papel').append(liso);
  png = new File([await Ticket.png(await Ticket.dibujar(t, true))], nom + '.png', {type: 'image/png'});
  pdf = new File([Ticket.pdf(liso)], nom + '.pdf', {type: 'application/pdf'});
  if (!$('bimg') || actual !== v) return;
  if (!puedeCompartir(png)) { $('bimg').textContent = 'Guardar imagen'; $('ayuda').textContent = 'Guardá o copiá la imagen y pegala en el chat de WhatsApp.'; }
}

/* ---------- Productos ---------- */
const lados = () => `<div class="opc lados" role="group" aria-label="Qué lista ver"><button data-a="lista" data-v="" aria-pressed="${!verCat}">Los míos (${S.prods.length})</button><button data-a="lista" data-v="cat" aria-pressed="${verCat}">Catálogo</button></div>`;
function pintarProductos() {
  if (verCat) return pintarCatalogo();
  const poco = S.prods.filter(p => stock(p) <= p.min), q = sinTilde(filtro);
  const l = (soloPoco ? poco : S.prods).filter(p => !q || sinTilde(p.nom + ' ' + p.rub).includes(q) || p.cod?.includes(q)).sort((a, b) => a.nom.localeCompare(b.nom, 'es'));
  $('productos').innerHTML = `<div class="cab"><h2>Productos</h2><button class="pri" data-a="nuevo" data-v="">Agregar</button></div>
  ${lados()}
  <div class="botones"><button class="sec" data-a="ingreso">Ingresar mercadería</button>${controlo() ? '<button class="sec" data-a="masivo">Cargar muchos juntos</button><button class="sec" data-a="aumento">Aumentar precios</button><button class="sec" data-a="ganancias">DOMino Ganancias</button>' : ''}</div>
  ${enCamino().length ? `<button class="sec" data-a="recibir" data-v="">${enCamino().length === 1 ? `Recibir el pedido de ${esc(enCamino()[0].nom)}` : `Recibir pedidos (${enCamino().length})`}</button>` : ''}
  <input id="filtro" type="search" placeholder="Buscar producto o rubro" aria-label="Buscar producto o rubro" value="${esc(filtro)}">
  ${poco.length ? `<button class="sec" data-a="poco" aria-pressed="${soloPoco}">${soloPoco ? 'Ver todos los productos' : poco.length === 1 ? 'Hay 1 producto por reponer' : `Hay ${poco.length} productos por reponer`}</button>` : ''}
  <ul class="lista">${l.map(p => `<li><button class="fila" data-a="editar" data-v="${esc(p.id)}">${foto(p) ? `<img src="${esc(foto(p))}" alt="" loading="lazy">` : `<i class="mini" aria-hidden="true">${esc(p.nom[0])}</i>`}<span><b>${esc(p.nom)}</b><span class="sv">${esc(p.rub)}</span></span>
  <span class="pc num">${esc(p.cod) || 'Sin código'}</span>${controlo() ? `<span class="pc num">${p.costo ? pesos(p.costo) : 'Falta'}<small>costo</small></span><span class="pc num">${p.costo && p.precio ? pesos(p.precio - p.costo) : '–'}<small>te deja</small></span>` : ''}
  <span class="der num">${pesos(p.precio)}${p.kg ? ' /kg' : ''}<small class="${stock(p) <= p.min ? 'poco' : ''}">${stock(p) <= p.min ? 'Quedan ' : ''}${cant(stock(p))} ${uni(p)}</small></span></button></li>`).join('') || `<li class="vacio" style="color:var(--sv)">${q ? 'No hay productos con esa búsqueda.' : 'Todavía no hay productos cargados.'}</li>`}</ul>`;
}
// Lista del catálogo: se baja entera (menos de 1 MB comprimida) recién cuando se abre
let todo = null;
function pintarCatalogo() {
  if (!todo) {
    $('productos').innerHTML = `<div class="cab"><h2>Productos</h2></div>${lados()}<p class="sv">Abriendo el catálogo…</p>`;
    return traerCatalogo().then(x => { todo = x; if (vista === 'productos' && verCat) pintarCatalogo(); }, () => { if (vista === 'productos' && verCat) $('productos').querySelector('p.sv').innerHTML = 'No se pudo abrir el catálogo. <button class="sec" data-a="lista" data-v="cat">Probar de nuevo</button>'; });
  }
  const q = sinTilde(filtro).split(/\s+/).filter(Boolean), mios = new Map(S.prods.filter(p => p.cod).map(p => [p.cod.replace(/^0+/, ''), p]));
  const l = todo.filter(x => (!rubCat || x.rub === rubCat) && q.every(w => x.bus.includes(w) || x.cod.includes(w)));
  const rubros = [...new Set(todo.map(x => x.rub).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
  $('productos').innerHTML = `<div class="cab"><h2>Productos</h2></div>${lados()}
  <p class="sv">Son los que la caja reconoce al escanear. Tocá uno para ponerle precio y sumarlo a los tuyos.${haySuper() ? ` «En el súper» es el precio en ${PRECIOS.zona} al ${PRECIOS.fecha.split('-').reverse().join('/')}, como referencia.` : ''}</p>
  <input id="filtro" type="search" placeholder="Buscar por nombre, marca o código" aria-label="Buscar en el catálogo" value="${esc(filtro)}">
  <label class="rubcat">Rubro<select id="rubcat"><option value="">Todos</option>${rubros.map(r => `<option ${r === rubCat ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select></label>
  <p class="sv num" role="status">${l.length === 1 ? '1 producto' : `${l.length.toLocaleString('es-AR')} productos`}</p>
  <ul class="lista">${l.slice(0, hasta).map(x => { const m = mios.get(x.cod.replace(/^0+/, '')); return `<li><button class="fila" data-a="${m ? 'editar' : 'nuevo'}" data-v="${esc(m ? m.id : x.cod)}"><span><b>${esc(x.nom)}</b><span class="sv num">${[esc(x.rub), x.cod].filter(Boolean).join(', ')}${x.sup && haySuper() ? `<br>En el súper ${pesos(x.sup)}` : ''}</span></span><span class="der num">${m ? `${pesos(m.precio)}<small>Ya lo tenés</small>` : '<span class="mas">Agregar</span>'}</span></button></li>`; }).join('') || '<li class="vacio" style="color:var(--sv)">No está en el catálogo. Podés agregarlo a mano en «Los míos».</li>'}</ul>
  ${l.length > hasta ? '<button class="sec" data-a="masCat">Ver más</button>' : ''}<p class="sv fuente">${FUENTE}</p>`;
}
function editar(p, cod = '', deEscaneo) {
  if (p && !controlo()) return pedirControl('Para cambiar un producto', () => editar2(p));
  editar2(p, cod, deEscaneo);
}
function editar2(p, cod = '', deEscaneo) {
  const n = !p, verCosto = !n || controlo(); p ||= {cod: /^\d+$/.test(cod) ? cod : '', nom: /^\d+$/.test(cod) ? '' : cod, rub: '', costo: '', precio: '', stock: '', min: ''};
  const rubros = [...new Set(S.prods.map(x => x.rub))], sinCod = deEscaneo ? S.prods.filter(x => !x.cod && !x.kg).sort((a, b) => a.nom.localeCompare(b.nom, 'es')) : [];
  fotoNueva = null;
  abrir(`<form data-f="prod"><h2>${n ? 'Producto nuevo' : esc(p.nom)}</h2>${deEscaneo ? '<p class="sv">Este código no estaba cargado. Completalo una vez y queda para siempre.</p>' : ''}
  <p class="sv" id="delcat" role="status"></p>
  ${sinCod.length ? `<label>¿Es uno que ya tenés cargado?<select id="vincular" name="vincular"><option value="">No, es nuevo</option>${sinCod.map(x => `<option value="${esc(x.id)}">${esc(x.nom)}</option>`).join('')}</select></label>` : ''}
  <div id="datosprod"><label>Nombre<input name="nom" required value="${esc(p.nom)}" autocomplete="off" ${sinCod.length ? '' : 'autofocus'}></label>
  <label class="fotoprod"><span id="verfoto">${foto(p) ? `<img src="${esc(foto(p))}" alt="">` : ''}</span><span class="sec">${foto(p) ? 'Cambiar foto' : 'Agregar foto'}</span><input type="file" id="fotop" accept="image/*" hidden></label>
  <div class="${verCosto ? 'dos' : ''}"><label ${verCosto ? '' : 'hidden'}>Lo que te cuesta<input name="costo" id="pcosto" inputmode="decimal" value="${campo(p.costo)}"></label><label>Valor al público<input name="precio" id="pprecio" required inputmode="decimal" value="${campo(p.precio)}"></label></div>
  <p class="sv num" id="pdif" role="status"></p><p class="sv num" id="delsuper" role="status"></p>
  <div class="dos"><label>Stock<input name="stock" inputmode="decimal" value="${n ? '' : campo(stock(p))}"></label><label>Avisar si quedan<input name="min" inputmode="decimal" value="${campo(p.min)}"></label></div>
  <div class="dos"><label>Rubro<input name="rub" list="rubros" value="${esc(p.rub)}"></label><datalist id="rubros">${rubros.map(r => `<option value="${esc(r)}">`).join('')}</datalist>
  <label>Se vende por<select name="kg" id="pkg"><option value="">Unidad</option><option value="1" ${p.kg ? 'selected' : ''}>Peso (kg)</option></select></label></div>
  ${S.provs.length && controlo() ? `<div class="dos"><label>Proveedor<select name="prov"><option value="">Sin proveedor</option>${proveedores().map(x => `<option value="${esc(x.id)}" ${p.prov === x.id ? 'selected' : ''}>${esc(x.nom)}</option>`).join('')}</select></label><label>Se compra de a<input name="bulto" inputmode="decimal" placeholder="1" value="${p.bulto ? campo(p.bulto) : ''}"></label></div>` : ''}
  <label>Código de barras<input name="cod" inputmode="numeric" value="${esc(p.cod)}" placeholder="Vacío si no tiene"></label>
  <label class="tilde"><input type="checkbox" name="rapido" ${p.rapido ? 'checked' : ''}> Mostrar en los botones rápidos de la venta</label></div>
  <div class="botones"><button type="button" class="sec" data-a="cerrar">Cancelar</button><button class="pri">${deEscaneo ? 'Guardar y agregar' : 'Guardar'}</button></div></form>`,
  async f => {
    if (f.vincular) { const x = prod(f.vincular); poner('prods', x.id, {...x, cod}); cerrar(); return agregar({...x, cod}); }
    const d = {nom: f.nom.trim(), costo: numero(f.costo), precio: numero(f.precio), min: numero(f.min), rub: f.rub.trim() || 'Varios', kg: !!f.kg, cod: f.cod.trim(), rapido: !!f.rapido};
    if (!d.nom || !(d.precio > 0)) return avisar('Hacen falta el nombre y el precio.');
    if (d.cod && S.prods.some(x => x.cod === d.cod && x.id !== p.id)) return avisar('Ese código ya es de otro producto.');
    const hay = numero(f.stock), i = p.id || id('n');
    d.base = n ? hay : hay === stock(p) ? p.base : +(hay + (gastado[p.id] || 0)).toFixed(3); // solo si lo cambió a mano
    if (p.foto) d.foto = p.foto;
    d.prov = f.prov ?? p.prov ?? ''; d.bulto = 'bulto' in f ? Math.max(0, numero(f.bulto)) : p.bulto || 0;
    if (fotoNueva) try { d.foto = Almacen.assets ? (await Almacen.assets.upload(fotoNueva)).id : await aTexto(fotoNueva); } catch (e) { console.error(e); avisar('No se pudo guardar la foto. El producto sí.'); }
    poner('prods', i, d); cerrar(); $('buscar').value = ''; buscar();
    if (deEscaneo) agregar({...d, id: i}); else avisar('Producto guardado.');
  });
  if (verCosto) verDiferencia();
  if (p.cod) { verSuper(p.cod); if (n) completar(p.cod); }
}
function verDiferencia() { // en pesos y sin porcentajes: el reparto de gastos se cuenta en Control
  const c = numero($('pcosto').value), p = numero($('pprecio').value), d = p - c, g = controlo() ? p * parteGastos() : 0, por = $('pkg').value ? 'kilo' : 'unidad';
  $('pdif').innerHTML = !c || !p ? '' : d < 0 ? `Lo vendés a <b>${pesos(-d)}</b> menos de lo que te cuesta.` : !d ? 'Lo vendés a lo mismo que te cuesta.'
    : !g ? `Te deja <b>${pesos(d)}</b> por ${por}, para los gastos y tu ganancia.`
    : d > g ? `Te deja ${pesos(d)} por ${por}. Unos ${pesos(g)} van a los gastos y <b>${pesos(d - g)}</b> son tu ganancia.` : `Te deja ${pesos(d)} por ${por}. Ayuda con los gastos, pero no llega a dejar ganancia.`;
}
let fotoNueva = null;
async function achicar(f) { // cuadrada de 320 px: pesa unos pocos KB y alcanza para reconocer el producto
  const b = await createImageBitmap(f), l = Math.min(b.width, b.height), c = document.createElement('canvas'); c.width = c.height = 320;
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(b, (b.width - l) / 2, (b.height - l) / 2, l, l, 0, 0, 320, 320);
  const w = await new Promise(r => c.toBlob(r, 'image/webp', .8));
  return w.type === 'image/webp' ? w : new Promise(r => c.toBlob(r, 'image/jpeg', .8));
}
function aumento() {
  const rubros = [...new Set(S.prods.map(x => x.rub))].sort();
  abrir(`<form data-f="aum"><h2>Aumentar precios</h2><p class="sv">Sube costo y precio, y redondea el precio a los $50 de arriba (a $10 si vale menos de $500).</p>
  <label>Rubro<select name="rub"><option value="">Todos</option>${rubros.map(r => `<option>${esc(r)}</option>`).join('')}</select></label>
  <label>Aumento %<input name="p" inputmode="decimal" required autofocus placeholder="Por ejemplo, 8"></label>
  <div class="botones"><button type="button" class="sec" data-a="cerrar">Cancelar</button><button class="pri">Aumentar</button></div></form>`,
  f => {
    const k = numero(f.p); if (!(k > 0)) return avisar('Poné el porcentaje de aumento.');
    const l = S.prods.filter(p => !f.rub || p.rub === f.rub);
    cerrar(); avisar('Actualizando precios…');
    Almacen.varios(l.map(p => { const n = p.precio * (1 + k / 100), r = n < 500 ? 10 : 50; return ['prods', p.id, {...p, costo: Math.round(p.costo * (1 + k / 100)), precio: Math.ceil(+(n / r).toFixed(6)) * r}]; }))
      .then(x => x || avisar(`Listo: ${l.length} precios actualizados.`));
  });
}

/* ---------- Carga masiva ---------- */
const COLUMNAS = [['cod', /codigo|barra|ean/], ['nom', /producto|nombre|descrip|articulo/], ['rub', /rubro|categor/], ['costo', /costo/], ['precio', /precio/], ['min', /min|avis/], ['stock', /stock|cantidad|existenc/]];
function leerPlanilla(txt, recargo) {
  const sep = txt.includes('\t') ? '\t' : txt.includes(';') ? ';' : ',';
  const filas = txt.split(/\r?\n/).filter(l => l.trim()).map(l => { // respeta comillas
    const c = ['']; let q = false;
    for (const x of l) if (x === '"') q = !q; else if (x === sep && !q) c.push(''); else c[c.length - 1] += x;
    return c.map(x => x.trim());
  });
  if (!filas.length) return null;
  const cab = {}; filas[0].forEach((t, i) => { const k = COLUMNAS.find(([, r]) => r.test(sinTilde(t))); if (k && !(k[0] in cab)) cab[k[0]] = i; });
  let orden = cab;
  if ('nom' in cab) filas.shift();
  else { const o = /^\d{8,14}$/.test(filas[0][0]) ? ['cod', 'nom', 'rub', 'costo', 'precio', 'stock', 'min'] : ['nom', 'rub', 'costo', 'precio', 'stock', 'min']; orden = Object.fromEntries(o.map((k, i) => [k, i])); }
  const r = {nuevos: 0, cambian: 0, sinPrecio: 0, rotos: 0, lista: []}, vistos = new Map();
  for (const f of filas) {
    const v = k => k in orden ? f[orden[k]] || '' : '', nom = v('nom'); if (!nom) continue;
    let cod = v('cod').replace(/\s/g, ''); if (cod && !/^\d+$/.test(cod)) { r.rotos++; cod = ''; }
    if (cod.length === 12) cod = '0' + cod;
    const costo = numero(v('costo')), precio = numero(v('precio')) || (costo && recargo ? Math.ceil(+(costo * (1 + recargo / 100) / 10).toFixed(6)) * 10 : 0);
    const ya = S.prods.find(p => cod && p.cod === cod) || S.prods.find(p => sinTilde(p.nom) === sinTilde(nom));
    if (!precio && !ya) { r.sinPrecio++; continue; }
    const clave = ya?.id || cod || sinTilde(nom), d = ya ? {...ya} : {id: vistos.get(clave)?.id || id('n'), cod: '', rub: 'Varios', costo: 0, base: 0, min: 0};
    d.nom = nom; if (cod) d.cod = cod; if (v('rub')) d.rub = v('rub'); if (costo) d.costo = costo; if (precio) d.precio = precio;
    if (v('stock')) d.base = +(numero(v('stock')) + (ya ? gastado[ya.id] || 0 : 0)).toFixed(3); if (v('min')) d.min = numero(v('min'));
    if (!vistos.has(clave)) ya ? r.cambian++ : r.nuevos++;
    vistos.set(clave, d);
  }
  r.lista = [...vistos.values()]; return r;
}
function masivo(txt = '') {
  abrir(`<form><h2>Cargar muchos juntos</h2>
  <p class="sv"><b>Desde DOMino Ganancias:</b> tocá «Copiar lista de precios» y pegala acá. Trae producto, rubro, costo y precio.</p>
  <p class="sv"><b>Desde Excel:</b> copiá las celdas con estas columnas: Código, Producto, Rubro, Costo, Precio, Stock, Mínimo. Solo hacen falta Producto y Precio.</p>
  <label>Pegá la lista<textarea name="txt" id="mtxt" rows="5" placeholder="Producto&#9;Rubro&#9;Costo&#9;Precio"></textarea></label>
  <div class="botones"><label class="sec boton">Elegir archivo CSV<input type="file" id="mfile" accept=".csv,.txt,.tsv,text/csv,text/plain" hidden></label><button type="button" class="sec" data-a="encabezado">Copiar encabezado</button></div>
  <label>Si alguno viene sin precio, ¿qué % le sumo al costo?<input name="rec" id="mrec" inputmode="decimal"></label>
  <div id="mver" role="status"></div>
  <div class="botones"><button type="button" class="sec" data-a="cerrar">Cancelar</button><button class="pri" id="mok" disabled>Cargar</button></div></form>`,
  async f => {
    const r = leerPlanilla(f.txt, numero(f.rec)); if (!r?.lista.length) return;
    $('mok').disabled = true;
    const mal = await Almacen.varios(r.lista.map(d => ['prods', d.id, d]), (a, b) => { if ($('mver') && b > 20) $('mver').textContent = `Guardando ${a} de ${b}…`; });
    if (!mal) { cerrar(); avisar(`Listo: ${r.nuevos} nuevos y ${r.cambian} actualizados.`); }
  });
  if (txt) { $('mtxt').value = txt; verMasivo(); }
}
function verMasivo() {
  const r = leerPlanilla($('mtxt').value, numero($('mrec').value)); $('mok').disabled = !r?.lista.length;
  $('mver').innerHTML = !r ? '' : `<p><b>${r.nuevos} nuevos, ${r.cambian} se actualizan.</b>${r.sinPrecio ? ` ${r.sinPrecio} sin precio quedan afuera.` : ''}${r.rotos ? ` ${r.rotos} códigos no se leen: en Excel, poné esa columna como Texto.` : ''}</p>
    <ul class="lista">${r.lista.slice(0, 4).map(d => `<li class="ent num" style="padding:7px 0"><span>${esc(d.nom)}</span><b>${pesos(d.precio)}</b></li>`).join('')}</ul>${r.lista.length > 4 ? `<p class="sv">y ${r.lista.length - 4} más</p>` : ''}`;
}

/* ---------- Clientes: fiado y «Clientes de la casa» ---------- */
const club = () => ({...Club.BASE, activo: false, ...S.config.find(c => c.id === 'club')});
const cli = i => S.clis.find(c => c.id === i);
const primerNombre = c => c.nom.split(/[\s,]/)[0];
const esSocio = c => club().activo && !!c?.cod;
function puntos(c) {
  let x = Almacen.saldos?.puntos[c.id];
  if (!Almacen.saldos) { x = {g: {}, u: {}}; for (const m of S.movs) { const e = m.cli === c.id && Club.efecto(m); if (e) for (const k of ['g', 'u']) x[k][e.k] = (x[k][e.k] || 0) + e[k]; } }
  return Club.cuenta(x, club().vence);
}
const txtPuntos = n => `${n.toLocaleString('es-AR')} ${n === 1 ? 'punto' : 'puntos'}`;
const premios = () => club().premios.map(x => ({...x, nom: prod(x.id)?.nom})).filter(x => x.nom);

// Al cobrar
const socio = () => cli(pago.socio);
const renglonesClub = () => L.venta.map(r => ({rub: prod(r.id)?.rub || 'Otro importe', imp: imp(r)}));
function canjes() {
  const c = socio(), C = club(); if (!esSocio(c)) return [];
  const p = puntos(c).puntos, t = total(L.venta), n = Math.min(Math.floor(p / C.canje), Math.floor(t / C.vale));
  return [...(n > 0 ? [{k: 'v1', p: C.canje, d: C.vale, nom: `${pesos(C.vale)} menos`}] : []), ...(n > 1 ? [{k: 'vn', p: C.canje * n, d: C.vale * n, nom: `${pesos(C.vale * n)} menos`}] : []),
    ...premios().filter(x => p >= x.p && L.venta.some(r => r.id === x.id && !r.kg)).map(x => ({k: 'p' + x.id, p: x.p, d: L.venta.find(r => r.id === x.id).precio, nom: `${x.nom} de regalo`}))];
}
const canjeElegido = () => canjes().find(x => x.k === pago.canje);
const aPagar = () => total(L.venta) - (canjeElegido()?.d || 0);
function pintarSocio() {
  const c = socio(), C = club();
  if (!c) return `<button type="button" class="sec" data-a="socio">${C.activo ? 'Sumarle puntos a un cliente' : 'Elegir cliente'}</button>`;
  const gana = esSocio(c) ? Club.porCompra(C, renglonesClub(), aPagar(), pago.medio, c.cumple) : 0, l = canjes();
  return `<div class="panel socio"><div class="ent"><span><b>${esc(c.nom)}</b><span class="sv" style="display:block">${esSocio(c) ? `Tiene ${txtPuntos(puntos(c).puntos)}${gana ? ` y suma ${gana}` : pago.medio === 'fiado' && !C.fiado ? '. Lo fiado no suma' : ''}` : C.activo ? 'No está anotado para sumar puntos' : 'Cliente de esta venta'}</span></span><button type="button" data-a="sinSocio" aria-label="Quitar a ${esc(c.nom)}">×</button></div>
  ${C.activo && !c.cod ? '<button type="button" class="sec" data-a="anotarSocio">Anotarlo</button>' : ''}
  ${l.length ? `<div class="billetes">${l.map(x => `<button type="button" data-a="canje" data-v="${esc(x.k)}" aria-pressed="${pago.canje === x.k}">${esc(x.nom)}<small>usa ${x.p} puntos</small></button>`).join('')}</div>` : ''}</div>`;
}
const buscarCli = q => { q = sinTilde(q.trim()); const n = Club.tel(q); return S.clis.filter(c => !q || sinTilde(c.nom).includes(q) || (c.cod || '').toLowerCase() === q || (n.length > 3 && Club.tel(c.tel).includes(n))).sort((a, b) => a.nom.localeCompare(b.nom, 'es')); };
const listaSocios = q => buscarCli(q).slice(0, 7).map(c => `<button type="button" class="fila" data-a="esSocio" data-v="${esc(c.id)}"><span><b>${esc(c.nom)}</b></span><span class="der num">${esSocio(c) ? txtPuntos(puntos(c).puntos) : ''}</span></button>`).join('') || '<p class="sv">No está. Anotalo como cliente nuevo.</p>';
function elegirSocio() {
  abrir(`<div class="in"><h2>¿Quién compra?</h2><label>Teléfono, nombre o código<input id="bsocio" type="search" autocomplete="off" autofocus></label><div id="lsocio">${listaSocios('')}</div>
  <div class="botones"><button class="sec" data-a="volverCobro">Volver</button><button class="pri" data-a="anotarSocio">Cliente nuevo</button></div></div>`);
}

// Alta y cambios. «listo» recibe el cliente guardado.
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const mailBien = m => /^[^\s@<>",;]+@[^\s@<>",;]+\.[a-z]{2,}$/i.test(m) && m.length < 120;
function anotar1(c, listo, volver = 'cerrar', escrito = '') {
  const C = club(), nuevo = C.activo && !c?.cod, [mm, dd] = (c?.cumple || '').split('-').map(Number), num = Club.tel(escrito), esTel = num.length >= 6;
  abrir(`<form><h2>${c ? 'Datos de ' + esc(c.nom) : 'Cliente nuevo'}</h2><label>Nombre<input name="nom" required maxlength="60" autocomplete="off" value="${esc(c?.nom || (esTel ? '' : escrito))}"></label>
  <label>Teléfono con característica, sin 0 ni 15<input name="tel" type="tel" inputmode="tel" ${C.activo ? 'required' : ''} autocomplete="off" value="${esc(c?.tel || (esTel ? num : ''))}"></label>
  ${ENTREGAR ? `<label>Mail, para mandarle el ticket (opcional)<input name="mail" type="email" autocomplete="off" value="${esc(c?.mail || '')}"></label>` : `<input type="hidden" name="mail" value="${esc(c?.mail || '')}">`}
  ${C.activo && C.cumple ? `<div class="dos"><label>Cumpleaños (opcional)<select name="dd"><option value="">Día</option>${Array.from({length: 31}, (_, i) => `<option ${dd === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></label><label>Mes<select name="mm"><option value="">Mes</option>${MESES.map((x, i) => `<option value="${i + 1}" ${mm === i + 1 ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div>` : ''}
  ${!c && C.activo && C.invita ? '<label>¿Quién lo trajo? Código o teléfono (opcional)<input name="padrino" autocapitalize="characters" autocomplete="off"></label>' : ''}
  ${c?.acepta ? '' : `<label class="tilde"><input type="checkbox" name="acepta" required><span>Acepta que ${esc(negocio())} guarde estos datos ${C.activo ? 'para sus puntos' : 'para su cuenta'}${ENTREGAR ? ' y sus tickets' : ''}</span></label>`}
  <div class="botones"><button type="button" class="sec" data-a="${volver}">Cancelar</button><button class="pri">Guardar</button></div></form>`,
  f => {
    const nom = f.nom.trim(), tel = Club.tel(f.tel), mail = f.mail.trim(), hoyAlta = hoy(); let padrino = c?.padrino || '';
    if (!nom) return avisar('Poné el nombre.');
    if ((C.activo || tel) && tel.length !== 10) return avisar('El teléfono lleva 10 números: característica y número, sin 0 ni 15.');
    const otro = tel && S.clis.find(x => x.id !== c?.id && Club.tel(x.tel) === tel); if (otro) return avisar(`Ese teléfono ya es de ${otro.nom}.`);
    if (mail && !mailBien(mail)) return avisar('Revisá el mail.');
    if (!f.dd !== !f.mm || (f.dd && +f.dd > new Date(2024, +f.mm, 0).getDate())) return avisar('Revisá el día y el mes del cumpleaños.');
    if (f.padrino?.trim()) {
      const q = f.padrino.trim(), p = S.clis.find(x => x.cod && (x.cod === q.toUpperCase() || (Club.tel(q).length === 10 && Club.tel(x.tel) === Club.tel(q))));
      if (Club.tel(q) === tel) return avisar('Nadie puede traerse a sí mismo.');
      if (!p) return avisar('No encontré a quien lo trajo. Revisá el código o dejalo vacío.');
      if (S.clis.filter(x => x.padrino === p.id && x.alta >= hoyAlta).length >= Club.TOPE) return avisar(`${p.nom} ya trajo a ${Club.TOPE} personas hoy. Es el máximo por día.`);
      padrino = p.id;
    }
    const {id: _, ...antes} = c || {ini: 0}, d = {...antes, nom, tel, mail, padrino, acepta: antes.acepta || Date.now(), alta: antes.alta || Date.now()};
    if (C.activo && C.cumple) d.cumple = f.dd ? f.mm.padStart(2, '0') + '-' + f.dd.padStart(2, '0') : '';
    if (nuevo) { const l = (sinTilde(nom).replace(/[^a-z]/g, '') + 'cli').slice(0, 3).toUpperCase(); do d.cod = l + Math.floor(100 + Math.random() * 900); while (S.clis.some(x => x.cod === d.cod)); }
    const i = c?.id || id('c'); poner('clis', i, d); renovar(i, padrino); esperarCli(i, d.nom).then(() => listo(i));
  });
}
const esperarCli = async (i, nom) => { for (let k = 0; cli(i)?.nom !== nom && k < 60; k++) await new Promise(r => setTimeout(r, 50)); };

// Después de cobrar: regalo de cumpleaños y puntos por haber traído a alguien. Con el código fijo, dos cajas a la vez no lo dan dos veces.
const hoyTxt = f => { const d = new Date(f); return Club.mes(d) + '-' + String(d.getDate()).padStart(2, '0'); };
const darPuntos = (i, c, pts, por, de) => ['movs', i, {t: 'puntos', fecha: Date.now(), total: 0, items: [], cli: c, pts, por, de}];
function trasVenta(v, c) {
  const C = club(), l = []; if (!v.pts) return renovar(c.id);
  if (C.cumple && C.regalo && c.cumple === Club.diaMes(v.fecha)) { const i = `cum-${c.id}-${new Date(v.fecha).getFullYear()}`; if (!S.movs.some(m => m.id === i)) l.push(darPuntos(i, c.id, C.regalo, 'Por tu cumpleaños', v.id)); }
  if (C.invita && c.padrino && !c.trajo && cli(c.padrino)) {
    const h = hoyTxt(v.fecha), dias = [...new Set([...(c.dias || []), h])], ya = dias.length >= Club.COMPRAS;
    if (ya) { let i = `ref-${c.id}-${h}`; while (S.movs.some(m => m.id === i + '-a')) i += 'x'; l.push(darPuntos(i + '-a', c.padrino, C.invita, `Por traer a ${primerNombre(c)}`, v.id), darPuntos(i + '-b', c.id, C.invita, 'Por venir de parte de alguien', v.id)); }
    if (ya || dias.length !== c.dias?.length) { const {id: i, ...d} = c; poner('clis', i, {...d, dias, ...(ya ? {trajo: v.fecha} : {})}); }
  }
  if (l.length) Almacen.varios(l);
  renovar(c.id, c.padrino);
}
function anularVenta(x) {
  poner('movs', x.id, {...x, anulada: true});
  const c = x.cli && cli(x.cli); if (!c) return;
  const de = S.movs.filter(m => m.de === x.id && !m.anulada), h = hoyTxt(x.fecha);
  if (de.length) Almacen.varios(de.map(m => ['movs', m.id, {...m, anulada: true}]));
  const suyo = de.some(m => m.id.startsWith('ref-')), otra = S.movs.some(m => m.t === 'venta' && m.id !== x.id && !m.anulada && m.cli === c.id && m.pts && hoyTxt(m.fecha) === h);
  if ((suyo || !c.trajo) && c.dias?.includes(h) && !otra) { const {id: i, trajo, ...d} = c; poner('clis', i, {...d, dias: c.dias.filter(y => y !== h)}); }
  renovar(c.id, c.padrino);
}

// Tarjeta del cliente
const datosTarjeta = c => { const p = puntos(c), {sin, premios: _, id: __, ...C} = club(); return {neg: negocio(), nom: primerNombre(c), cod: c.cod, p: p.puntos, vencen: p.vencen, C: {...C, sin}, premios: premios().map(x => ({nom: x.nom, p: x.p})), trajo: S.clis.filter(x => x.padrino === c.id).slice(-12).map(x => ({nom: primerNombre(x), ok: !!x.trajo}))}; };
// La tarjeta que ya se mandó se actualiza sola
function renovar(...l) { if (NUBE) setTimeout(() => { const p = [...new Set(l)].map(cli).filter(c => c?.pase && esSocio(c)); if (NUBE.negocio && p.length) NUBE.pases(p.map(c => [c.pase, datosTarjeta(c)])); }, 1500); }
const renovarTodas = () => renovar(...S.clis.filter(c => c.pase).map(c => c.id));
function mandarTarjeta(c) {
  let u = '';
  if (NUBE) {
    const pase = c.pase || Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
    NUBE.pases([[pase, datosTarjeta(c)]]); if (!c.pase) { const {id: i, ...d} = c; poner('clis', i, {...d, pase}); }
    u = `${location.origin}${location.pathname.replace(/[^/]*$/, '')}pase.html?p=${pase}`;
  }
  const C = club(), t = `Hola ${primerNombre(c)}, ya sos cliente de la casa en ${negocio()}. Tenés ${txtPuntos(puntos(c).puntos)}.${u ? ` Tu tarjeta: ${u}` : ''}${C.invita ? ` Si traés a alguien, que diga tu código: ${c.cod}.` : ''}`;
  window.open(enlaceWa(t, c.tel), '_blank', 'noopener');
}

const listaClientes = q => buscarCli(q).map(c => ({c, d: debe(c)})).sort((a, b) => b.d - a.d).slice(0, 80).map(({c, d}) => `<li><button class="fila" data-a="cliente" data-v="${esc(c.id)}"><span><b>${esc(c.nom)}</b><span class="sv">${esSocio(c) ? txtPuntos(puntos(c).puntos) : club().activo ? 'Sin anotar en Clientes de la casa' : c.tel ? esc(c.tel) : 'Sin teléfono'}</span></span><span class="der num">${d > 0 ? pesos(d) + '<small>debe</small>' : ''}</span></button></li>`).join('') || '<li class="vacio" style="color:var(--sv)">No hay clientes con ese nombre o teléfono.</li>';
function pintarFiado() {
  const t = suma(S.clis, c => Math.max(0, debe(c))), C = club();
  $('fiado').innerHTML = `<div><h2>Clientes</h2><p class="sv">Te deben en total</p><p class="grande num">${pesos(t)}</p></div>
  <div class="panel"><b>Clientes de la casa</b><p class="sv">${C.activo ? `${(n => n === 1 ? '1 anotado' : n + ' anotados')(S.clis.filter(esSocio).length)}. ${C.canje} puntos valen ${pesos(C.vale)}.` : 'Puntos por comprar y por traer a alguien, para que vuelvan.'}</p>${controlo() ? `<button class="sec" data-a="club">${C.activo ? 'Cambiar las reglas' : 'Activarlo'}</button>` : ''}</div>
  <div class="ancho barracli">${S.clis.length > 5 ? '<input id="bcli" type="search" placeholder="Buscar por nombre o teléfono" aria-label="Buscar cliente" autocomplete="off">' : ''}<button class="pri" data-a="clienteNuevo">Cliente nuevo</button></div>
  <ul class="lista" id="lcli">${S.clis.length ? listaClientes('') : '<li class="vacio" style="color:var(--sv)">Todavía no hay clientes.</li>'}</ul>`;
}
function cliente(c) {
  const d = debe(c), C = club(), s = esSocio(c), p = s && puntos(c), m = S.movs.filter(x => x.cli === c.id && !x.anulada && x.t !== 'ingreso').sort((a, b) => b.fecha - a.fecha).slice(0, 6);
  const pts = x => { const n = (+x.pts || 0) - (x.canje?.p || 0); return s && n ? `<small class="sv">${n > 0 ? '+' : ''}${txtPuntos(n)}</small>` : ''; };
  abrir(`<form data-f="cli"><div class="ent" style="align-items:baseline"><h2>${esc(c.nom)}</h2>${d ? `<span class="grande num">${pesos(d)}</span>` : ''}</div>
  ${s ? `<div class="panel"><div class="ent num"><span>Clientes de la casa</span><b>${txtPuntos(p.puntos)}</b></div>${Club.pronto(p.vencen) ? `<p class="sv">${p.vencen.p} vencen al terminar ${Club.mesTxt(p.vencen.mes)}.</p>` : ''}
    ${c.padrino && cli(c.padrino) ? `<p class="sv">Vino de parte de ${esc(cli(c.padrino).nom)}. ${c.trajo ? 'Ya sumaron los dos.' : `Compró en ${(c.dias || []).length} de ${Club.COMPRAS} días.`}</p>` : ''}
    <div class="botones"><button type="button" class="pri" data-a="tarjeta" data-v="${esc(c.id)}">Mandarle la tarjeta</button><button type="button" class="sec" data-a="verTarjeta" data-v="${esc(c.id)}">Verla</button></div></div>`
    : C.activo ? `<button type="button" class="sec" data-a="datosCli" data-v="${esc(c.id)}">Anotarlo en Clientes de la casa</button>` : ''}
  ${m.length ? `<ul class="lista">${m.map(x => `<li class="ent num" style="padding:9px 0"><span>${dia(x.fecha)}, ${x.t === 'puntos' ? esc(x.por) : x.t === 'cobro' ? 'pagó' : x.medio === 'fiado' ? 'se llevó fiado' : 'compró'}</span><b style="text-align:right">${x.t === 'puntos' ? '' : (x.t === 'cobro' ? '-' : '') + pesos(x.total)} ${pts(x)}</b></li>`).join('')}</ul>` : ''}
  ${d > 0 ? `<div class="dos"><label>¿Cuánto paga?<input name="m" inputmode="numeric" required value="${d}"></label><label>Medio<select name="medio"><option value="efectivo">Efectivo</option><option value="transferencia">Transferencia</option></select></label></div>
  <a class="sec" target="_blank" rel="noopener" style="min-height:50px" href="${esc(enlaceWa(`Hola, ¿cómo va? Te paso el saldo de tu cuenta en ${negocio()}: ${pesos(d)}. ¡Gracias!`, c.tel))}">Avisarle el saldo por WhatsApp</a>` : ''}
  <div class="botones"><button type="button" class="sec" data-a="datosCli" data-v="${esc(c.id)}">Cambiar datos</button>${s && controlo() ? `<button type="button" class="sec" data-a="ajustarPuntos" data-v="${esc(c.id)}">Corregir puntos</button>` : ''}</div>
  <div class="botones"><button type="button" class="${d > 0 ? 'sec' : 'pri'}" data-a="cerrar">Cerrar</button>${d > 0 ? '<button class="pri">Registrar pago</button>' : ''}</div>
  ${controlo() ? `<button type="button" class="peligro" data-a="borrarCli" data-v="${esc(c.id)}">Borrar a este cliente</button>` : ''}</form>`,
  f => {
    const x = numero(f.m); if (!(x > 0) || x > d) return avisar(`El pago tiene que ser de hasta ${pesos(d)}.`);
    poner('movs', id('k'), {t: 'cobro', fecha: Date.now(), cli: c.id, total: x, medio: f.medio, caja: enCaja() ? L.caja : ''}); cerrar(); avisar('Pago registrado.');
  });
}

// Reglas del club, solo para quien controla
function abrirClub() {
  const C = club(), nuevo = !S.config.some(c => c.id === 'club'), rub = [...new Set([...S.prods.map(p => p.rub), 'Otro importe', ...C.sin])].sort((a, b) => a.localeCompare(b, 'es')), sin = r => nuevo ? C.sin.includes(r) || /cigar|tabac|carga|sube/i.test(sinTilde(r)) : C.sin.includes(r);
  const num = (n, t, v) => `<label>${t}<input name="${n}" inputmode="numeric" value="${v}"></label>`;
  abrir(`<form id="fclub"><h2>Clientes de la casa</h2><label class="tilde"><input type="checkbox" name="activo" ${C.activo || nuevo ? 'checked' : ''}><span>Sumar puntos en esta caja</span></label>
  <h3>Por comprar</h3>${num('cada', 'Un punto cada estos pesos', C.cada)}<div class="dos">${num('canje', 'Puntos para canjear', C.canje)}${num('vale', 'Descuento en pesos', C.vale)}</div><p class="panel" id="cuesta"></p>
  <h3>Por traer a alguien</h3>${num('invita', 'Puntos para cada uno, 0 para no usarlo', C.invita)}<p class="sv">Se acreditan cuando el nuevo hizo compras que suman puntos en ${Club.COMPRAS} días distintos.</p>
  <h3>Cumpleaños</h3><label class="tilde"><input type="checkbox" name="cumple" ${C.cumple ? 'checked' : ''}><span>Puntos dobles todo el mes</span></label>${num('regalo', 'Regalo si compra ese día, en puntos', C.regalo)}
  <h3>Rubros que no suman</h3><p class="sv">Marcá los que te dejan poco, como cigarrillos o cargas.</p><div class="rubsin">${rub.map(r => `<label class="tilde"><input type="checkbox" name="sin" value="${esc(r)}" ${sin(r) ? 'checked' : ''}><span>${esc(r)}</span></label>`).join('')}</div>
  <label class="tilde"><input type="checkbox" name="fiado" ${C.fiado ? 'checked' : ''}><span>Lo fiado también suma</span></label>
  <h3>Productos de regalo</h3><p class="sv">Hasta tres. Se canjean al cobrar, con el producto ya en la cuenta.</p>${[0, 1, 2].map(i => { const x = C.premios[i]; return `<div class="gasto"><select name="pr${i}" aria-label="Producto de regalo ${i + 1}"><option value="">Ninguno</option>${S.prods.filter(p => !p.kg).sort((a, b) => a.nom.localeCompare(b.nom, 'es')).map(p => `<option value="${esc(p.id)}" ${x?.id === p.id ? 'selected' : ''}>${esc(p.nom)}</option>`).join('')}</select><input name="pp${i}" inputmode="numeric" aria-label="Puntos del regalo ${i + 1}" placeholder="Puntos" value="${x?.p || ''}"></div>`; }).join('')}
  <label>Los puntos duran<select name="vence">${[[6, '6 meses'], [12, '12 meses'], [24, '24 meses'], [0, 'No vencen']].map(([v, t]) => `<option value="${v}" ${C.vence === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
  <div class="botones"><button type="button" class="sec" data-a="cerrar">Cancelar</button><button class="pri">Guardar</button></div></form>`,
  (f, form) => {
    const n = k => Math.round(numero(f[k])), d = {activo: !!f.activo, cada: n('cada'), canje: n('canje'), vale: n('vale'), invita: Math.max(0, n('invita')), cumple: !!f.cumple, regalo: Math.max(0, n('regalo')), vence: +f.vence, fiado: !!f.fiado, sin: new FormData(form).getAll('sin')};
    if (!(d.cada > 0 && d.canje > 0 && d.vale > 0)) return avisar('Los pesos por punto, los puntos y el descuento tienen que ser mayores que cero.');
    d.premios = [0, 1, 2].filter(i => f['pr' + i]).map(i => ({id: f['pr' + i], p: n('pp' + i)})); if (d.premios.some(x => !(x.p > 0))) return avisar('Falta poner cuántos puntos cuesta un regalo.');
    poner('config', 'club', d); renovarTodas(); cerrar(); avisar(d.activo ? 'Listo. Al cobrar vas a poder sumarle puntos al cliente.' : 'Guardado. El club queda apagado.');
  });
  verClub();
}
function verClub() {
  const f = Object.fromEntries(new FormData($('fclub'))), pc = numero(f.vale) / (numero(f.canje) * numero(f.cada)) * 100;
  $('cuesta').textContent = isFinite(pc) && pc > 0 ? `Le devolvés el ${cant(+pc.toFixed(1))} % de lo que compra: por cada ${pesos(10000)}, ${pesos(pc * 100)}.${pc > 5 ? ' Es mucho para un kiosco: fijate que no se coma tu ganancia.' : ''}` : 'Completá los tres números.';
}
function panelClub(v) {
  const C = club(); if (!C.activo) return '';
  const l = S.clis.filter(esSocio), p = suma(l, c => Math.max(0, puntos(c).puntos)), con = v.filter(m => m.cli && m.pts), por = {}; con.forEach(m => por[m.cli] = (por[m.cli] || 0) + 1);
  const top = Object.entries(por).filter(([i]) => cli(i)).sort((a, b) => b[1] - a[1]).slice(0, 4);
  return `<div class="ancho"><h3>Clientes de la casa</h3><div class="totales num" style="margin-top:12px"><div><strong>${pesos(suma(v, m => m.canje?.d || 0))}</strong><span class="sv">descontado en este período</span></div><div><strong>${l.length}</strong><span class="sv">anotados, ${l.filter(c => c.alta >= desde()).length} nuevos</span></div><div><strong>${pesos(p / C.canje * C.vale)}</strong><span class="sv">por descontar si usan todo</span></div></div>
  <ul class="lista">${top.map(([i, n]) => `<li><button class="fila" data-a="cliente" data-v="${esc(i)}"><span><b>${esc(cli(i).nom)}</b></span><span class="der num">${n} ${n === 1 ? 'compra' : 'compras'}</span></button></li>`).join('')}</ul></div>`;
}

/* ---------- Pedidos a proveedores ---------- */
const compras = () => ({...Compras.BASE, ...S.config.find(c => c.id === 'compras')});
const prov = i => S.provs.find(x => x.id === i);
const proveedores = () => [...S.provs].sort((a, b) => a.nom.localeCompare(b.nom, 'es'));
const enCamino = () => S.pedidos.filter(x => x.estado === 'enviado').sort((a, b) => a.fecha - b.fecha);
const nProd = n => n === 1 ? '1 producto' : `${n} productos`;
// Lo que falta de cada proveedor. Lo que ya está pedido no se vuelve a pedir hasta que llegue.
function porPedir() {
  const C = compras(), r = Compras.ritmo(S.movs), pedido = new Set(enCamino().flatMap(x => x.items.map(i => i.id))), l = {};
  for (const p of S.prods) if (!pedido.has(p.id)) (l[prov(p.prov) ? p.prov : ''] ||= []).push({p, hay: stock(p), porDia: r[p.id] || 0});
  return {sin: (l[''] || []).filter(x => Compras.falta(x.p, x.hay, x.porDia)).length, provs: proveedores().map(x => ({x, ...Compras.armar(l[x.id] || [], C, x)})).filter(x => x.items.length)};
}
const costoDe = l => suma(l, i => i.q * i.costo);
function panelCompras() {
  if (!compras().activo) return '';
  const {sin, provs} = porPedir(), van = enCamino(), listos = provs.filter(x => x.listo), esperan = provs.filter(x => !x.listo);
  const fila = (a, v, t, s, der) => `<li><button class="fila" data-a="${a}" data-v="${esc(v)}"><span><b>${esc(t)}</b><span class="sv">${s}</span></span><span class="der num">${der}</span></button></li>`;
  const junta = (...l) => l.filter(Boolean).join('. ');
  return `<div class="ancho"><div class="cab"><h3>Pedidos a proveedores</h3><button class="sec" data-a="compras">Configurar</button></div><ul class="lista">
  ${listos.map(o => fila('pedir', o.x.id, o.x.nom, junta(nProd(o.items.length), Compras.visita(o.x.dias)), `${costoDe(o.items) ? pesos(costoDe(o.items)) : ''}<small><span class="mas">Ver y mandar</span></small>`)).join('')}
  ${esperan.map(o => fila('pedir', o.x.id, o.x.nom, junta(`${o.items.length === 1 ? 'Va' : 'Van'} ${o.items.length} de ${nProd(o.min)}`, Compras.visita(o.x.dias)), '<span class="mas">Pedir igual</span>')).join('')}
  ${van.map(o => fila('recibir', o.id, o.nom, `En camino, pedido el ${dia(o.fecha)}. ${nProd(o.items.length)}`, '<span class="mas">Recibir</span>')).join('')}
  ${sin ? fila('compras', '', `${nProd(sin)} sin proveedor`, 'Por reponer, pero no sé a quién pedirlos', '<span class="mas">Elegir</span>') : ''}
  ${provs.length || van.length || sin ? '' : `<li class="vacio" style="color:var(--sv)">${S.provs.length ? 'No falta nada por ahora.' : 'Cargá tus proveedores en Configurar y los pedidos se arman solos.'}</li>`}</ul></div>`;
}
function abrirCompras() {
  const C = compras(), nuevo = !S.config.some(c => c.id === 'compras'), num = (n, t) => `<label>${t}<input name="${n}" inputmode="numeric" required value="${C[n]}"></label>`;
  const de = i => S.prods.filter(p => p.prov === i).length;
  abrir(`<form id="fcompras"><h2>Pedidos a proveedores</h2><label class="tilde"><input type="checkbox" name="activo" ${C.activo || nuevo ? 'checked' : ''}><span>Armar los pedidos solos cuando baja el stock</span></label>
  <p class="sv">La caja junta lo que falta de cada proveedor. Nada se manda hasta que vos lo revisás.</p>
  <h3>Cuántos productos lleva un pedido</h3><div class="dos">${num('min', 'Mínimo')}${num('max', 'Máximo')}</div><p class="sv">Con menos del mínimo te espera, y podés tocar «Pedir igual». Lo que pasa del máximo queda para el próximo.</p>
  ${num('cubre', 'Comprar para cuántos días')}
  <label>Tu mail, para que te contesten<input name="mail" type="email" autocomplete="email" value="${esc(C.mail || (nuevo && NUBE?.cuenta) || '')}"></label>
  <h3>Proveedores</h3><ul class="lista">${proveedores().map(x => `<li><button type="button" class="fila" data-a="prov" data-v="${esc(x.id)}"><span><b>${esc(x.nom)}</b><span class="sv">${nProd(de(x.id))}</span></span><span class="der"><span class="mas">Cambiar</span></span></button></li>`).join('') || '<li class="sv">Todavía no cargaste ninguno.</li>'}</ul>
  <button type="button" class="sec" data-a="prov" data-v="">Agregar proveedor</button>
  <div class="botones"><button type="button" class="sec" data-a="cerrar">Cancelar</button><button class="pri">Guardar</button></div></form>`,
  f => { if (guardarCompras(f)) { cerrar(); avisar(f.activo ? 'Listo. Los pedidos aparecen en Control.' : 'Guardado. Los pedidos quedan apagados.'); } });
}
function guardarCompras(f) {
  const n = k => Math.round(numero(f[k])), d = {activo: !!f.activo, min: n('min'), max: n('max'), cubre: n('cubre'), mail: f.mail.trim()};
  if (!(d.min > 0 && d.cubre > 0)) return avisar('El mínimo y los días tienen que ser mayores que cero.');
  if (d.max < d.min) return avisar('El máximo no puede ser menor que el mínimo.');
  if (d.mail && !mailBien(d.mail)) return avisar('Revisá el mail.');
  poner('config', 'compras', d); return true;
}
function abrirProv(i) {
  const x = prov(i) || {nom: '', tel: '', mail: '', dias: [], min: 0, max: 0}, C = compras();
  abrir(`<form><h2>${i ? esc(x.nom) : 'Proveedor nuevo'}</h2><label>Nombre<input name="nom" required maxlength="60" autocomplete="off" value="${esc(x.nom)}" ${i ? '' : 'autofocus'}></label>
  <label>WhatsApp<input name="tel" type="tel" autocomplete="off" value="${esc(x.tel)}"></label><label>Mail<input name="mail" type="email" autocomplete="off" value="${esc(x.mail)}"></label>
  <h3>Qué días pasa</h3><div class="rubsin">${[1, 2, 3, 4, 5, 6, 0].map(d => `<label class="tilde"><input type="checkbox" name="dias" value="${d}" ${x.dias.includes(d) ? 'checked' : ''}><span>${Compras.DIAS[d][0].toUpperCase() + Compras.DIAS[d].slice(1)}</span></label>`).join('')}</div>
  <h3>Productos por pedido</h3><p class="sv">Solo si con este proveedor es distinto.</p><div class="dos"><label>Mínimo<input name="min" inputmode="numeric" placeholder="${C.min}" value="${x.min || ''}"></label><label>Máximo<input name="max" inputmode="numeric" placeholder="${C.max}" value="${x.max || ''}"></label></div>
  <div class="botones"><button type="button" class="sec" data-a="compras">Volver</button><button class="pri">${i ? 'Guardar' : 'Guardar y elegir productos'}</button></div>
  ${i ? `<button type="button" class="sec" data-a="prodsProv" data-v="${esc(i)}">Elegir qué productos trae</button><button type="button" class="peligro" data-a="borrarProv" data-v="${esc(i)}">Borrar a este proveedor</button>` : ''}</form>`,
  async (f, form) => {
    const n = k => Math.max(0, Math.round(numero(f[k]))), d = {nom: f.nom.trim(), tel: f.tel.trim(), mail: f.mail.trim(), min: n('min'), max: n('max'), dias: new FormData(form).getAll('dias').map(Number)};
    if (!d.nom) return avisar('Falta el nombre.');
    if (d.mail && !mailBien(d.mail)) return avisar('Revisá el mail.');
    if (d.max && d.max < (d.min || C.min)) return avisar('El máximo no puede ser menor que el mínimo.');
    const k = i || id('d'); poner('provs', k, d);
    for (let j = 0; prov(k)?.nom !== d.nom && j < 60; j++) await new Promise(r => setTimeout(r, 50));
    if (!prov(k)) return;
    i ? abrirCompras() : elegirProds(k); avisar('Proveedor guardado.');
  });
}
function elegirProds(i) {
  const x = prov(i), g = {}; for (const p of [...S.prods].sort((a, b) => a.nom.localeCompare(b.nom, 'es'))) (g[p.rub] ||= []).push(p);
  abrir(`<form><h2 tabindex="-1" autofocus>Qué trae ${esc(x.nom)}</h2><p class="sv">Tocá un rubro para ver sus productos.</p>
  ${S.prods.length > 12 ? '<input id="bprov" type="search" placeholder="Buscar producto" aria-label="Buscar producto" autocomplete="off">' : ''}
  <div class="traen">${Object.entries(g).sort((a, b) => a[0].localeCompare(b[0], 'es')).map(([r, l]) => { const n = l.filter(p => p.prov === i).length; return `<details><summary><b>${esc(r)}</b><span class="sv num">${n} de ${l.length}</span></summary><label class="tilde"><input type="checkbox" data-rubro ${n === l.length ? 'checked' : ''}><span>Todo el rubro</span></label>${l.map(p => { const o = p.prov !== i && prov(p.prov); return `<label class="tilde" data-n="${esc(sinTilde(p.nom))}"><input type="checkbox" name="p" value="${esc(p.id)}" ${p.prov === i ? 'checked' : ''}><span>${esc(p.nom)}${o ? `<small class="sv">Hoy lo trae ${esc(o.nom)}</small>` : ''}</span></label>`; }).join('')}</details>`; }).join('') || '<p class="sv">Todavía no hay productos cargados.</p>'}</div>
  <div class="botones"><button type="button" class="sec" data-a="prov" data-v="${esc(i)}">Volver</button><button class="pri">Guardar</button></div></form>`,
  async (f, form) => {
    const si = new Set(new FormData(form).getAll('p')), l = S.prods.filter(p => si.has(p.id) !== (p.prov === i)).map(({id: k, ...p}) => ['prods', k, {...p, prov: si.has(k) ? i : ''}]);
    if (l.length) await Almacen.varios(l);
    for (let j = 0; l.some(([, k, d]) => prod(k) && prod(k).prov !== d.prov) && j < 60; j++) await new Promise(r => setTimeout(r, 50));
    abrirCompras(); avisar(`${x.nom}: ${nProd(si.size)}.`);
  });
}
function filtrarProv(q) {
  q = sinTilde(q.trim());
  $('dlg').querySelectorAll('.traen details').forEach(d => { let n = 0; d.querySelectorAll('[data-n]').forEach(l => { l.hidden = !!q && !l.dataset.n.includes(q); n += !l.hidden; }); d.hidden = !n; d.open = !!q; });
}
// El pedido que se está revisando. Recién se guarda cuando se manda.
let pedido;
function pedir(i) {
  const x = prov(i), o = porPedir().provs.find(y => y.x.id === i); if (!x || !o) return avisar('Ya no falta nada de este proveedor.');
  pedido = {id: id('o'), prov: i, items: o.items, quedan: o.quedan, max: o.max, nota: ''}; pintarPedido();
}
function pintarPedido() {
  const x = prov(pedido.prov), otros = S.prods.filter(p => p.prov === x.id && !pedido.items.some(i => i.id === p.id)).sort((a, b) => a.nom.localeCompare(b.nom, 'es'));
  abrir(`<form id="fpedido"><h2 tabindex="-1" autofocus>Pedido para ${esc(x.nom)}</h2>${Compras.visita(x.dias) ? `<p class="sv">${Compras.visita(x.dias)}.</p>` : ''}
  <ul class="lista cuanto">${pedido.items.map(i => { const p = prod(i.id); return `<li><label><span><b>${esc(i.nom)}</b><span class="sv num">${p ? `Quedan ${cant(stock(p))} ${uni(p)}` : ''}${p?.bulto > 1 ? `, viene de a ${cant(p.bulto)}` : ''}</span></span><input name="q-${esc(i.id)}" inputmode="decimal" value="${campo(i.q)}" aria-label="Cantidad de ${esc(i.nom)}"><i>${i.kg ? 'kg' : 'u.'}</i></label></li>`; }).join('')}</ul>
  <p class="sv">Poné 0 en lo que no quieras pedir.${pedido.quedan ? ` Por el máximo de ${pedido.max}, ${pedido.quedan === 1 ? 'queda 1 producto' : `quedan ${pedido.quedan} productos`} para el próximo.` : ''}</p>
  ${otros.length ? `<label>Sumar otro producto<select id="sumarp"><option value="">Elegir</option>${otros.map(p => `<option value="${esc(p.id)}">${esc(p.nom)}</option>`).join('')}</select></label>` : ''}
  <label>Nota para el proveedor<input name="nota" maxlength="200" autocomplete="off" value="${esc(pedido.nota)}"></label>${x.mail && NUBE && !compras().mail ? `<label>Tu mail, para que te conteste<input name="mio" type="email" autocomplete="email" value="${esc(pedido.mio ?? NUBE.cuenta ?? '')}"></label>` : ''}<p class="panel num" id="sumap" role="status"></p>
  <button type="button" class="${x.mail && !x.tel ? 'sec' : 'pri'}" data-a="pedidoWa">Mandar por WhatsApp</button>${x.mail ? `<button type="button" class="${x.tel ? 'sec' : 'pri'}" data-a="pedidoMail">Mandar por mail</button>` : ''}
  <button type="button" class="sec" data-a="cerrar">Ahora no</button></form>`, () => {});
  verPedido();
}
function leerPedido() {
  const f = Object.fromEntries(new FormData($('fpedido')));
  pedido.nota = f.nota.trim(); if ('mio' in f) pedido.mio = f.mio.trim(); for (const i of pedido.items) i.q = Math.max(0, numero(f['q-' + i.id]));
  return pedido.items.filter(i => i.q > 0);
}
function verPedido() {
  const l = leerPedido(), sin = l.filter(i => !i.costo).length, t = costoDe(l);
  $('sumap').textContent = !l.length ? 'El pedido está vacío.' : `${nProd(l.length)}${t ? `, unos ${pesos(t)} según tus costos` : ''}${sin && t ? `. Falta el costo de ${sin}` : ''}.`;
}
function sumarAlPedido(i) {
  const p = prod(i); if (!p) return;
  leerPedido(); pedido.items.push({id: p.id, nom: p.nom, kg: !!p.kg, costo: p.costo, q: Compras.cuanto(p, stock(p), Compras.ritmo(S.movs)[p.id] || 0, compras().cubre)}); pintarPedido();
}
function anotarPedido(por) { // queda en camino: no se vuelve a pedir lo mismo hasta recibirlo o cancelarlo
  const items = leerPedido(); if (!items.length) { avisar('El pedido está vacío.'); return null; }
  const d = {prov: pedido.prov, nom: prov(pedido.prov).nom, fecha: Date.now(), estado: 'enviado', por, quien: yo().nom, nota: pedido.nota, items};
  poner('pedidos', pedido.id, d); return d;
}
const ERRORES_PEDIDO = {tope: 'Ya se mandaron todos los mails de hoy. Mandalo por WhatsApp.', repetido: 'Este pedido ya se mandó.', mail: 'Revisá el mail de este proveedor.', responder: 'Poné tu mail en Configurar, para que el proveedor te conteste.', permiso: 'Este equipo no tiene permiso para mandar mails.',
  venta: 'El script de los mails todavía es la versión anterior y no conoce los pedidos. Mandalo por WhatsApp.', remitente: 'El script de los mails no puede mandar desde esa cuenta. Mandalo por WhatsApp.', pedido: 'El pedido todavía no llegó a la base. Probá de nuevo en unos segundos.'};
async function pedidoMail(b) {
  const x = prov(pedido.prov), yoMail = compras().mail || (leerPedido(), pedido.mio);
  if (!NUBE || !window.CORREO) {
    const d = anotarPedido('mail'); if (!d) return;
    const a = document.createElement('a'); a.href = `mailto:${encodeURIComponent(x.mail).replace('%40', '@')}?subject=${encodeURIComponent('Pedido de ' + negocio())}&body=${encodeURIComponent(Compras.texto(negocio(), d, datosNeg().dir).replace(/\*/g, ''))}`; a.click(); cerrar(); return avisar('Abrí tu mail con el pedido escrito. Quedó anotado en camino.');
  }
  if (!yoMail || !mailBien(yoMail)) { $('fpedido').mio?.focus(); return avisar('Poné tu mail, para que el proveedor te conteste.'); }
  if (!navigator.onLine) return avisar('Para mandar por mail hace falta internet.');
  const este = pedido; if (!anotarPedido('mail')) return;
  if (!compras().mail) { const {id: _, ...d} = compras(); poner('config', 'compras', {...d, mail: yoMail}); }
  b.disabled = true; b.textContent = 'Mandando el pedido…'; avisar('Mandando el pedido…'); let error = '';
  try {
    await NUBE.subido();
    const r = await (await fetch(window.CORREO, {method: 'POST', body: JSON.stringify({ficha: await NUBE.ficha(), n: NUBE.negocio, ped: este.id})})).json();
    if (!r.ok) error = ERRORES_PEDIDO[r.error] || `No se pudo mandar por mail (${r.error || 'sin detalle'}). Mandalo por WhatsApp.`;
  } catch (e) { console.error('pedido', e.code || e.message); error = 'No se pudo confirmar el envío. Revisá la conexión y probá de nuevo.'; }
  b.disabled = false; b.textContent = 'Mandar por mail';
  if (error) { poner('pedidos', este.id, null); return avisar(error); }
  if (pedido === este) cerrar(); avisar(`Pedido mandado por mail a ${x.mail}.`);
}
function recibir(i) {
  const l = enCamino(), o = i ? l.find(x => x.id === i) : l.length === 1 && l[0];
  if (!o) return l.length ? abrir(`<div class="in"><h2>¿Cuál llegó?</h2><ul class="lista">${l.map(x => `<li><button class="fila" data-a="recibir" data-v="${esc(x.id)}"><span><b>${esc(x.nom)}</b><span class="sv">Pedido el ${dia(x.fecha)}</span></span><span class="der num">${nProd(x.items.length)}</span></button></li>`).join('')}</ul><button class="sec" data-a="cerrar">Cerrar</button></div>`) : avisar('Ese pedido ya se recibió.');
  abrir(`<form><h2 tabindex="-1" autofocus>Llegó de ${esc(o.nom)}</h2><p class="sv">Pedido el ${dia(o.fecha)}${o.quien ? ` por ${esc(o.quien)}` : ''}. Corregí lo que vino distinto y poné 0 en lo que no trajo.</p>
  <ul class="lista cuanto">${o.items.map(x => `<li><label><span><b>${esc(x.nom)}</b><span class="sv num">Se pidieron ${cant(x.q)}</span></span><input name="q-${esc(x.id)}" inputmode="decimal" value="${campo(x.q)}" aria-label="Cuánto llegó de ${esc(x.nom)}"><i>${x.kg ? 'kg' : 'u.'}</i></label></li>`).join('')}</ul>
  <div class="botones"><button type="button" class="sec" data-a="cerrar">Todavía no</button><button class="pri">Sumar al stock</button></div>
  ${controlo() ? `<button type="button" class="peligro" data-a="cancelarPedido" data-v="${esc(o.id)}">Cancelar este pedido</button>` : ''}</form>`,
  f => {
    if (!enCamino().some(x => x.id === o.id)) { cerrar(); return avisar('Ese pedido ya se recibió en otro equipo.'); }
    const llego = Object.fromEntries(o.items.map(x => [x.id, Math.max(0, numero(f['q-' + x.id]))])), items = o.items.filter(x => llego[x.id] && prod(x.id)).map(x => ({id: x.id, nom: x.nom, q: llego[x.id]}));
    if (!items.length) return avisar('Si no llegó nada, dejalo en camino o cancelalo.');
    const {id: k, ...d} = o, fecha = Date.now();
    // el ingreso lleva el número del pedido: si dos equipos lo reciben a la vez, el servidor acepta uno solo
    Almacen.varios([['movs', 'rec-' + k, {t: 'ingreso', fecha, total: 0, caja: L.caja, items}], ['pedidos', k, {...d, estado: 'recibido', llego, recibio: yo().nom, fechaRec: fecha}]]);
    cerrar(); avisar(`Stock actualizado: ${nProd(items.length)}.`);
  });
}
const ACOMPRAS = {
  compras: abrirCompras, pedir, recibir, prodsProv: elegirProds,
  prov(v) { const f = $('fcompras'); if (f && !guardarCompras(Object.fromEntries(new FormData(f)))) return; abrirProv(v); }, // lo escrito en la configuración no se pierde
  borrarProv(v, b) {
    if (enCamino().some(x => x.prov === v)) return avisar('Tiene un pedido en camino. Recibilo o cancelalo antes.');
    if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Sus productos quedan sin proveedor. Tocá de nuevo'; return; }
    poner('provs', v, null); cerrar(); avisar('Proveedor borrado.');
  },
  pedidoWa() {
    const x = prov(pedido.prov), d = anotarPedido('whatsapp'); if (!d) return;
    window.open(enlaceWa(Compras.texto(negocio(), d, datosNeg().dir), x.tel), '_blank', 'noopener'); cerrar(); avisar('Quedó anotado en camino. Si no lo mandaste, cancelalo.');
  },
  pedidoMail(v, b) { pedidoMail(b); },
  cancelarPedido(v, b) {
    if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Avisale vos al proveedor. Tocá de nuevo para cancelarlo'; return; }
    const {id: k, ...d} = S.pedidos.find(x => x.id === v); poner('pedidos', k, {...d, estado: 'cancelado'}); cerrar(); avisar('Pedido cancelado. Lo que falta vuelve a la lista.');
  }
};

/* ---------- Datos y logo del negocio ---------- */
let logoNuevo;
function verLogo(l) { $('verlogo').innerHTML = l ? `<img src="${esc(l.src)}" alt="Logo de ${esc(negocio())}">` : ''; $('elegirlogo').textContent = l ? 'Cambiar logo' : 'Elegir logo'; $('sinlogo').hidden = !l; }
function abrirNegocio() {
  const n = datosNeg(); logoNuevo = n.logo || null;
  abrir(`<form id="fnegocio"><h2 tabindex="-1" autofocus>Datos de tu negocio</h2>
  <p class="sv">El logo, el nombre, la dirección y el teléfono salen en ${ENTREGAR ? 'el ticket y en ' : ''}los pedidos a proveedores.</p>
  <div class="logo"><div id="verlogo"></div><label class="sec"><span id="elegirlogo"></span><input type="file" id="flogo" accept="image/*" hidden></label><button type="button" class="sec" id="sinlogo" data-a="sinLogo">Quitar</button></div>
  <label>Nombre<input name="nom" required maxlength="60" autocomplete="off" value="${esc(negocio())}"></label>
  <label>Dirección<input name="dir" maxlength="80" autocomplete="off" value="${esc(n.dir || '')}"></label>
  <label>WhatsApp o teléfono<input name="tel" type="tel" maxlength="30" autocomplete="off" value="${esc(n.tel || '')}"></label>
  <label>CUIT, opcional<input name="cuit" inputmode="numeric" maxlength="13" autocomplete="off" value="${esc(n.cuit || '')}"></label><p class="sv">Sale únicamente en los pedidos, para que el proveedor te facture.</p>
  <label class="color">Color de los pedidos por mail<input name="color" type="color" value="${esc(n.color || '#123a3b')}"></label>
  <div class="botones"><button type="button" class="sec" data-a="cerrar">Cancelar</button><button class="pri">Guardar</button></div></form>`,
  f => {
    if (f.cuit.trim() && !Negocio.cuitBien(f.cuit)) return avisar('Revisá el CUIT: hay un número que no coincide.');
    const {id: _, ...d} = datosNeg();
    poner('config', 'negocio', {...d, nom: f.nom.trim() || 'Mi negocio', dir: f.dir.trim(), tel: f.tel.trim(), cuit: Negocio.cuit(f.cuit), color: Negocio.legible(f.color), logo: logoNuevo && {src: logoNuevo.src, w: logoNuevo.w, h: logoNuevo.h}});
    cerrar(); $('neg').textContent = f.nom.trim(); avisar('Datos guardados.');
  });
  verLogo(logoNuevo);
}
const ANEGOCIO = {datosNegocio: abrirNegocio, sinLogo() { logoNuevo = null; $('flogo').value = ''; verLogo(null); }};

/* ---------- Ticket por mail ---------- */
const ERRORES_MAIL = {venta: 'La venta todavía no llegó a la base. Esperá unos segundos y probá de nuevo.', mail: 'Revisá el mail de este cliente.', tope: 'Ya se mandaron todos los mails de hoy. Mandalo por WhatsApp.', repetido: 'Este ticket ya se mandó dos veces.', remitente: 'El envío de mails todavía no está bien configurado. Mandalo por WhatsApp.', permiso: 'Este equipo no tiene permiso para mandar mails.'};
async function mandarMail(v) {
  const c = cli(v.cli);
  if (!c.mail) return abrir(`<form><h2>¿A qué mail?</h2><label>Mail de ${esc(c.nom)}<input name="mail" type="email" required autocomplete="off" autofocus></label><p class="sv">Queda guardado en su ficha para la próxima.</p>
    <div class="botones"><button type="button" class="sec" data-a="volverTicket">Volver</button><button class="pri">${NUBE && window.CORREO ? 'Mandar' : 'Guardar'}</button></div></form>`,
    async f => { const mail = f.mail.trim(); if (!mailBien(mail)) return avisar('Revisá el mail.'); const {id: i, ...d} = c; poner('clis', i, {...d, mail}); for (let k = 0; cli(i)?.mail !== mail && k < 60; k++) await new Promise(r => setTimeout(r, 50)); await verTicket(v); NUBE && window.CORREO ? mandarMail(v) : avisar('Mail guardado. Tocá «Mandar por mail».'); });
  if (!NUBE || !window.CORREO) { const a = document.createElement('a'); a.href = `mailto:${encodeURIComponent(c.mail).replace('%40', '@')}?subject=${encodeURIComponent('Tu ticket de ' + negocio())}&body=${encodeURIComponent(textoTicket(v).replace(/\*/g, ''))}`; return a.click(); }
  avisar('Mandando el mail…'); const b = $('dlg').querySelector('[data-a=mail]'); if (b) { b.disabled = true; b.textContent = 'Mandando el mail…'; } let listo = false;
  try {
    await NUBE.subido();
    const r = await (await fetch(window.CORREO, {method: 'POST', body: JSON.stringify({ficha: await NUBE.ficha(), n: NUBE.negocio, mov: v.id})})).json();
    listo = !!r.ok;
    avisar(r.ok ? `Ticket mandado a ${c.mail}.` : ERRORES_MAIL[r.error] || 'No se pudo mandar. Probá de nuevo o usá WhatsApp.');
  } catch (e) { console.error('mail', e.code || e.message); avisar('No se pudo mandar. Hace falta internet.'); } finally { if (b) { b.disabled = false; b.textContent = listo ? 'Mail mandado. Mandar otra vez' : 'Mandar por mail'; } }
}
const ACLUB = {
  socio: elegirSocio, volverCobro: () => pintarCobro(), club: abrirClub,
  esSocio(v) { pago.socio = v; pago.canje = ''; pintarCobro(); }, sinSocio() { pago.socio = pago.canje = ''; pintarCobro(); },
  canje(v) { pago.canje = pago.canje === v ? '' : v; pago.con = 0; pintarCobro(); },
  anotarSocio() { const q = $('bsocio')?.value || ''; anotar1(socio(), i => ACLUB.esSocio(i), 'volverCobro', q); },
  clienteNuevo() { anotar1(null, i => { cliente(cli(i)); avisar('Cliente guardado.'); }); }, datosCli(v) { anotar1(cli(v), i => { cliente(cli(i)); avisar('Datos guardados.'); }); },
  tarjeta(v) { mandarTarjeta(cli(v)); },
  verTarjeta(v) { abrir(`<div class="in">${Club.tarjeta(datosTarjeta(cli(v)))}<p class="sv">${NUBE ? 'Así la ve el cliente. Se actualiza sola con cada compra.' : 'Así la ve el cliente. En la prueba, el WhatsApp sale sin el enlace.'}</p><button class="pri" data-a="cliente" data-v="${esc(v)}">Volver</button></div>`); },
  ajustarPuntos(v) {
    const c = cli(v), hay = puntos(c).puntos;
    abrir(`<form><h2>Corregir puntos</h2><p>${esc(c.nom)} tiene ${txtPuntos(hay)}.</p><label>¿Cuántos tiene que tener?<input name="p" inputmode="numeric" required value="${Math.max(0, hay)}"></label><label>Motivo<input name="por" maxlength="60" value="Corrección"></label>
    <div class="botones"><button type="button" class="sec" data-a="cliente" data-v="${esc(v)}">Volver</button><button class="pri">Guardar</button></div></form>`,
    f => { const n = Math.round(numero(f.p)), d = n - hay; if (n < 0) return avisar('No puede ser menos que cero.'); if (d) { const x = darPuntos(id('a'), v, Math.max(0, d), f.por.trim() || 'Corrección', ''); if (d < 0) x[2].canje = {p: -d, d: 0, nom: ''}; Almacen.varios([x]); renovar(v); } cerrar(); avisar('Puntos corregidos.'); });
  },
  borrarCli(v, b) {
    const c = cli(v); if (debe(c) > 0) return avisar('Todavía debe. Registrá el pago antes de borrarlo.');
    if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Se borran sus datos y sus puntos. Tocá de nuevo'; return; }
    if (NUBE && c.pase) NUBE.pases([[c.pase, null]]); poner('clis', v, null); cerrar(); avisar('Cliente borrado.');
  },
  mail() { mandarMail(actual); }, volverTicket() { verTicket(actual); }
};

/* ---------- Mi caja ---------- */
let contado = '';
const turno = c => S.movs.filter(m => m.caja === c.id && m.fecha >= c.apertura);
const esperado = c => c.fondo + suma(turno(c).filter(m => !m.anulada && m.t !== 'ingreso' && m.medio === 'efectivo'), m => m.total);
const ventas = l => l.filter(m => m.t === 'venta' && !m.anulada);
function barrasMedios(v) {
  const t = suma(v, m => m.total), med = {}; v.forEach(m => med[m.medio] = (med[m.medio] || 0) + m.total);
  return Object.entries(MEDIOS).filter(([k]) => med[k]).map(([k, n]) => `<div style="margin-top:12px"><div class="ent num"><span>${n}</span><b>${pesos(med[k])}</b></div><div class="barra"><i style="width:${med[k] / t * 100}%"></i></div></div>`).join('') || '<p class="sv">Todavía no hay ventas.</p>';
}
const filaVenta = (m, quien) => `<li><button class="fila" data-a="ver" data-v="${esc(m.id)}"><span><b>${m.items.length ? esc(m.items[0].nom) + (m.items.length > 1 ? ` y ${m.items.length - 1} más` : '') : 'Venta'}</b><span class="sv">${hora(m.fecha)}, ${quien ? esc([caja(m.caja)?.nom, m.cajero].filter(Boolean).join(', ')) : (MEDIOS[m.medio] || '').toLowerCase()}</span></span><span class="der num" ${m.anulada ? 'style="text-decoration:line-through"' : ''}>${pesos(m.total)}<small>${m.anulada ? 'Anulada' : quien ? MEDIOS[m.medio] || '' : ''}</small></span></button></li>`;
const FIRMA = '<p class="firma">Desarrollado por The DOM Studio Web<br>WhatsApp 261-3431216<br>thedomstudioweb@gmail.com</p>';
function pintarCaja() {
  const c = miCaja(); if (!c) return;
  const l = turno(c), v = ventas(l), todas = l.filter(m => m.t === 'venta').sort((a, b) => b.fecha - a.fecha);
  $('caja').innerHTML = `<div><h2>${esc(c.nom)}</h2><p class="sv">Atiende ${esc(c.cajero)}, desde las ${hora(c.apertura)}</p><p class="grande num">${pesos(suma(v, m => m.total))}</p><p class="sv">${v.length} ${v.length === 1 ? 'venta' : 'ventas'}</p></div>
  <div><h3>Cómo te pagaron</h3>${barrasMedios(v)}</div>
  <form class="panel" id="cierre"><h3>Cerrar la caja</h3><div class="ent num"><span>Empezaste con</span><b>${pesos(c.fondo)}</b></div><div class="ent num"><span>Tendría que haber en efectivo</span><b>${pesos(esperado(c))}</b></div>
  <label>¿Cuánto contaste?<input id="contado" inputmode="numeric" value="${esc(contado)}"></label><p id="difer" class="num" role="status"></p>
  <button class="pri">Cerrar caja y salir</button><p class="sv">El efectivo contado queda para quien siga. Entra con su propia clave.</p></form>
  ${todas.length ? `<div><h3>Ventas</h3><ul class="lista">${todas.map(m => filaVenta(m)).join('')}</ul></div>` : ''}<div class="panel"><h3>Colores en este equipo</h3>${colores()}</div>${FIRMA}`;
  diferencia();
}
function diferencia() {
  const e = $('difer'); if (!contado.trim()) return e.textContent = '';
  const d = numero(contado) - esperado(miCaja()); e.textContent = !d ? 'La caja está justa.' : d > 0 ? `Sobran ${pesos(d)}.` : `Faltan ${pesos(-d)}.`;
}
$('caja').addEventListener('submit', e => {
  e.preventDefault(); if (!contado.trim()) return avisar('Contá el efectivo y anotalo antes de cerrar.');
  const c = miCaja(), ya = Date.now(), n = numero(contado);
  Almacen.varios([['cierres', id('z'), {caja: c.id, nom: c.nom, cajero: c.cajero, desde: c.apertura, fecha: ya, total: suma(ventas(turno(c)), m => m.total), contado: n, dif: n - esperado(c)}],
    ['cajas', c.id, {...c, cajero: '', fondo: n, apertura: ya}]]);
  contado = ''; A.salir(); avisar('Caja cerrada. El cierre ya se ve en Control.');
});

/* ---------- Hoy ganaste ---------- */
const gastos = () => S.config.find(c => c.id === 'gastos');
// Lo vendido, menos mercadería, comisiones, impuestos y la parte de gastos fijos de cada día con ventas
function ganancia(v) {
  const G = gastos(), r = {vendido: 0, club: 0, costo: 0, com: 0, imp: 0, fijo: 0, sinCosto: 0, dias: new Set(v.map(m => new Date(m.fecha).toDateString())).size};
  for (const m of v) {
    r.vendido += m.total; r.club += m.canje?.d || 0; r.com += m.total * (+G?.com?.[m.medio] || 0) / 100; r.imp += m.total * (+G?.imp || 0) / 100;
    for (const i of m.items) i.costo ? r.costo += i.q * i.costo : r.sinCosto += imp(i);
  }
  r.porDia = G ? suma(G.fijos || [], f => +f.v || 0) / (+G.dias || 26) : 0;
  r.fijo = r.porDia * Math.max(1, r.dias);
  r.antes = r.vendido - r.costo - r.com - r.imp; r.queda = r.antes - r.fijo;
  r.falta = r.queda < 0 && r.antes > 0 ? -r.queda / (r.antes / r.vendido) : 0; // cuánto más hay que vender, con el margen de hoy
  return r;
}
// Qué parte de cada peso vendido va a los gastos fijos. Sale de las ventas registradas y, si todavía son pocas, de lo que el dueño quiso contar.
const DIAS_APRENDER = 15;
function parteGastos() {
  const G = gastos(), fijo = suma(G?.fijos || [], f => +f.v || 0); if (!fijo) return 0;
  const l = ventas(S.movs).filter(m => m.fecha >= hoy() - 30 * 864e5 && m.fecha < hoy()), d = new Set(l.map(m => new Date(m.fecha).toDateString())).size;
  const mes = d >= DIAS_APRENDER ? suma(l, m => m.total) / d * (+G.dias || 26) : +G.fact > 0 ? G.fact / (+G.meses || 1) : 0;
  return mes ? fijo / mes : 0;
}
// Lo que queda de una venta, para quien controla. Es aproximado: el número exacto del día está en «Hoy ganaste»
function quedaVenta(v) {
  const g = parteGastos(), G = gastos(); if (!controlo() || v.anulada || !g || v.items.some(i => !i.costo)) return '';
  const costo = suma(v.items, i => i.q * i.costo), otros = v.total * ((+G.com?.[v.medio] || 0) + (+G.imp || 0)) / 100, fijo = v.total * g, q = v.total - costo - otros - fijo;
  return `<p>${q > 0 ? `De esta venta te quedan unos <b class="num">${pesos(q)}</b>.` : 'Esta venta ayudó a pagar los gastos, pero no dejó ganancia.'} ${pesos(costo)} son para reponer la mercadería y unos ${pesos(Math.min(fijo + otros, Math.max(0, v.total - costo)))} van a los gastos.</p>`;
}
// A dónde fue lo vendido, en pesos redondos que suman justo
function reparto(r, G) {
  const R = Math.round, l = [['Para reponer la mercadería', R(r.costo)]];
  if (r.com) l.push(['Comisiones de tarjeta y QR', R(r.com)]);
  if (r.imp) l.push(['Impuestos', R(r.imp)]);
  const resto = R(r.vendido) - suma(l, x => x[1]); // lo que quedó para gastos y ganancia
  if (r.queda < 0) return resto > 0 ? [...l, ['Para los gastos', resto]] : l;
  const queda = R(r.queda), total = suma(G.fijos || [], f => +f.v || 0); let falta = resto - queda, f = [...(G.fijos || [])].filter(x => +x.v > 0).sort((a, b) => b.v - a.v);
  if (f.length > 5) f = [...f.slice(0, 4), {n: 'Otros gastos', v: suma(f.slice(4), x => +x.v)}];
  f.forEach((x, i) => { const v = i === f.length - 1 ? falta : R(r.fijo * x.v / total); falta -= v; l.push([x.n, v]); });
  return [...l, ['Tu ganancia', queda, 'fin']];
}
function pintarGanaste(v) {
  const G = gastos(), r = ganancia(v), hoyDia = dias === 1;
  const linea = ([n, x, c = '']) => `<div class="ent num ${c}"><span>${esc(n)}</span><b>${pesos(x)}</b></div>`;
  const aviso = r.sinCosto ? `<p class="sv">Hay ${pesos(r.sinCosto)} vendidos de productos sin lo que te cuestan. Cargalo y el número va a ser más exacto.</p>` : '';
  if (!G) return `<div class="ancho ganaste"><div><h3>${hoyDia ? 'Hoy te dejó la venta' : `En ${dias} días te dejó la venta`}</h3><p class="grande num">${pesos(r.antes)}</p><p>Es lo que queda después de reponer la mercadería. De ahí salen el alquiler, la luz y los sueldos.</p></div><div><p>Si cargás lo que pagás por mes, te digo cuánto es ganancia.</p><button class="pri" data-a="gastos">Cargar mis gastos del mes</button>${aviso}</div></div>`;
  const bien = r.queda >= 0 && v.length, junto = Math.max(0, r.antes), van = r.fijo ? Math.min(100, junto / r.fijo * 100) : 0, mas = r.falta ? pesos(Math.ceil(r.falta / 100) * 100) : '';
  const [tit, num, txt] = !v.length ? [hoyDia ? 'Hoy todavía no hubo ventas' : `En ${dias} días no hubo ventas`, 0, 'Cuando vendas, acá vas a ver cuánto ganaste.']
    : bien ? [hoyDia ? 'Hoy ganaste' : `En ${dias} días ganaste`, r.queda, hoyDia ? 'Es tuyo: la parte de hoy de tus gastos ya está cubierta.' : 'Es tuyo: la parte de tus gastos de esos días ya está cubierta.']
    : r.antes <= 0 ? [hoyDia ? 'Hoy la venta no dejó diferencia' : `En ${dias} días la venta no dejó diferencia`, 0, 'Lo vendido no llegó a cubrir la mercadería. Revisá los precios de lo que más sale.']
    : hoyDia ? ['Hoy vas juntando para los gastos', junto, `La parte de hoy es de <b>${pesos(r.fijo)}</b>. ${mas ? `Con unos <b>${mas}</b> más de ventas la cubrís, y lo que sigue es ganancia.` : ''}`]
    : [`En ${dias} días juntaste para los gastos`, junto, `La parte de esos días es de <b>${pesos(r.fijo)}</b>. Faltaron ${pesos(-r.queda)}.`];
  return `<div class="ancho ganaste"><div><h3>${tit}</h3><p class="grande num">${pesos(num)}</p><p>${txt}</p>
    ${v.length && !bien && r.antes > 0 ? `<div class="barra" role="img" aria-label="Gastos cubiertos: ${Math.round(van)} %"><i style="width:${van}%"></i></div>` : ''}</div>
    <div class="cuenta">${v.length ? `<p>Vendiste <b class="num">${pesos(r.vendido)}</b>${r.club ? `, con ${pesos(r.club)} de descuento por puntos` : ''}. Se repartió así:</p>${reparto(r, G).map(linea).join('')}` : ''}
    ${aviso}<button class="sec" data-a="gastos">Cambiar gastos</button></div></div>`;
}
const filaGasto = (f = {n: '', v: ''}) => `<div class="gasto"><input class="gn" aria-label="Gasto" placeholder="Por ejemplo, alquiler" value="${esc(f.n)}"><input class="gv num" aria-label="Importe por mes" inputmode="numeric" placeholder="$ por mes" value="${esc(campo(f.v))}"></div>`;
function abrirGastos(primera) {
  const G = gastos() || {fijos: ['Alquiler', 'Luz e internet', 'Sueldos'].map(n => ({n, v: ''})), dias: 26}, de = !gastos();
  abrir(`<form id="fgastos"><h2 tabindex="-1" autofocus>Lo que pagás por mes</h2>${de ? '<p>Con esto la caja te dice cuánto ganaste de verdad. Poné también tu sueldo. Si no sabés el número justo, poné uno aproximado. Después lo podés cambiar.</p>' : ''}
  <div id="gastosl">${(G.fijos || []).map(filaGasto).join('')}</div><button type="button" class="sec" data-a="otroGasto">Agregar gasto</button>
  <label>¿Cuántos días por mes abrís?<input name="dias" id="gdias" inputmode="numeric" value="${esc(G.dias)}"></label>
  <p class="sv num" id="gdia"></p>
  <details ${+G.com?.debito || +G.com?.transferencia || +G.imp ? 'open' : ''}><summary>Comisiones e impuestos por venta</summary><div class="dos"><label>Tarjeta %<input name="debito" inputmode="decimal" value="${esc(campo(G.com?.debito))}"></label><label>Transferencia o QR %<input name="transferencia" inputmode="decimal" value="${esc(campo(G.com?.transferencia))}"></label></div>
  <label>Impuestos sobre la venta %, si pagás<input name="imp" inputmode="decimal" value="${esc(campo(G.imp))}"></label><p class="sv">Si sos monotributista, poné la cuota como gasto del mes.</p></details>
  <details ${+G.fact ? 'open' : ''}><summary>Opcional: ver la parte de los gastos en cada venta</summary><p class="sv">Si querés ver cómo se reparten tus gastos dentro de tus ventas, contame cuánto vendiste en total. Si preferís no ponerlo, la caja lo aprende sola con unos ${DIAS_APRENDER} días de ventas.</p>
  <div class="dos"><label>Total vendido<input name="fact" inputmode="numeric" placeholder="$" value="${esc(campo(G.fact || ''))}"></label><label>En<select name="meses"><option value="1">1 mes</option><option value="6" ${+G.meses === 6 ? 'selected' : ''}>6 meses</option></select></label></div></details>
  <details><summary>Traer los gastos de DOMino Ganancias</summary><label>Pegá lo que copia «Copiar resumen»<input id="pegares" autocomplete="off"></label></details>
  <div class="botones">${primera === true ? '<span></span>' : '<button type="button" class="sec" data-a="cerrar">Cancelar</button>'}<button class="pri">Guardar</button></div></form>`,
  f => {
    const d = numero(f.dias), fijos = leerGastos(); if (!fijos.length) return avisar('Poné por lo menos un gasto del mes.');
    if (!(d >= 1 && d <= 31)) return avisar('Los días van de 1 a 31.');
    if (numero(f.debito) + numero(f.imp) >= 100 || numero(f.transferencia) + numero(f.imp) >= 100) return avisar('Los porcentajes suman demasiado. Revisalos.');
    poner('config', 'gastos', {fijos, dias: d, com: {debito: numero(f.debito), transferencia: numero(f.transferencia)}, imp: numero(f.imp), fact: Math.max(0, numero(f.fact)), meses: +f.meses}); cerrar(); avisar('Gastos guardados.');
  });
  verGastoDia();
}
let pidioGastos = ''; // una vez por persona que entra: sin los gastos no hay ganancia para mostrar
function pedirGastos() {
  if (vista !== 'control' || gastos() || !S.config.length || pidioGastos === yo().id) return;
  pidioGastos = yo().id; abrirGastos(true);
}
const leerGastos = () => [...document.querySelectorAll('.gasto')].map(x => ({n: x.querySelector('.gn').value.trim() || 'Gasto', v: numero(x.querySelector('.gv').value)})).filter(x => x.v > 0);
function verGastoDia() { const t = suma(leerGastos(), f => f.v), d = numero($('gdias').value); $('gdia').textContent = t && d ? `Son ${pesos(t)} por mes. A cada día que abrís le tocan ${pesos(t / d)}.` : ''; }

/* ---------- Catálogo argentino ---------- */
// 10 archivos chicos: al escanear algo nuevo se baja solo el que corresponde
const partes = {};
const FUENTE = 'Datos: <a href="https://world.openfoodfacts.org" target="_blank" rel="noopener">Open Food Facts</a>, Open Beauty Facts y Open Products Facts, licencia ODbL. <a href="https://datos.produccion.gob.ar/dataset/sepa-precios" target="_blank" rel="noopener">Precios Claros (SEPA)</a>, Secretaría de Comercio de la Nación, CC BY 4.0, con nombres y rubros ordenados.';
// Precio de referencia en supermercados: sale de precios/*.json, que se renueva solo (.github/workflows/precios.yml)
const PRECIOS = {zona: 'supermercados de Mendoza', fecha: '', dias: 60};
const haySuper = () => /^\d{4}-\d\d-\d\d$/.test(PRECIOS.fecha) && Date.now() - Date.parse(PRECIOS.fecha) < PRECIOS.dias * 864e5; // con inflación, un precio viejo confunde
const textoSuper = v => `En ${PRECIOS.zona} está a <b>${pesos(v)}</b> <small>(${PRECIOS.fecha.split('-').reverse().slice(0, 2).join('/')})</small>`;
const bajar = u => fetch(u).then(r => { if (!r.ok) throw Error(u + ' ' + r.status); return r.json(); });
// Se unen al leer: [nombre, rubro, precio en el súper]. El nombre de catalogo/ manda; precios/ completa lo que falta
const parte = k => partes[k] ||= Promise.all([bajar(`catalogo/${k}.json`), bajar('precios/info.json').then(x => { PRECIOS.fecha = String(x.fecha); }).then(() => bajar(`precios/${k}.json`)).catch(() => { setTimeout(() => delete partes[k]); return {}; })]).then(([a, b]) => {
  const o = {...a}; for (const c in b) { const x = o[c]; o[c] = [x?.[0] || b[c][0], x?.[1] || b[c][1], b[c][2]]; } return o;
}).catch(e => { delete partes[k]; throw e; });
async function buscarCatalogo(cod) {
  if (!/^\d{8,14}$/.test(cod)) return null;
  try { const x = (await parte(cod.slice(-2, -1)))[cod.replace(/^0+/, '')]; return x ? {nom: String(x[0]), rub: String(x[1] || ''), sup: +x[2] || 0} : null; } catch { return null; }
}
async function traerCatalogo() {
  const t = await Promise.all([...'0123456789'].map(parte)), c = new Intl.Collator('es', {ignorePunctuation: true});
  return t.flatMap(o => Object.entries(o)).map(([cod, x]) => ({cod: cod.padStart(cod.length <= 8 ? 8 : 13, '0'), nom: String(x[0]), rub: String(x[1] || ''), sup: +x[2] || 0, bus: sinTilde(x[0])})).sort((a, b) => c.compare(a.nom, b.nom));
}
async function verSuper(cod) {
  const x = await buscarCatalogo(cod), f = $('dlg').querySelector('form'), d = $('delsuper');
  if (x?.sup && haySuper() && d && f?.cod?.value.trim() === cod && !f.kg.value) d.innerHTML = textoSuper(x.sup);
}
async function completar(cod) { // llena solo lo que todavía está vacío
  const f = $('dlg').querySelector('form'), x = await buscarCatalogo(cod); if (!x || !f?.isConnected || f.cod?.value.trim() !== cod) return;
  if (!f.nom.value) f.nom.value = x.nom; if (!f.rub.value) f.rub.value = x.rub;
  $('delcat').innerHTML = 'Lo reconocimos. Revisá el nombre y poné tu precio. <span class="fuente">' + FUENTE + '</span>';
  const v = $('vincular'); if (v) { const m = sinTilde(x.nom), i = S.prods.find(p => !p.cod && sinTilde(p.nom) === m); if (i) { v.value = i.id; v.dispatchEvent(new Event('change', {bubbles: true})); } }
}

/* ---------- Control ---------- */
let dias = 1, por = 'caja', vistas = null;
const desde = () => hoy() - (dias - 1) * 864e5;
const clave = m => por === 'caja' ? m.caja : m.cajero || 'Sin nombre';
function pintarControl() {
  const falta = diasPrueba();
  const v = ventas(S.movs).filter(m => m.fecha >= desde()), t = suma(v, m => m.total), rank = {}, g = {};
  v.forEach(m => { (g[clave(m)] ||= []).push(m); m.items.forEach(r => { if (r.id) rank[r.nom] = (rank[r.nom] || 0) + imp(r); }); });
  if (por === 'caja') S.cajas.forEach(c => g[c.id] ||= []);
  const filas = Object.entries(g).map(([k, l]) => ({k, l, t: suma(l, m => m.total)})).sort((a, b) => b.t - a.t);
  const mas = Object.entries(rank).sort((a, b) => b[1] - a[1]).slice(0, 5), poco = S.prods.filter(p => stock(p) <= p.min).slice(0, 6);
  const ult = S.movs.filter(m => m.t === 'venta').sort((a, b) => b.fecha - a.fecha).slice(0, 6), cierres = [...S.cierres].sort((a, b) => b.fecha - a.fecha).slice(0, 6);
  $('control').innerHTML = `<div class="ancho cab"><h2>Control</h2><div class="opc" role="group" aria-label="Período">${[[1, 'Hoy'], [7, '7 días'], [30, '30 días']].map(([n, x]) => `<button data-a="dias" data-v="${n}" aria-pressed="${dias === n}">${x}</button>`).join('')}</div></div>
  ${falta <= 7 && !plan().pago ? `<div class="ancho panel cab"><span>${falta > 0 ? `Te ${falta === 1 ? 'queda 1 día' : `quedan ${falta} días`} de prueba.` : 'Terminó la prueba gratis. Tus datos siguen acá.'}</span><button class="sec" data-a="ir" data-v="ajustes">Ver planes</button></div>` : ''}
  <div class="ancho totales num"><div><span class="sv">Vendido entre todas las cajas</span><p class="grande">${pesos(t)}</p></div><div><strong>${v.length}</strong><span class="sv">${v.length === 1 ? 'venta' : 'ventas'}</span></div><div><strong>${pesos(v.length ? t / v.length : 0)}</strong><span class="sv">por venta, en promedio</span></div></div>
  ${pintarGanaste(v)}
  ${panelCompras()}
  <div class="mitad"><div class="cab"><h3>Quién vendió</h3><div class="opc" role="group" aria-label="Agrupar">${[['caja', 'Por caja'], ['cajero', 'Por cajero']].map(([k, x]) => `<button data-a="por" data-v="${k}" aria-pressed="${por === k}">${x}</button>`).join('')}</div></div>
  <ul class="lista">${filas.map(f => { const c = por === 'caja' && caja(f.k); return `<li><button class="fila" data-a="detalle" data-v="${esc(f.k)}"><span><b>${esc(c ? c.nom : por === 'caja' ? 'Caja borrada' : f.k)}</b><span class="sv">${c ? `${c.cajero ? `${esc(c.cajero)}, desde las ${hora(c.apertura)}` : 'Cerrada'}` : [...new Set(f.l.map(m => caja(m.caja)?.nom))].filter(Boolean).map(esc).join(', ')}</span><span class="barra" style="display:block"><i style="width:${t ? f.t / t * 100 : 0}%"></i></span></span><span class="der num">${pesos(f.t)}<small>${f.l.length} ${f.l.length === 1 ? 'venta' : 'ventas'}</small></span></button></li>`; }).join('') || '<li class="vacio" style="color:var(--sv)">Todavía no hay cajas. Abrí este mismo enlace en otro equipo y entrá con un cajero.</li>'}</ul><h3 style="margin-top:26px">Cómo pagaron</h3>${barrasMedios(v)}</div>
  <div class="mitad"><h3>Últimas ventas, en vivo</h3><ul class="lista">${ult.map(m => filaVenta(m, true).replace('<li>', vistas && !vistas.has(m.id) ? '<li class="llega">' : '<li>')).join('') || '<li class="vacio" style="color:var(--sv)">Las ventas de cada caja aparecen acá solas.</li>'}</ul></div>
  <div class="mitad"><h3>Lo más vendido</h3><ul class="lista">${mas.map(([n, x]) => `<li class="ent num" style="padding:10px 0"><span>${esc(n)}</span><b>${pesos(x)}</b></li>`).join('') || '<li class="sv">Todavía nada.</li>'}</ul></div>
  <div class="mitad"><h3>Para reponer</h3><ul class="lista">${poco.map(p => `<li class="ent num" style="padding:10px 0"><span>${esc(p.nom)}</span><b class="poco">${cant(stock(p))} ${uni(p)}</b></li>`).join('') || '<li class="sv">Nada por ahora.</li>'}</ul>${compras().activo ? '' : '<button class="sec" data-a="compras">Armar pedidos a proveedores</button>'}</div>
  ${panelClub(v)}
  <div class="ancho"><h3>Cierres de caja</h3><ul class="lista">${cierres.map(z => `<li class="ent num" style="padding:10px 0"><span>${esc(z.nom)}, ${esc(z.cajero)}<span class="sv" style="display:block">${dia(z.fecha)} ${hora(z.fecha)}, vendió ${pesos(+z.total || 0)}</span></span><b>${!+z.dif ? 'Justa' : z.dif > 0 ? 'Sobran ' + pesos(+z.dif) : 'Faltan ' + pesos(-z.dif)}</b></li>`).join('') || '<li class="sv">Cuando una caja cierra, aparece acá con lo que sobró o faltó.</li>'}</ul></div>
  <div class="ancho">${FIRMA}</div>`;
  vistas = new Set(S.movs.map(m => m.id));
}
function detalle(k) {
  const l = ventas(S.movs).filter(m => m.fecha >= desde() && clave(m) === k).sort((a, b) => b.fecha - a.fecha), c = por === 'caja' && caja(k);
  abrir(`<div class="in"><div class="ent" style="align-items:baseline"><h2>${esc(c ? c.nom : k)}</h2><span class="grande num">${pesos(suma(l, m => m.total))}</span></div>
  ${c ? `<div class="panel"><div class="ent"><span>Atiende</span><b>${esc(c.cajero || 'Nadie, está cerrada')}</b></div><div class="ent num"><span>Turno desde</span><b>${dia(c.apertura)} ${hora(c.apertura)}</b></div><div class="ent num"><span>Efectivo que tendría que haber ahora</span><b>${pesos(esperado(c))}</b></div></div>` : ''}
  ${barrasMedios(l)}<ul class="lista">${l.slice(0, 15).map(m => filaVenta(m)).join('')}</ul><button class="pri" data-a="cerrar">Cerrar</button></div>`);
}

/* ---------- Usuarios y acceso ---------- */
let paso = 'elegir', quien = '', fallos = 0, espera2 = 0;
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b)));
async function cifrar(pin, sal) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  return b64(await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(sal), iterations: 120000}, k, 256));
}
const conClave = async (u, pin) => { const sal = id('s'), {demo, ...x} = u; return {...x, sal, clave: await cifrar(pin, sal)}; };
const usuarios = () => S.users.filter(u => u.activo !== false && (NUBE?.rol !== 'caja' || u.rol !== 'control')).sort((a, b) => (b.rol === 'control') - (a.rol === 'control') || (+a.orden || 0) - (+b.orden || 0));
// Cinco claves mal seguidas frenan medio minuto
async function claveBien(u, pin) {
  if (Date.now() < espera2) { avisar(`Esperá ${Math.ceil((espera2 - Date.now()) / 1000)} segundos y probá de nuevo.`); return false; }
  if (u && await cifrar(pin, u.sal) === u.clave) { fallos = 0; return true; }
  if (++fallos >= 5) { fallos = 0; espera2 = Date.now() + 30000; }
  return false;
}
const campoClave = (n = 'clave', extra = '') => `<input name="${n}" class="clave num" type="password" inputmode="numeric" pattern="\\d{4}" maxlength="4" autocomplete="off" ${extra}>`;
function pedirControl(para, fn) {
  const varios = NUBE && NUBE.mando?.length > 1 ? NUBE.mando : null;
  abrir(`<form><h2>Clave de control</h2><p class="sv">${para} hace falta la clave de quien controla.</p>${varios ? `<label>¿Quién autoriza?<select name="quien">${varios.map(u => `<option value="${esc(u.id)}">${esc(u.nom)}</option>`).join('')}</select></label>` : ''}<label>Clave de 4 números${campoClave('clave', 'required autofocus')}</label>
  <div class="botones"><button type="button" class="sec" data-a="cerrar">Cancelar</button><button class="pri">Autorizar</button></div></form>`,
  async (f, form) => {
    if (NUBE?.rol === 'caja') {
      const b = form.querySelector('.pri'); if (b.disabled) return; b.disabled = true;
      try { if (await NUBE.autorizar(f.quien || NUBE.mando?.[0]?.id, f.clave, cifrar)) { cerrar(); return fn(); } form.reset(); avisar('Esa clave no es de control.'); }
      catch (e) { console.error('autorizar', e.code); avisar(e.code === 'tope' ? 'Hubo 5 claves mal en este equipo. Hacelo desde el equipo que controla, o probá en 12 horas.' : e.code === 'falta' ? 'Abrí una vez la caja en el equipo que controla y probá de nuevo.' : 'Para autorizar hace falta internet. Revisá la conexión.'); }
      finally { b.disabled = false; }
      return;
    }
    for (const u of S.users.filter(u => u.rol === 'control' && u.activo !== false)) if (await cifrar(f.clave, u.sal) === u.clave) { fallos = 0; cerrar(); return fn(); }
    form.reset(); await claveBien(null, ''); avisar('Esa clave no es de control.');
  });
}
let codigoUrl = new URLSearchParams(location.search).get('vincular') || '';
// Después de entrar o salir de un negocio se vuelve al comienzo del recorrido
function empezar() { L.usuario = yo() ? L.usuario : ''; if (!yo()) { L.caja = ''; L.venta = []; L.ingreso = []; } guardar(); contarStock(); if (codigoUrl && NUBE && !NUBE.negocio) { quien = ''; paso = 'vincular'; return ir('inicio', !pila.length); } arrancar(); }
async function vincularOtro(rol, b) {
  b.disabled = true;
  try {
    const c = await NUBE.codigo(rol), v = c.slice(0, 4) + '-' + c.slice(4), u = location.origin + location.pathname + '?vincular=' + c;
    abrir(`<div class="in"><h2>Código para vincular</h2><p class="grande num codigo">${v}</p><p>En el otro equipo, abrí ${esc(location.host + location.pathname)}, tocá «Vincular este equipo con un código» y escribilo. Dura 20 minutos.</p>
    <p class="sv">${rol === 'caja' ? 'Ese equipo solo va a servir para cobrar.' : 'Ese equipo va a poder controlar todo. Dalo solo a alguien de confianza.'}</p>
    <a class="pri" style="min-height:50px" target="_blank" rel="noopener" href="${esc(enlaceWa(`Para usar la caja de ${negocio()} en este equipo, abrí: ${u}`))}">Mandarlo por WhatsApp</a><button class="sec" data-a="cerrar">Listo</button></div>`);
  } catch (e) { console.error(e.code); avisar('No se pudo crear el código. Revisá la conexión.'); } finally { b.disabled = false; }
}
const DEMOS = [['u1', 'Elena', 'control', '1234'], ['u2', 'Caro', 'cajero', '1111'], ['u3', 'Nico', 'cajero', '2222'], ['u4', 'Sol', 'cajero', '3333']];
async function crearDemo() {
  const us = await Promise.all(DEMOS.map(async ([i, nom, rol, pin], orden) => ['users', i, {...await conClave({nom, rol, orden}, pin), demo: pin}]));
  return Almacen.varios([...us, ...(S.prods.length ? [] : [...ejemplo(), ['config', 'negocio', {nom: 'Kiosco de prueba'}]]), ...(S.config.some(c => c.id === 'plan') ? [] : [['config', 'plan', {desde: Date.now()}]])]);
}
function pintarInicio() {
  const us = usuarios(), u = yo(), el = us.find(x => x.id === quien);
  const deMuestra = us.length && us.every(x => x.demo);
  let h;
  if (NUBE && !NUBE.negocio) h = paso !== 'vincular' ? `<h2>La caja que te dice cuánto ganaste</h2><p>Escaneá con el celular, cobrá y mirá todo desde otro equipo.</p>
    <button class="pri" data-a="google">Entrar con Google</button><button class="sec" data-a="vincular">Vincular este equipo con un código</button><a class="sec" style="min-height:50px" href="?demo">Mirar la demo</a>
    <p class="chico">30 días gratis, sin tarjeta. La cuenta de Google es la de quien es dueño del negocio.</p>`
    : `<form id="fvincular"><h2>Vincular este equipo</h2><p>El código lo da quien es dueño del negocio, en Ajustes, «Equipos vinculados». Dura 20 minutos.</p>
    <label>Código<input name="codigo" class="num codigo" required maxlength="9" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="ABCD-EFGH" value="${esc(codigoUrl)}"></label>
    <label>Nombre de este equipo<input name="nom" required maxlength="40" autocomplete="off" placeholder="Celular del mostrador"></label>
    <div class="botones"><button type="button" class="sec" data-a="volver">Volver</button><button class="pri">Vincular</button></div></form>`;
  else if (NUBE?.rol === 'caja' && !us.length) h = `<h2>Falta un cajero</h2><p>Quien controla tiene que agregar en Ajustes a las personas que cobran.</p><button class="sec" data-a="dejar">Desvincular este equipo</button>`;
  else if (paso === 'principal' && deMuestra) h = `<h2>La caja que te dice cuánto ganaste</h2><p>Escaneá con el celular, cobrá y mirá todo desde otro equipo.</p>
    <button class="pri" data-a="crear">Empezar con mi negocio</button><button class="sec" data-a="probar">Seguir con los usuarios de prueba</button><p class="chico">30 días gratis, sin tarjeta.</p>`;
  else if (NUBE?.rol !== 'caja' && (!us.some(x => x.rol === 'control') || (paso === 'crear' && deMuestra))) h = paso !== 'crear' ? `<h2>La caja que te dice cuánto ganaste</h2><p>Escaneá con el celular, cobrá y mirá todo desde otro equipo.</p>
    <button class="pri" data-a="crear">Empezar con mi negocio</button>${NUBE ? `<button class="sec" data-a="dejar">Usar otra cuenta de Google</button><p class="chico">Entraste con ${esc(NUBE.cuenta)}.</p>` : `<button class="sec" data-a="probar">${S.prods.length ? 'Usar cuatro usuarios de prueba' : 'Mirarla con datos de ejemplo'}</button>`}<p class="chico">30 días gratis, sin tarjeta.</p>`
    : `<form id="fcrear"><h2>Tu negocio</h2><label>Nombre del negocio<input name="negocio" required value="${esc(S.config.some(c => c.id === 'negocio') ? negocio() : '')}" autocomplete="off"></label>
    <h3>Quien controla</h3><div class="par"><label>Nombre<input name="n0" required autocomplete="off"></label><label>Clave${campoClave('c0', 'required placeholder="4 números"')}</label></div>
    <h3>Cajeros</h3>${[1, 2, 3].map(i => `<div class="par"><label>Cajero ${i}<input name="n${i}" autocomplete="off"></label><label>Clave${campoClave('c' + i, 'placeholder="4 números"')}</label></div>`).join('')}
    <p class="chico">Podés sumar o cambiar cajeros después.</p><div class="botones"><button type="button" class="sec" data-a="volver">Volver</button><button class="pri">Crear</button></div></form>`;
  else if (u && paso === 'caja') {
    const cajas = [...S.cajas].sort((a, b) => a.num - b.num), num = [1, 2, 3, 4, 5, 6, 7, 8, 9].find(n => !cajas.some(c => c.num === n)) || cajas.length + 1, mia = cajas.find(c => c.id === L.caja) || cajas.find(c => c.cajero === u.nom);
    h = `<form id="fcaja" data-num="${num}"><h2>Hola, ${esc(u.nom)}</h2><label>¿En qué caja vas a cobrar?<select id="qcaja" name="caja">${cajas.map(c => `<option value="${esc(c.id)}" ${c === mia ? 'selected' : ''}>${esc(c.nom)}${c.cajero && c.cajero !== u.nom ? `, la usa ${esc(c.cajero)}` : ''}</option>`).join('')}<option value="">Abrir la Caja ${num}</option></select></label>
    <label id="qfondo" ${cajas.length ? 'hidden' : ''}>Efectivo para empezar<input name="fondo" inputmode="numeric" placeholder="0"></label>
    <div class="botones"><button class="pri">Empezar</button></div></form>`;
  } else if (el) h = `<form id="fclave"><h2>Hola, ${esc(el.nom)}</h2><label>Tu clave${campoClave('clave', 'required autofocus')}</label>${el.demo ? `<p class="chico">En la prueba, la clave es ${esc(el.demo)}.</p>` : ''}
    <div class="botones"><button type="button" class="sec" data-a="volver">No soy yo</button><button class="pri">Entrar</button></div></form>`;
  else h = `<h2>¿Quién entra?</h2><div class="gente">${us.map(x => `<button data-a="soy" data-v="${esc(x.id)}"><b>${esc(x.nom)}</b><span>${x.rol === 'control' ? 'Controla' : 'Cobra'}</span></button>`).join('')}</div>${NUBE ? `<button class="sec" data-a="dejar">${NUBE.rol === 'dueno' ? 'Salir de la cuenta de Google' : 'Desvincular este equipo'}</button>` : deMuestra ? '<button class="sec" data-a="principal">Volver a la pantalla principal</button>' : ''}`;
  $('inicio').innerHTML = `<div class="retrato"></div><div class="entrar"><p class="local">${esc(us.length && paso !== 'principal' ? negocio() : window.Nube ? 'DOMino Caja' : 'Caja para kioscos y almacenes')}</p>${h}${Almacen.compartido || DEMO ? '' : '<p class="chico">Lo que cargues queda guardado solo en este equipo.</p>'}${FIRMA}</div>`;
  $('inicio').querySelector('[autofocus]')?.focus();
}
$('inicio').addEventListener('submit', async e => {
  e.preventDefault(); const t = e.target, f = Object.fromEntries(new FormData(t)), b = t.querySelector('.pri');
  if (b.disabled) return; b.disabled = true;
  try {
    if (t.id === 'fvincular') {
      try { await NUBE.vincular(f.codigo, f.nom); } catch (x) { console.error(x.code); return avisar(x.code === 'codigo' ? 'Ese código no sirve o ya venció. Pedí uno nuevo.' : 'No se pudo vincular. Revisá la conexión y probá de nuevo.'); }
      codigoUrl = ''; empezar(); avisar('Equipo vinculado.');
    } else if (t.id === 'fclave') {
      const u = usuarios().find(x => x.id === quien);
      if (!await claveBien(u, f.clave)) { t.reset(); t.querySelector('.clave').focus(); if (Date.now() >= espera2) avisar('Esa no es la clave. Probá de nuevo.'); return; }
      L.usuario = u.id; guardar();
      if (u.rol === 'control' && !S.config.some(c => c.id === 'plan')) poner('config', 'plan', {desde: Date.now()});
      arrancar();
    } else if (t.id === 'fcaja') {
      const c = f.caja && caja(f.caja), i = c ? c.id : id('k'), num = +t.dataset.num;
      if (await poner('cajas', i, c ? {...c, cajero: yo().nom, apertura: c.cajero ? c.apertura : Date.now()} : {num, nom: 'Caja ' + num, cajero: yo().nom, fondo: numero(f.fondo), apertura: Date.now()})) return;
      L.caja = i; guardar();
      for (let k = 0; !enCaja() && k < 60; k++) await new Promise(r => setTimeout(r, 50)); // que vuelva la caja recién guardada
      ir('vender', true);
    } else {
      const l = [0, 1, 2, 3].map(i => ({nom: (f['n' + i] || '').trim(), pin: f['c' + i] || '', i})).filter(x => x.nom || x.pin);
      if (l.some(x => !x.nom || !/^\d{4}$/.test(x.pin))) return avisar('Cada persona necesita nombre y una clave de 4 números.');
      if (new Set(l.map(x => sinTilde(x.nom))).size < l.length) return avisar('Hay dos personas con el mismo nombre.');
      const us = await Promise.all(l.map(async x => ['users', id('u'), await conClave({nom: x.nom, rol: x.i ? 'cajero' : 'control', orden: x.i}, x.pin)]));
      if (NUBE) try { await NUBE.estrenar(); } catch (e) { console.error(e.code); return avisar('No se pudo crear el negocio. Revisá la conexión y probá de nuevo.'); }
      if (await Almacen.varios([...S.users.filter(u => u.demo).map(u => ['users', u.id, null]), ...us, ['config', 'negocio', {nom: f.negocio.trim()}], ...(S.config.some(c => c.id === 'plan') ? [] : [['config', 'plan', {desde: Date.now()}]])])) return;
      await listos(us[0][1]); paso = 'elegir'; ir('inicio', true); avisar('Listo. Ahora entrá con tu clave.');
    }
  } finally { b.disabled = false; }
});
const listos = async i => { for (let k = 0; !S.users.some(u => u.id === i) && k < 60; k++) await new Promise(r => setTimeout(r, 50)); };
function editarUsuario(i) {
  const u = S.users.find(x => x.id === i), solo = u?.rol === 'control' && usuarios().filter(x => x.rol === 'control').length === 1;
  abrir(`<form><h2>${u ? esc(u.nom) : 'Persona nueva'}</h2><label>Nombre<input name="nom" required value="${esc(u?.nom)}" autocomplete="off"></label>
  <label>Qué hace<select name="rol" ${solo ? 'disabled' : ''}><option value="cajero">Cobra</option><option value="control" ${u?.rol === 'control' ? 'selected' : ''}>Controla y cobra</option></select></label>
  <label>${u ? 'Clave nueva, si la querés cambiar' : 'Clave de 4 números'}${campoClave('clave', u ? '' : 'required')}</label>
  <div class="botones"><button type="button" class="sec" data-a="cerrar">Cancelar</button><button class="pri">Guardar</button></div>${u && !solo && u.id !== L.usuario ? `<button type="button" class="sec" data-a="sacarUsuario" data-v="${esc(u.id)}">Quitar el acceso</button>` : ''}</form>`,
  async f => {
    const nom = f.nom.trim(); if (!nom || (f.clave && !/^\d{4}$/.test(f.clave))) return avisar('Hace falta un nombre y una clave de 4 números.');
    if (S.users.some(x => x.id !== u?.id && x.activo !== false && sinTilde(x.nom) === sinTilde(nom))) return avisar('Ya hay alguien con ese nombre.');
    let d = {orden: S.users.length, ...u, nom, rol: solo ? 'control' : f.rol}; if (f.clave) d = await conClave(d, f.clave);
    const l = [['users', u?.id || id('u'), d]]; if (u && u.nom !== nom) S.cajas.filter(c => c.cajero === u.nom).forEach(c => l.push(['cajas', c.id, {...c, cajero: nom}]));
    if (!await Almacen.varios(l)) { cerrar(); avisar('Usuario guardado.'); }
  });
}

/* ---------- Prueba y planes ---------- */
const plan = () => S.config.find(c => c.id === 'plan') || {};
const diasPrueba = () => plan().desde ? 30 - Math.floor((Date.now() - plan().desde) / 864e5) : 30;
const vencida = () => !plan().pago && diasPrueba() <= 0;
const avisarVencida = () => abrir(`<div class="in"><h2>Terminó la prueba gratis</h2><p>Tus productos, ventas y fiados siguen guardados y se pueden mirar y descargar. Para volver a cobrar hace falta elegir un plan${controlo() ? '' : ': avisale a quien controla'}.</p>${controlo() ? '<button class="pri" data-a="ir" data-v="ajustes">Ver planes</button>' : ''}<button class="sec" data-a="cerrar">Cerrar</button></div>`);
const pintarPlanes = () => { const d = diasPrueba(); return `<h3>${plan().pago ? 'Tu plan' : d > 0 ? (d === 1 ? 'Te queda 1 día de prueba' : `Te quedan ${d} días de prueba`) : 'Terminó la prueba gratis'}</h3>${plan().pago ? '' : `<div class="barra"><i style="width:${Math.max(0, Math.min(100, (30 - d) / 30 * 100))}%"></i></div>`}
  <a class="pri" style="min-height:50px" target="_blank" rel="noopener" href="https://wa.me/5492613431216?text=${encodeURIComponent('Hola, estoy probando la caja para kioscos y quiero elegir un plan.' + (NUBE ? ' Mi cuenta: ' + NUBE.negocio : ''))}">Elegir un plan por WhatsApp</a>`; };

/* ---------- DOMino Ganancias ---------- */
const URL_GAN = 'https://thedomstudioweb.github.io/precios/';
// Si la caja está en la misma dirección que Ganancias, lee directo lo cargado ahí. Misma cuenta que hace Ganancias.
function leerGanancias() {
  let G; try { G = JSON.parse(localStorage.getItem('domino_precios_v2')); } catch {}
  if (!G?.prods?.length || !G.cats?.length || G.ejemplo) return null;
  const n = v => typeof v === 'number' ? Math.max(0, v) : Math.max(0, numero(v)), hay = v => v != null && String(v).trim() !== '';
  const cat = p => G.cats.find(c => c.id === p.cat) || G.cats[0], ef = (p, k) => hay(p[k]) ? n(p[k]) : n(cat(p)[k]);
  const F = suma(G.fijos || [], f => n(f.v)), porVentas = G.modo === 'ventas', Q = suma(G.prods, p => n(p.q)), fu = !porVentas && Q ? F / Q : 0, fp = porVentas && n(G.ventas) ? F / n(G.ventas) : 0, paso = n(G.round);
  // Con «desde: publico» el precio lo puso el comercio (ref, lo que paga el cliente): va tal cual, y sin él no se inventa uno
  const publico = G.desde === 'publico', dias = Math.round(n(G.dias));
  const prods = G.prods.map(p => {
    const me = Math.min(.9, n(p.mer) / 100), c = (n(p.c) + n(p.o)) / (1 - me), r = (ef(p, 'com') + ef(p, 'imp')) / 100, rec = G.mm === 'recargo', den = 1 - r - fp - (rec ? 0 : ef(p, 'm') / 100);
    const iva = G.ri ? (hay(cat(p).iva) ? n(cat(p).iva) : 21) / 100 : 0, base = rec ? (c * (1 + ef(p, 'k') / 100) + fu) / den : (c + fu) / den, x = base * (1 + iva);
    return {nom: String(p.n || ''), rub: String(cat(p).n || ''), costo: Math.round(c * 100) / 100, precio: publico ? n(p.ref) : den > .0001 && c + fu > 0 ? (paso ? Math.ceil(x / paso - 1e-9) * paso : Math.round(x)) : 0};
  }).filter(p => p.nom && p.precio > 0);
  return {prods, faltan: publico ? G.prods.filter(p => p.n && !n(p.ref)).length : 0, dias: dias >= 1 && dias <= 31 ? dias : 0, fijos: (G.fijos || []).map(f => ({n: String(f.n || 'Gasto'), v: n(f.v)})).filter(f => f.v)};
}
function ganancias() {
  const g = leerGanancias();
  abrir(`<div class="in"><h2>DOMino Ganancias</h2><p>Ganancias calcula a cuánto vender. La caja le devuelve cuánto se vendió de verdad.</p>
  <h3>De Ganancias a la caja</h3>${g ? `<p class="sv">Encontré ${g.prods.length} productos y ${pesos(suma(g.fijos, f => f.v))} de gastos por mes en este equipo.${g.faltan ? ` ${g.faltan === 1 ? 'Hay 1 sin valor al público: ese no se trae' : `Hay ${g.faltan} sin valor al público: esos no se traen`}.` : ''}</p>${g.prods.length || g.fijos.length ? `<button class="pri" data-a="traerGan">${g.prods.length ? 'Traer precios y gastos' : 'Traer los gastos'}</button>` : ''}`
    : '<p class="sv">En Ganancias tocá «Copiar lista de precios», volvé y pegala. Los gastos fijos se traen con «Copiar resumen».</p><div class="botones"><button class="pri" data-a="masivo">Pegar precios</button><button class="sec" data-a="gastos">Pegar gastos</button></div>'}
  <h3>De la caja a Ganancias</h3><p class="sv">Copia costo y unidades vendidas en los últimos 30 días. En Ganancias tocá «Importar de Excel» y pegalo. Si ahí cargaste merma, revisá esos costos.</p><button class="sec" data-a="llevarGan">Copiar costos y ventas</button>
  <a class="sec" style="min-height:50px" href="${URL_GAN}" target="_blank" rel="noopener">Abrir DOMino Ganancias</a><button class="sec" data-a="cerrar">Cerrar</button></div>`);
}

/* ---------- Ajustes ---------- */
const colores = () => `<div class="opc colores" role="group" aria-label="Colores">${[['papel', 'Papel'], ['noche', 'Noche'], ['claro', 'Claro']].map(([k, n]) => `<button data-a="estilo" data-v="${k}" aria-pressed="${L.estilo === k}">${n}</button>`).join('')}</div>`;
// De lo que vino como ejemplo se borra lo que sigue igual. Un producto que el comercio cambió se queda.
function restosEjemplo() {
  return ejemplo().filter(([c, i, d]) => {
    const x = S[c]?.find(y => y.id === i); if (!x) return false;
    if (c === 'prods') return x.nom === d.nom && x.cod === d.cod && x.precio === d.precio && x.costo === d.costo;
    if (c === 'clis') return !S.movs.some(m => m.cli === i && !/^e\d+$/.test(m.id));
    if (c === 'provs') return x.nom === d.nom && !x.tel && !x.mail;
    if (c === 'config' && i === 'compras') return !x.mail && !S.provs.some(y => !/^d[12]$/.test(y.id));
    if (c === 'config') return i === 'club' ? JSON.stringify(x.premios) === JSON.stringify(d.premios) : JSON.stringify(x.fijos) === JSON.stringify(d.fijos);
    if (c === 'cajas') return x.nom === d.nom && !S.movs.some(m => m.caja === i && !/^e\d+$/.test(m.id));
    return true;
  });
}
function pintarAjustes() {
  const r = restosEjemplo().length;
  $('ajustes').innerHTML = `<h2>Ajustes</h2>
  <div class="mitad"><div class="cab"><h3>Quiénes entran</h3><button class="sec" data-a="usuario" data-v="">Agregar</button></div><ul class="lista">${usuarios().map(u => `<li><button class="fila" data-a="usuario" data-v="${esc(u.id)}"><span><b>${esc(u.nom)}</b><span class="sv">${u.rol === 'control' ? 'Controla, cambia precios y anula ventas' : 'Cobra, anota clientes y suma productos nuevos'}</span></span><span class="der"><span class="mas">Cambiar</span></span></button></li>`).join('')}</ul></div>
  ${NUBE?.rol === 'dueno' ? `<div class="mitad"><h3>Equipos vinculados</h3><p class="sv">Este entra con tu cuenta de Google. Los demás, con un código.</p>${NUBE.equipos.length ? `<ul class="lista">${NUBE.equipos.map(q => `<li class="ent" style="padding:10px 0;align-items:center"><span><b>${esc(q.nom)}</b><span class="sv" style="display:block">${q.rol === 'control' ? 'Controla' : 'Cobra'}, desde el ${dia(q.fecha)}</span></span><button class="sec" data-a="quitarEquipo" data-v="${esc(q.id)}">Quitar</button></li>`).join('')}</ul>` : ''}
    <div class="botones"><button class="pri" data-a="codigoCaja">Vincular otro para cobrar</button><button class="sec" data-a="codigoControl">Vincular otro para controlar</button></div></div>` : ''}
  <div class="mitad">${pintarPlanes()}</div>
  <div class="mitad"><h3>Tu negocio</h3><button class="fila ficha" data-a="datosNegocio">${datosNeg().logo ? `<img src="${esc(datosNeg().logo.src)}" alt="">` : ''}<span><b>${esc(negocio())}</b><span class="sv">${esc([datosNeg().dir, datosNeg().tel].filter(Boolean).join(', ') || 'Sumá tu logo, dirección y teléfono')}</span></span><span class="der"><span class="mas">Cambiar</span></span></button><div class="botones"><button class="sec" data-a="gastos">Gastos fijos</button><button class="sec" data-a="ganancias">DOMino Ganancias</button></div><div class="botones"><button class="sec" data-a="club">Clientes de la casa</button><button class="sec" data-a="compras">Pedidos a proveedores</button></div>${window.Nube ? '<div class="botones"><a class="sec" style="min-height:50px" href="manual.html" target="_blank" rel="noopener">Ver el manual</a><a class="sec" style="min-height:50px" href="manual-domino-caja.pdf" download>Descargar manual (PDF)</a></div>' : ''}<p class="sv">Colores en este equipo</p>${colores()}</div>
  <div class="mitad"><h3>Tus datos</h3><div class="botones"><button class="sec" data-a="bajar" data-v="productos">Descargar productos</button><button class="sec" data-a="bajar" data-v="ventas">Descargar ventas</button></div>
  ${r ? '<button class="sec" data-a="borrarEjemplo">Borrar los datos de ejemplo</button><p class="sv">Se van los productos, ventas, clientes y cajas de muestra. Lo que cargaste vos queda.</p>' : ''}<button class="sec" data-a="codigos">Códigos para probar el lector</button><button class="sec peligro" data-a="borrarTodo">Borrar todo y empezar de cero</button></div>${FIRMA}`;
}

/* ---------- Navegación y acciones ---------- */
const PINTAR = {inicio: pintarInicio, vender: pintarVenta, productos: pintarProductos, fiado: pintarFiado, caja: pintarCaja, control: pintarControl, ajustes: pintarAjustes};
/* Volver: cada pantalla queda en el historial, así el «atrás» del teléfono y el botón de arriba hacen lo mismo */
const pila = []; let puesto = 0;
const lugar = () => ({caja: true, n: puesto, v: vista, paso, quien, cat: vista === 'productos' && verCat});
function anotar(reemplaza) {
  const a = pila[puesto], x = lugar();
  if (a && a.v === x.v && a.cat === x.cat && (x.v !== 'inicio' || (a.paso === x.paso && a.quien === x.quien))) return;
  if (!reemplaza) { puesto++; pila.length = puesto; }
  x.n = puesto; pila[puesto] = x;
  try { reemplaza ? history.replaceState(x, '') : history.pushState(x, ''); } catch {}
  verAtras();
}
// en la pantalla principal de cada persona no hay adónde volver
function verAtras() { const a = pila[puesto - 1]; $('atras').hidden = !a || (!!yo() && a.v === 'inicio' && a.paso !== 'caja'); }
let viaje = 0;
function mover(n) { // retrocede hasta la pantalla n; si el navegador no avisa, la abre igual
  if (n < 0 || n >= puesto) return;
  const t = ++viaje; let hay = true;
  try { history.go(n - puesto); } catch { hay = false; }
  setTimeout(() => { if (t === viaje) mostrar({...pila[n], n}); }, hay ? 500 : 0);
}
function mostrar(x) {
  viaje++; puesto = x.n; pila[puesto] = x;
  const u = yo(); modo = 'venta'; verCat = !!x.cat;
  if (!u && vista === 'inicio' && paso === 'elegir' && (x.v !== 'inicio' || x.paso === 'elegir')) return verAtras();
  if (!u) { paso = x.v === 'inicio' && x.paso !== 'caja' ? x.paso : 'elegir'; quien = paso === 'clave' ? x.quien : ''; pintar('inicio'); }
  else if (x.v === 'inicio' && (x.paso !== 'caja' || enCaja())) {
    pintar(x.paso === 'caja' ? 'vender' : u.rol === 'control' ? 'control' : 'vender');
    if (!puesto) avisar('Si volvés otra vez, se cierra la caja.');
  } else { paso = x.paso; quien = ''; pintar(x.v); }
  verAtras();
}
addEventListener('popstate', e => {
  const x = e.state; if (!x?.caja) return;
  if ($('dlg').open && x.n < puesto) { cerrar(); viaje++; try { history.go(puesto - x.n); } catch {} return; } // primero se cierra la ventana abierta
  if (x.n === puesto && pila[puesto]) return;
  mostrar(x);
});
function ir(v, reemplaza) { pintar(v); anotar(reemplaza === true); }
function pintar(v) {
  cerrar(); $('aviso').hidden = true;
  if (v !== 'inicio' && !yo()) v = 'inicio';
  if ((v === 'vender' || v === 'caja') && !enCaja()) { paso = 'caja'; v = 'inicio'; }
  if ((v === 'control' || v === 'ajustes') && !controlo()) v = 'vender';
  if (v !== 'vender' && flujo) apagar();
  vista = v; for (const k in PINTAR) $(k).hidden = k !== v;
  document.body.dataset.v = v;
  document.querySelectorAll('nav button').forEach(b => { b.hidden = !b.dataset.r.includes(yo()?.rol); b.dataset.v === (v === 'inicio' ? 'vender' : v) ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); });
  document.querySelector('nav').hidden = $('tope').hidden = !yo(); document.body.classList.toggle('conmenu', !!yo());
  $('neg').textContent = negocio(); $('quien').textContent = yo()?.nom || ''; $('bajustes').hidden = !controlo();
  PINTAR[v](); scrollTo(0, 0); pedirGastos();
  if (v === 'vender' && matchMedia('(pointer:fine)').matches) $('buscar').focus(); // en PC, listo para un lector USB
}
function arrancar() {
  const u = yo(); vistas = null; quien = ''; paso = u ? 'caja' : 'elegir';
  if (!pila.length) { // recién abierta: se deja un lugar abajo para que el primer «atrás» avise en vez de salir
    puesto = history.state?.caja ? history.state.n : 0;
    for (let i = 0; i < puesto; i++) pila[i] = {caja: true, n: i, v: 'inicio', paso: 'elegir', quien: ''};
    if (u && !puesto) { pila[0] = {caja: true, n: 0, v: 'inicio', paso: 'elegir', quien: ''}; try { history.replaceState(pila[0], ''); } catch {} }
  }
  const a = !u ? 'inicio' : u.rol === 'control' ? 'control' : 'vender';
  if (u || !puesto) return ir(a, puesto > 0 || !u);
  pintar(a); pila[0] = {caja: true, n: 0, v: 'inicio', paso, quien}; mover(0); // al salir se vuelve al principio
}
// Cuando otro equipo cambia algo se repinta, pero nunca mientras se escribe o se toca la pantalla
let espera, dedo = false;
addEventListener('pointerdown', () => dedo = true, true);
for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => setTimeout(() => dedo = false, 350), true);
function repintar() {
  clearTimeout(espera);
  espera = setTimeout(() => {
    const a = document.activeElement;
    if (dedo || (vista !== 'vender' && a?.closest?.('.vista') && /INPUT|SELECT|TEXTAREA/.test(a.tagName))) return repintar();
    if (vista && vista !== 'inicio' && (!yo() || (/vender|caja/.test(vista) && !enCaja()))) { cerrar(); return arrancar(); } // borraron la caja o el usuario
    if (vista && (vista !== 'inicio' || (paso === 'elegir' && !$('inicio').contains(a)))) PINTAR[vista]();
  }, 60);
}
function estilo(e) {
  L.estilo = e; document.documentElement.dataset.e = e; guardar();
  document.querySelectorAll('[data-a=estilo]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === e));
}
const renglon = k => lista().find(r => r.k === k);
const sacar = k => { L[modo] = lista().filter(r => r.k !== k); guardar(); pintarVenta(); };
const A = {
  estilo, ir, cerrar, cobrar, aumento, camara: encender, parar: apagar,
  luz() { const p = flujo?.getVideoTracks()[0]; if (p) p.applyConstraints({advanced: [{torch: !p.getSettings().torch}]}).catch(() => avisar('No se pudo prender la linterna.')); },
  agregar(v) { $('buscar').value = ''; buscar(); agregar(prod(v)); },
  mas(v) { renglon(v).q++; guardar(); pintarVenta(); },
  menos(v) { const r = renglon(v); if (--r.q < 1) return sacar(v); guardar(); pintarVenta(); },
  quitar: sacar,
  peso(v) { const r = renglon(v); pedirPeso(prod(r.id) || r, r); },
  gramos(v) { $('dlg').querySelector('[name=g]').value = v; $('dlg').querySelector('form').requestSubmit(); },
  importe() {
    abrir(`<form><h2>Otro importe</h2><label>¿Qué es? (opcional)<input name="nom" autocomplete="off"></label><label>Importe<input name="m" inputmode="numeric" required autofocus></label>
    <div class="botones"><button type="button" class="sec" data-a="cerrar">Cancelar</button><button class="pri">Agregar</button></div></form>`,
    f => { const m = numero(f.m); if (!(m > 0)) return avisar('Poné el importe.'); L.venta.push({k: recien = 'r' + Date.now(), id: '', nom: f.nom.trim() || 'Varios', q: 1, precio: m, costo: 0}); guardar(); cerrar(); pintarVenta(); });
  },
  medio(v) { pago.medio = v; pintarCobro(); },
  con(v) { pago.con = +v; pintarCobro(); },
  otra() { cerrar(); ir('vender'); },
  mandar() {
    if (!png) return avisar('Preparando la imagen…');
    if (!puedeCompartir(png)) return guardarArchivo(png).then(() => avisar('Imagen guardada.'), errorArchivo);
    navigator.share({files: [png]}).catch(e => e.name === 'AbortError' || guardarArchivo(png).catch(errorArchivo));
  },
  imprimir() {
    if (!pdf) return avisar('Preparando el ticket…');
    if (!suelta) return guardarArchivo(pdf).then(() => avisar('PDF guardado. Abrilo y tocá Imprimir.'), errorArchivo);
    $('impreso').innerHTML = ''; const i = new Image(); i.onload = () => print(); i.src = $('papel').firstChild.toDataURL(); $('impreso').append(i);
  },
  copiarImagen() {
    if (!png) return avisar('Preparando la imagen…');
    try { navigator.clipboard.write([new ClipboardItem({'image/png': png})]).then(() => avisar('Imagen copiada. Pegala en el chat de WhatsApp.'), () => avisar('Este equipo no deja copiar imágenes. Usá Guardar.')); }
    catch { avisar('Este equipo no deja copiar imágenes. Usá Guardar.'); }
  },
  anular(v, b) {
    if (!controlo()) { const x = actual; return pedirControl('Para anular una venta', () => { anularVenta(x); avisar('Venta anulada. Los productos volvieron al stock.'); }); }
    if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = '¿Anular? Tocá de nuevo'; return; }
    anularVenta(actual); cerrar(); avisar('Venta anulada. Los productos volvieron al stock.');
  },
  ver(v) { verTicket(S.movs.find(m => m.id === v)); },
  nuevo(v) { editar(null, v); }, editar(v) { editar(prod(v)); },
  lista(v) { verCat = !!v; filtro = ''; hasta = 60; pintarProductos(); anotar(); },
  masCat() { hasta += 120; const y = scrollY; pintarCatalogo(); scrollTo(0, y); },
  zoom() { zoom = zoom === 1 ? 2 : 1; aplicarZoom(); },
  poco() { soloPoco = !soloPoco; pintarProductos(); },
  ingreso() { modo = 'ingreso'; ir('vender'); },
  salirIngreso() { modo = 'venta'; pintarVenta(); },
  cliente(v) { cliente(S.clis.find(c => c.id === v)); }, ...ACLUB, ...ACOMPRAS, ...ANEGOCIO,
  codigos() {
    abrir(`<div class="in"><h2>Códigos para probar</h2><p class="sv">Abrí esta pantalla en la compu y apuntale con el celular. También podés escanear cualquier producto que tengas en casa.</p>
    <div class="codigos">${S.prods.filter(p => /^\d{13}$/.test(p.cod)).map(p => `<div>${dibujo(p.cod)}${esc(p.nom)}</div>`).join('')}</div><button class="pri" data-a="cerrar">Cerrar</button></div>`);
  },
  masivo() { masivo(); }, detalle, gastos() { abrirGastos(); }, ganancias,
  rubVenta(v) { rubVenta = v; pintarGrilla(); },
  otroGasto() { $('gastosl').insertAdjacentHTML('beforeend', filaGasto()); $('gastosl').lastElementChild.querySelector('input').focus(); },
  encabezado() { navigator.clipboard.writeText('Código\tProducto\tRubro\tCosto\tPrecio\tStock\tMínimo').then(() => avisar('Encabezado copiado. Pegalo en la primera fila de tu planilla.'), () => avisar('No se pudo copiar.')); },
  dias(v) { dias = +v; pintarControl(); }, por(v) { por = v; pintarControl(); },
  async google(v, b) {
    b.disabled = true;
    try { await NUBE.google(); empezar(); }
    catch (e) { console.error(e.code); if (!/popup-closed|cancelled/.test(e.code)) avisar(e.code === 'auth/popup-blocked' ? 'El navegador frenó la ventana de Google. Permitila y probá de nuevo.' : 'No se pudo entrar. Revisá la conexión y probá de nuevo.'); }
    finally { b.disabled = false; }
  },
  vincular() { paso = 'vincular'; ir('inicio'); }, codigoCaja(v, b) { vincularOtro('caja', b); }, codigoControl(v, b) { vincularOtro('control', b); },
  async dejar(v, b) {
    if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = '¿Seguro? Tocá de nuevo'; return; }
    b.disabled = true;
    try { await NUBE.salir(); empezar(); } catch (e) { console.error(e.code); avisar('Todavía hay datos sin subir. Conectate a internet y probá de nuevo.'); } finally { b.disabled = false; }
  },
  quitarEquipo(v, b) {
    if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = '¿Quitarlo?'; return; }
    NUBE.quitarEquipo(v).then(() => avisar('Equipo quitado.'), () => avisar('No se pudo quitar. Revisá la conexión.'));
  },
  principal() { if (DEMO && window.Nube) return location.href = location.pathname; paso = 'principal'; ir('inicio'); },
  soy(v) { quien = v; paso = 'clave'; ir('inicio'); }, volver() { if (puesto) return mover(puesto - 1); quien = ''; paso = 'elegir'; ir('inicio', true); }, crear() { paso = 'crear'; ir('inicio'); },
  atras() { $('dlg').open ? cerrar() : mover(puesto - 1); },
  async probar(v, b) { if (S.users.length) { paso = 'elegir'; return ir('inicio'); } b.disabled = true; b.textContent = 'Preparando…'; if (await crearDemo()) { b.disabled = false; b.textContent = 'Probar de nuevo'; return; } await listos('u4'); paso = 'elegir'; ir('inicio', true); },
  salir() { L.usuario = ''; modo = 'venta'; verCat = false; guardar(); cerrar(); arrancar(); },
  usuario(v) { editarUsuario(v); },
  sacarUsuario(v, b) {
    if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = '¿Quitarlo? Tocá de nuevo'; return; }
    poner('users', v, {...S.users.find(u => u.id === v), activo: false}); cerrar(); avisar('Ya no puede entrar. Sus ventas quedan.');
  },
  traerGan() { const g = leerGanancias(); if (!g) return; if (g.fijos.length) poner('config', 'gastos', {dias: 26, com: {}, imp: 0, ...gastos(), fijos: g.fijos, ...(g.dias && {dias: g.dias})}); if (!g.prods.length) { cerrar(); return avisar('Gastos guardados.'); } masivo('Producto\tRubro\tCosto\tPrecio\n' + g.prods.map(p => [p.nom, p.rub, campo(p.costo), campo(p.precio)].join('\t')).join('\n')); },
  llevarGan() {
    const un = {}; ventas(S.movs).filter(m => m.fecha > Date.now() - 30 * 864e5).forEach(m => m.items.forEach(i => un[i.id] = (un[i.id] || 0) + i.q));
    const l = S.prods.filter(p => p.costo); if (!l.length) return avisar('Todavía no hay productos con costo.');
    // El costo de la caja ya trae los otros costos y la merma de Ganancias: se mandan sin repetirlos
    let G; try { G = JSON.parse(localStorage.getItem('domino_precios_v2')); } catch {}
    const sinMerma = p => { const x = G?.prods?.find(y => sinTilde(String(y.n).trim()) === sinTilde(p.nom.trim())), m = Math.min(.9, numero(x?.mer ?? 0) / 100); return Math.round(p.costo * (1 - m) * 100) / 100; };
    const limpio = t => String(t).replace(/[\t\n]/g, ' ');
    // Solo si Ganancias ya trabaja con valor al público: la versión anterior leería esa columna como cantidad comprada
    const vp = G?.desde === 'publico';
    navigator.clipboard.writeText('Producto\tRubro\tCosto\tOtros costos\tUnidades por mes' + (vp ? '\tValor al público' : '') + '\n' + l.map(p => [limpio(p.nom), limpio(p.rub), campo(sinMerma(p)), 0, un[p.id] ? campo(+un[p.id].toFixed(3)) : '', ...(vp ? [campo(p.precio)] : [])].join('\t')).join('\n')).then(() => avisar(`Copié ${l.length} productos. Pegalos en Ganancias, en «Importar de Excel».`), () => avisar('Este equipo no deja copiar.'));
  },
  async bajar(v) {
    let movs = S.movs; if (NUBE && v === 'ventas') try { avisar('Buscando todas las ventas…'); movs = await NUBE.todos('movs'); } catch { return avisar('No se pudo. Revisá la conexión y probá de nuevo.'); }
    const c = x => { x = String(x ?? ''); if (/^[=+\-@]/.test(x) && isNaN(x.replace(',', '.'))) x = "'" + x; return /[;"\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; };
    const l = v === 'productos' ? [['Código', 'Producto', 'Rubro', 'Costo', 'Precio', 'Stock', 'Mínimo'], ...S.prods.map(p => [p.cod, p.nom, p.rub, campo(p.costo), campo(p.precio), campo(stock(p)), campo(p.min)])]
      : [['Fecha', 'Hora', 'Caja', 'Cajero', 'Medio', 'Producto', 'Cantidad', 'Precio', 'Importe', 'Anulada', 'Descuento por puntos'], ...movs.filter(m => m.t === 'venta').sort((a, b) => a.fecha - b.fecha).flatMap(m => m.items.map((i, k) => [dia(m.fecha), hora(m.fecha), caja(m.caja)?.nom, m.cajero, MEDIOS[m.medio], i.nom, campo(i.q), campo(i.precio), imp(i), m.anulada ? 'Sí' : '', k ? '' : m.canje?.d || '']))];
    guardarArchivo(new File(['\uFEFF' + l.map(f => f.map(c).join(';')).join('\r\n')], v + '.csv', {type: 'text/csv'})).then(() => avisar('Archivo guardado. Se abre con Excel.'), errorArchivo);
  },
  borrarEjemplo(v, b) {
    if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Se borran en todos los equipos. Tocá de nuevo'; return; }
    b.disabled = true; b.textContent = 'Borrando…';
    Almacen.varios(restosEjemplo().map(([c, i]) => [c, i, null])).then(mal => { L.venta = L.venta.filter(r => !r.id || prod(r.id)); guardar(); if (!mal) avisar('Listo. Quedó solo lo tuyo.'); if (vista === 'ajustes') pintarAjustes(); });
  },
  borrarTodo(v, b) {
    if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = 'Se borra en todos los equipos, usuarios incluidos. Tocá de nuevo'; return; }
    b.disabled = true; b.textContent = 'Borrando…';
    if (NUBE) return NUBE.vaciar().then(() => { L.usuario = L.caja = ''; L.venta = []; guardar(); arrancar(); avisar('Quedó todo vacío.'); }, e => { console.error(e.code); b.disabled = false; avisar('No se pudo borrar todo. Revisá la conexión y probá de nuevo.'); });
    // el plazo de prueba no vuelve a empezar
    Almacen.varios(Object.entries(S).flatMap(([c, l]) => l.map(x => [c, x.id, null])).filter(([c, i]) => c + i !== 'configplan')).then(mal => { if (mal) return; L.usuario = L.caja = ''; L.venta = []; guardar(); arrancar(); avisar('Quedó todo vacío.'); });
  }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a](b.dataset.v, b); });
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'buscar') buscar();
  else if (t.id === 'filtro') { filtro = t.value; hasta = 60; const c = t.selectionStart; pintarProductos(); $('filtro').focus(); $('filtro').setSelectionRange(c, c); }
  else if (t.id === 'con') { pago.con = numero(t.value); $('dlg').querySelectorAll('[data-a=con]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === pago.con)); calcularVuelto(); }
  else if (t.id === 'cli') { pago.cli = t.value; if (cli(t.value)) pago.socio = t.value; pintarCobro(); }
  else if (t.id === 'bsocio') $('lsocio').innerHTML = listaSocios(t.value);
  else if (t.id === 'bcli') $('lcli').innerHTML = listaClientes(t.value);
  else if (t.form?.id === 'fclub') verClub();
  else if (t.form?.id === 'fpedido') verPedido();
  else if (t.id === 'bprov') filtrarProv(t.value);
  else if (t.classList.contains('gv') || t.id === 'gdias') verGastoDia();
  else if (t.id === 'pegares') { const m = t.value.match(/Costos fijos por mes:\s*\$?\s*([\d.,]+)/i); if (m) { $('gastosl').innerHTML = filaGasto({n: 'Gastos fijos (de Ganancias)', v: numero(m[1])}); t.value = 'Listo, ya lo tomé'; t.blur(); verGastoDia(); } }
  else if (t.name === 'cod' && t.form?.nom && /^\d{8,14}$/.test(t.value)) completar(t.value);
  else if (t.id === 'mtxt' || t.id === 'mrec') verMasivo();
  else if (t.id === 'contado') { contado = t.value; diferencia(); }
  else if (t.id === 'pcosto' || t.id === 'pprecio' || t.id === 'pkg') verDiferencia();
});
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.id === 'rubcat') { rubCat = t.value; hasta = 60; pintarCatalogo(); }
  else if (t.id === 'vincular') { $('datosprod').hidden = !!t.value; $('datosprod').querySelectorAll('input,select').forEach(x => x.disabled = !!t.value); }
  else if (t.id === 'sumarp') sumarAlPedido(t.value);
  else if (t.dataset.rubro !== undefined) t.closest('details').querySelectorAll('[name=p]').forEach(x => { if (!x.closest('label').hidden) x.checked = t.checked; });
  else if (t.id === 'qcaja') $('qfondo').hidden = !!t.value;
  else if (t.id === 'flogo' && t.files[0]) try { logoNuevo = await Negocio.logo(t.files[0]); if ($('verlogo')) { verLogo(logoNuevo); if (logoNuevo.color) $('fnegocio').color.value = logoNuevo.color; } } catch { avisar('No pude abrir ese logo. Probá con una imagen PNG o JPG.'); }
  else if (t.id === 'fotop' && t.files[0]) try { fotoNueva = await achicar(t.files[0]); const i = new Image(); i.src = URL.createObjectURL(fotoNueva); i.alt = ''; $('verfoto').replaceChildren(i); } catch { avisar('No pude abrir esa foto. Probá con otra.'); }
  else if (t.id === 'mfile' && t.files[0]) { const b = await t.files[0].arrayBuffer(); let x = new TextDecoder().decode(b); if (x.includes('\uFFFD')) x = new TextDecoder('windows-1252').decode(b); $('mtxt').value = x.replace(/^\uFEFF/, ''); verMasivo(); }
});
addEventListener('keydown', e => { // atajos para la PC
  if (vista !== 'vender' || $('dlg').open) return;
  if (e.key === 'F2') { e.preventDefault(); $('buscar').focus(); } else if (e.key === 'F4' && !$('cobrar').disabled) { e.preventDefault(); cobrar(); }
});
$('buscar').addEventListener('keydown', e => { if (e.key === 'Enter') $('hallados').querySelector('button')?.click(); });
$('apagada').insertAdjacentHTML('afterbegin', dibujo('2000000000114', 'fondo'));
Almacen.alCambiar = () => { contarStock(); repintar(); };
Almacen.alFallar = c => avisar(c === 'permission-denied' ? 'La base no aceptó ese cambio. Puede que la prueba haya terminado o que este equipo no tenga permiso.' : 'No se pudo guardar o leer. Revisá la conexión y probá de nuevo.');
if (NUBE) {
  NUBE.alSalir = t => { cerrar(); empezar(); avisar(t); };
  const senal = () => { document.body.classList.toggle('sinred', !navigator.onLine); };
  addEventListener('offline', () => { senal(); avisar('Sin internet. Podés seguir vendiendo: se sube solo cuando vuelva.'); });
  addEventListener('online', () => { senal(); avisar('Volvió internet.'); }); senal();
}
if (window.Nube && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(e => console.error(e));
estilo(L.estilo);
Almacen.abrir(DEMO).catch(e => console.error(e.code || e)).then(async () => {
  $('cargando').hidden = true; if (DEMO && !S.users.length) await crearDemo();
  if (NUBE) empezar(); else { contarStock(); arrancar(); }
});
}
