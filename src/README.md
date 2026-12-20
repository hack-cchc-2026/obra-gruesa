# Torre de control

Con Node.js 22 o posterior, ejecuta `npm start` desde `src` y abre
<http://127.0.0.1:4100/manana>. Por defecto, solo este equipo puede acceder al servidor.

Para ensayar desde cero, ejecuta `npm run demo` desde `src`. Cada arranque reemplaza la escena
guardada por la de las 18:15, sin cartas, y usa las lecturas en caché. Solo escucha en
`127.0.0.1`, incluso si configuraste `HOST`. Usa `npm start` para retomar la escena guardada.

Para probar desde un teléfono, conecta ambos equipos a la misma red de confianza y ejecuta
`HOST=0.0.0.0 npm start`. Abre `http://<IP-local-del-computador>:4100/manana` en el teléfono.
Ese ajuste expone también la API a la red. Al terminar, detén el servidor con Ctrl+C.
