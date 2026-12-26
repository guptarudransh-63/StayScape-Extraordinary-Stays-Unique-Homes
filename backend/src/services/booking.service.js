import mongoose from 'mongoose';
import { Booking } from '../models/Booking.js';
import { InventoryNight } from '../models/InventoryNight.js';
import { NightlyOverride } from '../models/NightlyOverride.js';
import { Listing } from '../models/Listing.js';
import { Payment } from '../models/Payment.js';
import { calculateAuthoritativePrice } from './pricing.service.js';
import { calculateRefundEligibility } from './cancellation.service.js';
import { getNightStrings } from '../utils/date.js';
import { listingMutex } from '../utils/mutex.js';
import {
  BOOKING_STATUS,
  INVENTORY_STATUS,
  PAYMENT_STATUS,
  LISTING_STATUS,
  HOLD_EXPIRATION_MINUTES,
} from '../constants/index.js';

function generateBookingCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'STAY-';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export async function releaseExpiredHolds(listingId = null) {
  const now = new Date();
  const filter = {
    status: INVENTORY_STATUS.HELD,
    holdExpiresAt: { $lt: now },
  };
  if (listingId) {
    filter.listingId = listingId;
  }

  const expiredNights = await InventoryNight.find(filter).select('_id bookingId');
  if (expiredNights.length === 0) return 0;

  const bookingIds = [...new Set(expiredNights.map((n) => n.bookingId))];

  await InventoryNight.deleteMany({
    _id: { $in: expiredNights.map((n) => n._id) },
  });

  await Booking.updateMany(
    {
      _id: { $in: bookingIds },
      status: BOOKING_STATUS.PENDING_PAYMENT,
      holdExpiresAt: { $lt: now },
    },
    {
      $set: { status: BOOKING_STATUS.EXPIRED },
    }
  );

  return expiredNights.length;
}

export async function createBookingHold({
  guestId,
  listingId,
  checkIn,
  checkOut,
  guestCount = { adults: 1, children: 0, infants: 0, pets: 0 },
  couponCode = null,
  idempotencyKey = null,
}) {
  if (idempotencyKey) {
    const existingBooking = await Booking.findOne({ idempotencyKey })
      .populate('listingId')
      .populate('hostId', 'firstName lastName avatarUrl email');
    if (existingBooking) {
      return existingBooking;
    }
  }

  const listing = await Listing.findById(listingId);
  if (!listing) {
    const error = new Error('Listing not found');
    error.statusCode = 404;
    throw error;
  }

  if (listing.status !== LISTING_STATUS.PUBLISHED) {
    const error = new Error('Listing is not currently published');
    error.statusCode = 400;
    throw error;
  }

  if (listing.hostId.toString() === guestId.toString()) {
    const error = new Error('Hosts cannot book their own property');
    error.statusCode = 400;
    throw error;
  }

  const nightStrings = getNightStrings(checkIn, checkOut);
  const totalNights = nightStrings.length;

  if (totalNights < listing.minStayNights) {
    const error = new Error(`Minimum stay requirement is ${listing.minStayNights} night(s)`);
    error.statusCode = 400;
    throw error;
  }

  if (totalNights > listing.maxStayNights) {
    const error = new Error(`Maximum stay allowed is ${listing.maxStayNights} night(s)`);
    error.statusCode = 400;
    throw error;
  }

  const totalGuests = (guestCount.adults || 1) + (guestCount.children || 0);
  if (totalGuests > listing.maxGuests) {
    const error = new Error(`Maximum guest capacity exceeded (Max: ${listing.maxGuests})`);
    error.statusCode = 400;
    throw error;
  }

  const priceBreakdown = await calculateAuthoritativePrice({
    listing,
    checkIn,
    checkOut,
    guestCount,
    couponCode,
  });

  const holdExpiresAt = new Date(Date.now() + HOLD_EXPIRATION_MINUTES * 60 * 1000);
  const bookingId = new mongoose.Types.ObjectId();
  const bookingCode = generateBookingCode();

  // Acquire per-listing mutex to serialize concurrent booking attempts on this property
  const releaseLock = await listingMutex.acquire(listing._id.toString());

  try {
    // 1. Release expired holds
    await releaseExpiredHolds(listing._id);

    // 2. Check if host blocked any dates
    const blockedDates = await NightlyOverride.find({
      listingId: listing._id,
      date: { $in: nightStrings },
      isBlocked: true,
    });

    if (blockedDates.length > 0) {
      const datesStr = blockedDates.map((b) => b.date).join(', ');
      const error = new Error(`The following dates are blocked by the host: ${datesStr}`);
      error.statusCode = 409;
      throw error;
    }

    // 3. Check for conflicting confirmed or actively held inventory
    const conflictingNights = await InventoryNight.find({
      listingId: listing._id,
      date: { $in: nightStrings },
      $or: [
        { status: INVENTORY_STATUS.CONFIRMED },
        { status: INVENTORY_STATUS.HELD, holdExpiresAt: { $gt: new Date() } },
      ],
    });

    if (conflictingNights.length > 0) {
      const dates = conflictingNights.map((n) => n.date).join(', ');
      const error = new Error(`Requested dates are no longer available: ${dates}`);
      error.statusCode = 409;
      throw error;
    }

    // 4. Atomically insert inventory night records
    const inventoryDocs = nightStrings.map((d) => ({
      listingId: listing._id,
      date: d,
      bookingId,
      status: INVENTORY_STATUS.HELD,
      holdExpiresAt,
    }));

    await InventoryNight.insertMany(inventoryDocs);

    // 5. Create booking record
    const bookingPayload = {
      _id: bookingId,
      code: bookingCode,
      guestId,
      hostId: listing.hostId,
      listingId: listing._id,
      checkIn,
      checkOut,
      totalNights,
      guestCount,
      priceBreakdown,
      cancellationPolicySnapshot: listing.cancellationPolicy,
      status: BOOKING_STATUS.PENDING_PAYMENT,
      holdExpiresAt,
    };

    if (idempotencyKey) {
      bookingPayload.idempotencyKey = idempotencyKey;
    }

    const newBooking = new Booking(bookingPayload);
    await newBooking.save();

    return await Booking.findById(newBooking._id)
      .populate('listingId')
      .populate('hostId', 'firstName lastName avatarUrl email');
  } catch (err) {
    // Clean up any partially inserted inventory nights for this booking
    await InventoryNight.deleteMany({ bookingId });

    if (err.code === 11000 || err.message?.includes('E11000')) {
      if (err.keyPattern?.listingId && err.keyPattern?.date) {
        const conflictError = new Error('Selected dates were just reserved by another guest. Please choose different dates.');
        conflictError.statusCode = 409;
        throw conflictError;
      }
    }

    throw err;
  } finally {
    releaseLock();
  }
}

export async function confirmBookingPayment({ bookingId, stripePaymentIntentId, amount }) {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new Error(`Booking ${bookingId} not found`);
  }

  if (booking.status === BOOKING_STATUS.CONFIRMED) {
    return booking;
  }

  if (booking.status === BOOKING_STATUS.CANCELLED || booking.status === BOOKING_STATUS.EXPIRED) {
    throw new Error(`Cannot confirm booking with status: ${booking.status}`);
  }

  await InventoryNight.updateMany(
    { bookingId: booking._id },
    {
      $set: {
        status: INVENTORY_STATUS.CONFIRMED,
      },
      $unset: {
        holdExpiresAt: 1,
      },
    }
  );

  booking.status = BOOKING_STATUS.CONFIRMED;
  booking.paymentStatus = PAYMENT_STATUS.SUCCEEDED;
  booking.paymentIntentId = stripePaymentIntentId;
  booking.holdExpiresAt = null;
  await booking.save();

  await Payment.findOneAndUpdate(
    { stripePaymentIntentId },
    {
      bookingId: booking._id,
      guestId: booking.guestId,
      stripePaymentIntentId,
      amount: amount || booking.priceBreakdown.totalPayable,
      currency: booking.priceBreakdown.currency || 'USD',
      status: PAYMENT_STATUS.SUCCEEDED,
    },
    { upsert: true, new: true }
  );

  return booking;
}

export async function cancelBooking({ bookingId, userId, reason = '' }) {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    const error = new Error('Booking not found');
    error.statusCode = 404;
    throw error;
  }

  const isGuest = booking.guestId.toString() === userId.toString();
  const isHost = booking.hostId.toString() === userId.toString();

  if (!isGuest && !isHost) {
    const error = new Error('Unauthorized to cancel this booking');
    error.statusCode = 403;
    throw error;
  }

  if (booking.status === BOOKING_STATUS.CANCELLED) {
    return booking;
  }

  if (booking.status === BOOKING_STATUS.COMPLETED) {
    const error = new Error('Cannot cancel a completed stay');
    error.statusCode = 400;
    throw error;
  }

  let refundCalculation = { refundAmount: 0 };
  if (booking.status === BOOKING_STATUS.CONFIRMED) {
    refundCalculation = calculateRefundEligibility(booking, new Date());
  }

  await InventoryNight.deleteMany({ bookingId: booking._id });

  booking.status = BOOKING_STATUS.CANCELLED;
  booking.cancellationDetails = {
    cancelledBy: userId,
    cancelledAt: new Date(),
    refundAmount: refundCalculation.refundAmount,
    reason,
  };

  if (refundCalculation.refundAmount > 0) {
    booking.paymentStatus = refundCalculation.refundAmount === booking.priceBreakdown.totalPayable
      ? PAYMENT_STATUS.REFUNDED
      : PAYMENT_STATUS.PARTIALLY_REFUNDED;
  }

  await booking.save();

  return {
    booking,
    refund: refundCalculation,
  };
}
