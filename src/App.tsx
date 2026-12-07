import { useEffect, useReducer, useState } from 'react';
import { fetchSession, getLastUser, logout } from './lib/authApi';
import { DealsPage } from './pages/DealsPage';
import { LoginPage } from './pages/LoginPage';
import { QuotePreview } from './pages/QuotePreview';
import { QuoteWorkspace } from './pages/QuoteWorkspace';
import { useInstallPrompt } from './pwa';
import { loadState, reducer, saveState, type View } from './store';

const steps: { key: View['name']; label: string }[] = [
  { key: 'deals', label: 'Сделка' },
  { key: 'workspace', label: 'Подбор товаров' },
  { key: 'preview', label: 'Черновик КП' },
];

export default function App() {
  // undefined — проверяем сессию, null — не авторизован, строка — логин
  const [user, setUser] = useState<string | null | undefined>(undefined);
  // true — сервер недоступен, работаем по сохранённой сессии
  const [offline, setOffline] = useState(false);
  const [loginNotice, setLoginNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchSession().then((s) => {
      if (cancelled) return;
      if (s.status === 'authed') setUser(s.user);
      else if (s.status === 'anon') setUser(null);
      else {
        const last = getLastUser();
        if (last) {
          setUser(last);
          setOffline(true);
        } else {
          setLoginNotice('Нет связи с сервером. Войти можно только при подключении к сети.');
          setUser(null);
        }
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Связь вернулась: проверяем, что сессия на сервере ещё действует.
  useEffect(() => {
    if (!offline) return;
    const recheck = () =>
      fetchSession().then((s) => {
        if (s.status === 'authed') {
          setUser(s.user);
          setOffline(false);
        } else if (s.status === 'anon') {
          setUser(null);
          setOffline(false);
        }
      });
    window.addEventListener('online', recheck);
    return () => window.removeEventListener('online', recheck);
  }, [offline]);

  if (user === undefined) {
    return <div className="flex min-h-dvh items-center justify-center text-sm text-slate-400">Загрузка…</div>;
  }
  if (user === null) {
    return (
      <LoginPage
        notice={loginNotice}
        onLogin={(u) => {
          setLoginNotice(null);
          setUser(u);
        }}
      />
    );
  }
  return (
    <AuthedApp
      user={user}
      offline={offline}
      onLogout={async () => {
        await logout();
        setOffline(false);
        setUser(null);
      }}
    />
  );
}

function AuthedApp({ user, offline, onLogout }: { user: string; offline: boolean; onLogout: () => void }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadState);
  const { canInstall, install } = useInstallPrompt();

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    if (!state.notice) return;
    const t = setTimeout(() => dispatch({ type: 'dismiss_notice' }), 3500);
    return () => clearTimeout(t);
  }, [state.notice]);

  // Новый экран открывается сверху, а не на прежней прокрутке.
  const viewName = state.view.name;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [viewName]);

  const view = state.view;
  const activeIdx = steps.findIndex((s) => s.key === view.name);

  return (
    <div className="min-h-dvh bg-slate-100 text-slate-900 print:bg-white">
      <header className="border-b border-slate-200 bg-white pt-[env(safe-area-inset-top)] print:hidden">
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-2 sm:gap-4 sm:px-6 sm:py-3">
          <button
            className="shrink-0 text-base font-semibold sm:text-lg"
            onClick={() => dispatch({ type: 'go', view: { name: 'deals' } })}
          >
            Подготовка КП
          </button>
          <span className="hidden rounded bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 lg:inline">
            Прототип · товары, цены и сделки условные
          </span>
          <ol className="ml-auto hidden items-center gap-2 text-sm md:flex">
            {steps.map((s, i) => (
              <li key={s.key} className="flex items-center gap-2">
                <span
                  className={
                    'flex h-6 w-6 items-center justify-center rounded-full text-xs ' +
                    (i <= activeIdx ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-500')
                  }
                >
                  {i + 1}
                </span>
                <span className={i === activeIdx ? 'font-medium' : 'text-slate-500'}>{s.label}</span>
                {i < steps.length - 1 && <span className="text-slate-300">→</span>}
              </li>
            ))}
          </ol>
          <div className="ml-auto flex items-center gap-2 md:ml-4">
            {canInstall && (
              <button
                className="rounded border border-blue-600 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50"
                onClick={install}
              >
                Установить
              </button>
            )}
            <span className="hidden max-w-32 truncate text-sm text-slate-500 sm:inline">{user}</span>
            <button
              className="rounded border border-slate-300 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
              onClick={onLogout}
            >
              Выйти
            </button>
          </div>
        </div>
        <div className="border-t border-slate-100 px-4 py-1.5 text-xs text-slate-500 md:hidden">
          Шаг {activeIdx + 1} из {steps.length} · <span className="font-medium text-slate-700">{steps[activeIdx]?.label}</span>
        </div>
        {offline && (
          <div role="status" className="bg-amber-50 px-4 py-1.5 text-center text-xs text-amber-800">
            Нет связи. Работаете офлайн: данные хранятся на этом устройстве.
          </div>
        )}
      </header>

      <main className="mx-auto max-w-7xl px-4 py-4 pb-24 sm:px-6 sm:py-6 lg:pb-6 print:max-w-none print:p-0">
        {view.name === 'deals' && <DealsPage state={state} dispatch={dispatch} />}
        {view.name === 'workspace' && <QuoteWorkspace state={state} dispatch={dispatch} dealId={view.dealId} />}
        {view.name === 'preview' && <QuotePreview state={state} dispatch={dispatch} dealId={view.dealId} />}
        <footer className="mt-8 text-center print:hidden">
          <button
            className="text-xs text-slate-400 underline hover:text-slate-600"
            onClick={() => confirm('Сбросить все данные прототипа?') && dispatch({ type: 'reset' })}
          >
            Сбросить демо-данные
          </button>
        </footer>
      </main>

      {state.notice && (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-2 text-sm text-white shadow-lg lg:bottom-6 print:hidden"
        >
          {state.notice}
        </div>
      )}
    </div>
  );
}
