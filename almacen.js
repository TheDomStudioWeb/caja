// Datos compartidos entre equipos. En el enlace usa la base del artefacto; si no está, guarda solo en este navegador.
const Almacen = {
  datos: {prods: [], clis: [], movs: [], cajas: [], cierres: [], config: [], users: [], provs: [], pedidos: []}, compartido: false, db: null, assets: null, alCambiar() {}, alFallar() {},
  LOCAL: 'caja-kioscos-2',
  normal(col, d) {
    const n = v => +v || 0;
    if (col === 'movs') return {...d, fecha: n(d.fecha), n: n(d.n), total: n(d.total), con: n(d.con), items: (d.items || []).map(i => ({...i, q: n(i.q), precio: n(i.precio), costo: n(i.costo)}))};
    if (col === 'prods') return {...d, costo: n(d.costo), precio: n(d.precio), base: n(d.base), min: n(d.min), nom: String(d.nom || ''), rub: String(d.rub || 'Varios'), cod: String(d.cod || ''), bulto: n(d.bulto)};
    if (col === 'cajas') return {...d, num: n(d.num), fondo: n(d.fondo), apertura: n(d.apertura)};
    if (col === 'provs') return {...d, nom: String(d.nom || ''), min: n(d.min), max: n(d.max), dias: Array.isArray(d.dias) ? d.dias : []};
    if (col === 'pedidos') return {...d, fecha: n(d.fecha), items: (d.items || []).map(i => ({...i, q: n(i.q), costo: n(i.costo)}))};
    return d;
  },
  saldos: null, nube: null, // con Firebase, stock y fiado se suman en el servidor y las ventas se bajan solo del último mes
  async abrir(demo) {
    if (window.Nube && !demo) { this.nube = Nube; this.compartido = true; this.assets = {upload: async b => ({id: await Nube.subirFoto(await aTexto(b))})}; return Nube.abrir(this); }
    const usar = n => window.claude?.use ? Promise.race([claude.use(n).catch(() => null), new Promise(r => setTimeout(r, 15000, null))]) : null;
    this.db = await usar('db');
    if (!this.db) return this.abrirLocal();
    this.compartido = true;
    usar('assets').then(a => this.assets = a);
    // Una sola suscripción por colección: avisa los cambios de todos los equipos en vivo
    await Promise.all(Object.keys(this.datos).map(col => new Promise(listo => {
      this.db.collection(col).onSnapshot(s => {
        this.datos[col] = s.docs.map(d => this.normal(col, {...d.data(), id: d.id}));
        if (!s.metadata.fromCache) listo();
        this.alCambiar(col);
      }, e => { console.error(col, e.code); this.alFallar(); listo(); });
      setTimeout(listo, 15000);
    })));
  },
  abrirLocal() {
    const cargar = t => { const d = JSON.parse(t || '{}'); for (const c in this.datos) this.datos[c] = Object.entries(d[c] || {}).map(([id, x]) => this.normal(c, {...x, id})); };
    this.crudo = () => { try { return JSON.parse(localStorage.getItem(this.LOCAL)) || {}; } catch { return this.memoria || {}; } };
    try { cargar(localStorage.getItem(this.LOCAL)); } catch {}
    addEventListener('storage', e => { if (e.key === this.LOCAL) { cargar(e.newValue); this.alCambiar(); } });
    this.guardarLocal = l => {
      const d = this.crudo();
      for (const [c, id, x] of l) { d[c] ||= {}; if (x) d[c][id] = x; else delete d[c][id]; }
      this.memoria = d; const t = JSON.stringify(d); try { localStorage.setItem(this.LOCAL, t); } catch {}
      cargar(t); this.alCambiar();
    };
  },
  cola: {},
  poner(col, id, x) { return this.varios([[col, id, x]]); },
  // Lista de [colección, id, datos]; datos en null borra.
  async varios(l, avance) {
    l = l.map(([c, id, x]) => { if (x) { x = JSON.parse(JSON.stringify(x)); delete x.id; } return [c, id, x]; });
    if (this.nube) return this.nube.varios(l, avance);
    if (!this.db) return this.guardarLocal(l);
    let i = 0, hechos = 0, fallo = 0;
    const escribir = async ([c, id, x]) => {
      const ruta = c + '/' + id, antes = this.cola[ruta];
      const tarea = (async () => {
        if (antes) await antes;
        for (let k = 0; ; k++) try { const d = this.db.doc(ruta); return await (x ? d.set(x) : d.delete()); }
        catch (e) { if (k > 4 || !/resource_exhausted|unavailable/.test(e.code)) throw e; await new Promise(r => setTimeout(r, 700 * 2 ** k * (1 + Math.random()))); }
      })();
      this.cola[ruta] = tarea.catch(() => {});
      await tarea;
    };
    const obrero = async () => { while (i < l.length) { try { await escribir(l[i++]); } catch (e) { fallo++; console.error(e.code || e); } avance?.(++hechos, l.length); } };
    await Promise.all([obrero(), obrero(), obrero()]);
    if (fallo) this.alFallar();
    return fallo;
  }
};

const aTexto = b => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(b); });
