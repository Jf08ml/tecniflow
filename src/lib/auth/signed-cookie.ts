/**
 * Cookies firmadas con HMAC-SHA256 (Web Crypto, funciona en el proxy y en el servidor).
 * Guardan un JSON pequeño con fecha de vencimiento; si alguien la altera, no se acepta.
 */

export const PASSWORD_STEP_COOKIE = "tf_pw";
export const SECOND_FACTOR_COOKIE = "tf_2fa";

const encoder = new TextEncoder();

function secret() {
  const s = process.env.ADMIN_SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("ADMIN_SESSION_SECRET debe tener al menos 32 caracteres");
  return s;
}

function toBase64Url(bytes: Uint8Array) {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string) {
  const bin = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function hmac(data: string) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret()), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
  ]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(data)));
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export async function sign<T extends object>(payload: T, ttlSeconds: number) {
  const body = toBase64Url(encoder.encode(JSON.stringify({ ...payload, exp: Date.now() + ttlSeconds * 1000 })));
  return `${body}.${toBase64Url(await hmac(body))}`;
}

export async function verify<T extends object>(token: string | undefined): Promise<T | null> {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  try {
    if (!timingSafeEqual(fromBase64Url(sig), await hmac(body))) return null;
    const data = JSON.parse(new TextDecoder().decode(fromBase64Url(body))) as T & { exp: number };
    if (typeof data.exp !== "number" || data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

export type PasswordStep = { email: string; remember: boolean };
export type SecondFactor = { uid: string };
