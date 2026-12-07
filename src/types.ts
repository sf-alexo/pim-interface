export type ProductStatus = 'active' | 'discontinued';

/** Товар в том виде, в каком он приходит из PIM (условная структура — допущение). */
export interface Product {
  sku: string;
  name: string;
  category: string;
  brand: string;
  unit: string;
  /** Цена за единицу без НДС, ₽. null — цена в PIM не заполнена. */
  price: number | null;
  stock: number;
  /** Дата последнего обновления цены в PIM, ISO. */
  priceUpdatedAt: string;
  status: ProductStatus;
  shortSpec: string;
}

export type DealStage = 'new' | 'needs' | 'quote_sent' | 'negotiation';

/** Сделка в Битрикс24 (условная структура — допущение). */
export interface Deal {
  id: number;
  title: string;
  company: string;
  inn: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  stage: DealStage;
  amount: number;
  clientRequest: string;
  attachedQuote?: string;
}

export interface QuoteLine {
  sku: string;
  qty: number;
  discountPct: number;
  /** Цена и название на момент добавления: нужны, чтобы заметить изменение в PIM. */
  priceSnapshot: number;
  nameSnapshot: string;
}

export interface Quote {
  number: string;
  dealId: number;
  createdAt: string;
  validUntil: string;
  lines: QuoteLine[];
  comment: string;
  deliveryTerms: string;
  /** Подпись содержимого на момент сохранения в сделку: если отличается — есть несохранённые изменения. */
  savedSignature?: string;
}

export type IssueLevel = 'error' | 'warning';

export type IssueCode =
  | 'EMPTY_QUOTE'
  | 'PRICE_MISSING'
  | 'DISCONTINUED'
  | 'NOT_IN_PIM'
  | 'QTY_INVALID'
  | 'DISCOUNT_INVALID'
  | 'DISCOUNT_OVER_LIMIT'
  | 'OUT_OF_STOCK'
  | 'NOT_ENOUGH_STOCK'
  | 'PRICE_STALE'
  | 'PRICE_CHANGED';

export interface Issue {
  level: IssueLevel;
  code: IssueCode;
  sku?: string;
  message: string;
}
