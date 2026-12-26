import express from 'express';
import { z } from 'zod';
import {
  createHold,
  getMyTrips,
  getBookingById,
  getRefundQuote,
  cancelBookingHandler,
} from '../controllers/booking.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

const holdSchema = {
  body: z.object({
    listingId: z.string().min(1),
    checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    guestCount: z
      .object({
        adults: z.number().int().min(1).default(1),
        children: z.number().int().min(0).default(0),
        infants: z.number().int().min(0).default(0),
        pets: z.number().int().min(0).default(0),
      })
      .optional(),
    couponCode: z.string().optional().nullable(),
    idempotencyKey: z.string().optional().nullable(),
  }),
};

router.post('/holds', requireAuth, validate(holdSchema), createHold);
router.get('/my-trips', requireAuth, getMyTrips);
router.get('/:id', requireAuth, getBookingById);
router.get('/:id/refund-quote', requireAuth, getRefundQuote);
router.post('/:id/cancel', requireAuth, cancelBookingHandler);

export default router;
