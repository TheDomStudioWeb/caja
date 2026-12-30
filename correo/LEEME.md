# Tickets y pedidos por mail

`Codigo.gs` manda el ticket en PDF al cliente y el pedido al proveedor desde una cuenta de Gmail. El proveedor le contesta directo al mail del comercio. Un Gmail común deja 100 destinatarios por día, sumando todos los comercios y cualquier otra app que mande desde la misma cuenta.

Topes por día, arriba en `Codigo.gs`: 5 por comercio en prueba, 25 con plan pago, 20 entre todas las pruebas, 3 a una misma dirección, y se dejan siempre 50 libres para las otras apps. Con la prueba vencida no manda. Los tickets a clientes están apagados con `TICKETS`.

Los mails salen desde la dirección que dice `DESDE`. El proyecto puede estar en otra cuenta: se comparte con la de `DESDE` como **Editor** y los pasos 3 y 4 se hacen entrando con ella, en una ventana de incógnito. Si lo implementa otra cuenta, no manda nada.

1. Entrar a https://script.google.com con la cuenta del script y tocar **Nuevo proyecto**. Conviene uno aparte, sin mezclarlo con el de otra app.
2. Borrar lo que aparece, pegar todo `Codigo.gs` y guardar.
3. Arriba, elegir la función `probar` y tocar **Ejecutar**. Google pide permisos: elegir la cuenta, **Configuración avanzada**, **Ir a (nombre del proyecto)** y **Permitir**. A la casilla de `DESDE` tiene que llegar un mail de prueba con un PDF: revisar que el remitente sea esa dirección. Si dice `remitente`, se ejecutó con otra cuenta.
4. **Implementar**, **Nueva implementación**, tipo **Aplicación web**. Ejecutar como: **Yo**. Quién tiene acceso: **Cualquier persona**. Tocar **Implementar**.
5. Copiar la dirección que termina en `/exec` y ponerla entre las comillas de `correo.js`.

Si se cambia el código: **Implementar**, **Administrar implementaciones**, lápiz, versión **Nueva versión**. Así la dirección no cambia. Hacerlo también con la cuenta de `DESDE`.

Mientras `correo.js` está vacío, «Mandar por mail» abre la app de correo del equipo con el ticket escrito.
