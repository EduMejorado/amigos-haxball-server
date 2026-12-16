// A fake second player, to try the Amigos plugin with a single computer.
//
//   node fake-friend.js <your auth> [room id] [server url] [avatar image]
//
// It connects to the presence server with its own auth (saved in fake-friend-key.txt) and sends
// you a friend request; accept it in the panel. Every 15 seconds it moves between the room list and
// a room ("Sala de prueba"; give a real room id and the "Unirse" button takes you to that room).
// With an image (PNG, JPEG, GIF or WebP, up to 2 MB) it uses it as its avatar. Use "-" to skip an
// argument, e.g. node fake-friend.js <auth> - - gato.gif

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { signWithAuthKey } from "./authIdentity.js";

const args = process.argv.slice(2).map((a) => (a === "-" ? undefined : a));
const [yourAuth, roomId = null, url = "wss://amigos-haxball.fedro.workers.dev", avatarPath = null] = args;
if (!/^[A-Za-z0-9_-]{43}$/.test(yourAuth ?? "")) {
  console.log("Usage: node fake-friend.js <your auth> [room id] [server url] [avatar image]");
  console.log("Your auth is shown in the Amigos panel (F6) or with /miauth in a room's chat.");
  process.exit(1);
}

const KEY_FILE = fileURLToPath(new URL("./fake-friend-key.txt", import.meta.url));
let key;
try {
  key = readFileSync(KEY_FILE, "utf8").trim();
} catch {
  const { subtle } = globalThis.crypto;
  const pair = await subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const jwk = await subtle.exportKey("jwk", pair.privateKey);
  key = `idkey.${jwk.x}.${jwk.y}.${jwk.d}`;
  writeFileSync(KEY_FILE, key);
}
const myAuth = key.split(".")[1];

const statuses = [
  { screen: "roomList", room: null },
  { screen: "game", room: { name: "Sala de prueba", id: roomId, password: false, players: 3, maxPlayers: 10, host: false } },
];
let step = 0;
let accepted = false;

const ws = new WebSocket(url);
ws.onopen = () => console.log(`Connected to ${url}`);
ws.onclose = () => {
  console.log("Disconnected (is the server running?)");
  process.exit(0);
};
ws.onmessage = async (event) => {
  const msg = JSON.parse(event.data);
  switch (msg.t) {
    case "challenge": {
      const s = await signWithAuthKey(key, "hbfriends:" + msg.nonce);
      ws.send(JSON.stringify({ t: "hello", x: s.x, y: s.y, signature: s.signature, name: "AmigoFalso", friends: [yourAuth], status: statuses[0] }));
      break;
    }
    case "welcome":
      console.log("\nFake friend's auth:\n\n  " + myAuth + "\n");
      // Sent again on its own: if you removed it before, the list in the hello does not count.
      ws.send(JSON.stringify({ t: "friends", friends: [yourAuth] }));
      console.log("It sent you a friend request: accept it in the panel (F6).");
      if (avatarPath) ws.send(JSON.stringify({ t: "avatarUpload" }));
      setInterval(() => {
        step = (step + 1) % statuses.length;
        ws.send(JSON.stringify({ t: "status", status: statuses[step] }));
        console.log(step ? "-> Joined 'Sala de prueba'" : "-> Back to the room list");
      }, 15000);
      break;
    case "avatarTicket": {
      // The avatar goes over HTTP, with the one-use ticket the server just gave.
      const http = url.replace(/^ws/, "http").replace(/\/+$/, "");
      const res = await fetch(`${http}/avatar/${myAuth}?ticket=${msg.ticket}`, { method: "PUT", body: readFileSync(avatarPath) });
      console.log(res.ok ? `Avatar sent: ${avatarPath}` : `The server refused the avatar (${res.status}): it must be a PNG, JPEG, GIF or WebP of up to 2 MB`);
      break;
    }
    case "relations": {
      const now = msg.friends.some((f) => f.auth === yourAuth);
      if (now && !accepted) console.log("You accepted: we are friends now.");
      if (!now && accepted) console.log("We are not friends anymore (you removed me).");
      accepted = now;
      break;
    }
    case "presence":
      if (msg.auth === yourAuth) console.log(msg.online ? `I see you online: ${msg.name}` : "You went offline");
      break;
  }
};
