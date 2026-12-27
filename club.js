// «Clientes de la casa»: cuentas de puntos y tarjeta del cliente. Lo usan la caja (app.js) y la tarjeta pública (pase.html).
const Club = {
  BASE: {activo: true, cada: 1000, canje: 50, vale: 1000, invita: 25, cumple: true, regalo: 25, vence: 12, fiado: false, sin: ['Otro importe'], premios: []},
  COMPRAS: 3, // el puntaje por traer a alguien se libera cuando el nuevo compró en tres días distintos
  TOPE: 5, // altas por día con un mismo código
  esc: s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c])),
  mes(f) { const d = new Date(f); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); },
  diaMes(f) { const d = new Date(f); return String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); },
  masMeses(k, n) { const [a, m] = k.split('-').map(Number); return this.mes(new Date(a, m - 1 + n, 1)); },
  // Teléfono sin 54, 9 ni 0 adelante: así el mismo número escrito distinto no entra dos veces
  tel(t) { let d = String(t || '').replace(/\D/g, ''); if (d.length > 10) d = d.replace(/^0*54/, ''); d = d.replace(/^0/, ''); return d.length > 10 ? d.replace(/^9/, '') : d; },

  // Lo que un movimiento suma (g) y usa (u) de los puntos de un cliente
  efecto(m) { return !m || m.anulada || !m.cli ? null : {c: m.cli, k: this.mes(m.fecha), g: +m.pts || 0, u: +m.canje?.p || 0}; },
  // x = {g: {mes: puntos}, u: {mes: puntos}}. Se gastan primero los más viejos y cada mes vence entero.
  cuenta(x, vence, ahora = Date.now()) {
    const g = x?.g || {}, u = x?.u || {}, hoy = this.mes(ahora), lotes = []; let debe = 0;
    const vencer = k => { if (vence) while (lotes.length && this.masMeses(lotes[0].k, vence) < k) lotes.shift(); };
    for (const k of [...new Set([...Object.keys(g), ...Object.keys(u)])].sort()) {
      vencer(k);
      let p = +g[k] || 0; const paga = Math.min(debe, Math.max(0, p)); debe -= paga; p -= paga;
      if (p > 0) lotes.push({k, p}); else debe -= p;
      for (let q = +u[k] || 0; q > 0;) { if (!lotes.length) { debe += q; break; } const t = Math.min(q, lotes[0].p); lotes[0].p -= t; q -= t; if (!lotes[0].p) lotes.shift(); }
    }
    vencer(hoy);
    const pv = vence && lotes[0]; // el próximo mes que se vence
    return {puntos: lotes.reduce((s, l) => s + l.p, 0) - debe, vencen: pv ? {p: pv.p, mes: this.masMeses(pv.k, vence)} : null};
  },
  // Puntos de una compra: solo por lo que se paga y sin los rubros que no suman
  porCompra(C, renglones, pagado, medio, cumple, fecha = Date.now()) {
    if (!C.activo || (medio === 'fiado' && !C.fiado)) return 0;
    const todo = renglones.reduce((s, r) => s + r.imp, 0), vale = renglones.reduce((s, r) => s + (C.sin.includes(r.rub) ? 0 : r.imp), 0);
    if (!todo) return 0;
    return Math.floor(vale * pagado / todo / C.cada + 1e-9) * (C.cumple && cumple?.slice(0, 2) === this.diaMes(fecha).slice(0, 2) ? 2 : 1);
  },
  pronto(v) { return !!v && v.mes <= this.masMeses(this.mes(Date.now()), 1); }, // vence este mes o el que viene
  mesTxt(k) { const [a, m] = k.split('-').map(Number); return new Date(a, m - 1, 1).toLocaleDateString('es-AR', {month: 'long', year: 'numeric'}); },
  bases(C, negocio) {
    const $ = n => '$' + Math.round(n).toLocaleString('es-AR');
    return [`Sumás 1 punto cada ${$(C.cada)} de compra${C.sin.filter(r => r !== 'Otro importe').length ? `, salvo en ${C.sin.filter(r => r !== 'Otro importe').join(', ')}` : ''}.${C.fiado ? '' : ' Lo que se anota fiado no suma.'}`,
      `Con ${C.canje} puntos te descuentan ${$(C.vale)} en la caja. No se cambian por plata.`,
      ...(C.invita ? [`Si alguien nuevo dice tu código al anotarse, suman ${C.invita} puntos los dos después de ${this.COMPRAS} compras que sumen puntos, en días distintos. Tu propio número o alguien que ya es cliente no cuentan.`] : []),
      ...(C.cumple ? [`El mes de tu cumpleaños los puntos valen doble${C.regalo ? `, y si comprás ese día te regalan ${C.regalo}` : ''}.`] : []),
      C.vence ? `Los puntos duran ${C.vence} meses. Se usan primero los más viejos.` : 'Los puntos no vencen.',
      `Tus datos los usa ${negocio} para los puntos y los tickets. Para corregirlos o borrarlos, pedilo en el mostrador.`];
  },
  // d: {neg, nom, cod, p, vencen, trajo: [{nom, ok}], C, premios: [{nom, p}]}
  tarjeta(d) {
    const e = this.esc, C = d.C, viejo = d.vencen && d.vencen.mes < this.mes(Date.now()), p = Math.max(0, (+d.p || 0) - (viejo ? +d.vencen.p : 0)), falta = C.canje - p % C.canje, vales = Math.floor(p / C.canje), $ = n => '$' + Math.round(n).toLocaleString('es-AR');
    return `<article class="libreta"><header><b>${e(d.neg)}</b><span>Clientes de la casa</span></header>
    <h2>${e(d.nom)}</h2><p class="puntos num"><strong>${p.toLocaleString('es-AR')}</strong> ${p === 1 ? 'punto' : 'puntos'}</p>
    <ul><li><span>${vales ? 'Tenés para descontar' : 'Te faltan'}</span><b class="num">${vales ? $(vales * C.vale) : falta + (falta === 1 ? ' punto' : ' puntos')}</b></li>
    <li><span>Cada ${C.canje} puntos</span><b class="num">${$(C.vale)} menos</b></li>
    ${(d.premios || []).map(x => `<li><span>${e(x.nom)}</span><b class="num">${+x.p} puntos</b></li>`).join('')}
    ${!viejo && this.pronto(d.vencen) ? `<li><span>Vencen al terminar ${e(this.mesTxt(d.vencen.mes))}</span><b class="num">${+d.vencen.p}</b></li>` : ''}
    ${(d.trajo || []).map(x => `<li><span>Trajiste a ${e(x.nom)}</span><b>${x.ok ? 'Ya sumó' : 'Pendiente'}</b></li>`).join('')}</ul>
    ${C.invita ? `<div class="micodigo"><span>Tu código para traer a alguien</span><strong class="num">${e(d.cod)}</strong></div>` : ''}
    <details><summary>Cómo funciona</summary>${this.bases(C, d.neg).map(t => `<p>${e(t)}</p>`).join('')}</details></article>`;
  }
};
if (typeof module !== 'undefined') module.exports = Club;
