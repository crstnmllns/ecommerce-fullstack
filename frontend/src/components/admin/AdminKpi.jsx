export default function AdminKpi({ label, value, detail }) {
  return (
    <article className="rounded-card border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-ink-500">{label}</p>
      <p className="mt-3 text-2xl font-black tracking-tight text-ink-900">{value}</p>
      {detail && <p className="mt-2 text-sm text-ink-500">{detail}</p>}
    </article>
  );
}
