import { COOKIE_NAME, getSecret, json, readCookie, verifyToken } from './_lib/auth.js';

export async function GET(request: Request): Promise<Response> {
  const secret = getSecret();
  if (!secret) return json({ error: 'Авторизация не настроена на сервере' }, 500);

  const token = readCookie(request.headers.get('cookie'), COOKIE_NAME);
  const user = token ? await verifyToken(token, secret) : null;
  if (!user) return json({ error: 'Не авторизован' }, 401);
  return json({ user });
}
