const LAST_USER_KEY = 'kp-last-user';

/**
 * Запоминаем логин последней успешной сессии, чтобы установленное приложение открывалось без сети.
 * Это только удобство интерфейса: настоящая проверка всегда на сервере (/api/*), а данные прототипа локальные.
 */
export const getLastUser = () => localStorage.getItem(LAST_USER_KEY);
const setLastUser = (user: string | null) =>
  user ? localStorage.setItem(LAST_USER_KEY, user) : localStorage.removeItem(LAST_USER_KEY);

async function readJson(res: Response): Promise<Record<string, unknown> | null> {
  try {
    const data: unknown = await res.json();
    return data && typeof data === 'object' ? (data as Record<string, unknown>) : null;
  } catch {
    return null; // например, статический хостинг без /api вернул HTML
  }
}

export type SessionResult = { status: 'authed'; user: string } | { status: 'anon' } | { status: 'offline' };

export async function fetchSession(): Promise<SessionResult> {
  let res: Response;
  try {
    res = await fetch('/api/me', { credentials: 'same-origin' });
  } catch {
    return { status: 'offline' }; // сеть недоступна: сессию проверить нельзя
  }
  const data = await readJson(res);
  if (res.ok && typeof data?.user === 'string') {
    setLastUser(data.user);
    return { status: 'authed', user: data.user };
  }
  setLastUser(null);
  return { status: 'anon' };
}

export async function login(username: string, password: string): Promise<{ user: string } | { error: string }> {
  try {
    const res = await fetch('/api/login', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const data = await readJson(res);
    if (res.ok && typeof data?.user === 'string') {
      setLastUser(data.user);
      return { user: data.user };
    }
    return { error: typeof data?.error === 'string' ? data.error : 'Сервер авторизации недоступен' };
  } catch {
    return { error: 'Нет связи с сервером. Вход возможен только при подключении к сети.' };
  }
}

export async function logout(): Promise<void> {
  setLastUser(null);
  try {
    await fetch('/api/logout', { method: 'POST', credentials: 'same-origin' });
  } catch {
    // cookie всё равно истечёт сама; интерфейс выходит в любом случае
  }
}
