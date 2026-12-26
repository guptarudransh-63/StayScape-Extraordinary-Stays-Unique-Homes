import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { connectDB, disconnectDB } from '../../src/config/db.js';
import { User } from '../../src/models/User.js';
import { Listing } from '../../src/models/Listing.js';
import { Booking } from '../../src/models/Booking.js';
import { InventoryNight } from '../../src/models/InventoryNight.js';
import { NightlyOverride } from '../../src/models/NightlyOverride.js';

describe('Booking Workflow & Lifecycle Integration Test', () => {
  let app;
  let hostCookie;
  let guestCookie;
  let guestId;
  let listingId;
  let bookingId;

  beforeAll(async () => {
    await connectDB();
    await User.deleteMany({});
    await Listing.deleteMany({});
    await Booking.deleteMany({});
    await InventoryNight.deleteMany({});
    await NightlyOverride.deleteMany({});
    app = createApp();
  });

  afterAll(async () => {
    await disconnectDB();
  });

  it('1. Registers a host and creates a published listing', async () => {
    const hostRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: `host_${Date.now()}@example.com`,
        password: 'password123',
        firstName: 'Sarah',
        lastName: 'Jenkins',
        isHost: true,
      });

    expect(hostRes.status).toBe(201);
    hostCookie = hostRes.headers['set-cookie'];

    const listingRes = await request(app)
      .post('/api/v1/listings')
      .set('Cookie', hostCookie)
      .send({
        title: 'Boutique Coastal Villa with Infinity Pool',
        description: 'Spectacular modern villa with ocean views, private heated infinity pool, and luxury chef kitchen.',
        propertyType: 'Villa',
        category: 'Beachfront',
        address: {
          street: '100 Ocean Drive',
          city: 'Malibu',
          state: 'CA',
          country: 'United States',
          zipCode: '90265',
        },
        maxGuests: 6,
        bedrooms: 3,
        beds: 4,
        bathrooms: 3,
        basePrice: 45000, // $450/night
        cleaningFee: 15000, // $150
        minStayNights: 2,
        photos: [
          { url: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750', isCover: true },
        ],
      });

    expect(listingRes.status).toBe(201);
    listingId = listingRes.body.data.listing._id;

    // Publish listing
    const pubRes = await request(app)
      .post(`/api/v1/listings/${listingId}/publish`)
      .set('Cookie', hostCookie);

    expect(pubRes.status).toBe(200);
    expect(pubRes.body.data.listing.status).toBe('published');
  });

  it('2. Registers a guest and fetches a price quote', async () => {
    const guestRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: `guest_${Date.now()}@example.com`,
        password: 'password123',
        firstName: 'Alex',
        lastName: 'Rivera',
      });

    expect(guestRes.status).toBe(201);
    guestCookie = guestRes.headers['set-cookie'];
    guestId = guestRes.body.data.user._id;

    const quoteRes = await request(app)
      .post('/api/v1/pricing/quote')
      .send({
        listingId,
        checkIn: '2026-09-10',
        checkOut: '2026-09-14', // 4 nights
        guestCount: { adults: 2 },
      });

    expect(quoteRes.status).toBe(200);
    expect(quoteRes.body.data.priceBreakdown.totalNights).toBe(4);
    expect(quoteRes.body.data.priceBreakdown.totalPayable).toBeGreaterThan(0);
  });

  it('3. Creates an atomic temporary booking hold', async () => {
    const holdRes = await request(app)
      .post('/api/v1/bookings/holds')
      .set('Cookie', guestCookie)
      .send({
        listingId,
        checkIn: '2026-09-10',
        checkOut: '2026-09-14',
        guestCount: { adults: 2 },
      });

    expect(holdRes.status).toBe(201);
    expect(holdRes.body.data.booking.status).toBe('pending_payment');
    bookingId = holdRes.body.data.booking._id;
  });

  it('4. Rejects a conflicting hold attempt on overlapping dates', async () => {
    // Attempting September 12 to 16 (overlaps Sept 10 - 14)
    const conflictRes = await request(app)
      .post('/api/v1/bookings/holds')
      .set('Cookie', guestCookie)
      .send({
        listingId,
        checkIn: '2026-09-12',
        checkOut: '2026-09-16',
      });

    expect(conflictRes.status).toBe(409);
    expect(conflictRes.body.success).toBe(false);
  });

  it('5. Allows adjacent reservation (check-in on checkout date)', async () => {
    // Check-in on Sept 14 (when previous guest checks out)
    const adjacentRes = await request(app)
      .post('/api/v1/bookings/holds')
      .set('Cookie', guestCookie)
      .send({
        listingId,
        checkIn: '2026-09-14',
        checkOut: '2026-09-17',
      });

    expect(adjacentRes.status).toBe(201);
  });

  it('6. Confirms booking via payment simulation/webhook', async () => {
    const payRes = await request(app)
      .post('/api/v1/payments/simulate-success')
      .set('Cookie', guestCookie)
      .send({
        bookingId,
      });

    expect(payRes.status).toBe(200);
    expect(payRes.body.data.status).toBe('confirmed');

    // Verify booking is confirmed in trips
    const tripRes = await request(app)
      .get(`/api/v1/bookings/${bookingId}`)
      .set('Cookie', guestCookie);

    expect(tripRes.status).toBe(200);
    expect(tripRes.body.data.booking.status).toBe('confirmed');
    expect(tripRes.body.data.booking.paymentStatus).toBe('succeeded');
  });

  it('7. Host views confirmed reservation in their dashboard', async () => {
    const resRes = await request(app)
      .get('/api/v1/host/reservations')
      .set('Cookie', hostCookie);

    expect(resRes.status).toBe(200);
    const found = resRes.body.data.reservations.find((r) => r._id === bookingId);
    expect(found).toBeDefined();
    expect(found.status).toBe('confirmed');
  });
});
