import express from 'express';
import { z } from 'zod';
import { getWishlists, toggleWishlist } from '../controllers/wishlist.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = express.Router();

const toggleSchema = {
  body: z.object({
    listingId: z.string().min(1),
  }),
};

router.get('/', requireAuth, getWishlists);
router.post('/toggle', requireAuth, validate(toggleSchema), toggleWishlist);

export default router;
