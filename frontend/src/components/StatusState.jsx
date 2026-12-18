import { Link } from 'react-router-dom';

export default function StatusState({
  eyebrow,
  title,
  description,
  tone = 'neutral',
  actionLabel,
  actionTo,
  onAction,
  children
}) {
  const tones = {
    neutral: 'border-slate-200 bg-white',
    success: 'border-emerald-200 bg-emerald-50',
    warning: 'border-amber-200 bg-amber-50',
    danger: 'border-red-200 bg-red-50'
  };

  return (
    <main className="ui-container flex min-h-[70vh] items-center justify-center py-12">
      <section className={`w-full max-w-xl rounded-card border p-8 text-center shadow-card sm:p-12 ${tones[tone]}`}>
        {eyebrow && (
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-brand-700">{eyebrow}</p>
        )}
        <h1 className="text-3xl font-black tracking-tight text-ink-900">{title}</h1>
        {description && <p className="mx-auto mt-4 max-w-md leading-7 text-ink-500">{description}</p>}
        {children}
        {(actionLabel && actionTo) && (
          <Link to={actionTo} className="ui-button-primary mt-7">
            {actionLabel}
          </Link>
        )}
        {(actionLabel && onAction) && (
          <button type="button" onClick={onAction} className="ui-button-primary mt-7">
            {actionLabel}
          </button>
        )}
      </section>
    </main>
  );
}
