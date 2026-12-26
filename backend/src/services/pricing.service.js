import { NightlyOverride } from '../models/NightlyOverride.js';
import { getNightStrings, isWeekendNight } from '../utils/date.js';
import {
  PLATFORM_SERVICE_FEE_PERCENT,
  OCCUPANCY_TAX_PERCENT,
  WEEKLY_DISCOUNT_PERCENT,
  MONTHLY_DISCOUNT_PERCENT,
} from '../constants/index.js';

/**
 * Calculates authoritative, server-side price breakdown for a stay.
 * All amounts returned in integer cents (USD).
 *
 * @param {Object} params
 * @param {Object} params.listing - Mongoose Listing document or plain object
 * @param {string} params.checkIn - 'YYYY-MM-DD'
 * @param {string} params.checkOut - 'YYYY-MM-DD'
 * @param {Object} [params.guestCount] - { adults, children, infants, pets }
 * @param {string} [params.couponCode] - optional coupon code
 * @returns {Promise<Object>} complete price breakdown
 */
export async function calculateAuthoritativePrice({
  listing,
  checkIn,
  checkOut,
  guestCount = { adults: 1 },
  couponCode = null,
}) {
  const nightStrings = getNightStrings(checkIn, checkOut);
  const totalNights = nightStrings.length;

  if (totalNights <= 0) {
    throw new Error('Check-out date must be at least 1 day after check-in date');
  }

  // Fetch any custom nightly overrides for this listing within the date range
  const overrides = await NightlyOverride.find({
    listingId: listing._id,
    date: { $in: nightStrings },
  }).lean();

  const overrideMap = new Map();
  overrides.forEach((o) => overrideMap.set(o.date, o));

  let baseSubtotal = 0;
  const nightsBreakdown = [];

  for (const dateStr of nightStrings) {
    let nightPrice = listing.basePrice;

    if (overrideMap.has(dateStr)) {
      const ov = overrideMap.get(dateStr);
      if (ov.price !== undefined && ov.price !== null) {
        nightPrice = ov.price;
      }
    } else if (isWeekendNight(dateStr)) {
      const multiplier = listing.weekendMultiplier || 1.0;
      nightPrice = Math.round(listing.basePrice * multiplier);
    }

    baseSubtotal += nightPrice;
    nightsBreakdown.push({
      date: dateStr,
      price: nightPrice,
    });
  }

  // Calculate discounts (weekly >= 7 nights, monthly >= 28 nights)
  let discountTotal = 0;
  if (totalNights >= 28) {
    discountTotal = Math.round(baseSubtotal * MONTHLY_DISCOUNT_PERCENT);
  } else if (totalNights >= 7) {
    discountTotal = Math.round(baseSubtotal * WEEKLY_DISCOUNT_PERCENT);
  }

  // Coupon discount support
  if (couponCode && couponCode.toUpperCase() === 'STAY10') {
    discountTotal += Math.round(baseSubtotal * 0.10);
  }

  const discountedAccommodation = Math.max(0, baseSubtotal - discountTotal);
  const cleaningFee = listing.cleaningFee || 0;
  const serviceFee = Math.round(discountedAccommodation * PLATFORM_SERVICE_FEE_PERCENT);
  const taxes = Math.round((discountedAccommodation + cleaningFee) * OCCUPANCY_TAX_PERCENT);
  const totalPayable = discountedAccommodation + cleaningFee + serviceFee + taxes;

  return {
    nights: nightsBreakdown,
    totalNights,
    baseSubtotal,
    cleaningFee,
    serviceFee,
    taxes,
    discountTotal,
    totalPayable,
    currency: 'USD',
  };
}
