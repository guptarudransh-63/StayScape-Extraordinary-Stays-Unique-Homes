import { describe, it, expect } from 'vitest';
import { calculateRefundEligibility } from '../../src/services/cancellation.service.js';
import { CANCELLATION_POLICIES } from '../../src/constants/index.js';

describe('Cancellation Policy Engine', () => {
  const baseBooking = {
    checkIn: '2026-08-10',
    checkOut: '2026-08-15',
    priceBreakdown: {
      totalPayable: 100000, // $1000.00
      cleaningFee: 10000,    // $100.00
    },
  };

  it('calculates 100% refund for Flexible policy when cancelled > 24 hours prior', () => {
    const booking = { ...baseBooking, cancellationPolicySnapshot: CANCELLATION_POLICIES.FLEXIBLE };
    // 3 days before check-in
    const cancellationDate = new Date('2026-08-07T12:00:00Z');

    const result = calculateRefundEligibility(booking, cancellationDate);
    expect(result.eligibleForRefund).toBe(true);
    expect(result.refundAmount).toBe(100000);
    expect(result.refundPercentage).toBe(100);
  });

  it('calculates 0% accommodation refund for Flexible policy when cancelled within 24 hours of check-in', () => {
    const booking = { ...baseBooking, cancellationPolicySnapshot: CANCELLATION_POLICIES.FLEXIBLE };
    // 10 hours before check-in (August 10 00:00 UTC) -> August 9 14:00 UTC
    const cancellationDate = new Date('2026-08-09T14:00:00Z');

    const result = calculateRefundEligibility(booking, cancellationDate);
    // Only cleaning fee is refunded ($100 = 10000 cents)
    expect(result.refundAmount).toBe(10000);
    expect(result.refundPercentage).toBe(10);
  });

  it('calculates 100% refund for Moderate policy when cancelled > 5 days prior', () => {
    const booking = { ...baseBooking, cancellationPolicySnapshot: CANCELLATION_POLICIES.MODERATE };
    // 6 days before check-in (August 4)
    const cancellationDate = new Date('2026-08-04T12:00:00Z');

    const result = calculateRefundEligibility(booking, cancellationDate);
    expect(result.eligibleForRefund).toBe(true);
    expect(result.refundAmount).toBe(100000);
  });

  it('calculates 50% accommodation refund for Strict policy when cancelled > 7 days prior', () => {
    const booking = { ...baseBooking, cancellationPolicySnapshot: CANCELLATION_POLICIES.STRICT };
    // 10 days before check-in (July 31)
    const cancellationDate = new Date('2026-07-31T12:00:00Z');

    const result = calculateRefundEligibility(booking, cancellationDate);
    expect(result.eligibleForRefund).toBe(true);
    // Accommodation & fees = $900 * 50% = $450 + $100 cleaning fee = $550 (55000 cents)
    expect(result.refundAmount).toBe(55000);
  });

  it('grants 0 refund if cancelled on or after check-in', () => {
    const booking = { ...baseBooking, cancellationPolicySnapshot: CANCELLATION_POLICIES.FLEXIBLE };
    // On check-in date
    const cancellationDate = new Date('2026-08-10T02:00:00Z');

    const result = calculateRefundEligibility(booking, cancellationDate);
    expect(result.eligibleForRefund).toBe(false);
    expect(result.refundAmount).toBe(0);
  });
});
