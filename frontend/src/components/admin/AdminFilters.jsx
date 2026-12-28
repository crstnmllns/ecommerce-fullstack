export default function AdminFilters({ filters, onChange, children }) {
  const update = (key, value) => onChange({ [key]: value || undefined });

  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        type="date"
        aria-label="Desde"
        value={filters.from || ''}
        onChange={(event) => update('from', event.target.value)}
        className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm"
      />
      <input
        type="date"
        aria-label="Hasta"
        value={filters.to || ''}
        onChange={(event) => update('to', event.target.value)}
        className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm"
      />
      {children}
    </div>
  );
}
