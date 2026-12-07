import { COMPANY, VAT_RATE } from '../config';
import { date, rub } from '../lib/format';
import { lineTotals, quoteTotals } from '../lib/pricing';
import type { Deal, Product, Quote } from '../types';

interface Props {
  quote: Quote;
  deal: Deal;
  products: Product[];
  saved: boolean;
}

export function QuoteDocument({ quote, deal, products, saved }: Props) {
  const totals = quoteTotals(quote.lines);
  const bySku = new Map(products.map((p) => [p.sku, p]));
  const hasDiscount = quote.lines.some((l) => l.discountPct > 0);

  return (
    <article className="relative mx-auto w-full max-w-[210mm] bg-white p-4 text-[13px] leading-relaxed shadow-sm sm:p-10 print:p-0 print:shadow-none">
      {!saved && (
        <div className="absolute right-4 top-4 rounded border border-amber-400 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-amber-600 sm:right-10 sm:top-10 print:hidden">
          Черновик
        </div>
      )}
      <header className="border-b-2 border-slate-800 pb-3 pr-24 sm:pr-0">
        <div className="text-base font-bold sm:text-lg">{COMPANY.name}</div>
        <div className="text-xs text-slate-500">{COMPANY.details}</div>
      </header>

      <h1 className="mt-6 text-lg font-semibold sm:text-xl">Коммерческое предложение № {quote.number}</h1>
      <div className="text-slate-600">
        от {date(quote.createdAt)} · действительно до {date(quote.validUntil)}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <div className="text-xs uppercase text-slate-400">Для</div>
          <div className="font-medium">{deal.company}</div>
          <div>ИНН {deal.inn}</div>
          <div className="break-words">
            {deal.contactName}, {deal.contactEmail}
          </div>
        </div>
        <div>
          <div className="text-xs uppercase text-slate-400">Менеджер</div>
          <div className="font-medium">{COMPANY.manager}</div>
          <div className="break-words">{COMPANY.managerContact}</div>
        </div>
      </div>

      {/* На узком экране таблица прокручивается по горизонтали, а не сжимается до нечитаемости */}
      <div className="-mx-4 mt-6 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <table className="w-full min-w-[34rem] border-collapse text-[12px]">
          <thead>
            <tr className="border-y border-slate-300 text-left">
              <th className="py-1.5 pr-2">№</th>
              <th className="py-1.5 pr-2">Наименование</th>
              <th className="py-1.5 pr-2">Артикул</th>
              <th className="py-1.5 pr-2 text-right">Кол-во</th>
              <th className="py-1.5 pr-2 text-right">Цена, ₽</th>
              {hasDiscount && <th className="py-1.5 pr-2 text-right">Скидка</th>}
              <th className="py-1.5 text-right">Сумма, ₽</th>
            </tr>
          </thead>
          <tbody>
            {quote.lines.map((l, i) => {
              const t = lineTotals(l);
              const p = bySku.get(l.sku);
              return (
                <tr key={l.sku} className="border-b border-slate-100 align-top">
                  <td className="py-1.5 pr-2">{i + 1}</td>
                  <td className="py-1.5 pr-2">
                    {l.nameSnapshot}
                    {p?.shortSpec && <div className="text-[11px] text-slate-500">{p.shortSpec}</div>}
                  </td>
                  <td className="py-1.5 pr-2 whitespace-nowrap">{l.sku}</td>
                  <td className="py-1.5 pr-2 text-right whitespace-nowrap tabular-nums">
                    {l.qty} {p?.unit ?? 'шт'}
                  </td>
                  <td className="py-1.5 pr-2 text-right whitespace-nowrap tabular-nums">
                    {rub(l.priceSnapshot).replace(' ₽', '')}
                  </td>
                  {hasDiscount && (
                    <td className="py-1.5 pr-2 text-right tabular-nums">{l.discountPct ? `${l.discountPct}%` : '—'}</td>
                  )}
                  <td className="py-1.5 text-right whitespace-nowrap tabular-nums">{rub(t.net).replace(' ₽', '')}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <dl className="ml-auto mt-3 w-full space-y-0.5 tabular-nums sm:w-72">
        {hasDiscount && (
          <div className="flex justify-between text-slate-600">
            <dt>Скидка</dt>
            <dd>−{rub(totals.discount)}</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt>Итого без НДС</dt>
          <dd>{rub(totals.net)}</dd>
        </div>
        <div className="flex justify-between">
          <dt>НДС {Math.round(VAT_RATE * 100)}%</dt>
          <dd>{rub(totals.vat)}</dd>
        </div>
        <div className="flex justify-between border-t border-slate-300 pt-1 text-base font-semibold">
          <dt>Итого с НДС</dt>
          <dd>{rub(totals.total)}</dd>
        </div>
      </dl>

      {quote.comment && (
        <section className="mt-6">
          <div className="text-xs uppercase text-slate-400">Комментарий</div>
          <p className="whitespace-pre-line">{quote.comment}</p>
        </section>
      )}
      {quote.deliveryTerms && (
        <section className="mt-4">
          <div className="text-xs uppercase text-slate-400">Условия поставки</div>
          <p className="whitespace-pre-line">{quote.deliveryTerms}</p>
        </section>
      )}
      <p className="mt-6 text-[11px] text-slate-500">
        Цены указаны в рублях. Предложение не является публичной офертой. Наличие подтверждается на дату выставления
        счёта.
      </p>
    </article>
  );
}
