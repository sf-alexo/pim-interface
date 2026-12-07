import { useEffect, useRef, useState } from 'react';
import { rub } from '../lib/format';
import type { Deal } from '../types';

interface Props {
  deal: Deal;
  quoteNumber: string;
  total: number;
  onCommit: () => void;
  onClose: () => void;
  onToDeals: () => void;
}

// Имитация вызовов Битрикс24: реальных запросов нет, шаги идут по таймеру.
export function SaveToDealModal({ deal, quoteNumber, total, onCommit, onClose, onToDeals }: Props) {
  const steps = [
    'Формирую PDF по шаблону КП',
    `Прикрепляю файл к сделке #${deal.id}`,
    `Обновляю сумму сделки: ${rub(total)}`,
    'Перевожу сделку на стадию «КП отправлено»',
  ];
  const [done, setDone] = useState(0);
  const committed = useRef(false);

  useEffect(() => {
    if (done >= steps.length) {
      if (!committed.current) {
        committed.current = true;
        onCommit();
      }
      return;
    }
    const t = setTimeout(() => setDone((d) => d + 1), 600);
    return () => clearTimeout(t);
  }, [done, steps.length, onCommit]);

  const finished = done >= steps.length;

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-slate-900/40 sm:items-center sm:p-4 print:hidden">
      <div className="max-h-full w-full overflow-y-auto rounded-t-2xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-xl sm:max-w-[420px] sm:rounded-lg sm:p-6">
        <h3 className="text-lg font-semibold">Сохранение в Битрикс24</h3>
        <p className="mb-4 text-xs text-slate-500">Имитация: в прототипе реального подключения нет.</p>
        <ul className="space-y-2 text-sm">
          {steps.map((s, i) => (
            <li key={s} className="flex items-center gap-2">
              <span
                className={
                  'flex h-5 w-5 items-center justify-center rounded-full text-xs ' +
                  (i < done ? 'bg-green-600 text-white' : i === done ? 'animate-pulse bg-blue-200' : 'bg-slate-200')
                }
              >
                {i < done ? '✓' : ''}
              </span>
              <span className={i < done ? '' : 'text-slate-400'}>{s}</span>
            </li>
          ))}
        </ul>
        {finished && (
          <div className="mt-4 rounded bg-green-50 p-3 text-sm text-green-800">
            {quoteNumber} прикреплено к сделке «{deal.title}». Отправить клиенту можно из карточки сделки.
          </div>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button
            disabled={!finished}
            className="rounded px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-40 sm:px-3 sm:py-1.5"
            onClick={onClose}
          >
            Остаться в КП
          </button>
          <button
            disabled={!finished}
            className="rounded bg-blue-600 px-4 py-2.5 text-sm text-white hover:bg-blue-700 disabled:bg-slate-300 sm:px-3 sm:py-1.5"
            onClick={onToDeals}
          >
            К сделкам
          </button>
        </div>
      </div>
    </div>
  );
}
