# Tickets por mail

`Codigo.gs` manda el ticket en PDF desde una cuenta de Gmail. Un Gmail común deja 100 destinatarios por día, sumando todos los comercios.

1. Entrar a https://script.google.com con la cuenta que va a mandar los mails y tocar **Nuevo proyecto**.
2. Borrar lo que aparece, pegar todo `Codigo.gs` y guardar.
3. Arriba, elegir la función `probar` y tocar **Ejecutar**. Google pide permisos: elegir la cuenta, **Configuración avanzada**, **Ir a (nombre del proyecto)** y **Permitir**. Tiene que llegar un mail de prueba con un PDF.
4. **Implementar**, **Nueva implementación**, tipo **Aplicación web**. Ejecutar como: **Yo**. Quién tiene acceso: **Cualquier persona**. Tocar **Implementar**.
5. Copiar la dirección que termina en `/exec` y ponerla entre las comillas de `correo.js`.

Si se cambia el código: **Implementar**, **Administrar implementaciones**, lápiz, versión **Nueva versión**. Así la dirección no cambia.

Mientras `correo.js` está vacío, «Mandar por mail» abre la app de correo del equipo con el ticket escrito.
