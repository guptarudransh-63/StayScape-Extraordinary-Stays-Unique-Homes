import mongoose from 'mongoose';
import { INVENTORY_STATUS } from '../constants/index.js';

const inventoryNightSchema = new mongoose.Schema(
  {
    listingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
      required: true,
      index: true,
    },
    date: {
      type: String, // 'YYYY-MM-DD'
      required: true,
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: Object.values(INVENTORY_STATUS),
      required: true,
      index: true,
    },
    holdExpiresAt: {
      type: Date,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Unique compound constraint: A single listing cannot have duplicate inventory for the same night!
inventoryNightSchema.index({ listingId: 1, date: 1 }, { unique: true });

export const InventoryNight = mongoose.model('InventoryNight', inventoryNightSchema);
