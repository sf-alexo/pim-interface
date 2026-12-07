import { QUOTE_VALID_DAYS } from './config';
import { initialDeals } from './data/deals';
import { initialProducts } from './data/products';
import { addDays } from './lib/format';
import { addProductToLines, quoteTotals } from './lib/pricing';
import type { Deal, Product, Quote, QuoteLine } from './types';

export type View = { name: 'deals' } | { name: 'workspace'; dealId: number } | { name: 'preview'; dealId: number };

export interface State {
  products: Product[];
  deals: Deal[];
  quotes: Record<number, Quote>;
  view: View;
  notice: string | null;
}

export type Action =
  | { type: 'open_deal'; dealId: number }
  | { type: 'go'; view: View }
  | { type: 'add_product'; dealId: number; sku: string }
  | { type: 'update_line'; dealId: number; sku: string; patch: Partial<Pick<QuoteLine, 'qty' | 'discountPct'>> }
  | { type: 'remove_line'; dealId: number; sku: string }
  | { type: 'refresh_price'; dealId: number; sku: string }
  | { type: 'set_field'; dealId: number; field: 'comment' | 'deliveryTerms'; value: string }
  | { type: 'save_to_deal'; dealId: number }
  | { type: 'simulate_pim_change'; dealId: number }
  | { type: 'dismiss_notice' }
  | { type: 'reset' };

const STORAGE_KEY = 'kp-prototype-v1';

export function initialState(): State {
  return { products: initialProducts, deals: initialDeals, quotes: {}, view: { name: 'deals' }, notice: null };
}

export function loadState(): State {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...JSON.parse(raw), notice: null };
  } catch {
    // повреждённое состояние — начинаем с чистого
  }
  return initialState();
}

export function saveState(state: State) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function quoteSignature(q: Quote): string {
  return JSON.stringify([q.lines, q.comment, q.deliveryTerms]);
}

export const isQuoteSaved = (q: Quote) => q.savedSignature === quoteSignature(q);

function newQuote(dealId: number): Quote {
  const now = new Date();
  const ymd = now.toISOString().slice(0, 10).replaceAll('-', '');
  return {
    number: `КП-${ymd}-${dealId}`,
    dealId,
    createdAt: now.toISOString(),
    validUntil: addDays(now, QUOTE_VALID_DAYS).toISOString(),
    lines: [],
    comment: '',
    deliveryTerms: 'Доставка и монтаж рассчитываются отдельно. Срок поставки — по наличию на складе.',
  };
}

function updateQuote(state: State, dealId: number, fn: (q: Quote) => Quote): State {
  const q = state.quotes[dealId];
  if (!q) return state;
  return { ...state, quotes: { ...state.quotes, [dealId]: fn(q) } };
}

export function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'open_deal': {
      const quotes = state.quotes[action.dealId]
        ? state.quotes
        : { ...state.quotes, [action.dealId]: newQuote(action.dealId) };
      return { ...state, quotes, view: { name: 'workspace', dealId: action.dealId } };
    }
    case 'go':
      return { ...state, view: action.view };
    case 'add_product': {
      const product = state.products.find((p) => p.sku === action.sku);
      const quote = state.quotes[action.dealId];
      if (!product || !quote) return state;
      const { lines, merged } = addProductToLines(quote.lines, product);
      return {
        ...updateQuote(state, action.dealId, (q) => ({ ...q, lines })),
        notice: merged ? `${product.sku} уже в КП — количество увеличено` : null,
      };
    }
    case 'update_line':
      return updateQuote(state, action.dealId, (q) => ({
        ...q,
        lines: q.lines.map((l) => (l.sku === action.sku ? { ...l, ...action.patch } : l)),
      }));
    case 'remove_line':
      return updateQuote(state, action.dealId, (q) => ({ ...q, lines: q.lines.filter((l) => l.sku !== action.sku) }));
    case 'refresh_price': {
      const product = state.products.find((p) => p.sku === action.sku);
      if (!product || product.price === null) return state;
      const price = product.price;
      return updateQuote(state, action.dealId, (q) => ({
        ...q,
        lines: q.lines.map((l) => (l.sku === action.sku ? { ...l, priceSnapshot: price, nameSnapshot: product.name } : l)),
      }));
    }
    case 'set_field':
      return updateQuote(state, action.dealId, (q) => ({ ...q, [action.field]: action.value }));
    case 'save_to_deal': {
      const quote = state.quotes[action.dealId];
      if (!quote) return state;
      const total = quoteTotals(quote.lines).total;
      return {
        ...state,
        quotes: { ...state.quotes, [action.dealId]: { ...quote, savedSignature: quoteSignature(quote) } },
        deals: state.deals.map((d) =>
          d.id === action.dealId ? { ...d, stage: 'quote_sent', amount: total, attachedQuote: quote.number } : d,
        ),
      };
    }
    case 'simulate_pim_change': {
      const quote = state.quotes[action.dealId];
      const target = quote?.lines.find((l) => {
        const p = state.products.find((x) => x.sku === l.sku);
        return p?.price != null;
      });
      if (!target) return { ...state, notice: 'Добавьте в КП товар, чтобы имитировать изменение цены' };
      const today = new Date().toISOString().slice(0, 10);
      return {
        ...state,
        products: state.products.map((p) =>
          p.sku === target.sku && p.price != null
            ? { ...p, price: Math.round(p.price * 1.05), priceUpdatedAt: today }
            : p,
        ),
        notice: `Имитация: в PIM выросла цена ${target.sku} на 5%`,
      };
    }
    case 'dismiss_notice':
      return { ...state, notice: null };
    case 'reset':
      return initialState();
  }
}
