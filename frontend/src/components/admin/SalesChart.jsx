const periodLabels = {
  day: 'día',
  week: 'semana',
  month: 'mes',
  year: 'año'
};

export default function SalesChart({ data = [], period = 'day' }) {
  const width = 720;
  const height = 260;
  const padding = 24;
  const max = Math.max(...data.map((item) => Number(item.revenue) || 0), 1);
  const periodLabel = periodLabels[period] || period;
  const chartLabel = `Ventas por ${periodLabel}: ${data.length} ${data.length === 1 ? 'punto' : 'puntos'}, total ${data.reduce((sum, item) => sum + (Number(item.revenue) || 0), 0)}.`;
  const chartDescription = data
    .map((item) => `${item._id}: ${Number(item.revenue) || 0}`)
    .join('; ');

  const points = data.map((item, index) => {
    const x = data.length === 1
      ? width / 2
      : padding + (index * (width - padding * 2)) / (data.length - 1);
    const y = height - padding - ((Number(item.revenue) || 0) * (height - padding * 2)) / max;
    return { x, y, ...item };
  });

  const polyline = points.map((point) => `${point.x},${point.y}`).join(' ');

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="min-w-[600px] w-full" role="img" aria-label={chartLabel}>
        <title>{chartLabel}</title>
        <desc>{chartDescription || 'Sin datos de ventas.'}</desc>
        <defs>
          <linearGradient id="salesArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#b4651e" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#b4651e" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => (
          <line
            key={ratio}
            x1={padding}
            x2={width - padding}
            y1={height - padding - ratio * (height - padding * 2)}
            y2={height - padding - ratio * (height - padding * 2)}
            stroke="#e8d9c3"
            strokeWidth="1"
          />
        ))}
        {points.length > 1 && (
          <polygon
            points={`${padding},${height - padding} ${polyline} ${width - padding},${height - padding}`}
            fill="url(#salesArea)"
          />
        )}
        {points.length > 1 && (
          <polyline
            points={polyline}
            fill="none"
            stroke="#b4651e"
            strokeWidth="3"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}
        {points.map((point) => (
          <g key={point._id}>
            <circle cx={point.x} cy={point.y} r="4" fill="#fff" stroke="#b4651e" strokeWidth="3" />
            <text x={point.x} y={height - 4} textAnchor="middle" fill="#5f5b56" fontSize="10">
              {String(point._id).slice(0, period === 'year' ? 4 : 10)}
            </text>
          </g>
        ))}
      </svg>
      {data.length === 0 && (
        <p className="mt-3 text-center text-sm text-graphite-500">Sin ventas reales en el período seleccionado.</p>
      )}
    </div>
  );
}
