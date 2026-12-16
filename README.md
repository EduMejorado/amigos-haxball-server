# amigos-haxball-server

Servidor de presencia del plugin **Amigos** para [node-haxball-client](https://github.com/wxyz-abcd/node-haxball-client):
los jugadores se agregan por su auth y ven quién está conectado y en qué sala.

El plugin usa por defecto `wss://amigos-haxball.fedro.workers.dev`, que es la versión para
Cloudflare de este repositorio (`worker/`), publicada y mantenida por fedro47. Cualquiera puede
hostear su propio servidor y ponerlo en la opción `servidor` del plugin: los que quieran verse
tienen que usar el mismo.

## Qué recibe y qué guarda el servidor

- **Auth público**: la parte pública de tu auth key de Haxball (la misma que ve el host de una
  sala). Para probar que sos vos, el plugin firma un desafío al azar con tu clave; **la clave
  privada nunca se manda**, solo la firma.
- **Nick**: el nombre con el que jugás.
- **Lista de amigos**: los auths que agregaste, y las solicitudes que rechazaste.
- **Sala en la que estás** (si `compartirSala` está activado): nombre, id, cantidad de jugadores y
  si tiene contraseña. No se guarda: solo se les pasa a tus amigos conectados.
- **Avatar** (si `compartirAvatar` está activado): el de Ajustes → Misc, PNG, JPEG, GIF o WebP de
  hasta 10 MB.
- **Última conexión**: cuándo te conectaste por última vez.
- **Mensajes privados** entre amigos (hasta 300 caracteres): si tu amigo está conectado se le pasan
  sin guardarse; si no, se guardan (hasta 50) solo hasta que se conecta, y ahí se borran.

Solo tus amigos (los que se aceptaron mutuamente) ven tu sala, tu estado y tu avatar. Quien te
mandó una solicitud ve tu nick y tu avatar.

**Lista pública**: todos los que usan el plugin aparecen en una lista que cualquier jugador
conectado puede ver, con nick, avatar, si está conectado y su última conexión. Se puede salir con
la opción `listaPublica` del plugin (queda guardado en el servidor). La sala aparece ahí solo si el
plugin lo pide (opción `salaEnListaPublica`, que además necesita `compartirSala`); las versiones
anteriores del plugin nunca la muestran.

**Desde la sala**: si compartís tu sala, el plugin manda también tu número de jugador en ella, así
otro jugador de esa sala que use el plugin puede mandarte una solicitud con clic derecho sobre tu
nombre (el servidor le dice qué auth tiene ese jugador; el host de la sala ya lo ve igual). El código no guarda IPs ni historial de salas (Cloudflare, como cualquier hosting, puede llevar sus propios registros de acceso).
Solo tus amigos (los que se aceptaron mutuamente) ven tu sala, tu estado y tu avatar. Con
`aparecerEnSala` activado, los otros jugadores **de tu misma sala** que tienen el plugin ven tu nick,
tu auth público y tu avatar, para poder agregarte; nadie de afuera de la sala lo ve. Quien te
mandó una solicitud ve tu nick y tu avatar. El código no guarda IPs ni historial de salas (Cloudflare, como cualquier hosting, puede llevar sus propios registros de acceso).

## Dos versiones, el mismo protocolo

- `worker/`: Cloudflare Worker con un Durable Object (SQLite). Es la que usa el plugin. Ver
  [worker/README.md](worker/README.md) para publicarla.
- `server.js`: la misma en Node.js, para hostearla en cualquier lado.

```
npm install
npm start          # ws://0.0.0.0:8787 (PORT para cambiarlo, DATA_DIR para los datos)
npm test           # Node 22+; con SERVER_URL=ws://... prueba otro servidor (por ejemplo el Worker)
```

El protocolo está explicado al principio de `server.js`.

Para probar con una sola computadora, `node fake-friend.js <tu auth>` conecta un segundo jugador
falso que te manda una solicitud (ver el principio de ese archivo).

## Licencia

MIT
