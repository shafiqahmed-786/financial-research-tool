import { describe, expect, it } from 'vitest';
import { chronological, fmtMargin, fmtPercent, rowValue } from './format';

describe('format helpers', () => {
  it('formats percentages with sign for growth', () => {
    expect(fmtPercent(15.7407)).toBe('+15.74%');
    expect(fmtPercent(-2.5)).toBe('-2.50%');
    expect(fmtPercent(null)).toBe('—');
  });

  it('formats margins without a forced sign', () => {
    expect(fmtMargin(25)).toBe('25.00%');
    expect(fmtMargin(undefined)).toBe('—');
  });

  it('orders periods chronologically for charts', () => {
    expect(chronological(['FY25', 'FY24', 'FY23'], (p) => p)).toEqual(['FY23', 'FY24', 'FY25']);
  });

  it('reads line-item values defensively', () => {
    const rows = [{ line_item: 'Revenue', FY25: 12500 }];
    expect(rowValue(rows, 'Revenue', 'FY25')).toBe(12500);
    expect(rowValue(rows, 'EBITDA', 'FY25')).toBeNull();
  });
});
