// Datos y logo del negocio: salen en el ticket, en los mails y, más adelante, en la factura.
const Negocio = {
  // El número de control del CUIT avisa si se escribió mal un dígito
  cuitBien(t) {
    const d = String(t).replace(/\D/g, ''); if (d.length !== 11) return false;
    const r = 11 - [5, 4, 3, 2, 7, 6, 5, 4, 3, 2].reduce((s, m, i) => s + m * d[i], 0) % 11;
    return (r === 11 ? 0 : r) === +d[10];
  },
  cuit: t => String(t || '').replace(/\D/g, '').replace(/^(\d{2})(\d{8})(\d)$/, '$1-$2-$3'),
  rgb: h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)),
  luz: c => c.map(x => (x /= 255) <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4).reduce((s, x, i) => s + x * [.2126, .7152, .0722][i], 0),
  // Arriba va letra blanca: se oscurece hasta que se lea bien
  legible(h) {
    let c = this.rgb(h); while (1.05 / (this.luz(c) + .05) < 5) c = c.map(x => x * .94);
    return '#' + c.map(x => Math.round(x).toString(16).padStart(2, '0')).join('');
  },
  // El color más presente del logo, sin contar blancos, negros ni grises
  color(px) {
    const v = {};
    for (let i = 0; i < px.length; i += 16) {
      const [r, g, b, a] = px.slice(i, i + 4), M = Math.max(r, g, b), sat = M ? (M - Math.min(r, g, b)) / M : 0;
      if (a < 128 || M < 40 || sat < .25) continue;
      const k = [r, g, b].map(x => x >> 5).join(), o = v[k] ||= {n: 0, r: 0, g: 0, b: 0}; o.n += sat; o.r += r * sat; o.g += g * sat; o.b += b * sat;
    }
    const m = Object.values(v).sort((a, b) => b.n - a.n)[0];
    return m ? '#' + [m.r, m.g, m.b].map(x => Math.round(x / m.n).toString(16).padStart(2, '0')).join('') : '';
  },
  // Deja el logo sin márgenes vacíos, en 360 px como mucho y liviano. Devuelve {src, w, h, color}
  async logo(archivo) {
    const i = new Image(), u = URL.createObjectURL(archivo);
    try { i.src = u; await i.decode(); } finally { URL.revokeObjectURL(u); }
    const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return [c, c.getContext('2d', {willReadFrequently: true})]; };
    const W = i.naturalWidth || 600, H = i.naturalHeight || 600, k = Math.min(1, 900 / Math.max(W, H)), [a, g] = lienzo(W * k, H * k);
    g.drawImage(i, 0, 0, a.width, a.height);
    const px = g.getImageData(0, 0, a.width, a.height).data, lleno = p => px[p + 3] > 20 && !(px[p] > 244 && px[p + 1] > 244 && px[p + 2] > 244);
    let x0 = a.width, y0 = a.height, x1 = -1, y1 = -1, claro = 0, n = 0, vacio = false;
    for (let y = 0; y < a.height; y++) for (let x = 0; x < a.width; x++) {
      const p = (y * a.width + x) * 4; if (px[p + 3] < 128) vacio = true; else { n++; if (Math.min(px[p], px[p + 1], px[p + 2]) > 200) claro++; }
      if (lleno(p)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    const oscuro = vacio && n && claro / n > .7; // logo blanco sin fondo: en papel no se vería
    if (oscuro) { x0 = a.width; y0 = a.height; x1 = y1 = -1; for (let y = 0; y < a.height; y++) for (let x = 0; x < a.width; x++) if (px[(y * a.width + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    if (x1 < 0) { x0 = y0 = 0; x1 = a.width - 1; y1 = a.height - 1; }
    const w = x1 - x0 + 1, h = y1 - y0 + 1, m = oscuro ? Math.round(Math.max(w, h) * .07) : 0, e = Math.min(1, 360 / (Math.max(w, h) + 2 * m)), [c, d] = lienzo((w + 2 * m) * e, (h + 2 * m) * e);
    d.fillStyle = oscuro ? '#222222' : '#ffffff'; d.fillRect(0, 0, c.width, c.height); d.imageSmoothingQuality = 'high'; d.drawImage(a, x0, y0, w, h, m * e, m * e, w * e, h * e);
    let src = c.toDataURL('image/png'); if (src.length > 80000) src = c.toDataURL('image/jpeg', .86);
    return {src, w: c.width, h: c.height, color: this.color(px)};
  }
};
