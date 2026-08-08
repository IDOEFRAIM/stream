// Server Component pur — SVG statique, aucun JS client nécessaire pour un
// graphique qui n'a pas besoin d'interaction. Barres verticales, teinte
// séquentielle unique (magnitude), extrémités arrondies, libellés sélectifs.
export default function BarChart({ data, labelKey, valueKey, formatLabel, height = 140 }) {
  const max = Math.max(1, ...data.map((d) => d[valueKey]));
  const barWidth = 28;
  const gap = 14;
  const width = data.length * (barWidth + gap) + gap;
  const chartHeight = height - 24; // réserve la place pour les libellés sous l'axe

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" role="img" aria-label="Graphique en barres">
      {data.map((d, i) => {
        const value = d[valueKey];
        const barHeight = value === 0 ? 2 : Math.max(4, (value / max) * chartHeight);
        const x = gap + i * (barWidth + gap);
        const y = chartHeight - barHeight;
        return (
          <g key={i}>
            <rect x={x} y={y} width={barWidth} height={barHeight} rx={4} className="fill-red-600" />
            <text x={x + barWidth / 2} y={chartHeight + 16} textAnchor="middle" className="fill-neutral-500 text-[9px]">
              {formatLabel ? formatLabel(d[labelKey]) : d[labelKey]}
            </text>
            <text x={x + barWidth / 2} y={y - 4} textAnchor="middle" className="fill-neutral-300 text-[9px] tabular-nums">
              {value}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
