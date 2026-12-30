/**
 * DOMino Caja: manda por mail el ticket a un cliente registrado y el pedido a un proveedor.
 * Se pega en script.google.com y se implementa como aplicación web (ver correo/LEEME.md).
 *
 * El pedido trae solo la ficha de acceso del equipo y qué venta es. La venta, el cliente y el mail se leen
 * de la base con esa misma ficha: si el equipo no es de ese negocio, las reglas de Firestore no lo dejan.
 * Los topes de abajo evitan que un comercio inventado gaste el cupo de mails, que se comparte con Vital.
 */
var BASE = 'https://firestore.googleapis.com/v1/projects/domino-caja/databases/(default)/documents/negocios/';
var DESDE = 'thedomstudioweb@gmail.com'; // desde qué dirección salen: la cuenta del script o un alias de «Enviar como» en su Gmail
var TICKETS = false;   // los tickets a clientes quedan apagados hasta tener la factura de ARCA, igual que ENTREGAR en app.js
// Mails por día. Un Gmail común deja 100 en total, sumando las otras apps que mandan desde la misma cuenta.
var CON_PLAN = 25;     // cada comercio con plan pago
var EN_PRUEBA = 5;     // cada comercio en sus 30 días gratis
var PRUEBAS = 20;      // todos los comercios en prueba, juntos
var POR_CASILLA = 3;   // a una misma dirección, sumando todos los comercios
var RESERVA = 50;      // los que se dejan siempre para las otras apps
var ZONA = 'America/Argentina/Mendoza';
var MEDIOS = {efectivo: 'Efectivo', transferencia: 'Transferencia o QR', debito: 'Tarjeta', fiado: 'Fiado'};

function doGet() { return responder({ok: true, servicio: 'DOMino Caja, tickets por mail'}); }

function doPost(e) {
  try { return responder(mandar(JSON.parse(e.postData.contents))); }
  catch (err) { console.error(err && err.message); return responder({error: err && err.codigo || 'falla'}); }
}

function mandar(p) {
  var id = /^[\w-]{1,128}$/;
  if (p.ped) return mandarPedido(p, id);
  if (!TICKETS) falla('apagado');
  if (!id.test(p.n) || !id.test(p.mov) || !/^[\w.-]{20,4000}$/.test(p.ficha)) falla('permiso');
  var v = leer(p, 'movs/' + p.mov, 'venta');
  if (v.t !== 'venta' || v.anulada || !id.test(v.cli)) falla('venta');
  var c = leer(p, 'clis/' + v.cli, 'mail'), caja = id.test(v.caja) ? leer(p, 'cajas/' + v.caja) : null, neg = leer(p, 'config/negocio');
  var mail = String(c.mail || '').trim();
  if (!/^[^\s@<>",;]+@[^\s@<>",;]+\.[a-z]{2,}$/i.test(mail)) falla('mail');
  var nombre = limpio(neg && neg.nom || 'Tu comercio', 60), logo = verLogo(neg);
  var nro = ('0' + (caja && caja.num || 0)).slice(-2) + '-' + ('00000' + v.n).slice(-6);

  var desde = remitente(), pago = conPlan(p);
  reservar(p.n, p.mov, mail, pago);
  try {
    var html = ticket(v, nombre, nro, neg, logo && 'cid:logo');
    var pdf = Utilities.newBlob('<html><head><meta charset="utf-8"></head><body>' + ticket(v, nombre, nro, neg, logo && logo.src) + '</body></html>', 'text/html', 'ticket.html').getAs('application/pdf').setName('ticket-' + nro + '.pdf');
    GmailApp.sendEmail(mail, 'Tu ticket de ' + nombre, texto(v, nombre, nro), {from: desde, name: nombre + ', por DOMino Caja', attachments: [pdf], inlineImages: logo ? {logo: logo.blob} : {},
      htmlBody: html + '<p style="font:13px sans-serif;color:#555;text-align:center">Lo pediste en el mostrador de ' + esc(nombre) + '. Si no fuiste vos, avisales ahí.</p>'});
  } catch (err) { devolver(p.n, p.mov, mail, pago); throw err; }
  return {ok: true};
}

// Pedido a un proveedor. Las reglas dejan crear pedidos y leer config/compras solo a quien controla el negocio.
function mandarPedido(p, id) {
  if (!id.test(p.n) || !id.test(p.ped) || !/^[\w.-]{20,4000}$/.test(p.ficha)) falla('permiso');
  var o = leer(p, 'pedidos/' + p.ped, 'pedido');
  if (o.estado !== 'enviado' || !id.test(o.prov) || !(o.items || []).length || o.items.length > 300) falla('pedido');
  var x = leer(p, 'provs/' + o.prov, 'mail'), C = leer(p, 'config/compras', 'responder'), neg = leer(p, 'config/negocio');
  var bien = /^[^\s@<>",;]+@[^\s@<>",;]+\.[a-z]{2,}$/i, mail = String(x.mail || '').trim(), vuelve = String(C.mail || '').trim();
  if (!bien.test(mail)) falla('mail');
  if (!bien.test(vuelve)) falla('responder');
  var nombre = limpio(neg && neg.nom || 'Un comercio', 60), nota = limpio(o.nota, 200), desde = remitente(), logo = verLogo(neg);
  var dir = limpio(neg && neg.dir, 80), tel = limpio(neg && neg.tel, 30), cuit = limpio(neg && neg.cuit, 13);
  var l = o.items.map(function (i) { return [String(Number(i.q) || 0).replace('.', ',') + (i.kg ? ' kg' : ''), limpio(i.nom, 80)]; });
  var fin = 'Para contestarle a ' + nombre + ', respondé este mail. Si no conocés este comercio, no lo respondas y avisanos a ' + DESDE + '.';
  var pago = conPlan(p);
  reservar(p.n, p.ped, mail, pago);
  try {
    GmailApp.sendEmail(mail, 'Pedido de ' + nombre, ['Pedido de ' + nombre, cuando(o), ''].concat(l.map(function (f) { return f.join('  '); }), dir ? ['', 'Entregar en ' + dir] : [], nota ? ['', nota] : [], cuit ? ['', 'CUIT ' + cuit] : [], ['', fin]).join('\n'), {from: desde, replyTo: vuelve, name: nombre + ', por DOMino Caja',
      inlineImages: logo ? {logo: logo.blob} : {}, htmlBody: hojaPedido({nombre: nombre, dir: dir, tel: tel, cuit: cuit, nota: nota, fin: fin, fecha: cuando(o), logo: logo, color: neg && neg.color, l: l})});
  } catch (err) { devolver(p.n, p.ped, mail, pago); throw err; }
  return {ok: true};
}

// La hoja del pedido: una franja con el color y el logo del negocio, y las cantidades bien grandes
function hojaPedido(d) {
  var color = /^#[0-9a-f]{6}$/i.test(d.color) ? d.color : '#123a3b', wa = String(d.tel).replace(/\D/g, '').replace(/^0/, ''), n = d.l.length, letra = 'Arial,Helvetica,sans-serif';
  if (wa && wa.indexOf('54') !== 0) wa = '549' + wa;
  return '<table width="100%" cellspacing="0" cellpadding="0" style="background:#eeeeec"><tr><td align="center" style="padding:16px 10px"><table width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;font:16px/1.45 ' + letra + ';color:#1c1c1c">'
    + '<tr><td align="center" bgcolor="' + color + '" style="background:' + color + ';border-radius:14px 14px 0 0;padding:26px 20px 24px;color:#ffffff">'
    + (d.logo ? '<table cellspacing="0" cellpadding="0"><tr><td bgcolor="#ffffff" style="background:#ffffff;border-radius:12px;padding:8px"><img src="cid:logo" alt="" width="' + d.logo.w + '" height="' + d.logo.h + '" style="display:block;border-radius:6px"></td></tr></table><div style="height:14px"></div>' : '')
    + '<b style="font-size:26px;line-height:1.2">' + esc(d.nombre) + '</b><br>te hace un pedido</td></tr>'
    + '<tr><td bgcolor="#ffffff" style="background:#ffffff;padding:20px 22px 24px;border-radius:0 0 14px 14px"><p style="margin:0 0 12px;color:#555555;font-size:15px">' + d.fecha + '. ' + (n === 1 ? 'Es 1 producto.' : 'Son ' + n + ' productos.') + '</p>'
    + '<table width="100%" cellspacing="0" cellpadding="0" style="font:16px/1.45 ' + letra + ';color:#1c1c1c">'
    + d.l.map(function (f) { return '<tr><td style="padding:12px 10px 12px 0;border-bottom:1px solid #e4e4e0">' + esc(f[1]) + '</td><td align="right" style="border-bottom:1px solid #e4e4e0;white-space:nowrap;font-weight:bold;font-size:22px;color:' + color + '">' + esc(f[0]) + '</td></tr>'; }).join('') + '</table>'
    + (d.dir || d.nota ? '<p style="margin:18px 0 0;background:#f4f4f1;border-radius:8px;padding:12px 14px">' + (d.dir ? '<b>Entregar en ' + esc(d.dir) + '</b>' : '') + (d.dir && d.nota ? '<br>' : '') + esc(d.nota) + '</p>' : '')
    + (wa.length >= 12 ? '<p style="margin:20px 0 0;text-align:center"><a href="https://wa.me/' + wa + '?text=' + encodeURIComponent('Hola, recibí el pedido de ' + d.nombre + ' del ' + d.fecha.slice(0, 10) + '. Confirmado.') + '" style="display:inline-block;background:' + color + ';color:#ffffff;text-decoration:none;font-weight:bold;padding:13px 22px;border-radius:8px">Confirmar por WhatsApp</a></p>' : '')
    + '<p style="text-align:center;color:#555555;font-size:14px;margin:16px 0 0">' + [d.tel, d.cuit && 'CUIT ' + d.cuit].filter(Boolean).map(esc).join('<br>') + (d.tel || d.cuit ? '<br>' : '') + esc(d.fin) + '</p></td></tr></table></td></tr></table>';
}

// El logo que cargó el negocio. Solo se acepta una imagen PNG o JPG liviana: cualquier otra cosa se ignora.
function verLogo(neg) {
  var g = neg && neg.logo, m = g && /^data:(image\/(?:png|jpeg));base64,([A-Za-z0-9+\/]+=*)$/.exec(String(g.src).slice(0, 400000));
  if (!m || !(g.w > 0 && g.h > 0)) return null;
  var k = Math.min(200 / g.w, 96 / g.h, 1);
  return {src: m[0], blob: Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], 'logo'), w: Math.max(1, Math.round(g.w * k)), h: Math.max(1, Math.round(g.h * k))};
}
// Sin direcciones de internet: que nadie use el nombre, la nota o un producto para mandar un enlace
function limpio(t, n) {
  return String(t === undefined || t === null ? '' : t).replace(/[\r\n<>"]/g, ' ').replace(/[a-z]+:\/\/|www\./gi, ' ').replace(/[@＠]/g, ' ')
    .replace(/[.。．｡](?=[a-z\u00a1-\uffff]{2})/gi, '. ').replace(/ +/g, ' ').trim().slice(0, n);
}

// Lee un documento con el permiso de quien pide, nunca con el del dueño del script
function leer(p, ruta, siFalta) {
  var r = UrlFetchApp.fetch(BASE + p.n + (ruta && '/' + ruta), {headers: {Authorization: 'Bearer ' + p.ficha}, muteHttpExceptions: true}), k = r.getResponseCode();
  if (k === 404) { if (siFalta) falla(siFalta); return null; }
  if (k === 401 || k === 403) falla('permiso');
  if (k !== 200) falla('falla');
  return valor({mapValue: {fields: JSON.parse(r.getContentText()).fields}});
}
function valor(x) {
  if ('mapValue' in x) { var o = {}, f = x.mapValue.fields || {}; for (var k in f) o[k] = valor(f[k]); return o; }
  if ('arrayValue' in x) return (x.arrayValue.values || []).map(valor);
  if ('integerValue' in x) return Number(x.integerValue);
  if ('nullValue' in x) return null;
  return x[Object.keys(x)[0]];
}

// Si falta el alias no se manda nada: así nunca sale desde otra dirección sin querer
function remitente() {
  if (Session.getEffectiveUser().getEmail().toLowerCase() === DESDE || GmailApp.getAliases().some(function (a) { return a.toLowerCase() === DESDE; })) return DESDE;
  falla('remitente');
}

// Con plan pago o en prueba. Las dos fechas las pone la base: el comercio no las puede cambiar.
function conPlan(p) {
  var g = leer(p, '', 'permiso'), ya = Date.now();
  if (g.hasta && Date.parse(g.hasta) > ya) return true;
  if (g.desde && Date.parse(g.desde) + 32 * 864e5 > ya) return false;
  falla('plan');
}

// Topes por día: por comercio, por dirección, de todas las pruebas juntas, y dos veces el mismo envío
function clave(n) { return Utilities.formatDate(new Date(), ZONA, 'yyyyMMdd') + '_' + n; }
function casilla(mail) { return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, mail.toLowerCase())).slice(0, 12); }
function conCandado(fn) {
  var candado = LockService.getScriptLock(); candado.waitLock(10000);
  try { return fn(PropertiesService.getScriptProperties()); } finally { candado.releaseLock(); }
}
function reservar(n, mov, mail, pago) {
  conCandado(function (P) {
    var k = clave(n), kt = clave('*'), hoy = k.slice(0, 9), m = casilla(mail); // '*' no puede ser el id de un comercio
    var d = JSON.parse(P.getProperty(k) || '{"t":0,"v":{}}'), T = JSON.parse(P.getProperty(kt) || '{"p":0,"m":{}}');
    if (MailApp.getRemainingDailyQuota() <= RESERVA || d.t >= (pago ? CON_PLAN : EN_PRUEBA) || (!pago && T.p >= PRUEBAS) || (T.m[m] || 0) >= POR_CASILLA) falla('tope');
    if ((d.v[mov] || 0) >= 2) falla('repetido');
    if (!d.t) P.getKeys().forEach(function (x) { if (/^\d{8}_/.test(x) && x.slice(0, 9) !== hoy) P.deleteProperty(x); });
    d.t++; d.v[mov] = (d.v[mov] || 0) + 1; T.m[m] = (T.m[m] || 0) + 1; if (!pago) T.p++;
    P.setProperty(k, JSON.stringify(d)); P.setProperty(kt, JSON.stringify(T));
  });
}
function devolver(n, mov, mail, pago) {
  conCandado(function (P) {
    var k = clave(n), kt = clave('*'), m = casilla(mail), d = JSON.parse(P.getProperty(k) || 'null'), T = JSON.parse(P.getProperty(kt) || 'null');
    if (d) { d.t--; d.v[mov]--; P.setProperty(k, JSON.stringify(d)); }
    if (T) { T.m[m]--; if (!pago) T.p--; P.setProperty(kt, JSON.stringify(T)); }
  });
}

function falla(codigo) { var e = new Error(codigo); e.codigo = codigo; throw e; }
function responder(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function pesos(n) { n = Math.round(Number(n) || 0); return (n < 0 ? '-$' : '$') + String(Math.abs(n)).replace(/\B(?=(\d{3})+$)/g, '.'); }
function filas(v) {
  var l = (v.items || []).map(function (i) { return [String(Number(i.q) || 0).replace('.', ',') + (i.kg ? ' kg ' : ' x ') + String(i.nom || '').slice(0, 80), pesos(Math.round(i.q * i.precio))]; });
  if (v.canje && v.canje.d) l.push(['Clientes de la casa, ' + Number(v.canje.p) + ' puntos', pesos(-v.canje.d)]);
  return l;
}
function pie(v) { return v.pts || v.canje ? (v.pts ? 'Sumaste ' + Number(v.pts) + (v.pts === 1 ? ' punto. ' : ' puntos. ') : '') + 'Tenés ' + Number(v.quedan) + '.' : ''; }
function cuando(v) { return Utilities.formatDate(new Date(Number(v.fecha)), ZONA, 'dd/MM/yyyy HH:mm'); }
function texto(v, nombre, nro) {
  return [nombre, cuando(v), 'N.º ' + nro, ''].concat(filas(v).map(function (f) { return f.join(': '); }), ['', 'Total: ' + pesos(v.total), 'Pago: ' + (MEDIOS[v.medio] || ''), pie(v), '', 'Documento no válido como factura']).join('\n');
}
function ticket(v, nombre, nro, neg, img) {
  var lugar = [neg && neg.dir, neg && neg.tel].map(function (x) { return limpio(x, 80); }).filter(Boolean), g = img && verLogo(neg);
  var td = 'style="padding:6px 0;border-bottom:1px dashed #b9c4c2;vertical-align:top"', der = td.replace('style="', 'align="right" style="white-space:nowrap;');
  return '<div style="max-width:380px;margin:0 auto;padding:20px;font:15px/1.4 Courier New,monospace;color:#17201f;background:#ffffff">'
    + (g ? '<p style="text-align:center;margin:0 0 12px"><img src="' + img + '" alt="" width="' + g.w + '" height="' + g.h + '"></p>' : '')
    + '<p style="text-align:center;margin:0 0 14px"><b style="font-size:20px">' + esc(nombre) + '</b><br>' + lugar.map(function (x) { return esc(x) + '<br>'; }).join('') + cuando(v) + '<br>N.º ' + nro + '</p><table width="100%" cellspacing="0" style="font:15px/1.4 Courier New,monospace">'
    + filas(v).map(function (f) { return '<tr><td ' + td + '>' + esc(f[0]) + '</td><td ' + der + '>' + esc(f[1]) + '</td></tr>'; }).join('')
    + '<tr><td style="padding-top:12px;font-size:20px"><b>Total</b></td><td align="right" style="padding-top:12px;font-size:20px"><b>' + pesos(v.total) + '</b></td></tr>'
    + '<tr><td colspan="2">' + esc(MEDIOS[v.medio] || '') + '</td></tr></table>'
    + '<p style="text-align:center;margin:16px 0 0">' + (pie(v) ? esc(pie(v)) + '<br>' : '') + 'Documento no válido como factura<br>¡Gracias por tu compra!</p></div>';
}

// Para autorizar los permisos la primera vez: elegir esta función y tocar Ejecutar. Manda un mail de prueba a DESDE.
function probar() {
  UrlFetchApp.fetch('https://firestore.googleapis.com/', {muteHttpExceptions: true});
  var v = {fecha: Date.now(), items: [{q: 2, nom: 'Alfajor triple', precio: 1300}], total: 2600, medio: 'efectivo', pts: 2, quedan: 66};
  var html = ticket(v, 'Kiosco de prueba', '01-000001');
  GmailApp.sendEmail(DESDE, 'Prueba de DOMino Caja', texto(v, 'Kiosco de prueba', '01-000001'), {from: remitente(), name: 'DOMino Caja', htmlBody: html,
    attachments: [Utilities.newBlob(html, 'text/html', 't.html').getAs('application/pdf').setName('ticket-prueba.pdf')]});
}
