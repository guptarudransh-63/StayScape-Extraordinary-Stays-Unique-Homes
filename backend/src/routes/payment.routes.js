import express from 'express';
import { z } from 'zod';
import { createIntent, simulatePaymentSuccess, handleStripeWebhook } from '../controllers/payment.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

const createIntentSchema = {
  body: z.object({
    bookingId: z.string().min(1),
  }),
};

router.post('/create-intent', requireAuth, validate(createIntentSchema), createIntent);
router.post('/simulate-success', requireAuth, simulatePaymentSuccess);
router.post('/webhook', handleStripeWebhook);

export default router;
