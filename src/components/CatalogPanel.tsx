import type { ReactNode } from 'react';
import { useMemo, useState } from 'react';
import { PRICE_STALE_DAYS } from '../config';
import { date, rubShort } from '../lib/format';
import { canAddProduct, isPriceStale } from '../lib/pricing';
import type { Product, QuoteLine } from '../types';

interface Props {
  products: Product[];
  lines: QuoteLine[];
  onAdd: (sku: string) => void;
}

export function CatalogPanel({ products, lines, onAdd }: Props) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [inStockOnly, setInStockOnly] = useState(false);
  const today = new Date();

  const categories = useMemo(() => [...new Set(products.map((p) => p.category))], [products]);

  const q = query.trim().toLowerCase();
  const filtered = products.filter(
    (p) =>
      (!category || p.category === category) &&
      (!inStockOnly || p.stock > 0) &&
      (!q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q)),
  );

  return (
    <section className="flex min-h-0 flex-col rounded-lg border border-slate-200 bg-white">
      <div className="space-y-2 border-b border-slate-100 p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Каталог</h2>
          <span className="text-xs text-slate-400">данные PIM (имитация)</span>
        </div>
        <input
          type="search"
          inputMode="search"
          className="w-full rounded border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 sm:py-2"
          placeholder="Поиск по названию, артикулу или бренду"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="flex flex-wrap items-center gap-1.5">
          <Chip active={!category} onClick={() => setCategory(null)}>
            Все
          </Chip>
          {categories.map((c) => (
            <Chip key={c} active={category === c} onClick={() => setCategory(c)}>
              {c}
            </Chip>
          ))}
          <label className="flex w-full items-center gap-2 py-1 text-xs text-slate-600 sm:ml-auto sm:w-auto sm:gap-1">
            <input
              type="checkbox"
              className="h-4 w-4 sm:h-3.5 sm:w-3.5"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
            />
            только в наличии
          </label>
        </div>
      </div>

      <ul className="divide-y divide-slate-100 lg:max-h-[calc(100vh-330px)] lg:overflow-y-auto">
        {filtered.length === 0 && <li className="p-6 text-center text-sm text-slate-400">Ничего не найдено</li>}
        {filtered.map((p) => {
          const check = canAddProduct(p);
          const inQuote = lines.find((l) => l.sku === p.sku);
          const stale = isPriceStale(p, today);
          return (
            <li
              key={p.sku}
              className={'flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-start sm:gap-3 ' + (check.ok ? '' : 'bg-slate-50')}
            >
              <div className="min-w-0 flex-1">
                <div className={'text-sm font-medium ' + (check.ok ? '' : 'text-slate-500')}>{p.name}</div>
                <div className="text-xs text-slate-500">
                  {p.sku} · {p.brand} · {p.shortSpec}
                </div>
                <div className="mt-1 flex flex-wrap gap-1.5 text-xs">
                  {p.stock > 0 ? (
                    <Badge tone="green">в наличии: {p.stock}</Badge>
                  ) : (
                    <Badge tone="red">нет на складе</Badge>
                  )}
                  {stale ? (
                    <Badge tone="amber" title={`Цена не обновлялась больше ${PRICE_STALE_DAYS} дней`}>
                      цена от {date(p.priceUpdatedAt)}
                    </Badge>
                  ) : (
                    <Badge tone="slate">цена от {date(p.priceUpdatedAt)}</Badge>
                  )}
                  {p.status === 'discontinued' && <Badge tone="red">снят с продажи</Badge>}
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 sm:contents">
                <div className="text-sm tabular-nums sm:w-28 sm:text-right">
                  {p.price === null ? <span className="text-red-600">нет цены</span> : rubShort(p.price)}
                  <div className="text-xs text-slate-400">без НДС</div>
                </div>
                <div className="text-right sm:w-28">
                  {check.ok ? (
                    <button
                      className="rounded border border-blue-600 px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50 sm:px-2 sm:py-1 sm:text-xs"
                      onClick={() => onAdd(p.sku)}
                    >
                      {inQuote ? `+1 (в КП: ${inQuote.qty})` : '+ В КП'}
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400" title="Добавить нельзя">
                      {check.reason}
                    </span>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={
        'rounded-full px-3 py-1.5 text-xs sm:px-2.5 sm:py-0.5 ' +
        (active ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200')
      }
    >
      {children}
    </button>
  );
}

const tones = {
  green: 'bg-green-50 text-green-700',
  red: 'bg-red-50 text-red-700',
  amber: 'bg-amber-50 text-amber-800',
  slate: 'bg-slate-100 text-slate-600',
};

export function Badge({ tone, title, children }: { tone: keyof typeof tones; title?: string; children: ReactNode }) {
  return (
    <span title={title} className={'rounded px-1.5 py-0.5 ' + tones[tone]}>
      {children}
    </span>
  );
}
