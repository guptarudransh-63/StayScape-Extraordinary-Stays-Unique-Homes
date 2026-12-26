import { Listing } from '../models/Listing.js';
import { Booking } from '../models/Booking.js';
import { NightlyOverride } from '../models/NightlyOverride.js';
import { InventoryNight } from '../models/InventoryNight.js';
import { BOOKING_STATUS } from '../constants/index.js';

export async function getHostDashboard(req, res, next) {
  try {
    const hostId = req.user._id;

    // 1. Host listings
    const listings = await Listing.find({ hostId, status: { $ne: 'archived' } }).lean();
    const listingIds = listings.map((l) => l._id);

    // 2. Host bookings
    const bookings = await Booking.find({
      listingId: { $in: listingIds },
    })
      .populate('listingId', 'title photos address basePrice')
      .populate('guestId', 'firstName lastName avatarUrl email')
      .sort({ createdAt: -1 })
      .lean();

    // 3. Compute analytics
    const confirmedBookings = bookings.filter(
      (b) => b.status === BOOKING_STATUS.CONFIRMED || b.status === BOOKING_STATUS.COMPLETED
    );

    const totalEarnings = confirmedBookings.reduce(
      (sum, b) => sum + (b.priceBreakdown.totalPayable - b.priceBreakdown.serviceFee),
      0
    );

    const totalNightsBooked = confirmedBookings.reduce((sum, b) => sum + b.totalNights, 0);
    const averageNightlyRate = totalNightsBooked > 0
      ? Math.round(totalEarnings / totalNightsBooked)
      : (listings.length > 0 ? listings[0].basePrice : 0);

    // Occupancy estimation (last 30 days)
    const thirtyDaysCapacity = Math.max(1, listings.length * 30);
    const occupancyRate = Math.min(100, Math.round((totalNightsBooked / thirtyDaysCapacity) * 100));

    // Monthly earnings breakdown for charts (last 6 months)
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const now = new Date();
    const monthlyData = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mName = monthNames[d.getMonth()];
      const year = d.getFullYear();

      const monthBookings = confirmedBookings.filter((b) => {
        const bDate = new Date(b.createdAt);
        return bDate.getMonth() === d.getMonth() && bDate.getFullYear() === year;
      });

      const monthRevenue = monthBookings.reduce(
        (sum, b) => sum + (b.priceBreakdown.totalPayable - b.priceBreakdown.serviceFee),
        0
      );

      monthlyData.push({
        month: `${mName} ${year}`,
        earnings: Math.round(monthRevenue / 100), // In dollars for chart
        bookings: monthBookings.length,
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        stats: {
          totalEarnings, // cents
          totalBookings: confirmedBookings.length,
          activeListingsCount: listings.filter((l) => l.status === 'published').length,
          occupancyRate,
          averageNightlyRate,
        },
        monthlyEarnings: monthlyData,
        recentReservations: bookings.slice(0, 5),
        listingsCount: listings.length,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getHostListings(req, res, next) {
  try {
    const hostId = req.user._id;
    const listings = await Listing.find({ hostId })
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      data: { listings },
    });
  } catch (err) {
    next(err);
  }
}

export async function getHostReservations(req, res, next) {
  try {
    const hostId = req.user._id;
    const { status, listingId } = req.query;

    const query = { hostId };
    if (status) query.status = status;
    if (listingId) query.listingId = listingId;

    const reservations = await Booking.find(query)
      .populate('listingId')
      .populate('guestId', 'firstName lastName avatarUrl email phone')
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      data: { reservations },
    });
  } catch (err) {
    next(err);
  }
}

export async function setCalendarBlock(req, res, next) {
  try {
    const hostId = req.user._id;
    const { listingId, dates, isBlocked } = req.body;

    const listing = await Listing.findById(listingId);
    if (!listing || (listing.hostId.toString() !== hostId.toString() && req.user.role !== 'admin')) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Unauthorized.' },
      });
    }

    const operations = dates.map((date) => ({
      updateOne: {
        filter: { listingId: listing._id, date },
        update: { $set: { isBlocked: Boolean(isBlocked) } },
        upsert: true,
      },
    }));

    await NightlyOverride.bulkWrite(operations);

    return res.status(200).json({
      success: true,
      data: { message: `Dates ${isBlocked ? 'blocked' : 'unblocked'} successfully.` },
    });
  } catch (err) {
    next(err);
  }
}

export async function setPriceOverride(req, res, next) {
  try {
    const hostId = req.user._id;
    const { listingId, dates, price } = req.body; // price in cents

    const listing = await Listing.findById(listingId);
    if (!listing || (listing.hostId.toString() !== hostId.toString() && req.user.role !== 'admin')) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Unauthorized.' },
      });
    }

    const operations = dates.map((date) => ({
      updateOne: {
        filter: { listingId: listing._id, date },
        update: { $set: { price } },
        upsert: true,
      },
    }));

    await NightlyOverride.bulkWrite(operations);

    return res.status(200).json({
      success: true,
      data: { message: 'Custom prices updated successfully.' },
    });
  } catch (err) {
    next(err);
  }
}
