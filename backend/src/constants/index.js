export const USER_ROLES = {
  GUEST: 'guest',
  HOST: 'host',
  ADMIN: 'admin',
};

export const LISTING_STATUS = {
  DRAFT: 'draft',
  PUBLISHED: 'published',
  ARCHIVED: 'archived',
};

export const CANCELLATION_POLICIES = {
  FLEXIBLE: 'flexible',   // Full refund 1 day (24h) prior to check-in
  MODERATE: 'moderate',   // Full refund 5 days prior to check-in
  STRICT: 'strict',       // 50% refund up to 7 days prior to check-in, 0% after
};

export const BOOKING_STATUS = {
  PENDING_PAYMENT: 'pending_payment',
  PAYMENT_PROCESSING: 'payment_processing',
  CONFIRMED: 'confirmed',
  CANCELLED: 'cancelled',
  EXPIRED: 'expired',
  COMPLETED: 'completed',
  REFUND_PENDING: 'refund_pending',
  PARTIALLY_REFUNDED: 'partially_refunded',
  REFUNDED: 'refunded',
};

export const PAYMENT_STATUS = {
  UNPAID: 'unpaid',
  PENDING: 'pending',
  SUCCEEDED: 'succeeded',
  FAILED: 'failed',
  REFUNDED: 'refunded',
  PARTIALLY_REFUNDED: 'partially_refunded',
};

export const INVENTORY_STATUS = {
  HELD: 'held',
  CONFIRMED: 'confirmed',
};

export const PROPERTY_TYPES = [
  'House',
  'Apartment',
  'Villa',
  'Cabin',
  'Cottage',
  'Chalet',
  'Loft',
  'Mansion',
  'Bungalow',
  'Tiny Home',
];

export const LISTING_CATEGORIES = [
  'Iconic cities',
  'Cabins',
  'Beachfront',
  'Countryside',
  'Luxury',
  'Lakefront',
  'Mansions',
  'Trending',
  'Mountains',
  'Design',
];

export const AMENITIES_LIST = [
  'Wifi',
  'Kitchen',
  'Free parking',
  'Pool',
  'Hot tub',
  'Air conditioning',
  'Dedicated workspace',
  'Washer',
  'Dryer',
  'EV charger',
  'BBQ grill',
  'Patio or balcony',
  'Indoor fireplace',
  'Smoke alarm',
  'Carbon monoxide alarm',
  'First aid kit',
  'Self check-in',
  'Pet friendly',
  'TV',
  'Ocean view',
  'Mountain view',
];

export const HOLD_EXPIRATION_MINUTES = 15;
export const PLATFORM_SERVICE_FEE_PERCENT = 0.12; // 12%
export const OCCUPANCY_TAX_PERCENT = 0.08;         // 8%
export const WEEKLY_DISCOUNT_PERCENT = 0.10;       // 10% for 7+ nights
export const MONTHLY_DISCOUNT_PERCENT = 0.20;      // 20% for 28+ nights
