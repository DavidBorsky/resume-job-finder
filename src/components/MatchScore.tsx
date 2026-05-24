type MatchScoreProps = {
  score: number;
};

export function MatchScore({ score }: MatchScoreProps) {
  const tone =
    score >= 80
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : score >= 65
        ? "bg-blue-50 text-blue-700 border-blue-200"
        : "bg-amber-50 text-amber-700 border-amber-200";

  return (
    <div className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm font-semibold ${tone}`}>
      <span>{score}% match</span>
      <span className="h-2 w-16 overflow-hidden rounded-full bg-white/70">
        <span className="block h-full rounded-full bg-current" style={{ width: `${score}%` }} />
      </span>
    </div>
  );
}
