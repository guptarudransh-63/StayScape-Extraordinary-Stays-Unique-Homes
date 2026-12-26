import { InventoryNight } from '../models/InventoryNight.js';
import { NightlyOverride } from '../models/NightlyOverride.js';
import { Listing } from '../models/Listing.js';
import { releaseExpiredHolds } from '../services/booking.service.js';

export async function getListingAvailability(req, res, next) {
  try {
    const { listingId } = req.params;

    const listing = await Listing.findById(listingId).lean();
    if (!listing) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Listing not found.' },
      });
    }

    // Release any stale holds first
    await releaseExpiredHolds(listing._id);

    // Fetch active reservations & holds
    const inventoryNights = await InventoryNight.find({
      listingId: listing._id,
      $or: [
        { status: 'confirmed' },
        { status: 'held', holdExpiresAt: { $gt: new Date() } },
      ],
    }).lean();

    // Fetch host custom overrides and blocked dates
    const overrides = await NightlyOverride.find({
      listingId: listing._id,
    }).lean();

    const unavailableDatesSet = new Set();
    const priceOverrides = {};

    inventoryNights.forEach((n) => unavailableDatesSet.add(n.date));

    overrides.forEach((o) => {
      if (o.isBlocked) {
        unavailableDatesSet.add(o.date);
      }
      if (o.price !== undefined && o.price !== null) {
        priceOverrides[o.date] = o.price;
      }
    });

    return res.status(200).json({
      success: true,
      data: {
        listingId: listing._id,
        basePrice: listing.basePrice,
        weekendMultiplier: listing.weekendMultiplier || 1.0,
        minStayNights: listing.minStayNights || 1,
        maxStayNights: listing.maxStayNights || 365,
        unavailableDates: Array.from(unavailableDatesSet).sort(),
        priceOverrides,
      },
    });
  } catch (err) {
    next(err);
  }
}
