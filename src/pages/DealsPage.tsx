import type { Dispatch } from 'react';
import { stageLabels } from '../data/deals';
import { rub } from '../lib/format';
import type { Action, State } from '../store';
import type { Deal, Quote } from '../types';

interface Props {
  state: State;
  dispatch: Dispatch<Action>;
}

function StageBadge({ deal }: { deal: Deal }) {
  return (
    <span
      className={
        'rounded px-2 py-0.5 text-xs ' +
        (deal.stage === 'quote_sent' ? 'bg-green-100 text-green-800' : 'bg-slate-100 text-slate-700')
      }
    >
      {stageLabels[deal.stage]}
    </span>
  );
}

function QuoteStatus({ deal, draft }: { deal: Deal; draft?: Quote }) {
  if (deal.attachedQuote) return <span className="text-green-700">Прикреплено: {deal.attachedQuote}</span>;
  if (draft) return <span className="text-slate-500">Черновик, позиций: {draft.lines.length}</span>;
  return <span className="text-slate-400">КП нет</span>;
}

export function DealsPage({ state, dispatch }: Props) {
  const open = (id: number) => dispatch({ type: 'open_deal', dealId: id });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Мои сделки</h1>
        <p className="text-sm text-slate-500">
          В рабочей версии менеджер открывает инструмент кнопкой из карточки сделки в Битрикс24. Здесь — условный список
          сделок вместо Битрикс24.
        </p>
      </div>

      {/* Телефон: карточки */}
      <ul className="space-y-3 md:hidden">
        {state.deals.map((d) => {
          const draft = state.quotes[d.id];
          return (
            <li key={d.id} className="rounded-lg border border-slate-200 bg-white p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-medium">{d.title}</div>
                  <div className="text-xs text-slate-500">#{d.id}</div>
                </div>
                <StageBadge deal={d} />
              </div>
              <div className="mt-2 text-sm">
                <div>{d.company}</div>
                <div className="text-xs text-slate-500">{d.contactName}</div>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2 text-xs">
                <QuoteStatus deal={d} draft={draft} />
                <span className="text-sm tabular-nums">{d.amount ? rub(d.amount) : '—'}</span>
              </div>
              <button
                className="mt-3 w-full rounded bg-blue-600 px-3 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
                onClick={() => open(d.id)}
              >
                {draft ? 'Продолжить КП' : 'Подготовить КП'}
              </button>
            </li>
          );
        })}
      </ul>

      {/* Планшет и компьютер: таблица */}
      <div className="hidden overflow-x-auto rounded-lg border border-slate-200 bg-white md:block">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-2">Сделка</th>
              <th className="px-4 py-2">Клиент</th>
              <th className="px-4 py-2">Стадия</th>
              <th className="px-4 py-2 text-right">Сумма</th>
              <th className="px-4 py-2">КП</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody>
            {state.deals.map((d) => {
              const draft = state.quotes[d.id];
              return (
                <tr key={d.id} className="border-t border-slate-100">
                  <td className="px-4 py-3">
                    <div className="font-medium">{d.title}</div>
                    <div className="text-xs text-slate-500">#{d.id}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div>{d.company}</div>
                    <div className="text-xs text-slate-500">{d.contactName}</div>
                  </td>
                  <td className="px-4 py-3">
                    <StageBadge deal={d} />
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{d.amount ? rub(d.amount) : '—'}</td>
                  <td className="px-4 py-3 text-xs">
                    <QuoteStatus deal={d} draft={draft} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      className="rounded bg-blue-600 px-3 py-1.5 text-white hover:bg-blue-700"
                      onClick={() => open(d.id)}
                    >
                      {draft ? 'Продолжить КП' : 'Подготовить КП'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
