// The player's Haxball identity, for client plugins that need to prove who the player is to a
// server of theirs (app.getMyPlayer, app.signWithAuth) without ever seeing the private key.
//
// A Haxball auth key is "idkey.<x>.<y>.<d>": the x and y coordinates and the private scalar d of
// an ECDSA P-256 key, as base64url JWK fields. The public part, x, is the player's "auth" that room
// hosts see. A signature is ECDSA P-256 / SHA-256 in WebCrypto's raw r||s form, base64url encoded,
// so a server checks it by importing { kty: "EC", crv: "P-256", x, y } and verifying.

const ALGORITHM = { name: "ECDSA", namedCurve: "P-256" };
const SIGN = { name: "ECDSA", hash: { name: "SHA-256" } };
const B64URL = /^[A-Za-z0-9_-]+$/;

// { x, y, d } of an auth key, or null if it is not one.
export function parseAuthKey(authKey) {
  if (typeof authKey !== "string") return null;
  const parts = authKey.split(".");
  if (parts.length !== 4 || parts[0] !== "idkey") return null;
  const [, x, y, d] = parts;
  if (![x, y, d].every((p) => p && B64URL.test(p))) return null;
  return { x, y, d };
}

// The public auth (what room hosts see) of an auth key, or null.
export function publicAuthOf(authKey) {
  return parseAuthKey(authKey)?.x ?? null;
}

export function toBase64Url(bytes) {
  const view = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let binary = "";
  for (const b of view) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function toBytes(data) {
  if (typeof data === "string") return new TextEncoder().encode(data);
  if (data instanceof Uint8Array) return data;
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  throw new Error("signWithAuth: data must be a string or bytes");
}

// Signs `data` (a string, as UTF-8, or bytes) with the auth key.
// Returns { auth, x, y, signature }: auth === x, signature is base64url.
export async function signWithAuthKey(authKey, data, subtle = globalThis.crypto?.subtle) {
  const key = parseAuthKey(authKey);
  if (!key) throw new Error("There is no valid auth key");
  if (!subtle) throw new Error("WebCrypto is not available");
  const privateKey = await subtle.importKey(
    "jwk",
    { kty: "EC", crv: "P-256", x: key.x, y: key.y, d: key.d, ext: true, key_ops: ["sign"] },
    ALGORITHM,
    false,
    ["sign"]
  );
  const signature = await subtle.sign(SIGN, privateKey, toBytes(data));
  return { auth: key.x, x: key.x, y: key.y, signature: toBase64Url(signature) };
}

// Checks a signature made by signWithAuthKey. Used by tests and by servers that run this file.
export async function verifyAuthSignature({ x, y, signature }, data, subtle = globalThis.crypto?.subtle) {
  if (![x, y, signature].every((p) => typeof p === "string" && B64URL.test(p))) return false;
  try {
    const publicKey = await subtle.importKey("jwk", { kty: "EC", crv: "P-256", x, y, ext: true }, ALGORITHM, false, ["verify"]);
    const raw = Uint8Array.from(atob(signature.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
    return await subtle.verify(SIGN, publicKey, raw, toBytes(data));
  } catch {
    return false;
  }
}
