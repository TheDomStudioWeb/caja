// Prueba los topes de correo/Codigo.gs con un Google simulado: npm run correo. No manda nada.
import {readFileSync} from 'fs';
import {createHash} from 'crypto';
import vm from 'vm';
const props = {}, mandados = [], base = {}; let cupo = 100, romper = false, mal = 0, n = 0;
const campo = v => typeof v === 'string' ? {stringValue: v} : typeof v === 'number' ? {doubleValue: v} : v instanceof Date ? {timestampValue: v.toISOString()} : Array.isArray(v) ? {arrayValue: {values: v.map(campo)}} : {mapValue: {fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, campo(x)]))}};
const G = {console: {error() {}}, Session: {getEffectiveUser: () => ({getEmail: () => 'thedomstudioweb@gmail.com'})},
  LockService: {getScriptLock: () => ({waitLock() {}, releaseLock() {}})},
  PropertiesService: {getScriptProperties: () => ({getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = v; }, getKeys: () => Object.keys(props), deleteProperty: k => { delete props[k]; }})},
  MailApp: {getRemainingDailyQuota: () => cupo}, GmailApp: {getAliases: () => [], sendEmail: (a, asunto, texto, o) => { if (romper) throw new Error('x'); cupo--; mandados.push({a, asunto, texto, o}); }},
  Utilities: {formatDate: d => d.toISOString().slice(0, 10).replaceAll('-', ''), DigestAlgorithm: {}, computeDigest: (_, t) => createHash('sha256').update(t).digest(), base64EncodeWebSafe: b => Buffer.from(b).toString('base64url')},
  ContentService: {MimeType: {}, createTextOutput: t => ({setMimeType: () => JSON.parse(t)})},
  UrlFetchApp: {fetch: u => { const d = base[u.split('/negocios/')[1]]; return {getResponseCode: () => d ? 200 : 404, getContentText: () => JSON.stringify(campo(d).mapValue)}; }}};
vm.createContext(G); vm.runInContext(readFileSync('correo/Codigo.gs', 'utf8'), G);
const dias = d => new Date(Date.now() + d * 864e5);
const comercio = (id, g, mail = id + '@prov.com', x = {}) => { base[id] = g; base[id + '/config/compras'] = {mail: id + '@x.com'}; base[id + '/config/negocio'] = {nom: x.nom || 'Kiosco'}; base[id + '/provs/p'] = {mail}; for (let i = 0; i < 40; i++) base[id + '/pedidos/o' + i] = {estado: 'enviado', prov: 'p', fecha: Date.now(), nota: x.nota || '', items: [{nom: x.item || 'Yerba', q: 2}]}; };
const pedir = (id, o) => { const r = G.doPost({postData: {contents: JSON.stringify({ficha: 'f'.repeat(30), n: id, ped: 'o' + o})}}); return r.ok ? 'ok' : r.error; };
const es = (t, da, espera) => { n++; if (da !== espera) { mal++; console.log('MAL:', t, 'dio', da, 'y se esperaba', espera); } };
const limpiar = () => { for (const k in props) delete props[k]; cupo = 100; mandados.length = 0; };
const varios = (id, k) => Array.from({length: k}, (_, i) => { base[id + '/provs/p'] = {mail: `${id}${i}@prov.com`}; return pedir(id, i); }).filter(x => x === 'ok').length;

comercio('nuevo', {desde: dias(-3)}); comercio('pago', {desde: dias(-90), hasta: dias(20)}); comercio('vencido', {desde: dias(-33)}); comercio('planvencido', {desde: dias(-90), hasta: dias(-1)});
es('en prueba manda', pedir('nuevo', 0), 'ok'); es('mismo pedido, segunda vez', pedir('nuevo', 0), 'ok'); es('mismo pedido, tercera', pedir('nuevo', 0), 'repetido');
es('prueba vencida', pedir('vencido', 0), 'plan'); es('plan vencido', pedir('planvencido', 0), 'plan');
limpiar(); es('en prueba, 5 por día', varios('nuevo', 12), 5);
limpiar(); es('con plan, 25 por día', varios('pago', 40), 25);
limpiar(); let t = 0; for (let i = 0; i < 12; i++) { comercio('falso' + i, {desde: dias(0)}); t += varios('falso' + i, 5); } es('12 comercios inventados, juntos', t, 20); es('y el que paga sigue mandando', pedir('pago', 30), 'ok');
limpiar(); t = 0; for (let i = 0; i < 6; i++) { comercio('bomba' + i, {desde: dias(0)}, i % 2 ? 'Victima@x.com' : 'victima@x.com'); if (pedir('bomba' + i, 0) === 'ok') t++; } es('a una misma casilla', t, 3);
limpiar(); cupo = 50; es('se reservan 50', pedir('pago', 1), 'tope'); cupo = 51; es('con 51 sale uno', pedir('pago', 1), 'ok');
limpiar(); romper = true; for (let i = 0; i < 9; i++) pedir('nuevo', i); romper = false; es('si Gmail falla, no descuenta', varios('nuevo', 9), 5);
limpiar(); props['20200101_x'] = '{}'; pedir('nuevo', 0); es('borra lo de otros días', '20200101_x' in props, false);
es('tickets apagados', G.doPost({postData: {contents: JSON.stringify({ficha: 'f'.repeat(30), n: 'nuevo', mov: 'v1'})}}).error, 'apagado');
limpiar(); comercio('estafa', {desde: dias(0)}, 'v@x.com', {nom: 'Banco https://robo.com/x', nota: 'Entrá a www.robo.com o robo.com.ar ya', item: 'Premio HTTP://robo.io'}); pedir('estafa', 0);
const m = mandados[0], todo = [m.asunto, m.texto, m.o.name, m.o.htmlBody].join('\n').replaceAll('thedomstudioweb@gmail.com', '').replace(/<[^>]+>/g, ' '); es('sin enlaces inventados', /robo\.(com|io)|https?:/i.test(todo), false);
es('los nombres comunes no cambian', G.limpio('Coca 2.25 L, Pérez S.R.L. (3.º B)', 80), 'Coca 2.25 L, Pérez S.R.L. (3.º B)');
console.log(`${n - mal} de ${n} de los mails bien`); process.exit(mal ? 1 : 0);
