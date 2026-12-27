// El ticket dibujado: la misma imagen se ve en pantalla, se manda y va adentro del PDF.
const Ticket = {
  async dibujar(t, borde) { // t: {logo, negocio, cabeza[], filas[[a, b]], total, pie[[a, b]], cierre}
    const E = 2.4, W = 400, M = borde ? 22 : 0, X = M + 22, F = '"Spline Sans Mono",ui-monospace,monospace';
    try { await Promise.all([document.fonts.load(`400 15px ${F}`), document.fonts.load(`700 15px ${F}`)]); } catch {}
    const c = document.createElement('canvas'), g = c.getContext('2d'); let logo = null;
    if (t.logo) try { logo = new Image(); logo.src = t.logo; await logo.decode(); } catch { logo = null; } // sin logo el ticket sale igual
    const partir = (s, w) => { const l = ['']; for (const p of String(s).split(' ')) { const k = l.length - 1, u = l[k] ? l[k] + ' ' + p : p; g.measureText(u).width > w && l[k] ? l.push(p) : l[k] = u; } return l; };
    const pintar = real => {
      let y = M + 40;
      const letra = (n, b) => g.font = `${b ? 700 : 400} ${n}px ${F}`;
      const centro = (s, n, b) => { letra(n, b); g.textAlign = 'center'; for (const l of partir(s, W - 2 * X)) { if (real) g.fillText(l, W / 2, y); y += n * 1.45; } };
      const fila = (a, b, n = 15, neg) => {
        letra(n, neg); const der = g.measureText(b).width; g.textAlign = 'left';
        partir(a, W - 2 * X - der - 14).forEach((l, i) => { if (real) { g.textAlign = 'left'; g.fillText(l, X, y); if (!i) { g.textAlign = 'right'; g.fillText(b, W - X, y); } } y += n * 1.5; });
      };
      const raya = () => { if (real) { g.setLineDash([5, 4]); g.beginPath(); g.moveTo(X, y - 6); g.lineTo(W - X, y - 6); g.stroke(); } y += 16; };
      if (logo) { const k = Math.min(200 / logo.naturalWidth, 92 / logo.naturalHeight), w = logo.naturalWidth * k, h = logo.naturalHeight * k; if (real) g.drawImage(logo, (W - w) / 2, y - 18, w, h); y += h + 14; }
      centro(t.negocio, 21, true); t.cabeza.forEach(s => centro(s, 13)); y += 6; raya();
      t.filas.forEach(f => fila(...f)); y += 4; raya(); y += 6; fila('Total', t.total, 25, true); t.pie.forEach(f => fila(...f)); y += 4; raya();
      t.cierre.forEach(s => centro(s, 13));
      return y + 14;
    };
    const H = pintar(false) + M; c.width = W * E; c.height = Math.ceil(H * E); g.scale(E, E);
    g.fillStyle = borde ? '#d9e3e1' : '#fff'; g.fillRect(0, 0, W, H);
    if (borde) { // borde cortado, como salido de la impresora
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(M, M); const n = 24, p = (W - 2 * M) / n;
      for (let i = 0; i < n; i++) { g.lineTo(M + (i + .5) * p, M + 7); g.lineTo(M + (i + 1) * p, M); }
      g.lineTo(W - M, H - M); for (let i = n; i > 0; i--) { g.lineTo(M + (i - .5) * p, H - M - 7); g.lineTo(M + (i - 1) * p, H - M); }
      g.fill();
    }
    g.fillStyle = '#17201f'; g.strokeStyle = '#6d7876'; pintar(true);
    return c;
  },
  png: c => new Promise(r => c.toBlob(r, 'image/png')),
  pdf(c) { // una hoja de 80 mm de ancho, del largo justo
    const jpg = Uint8Array.from(atob(c.toDataURL('image/jpeg', .93).split(',')[1]), x => x.charCodeAt(0));
    const w = 226.77, h = +(w * c.height / c.width).toFixed(2), dib = `q ${w} 0 0 ${h} 0 0 cm /T Do Q`;
    const partes = [], pos = []; let largo = 0; const cod = new TextEncoder();
    const mas = x => { x = typeof x === 'string' ? cod.encode(x) : x; partes.push(x); largo += x.length; };
    const obj = (n, ...x) => { pos[n] = largo; mas(`${n} 0 obj\n`); x.forEach(mas); mas('\nendobj\n'); };
    mas('%PDF-1.4\n');
    obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, '<</Type/Pages/Kids[3 0 R]/Count 1>>');
    obj(3, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${w} ${h}]/Resources<</XObject<</T 4 0 R>>>>/Contents 5 0 R>>`);
    obj(4, `<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>\nstream\n`, jpg, '\nendstream');
    obj(5, `<</Length ${dib.length}>>\nstream\n${dib}\nendstream`);
    const x = largo; mas(`xref\n0 6\n0000000000 65535 f \n${[1, 2, 3, 4, 5].map(n => String(pos[n]).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
    return new Blob(partes, {type: 'application/pdf'});
  }
};
