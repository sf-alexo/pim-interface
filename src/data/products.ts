import type { Product } from '../types';

function daysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

// Условный каталог. Несколько позиций намеренно «проблемные»:
// LFT-2P-55 — цена устарела, TC-24-PRO — нет на складе, DG-OBD-X — нет цены,
// CMP-100L — снят с продажи, WB-700 — остаток меньше типичного заказа.
export const initialProducts: Product[] = [
  { sku: 'LFT-2P-40', name: 'Подъёмник двухстоечный 4 т', category: 'Подъёмники', brand: 'LiftPro', unit: 'шт', price: 285000, stock: 6, priceUpdatedAt: daysAgo(5), status: 'active', shortSpec: 'Г/п 4 т, высота подъёма 1,9 м, 380 В' },
  { sku: 'LFT-2P-55', name: 'Подъёмник двухстоечный 5,5 т', category: 'Подъёмники', brand: 'LiftPro', unit: 'шт', price: 398000, stock: 3, priceUpdatedAt: daysAgo(64), status: 'active', shortSpec: 'Г/п 5,5 т, для LCV, 380 В' },
  { sku: 'LFT-4P-50', name: 'Подъёмник четырёхстоечный 5 т', category: 'Подъёмники', brand: 'LiftPro', unit: 'шт', price: 512000, stock: 2, priceUpdatedAt: daysAgo(12), status: 'active', shortSpec: 'Г/п 5 т, под развал-схождение' },
  { sku: 'LFT-SC-30', name: 'Подъёмник ножничный 3 т', category: 'Подъёмники', brand: 'ScissorTech', unit: 'шт', price: 341000, stock: 4, priceUpdatedAt: daysAgo(9), status: 'active', shortSpec: 'Г/п 3 т, врезной монтаж' },

  { sku: 'TC-22-STD', name: 'Шиномонтажный станок полуавтомат', category: 'Шиномонтаж', brand: 'TyreMax', unit: 'шт', price: 168000, stock: 10, priceUpdatedAt: daysAgo(3), status: 'active', shortSpec: 'Диски 10–22", 220 В' },
  { sku: 'TC-24-PRO', name: 'Шиномонтажный станок автомат', category: 'Шиномонтаж', brand: 'TyreMax', unit: 'шт', price: 289000, stock: 0, priceUpdatedAt: daysAgo(7), status: 'active', shortSpec: 'Диски 12–24", безрычажный, 380 В' },
  { sku: 'TC-HELP', name: 'Вспомогательная рука для шиномонтажа', category: 'Шиномонтаж', brand: 'TyreMax', unit: 'шт', price: 54000, stock: 15, priceUpdatedAt: daysAgo(3), status: 'active', shortSpec: 'Для низкопрофильных шин' },

  { sku: 'WB-500', name: 'Балансировочный станок легковой', category: 'Балансировка', brand: 'BalanceLine', unit: 'шт', price: 142000, stock: 8, priceUpdatedAt: daysAgo(11), status: 'active', shortSpec: 'Диски до 24", автоввод параметров' },
  { sku: 'WB-700', name: 'Балансировочный станок с лазером', category: 'Балансировка', brand: 'BalanceLine', unit: 'шт', price: 236000, stock: 1, priceUpdatedAt: daysAgo(11), status: 'active', shortSpec: 'Лазерный указатель, сонар' },
  { sku: 'WB-CONES', name: 'Комплект конусов для балансировки', category: 'Балансировка', brand: 'BalanceLine', unit: 'компл', price: 18500, stock: 40, priceUpdatedAt: daysAgo(20), status: 'active', shortSpec: '4 конуса, 42–132 мм' },

  { sku: 'CMP-100L', name: 'Компрессор поршневой 100 л', category: 'Компрессоры', brand: 'AirForce', unit: 'шт', price: 58000, stock: 5, priceUpdatedAt: daysAgo(40), status: 'discontinued', shortSpec: '420 л/мин, 220 В — снят с продажи' },
  { sku: 'CMP-270L', name: 'Компрессор поршневой 270 л', category: 'Компрессоры', brand: 'AirForce', unit: 'шт', price: 96000, stock: 7, priceUpdatedAt: daysAgo(6), status: 'active', shortSpec: '690 л/мин, 380 В' },
  { sku: 'CMP-SCR-11', name: 'Компрессор винтовой 11 кВт', category: 'Компрессоры', brand: 'AirForce', unit: 'шт', price: 418000, stock: 2, priceUpdatedAt: daysAgo(14), status: 'active', shortSpec: '1600 л/мин, ресивер 500 л' },
  { sku: 'CMP-REEL', name: 'Катушка для шланга 15 м', category: 'Компрессоры', brand: 'AirForce', unit: 'шт', price: 9800, stock: 30, priceUpdatedAt: daysAgo(2), status: 'active', shortSpec: 'Шланг 10 мм, автосмотка' },

  { sku: 'DG-SCAN-1', name: 'Мультимарочный сканер', category: 'Диагностика', brand: 'DiagSys', unit: 'шт', price: 87000, stock: 12, priceUpdatedAt: daysAgo(4), status: 'active', shortSpec: 'OBD-II, 80+ марок, лицензия 1 год' },
  { sku: 'DG-OBD-X', name: 'Диагностический комплекс для грузовых', category: 'Диагностика', brand: 'DiagSys', unit: 'шт', price: null, stock: 2, priceUpdatedAt: daysAgo(1), status: 'active', shortSpec: 'Цена не заполнена в PIM' },
  { sku: 'DG-ALIGN-3D', name: 'Стенд развал-схождения 3D', category: 'Диагностика', brand: 'DiagSys', unit: 'шт', price: 1290000, stock: 1, priceUpdatedAt: daysAgo(18), status: 'active', shortSpec: '4 камеры, мобильная стойка' },

  { sku: 'TL-JACK-3', name: 'Домкрат подкатной 3 т', category: 'Инструмент', brand: 'ToolKit', unit: 'шт', price: 24500, stock: 25, priceUpdatedAt: daysAgo(8), status: 'active', shortSpec: 'Высота подхвата 85 мм' },
  { sku: 'TL-WRENCH', name: 'Гайковёрт пневматический 1/2"', category: 'Инструмент', brand: 'ToolKit', unit: 'шт', price: 15900, stock: 50, priceUpdatedAt: daysAgo(8), status: 'active', shortSpec: 'Момент 1350 Н·м' },
  { sku: 'TL-CART', name: 'Тележка инструментальная 7 ящиков', category: 'Инструмент', brand: 'ToolKit', unit: 'шт', price: 37200, stock: 9, priceUpdatedAt: daysAgo(35), status: 'active', shortSpec: 'Без наполнения' },
];
