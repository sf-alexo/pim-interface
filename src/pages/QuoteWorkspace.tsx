import type { Dispatch } from 'react';
import { CatalogPanel } from '../components/CatalogPanel';
import { DealCard } from '../components/DealCard';
import { QuoteLinesPanel } from '../components/QuoteLinesPanel';
import { rub } from '../lib/format';
import { isCountable, quoteTotals, validateQuote } from '../lib/pricing';
import type { Action, State } from '../store';

interface Props {
  state: State;
  dispatch: Dispatch<Action>;
  dealId: number;
}

export function QuoteWorkspace({ state, dispatch, dealId }: Props) {
  const deal = state.deals.find((d) => d.id === dealId);
  const quote = state.quotes[dealId];
  if (!deal || !quote) return <div>Сделка не найдена</div>;

  const issues = validateQuote(quote, state.products, new Date());
  const errors = issues.filter((i) => i.level === 'error' && i.code !== 'EMPTY_QUOTE').length;
  const warnings = issues.filter((i) => i.level === 'warning').length;
  const totals = quoteTotals(quote.lines.filter(isCountable));
  const openPreview = () => dispatch({ type: 'go', view: { name: 'preview', dealId } });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button
          className="text-sm text-slate-500 hover:text-slate-800"
          onClick={() => dispatch({ type: 'go', view: { name: 'deals' } })}
        >
          ← Сделки
        </button>
      </div>
      <DealCard deal={deal} />

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <CatalogPanel
          products={state.products}
          lines={quote.lines}
          onAdd={(sku) => dispatch({ type: 'add_product', dealId, sku })}
        />
        <div className="space-y-3 lg:sticky lg:top-4">
          <QuoteLinesPanel
            quote={quote}
            issues={issues}
            onChange={(sku, patch) => dispatch({ type: 'update_line', dealId, sku, patch })}
            onRemove={(sku) => dispatch({ type: 'remove_line', dealId, sku })}
            onRefreshPrice={(sku) => dispatch({ type: 'refresh_price', dealId, sku })}
            onField={(field, value) => dispatch({ type: 'set_field', dealId, field, value })}
          />
          <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-3">
            <div className="text-xs">
              {errors > 0 && <div className="text-red-700">Ошибок: {errors} — их нужно исправить перед сохранением</div>}
              {warnings > 0 && <div className="text-amber-700">Предупреждений: {warnings} — проверьте</div>}
              {errors === 0 && warnings === 0 && quote.lines.length > 0 && (
                <div className="text-green-700">Проверки пройдены</div>
              )}
            </div>
            <button
              disabled={quote.lines.length === 0}
              className="ml-auto hidden rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:bg-slate-300 lg:block"
              onClick={openPreview}
            >
              Черновик КП →
            </button>
          </div>
          <div className="rounded-lg border border-dashed border-slate-300 p-3 text-xs text-slate-500">
            <div className="mb-1 font-medium">Демо-сценарий</div>
            <button
              className="rounded border border-slate-300 bg-white px-2 py-1 hover:bg-slate-50"
              onClick={() => dispatch({ type: 'simulate_pim_change', dealId })}
            >
              Имитировать изменение цены в PIM
            </button>
            <span className="ml-2">— показывает, как инструмент ловит расхождение с каталогом.</span>
          </div>
        </div>
      </div>

      {/* Телефон и планшет: итог и переход к черновику всегда под рукой */}
      <div className="fixed inset-x-0 bottom-0 z-20 flex items-center gap-3 border-t border-slate-200 bg-white px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-[0_-2px_8px_rgba(15,23,42,0.06)] lg:hidden print:hidden">
        <button
          className="min-w-0 flex-1 text-left"
          onClick={() => document.getElementById('quote-lines')?.scrollIntoView({ behavior: 'smooth' })}
          aria-label="Перейти к позициям КП"
        >
          <div className="text-xs text-slate-500">
            Позиций: {quote.lines.length}
            {(errors > 0 || warnings > 0) && (
              <span className={errors > 0 ? ' text-red-600' : ' text-amber-600'}>
                {' · '}
                {errors > 0 ? `ошибок: ${errors}` : `предупр.: ${warnings}`}
              </span>
            )}
          </div>
          <div className="truncate text-base font-semibold tabular-nums">{rub(totals.total)}</div>
        </button>
        <button
          disabled={quote.lines.length === 0}
          className="shrink-0 rounded bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:bg-slate-300"
          onClick={openPreview}
        >
          Черновик КП →
        </button>
      </div>
    </div>
  );
}
