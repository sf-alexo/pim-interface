import { DISCOUNT_LIMIT_PCT, PRICE_STALE_DAYS, VAT_RATE } from '../config';
import type { Issue, Product, Quote, QuoteLine } from '../types';

const toKop = (rub: number) => Math.round(rub * 100);
const toRub = (kop: number) => kop / 100;

export interface LineTotals {
  base: number;
  discount: number;
  net: number;
}

export interface QuoteTotals {
  base: number;
  discount: number;
  net: number;
  vat: number;
  total: number;
}

function lineKop(line: QuoteLine) {
  const baseKop = toKop(line.priceSnapshot) * line.qty;
  const discountKop = Math.round((baseKop * line.discountPct) / 100);
  return { baseKop, discountKop, netKop: baseKop - discountKop };
}

export function lineTotals(line: QuoteLine): LineTotals {
  const { baseKop, discountKop, netKop } = lineKop(line);
  return { base: toRub(baseKop), discount: toRub(discountKop), net: toRub(netKop) };
}

/** НДС начисляется на итог без НДС, а не построчно. */
export function quoteTotals(lines: QuoteLine[]): QuoteTotals {
  let baseKop = 0;
  let discountKop = 0;
  for (const line of lines) {
    const k = lineKop(line);
    baseKop += k.baseKop;
    discountKop += k.discountKop;
  }
  const netKop = baseKop - discountKop;
  const vatKop = Math.round(netKop * VAT_RATE);
  return {
    base: toRub(baseKop),
    discount: toRub(discountKop),
    net: toRub(netKop),
    vat: toRub(vatKop),
    total: toRub(netKop + vatKop),
  };
}

/** Строка с корректным количеством и скидкой: только такие строки входят в показываемые итоги. */
export const isCountable = (l: QuoteLine) =>
  Number.isInteger(l.qty) && l.qty >= 1 && Number.isFinite(l.discountPct) && l.discountPct >= 0 && l.discountPct < 100;

export function canAddProduct(product: Product): { ok: true } | { ok: false; reason: string } {
  if (product.status === 'discontinued') return { ok: false, reason: 'Снят с продажи' };
  if (product.price === null) return { ok: false, reason: 'Нет цены в PIM' };
  return { ok: true };
}

export function addProductToLines(
  lines: QuoteLine[],
  product: Product,
): { lines: QuoteLine[]; merged: boolean } {
  const check = canAddProduct(product);
  if (!check.ok) return { lines, merged: false };
  const existing = lines.find((l) => l.sku === product.sku);
  if (existing) {
    return {
      lines: lines.map((l) => (l.sku === product.sku ? { ...l, qty: l.qty + 1 } : l)),
      merged: true,
    };
  }
  return {
    lines: [
      ...lines,
      { sku: product.sku, qty: 1, discountPct: 0, priceSnapshot: product.price as number, nameSnapshot: product.name },
    ],
    merged: false,
  };
}

export function isPriceStale(product: Product, today: Date): boolean {
  const updated = new Date(product.priceUpdatedAt);
  const ageDays = (today.getTime() - updated.getTime()) / 86_400_000;
  return ageDays > PRICE_STALE_DAYS;
}

const rub = (n: number) => n.toLocaleString('ru-RU', { maximumFractionDigits: 2 }) + ' ₽';

export function validateQuote(quote: Pick<Quote, 'lines'>, products: Product[], today: Date): Issue[] {
  const issues: Issue[] = [];
  const bySku = new Map(products.map((p) => [p.sku, p]));

  if (quote.lines.length === 0) {
    issues.push({ level: 'error', code: 'EMPTY_QUOTE', message: 'В КП нет ни одной позиции' });
  }

  for (const line of quote.lines) {
    const p = bySku.get(line.sku);
    const sku = line.sku;
    if (!p) {
      issues.push({ level: 'error', code: 'NOT_IN_PIM', sku, message: `${sku}: товар не найден в PIM — удалите позицию` });
      continue;
    }
    if (p.status === 'discontinued') {
      issues.push({ level: 'error', code: 'DISCONTINUED', sku, message: `${sku}: товар снят с продажи — замените или удалите` });
    }
    if (p.price === null) {
      issues.push({ level: 'error', code: 'PRICE_MISSING', sku, message: `${sku}: цена в PIM не заполнена` });
    } else if (toKop(p.price) !== toKop(line.priceSnapshot)) {
      issues.push({
        level: 'error',
        code: 'PRICE_CHANGED',
        sku,
        message: `${sku}: цена в PIM изменилась ${rub(line.priceSnapshot)} → ${rub(p.price)} — обновите цену`,
      });
    }
    if (!Number.isInteger(line.qty) || line.qty < 1) {
      issues.push({ level: 'error', code: 'QTY_INVALID', sku, message: `${sku}: количество должно быть целым числом от 1` });
    }
    if (!Number.isFinite(line.discountPct) || line.discountPct < 0 || line.discountPct >= 100) {
      issues.push({ level: 'error', code: 'DISCOUNT_INVALID', sku, message: `${sku}: скидка должна быть от 0 до 99,99%` });
    } else if (line.discountPct > DISCOUNT_LIMIT_PCT) {
      issues.push({
        level: 'warning',
        code: 'DISCOUNT_OVER_LIMIT',
        sku,
        message: `${sku}: скидка ${line.discountPct}% выше лимита ${DISCOUNT_LIMIT_PCT}% — требует согласования`,
      });
    }
    if (p.stock === 0) {
      issues.push({ level: 'warning', code: 'OUT_OF_STOCK', sku, message: `${sku}: нет на складе — укажите срок поставки` });
    } else if (line.qty > p.stock) {
      issues.push({ level: 'warning', code: 'NOT_ENOUGH_STOCK', sku, message: `${sku}: в наличии ${p.stock} из ${line.qty}` });
    }
    if (isPriceStale(p, today)) {
      issues.push({
        level: 'warning',
        code: 'PRICE_STALE',
        sku,
        message: `${sku}: цена не обновлялась больше ${PRICE_STALE_DAYS} дней — уточните актуальность`,
      });
    }
  }
  return issues;
}

export const hasErrors = (issues: Issue[]) => issues.some((i) => i.level === 'error');
