const labels = {
  pending: 'Pendiente',
  paid: 'Pagada',
  failed: 'Fallida',
  expired: 'Expirada',
  not_started: 'Sin iniciar',
  processing: 'Procesando',
  succeeded: 'Aprobado',
  canceled: 'Cancelado',
  refunded: 'Reembolsado',
  partially_refunded: 'Reembolso parcial',
  none: 'Sin reembolso',
  partial: 'Parcial',
  conflict: 'Conflicto',
  committed: 'Aplicado',
  not_applied: 'Sin aplicar'
};

const tones = {
  paid: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  succeeded: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  committed: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  refunded: 'border-rose-200 bg-rose-50 text-rose-700',
  partially_refunded: 'border-amber-200 bg-amber-50 text-amber-700',
  partial: 'border-amber-200 bg-amber-50 text-amber-700',
  pending: 'border-amber-200 bg-amber-50 text-amber-700',
  processing: 'border-amber-200 bg-amber-50 text-amber-700',
  conflict: 'border-amber-200 bg-amber-50 text-amber-700',
  failed: 'border-red-200 bg-red-50 text-red-700',
  canceled: 'border-sand-200 bg-sand-100 text-graphite-500',
  expired: 'border-sand-200 bg-sand-100 text-graphite-500',
  none: 'border-sand-200 bg-sand-100 text-graphite-500',
  not_started: 'border-sand-200 bg-sand-100 text-graphite-500',
  not_applied: 'border-sand-200 bg-sand-100 text-graphite-500'
};

export default function StatusBadge({ value }) {
  if (!value) return <span className="text-graphite-500">-</span>;

  return (
    <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${tones[value] || 'border-sand-200 bg-sand-100 text-graphite-500'}`}>
      {labels[value] || value}
    </span>
  );
}
