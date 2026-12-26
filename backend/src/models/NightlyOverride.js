import mongoose from 'mongoose';

const nightlyOverrideSchema = new mongoose.Schema(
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
    price: {
      type: Number, // In integer cents
      min: 0,
    },
    isBlocked: {
      type: Boolean,
      default: false,
    },
    minStayNights: {
      type: Number,
      min: 1,
    },
  },
  {
    timestamps: true,
  }
);

// Compound unique index ensuring one override per listing per date
nightlyOverrideSchema.index({ listingId: 1, date: 1 }, { unique: true });

export const NightlyOverride = mongoose.model('NightlyOverride', nightlyOverrideSchema);
