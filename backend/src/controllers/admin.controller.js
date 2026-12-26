import { User } from '../models/User.js';
import { Listing } from '../models/Listing.js';
import { Booking } from '../models/Booking.js';
import { AuditLog } from '../models/AuditLog.js';

export async function getAdminMetrics(req, res, next) {
  try {
    const [userCount, listingCount, bookingCount, confirmedBookings] = await Promise.all([
      User.countDocuments(),
      Listing.countDocuments(),
      Booking.countDocuments(),
      Booking.find({ status: { $in: ['confirmed', 'completed'] } }).select('priceBreakdown'),
    ]);

    const grossVolume = confirmedBookings.reduce(
      (sum, b) => sum + (b.priceBreakdown?.totalPayable || 0),
      0
    );
    const platformRevenue = confirmedBookings.reduce(
      (sum, b) => sum + (b.priceBreakdown?.serviceFee || 0),
      0
    );

    return res.status(200).json({
      success: true,
      data: {
        metrics: {
          totalUsers: userCount,
          totalListings: listingCount,
          totalBookings: bookingCount,
          grossVolume,      // in cents
          platformRevenue,  // in cents
          systemStatus: 'healthy',
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminUsers(req, res, next) {
  try {
    const { role, search, page = 1, limit = 20 } = req.query;
    const query = {};
    if (role) query.role = role;
    if (search) {
      const regex = new RegExp(search, 'i');
      query.$or = [{ email: regex }, { firstName: regex }, { lastName: regex }];
    }

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(50, parseInt(limit, 10));

    const [users, total] = await Promise.all([
      User.find(query)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      User.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      data: { users, total, page: pageNum, totalPages: Math.ceil(total / limitNum) },
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminListings(req, res, next) {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = {};
    if (status) query.status = status;

    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(50, parseInt(limit, 10));

    const [listings, total] = await Promise.all([
      Listing.find(query)
        .populate('hostId', 'firstName lastName email')
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      Listing.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      data: { listings, total, page: pageNum, totalPages: Math.ceil(total / limitNum) },
    });
  } catch (err) {
    next(err);
  }
}

export async function moderateListing(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const listing = await Listing.findById(id);
    if (!listing) {
      return res.status(404).json({ success: false, error: { message: 'Listing not found.' } });
    }

    const oldStatus = listing.status;
    listing.status = status;
    await listing.save();

    await AuditLog.create({
      userId: req.user._id,
      action: 'MODERATE_LISTING',
      entityType: 'Listing',
      entityId: id,
      metadata: { oldStatus, newStatus: status },
    });

    return res.status(200).json({
      success: true,
      data: { listing },
    });
  } catch (err) {
    next(err);
  }
}
