import { Booking } from '../models/Booking.js';
import { createBookingHold, cancelBooking } from '../services/booking.service.js';
import { calculateRefundEligibility } from '../services/cancellation.service.js';

export async function createHold(req, res, next) {
  try {
    const guestId = req.user._id;
    const { listingId, checkIn, checkOut, guestCount, couponCode, idempotencyKey } = req.body;

    const booking = await createBookingHold({
      guestId,
      listingId,
      checkIn,
      checkOut,
      guestCount,
      couponCode,
      idempotencyKey,
    });

    return res.status(201).json({
      success: true,
      data: { booking },
    });
  } catch (err) {
    next(err);
  }
}

export async function getMyTrips(req, res, next) {
  try {
    const guestId = req.user._id;
    const { status } = req.query;

    const query = { guestId };
    if (status) {
      query.status = status;
    }

    const bookings = await Booking.find(query)
      .populate('listingId')
      .populate('hostId', 'firstName lastName avatarUrl email phone')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      data: { bookings },
    });
  } catch (err) {
    next(err);
  }
}

export async function getBookingById(req, res, next) {
  try {
    const { id } = req.params;
    const booking = await Booking.findById(id)
      .populate('listingId')
      .populate('hostId', 'firstName lastName avatarUrl email phone')
      .populate('guestId', 'firstName lastName avatarUrl email phone')
      .lean();

    if (!booking) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Booking not found.' },
      });
    }

    // Authorization check
    const isGuest = booking.guestId._id.toString() === req.user._id.toString();
    const isHost = booking.hostId._id.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isGuest && !isHost && !isAdmin) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Unauthorized to view this booking.' },
      });
    }

    return res.status(200).json({
      success: true,
      data: { booking },
    });
  } catch (err) {
    next(err);
  }
}

export async function getRefundQuote(req, res, next) {
  try {
    const { id } = req.params;
    const booking = await Booking.findById(id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Booking not found.' },
      });
    }

    const isGuest = booking.guestId.toString() === req.user._id.toString();
    const isHost = booking.hostId.toString() === req.user._id.toString();
    if (!isGuest && !isHost && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Unauthorized.' },
      });
    }

    const refundQuote = calculateRefundEligibility(booking, new Date());

    return res.status(200).json({
      success: true,
      data: { refundQuote },
    });
  } catch (err) {
    next(err);
  }
}

export async function cancelBookingHandler(req, res, next) {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const result = await cancelBooking({
      bookingId: id,
      userId: req.user._id,
      reason,
    });

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}
