// Cuentas de los pedidos a proveedores: npm run cuentas
import {createRequire} from 'module';
import assert from 'assert/strict';
const C = createRequire(import.meta.url)('../compras.js'), base = {...C.BASE}, dia = 864e5, ahora = Date.now();
const p = (id, x = {}) => ({id, nom: id, min: 5, costo: 100, bulto: 0, ...x}), x = (id, hay, porDia = 0, mas) => ({p: p(id, mas), hay, porDia});

assert.equal(C.falta(p('a'), 5, 0), true); assert.equal(C.falta(p('a'), 6, 9), false);
assert.equal(C.falta(p('a', {min: 0}), 0, 0), false, 'sin mínimo ni ventas no se pide'); assert.equal(C.falta(p('a', {min: 0}), 0, 1), true);
assert.equal(C.cuanto(p('a'), 2, 3, 10), 33); assert.equal(C.cuanto(p('a', {bulto: 12}), 2, 3, 10), 36);
assert.equal(C.cuanto(p('a'), 2, 0, 10), 8, 'sin ventas, el doble del mínimo'); assert.equal(C.cuanto(p('a'), -4, 0, 10), 10, 'un stock negativo no infla');
assert.equal(C.cuanto(p('a', {kg: true, min: 1}), .3, .25, 10), 3.5); assert.equal(C.cuanto(p('a', {min: 0}), 0, .01, 1), 1);

const l = n => Array.from({length: n}, (_, i) => x('p' + i, i, 1));
assert.equal(C.armar(l(1), base).listo, false, 'nunca sale solo con un producto'); assert.equal(C.armar(l(2), base).listo, false); assert.equal(C.armar(l(3), base).listo, true);
const o = C.armar(l(6), {...base, max: 4}); assert.deepEqual([o.items.map(i => i.id), o.quedan], [['p0', 'p1', 'p2', 'p3'], 2]);
assert.deepEqual(C.limites(base, {min: 1, max: 0}), {min: 1, max: 30}); assert.deepEqual(C.limites(base, {min: 40, max: 0}), {min: 40, max: 40});
assert.equal(C.armar([x('lento', 1, .1), x('rapido', 4, 4), x('nada', 0, 0)], base).items.map(i => i.id).join(), 'nada,rapido,lento');

const v = (d, q, m = {}) => ({t: 'venta', fecha: ahora - d * dia, items: [{id: 'a', q}], ...m});
assert.equal(C.ritmo([v(.1, 7)], ahora).a, 1); assert.equal(C.ritmo([v(13.5, 14), v(1, 14), v(1, 99, {anulada: true}), v(40, 99), v(1, 9, {t: 'ingreso'})], ahora).a, 2);
const sab = new Date(2026, 11, 26); assert.deepEqual([[6], [0], [2, 5], []].map(d => C.visita(d, sab)), ['Pasa hoy', 'Pasa mañana', 'Pasa el martes', '']);
assert.match(C.texto('Lo de Ana', {fecha: ahora, nota: 'Por la tarde', items: [{q: 6, nom: 'Alfajor'}, {q: 1.5, kg: true, nom: 'Pan'}]}), /^\*Pedido de Lo de Ana\*[^]*6 x Alfajor\n1,5 kg de Pan\n\nPor la tarde/);
console.log('Cuentas de pedidos bien');
