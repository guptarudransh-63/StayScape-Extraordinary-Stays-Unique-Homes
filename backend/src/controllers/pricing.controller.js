import { Listing } from '../models/Listing.js';
import { calculateAuthoritativePrice } from '../services/pricing.service.js';

export async function getPriceQuote(req, res, next) {
  try {
    const { listingId, checkIn, checkOut, guestCount, couponCode } = req.body;

    const listing = await Listing.findById(listingId);
    if (!listing) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Listing not found.' },
      });
    }

    const priceBreakdown = await calculateAuthoritativePrice({
      listing,
      checkIn,
      checkOut,
      guestCount,
      couponCode,
    });

    return res.status(200).json({
      success: true,
      data: {
        priceBreakdown,
      },
    });
  } catch (err) {
    next(err);
  }
}
