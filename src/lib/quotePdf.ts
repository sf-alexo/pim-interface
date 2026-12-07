import type { Content, TDocumentDefinitions } from 'pdfmake/interfaces';
import { COMPANY, VAT_RATE } from '../config';
import type { Deal, Product, Quote } from '../types';
import { date, rub } from './format';
import { lineTotals, quoteTotals } from './pricing';

const num = (n: number) => rub(n).replace(' ₽', '');

export function buildQuotePdf(quote: Quote, deal: Deal, products: Product[]): TDocumentDefinitions {
  const totals = quoteTotals(quote.lines);
  const bySku = new Map(products.map((p) => [p.sku, p]));
  const hasDiscount = quote.lines.some((l) => l.discountPct > 0);

  const header = ['№', 'Наименование', 'Артикул', 'Кол-во', 'Цена, ₽', ...(hasDiscount ? ['Скидка'] : []), 'Сумма, ₽'].map(
    (text, i) => ({ text, bold: true, alignment: i >= 3 ? ('right' as const) : ('left' as const) }),
  );

  const rows = quote.lines.map((l, i) => {
    const p = bySku.get(l.sku);
    return [
      String(i + 1),
      { stack: [l.nameSnapshot, ...(p?.shortSpec ? [{ text: p.shortSpec, fontSize: 8, color: '#64748b' }] : [])] },
      l.sku,
      { text: `${l.qty} ${p?.unit ?? 'шт'}`, alignment: 'right' as const },
      { text: num(l.priceSnapshot), alignment: 'right' as const },
      ...(hasDiscount ? [{ text: l.discountPct ? `${l.discountPct}%` : '—', alignment: 'right' as const }] : []),
      { text: num(lineTotals(l).net), alignment: 'right' as const },
    ];
  });

  const totalRow = (label: string, value: string, bold = false): Content => ({
    columns: [{ text: label, bold }, { text: value, alignment: 'right', bold }],
    margin: [0, 1, 0, 1],
  });

  const section = (title: string, text: string): Content[] =>
    text ? [{ text: title.toUpperCase(), style: 'label', margin: [0, 12, 0, 2] }, { text }] : [];

  return {
    pageSize: 'A4',
    pageMargins: [40, 40, 40, 40],
    defaultStyle: { font: 'Roboto', fontSize: 10, lineHeight: 1.2 },
    styles: { label: { fontSize: 8, color: '#94a3b8' } },
    info: { title: `Коммерческое предложение ${quote.number}` },
    content: [
      { text: COMPANY.name, fontSize: 14, bold: true },
      { text: COMPANY.details, fontSize: 8, color: '#64748b' },
      { canvas: [{ type: 'line', x1: 0, y1: 4, x2: 515, y2: 4, lineWidth: 1.5 }], margin: [0, 0, 0, 14] },
      { text: `Коммерческое предложение № ${quote.number}`, fontSize: 15, bold: true },
      { text: `от ${date(quote.createdAt)} · действительно до ${date(quote.validUntil)}`, color: '#475569' },
      {
        columns: [
          { stack: [{ text: 'ДЛЯ', style: 'label' }, { text: deal.company, bold: true }, `ИНН ${deal.inn}`, `${deal.contactName}, ${deal.contactEmail}`] },
          { stack: [{ text: 'МЕНЕДЖЕР', style: 'label' }, { text: COMPANY.manager, bold: true }, COMPANY.managerContact] },
        ],
        margin: [0, 12, 0, 14],
      },
      {
        table: {
          headerRows: 1,
          dontBreakRows: true,
          widths: [16, '*', 62, 40, 62, ...(hasDiscount ? [38] : []), 68],
          body: [header, ...rows],
        },
        layout: {
          hLineWidth: (i) => (i <= 1 ? 1 : 0.5),
          vLineWidth: () => 0,
          hLineColor: (i) => (i <= 1 ? '#cbd5e1' : '#f1f5f9'),
          paddingTop: () => 4,
          paddingBottom: () => 4,
        },
        fontSize: 9,
      },
      {
        columns: [
          { width: '*', text: '' },
          {
            width: 220,
            stack: [
              ...(hasDiscount ? [totalRow('Скидка', '−' + rub(totals.discount))] : []),
              totalRow('Итого без НДС', rub(totals.net)),
              totalRow(`НДС ${Math.round(VAT_RATE * 100)}%`, rub(totals.vat)),
              { canvas: [{ type: 'line', x1: 0, y1: 2, x2: 220, y2: 2, lineWidth: 0.5 }] },
              { ...(totalRow('Итого с НДС', rub(totals.total), true) as object), fontSize: 12 } as Content,
            ],
          },
        ],
        margin: [0, 8, 0, 0],
        unbreakable: true,
      },
      ...section('Комментарий', quote.comment),
      ...section('Условия поставки', quote.deliveryTerms),
      {
        text: 'Цены указаны в рублях. Предложение не является публичной офертой. Наличие подтверждается на дату выставления счёта.',
        fontSize: 8,
        color: '#64748b',
        margin: [0, 16, 0, 0],
      },
    ],
    footer: (page, pages) => ({
      text: `${quote.number} · стр. ${page} из ${pages}`,
      alignment: 'right',
      fontSize: 8,
      color: '#94a3b8',
      margin: [40, 10, 40, 0],
    }),
  };
}

/** pdfmake и шрифты (~1 МБ) грузятся только при первом скачивании. */
export async function loadPdfMake() {
  const [{ default: pdfMake }, { default: vfs }] = await Promise.all([
    import('pdfmake/build/pdfmake'),
    import('pdfmake/build/vfs_fonts'),
  ]);
  (pdfMake as unknown as { addVirtualFileSystem: (v: unknown) => void }).addVirtualFileSystem(vfs);
  return pdfMake;
}

export async function downloadQuotePdf(quote: Quote, deal: Deal, products: Product[]) {
  const pdfMake = await loadPdfMake();
  await pdfMake.createPdf(buildQuotePdf(quote, deal, products)).download(`${quote.number}.pdf`);
}

/**
 * Печатаем тот же PDF, что и скачиваем: HTML-печать браузера зависит от движка и настроек
 * и в части окружений теряет заголовки. Если PDF во фрейме напечатать нельзя — открываем его во вкладке.
 */
export async function printQuotePdf(quote: Quote, deal: Deal, products: Product[]) {
  const pdfMake = await loadPdfMake();
  const blob = await pdfMake.createPdf(buildQuotePdf(quote, deal, products)).getBlob();
  const url = URL.createObjectURL(blob);

  const iframe = document.createElement('iframe');
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
  iframe.src = url;
  document.body.appendChild(iframe);
  await new Promise<void>((resolve) => {
    iframe.onload = () => resolve();
  });

  try {
    iframe.contentWindow!.focus();
    iframe.contentWindow!.print();
  } catch {
    window.open(url, '_blank');
  }
  setTimeout(() => {
    iframe.remove();
    URL.revokeObjectURL(url);
  }, 60_000);
}
