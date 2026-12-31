interface BarSeries {
  label: string;
  color: string;
  values: (number | null)[];
}

export function BarChart({
  periods,
  series,
  height = 220,
}: {
  periods: string[];
  series: BarSeries[];
  height?: number;
}) {
  const width = 640;
  const pad = { top: 18, right: 16, bottom: 34, left: 56 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const all = series.flatMap((s) => s.values.filter((v): v is number => v !== null));
  const max = Math.max(...all, 1) * 1.15;
  const min = Math.min(...all, 0);
  const range = max - min || 1;
  const y = (v: number) => pad.top + innerH - ((v - min) / range) * innerH;
  const groupW = innerW / Math.max(periods.length, 1);
  const barW = Math.min(34, (groupW * 0.72) / Math.max(series.length, 1));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => min + range * f);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="chart" role="img" aria-label="Bar chart">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} className="chart-grid" />
          <text x={pad.left - 8} y={y(t) + 4} textAnchor="end" className="chart-axis">
            {Math.round(t).toLocaleString('en-IN')}
          </text>
        </g>
      ))}
      {periods.map((period, gi) => {
        const cx = pad.left + groupW * gi + groupW / 2;
        return (
          <g key={period}>
            {series.map((s, si) => {
              const v = s.values[gi];
              if (v === null) return null;
              const x = cx - (barW * series.length) / 2 + si * barW;
              const top = y(Math.max(v, 0));
              const bottom = y(Math.min(v, 0));
              return (
                <rect
                  key={s.label}
                  x={x + 2}
                  y={top}
                  width={barW - 4}
                  height={Math.max(bottom - top, 2)}
                  rx={4}
                  fill={s.color}
                >
                  <title>{`${s.label} ${period}: ${v.toLocaleString('en-IN')}`}</title>
                </rect>
              );
            })}
            <text x={cx} y={height - 10} textAnchor="middle" className="chart-axis">
              {period}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

interface LineSeries {
  label: string;
  color: string;
  values: (number | null)[];
}

export function LineChart({
  periods,
  series,
  height = 220,
}: {
  periods: string[];
  series: LineSeries[];
  height?: number;
}) {
  const width = 640;
  const pad = { top: 18, right: 16, bottom: 34, left: 48 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const all = series.flatMap((s) => s.values.filter((v): v is number => v !== null));
  const max = Math.max(...all, 1) * 1.2;
  const min = Math.min(...all, 0);
  const range = max - min || 1;
  const x = (i: number) =>
    pad.left + (periods.length <= 1 ? innerW / 2 : (i / (periods.length - 1)) * innerW);
  const y = (v: number) => pad.top + innerH - ((v - min) / range) * innerH;
  const ticks = [0, 0.5, 1].map((f) => min + range * f);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="chart" role="img" aria-label="Line chart">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} className="chart-grid" />
          <text x={pad.left - 8} y={y(t) + 4} textAnchor="end" className="chart-axis">
            {t.toFixed(0)}%
          </text>
        </g>
      ))}
      {series.map((s) => {
        const pts = s.values
          .map((v, i) => (v === null ? null : `${x(i)},${y(v)}`))
          .filter(Boolean)
          .join(' ');
        return (
          <g key={s.label}>
            <polyline points={pts} fill="none" stroke={s.color} strokeWidth={2.5} strokeLinejoin="round" />
            {s.values.map((v, i) =>
              v === null ? null : (
                <circle key={i} cx={x(i)} cy={y(v)} r={4} fill={s.color}>
                  <title>{`${s.label} ${periods[i]}: ${v.toFixed(2)}%`}</title>
                </circle>
              ),
            )}
          </g>
        );
      })}
      {periods.map((period, i) => (
        <text key={period} x={x(i)} y={height - 10} textAnchor="middle" className="chart-axis">
          {period}
        </text>
      ))}
    </svg>
  );
}

export function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <div className="legend">
      {items.map((item) => (
        <span key={item.label}>
          <i style={{ background: item.color }} /> {item.label}
        </span>
      ))}
    </div>
  );
}
