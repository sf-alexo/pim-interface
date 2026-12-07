import { useState, type FormEvent } from 'react';
import { login } from '../lib/authApi';

export function LoginPage({ onLogin, notice }: { onLogin: (user: string) => void; notice?: string | null }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const result = await login(username.trim(), password);
    setBusy(false);
    if ('user' in result) onLogin(result.user);
    else setError(result.error);
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-slate-100 px-4 py-8">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-lg border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-3">
          <img src="./icon-192.png" alt="" className="h-10 w-10 shrink-0 rounded-lg" />
          <div>
            <h1 className="text-lg font-semibold">Подготовка КП</h1>
            <p className="text-sm text-slate-500">Войдите, чтобы продолжить</p>
          </div>
        </div>
        {notice && (
          <div role="status" className="rounded bg-amber-50 px-3 py-2 text-sm text-amber-800">
            {notice}
          </div>
        )}
        <label className="block text-sm">
          Логин
          <input
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            autoFocus
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </label>
        <label className="block text-sm">
          Пароль
          <input
            type="password"
            className="mt-1 w-full rounded border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error && (
          <div role="alert" className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}
        <button
          type="submit"
          disabled={busy || !username.trim() || !password}
          className="w-full rounded bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:bg-slate-300"
        >
          {busy ? 'Входим…' : 'Войти'}
        </button>
      </form>
    </div>
  );
}
