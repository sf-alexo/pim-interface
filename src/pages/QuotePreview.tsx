import { useState, type Dispatch } from 'react';
import { QuoteDocument } from '../components/QuoteDocument';
import { SaveToDealModal } from '../components/SaveToDealModal';
import { hasErrors, quoteTotals, validateQuote } from '../lib/pricing';
import { downloadQuotePdf, printQuotePdf } from '../lib/quotePdf';
import { isQuoteSaved, type Action, type State } from '../store';

interface Props {
  state: State;
  dispatch: Dispatch<Action>;
  dealId: number;
}

export function QuotePreview({ state, dispatch, dealId }: Props) {
  const deal = state.deals.find((d) => d.id === dealId);
  const quote = state.quotes[dealId];
  const [warningsAck, setWarningsAck] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  if (!deal || !quote) return <div>Сделка не найдена</div>;

  const issues = validateQuote(quote, state.products, new Date());
  const errors = issues.filter((i) => i.level === 'error');
  const warnings = issues.filter((i) => i.level === 'warning');
  const blocked = hasErrors(issues) || (warnings.length > 0 && !warningsAck);
  const saved = isQuoteSaved(quote);

  async function runPdf(action: typeof downloadQuotePdf, fallback?: () => void) {
    if (!deal || !quote) return;
    setPdfBusy(true);
    try {
      await action(quote, deal, state.products);
    } catch (e) {
      console.error(e);
      if (fallback) fallback();
      else alert('Не удалось сформировать PDF.');
    } finally {
      setPdfBusy(false);
    }
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-6 print:block">
      <QuoteDocument quote={quote} deal={deal} products={state.products} saved={saved} />

      <aside className="order-first space-y-3 lg:sticky lg:top-4 lg:order-none print:hidden">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="mb-2 font-semibold">Проверка перед отправкой</h2>
          {errors.length === 0 && warnings.length === 0 && (
            <div className="rounded bg-green-50 px-2 py-1.5 text-sm text-green-700">
              Ошибок нет. Цены и артикулы совпадают с PIM.
            </div>
          )}
          {errors.length > 0 && (
            <ul className="mb-2 space-y-1">
              {errors.map((e) => (
                <li key={e.code + e.sku} className="rounded bg-red-50 px-2 py-1 text-xs text-red-700">
                  {e.message}
                </li>
              ))}
            </ul>
          )}
          {warnings.length > 0 && (
            <>
              <ul className="mb-2 space-y-1">
                {warnings.map((w) => (
                  <li key={w.code + w.sku} className="rounded bg-amber-50 px-2 py-1 text-xs text-amber-800">
                    {w.message}
                  </li>
                ))}
              </ul>
              <label className="flex items-start gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={warningsAck}
                  onChange={(e) => setWarningsAck(e.target.checked)}
                />
                Я проверил предупреждения и беру ответственность за отправку КП с ними
              </label>
            </>
          )}
        </div>

        <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-4">
          <button
            disabled={blocked || saved}
            className="w-full rounded bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:bg-slate-300"
            onClick={() => setSaving(true)}
          >
            {saved ? 'Сохранено в сделку' : 'Сохранить в сделку Битрикс24'}
          </button>
          {hasErrors(issues) && <div className="text-xs text-red-700">Сначала исправьте ошибки в позициях.</div>}
          <button
            disabled={pdfBusy}
            className="w-full rounded border border-slate-300 px-4 py-2.5 text-sm hover:bg-slate-50 disabled:opacity-50"
            onClick={() => runPdf(downloadQuotePdf)}
          >
            {pdfBusy ? 'Формирую PDF…' : 'Скачать PDF'}
          </button>
          <button
            disabled={pdfBusy}
            className="w-full rounded px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            onClick={() => runPdf(printQuotePdf, () => window.print())}
          >
            Печать
          </button>
          <button
            className="w-full rounded px-4 py-2.5 text-sm text-slate-600 hover:bg-slate-50"
            onClick={() => dispatch({ type: 'go', view: { name: 'workspace', dealId } })}
          >
            ← Вернуться к позициям
          </button>
        </div>
      </aside>

      {saving && (
        <SaveToDealModal
          deal={deal}
          quoteNumber={quote.number}
          total={quoteTotals(quote.lines).total}
          onCommit={() => dispatch({ type: 'save_to_deal', dealId })}
          onClose={() => setSaving(false)}
          onToDeals={() => dispatch({ type: 'go', view: { name: 'deals' } })}
        />
      )}
    </div>
  );
}
