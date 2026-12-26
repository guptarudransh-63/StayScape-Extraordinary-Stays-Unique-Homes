import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { calculateAuthoritativePrice } from '../../src/services/pricing.service.js';
import { connectDB, disconnectDB } from '../../src/config/db.js';

describe('Pricing Engine', () => {
  beforeAll(async () => {
    await connectDB();
  });

  afterAll(async () => {
    await disconnectDB();
  });

  const sampleListing = {
    _id: '64b0f0000000000000000001',
    basePrice: 10000, // $100.00
    cleaningFee: 5000, // $50.00
    weekendMultiplier: 1.25, // $125.00 on weekend nights
  };

  it('calculates accurate base prices for standard nights', async () => {
    // 2026-09-08 is Tuesday, 2026-09-10 is Thursday (2 weekday nights)
    const result = await calculateAuthoritativePrice({
      listing: sampleListing,
      checkIn: '2026-09-08',
      checkOut: '2026-09-10',
    });

    expect(result.totalNights).toBe(2);
    expect(result.baseSubtotal).toBe(20000); // 2 * 10000
    expect(result.cleaningFee).toBe(5000);
    expect(result.serviceFee).toBe(Math.round(20000 * 0.12));
    expect(result.totalPayable).toBe(20000 + 5000 + result.serviceFee + result.taxes);
  });

  it('applies 10% weekly discount for stays of 7 nights or more', async () => {
    const result = await calculateAuthoritativePrice({
      listing: sampleListing,
      checkIn: '2026-09-01',
      checkOut: '2026-09-08', // 7 nights
    });

    expect(result.totalNights).toBe(7);
    expect(result.discountTotal).toBeGreaterThan(0);
  });

  it('applies coupon code STAY10 for extra 10% discount', async () => {
    const result = await calculateAuthoritativePrice({
      listing: sampleListing,
      checkIn: '2026-09-08',
      checkOut: '2026-09-10',
      couponCode: 'STAY10',
    });

    expect(result.discountTotal).toBe(2000); // 10% of 20000
  });
});
