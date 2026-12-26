import express from 'express';
import { z } from 'zod';
import {
  getAdminMetrics,
  getAdminUsers,
  getAdminListings,
  moderateListing,
} from '../controllers/admin.controller.js';
import { requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { LISTING_STATUS } from '../constants/index.js';

const router = express.Router();

const moderateSchema = {
  body: z.object({
    status: z.enum(Object.values(LISTING_STATUS)),
  }),
};

router.get('/metrics', requireAdmin, getAdminMetrics);
router.get('/users', requireAdmin, getAdminUsers);
router.get('/listings', requireAdmin, getAdminListings);
router.post('/listings/:id/moderate', requireAdmin, validate(moderateSchema), moderateListing);

export default router;
