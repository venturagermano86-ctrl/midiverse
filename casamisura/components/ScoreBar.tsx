export function ScoreBar({
  label,
  value,
  hint,
}: {
  label: string;
  value: number;
  hint?: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  const tone =
    pct >= 75 ? "bg-leaf" : pct >= 55 ? "bg-clay" : "bg-ink/35";

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium text-ink">{label}</span>
        <span className="font-display text-lg tabular-nums text-moss">{pct}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-ink/10">
        <div
          className={`score-track h-full rounded-full ${tone} animate-score-in`}
          style={{ width: `${pct}%` }}
        />
      </div>
      {hint ? <p className="text-xs text-moss/70">{hint}</p> : null}
    </div>
  );
}
