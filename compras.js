// Pedidos a proveedores: qué falta, cuánto conviene pedir y el texto que se manda. La pantalla está en app.js.
const Compras = {
  BASE: {activo: false, min: 3, max: 30, cubre: 10, mail: ''},
  DIAS: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],

  // Unidades por día de cada producto, según las ventas de las últimas cuatro semanas.
  // Con pocos días de uso se divide igual por siete, para que un buen sábado no infle el pedido.
  ritmo(movs, ahora = Date.now()) {
    const v = movs.filter(m => m.t === 'venta' && !m.anulada && m.fecha > ahora - 28 * 864e5), r = {};
    if (!v.length) return r;
    const dias = Math.min(28, Math.max(7, Math.ceil((ahora - Math.min(...v.map(m => m.fecha))) / 864e5)));
    for (const m of v) for (const i of m.items) if (i.id) r[i.id] = (r[i.id] || 0) + i.q / dias;
    return r;
  },
  // Sin mínimo cargado y sin ventas no se pide: seguramente es un producto que nadie está controlando
  falta(p, hay, porDia) { return hay <= p.min && (p.min > 0 || porDia > 0); },
  // Lo que se vende en los días que tiene que durar, más el mínimo. Sin ventas, el doble del mínimo.
  cuanto(p, hay, porDia, cubre) {
    const paso = p.bulto > 0 ? p.bulto : p.kg ? .5 : 1, meta = porDia > 0 ? porDia * cubre + p.min : p.min * 2;
    return +(Math.max(1, Math.ceil((meta - Math.max(0, hay)) / paso - 1e-9)) * paso).toFixed(3);
  },
  limites(C, prov) { const min = prov?.min || C.min; return {min, max: Math.max(min, prov?.max || C.max)}; },
  // l: [{p, hay, porDia}] de un proveedor. Primero lo que se termina antes; lo que pasa del máximo queda para el próximo.
  armar(l, C, prov) {
    const {min, max} = this.limites(C, prov), dura = x => x.hay <= 0 ? -1 : x.porDia > 0 ? x.hay / x.porDia : 99 + x.hay / (x.p.min || 1);
    const todos = l.filter(x => this.falta(x.p, x.hay, x.porDia)).sort((a, b) => dura(a) - dura(b) || a.p.nom.localeCompare(b.p.nom, 'es'));
    return {items: todos.slice(0, max).map(x => ({id: x.p.id, nom: x.p.nom, kg: !!x.p.kg, costo: x.p.costo, q: this.cuanto(x.p, x.hay, x.porDia, C.cubre)})), quedan: Math.max(0, todos.length - max), min, max, listo: todos.length >= min};
  },
  // «Pasa hoy», «Pasa mañana» o el próximo día de visita
  visita(dias, ahora = new Date()) {
    if (!dias?.length) return '';
    for (let k = 0; k < 7; k++) { const d = (ahora.getDay() + k) % 7; if (dias.includes(d)) return k === 0 ? 'Pasa hoy' : k === 1 ? 'Pasa mañana' : `Pasa el ${this.DIAS[d]}`; }
    return '';
  },
  renglon: i => `${i.q.toLocaleString('es-AR', {maximumFractionDigits: 3})}${i.kg ? ' kg de' : ' x'} ${i.nom}`,
  texto(negocio, ped, dir) {
    return [`*Pedido de ${negocio}*`, new Date(ped.fecha).toLocaleDateString('es-AR'), '', ...ped.items.map(this.renglon), ...(dir ? ['', `Entregar en ${dir}`] : []), ...(ped.nota ? ['', ped.nota] : []), '', '¿Me lo confirmás? Gracias.'].join('\n');
  }
};
if (typeof module !== 'undefined') module.exports = Compras;
