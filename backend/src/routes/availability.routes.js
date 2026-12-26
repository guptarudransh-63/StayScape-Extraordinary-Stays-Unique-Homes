import express from 'express';
import { getListingAvailability } from '../controllers/availability.controller.js';

const router = express.Router();

router.get('/:listingId', getListingAvailability);

export default router;
