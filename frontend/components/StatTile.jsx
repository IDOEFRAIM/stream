const STATUS_DOT = {
  good: 'bg-green-500',
  warning: 'bg-amber-500',
  critical: 'bg-red-500',
  neutral: 'bg-neutral-500',
};

export default function StatTile({ label, value, sublabel, status = 'neutral' }) {
  return (
    <div className="bg-neutral-900 rounded-lg p-4">
      <div className="flex items-center gap-2 text-xs text-neutral-400">
        <span className={`h-2 w-2 rounded-full ${STATUS_DOT[status]}`} />
        {label}
      </div>
      <p className="text-2xl font-bold mt-1">{value}</p>
      {sublabel && <p className="text-xs text-neutral-500 mt-0.5">{sublabel}</p>}
    </div>
  );
}
