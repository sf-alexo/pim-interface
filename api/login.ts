import { getDummyHash, getSecret, json, loadUsers, sessionCookie, signToken, verifyPassword } from './_lib/auth.js';

export async function POST(request: Request): Promise<Response> {
  const secret = getSecret();
  const users = loadUsers();
  if (!secret || !users) return json({ error: 'Авторизация не настроена на сервере' }, 500);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Некорректный запрос' }, 400);
  }
  const { username, password } = (body ?? {}) as Record<string, unknown>;
  if (
    typeof username !== 'string' ||
    typeof password !== 'string' ||
    !username.trim() ||
    !password ||
    username.length > 100 ||
    password.length > 200
  ) {
    return json({ error: 'Введите логин и пароль' }, 400);
  }

  const login = username.trim();
  const stored = Object.hasOwn(users, login) ? users[login] : undefined;
  // Проверяем пароль всегда, даже для неизвестного логина: время ответа не выдаёт, какие логины существуют.
  const passwordOk = await verifyPassword(password, stored ?? (await getDummyHash()));
  if (!stored || !passwordOk) return json({ error: 'Неверный логин или пароль' }, 401);

  const token = await signToken(login, secret);
  return json({ user: login }, 200, { 'Set-Cookie': sessionCookie(token) });
}
