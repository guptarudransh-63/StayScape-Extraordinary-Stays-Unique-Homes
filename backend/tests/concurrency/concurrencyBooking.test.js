import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { connectDB, disconnectDB } from '../../src/config/db.js';
import { User } from '../../src/models/User.js';
import { Listing } from '../../src/models/Listing.js';
import { Booking } from '../../src/models/Booking.js';
import { InventoryNight } from '../../src/models/InventoryNight.js';
import { NightlyOverride } from '../../src/models/NightlyOverride.js';

describe('Booking Concurrency & Race Condition Prevention', () => {
  let app;
  let listingId;
  const guestTokens = [];

  beforeAll(async () => {
    await connectDB();
    await User.deleteMany({});
    await Listing.deleteMany({});
    await Booking.deleteMany({});
    await InventoryNight.deleteMany({});
    await NightlyOverride.deleteMany({});
    app = createApp();

    // 1. Create a host and a published listing
    const hostRes = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: `race_host_${Date.now()}@example.com`,
        password: 'password123',
        firstName: 'Host',
        lastName: 'Concurrency',
        isHost: true,
      });

    const hostCookie = hostRes.headers['set-cookie'];

    const listingRes = await request(app)
      .post('/api/v1/listings')
      .set('Cookie', hostCookie)
      .send({
        title: 'Concurrency Test Chalet',
        description: 'Cozy modern chalet in the mountains built to test parallel reservation safety.',
        propertyType: 'Chalet',
        category: 'Mountains',
        address: {
          street: '1 Alpine Way',
          city: 'Aspen',
          country: 'United States',
        },
        maxGuests: 4,
        bedrooms: 2,
        beds: 2,
        bathrooms: 2,
        basePrice: 30000,
        photos: [{ url: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb', isCover: true }],
      });

    listingId = listingRes.body.data.listing._id;

    await request(app)
      .post(`/api/v1/listings/${listingId}/publish`)
      .set('Cookie', hostCookie);

    // 2. Register 10 distinct guests
    for (let i = 0; i < 10; i++) {
      const gRes = await request(app)
        .post('/api/v1/auth/register')
        .send({
          email: `race_guest_${i}_${Date.now()}@example.com`,
          password: 'password123',
          firstName: `Guest${i}`,
          lastName: 'Tester',
        });
      guestTokens.push(gRes.headers['set-cookie']);
    }
  });

  afterAll(async () => {
    await disconnectDB();
  });

  it('handles 10 simultaneous overlapping booking requests atomically - exactly 1 succeeds', async () => {
    const checkIn = '2026-10-01';
    const checkOut = '2026-10-05';

    // Launch 10 simultaneous requests to hold the exact same dates
    const promises = guestTokens.map((cookie) =>
      request(app)
        .post('/api/v1/bookings/holds')
        .set('Cookie', cookie)
        .send({
          listingId,
          checkIn,
          checkOut,
          guestCount: { adults: 2 },
        })
    );

    const responses = await Promise.all(promises);

    const successful = responses.filter((r) => r.status === 201);
    const conflicts = responses.filter((r) => r.status === 409);

    // EXACTLY 1 request must succeed, and all 9 must receive 409 Conflict
    expect(successful.length).toBe(1);
    expect(conflicts.length).toBe(9);
    expect(successful[0].body.data.booking.status).toBe('pending_payment');
  });
});
