import { Listing } from '../models/Listing.js';
import { InventoryNight } from '../models/InventoryNight.js';
import { NightlyOverride } from '../models/NightlyOverride.js';
import { LISTING_STATUS } from '../constants/index.js';
import { getNightStrings } from '../utils/date.js';

function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]+/g, '')
    .replace(/--+/g, '-')
    .substring(0, 80);
}

export async function getListings(req, res, next) {
  try {
    const {
      destination,
      checkIn,
      checkOut,
      guests,
      adults,
      children,
      minPrice,
      maxPrice,
      propertyType,
      category,
      amenities,
      bedrooms,
      beds,
      bathrooms,
      sort = 'recommended',
      page = 1,
      limit = 20,
    } = req.query;

    const query = { status: LISTING_STATUS.PUBLISHED };

    // Destination search (matches city, state, country, or title)
    if (destination && destination.trim()) {
      const destRegex = new RegExp(destination.trim(), 'i');
      query.$or = [
        { 'address.city': destRegex },
        { 'address.state': destRegex },
        { 'address.country': destRegex },
        { title: destRegex },
      ];
    }

    // Guest capacity
    const totalGuests = parseInt(guests, 10) || (parseInt(adults, 10) || 0) + (parseInt(children, 10) || 0);
    if (totalGuests > 0) {
      query.maxGuests = { $gte: totalGuests };
    }

    // Price range (in cents)
    if (minPrice || maxPrice) {
      query.basePrice = {};
      if (minPrice) query.basePrice.$gte = parseInt(minPrice, 10);
      if (maxPrice) query.basePrice.$lte = parseInt(maxPrice, 10);
    }

    // Category & property type
    if (category && category !== 'All') {
      query.category = category;
    }
    if (propertyType) {
      query.propertyType = propertyType;
    }

    // Rooms & beds
    if (bedrooms) query.bedrooms = { $gte: parseInt(bedrooms, 10) };
    if (beds) query.beds = { $gte: parseInt(beds, 10) };
    if (bathrooms) query.bathrooms = { $gte: parseFloat(bathrooms) };

    // Amenities
    if (amenities) {
      const amenityArray = Array.isArray(amenities) ? amenities : amenities.split(',').map((a) => a.trim());
      if (amenityArray.length > 0) {
        query.amenities = { $all: amenityArray };
      }
    }

    // Date Availability Filtering:
    // If checkIn and checkOut are provided, exclude listings with conflicting reservations or blocks
    if (checkIn && checkOut) {
      try {
        const nightStrings = getNightStrings(checkIn, checkOut);
        if (nightStrings.length > 0) {
          // Find listings that have confirmed/held inventory on these dates
          const unavailableNights = await InventoryNight.find({
            date: { $in: nightStrings },
            $or: [
              { status: 'confirmed' },
              { status: 'held', holdExpiresAt: { $gt: new Date() } },
            ],
          }).select('listingId');

          // Find listings that have host-blocked dates on these dates
          const blockedNights = await NightlyOverride.find({
            date: { $in: nightStrings },
            isBlocked: true,
          }).select('listingId');

          const excludedListingIds = [
            ...unavailableNights.map((n) => n.listingId.toString()),
            ...blockedNights.map((b) => b.listingId.toString()),
          ];

          if (excludedListingIds.length > 0) {
            query._id = { $nin: [...new Set(excludedListingIds)] };
          }
        }
      } catch (err) {
        console.warn('[ListingSearch] Date filter parsing warning:', err.message);
      }
    }

    // Sorting
    let sortObj = { createdAt: -1 };
    if (sort === 'price_asc') sortObj = { basePrice: 1 };
    else if (sort === 'price_desc') sortObj = { basePrice: -1 };
    else if (sort === 'rating_desc') sortObj = { 'ratingSummary.average': -1, 'ratingSummary.count': -1 };
    else if (sort === 'newest') sortObj = { createdAt: -1 };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [listings, totalCount] = await Promise.all([
      Listing.find(query)
        .sort(sortObj)
        .skip(skip)
        .limit(limitNum)
        .populate('hostId', 'firstName lastName avatarUrl email')
        .lean(),
      Listing.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      data: {
        listings,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: totalCount,
          totalPages: Math.ceil(totalCount / limitNum),
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getListingById(req, res, next) {
  try {
    const { id } = req.params;
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(id);
    const filter = isObjectId ? { _id: id } : { slug: id };

    const listing = await Listing.findOne(filter)
      .populate('hostId', 'firstName lastName avatarUrl bio createdAt isHost')
      .lean();

    if (!listing) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Listing not found.' },
      });
    }

    return res.status(200).json({
      success: true,
      data: { listing },
    });
  } catch (err) {
    next(err);
  }
}

export async function createListing(req, res, next) {
  try {
    const hostId = req.user._id;
    const listingData = req.body;

    const baseSlug = slugify(listingData.title);
    const uniqueSlug = `${baseSlug}-${Date.now().toString().slice(-6)}`;

    const listing = new Listing({
      ...listingData,
      slug: uniqueSlug,
      hostId,
      status: listingData.status || LISTING_STATUS.DRAFT,
    });

    await listing.save();

    return res.status(201).json({
      success: true,
      data: { listing },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateListing(req, res, next) {
  try {
    const { id } = req.params;
    const listing = await Listing.findById(id);

    if (!listing) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Listing not found.' },
      });
    }

    // Verify ownership
    if (listing.hostId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'You are not authorized to edit this listing.' },
      });
    }

    Object.assign(listing, req.body);
    await listing.save();

    return res.status(200).json({
      success: true,
      data: { listing },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteListing(req, res, next) {
  try {
    const { id } = req.params;
    const listing = await Listing.findById(id);

    if (!listing) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Listing not found.' },
      });
    }

    if (listing.hostId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'You are not authorized to delete this listing.' },
      });
    }

    listing.status = LISTING_STATUS.ARCHIVED;
    await listing.save();

    return res.status(200).json({
      success: true,
      data: { message: 'Listing archived successfully.' },
    });
  } catch (err) {
    next(err);
  }
}

export async function publishListing(req, res, next) {
  try {
    const { id } = req.params;
    const listing = await Listing.findById(id);

    if (!listing) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Listing not found.' },
      });
    }

    if (listing.hostId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Unauthorized to publish this listing.' },
      });
    }

    if (!listing.photos || listing.photos.length === 0) {
      return res.status(400).json({
        success: false,
        error: { code: 'NO_PHOTOS', message: 'Please add at least one photo before publishing.' },
      });
    }

    listing.status = LISTING_STATUS.PUBLISHED;
    await listing.save();

    return res.status(200).json({
      success: true,
      data: { listing },
    });
  } catch (err) {
    next(err);
  }
}

export async function unpublishListing(req, res, next) {
  try {
    const { id } = req.params;
    const listing = await Listing.findById(id);

    if (!listing) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Listing not found.' },
      });
    }

    if (listing.hostId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Unauthorized to unpublish this listing.' },
      });
    }

    listing.status = LISTING_STATUS.DRAFT;
    await listing.save();

    return res.status(200).json({
      success: true,
      data: { listing },
    });
  } catch (err) {
    next(err);
  }
}
