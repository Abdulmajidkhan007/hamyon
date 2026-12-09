import { describe, expect, it } from 'vitest';
import { axisLabel, dayLabel, monthLabel } from '@/lib/format';

describe('uz date labels (no Intl dependency)', () => {
  it('formats days, months and axis ticks', () => {
    expect(dayLabel('2026-12-08', 'uz')).toBe('Sesh, 8-dekabr');
    expect(monthLabel('2026-01', 'uz')).toBe('yanvar 2026');
    expect(axisLabel('2026-03-05', 'uz')).toBe('5 mar');
    expect(axisLabel('2026-09', 'uz')).toBe('sen');
  });
});
