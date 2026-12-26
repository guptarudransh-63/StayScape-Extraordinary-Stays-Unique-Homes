import express from 'express';
import { z } from 'zod';
import { getPriceQuote } from '../controllers/pricing.controller.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

const quoteSchema = {
  body: z.object({
    listingId: z.string().min(1),
    checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format must be YYYY-MM-DD'),
    checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format must be YYYY-MM-DD'),
    guestCount: z
      .object({
        adults: z.number().int().min(1).optional(),
        children: z.number().int().min(0).optional(),
        infants: z.number().int().min(0).optional(),
        pets: z.number().int().min(0).optional(),
      })
      .optional(),
    couponCode: z.string().optional().nullable(),
  }),
};

router.post('/quote', validate(quoteSchema), getPriceQuote);

export default router;
