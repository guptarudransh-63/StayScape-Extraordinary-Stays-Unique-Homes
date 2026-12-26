import { Review } from '../models/Review.js';
import { Booking } from '../models/Booking.js';
import { Listing } from '../models/Listing.js';
import { parseDateOnly } from '../utils/date.js';

export async function createReview(req, res, next) {
  try {
    const guestId = req.user._id;
    const { bookingId, rating, cleanliness, accuracy, communication, location, value, comment } = req.body;

    // 1. Verify booking
    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Booking not found.' },
      });
    }

    if (booking.guestId.toString() !== guestId.toString()) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'You can only review stays you booked.' },
      });
    }

    // Must be completed, or confirmed and past checkout date
    const checkOutDate = parseDateOnly(booking.checkOut);
    const now = new Date();
    const isPastStay = now >= checkOutDate;

    if (booking.status !== 'completed' && (!isPastStay || booking.status !== 'confirmed')) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'STAY_NOT_COMPLETED',
          message: 'You can only review a stay after your trip has completed.',
        },
      });
    }

    // 2. Check for duplicate review
    const existing = await Review.findOne({ bookingId: booking._id });
    if (existing) {
      return res.status(409).json({
        success: false,
        error: { code: 'ALREADY_REVIEWED', message: 'You have already reviewed this stay.' },
      });
    }

    // 3. Create review
    const review = new Review({
      bookingId: booking._id,
      listingId: booking.listingId,
      guestId,
      hostId: booking.hostId,
      rating,
      cleanliness,
      accuracy,
      communication,
      location,
      value,
      comment,
    });

    await review.save();

    booking.reviewSubmitted = true;
    if (booking.status !== 'completed') {
      booking.status = 'completed';
    }
    await booking.save();

    // 4. Recalculate listing rating summary
    const allReviews = await Review.find({ listingId: booking.listingId }).lean();
    const count = allReviews.length;
    const avg = (arr, key) => arr.reduce((sum, r) => sum + r[key], 0) / count;

    const overallAvg = parseFloat(avg(allReviews, 'rating').toFixed(2));
    const cleanAvg = parseFloat(avg(allReviews, 'cleanliness').toFixed(2));
    const accAvg = parseFloat(avg(allReviews, 'accuracy').toFixed(2));
    const commAvg = parseFloat(avg(allReviews, 'communication').toFixed(2));
    const locAvg = parseFloat(avg(allReviews, 'location').toFixed(2));
    const valAvg = parseFloat(avg(allReviews, 'value').toFixed(2));

    await Listing.findByIdAndUpdate(booking.listingId, {
      $set: {
        ratingSummary: {
          average: overallAvg,
          count,
          cleanliness: cleanAvg,
          accuracy: accAvg,
          communication: commAvg,
          location: locAvg,
          value: valAvg,
        },
      },
    });

    const populatedReview = await Review.findById(review._id)
      .populate('guestId', 'firstName lastName avatarUrl')
      .lean();

    return res.status(201).json({
      success: true,
      data: { review: populatedReview },
    });
  } catch (err) {
    next(err);
  }
}

export async function getListingReviews(req, res, next) {
  try {
    const { listingId } = req.params;
    const reviews = await Review.find({ listingId })
      .populate('guestId', 'firstName lastName avatarUrl')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      data: { reviews },
    });
  } catch (err) {
    next(err);
  }
}

export async function replyToReview(req, res, next) {
  try {
    const { id } = req.params;
    const { comment } = req.body;
    const hostId = req.user._id;

    const review = await Review.findById(id);
    if (!review) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Review not found.' },
      });
    }

    if (review.hostId.toString() !== hostId.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Only the host of this listing can reply to this review.' },
      });
    }

    review.hostReply = {
      comment,
      repliedAt: new Date(),
    };

    await review.save();

    return res.status(200).json({
      success: true,
      data: { review },
    });
  } catch (err) {
    next(err);
  }
}
