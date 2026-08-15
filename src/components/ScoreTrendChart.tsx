export interface TrendPoint {
  label: string;
  value: number; // 0–100 (score %)
}

export default function ScoreTrendChart({ points }: { points: TrendPoint[] }) {
  if (points.length === 0) {
    return (
      <p className="rounded-lg bg-slate-50 p-6 text-center text-sm text-slate-500">
        No mock attempts yet — take your first test to start tracking.
      </p>
    );
  }

  const W = 600;
  const H = 220;
  const PAD_X = 40;
  const PAD_Y = 20;
  const innerW = W - PAD_X * 2;
  const innerH = H - PAD_Y * 2 - 20;

  const x = (i: number) =>
    points.length === 1 ? W / 2 : PAD_X + (i * innerW) / (points.length - 1);
  const y = (v: number) => PAD_Y + innerH - (Math.max(0, Math.min(100, v)) / 100) * innerH;

  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${x(i)} ${y(p.value)}`).join(' ');

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Score trend chart">
      {[0, 25, 50, 75, 100].map((g) => (
        <g key={g}>
          <line
            x1={PAD_X}
            x2={W - PAD_X}
            y1={y(g)}
            y2={y(g)}
            stroke="#e2e8f0"
            strokeWidth={1}
          />
          <text x={8} y={y(g) + 4} fontSize={10} fill="#94a3b8">
            {g}%
          </text>
        </g>
      ))}

      <path d={path} fill="none" stroke="#4f46e5" strokeWidth={2.5} strokeLinecap="round" />

      {points.map((p, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(p.value)} r={4} fill="#4f46e5" />
          <text x={x(i)} y={y(p.value) - 10} fontSize={10} fontWeight={700} fill="#334155" textAnchor="middle">
            {Math.round(p.value)}
          </text>
          <text x={x(i)} y={H - 6} fontSize={10} fill="#94a3b8" textAnchor="middle">
            {p.label}
          </text>
        </g>
      ))}
    </svg>
  );
}