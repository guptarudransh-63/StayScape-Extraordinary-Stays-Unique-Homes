import mongoose from 'mongoose';

const wishlistSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      default: 'My Wishlist',
      trim: true,
      maxlength: 50,
    },
    listingIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Listing',
      },
    ],
  },
  {
    timestamps: true,
  }
);

wishlistSchema.index({ userId: 1, name: 1 }, { unique: true });

export const Wishlist = mongoose.model('Wishlist', wishlistSchema);
