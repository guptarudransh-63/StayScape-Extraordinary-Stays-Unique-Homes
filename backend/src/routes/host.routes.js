import express from 'express';
import { z } from 'zod';
import {
  getHostDashboard,
  getHostListings,
  getHostReservations,
  setCalendarBlock,
  setPriceOverride,
} from '../controllers/host.controller.js';
import { requireHost } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

const blockSchema = {
  body: z.object({
    listingId: z.string().min(1),
    dates: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).min(1),
    isBlocked: z.boolean(),
  }),
};

const priceOverrideSchema = {
  body: z.object({
    listingId: z.string().min(1),
    dates: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).min(1),
    price: z.number().int().min(1000), // in cents
  }),
};

router.get('/dashboard', requireHost, getHostDashboard);
router.get('/listings', requireHost, getHostListings);
router.get('/reservations', requireHost, getHostReservations);
router.post('/calendar/block-dates', requireHost, validate(blockSchema), setCalendarBlock);
router.post('/calendar/price-override', requireHost, validate(priceOverrideSchema), setPriceOverride);

export default router;
