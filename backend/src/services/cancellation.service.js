import { CANCELLATION_POLICIES } from '../constants/index.js';
import { parseDateOnly } from '../utils/date.js';

/**
 * Calculates refund eligibility and amount for a booking cancellation.
 *
 * @param {Object} booking - Mongoose Booking document or plain object
 * @param {Date} [cancellationDate] - cancellation timestamp, defaults to now
 * @returns {Object} { refundAmount, refundPercentage, eligibleForRefund, policy }
 */
export function calculateRefundEligibility(booking, cancellationDate = new Date()) {
  const policy = booking.cancellationPolicySnapshot || CANCELLATION_POLICIES.FLEXIBLE;
  const checkInDate = parseDateOnly(booking.checkIn);
  const now = cancellationDate.getTime();
  const checkInTime = checkInDate.getTime();

  // If cancellation is on or after check-in, no refund
  if (now >= checkInTime) {
    return {
      policy,
      eligibleForRefund: false,
      refundPercentage: 0,
      refundAmount: 0,
      reason: 'Cancellation after check-in date is not eligible for refund',
    };
  }

  const hoursUntilCheckIn = (checkInTime - now) / (1000 * 60 * 60);
  const totalPaid = booking.priceBreakdown.totalPayable;
  const cleaningFee = booking.priceBreakdown.cleaningFee || 0;
  const accommodationAndFees = totalPaid - cleaningFee;

  let accommodationRefundRatio = 0;

  switch (policy) {
    case CANCELLATION_POLICIES.FLEXIBLE:
      // Full refund up to 24 hours before check-in
      if (hoursUntilCheckIn >= 24) {
        accommodationRefundRatio = 1.0;
      }
      break;

    case CANCELLATION_POLICIES.MODERATE:
      // Full refund up to 5 days (120 hours) before check-in
      if (hoursUntilCheckIn >= 120) {
        accommodationRefundRatio = 1.0;
      }
      break;

    case CANCELLATION_POLICIES.STRICT:
      // 50% refund up to 7 days (168 hours) before check-in
      if (hoursUntilCheckIn >= 168) {
        accommodationRefundRatio = 0.5;
      }
      break;

    default:
      accommodationRefundRatio = 0;
  }

  // Cleaning fee is 100% refunded if cancelled before check-in
  const refundableAccommodation = Math.round(accommodationAndFees * accommodationRefundRatio);
  const totalRefund = refundableAccommodation + (hoursUntilCheckIn > 0 ? cleaningFee : 0);

  return {
    policy,
    eligibleForRefund: totalRefund > 0,
    refundPercentage: Math.round((totalRefund / totalPaid) * 100),
    refundAmount: totalRefund,
    reason: totalRefund > 0
      ? `Refund of $${(totalRefund / 100).toFixed(2)} under ${policy} policy`
      : `No refund under ${policy} policy due to cancellation cutoff time`,
  };
}
