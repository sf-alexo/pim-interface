import { stageLabels } from '../data/deals';
import type { Deal } from '../types';

export function DealCard({ deal }: { deal: Deal }) {
  return (
    <div className="grid gap-4 rounded-lg border border-slate-200 bg-white p-4 md:grid-cols-[1fr_1fr_1.5fr]">
      <div>
        <div className="text-xs text-slate-500">Сделка #{deal.id} · {stageLabels[deal.stage]}</div>
        <div className="font-medium">{deal.title}</div>
      </div>
      <div className="text-sm">
        <div className="font-medium">{deal.company}</div>
        <div className="text-slate-500">ИНН {deal.inn}</div>
        <div className="text-slate-500">
          {deal.contactName} · <a className="text-blue-700 underline" href={`tel:${deal.contactPhone.replace(/[^+\d]/g, "")}`}>{deal.contactPhone}</a>
        </div>
      </div>
      <div className="rounded bg-amber-50 p-3 text-sm text-amber-900">
        <div className="text-xs font-medium uppercase text-amber-700">Запрос клиента (из сделки)</div>
        {deal.clientRequest}
      </div>
    </div>
  );
}
