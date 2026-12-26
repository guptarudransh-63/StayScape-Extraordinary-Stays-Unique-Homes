import { describe, it, expect } from 'vitest';
import { doDateRangesOverlap, getNightStrings, calculateNights } from '../../src/utils/date.js';

describe('Date Utilities & Conflict Prevention', () => {
  it('correctly calculates nights in half-open interval', () => {
    expect(calculateNights('2026-07-01', '2026-07-05')).toBe(4);
    expect(calculateNights('2026-07-01', '2026-07-02')).toBe(1);
  });

  it('generates exact night strings excluding checkout date', () => {
    const nights = getNightStrings('2026-07-01', '2026-07-04');
    expect(nights).toEqual(['2026-07-01', '2026-07-02', '2026-07-03']);
    expect(nights).not.toContain('2026-07-04');
  });

  it('allows adjacent stays (guest A checks out when guest B checks in)', () => {
    // Guest A: July 1 to July 5
    // Guest B: July 5 to July 10
    const overlap = doDateRangesOverlap('2026-07-01', '2026-07-05', '2026-07-05', '2026-07-10');
    expect(overlap).toBe(false);

    // Reversed order
    const reverseOverlap = doDateRangesOverlap('2026-07-05', '2026-07-10', '2026-07-01', '2026-07-05');
    expect(reverseOverlap).toBe(false);
  });

  it('detects overlapping dates correctly', () => {
    // Partial overlap start
    expect(doDateRangesOverlap('2026-07-01', '2026-07-05', '2026-07-03', '2026-07-08')).toBe(true);

    // Partial overlap end
    expect(doDateRangesOverlap('2026-07-03', '2026-07-08', '2026-07-01', '2026-07-05')).toBe(true);

    // Complete containment
    expect(doDateRangesOverlap('2026-07-01', '2026-07-10', '2026-07-03', '2026-07-05')).toBe(true);

    // Same exact dates
    expect(doDateRangesOverlap('2026-07-01', '2026-07-05', '2026-07-01', '2026-07-05')).toBe(true);
  });

  it('returns false for completely separated non-overlapping dates', () => {
    expect(doDateRangesOverlap('2026-07-01', '2026-07-05', '2026-07-10', '2026-07-15')).toBe(false);
  });
});
