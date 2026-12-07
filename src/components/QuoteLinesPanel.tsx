import { DISCOUNT_LIMIT_PCT, VAT_RATE } from '../config';
import { rub } from '../lib/format';
import { isCountable, lineTotals, quoteTotals } from '../lib/pricing';
import type { Issue, Quote, QuoteLine } from '../types';

interface Props {
  quote: Quote;
  issues: Issue[];
  onChange: (sku: string, patch: Partial<Pick<QuoteLine, 'qty' | 'discountPct'>>) => void;
  onRemove: (sku: string) => void;
  onRefreshPrice: (sku: string) => void;
  onField: (field: 'comment' | 'deliveryTerms', value: string) => void;
}

const parseNum = (v: string) => (v.trim() === '' ? NaN : Number(v.replace(',', '.')));

export function QuoteLinesPanel({ quote, issues, onChange, onRemove, onRefreshPrice, onField }: Props) {
  const totals = quoteTotals(quote.lines.filter(isCountable));

  return (
    <section id="quote-lines" className="flex scroll-mt-4 flex-col rounded-lg border border-slate-200 bg-white">
      <div className="flex items-center justify-between border-b border-slate-100 p-4">
        <h2 className="font-semibold">Позиции КП</h2>
        <span className="text-xs text-slate-500">{quote.number}</span>
      </div>

      {quote.lines.length === 0 ? (
        <div className="p-8 text-center text-sm text-slate-400">Добавьте товары из каталога</div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {quote.lines.map((l, i) => {
            const t = lineTotals(l);
            const lineIssues = issues.filter((x) => x.sku === l.sku);
            const priceChanged = lineIssues.some((x) => x.code === 'PRICE_CHANGED');
            return (
              <li key={l.sku} className="px-4 py-3">
                <div className="flex items-start gap-2">
                  <span className="w-5 pt-0.5 text-xs text-slate-400">{i + 1}.</span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium">{l.nameSnapshot}</div>
                    <div className="text-xs text-slate-500">
                      {l.sku} · {rub(l.priceSnapshot)} / шт
                    </div>
                  </div>
                  <button
                    className="-m-2 p-2 text-slate-400 hover:text-red-600"
                    aria-label="Удалить позицию"
                    title="Удалить позицию"
                    onClick={() => onRemove(l.sku)}
                  >
                    ✕
                  </button>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 pl-7 text-sm">
                  <label className="flex items-center gap-1 text-xs text-slate-500">
                    Кол-во
                    <input
                      type="number"
                      min={1}
                      step={1}
                      inputMode="numeric"
                      className="w-20 rounded border border-slate-300 px-2 py-2 text-right text-sm sm:w-16 sm:py-1"
                      value={Number.isFinite(l.qty) ? l.qty : ''}
                      onChange={(e) => onChange(l.sku, { qty: parseNum(e.target.value) })}
                    />
                  </label>
                  <label className="flex items-center gap-1 text-xs text-slate-500">
                    Скидка, %
                    <input
                      type="number"
                      min={0}
                      max={99}
                      step={0.5}
                      inputMode="decimal"
                      className={
                        'w-20 rounded border px-2 py-2 text-right text-sm sm:w-16 sm:py-1 ' +
                        (l.discountPct > DISCOUNT_LIMIT_PCT ? 'border-amber-500 bg-amber-50' : 'border-slate-300')
                      }
                      value={Number.isFinite(l.discountPct) ? l.discountPct : ''}
                      onChange={(e) => onChange(l.sku, { discountPct: parseNum(e.target.value) })}
                    />
                  </label>
                  <div className="ml-auto text-right tabular-nums">
                    {isCountable(l) ? rub(t.net) : '—'}
                    {isCountable(l) && t.discount > 0 && <div className="text-xs text-slate-400 line-through">{rub(t.base)}</div>}
                  </div>
                </div>
                {lineIssues.length > 0 && (
                  <ul className="mt-2 space-y-1 pl-7">
                    {lineIssues.map((x) => (
                      <li
                        key={x.code}
                        className={
                          'flex flex-wrap items-center gap-2 rounded px-2 py-1 text-xs ' +
                          (x.level === 'error' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-800')
                        }
                      >
                        <span>{x.message.replace(`${l.sku}: `, '')}</span>
                        {x.code === 'PRICE_CHANGED' && priceChanged && (
                          <button
                            className="ml-auto rounded bg-red-600 px-3 py-1.5 text-white sm:px-2 sm:py-0.5"
                            onClick={() => onRefreshPrice(l.sku)}
                          >
                            Обновить цену
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <dl className="space-y-1 border-t border-slate-100 p-4 text-sm tabular-nums">
        <Row label="Сумма по прайсу" value={rub(totals.base)} />
        <Row label="Скидка" value={totals.discount ? '−' + rub(totals.discount) : rub(0)} />
        <Row label="Итого без НДС" value={rub(totals.net)} />
        <Row label={`НДС ${Math.round(VAT_RATE * 100)}%`} value={rub(totals.vat)} />
        <Row label="Итого с НДС" value={rub(totals.total)} strong />
      </dl>

      <div className="space-y-3 border-t border-slate-100 p-4">
        <label className="block text-xs text-slate-500">
          Комментарий для клиента
          <textarea
            className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-sm text-slate-900"
            rows={2}
            placeholder="Например: комплектация под второй бокс, монтаж обсудим отдельно"
            value={quote.comment}
            onChange={(e) => onField('comment', e.target.value)}
          />
        </label>
        <label className="block text-xs text-slate-500">
          Условия поставки
          <textarea
            className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-sm text-slate-900"
            rows={2}
            value={quote.deliveryTerms}
            onChange={(e) => onField('deliveryTerms', e.target.value)}
          />
        </label>
      </div>
    </section>
  );
}

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={'flex justify-between ' + (strong ? 'pt-1 text-base font-semibold' : 'text-slate-600')}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
