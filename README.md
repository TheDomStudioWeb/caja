# DOMino Caja

Caja para kioscos y almacenes: el celular lee los códigos de barras, cobra, descuenta stock, anota fiado y muestra cuánto quedó de ganancia.

Desarrollado por The DOM Studio Web · WhatsApp 261-3431216 · thedomstudioweb@gmail.com

## Cómo está armada
- Página estática para GitHub Pages. No hay que compilar nada para publicarla, salvo si cambia `fuente/nube.js`.
- `app.js`: pantallas. `almacen.js`: datos. `ticket.js`: comprobante, apagado hasta tener la factura de ARCA (`ENTREGAR` en `app.js`). `lector.js` y `lector-datos.js`: lector de códigos (zxing-wasm, licencia MIT).
- `club.js`: puntos de «Clientes de la casa». `pase.html`: la tarjeta que recibe el cliente por WhatsApp.
- `negocio.js`: logo, color y CUIT del negocio.
- `compras.js`: cuentas de los pedidos a proveedores.
- `manual.html`: manual para el comercio, con las capturas adentro. `manual-domino-caja.pdf` es el mismo, para descargar o imprimir.
- `correo/`: Apps Script que manda los pedidos por mail (los tickets, apagados). Su dirección va en `correo.js`.
- `fuente/nube.js`: conexión con Firebase. Se compila a `nube.js` con `npm install` y `npm run armar`.
- `firestore.rules`: reglas de la base. Se pegan en Firebase, Firestore, Reglas. **Sin ellas la app no puede leer ni guardar.**
- `sw.js`: permite abrirla sin internet. Si se agregan o sacan archivos, cambiar el número de `CACHE`.
- `?demo`: kiosco inventado que queda solo en el navegador.

La clave `apiKey` de Firebase identifica al proyecto y es pública por diseño: los datos los protegen las reglas.

## Pruebas de las reglas
Con el emulador de Firestore corriendo en el puerto 8080: `npm run reglas`. Las cuentas de los pedidos: `npm run cuentas`. Los topes de los mails: `npm run correo`.

## Datos de terceros
`catalogo/`: Open Food Facts, Open Beauty Facts y Open Products Facts, licencia ODbL. `precios/`: Precios Claros (SEPA), CC BY 4.0; detalle en `precios/LICENCIA.txt`. Se renuevan solos cada 28 a 35 días con `.github/workflows/precios.yml`, que corre los lunes; también a mano desde Actions, «Renovar precios», «Run workflow». Si los datos vienen viejos o raros, no cambia nada. Pasados 60 días sin renovar, la app deja de mostrar el precio. Foto del acceso: Gustavo Fring, Pexels.
