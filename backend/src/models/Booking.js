import mongoose from 'mongoose';
import { BOOKING_STATUS, PAYMENT_STATUS, CANCELLATION_POLICIES } from '../constants/index.js';

const nightlyRateSchema = new mongoose.Schema(
  {
    date: { type: String, required: true },
    price: { type: Number, required: true }, // cents
  },
  { _id: false }
);

const priceBreakdownSchema = new mongoose.Schema(
  {
    nights: [nightlyRateSchema],
    totalNights: { type: Number, required: true },
    baseSubtotal: { type: Number, required: true }, // cents
    cleaningFee: { type: Number, default: 0 },
    serviceFee: { type: Number, default: 0 },
    taxes: { type: Number, default: 0 },
    discountTotal: { type: Number, default: 0 },
    totalPayable: { type: Number, required: true }, // cents
    currency: { type: String, default: 'USD' },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      index: true,
    },
    guestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    hostId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    listingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
      required: true,
      index: true,
    },
    checkIn: {
      type: String, // 'YYYY-MM-DD'
      required: true,
      index: true,
    },
    checkOut: {
      type: String, // 'YYYY-MM-DD'
      required: true,
      index: true,
    },
    totalNights: {
      type: Number,
      required: true,
      min: 1,
    },
    guestCount: {
      adults: { type: Number, default: 1, min: 1 },
      children: { type: Number, default: 0, min: 0 },
      infants: { type: Number, default: 0, min: 0 },
      pets: { type: Number, default: 0, min: 0 },
    },
    priceBreakdown: {
      type: priceBreakdownSchema,
      required: true,
    },
    cancellationPolicySnapshot: {
      type: String,
      enum: Object.values(CANCELLATION_POLICIES),
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(BOOKING_STATUS),
      default: BOOKING_STATUS.PENDING_PAYMENT,
      index: true,
    },
    holdExpiresAt: {
      type: Date,
      index: true,
    },
    paymentIntentId: {
      type: String,
      default: '',
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: Object.values(PAYMENT_STATUS),
      default: PAYMENT_STATUS.UNPAID,
      index: true,
    },
    idempotencyKey: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },
    cancellationDetails: {
      cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      cancelledAt: { type: Date },
      refundAmount: { type: Number, default: 0 }, // cents
      reason: { type: String, default: '' },
    },
    reviewSubmitted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Compound index for host reservation timelines and guest trip histories
bookingSchema.index({ hostId: 1, status: 1 });
bookingSchema.index({ guestId: 1, status: 1 });
bookingSchema.index({ listingId: 1, checkIn: 1, checkOut: 1 });

export const Booking = mongoose.model('Booking', bookingSchema);
