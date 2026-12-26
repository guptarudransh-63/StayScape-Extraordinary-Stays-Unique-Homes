import express from 'express';
import { z } from 'zod';
import {
  getListings,
  getListingById,
  createListing,
  updateListing,
  deleteListing,
  publishListing,
  unpublishListing,
} from '../controllers/listing.controller.js';
import { requireAuth, requireHost } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { PROPERTY_TYPES, LISTING_CATEGORIES, CANCELLATION_POLICIES } from '../constants/index.js';

const router = express.Router();

const createListingSchema = {
  body: z.object({
    title: z.string().min(5).max(120),
    description: z.string().min(20).max(5000),
    propertyType: z.enum(PROPERTY_TYPES),
    category: z.enum(LISTING_CATEGORIES),
    address: z.object({
      street: z.string().min(1),
      apt: z.string().optional(),
      city: z.string().min(1),
      state: z.string().optional(),
      country: z.string().min(1),
      zipCode: z.string().optional(),
      coordinates: z
        .object({
          lat: z.number().optional(),
          lng: z.number().optional(),
        })
        .optional(),
    }),
    maxGuests: z.number().int().min(1).max(50),
    bedrooms: z.number().int().min(0),
    beds: z.number().int().min(1),
    bathrooms: z.number().min(0.5),
    amenities: z.array(z.string()).optional(),
    houseRules: z.array(z.string()).optional(),
    minStayNights: z.number().int().min(1).optional(),
    maxStayNights: z.number().int().min(1).optional(),
    basePrice: z.number().int().min(1000), // in cents ($10 min)
    cleaningFee: z.number().int().min(0).optional(),
    weekendMultiplier: z.number().min(1.0).max(3.0).optional(),
    cancellationPolicy: z.enum(Object.values(CANCELLATION_POLICIES)).optional(),
    photos: z
      .array(
        z.object({
          url: z.string().url(),
          caption: z.string().optional(),
          isCover: z.boolean().optional(),
          order: z.number().optional(),
        })
      )
      .optional(),
  }),
};

router.get('/', getListings);
router.get('/:id', getListingById);
router.post('/', requireHost, validate(createListingSchema), createListing);
router.put('/:id', requireHost, updateListing);
router.delete('/:id', requireHost, deleteListing);
router.post('/:id/publish', requireHost, publishListing);
router.post('/:id/unpublish', requireHost, unpublishListing);

export default router;
