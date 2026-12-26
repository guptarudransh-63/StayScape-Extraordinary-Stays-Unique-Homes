import { connectDB, disconnectDB } from '../src/config/db.js';
import { User } from '../src/models/User.js';
import { Listing } from '../src/models/Listing.js';
import { Booking } from '../src/models/Booking.js';
import { InventoryNight } from '../src/models/InventoryNight.js';
import { Review } from '../src/models/Review.js';
import { Wishlist } from '../src/models/Wishlist.js';
import { Conversation } from '../src/models/Conversation.js';
import { Message } from '../src/models/Message.js';
import { USER_ROLES, LISTING_STATUS, CANCELLATION_POLICIES } from '../src/constants/index.js';

async function seed() {
  console.log('[Seed] Connecting to database...');
  await connectDB();

  console.log('[Seed] Clearing existing collections...');
  await User.deleteMany({});
  await Listing.deleteMany({});
  await Booking.deleteMany({});
  await InventoryNight.deleteMany({});
  await Review.deleteMany({});
  await Wishlist.deleteMany({});
  await Conversation.deleteMany({});
  await Message.deleteMany({});

  console.log('[Seed] Creating demo users...');
  const commonPassword = await User.hashPassword('password123');

  const admin = await User.create({
    email: 'admin@stayscape.com',
    passwordHash: commonPassword,
    firstName: 'Antigravity',
    lastName: 'Admin',
    role: USER_ROLES.ADMIN,
    isHost: true,
    isEmailVerified: true,
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    bio: 'Platform administrator for StayScape.',
  });

  const hostSarah = await User.create({
    email: 'sarah@stayscape.com',
    passwordHash: commonPassword,
    firstName: 'Sarah',
    lastName: 'Vance',
    role: USER_ROLES.HOST,
    isHost: true,
    isEmailVerified: true,
    phone: '+1 (555) 234-5678',
    avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80',
    bio: 'Superhost for 6 years. Architect and travel enthusiast passionate about thoughtful, sunlit spaces.',
  });

  const hostMarcus = await User.create({
    email: 'marcus@stayscape.com',
    passwordHash: commonPassword,
    firstName: 'Marcus',
    lastName: 'Sterling',
    role: USER_ROLES.HOST,
    isHost: true,
    isEmailVerified: true,
    phone: '+1 (555) 876-5432',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
    bio: 'Alpine guide and boutique cabin curator. Dedicated to authentic, high-altitude mountain getaways.',
  });

  const guestElena = await User.create({
    email: 'guest@stayscape.com',
    passwordHash: commonPassword,
    firstName: 'Elena',
    lastName: 'Rostova',
    role: USER_ROLES.GUEST,
    isHost: false,
    isEmailVerified: true,
    phone: '+1 (555) 456-7890',
    avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80',
    bio: 'Remote UX designer exploring architecture and ocean retreats across the globe.',
  });

  console.log('[Seed] Creating signature properties...');

  const listingsData = [
    {
      title: 'The Glass Horizon Villa with Ocean Infinity Pool',
      slug: 'glass-horizon-villa-malibu',
      description: 'Perched high above the Pacific coastline, Glass Horizon Villa offers 180-degree unobstructed ocean views, floor-to-ceiling glass walls, and a private zero-edge heated infinity pool. Features an outdoor cedar sauna, chef kitchen with Sub-Zero appliances, private beach staircase, and custom gas fire pit.',
      propertyType: 'Villa',
      category: 'Beachfront',
      address: {
        street: '28400 Pacific Coast Hwy',
        city: 'Malibu',
        state: 'CA',
        country: 'United States',
        zipCode: '90265',
        coordinates: { lat: 34.0259, lng: -118.7798 },
      },
      maxGuests: 8,
      bedrooms: 4,
      beds: 5,
      bathrooms: 4.5,
      amenities: ['Wifi', 'Kitchen', 'Pool', 'Hot tub', 'Free parking', 'Air conditioning', 'Dedicated workspace', 'Ocean view', 'EV charger', 'BBQ grill', 'Self check-in'],
      houseRules: ['No smoking indoors', 'Quiet hours after 10 PM', 'No unauthorized events'],
      basePrice: 65000, // $650/night
      cleaningFee: 20000, // $200
      weekendMultiplier: 1.2,
      cancellationPolicy: CANCELLATION_POLICIES.FLEXIBLE,
      status: LISTING_STATUS.PUBLISHED,
      hostId: hostSarah._id,
      photos: [
        { url: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80', isCover: true, caption: 'Sunset view over infinity pool' },
        { url: 'https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=1200&q=80', isCover: false, caption: 'Open-concept living room with Pacific panorama' },
        { url: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80', isCover: false, caption: 'Primary master suite with balcony' },
        { url: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80', isCover: false, caption: 'Chef kitchen and island dining' },
        { url: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1200&q=80', isCover: false, caption: 'Freestanding soaking tub overlooking coastline' },
      ],
      ratingSummary: {
        average: 4.96,
        count: 28,
        cleanliness: 5.0,
        accuracy: 4.9,
        communication: 5.0,
        location: 5.0,
        value: 4.9,
      },
    },
    {
      title: 'Nordic Timber Alpine Chalet & Forest Hot Tub',
      slug: 'nordic-timber-chalet-aspen',
      description: 'Experience genuine Scandinavian serenity in this hand-crafted cedar log chalet. Nestled in a private grove of quaking aspens, this sanctuary features a sunken wood-burning stone fireplace, cedar barrel hot tub under starlight, heated slate floors, and ski-in/ski-out trail access.',
      propertyType: 'Chalet',
      category: 'Cabins',
      address: {
        street: '420 Red Mountain Rd',
        city: 'Aspen',
        state: 'CO',
        country: 'United States',
        zipCode: '81611',
        coordinates: { lat: 39.1911, lng: -106.8175 },
      },
      maxGuests: 6,
      bedrooms: 3,
      beds: 3,
      bathrooms: 2.5,
      amenities: ['Wifi', 'Kitchen', 'Hot tub', 'Indoor fireplace', 'Free parking', 'Air conditioning', 'Dedicated workspace', 'Mountain view', 'Self check-in'],
      houseRules: ['Remove ski boots at entry', 'Fireplace screen must stay closed', 'Pets on request'],
      basePrice: 42000, // $420/night
      cleaningFee: 16000,
      weekendMultiplier: 1.25,
      cancellationPolicy: CANCELLATION_POLICIES.MODERATE,
      status: LISTING_STATUS.PUBLISHED,
      hostId: hostMarcus._id,
      photos: [
        { url: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1200&q=80', isCover: true, caption: 'Exterior chalet under fresh snow' },
        { url: 'https://images.unsplash.com/photo-1518780664697-55e3ad937233?auto=format&fit=crop&w=1200&q=80', isCover: false, caption: 'Timber beam high ceiling and stone fireplace' },
        { url: 'https://images.unsplash.com/photo-1507089947368-19c1da9775ae?auto=format&fit=crop&w=1200&q=80', isCover: false, caption: 'Cozy loft bedroom with forest views' },
        { url: 'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=1200&q=80', isCover: false, caption: 'Dining table with handcrafted timber benches' },
        { url: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1200&q=80', isCover: false, caption: 'Cedar barrel hot tub on private deck' },
      ],
      ratingSummary: {
        average: 4.92,
        count: 19,
        cleanliness: 4.9,
        accuracy: 4.9,
        communication: 5.0,
        location: 4.9,
        value: 4.9,
      },
    },
    {
      title: 'Architectural Tribeca Penthouse with Private Rooftop',
      slug: 'architectural-tribeca-penthouse-nyc',
      description: 'An iconic Manhattan loft restored by award-winning designers. Boasts 14-foot original timber beam ceilings, exposed red brick, polished concrete floors, skylights, private key-locked elevator access, and a lush landscaped private rooftop terrace overlooking the city skyline.',
      propertyType: 'Loft',
      category: 'Iconic cities',
      address: {
        street: '72 Franklin Street',
        city: 'New York',
        state: 'NY',
        country: 'United States',
        zipCode: '10013',
        coordinates: { lat: 40.7183, lng: -74.0049 },
      },
      maxGuests: 4,
      bedrooms: 2,
      beds: 2,
      bathrooms: 2,
      amenities: ['Wifi', 'Kitchen', 'Air conditioning', 'Dedicated workspace', 'Washer', 'Dryer', 'TV', 'Patio or balcony', 'Self check-in'],
      houseRules: ['Strictly no parties', 'Quiet hours 11 PM to 8 AM'],
      basePrice: 58000, // $580/night
      cleaningFee: 18000,
      weekendMultiplier: 1.15,
      cancellationPolicy: CANCELLATION_POLICIES.STRICT,
      status: LISTING_STATUS.PUBLISHED,
      hostId: hostSarah._id,
      photos: [
        { url: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80', isCover: true, caption: 'Spacious sunlight loft living area' },
        { url: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80', isCover: false, caption: 'Minimalist designer bedroom' },
        { url: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=1200&q=80', isCover: false, caption: 'Italian marble kitchen island' },
        { url: 'https://images.unsplash.com/photo-1507652313519-d4e9174996dd?auto=format&fit=crop&w=1200&q=80', isCover: false, caption: 'Private rooftop lounge with skyline view' },
      ],
      ratingSummary: {
        average: 4.88,
        count: 34,
        cleanliness: 4.9,
        accuracy: 4.9,
        communication: 4.8,
        location: 5.0,
        value: 4.7,
      },
    },
    {
      title: 'Emerald Bayfront Sanctuary with Private Dock',
      slug: 'emerald-bayfront-sanctuary-tahoe',
      description: 'Right on the crystal-clear waters of Lake Tahoe, this modern mountain retreat includes a private deep-water boat dock, two kayaks, outdoor stone BBQ kitchen, and panoramic vistas of snow-capped granite peaks across the water.',
      propertyType: 'House',
      category: 'Lakefront',
      address: {
        street: '145 Lakeshore Blvd',
        city: 'South Lake Tahoe',
        state: 'CA',
        country: 'United States',
        zipCode: '96150',
        coordinates: { lat: 38.9399, lng: -119.9772 },
      },
      maxGuests: 10,
      bedrooms: 5,
      beds: 6,
      bathrooms: 4,
      amenities: ['Wifi', 'Kitchen', 'Hot tub', 'Free parking', 'BBQ grill', 'Indoor fireplace', 'Dedicated workspace', 'Self check-in'],
      houseRules: ['Life jackets mandatory when using watercraft', 'No amplified outdoor music'],
      basePrice: 52000,
      cleaningFee: 22000,
      weekendMultiplier: 1.25,
      cancellationPolicy: CANCELLATION_POLICIES.MODERATE,
      status: LISTING_STATUS.PUBLISHED,
      hostId: hostMarcus._id,
      photos: [
        { url: 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=1200&q=80', isCover: true, caption: 'Waterfront view from the lawn' },
        { url: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80', isCover: false, caption: 'Great room overlooking the emerald bay' },
        { url: 'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1200&q=80', isCover: false, caption: 'Lakefront patio and fire pit' },
      ],
      ratingSummary: {
        average: 4.95,
        count: 22,
        cleanliness: 5.0,
        accuracy: 4.9,
        communication: 5.0,
        location: 5.0,
        value: 4.8,
      },
    },
    {
      title: 'The Cotswolds Honey-Stone Manor & Orchard Gardens',
      slug: 'cotswolds-honey-stone-manor',
      description: 'Dating back to the 17th century and meticulously refurbished, this honey-hued limestone cottage features exposed oak beams, flagstone flooring, an Aga range cooker, private walled English rose garden, and ancient apple orchard.',
      propertyType: 'Cottage',
      category: 'Countryside',
      address: {
        street: 'High Street, Chipping Campden',
        city: 'Chipping Campden',
        state: 'Gloucestershire',
        country: 'United Kingdom',
        zipCode: 'GL55 6AT',
        coordinates: { lat: 52.0515, lng: -1.7773 },
      },
      maxGuests: 6,
      bedrooms: 3,
      beds: 3,
      bathrooms: 2,
      amenities: ['Wifi', 'Kitchen', 'Free parking', 'Indoor fireplace', 'Washer', 'Dryer', 'Pet friendly', 'Self check-in'],
      houseRules: ['Well-behaved dogs welcome', 'Keep gates latched'],
      basePrice: 38000,
      cleaningFee: 12000,
      weekendMultiplier: 1.1,
      cancellationPolicy: CANCELLATION_POLICIES.FLEXIBLE,
      status: LISTING_STATUS.PUBLISHED,
      hostId: hostSarah._id,
      photos: [
        { url: 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?auto=format&fit=crop&w=1200&q=80', isCover: true, caption: 'Traditional honey-stone cottage facade' },
        { url: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1200&q=80', isCover: false, caption: 'Inglenook fireplace and cozy parlor' },
        { url: 'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=1200&q=80', isCover: false, caption: 'Sunlit country bedroom' },
      ],
      ratingSummary: {
        average: 4.98,
        count: 15,
        cleanliness: 5.0,
        accuracy: 5.0,
        communication: 5.0,
        location: 4.9,
        value: 5.0,
      },
    },
    {
      title: 'Bamboo Sanctuary Eco-Resort with River Ravine Views',
      slug: 'bamboo-sanctuary-eco-villa-ubud',
      description: 'An architectural marvel constructed entirely of sustainably harvested black and blonde bamboo. Elevated over the Ayung river valley in Ubud, featuring an open-air plunge pool, hanging daybeds, and organic jungle permaculture breakfast.',
      propertyType: 'Villa',
      category: 'Luxury',
      address: {
        street: 'Jl. Raya Sayan',
        city: 'Ubud',
        state: 'Bali',
        country: 'Indonesia',
        zipCode: '80571',
        coordinates: { lat: -8.5069, lng: 115.2625 },
      },
      maxGuests: 4,
      bedrooms: 2,
      beds: 2,
      bathrooms: 2,
      amenities: ['Wifi', 'Pool', 'Air conditioning', 'Dedicated workspace', 'Free parking', 'Self check-in'],
      houseRules: ['Respect wildlife and sacred surroundings', 'Shoes off inside'],
      basePrice: 29000,
      cleaningFee: 8000,
      weekendMultiplier: 1.15,
      cancellationPolicy: CANCELLATION_POLICIES.FLEXIBLE,
      status: LISTING_STATUS.PUBLISHED,
      hostId: hostMarcus._id,
      photos: [
        { url: 'https://images.unsplash.com/photo-1582268611958-ebfd161ef9cf?auto=format&fit=crop&w=1200&q=80', isCover: true, caption: 'Sculptural bamboo pavilion over jungle' },
        { url: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1200&q=80', isCover: false, caption: 'Infinity plunge pool nestled in palms' },
      ],
      ratingSummary: {
        average: 4.94,
        count: 41,
        cleanliness: 4.9,
        accuracy: 5.0,
        communication: 5.0,
        location: 4.9,
        value: 4.9,
      },
    },
  ];

  const createdListings = await Listing.insertMany(listingsData);
  console.log(`[Seed] Created ${createdListings.length} published listings.`);

  // Create initial wishlist for demo guest
  await Wishlist.create({
    userId: guestElena._id,
    name: 'Dream Stays 2026',
    listingIds: [createdListings[0]._id, createdListings[1]._id],
  });

  // Create a sample completed past booking and review
  const pastCheckIn = '2026-05-10';
  const pastCheckOut = '2026-05-14';
  const pastBooking = await Booking.create({
    code: 'STAY-DEMO01',
    guestId: guestElena._id,
    hostId: hostSarah._id,
    listingId: createdListings[0]._id,
    checkIn: pastCheckIn,
    checkOut: pastCheckOut,
    totalNights: 4,
    guestCount: { adults: 2, children: 0, infants: 0, pets: 0 },
    priceBreakdown: {
      nights: [
        { date: '2026-05-10', price: 65000 },
        { date: '2026-05-11', price: 65000 },
        { date: '2026-05-12', price: 65000 },
        { date: '2026-05-13', price: 65000 },
      ],
      totalNights: 4,
      baseSubtotal: 260000,
      cleaningFee: 20000,
      serviceFee: 31200,
      taxes: 22400,
      discountTotal: 0,
      totalPayable: 333600,
      currency: 'USD',
    },
    cancellationPolicySnapshot: CANCELLATION_POLICIES.FLEXIBLE,
    status: 'completed',
    paymentStatus: 'succeeded',
    reviewSubmitted: true,
  });

  await Review.create({
    bookingId: pastBooking._id,
    listingId: createdListings[0]._id,
    guestId: guestElena._id,
    hostId: hostSarah._id,
    rating: 5,
    cleanliness: 5,
    accuracy: 5,
    communication: 5,
    location: 5,
    value: 5,
    comment: 'An absolutely surreal experience! Waking up to dolphins playing in the ocean right below the infinity pool was magical. Sarah is a consummate superhost. We cannot wait to return.',
    hostReply: {
      comment: 'Thank you so much Elena! It was an absolute pleasure hosting you and we hope to welcome you back anytime.',
      repliedAt: new Date(),
    },
  });

  // Create a sample conversation between guestElena and hostSarah
  const conversation = await Conversation.create({
    participants: [guestElena._id, hostSarah._id],
    listingId: createdListings[0]._id,
    bookingId: pastBooking._id,
    lastMessageText: 'Can you provide the gate access code?',
    lastMessageAt: new Date(),
  });

  await Message.create([
    {
      conversationId: conversation._id,
      senderId: guestElena._id,
      receiverId: hostSarah._id,
      text: 'Hi Sarah, so excited for our upcoming visit! Is early check-in possible around 1 PM?',
      createdAt: new Date(Date.now() - 3600000 * 5),
    },
    {
      conversationId: conversation._id,
      senderId: hostSarah._id,
      receiverId: guestElena._id,
      text: 'Hello Elena! Absolutely, the cleaning crew finished early and the villa is ready for you at 1 PM.',
      createdAt: new Date(Date.now() - 3600000 * 3),
    },
    {
      conversationId: conversation._id,
      senderId: guestElena._id,
      receiverId: hostSarah._id,
      text: 'Wonderful, thank you so much! Can you provide the gate access code?',
      createdAt: new Date(Date.now() - 3600000 * 1),
    },
  ]);

  console.log('[Seed] Seeding completed successfully!');
  console.log('\nDemo User Accounts:');
  console.log('1. Admin: admin@stayscape.com / password123');
  console.log('2. Host (Sarah): sarah@stayscape.com / password123');
  console.log('3. Host (Marcus): marcus@stayscape.com / password123');
  console.log('4. Guest (Elena): guest@stayscape.com / password123');

  await disconnectDB();
}

seed().catch((err) => {
  console.error('[Seed] Error during seeding:', err);
  process.exit(1);
});
