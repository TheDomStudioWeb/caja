// Conexión de DOMino Caja con Firebase. Se compila a nube.js con: npm run armar
import {initializeApp} from 'firebase/app';
import {initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, browserPopupRedirectResolver, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithCredential, signInAnonymously, signOut, connectAuthEmulator} from 'firebase/auth';
import {initializeFirestore, persistentLocalCache, persistentMultipleTabManager, collection, doc, query, where, orderBy, limit, onSnapshot, getDoc, getDocFromCache, getDocFromServer, getDocs, setDoc, deleteDoc, writeBatch, increment, serverTimestamp, Timestamp, waitForPendingWrites, connectFirestoreEmulator} from 'firebase/firestore';

const app = initializeApp({
  apiKey: 'AIzaSyATCl2vzJ1ZYLmnO3LuF8KPitbM5Wihwlo', authDomain: 'domino-caja.firebaseapp.com', projectId: 'domino-caja',
  storageBucket: 'domino-caja.firebasestorage.app', messagingSenderId: '1003426163471', appId: '1:1003426163471:web:856f9ff998dba41ed6ac7a'
});
const auth = initializeAuth(app, {persistence: [indexedDBLocalPersistence, browserLocalPersistence], popupRedirectResolver: browserPopupRedirectResolver});
const db = initializeFirestore(app, {localCache: persistentLocalCache({tabManager: persistentMultipleTabManager()})});
if (PRUEBA) { connectAuthEmulator(auth, 'http://127.0.0.1:9099', {disableWarnings: true}); connectFirestoreEmulator(db, '127.0.0.1', 8080); }

const DIAS = 31, VINCULO = 'caja-vinculo', COLS = ['prods', 'clis', 'movs', 'cajas', 'cierres', 'config', 'users', 'provs', 'pedidos'];
const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sin 0, O, 1, I ni L, que se confunden
const nuevoCodigo = () => Array.from(crypto.getRandomValues(new Uint32Array(8)), n => LETRAS[n % LETRAS.length]).join('');
const vinculo = () => { try { return JSON.parse(localStorage.getItem(VINCULO)); } catch { return null; } };
const conTope = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(no, ms, {code: 'tiempo'}))]);

window.Nube = {
  negocio: '', rol: '', cuenta: '', equipos: [], fotos: {}, bajas: [], mando: null, alSalir() {},
  ref(c, i) { return i ? doc(db, 'negocios', this.negocio, c, i) : collection(db, 'negocios', this.negocio, c); },

  // Devuelve true si este equipo ya tiene un negocio
  async abrir(almacen) {
    this.a = almacen;
    const u = await new Promise(r => { const b = onAuthStateChanged(auth, x => { b(); r(x); }); });
    const v = vinculo();
    if (!u || (u.isAnonymous && !v)) return false;
    this.negocio = u.isAnonymous ? v.n : u.uid; this.rol = u.isAnonymous ? v.rol : 'dueno'; this.cuenta = u.email || '';
    await this.escuchar();
    return !!this.negocio;
  },
  async google() {
    PRUEBA && window.credencialDePrueba ? await signInWithCredential(auth, GoogleAuthProvider.credential(window.credencialDePrueba)) : await signInWithPopup(auth, new GoogleAuthProvider());
    return this.abrir(this.a);
  },
  async vincular(codigo, nom) {
    codigo = codigo.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (codigo.length !== 8) throw {code: 'codigo'};
    if (!auth.currentUser?.isAnonymous) await signInAnonymously(auth);
    const c = (await conTope(getDoc(doc(db, 'codigos', codigo)), 12000)).data();
    if (!c || c.vence.toMillis() < Date.now()) throw {code: 'codigo'};
    const yo = doc(db, 'negocios', c.n, 'equipos', auth.currentUser.uid);
    await deleteDoc(yo).catch(() => {});
    await conTope(setDoc(yo, {nom: nom.trim().slice(0, 40) || 'Equipo', rol: c.rol, codigo, fecha: Date.now()}), 12000);
    localStorage.setItem(VINCULO, JSON.stringify({n: c.n, rol: c.rol}));
    return this.abrir(this.a);
  },
  async codigo(rol) {
    const c = nuevoCodigo();
    await conTope(setDoc(doc(db, 'codigos', c), {n: this.negocio, rol, vence: Timestamp.fromMillis(Date.now() + 20 * 6e4)}), 12000);
    return c;
  },
  quitarEquipo(i) { return deleteDoc(this.ref('equipos', i)); },
  // Arranca los 30 días. La fecha la pone el servidor.
  async estrenar() {
    const r = doc(db, 'negocios', this.negocio);
    if (!(await conTope(getDoc(r), 12000)).exists()) await conTope(setDoc(r, {desde: serverTimestamp()}), 12000);
  },

  escuchar() {
    const D = this.a.datos, caja = this.rol === 'caja', extra = {};
    this.a.saldos = {stock: {}, fiado: {}, puntos: {}};
    const poner = (c, l) => { D[c] = l.map(x => this.a.normal(c, x)); this.a.alCambiar(c); };
    const armarConfig = () => poner('config', Object.values(extra).filter(Boolean));
    const espera = [];
    const oir = (q, fn, opcional) => espera.push(new Promise(listo => {
      let hay = false;
      this.bajas.push(onSnapshot(q, {includeMetadataChanges: false}, s => { fn(s); hay = true; if (!s.metadata.fromCache || !navigator.onLine) listo(); },
        e => { console.error('leer', e.code); if (e.code === 'permission-denied' && !opcional) this.afuera(); listo(); }));
      setTimeout(() => hay && listo(), 2500); setTimeout(listo, 12000);
    }));
    const docs = s => s.docs.map(d => ({...d.data(), id: d.id}));
    for (const c of ['prods', 'clis', 'cajas']) oir(this.ref(c), s => poner(c, docs(s)));
    // Un equipo de caja no baja las claves de quienes controlan: solo sus nombres, para poder pedirles permiso
    oir(caja ? query(this.ref('users'), where('rol', '==', 'cajero')) : this.ref('users'), s => { poner('users', docs(s)); this.anotarMando(); });
    this.mando = null; this.viejas = false;
    if (caja) this.bajas.push(onSnapshot(this.ref('config', 'mando'), s => this.mando = s.data()?.us || [], e => { this.viejas = e.code === 'permission-denied'; }));
    else oir(this.ref('config', 'mando'), s => { if (s.metadata.fromCache && !s.exists()) return; this.mando = s.data()?.us || []; this.anotarMando(); }, true);
    oir(query(this.ref('movs'), where('fecha', '>', new Date().setHours(0, 0, 0, 0) - DIAS * 864e5)), s => poner('movs', docs(s)));
    oir(query(this.ref('cierres'), orderBy('fecha', 'desc'), limit(30)), s => poner('cierres', docs(s)));
    // con las reglas viejas en Firebase no hay pedidos, pero la caja anda igual
    oir(this.ref('provs'), s => poner('provs', docs(s)), true);
    oir(query(this.ref('pedidos'), orderBy('fecha', 'desc'), limit(60)), s => poner('pedidos', docs(s)), true);
    for (const c of caja ? ['negocio', 'club'] : ['negocio', 'club', 'gastos', 'compras']) oir(this.ref('config', c), s => { extra[c] = s.exists() && {...s.data(), id: c}; armarConfig(); }, c === 'club'); // con reglas viejas en Firebase, el club no anda pero la caja sí
    oir(doc(db, 'negocios', this.negocio), s => {
      const g = s.data({serverTimestamps: 'estimate'});
      extra.plan = g && {id: 'plan', desde: g.desde.toMillis(), pago: !!g.hasta && g.hasta.toMillis() > Date.now(), hasta: g.hasta?.toMillis() || 0}; armarConfig();
    });
    for (const k of ['stock', 'fiado', 'puntos']) oir(this.ref('saldos', k), s => { this.a.saldos[k] = s.data()?.d || {}; this.a.alCambiar('movs'); });
    if (this.rol === 'dueno') oir(this.ref('equipos'), s => { this.equipos = docs(s).sort((a, b) => a.fecha - b.fecha); this.a.alCambiar('equipos'); });
    else oir(this.ref('equipos', auth.currentUser.uid), s => { if (!s.exists() && !s.metadata.fromCache) this.afuera(); });
    return Promise.all(espera);
  },
  // Quienes controlan, sin sus claves. Se actualiza solo desde un equipo que controla.
  anotarMando() {
    if (this.rol === 'caja' || !this.mando) return;
    const us = this.a.datos.users.filter(u => u.rol === 'control' && u.activo !== false && u.clave && !u.demo).map(u => ({id: u.id, nom: u.nom, sal: u.sal})).sort((a, b) => a.id < b.id ? -1 : 1);
    const t = l => JSON.stringify(l.map(u => [u.id, u.nom, u.sal]));
    if (!us.length || t(us) === t(this.mando)) return;
    this.mando = us; setDoc(this.ref('config', 'mando'), {us}).catch(e => console.error('mando', e.code));
  },
  // Prueba la clave de quien controla contra la base. Devuelve si está bien; el permiso dura 5 minutos.
  async autorizar(quien, pin, cifrar) {
    if (this.viejas) try { // con las reglas viejas en Firebase, como antes
      const l = await conTope(getDocs(query(this.ref('users'), where('rol', '==', 'control'))), 10000);
      for (const d of l.docs) { const u = d.data(); if (u.activo !== false && await cifrar(pin, u.sal) === u.clave) return true; }
      return false;
    } catch (e) { // las reglas se cambiaron con la caja abierta
      if (e.code !== 'permission-denied') throw e;
      this.mando = (await conTope(getDocFromServer(this.ref('config', 'mando')), 10000)).data()?.us || []; this.viejas = false;
    }
    quien ||= this.mando?.[0]?.id;
    const u = this.mando?.find(x => x.id === quien); if (!u) throw {code: 'falta'};
    const r = this.ref('permisos', auth.currentUser.uid), h = await cifrar(pin, u.sal), x = (await conTope(getDocFromServer(r), 10000)).data();
    const n = !x || Date.now() - x.t.toMillis() > 12 * 36e5 ? 1 : x.n + 1;
    if (n > 5) throw {code: 'tope'};
    await conTope(setDoc(r, {u: quien, h, t: serverTimestamp(), n}), 10000);
    // la base solo deja borrar la cuenta de intentos si la clave estaba bien
    try { await conTope(setDoc(r, {u: quien, h, t: serverTimestamp(), n: 0}), 10000); return true; }
    catch (e) { if (e.code === 'permission-denied') return false; throw e; }
  },
  // El dueño quitó este equipo
  afuera() {
    if (!this.negocio || this.rol === 'dueno') return this.a.alFallar();
    this.olvidar(); localStorage.removeItem(VINCULO); this.alSalir('Este equipo ya no está vinculado. Pedí un código nuevo.');
  },
  olvidar() {
    this.bajas.splice(0).forEach(f => f()); this.negocio = this.rol = this.cuenta = ''; this.equipos = []; this.fotos = {}; this.a.saldos = null;
    for (const c of COLS) this.a.datos[c] = [];
  },
  // Antes de salir se sube lo que falte, para no perder ventas hechas sin internet
  async salir() {
    await conTope(waitForPendingWrites(db), 8000);
    const caja = this.rol !== 'dueno' && this.negocio, r = caja && this.ref('equipos', auth.currentUser.uid);
    this.olvidar(); localStorage.removeItem(VINCULO);
    if (r) await deleteDoc(r).catch(() => {});
    await signOut(auth);
  },

  // Lo que cada movimiento le hace al stock, al fiado y a los puntos. Se suma en el servidor: dos cajas no se pisan.
  efecto(m, signo, stock, fiado, puntos) {
    if (!m || m.anulada) return;
    if (m.t !== 'cobro') for (const r of m.items || []) if (r.id) stock[r.id] = (stock[r.id] || 0) + signo * (m.t === 'ingreso' ? -r.q : r.q);
    const f = !m.cli ? 0 : m.t === 'cobro' ? -m.total : m.medio === 'fiado' ? m.total : 0;
    if (f) fiado[m.cli] = (fiado[m.cli] || 0) + signo * f;
    const e = Club.efecto(m);
    if (e) for (const k of ['g', 'u']) if (e[k]) { const o = (puntos[e.c] ||= {})[k] ||= {}; o[e.k] = (o[e.k] || 0) + signo * e[k]; }
  },
  // No espera a internet: queda guardado en el equipo y se sube solo
  async varios(l, avance) {
    l = l.filter(([c, i]) => c + i !== 'configplan');
    for (let k = 0; k < l.length; k += 200) {
      const b = writeBatch(db), stock = {}, fiado = {}, puntos = {}, tanda = l.slice(k, k + 200); let deFiado = '';
      for (const [c, i, x] of tanda) {
        const anula = c === 'movs' && x?.anulada && this.a.datos.movs.some(m => m.id === i);
        if (c === 'movs') { const antes = this.a.datos.movs.find(m => m.id === i); this.efecto(antes, -1, stock, fiado, puntos); this.efecto(x, 1, stock, fiado, puntos); }
        if (c === 'movs' && x && x.cli && (x.t === 'cobro' || x.medio === 'fiado')) deFiado = i;
        const ya = this.rol === 'caja' && c === 'prods' && x && this.a.datos.prods.find(p => p.id === i);
        if (ya) { const d = Object.fromEntries(Object.entries(x).filter(([y, v]) => JSON.stringify(v) !== JSON.stringify(ya[y]))); if (Object.keys(d).length) b.update(this.ref(c, i), d); continue; } // solo lo que cambió
        anula ? b.update(this.ref(c, i), {anulada: true}) : x ? b.set(this.ref(c, i), x) : b.delete(this.ref(c, i));
      }
      for (const [n, o] of [['stock', stock], ['fiado', fiado]]) {
        const d = Object.fromEntries(Object.entries(o).filter(([, q]) => q).map(([i, q]) => [i, increment(q)]));
        if (Object.keys(d).length) b.set(this.ref('saldos', n), {d, ...(n === 'fiado' && deFiado && {m: deFiado})}, {merge: true}); // «m»: qué movimiento lo explica
      }
      const dp = {};
      for (const [c, o] of Object.entries(puntos)) for (const [g, ms] of Object.entries(o)) for (const [m, q] of Object.entries(ms)) if (q) ((dp[c] ||= {})[g] ||= {})[m] = increment(q);
      if (Object.keys(dp).length) b.set(this.ref('saldos', 'puntos'), {d: dp}, {merge: true});
      b.commit().catch(e => {
        // dos cajas a la vez con el mismo premio por cumpleaños o por traer a alguien: vale el primero
        if (e.code === 'permission-denied' && tanda.every(([c, i, x]) => c === 'movs' && !x.anulada && /^(ref|cum)-/.test(i))) return;
        console.error('guardar', e.code); this.a.alFallar(e.code); });
      avance?.(Math.min(k + 200, l.length), l.length);
      if (l.length > 200) await new Promise(r => setTimeout(r));
    }
    return 0;
  },
  async vaciar() {
    for (const c of this.a.datos.clis) if (c.pase) await deleteDoc(doc(db, 'pases', c.pase)).catch(() => {});
    for (const c of [...COLS, 'saldos', 'fotos']) {
      const s = await getDocs(this.ref(c)).catch(e => { if (c !== 'provs' && c !== 'pedidos') throw e; });
      if (!s) continue; // con las reglas viejas no hay proveedores ni pedidos que borrar
      for (let k = 0; k < s.docs.length; k += 300) { const b = writeBatch(db); s.docs.slice(k, k + 300).forEach(d => b.delete(d.ref)); await b.commit(); }
    }
  },
  async todos(c) { return (await getDocs(this.ref(c))).docs.map(d => this.a.normal(c, {...d.data(), id: d.id})); },

  // Tarjeta pública del cliente: la abre cualquiera que tenga el enlace, sin entrar
  pases(l) {
    for (let k = 0; k < l.length; k += 200) {
      const b = writeBatch(db);
      for (const [i, d] of l.slice(k, k + 200)) d ? b.set(doc(db, 'pases', i), {n: this.negocio, d: JSON.stringify(d), f: Date.now()}) : b.delete(doc(db, 'pases', i));
      b.commit().catch(e => { console.error('tarjeta', e.code); this.a.alFallar(); });
    }
  },
  subido() { return conTope(waitForPendingWrites(db), 9000); },
  ficha() { return auth.currentUser.getIdToken(); },

  // Las fotos van aparte y se bajan una sola vez por equipo
  async subirFoto(t) { const i = 'f' + Date.now().toString(36) + nuevoCodigo().toLowerCase(); this.fotos[i] = t; setDoc(this.ref('fotos', i), {t}).catch(e => { console.error('foto', e.code); this.a.alFallar(); }); return i; },
  foto(i) {
    if (!(i in this.fotos)) {
      this.fotos[i] = ''; const r = this.ref('fotos', i);
      getDocFromCache(r).catch(() => getDoc(r)).then(s => { const t = s.data()?.t; if (/^data:image\//.test(t)) { this.fotos[i] = t; this.a.alCambiar('fotos'); } }, () => { delete this.fotos[i]; });
    }
    return this.fotos[i];
  }
};
