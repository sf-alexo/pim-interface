import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { jwtVerify, SignJWT } from 'jose';

export const COOKIE_NAME = 'kp_session';
export const SESSION_HOURS = 8;

const ISSUER = 'kp-prototype';
const AUDIENCE = 'kp-prototype-users';
const KEY_LEN = 64;

// ---------- пароли: scrypt, формат "scrypt:<salt hex>:<key hex>" ----------
// Без символа "$", чтобы значение безопасно лежало в .env и в переменных Vercel.

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(password, salt, KEY_LEN, (err, key) => (err ? reject(err) : resolve(key))),
  );
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return `scrypt:${salt.toString('hex')}:${key.toString('hex')}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [alg, saltHex, keyHex] = stored.split(':');
  if (alg !== 'scrypt' || !saltHex || !keyHex) return false;
  const expected = Buffer.from(keyHex, 'hex');
  if (expected.length !== KEY_LEN) return false;
  const actual = await derive(password, Buffer.from(saltHex, 'hex'));
  return timingSafeEqual(actual, expected);
}

let dummyHash: Promise<string> | undefined;
/** Хеш-заглушка: для неизвестного логина тратим столько же времени, чтобы нельзя было перебирать логины. */
export function getDummyHash(): Promise<string> {
  dummyHash ??= hashPassword(randomBytes(8).toString('hex'));
  return dummyHash;
}

// ---------- конфигурация из переменных окружения ----------

/** AUTH_USERS — JSON вида {"ivan":"scrypt:...","anna":"scrypt:..."}. */
export function loadUsers(): Record<string, string> | null {
  const raw = process.env.AUTH_USERS;
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const entries = Object.entries(parsed);
    if (entries.length === 0 || !entries.every(([, v]) => typeof v === 'string')) return null;
    return parsed as Record<string, string>;
  } catch {
    return null;
  }
}

/** JWT_SECRET — случайная строка не короче 32 символов. Значения по умолчанию нет намеренно. */
export function getSecret(): Uint8Array | null {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) return null;
  return new TextEncoder().encode(secret);
}

// ---------- JWT ----------

export function signToken(username: string, secret: Uint8Array): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(username)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_HOURS}h`)
    .sign(secret);
}

/** Возвращает логин из валидного токена или null (подпись, срок, издатель, алгоритм). */
export async function verifyToken(token: string, secret: Uint8Array): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, secret, {
      issuer: ISSUER,
      audience: AUDIENCE,
      algorithms: ['HS256'],
    });
    return typeof payload.sub === 'string' ? payload.sub : null;
  } catch {
    return null;
  }
}

// ---------- cookie ----------

export function readCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return null;
}

const secureFlag = () => (process.env.VERCEL ? '; Secure' : '');

export const sessionCookie = (token: string) =>
  `${COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_HOURS * 3600}${secureFlag()}`;

export const clearedCookie = () => `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secureFlag()}`;

export function json(body: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...extraHeaders } });
}
