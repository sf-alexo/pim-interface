import { describe, expect, it } from 'vitest';
import type { Product, QuoteLine } from '../types';
import { addProductToLines, canAddProduct, hasErrors, lineTotals, quoteTotals, validateQuote } from './pricing';

const today = new Date('2026-12-07');

const product = (over: Partial<Product> = {}): Product => ({
  sku: 'LFT-2P-40',
  name: 'Подъёмник двухстоечный 4 т',
  category: 'Подъёмники',
  brand: 'LiftPro',
  unit: 'шт',
  price: 285000,
  stock: 6,
  priceUpdatedAt: '2026-12-01',
  status: 'active',
  shortSpec: '',
  ...over,
});

const line = (over: Partial<QuoteLine> = {}): QuoteLine => ({
  sku: 'LFT-2P-40',
  qty: 1,
  discountPct: 0,
  priceSnapshot: 285000,
  nameSnapshot: 'Подъёмник двухстоечный 4 т',
  ...over,
});

const codes = (lines: QuoteLine[], products: Product[]) => validateQuote({ lines }, products, today).map((i) => i.code);

describe('Пример 1: расчёт строки и итогов', () => {
  it('285 000 × 2, скидка 5%, НДС 22%', () => {
    const l = line({ qty: 2, discountPct: 5 });
    expect(lineTotals(l)).toEqual({ base: 570000, discount: 28500, net: 541500 });
    expect(quoteTotals([l])).toEqual({ base: 570000, discount: 28500, net: 541500, vat: 119130, total: 660630 });
    expect(validateQuote({ lines: [l] }, [product()], today)).toEqual([]);
  });

  it('округление до копеек: 18 500 × 1, скидка 3,33%', () => {
    const l = line({ sku: 'WB-CONES', priceSnapshot: 18500, discountPct: 3.33 });
    expect(quoteTotals([l])).toEqual({ base: 18500, discount: 616.05, net: 17883.95, vat: 3934.47, total: 21818.42 });
  });
});

describe('Пример 2: скидка выше лимита', () => {
  it('12% — предупреждение, не ошибка', () => {
    const issues = validateQuote({ lines: [line({ discountPct: 12 })] }, [product()], today);
    expect(issues.map((i) => i.code)).toEqual(['DISCOUNT_OVER_LIMIT']);
    expect(hasErrors(issues)).toBe(false);
  });
  it('100% и отрицательная — ошибка', () => {
    expect(codes([line({ discountPct: 100 })], [product()])).toEqual(['DISCOUNT_INVALID']);
    expect(codes([line({ discountPct: -1 })], [product()])).toEqual(['DISCOUNT_INVALID']);
  });
});

describe('Пример 3: нет цены / снят с продажи', () => {
  it('нельзя добавить товар без цены или снятый с продажи', () => {
    expect(canAddProduct(product({ price: null })).ok).toBe(false);
    expect(canAddProduct(product({ status: 'discontinued' })).ok).toBe(false);
    expect(addProductToLines([], product({ price: null })).lines).toEqual([]);
  });
  it('если цену удалили после добавления — ошибка', () => {
    expect(codes([line()], [product({ price: null })])).toEqual(['PRICE_MISSING']);
  });
  it('если товар пропал из PIM — ошибка', () => {
    expect(codes([line()], [])).toEqual(['NOT_IN_PIM']);
  });
});

describe('Пример 4: цена в PIM изменилась после добавления', () => {
  it('ошибка до обновления цены, после — пересчёт', () => {
    const changed = product({ price: 299250 });
    expect(codes([line()], [changed])).toEqual(['PRICE_CHANGED']);
    const updated = line({ priceSnapshot: 299250 });
    expect(codes([updated], [changed])).toEqual([]);
    expect(quoteTotals([updated]).net).toBe(299250);
  });
});

describe('Пример 5: повторное добавление, количество, остатки', () => {
  it('повторное добавление увеличивает количество, а не дублирует строку', () => {
    const p = product();
    const first = addProductToLines([], p);
    const second = addProductToLines(first.lines, p);
    expect(second.merged).toBe(true);
    expect(second.lines).toHaveLength(1);
    expect(second.lines[0].qty).toBe(2);
  });
  it('количество 0 и 1,5 — ошибка', () => {
    expect(codes([line({ qty: 0 })], [product()])).toContain('QTY_INVALID');
    expect(codes([line({ qty: 1.5 })], [product()])).toContain('QTY_INVALID');
  });
  it('нет на складе и не хватает остатка — предупреждения', () => {
    expect(codes([line()], [product({ stock: 0 })])).toEqual(['OUT_OF_STOCK']);
    expect(codes([line({ qty: 8 })], [product()])).toEqual(['NOT_ENOUGH_STOCK']);
  });
  it('устаревшая цена — предупреждение', () => {
    expect(codes([line()], [product({ priceUpdatedAt: '2026-10-01' })])).toEqual(['PRICE_STALE']);
  });
  it('пустое КП — ошибка', () => {
    expect(codes([], [])).toEqual(['EMPTY_QUOTE']);
  });
});
