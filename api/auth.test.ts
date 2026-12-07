import { execFileSync } from 'node:child_process';
import { SignJWT } from 'jose';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { COOKIE_NAME, hashPassword, readCookie, signToken, verifyPassword, verifyToken } from './_lib/auth.js';
import { POST as login } from './login.js';
import { POST as logout } from './logout.js';
import { GET as me } from './me.js';

const SECRET_STR = 'x'.repeat(40);
const secret = new TextEncoder().encode(SECRET_STR);

let ivanHash: string;
beforeAll(async () => {
  ivanHash = await hashPassword('correct horse');
});

beforeEach(() => {
  process.env.JWT_SECRET = SECRET_STR;
  process.env.AUTH_USERS = JSON.stringify({ ivan: ivanHash });
  delete process.env.VERCEL;
});

const loginReq = (body: unknown) =>
  new Request('http://x/api/login', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) });

const cookieOf = (res: Response) => res.headers.get('set-cookie')!;
const tokenOf = (res: Response) => readCookie(cookieOf(res), COOKIE_NAME)!;

describe('пароли', () => {
  it('верный пароль проходит, неверный нет, хеши солёные', async () => {
    const a = await hashPassword('pw');
    const b = await hashPassword('pw');
    expect(a).not.toBe(b);
    expect(a).not.toContain('$');
    expect(await verifyPassword('pw', a)).toBe(true);
    expect(await verifyPassword('PW', a)).toBe(false);
  });
  it('битый хеш не пропускает и не падает', async () => {
    expect(await verifyPassword('pw', 'garbage')).toBe(false);
    expect(await verifyPassword('pw', 'scrypt:zz:zz')).toBe(false);
  });
  it('скрипт hash-password даёт хеш, совместимый с сервером', async () => {
    const out = execFileSync('node', ['scripts/hash-password.mjs', 'из-скрипта']).toString().trim();
    expect(await verifyPassword('из-скрипта', out)).toBe(true);
  });
});

describe('JWT', () => {
  it('валидный токен возвращает логин', async () => {
    expect(await verifyToken(await signToken('ivan', secret), secret)).toBe('ivan');
  });
  it('чужая подпись отклоняется', async () => {
    const other = new TextEncoder().encode('y'.repeat(40));
    expect(await verifyToken(await signToken('ivan', other), secret)).toBeNull();
  });
  it('просроченный токен отклоняется', async () => {
    const t = await new SignJWT({})
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject('ivan')
      .setIssuer('kp-prototype')
      .setAudience('kp-prototype-users')
      .setIssuedAt(Math.floor(Date.now() / 1000) - 7200)
      .setExpirationTime(Math.floor(Date.now() / 1000) - 3600)
      .sign(secret);
    expect(await verifyToken(t, secret)).toBeNull();
  });
  it('токен без подписи (alg none) и мусор отклоняются', async () => {
    const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
    const none = `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: 'ivan', iss: 'kp-prototype', aud: 'kp-prototype-users' })}.`;
    expect(await verifyToken(none, secret)).toBeNull();
    expect(await verifyToken('abc', secret)).toBeNull();
  });
  it('токен с другим издателем отклоняется', async () => {
    const t = await new SignJWT({}).setProtectedHeader({ alg: 'HS256' }).setSubject('ivan').setIssuer('evil').setExpirationTime('1h').sign(secret);
    expect(await verifyToken(t, secret)).toBeNull();
  });
});

describe('POST /api/login', () => {
  it('успех: 200 и httpOnly cookie с JWT', async () => {
    const res = await login(loginReq({ username: 'ivan', password: 'correct horse' }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ user: 'ivan' });
    const c = cookieOf(res);
    expect(c).toMatch(/HttpOnly/);
    expect(c).toMatch(/SameSite=Strict/);
    expect(c).toMatch(/Max-Age=28800/);
    expect(c).not.toMatch(/Secure/);
    expect(await verifyToken(tokenOf(res), secret)).toBe('ivan');
  });
  it('на Vercel cookie получает флаг Secure', async () => {
    process.env.VERCEL = '1';
    const res = await login(loginReq({ username: 'ivan', password: 'correct horse' }));
    expect(cookieOf(res)).toMatch(/; Secure/);
  });
  it('неверный пароль и неизвестный логин дают одинаковый 401 без cookie', async () => {
    const a = await login(loginReq({ username: 'ivan', password: 'nope' }));
    const b = await login(loginReq({ username: 'ghost', password: 'nope' }));
    const c = await login(loginReq({ username: '__proto__', password: 'nope' }));
    for (const r of [a, b, c]) {
      expect(r.status).toBe(401);
      expect(r.headers.get('set-cookie')).toBeNull();
    }
    expect(await a.json()).toEqual(await b.json());
  });
  it('некорректный ввод: 400', async () => {
    expect((await login(loginReq('не json'))).status).toBe(400);
    expect((await login(loginReq({ username: 'ivan' }))).status).toBe(400);
    expect((await login(loginReq({ username: 'ivan', password: 123 }))).status).toBe(400);
    expect((await login(loginReq({ username: 'ivan', password: 'a'.repeat(201) }))).status).toBe(400);
  });
  it('нет настроек: 500, а не вход без проверки', async () => {
    delete process.env.JWT_SECRET;
    expect((await login(loginReq({ username: 'ivan', password: 'correct horse' }))).status).toBe(500);
    process.env.JWT_SECRET = 'short';
    expect((await login(loginReq({ username: 'ivan', password: 'correct horse' }))).status).toBe(500);
    process.env.JWT_SECRET = SECRET_STR;
    process.env.AUTH_USERS = '{не json';
    expect((await login(loginReq({ username: 'ivan', password: 'correct horse' }))).status).toBe(500);
  });
});

describe('GET /api/me и POST /api/logout', () => {
  const meReq = (cookie?: string) => new Request('http://x/api/me', { headers: cookie ? { cookie } : {} });

  it('с cookie после входа возвращает пользователя', async () => {
    const res = await login(loginReq({ username: 'ivan', password: 'correct horse' }));
    const r = await me(meReq(`other=1; ${COOKIE_NAME}=${tokenOf(res)}`));
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ user: 'ivan' });
  });
  it('без cookie и с подделанным токеном — 401', async () => {
    expect((await me(meReq())).status).toBe(401);
    expect((await me(meReq(`${COOKIE_NAME}=abc.def.ghi`))).status).toBe(401);
  });
  it('logout сбрасывает cookie', async () => {
    const c = cookieOf(await logout());
    expect(c).toMatch(/Max-Age=0/);
    expect(c.startsWith(`${COOKIE_NAME}=;`)).toBe(true);
  });
});
