import mongoose from 'mongoose';
import { LISTING_STATUS, CANCELLATION_POLICIES, PROPERTY_TYPES, LISTING_CATEGORIES } from '../constants/index.js';

const photoSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: true,
    },
    caption: {
      type: String,
      default: '',
    },
    isCover: {
      type: Boolean,
      default: false,
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  { _id: true }
);

const listingSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      required: true,
      maxlength: 5000,
    },
    propertyType: {
      type: String,
      enum: PROPERTY_TYPES,
      required: true,
    },
    category: {
      type: String,
      enum: LISTING_CATEGORIES,
      required: true,
      index: true,
    },
    address: {
      street: { type: String, required: true },
      apt: { type: String, default: '' },
      city: { type: String, required: true, index: true },
      state: { type: String, default: '' },
      country: { type: String, required: true, index: true },
      zipCode: { type: String, default: '' },
      coordinates: {
        lat: { type: Number, default: 0 },
        lng: { type: Number, default: 0 },
      },
    },
    maxGuests: {
      type: Number,
      required: true,
      min: 1,
      max: 50,
      index: true,
    },
    bedrooms: {
      type: Number,
      required: true,
      min: 0,
      default: 1,
    },
    beds: {
      type: Number,
      required: true,
      min: 1,
      default: 1,
    },
    bathrooms: {
      type: Number,
      required: true,
      min: 0.5,
      default: 1,
    },
    amenities: [
      {
        type: String,
      },
    ],
    houseRules: [
      {
        type: String,
      },
    ],
    checkInTime: {
      type: String,
      default: '15:00',
    },
    checkOutTime: {
      type: String,
      default: '11:00',
    },
    minStayNights: {
      type: Number,
      default: 1,
      min: 1,
    },
    maxStayNights: {
      type: Number,
      default: 365,
      min: 1,
    },
    basePrice: {
      type: Number, // In integer cents (e.g. $150.00 = 15000)
      required: true,
      min: 1000,
      index: true,
    },
    cleaningFee: {
      type: Number, // In integer cents
      default: 0,
      min: 0,
    },
    weekendMultiplier: {
      type: Number,
      default: 1.0,
      min: 1.0,
      max: 3.0,
    },
    cancellationPolicy: {
      type: String,
      enum: Object.values(CANCELLATION_POLICIES),
      default: CANCELLATION_POLICIES.FLEXIBLE,
    },
    status: {
      type: String,
      enum: Object.values(LISTING_STATUS),
      default: LISTING_STATUS.DRAFT,
      index: true,
    },
    photos: [photoSchema],
    hostId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    ratingSummary: {
      average: { type: Number, default: 0, min: 0, max: 5 },
      count: { type: Number, default: 0, min: 0 },
      cleanliness: { type: Number, default: 0 },
      accuracy: { type: Number, default: 0 },
      communication: { type: Number, default: 0 },
      location: { type: Number, default: 0 },
      value: { type: Number, default: 0 },
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Text index for search across title, description, city, and country
listingSchema.index({
  title: 'text',
  description: 'text',
  'address.city': 'text',
  'address.country': 'text',
});

export const Listing = mongoose.model('Listing', listingSchema);
