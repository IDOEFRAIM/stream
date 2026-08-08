// Server Component pur — barres horizontales, mieux adaptées à des
// libellés textuels de longueur variable (noms de pays) qu'un axe X dense.
export default function HorizontalBarChart({ data, labelKey, valueKey, formatLabel }) {
  const max = Math.max(1, ...data.map((d) => d[valueKey]));

  return (
    <div className="space-y-2">
      {data.map((d, i) => {
        const value = d[valueKey];
        const percent = Math.max(2, Math.round((value / max) * 100));
        return (
          <div key={i} className="flex items-center gap-2 text-xs">
            <span className="w-20 shrink-0 text-neutral-400 truncate">
              {formatLabel ? formatLabel(d[labelKey]) : d[labelKey]}
            </span>
            <div className="flex-1 h-3 bg-neutral-800 rounded overflow-hidden">
              <div className="h-full bg-red-600 rounded" style={{ width: `${percent}%` }} />
            </div>
            <span className="w-10 text-right tabular-nums text-neutral-300">{value}</span>
          </div>
        );
      })}
    </div>
  );
}
