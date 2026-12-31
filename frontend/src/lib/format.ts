export function fmtNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return value.toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

export function fmtPercent(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(2)}%`;
}

export function fmtMargin(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return `${value.toFixed(2)}%`;
}

/** Periods arrive newest-first from the API; charts read oldest → newest. */
export function chronological<T>(periods: string[], pick: (period: string) => T): T[] {
  return [...periods].reverse().map(pick);
}

export function rowValue(
  rows: { line_item: string; [k: string]: string | number | null }[],
  lineItem: string,
  period: string,
): number | null {
  const row = rows.find((r) => r.line_item === lineItem);
  const value = row?.[period];
  return typeof value === 'number' ? value : null;
}
