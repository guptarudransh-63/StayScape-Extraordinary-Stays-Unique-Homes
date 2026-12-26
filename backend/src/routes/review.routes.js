import express from 'express';
import { z } from 'zod';
import { createReview, getListingReviews, replyToReview } from '../controllers/review.controller.js';
import { requireAuth, requireHost } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

const reviewSchema = {
  body: z.object({
    bookingId: z.string().min(1),
    rating: z.number().min(1).max(5),
    cleanliness: z.number().min(1).max(5),
    accuracy: z.number().min(1).max(5),
    communication: z.number().min(1).max(5),
    location: z.number().min(1).max(5),
    value: z.number().min(1).max(5),
    comment: z.string().min(5).max(2000),
  }),
};

const replySchema = {
  body: z.object({
    comment: z.string().min(2).max(2000),
  }),
};

router.get('/listing/:listingId', getListingReviews);
router.post('/', requireAuth, validate(reviewSchema), createReview);
router.post('/:id/reply', requireHost, validate(replySchema), replyToReview);

export default router;
