// รหัสผ่านหน้าเดียว: เซ็นคุกกี้ด้วย HMAC-SHA256 พร้อมเวลาหมดอายุ
// ใช้ Web Crypto (crypto.subtle) ล้วน ๆ เพื่อให้ทำงานได้ทั้งใน Edge middleware และ Node route handler

export const AUTH_COOKIE_NAME = "fess07_auth";

function toBase64Url(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  const base64 = btoa(binary);
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function getKey(secret: string) {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
}

async function sign(secret: string, payload: string): Promise<string> {
  const key = await getKey(secret);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload));
  return toBase64Url(sig);
}

export async function createAuthToken(secret: string, maxAgeSeconds = 60 * 60 * 24 * 14): Promise<string> {
  const exp = Date.now() + maxAgeSeconds * 1000;
  const payload = String(exp);
  const sig = await sign(secret, payload);
  return `${payload}.${sig}`;
}

export async function verifyAuthToken(secret: string, token: string | undefined | null): Promise<boolean> {
  if (!token) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  if (!Number.isFinite(Number(payload)) || Number(payload) < Date.now()) return false;
  const expected = await sign(secret, payload);
  if (expected.length !== sig.length) return false;
  // constant-time-ish compare
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0;
}
