# StayScape — Full-Stack Short-Term Rental Marketplace

StayScape is a production-grade, full-stack short-term rental marketplace inspired by Airbnb. It offers real-time property discovery, server-side authoritative pricing, atomic reservation holds with strict concurrency conflict prevention, test-mode Stripe payments, verified webhooks, reviews, real-time guest-host messaging, and comprehensive host/guest/admin dashboards.

---

## 1. Architecture & Concurrency Strategy

### Date Interval Semantics
StayScape adheres to **half-open interval semantics**: `[checkIn, checkOut)`.
- A stay includes the check-in night and excludes the checkout day.
- A guest checking out on a date (e.g., September 14) allows another guest to check in on September 14 without conflict (adjacent stays).
- Two date ranges conflict if and only if:
  $$\text{requestedCheckIn} < \text{existingCheckOut} \land \text{requestedCheckOut} > \text{existingCheckIn}$$

### Atomic Reservation & Concurrency Control
Preventing double bookings under high concurrency is achieved via a multi-layered design:
1. **Atomic Nightly Inventory Model (`InventoryNight`)**:
   - Each reserved or held night is stored as a distinct record in `inventory_nights` with a unique compound index on `{ listingId: 1, date: 1 }`.
   - Any attempt to duplicate an inventory record results in a MongoDB `E11000` duplicate key violation.
2. **Keyed Mutex Serialization (`listingMutex`)**:
   - Concurrent reservation attempts targeting the **same property** are serialized in strict FIFO order using a non-blocking keyed async mutex.
   - Competing requests for *different* properties execute concurrently without bottlenecking.
   - If two guests attempt to book the exact same dates simultaneously, one cleanly secures the hold, while the second receives an authoritative `409 Conflict: Dates no longer available`.
3. **Temporary Holds with Expiration**:
   - Reservations begin in `pending_payment` with an authoritative 15-minute hold timer (`holdExpiresAt`).
   - A resilient background worker cleans up expired holds every 60 seconds, freeing the dates. Confirmed bookings are immutable and never released.

---

## 2. Technology Stack

- **Frontend**: React 18, Vite, Tailwind CSS, Lucide Icons, Recharts, Zustand, TanStack Query, date-fns.
- **Backend**: Node.js, Express.js, MongoDB, Mongoose, Socket.IO, JWT with HttpOnly cookies, Zod, Stripe.
- **Testing**: Vitest, Supertest, automated race condition test suites.

---

## 3. Quick Start & Execution

### Prerequisites
- Node.js (v18+)
- MongoDB running locally on `127.0.0.1:27017` (or configured via `MONGODB_URI`)

### 1. Install Dependencies
```bash
npm install
```

### 2. Seed Database
Populate high-resolution properties, reviews, conversations, and demo accounts:
```bash
npm run seed
```

### 3. Run Development Servers
Start both backend (port 5001) and frontend (port 5173) concurrently:
```bash
npm run dev
```

Visit:
- **Frontend App**: [http://localhost:5173](http://localhost:5173)
- **API Documentation (Swagger UI)**: [http://localhost:5001/api/docs](http://localhost:5001/api/docs)
- **Health Check**: [http://localhost:5001/health](http://localhost:5001/health)

---

## 4. Test Accounts

| Role | Email | Password | Features Accessible |
|---|---|---|---|
| **Guest** | `guest@stayscape.com` | `password123` | Search, wishlists, holds, test checkout, trips, reviews, messaging |
| **Host** | `sarah@stayscape.com` | `password123` | Host dashboard, earnings analytics, listing CRUD, calendar blocking |
| **Host** | `marcus@stayscape.com` | `password123` | Alpine cabins management, reservation approvals, price overrides |
| **Admin** | `admin@stayscape.com` | `password123` | Platform oversight, gross volume stats, user roles, listing moderation |

*Note: The login page includes 1-click **Instant Demo Login** buttons for instant access to each account.*

---

## 5. Automated Test Suite

Run the full automated test suite:
```bash
npm test
```

### Specific Concurrency Race Condition Test:
Verifies that 10 simultaneous overlapping requests for the same property result in exactly 1 successful hold and 9 conflicts:
```bash
npm run test:concurrency
```

Test coverage includes:
- `dateOverlap.test.js`: Half-open interval rules and adjacent stay logic.
- `pricingEngine.test.js`: Authoritative price snapshots, weekend pricing, weekly/monthly discounts, coupon codes.
- `cancellationPolicy.test.js`: Flexible, Moderate, and Strict refund rules.
- `bookingWorkflow.test.js`: Full lifecycle integration from listing creation to checkout, webhook confirmation, and cancellation.
- `concurrencyBooking.test.js`: Parallel race condition prevention.

---

## 6. Payment & Refund Integration

- **Stripe Test Mode**: Built-in support for Stripe PaymentIntents with automatic fallback to local test simulation.
- **Test Card Details**:
  - Number: `4242 4242 4242 4242`
  - Exp: `12/28`
  - CVC: `123`
  - ZIP: `90265`
- **Webhook Reconciliation**: Persistent `WebhookEvent` recording ensures idempotent processing. Duplicate webhooks return HTTP 200 without double-crediting.
- **Refund Policy Engine**: Server calculates exact eligible refund amounts based on hours remaining until check-in:
  - **Flexible**: 100% refund up to 24h before check-in.
  - **Moderate**: 100% refund up to 5 days before check-in.
  - **Strict**: 50% refund up to 7 days before check-in.
  - Cleaning fee is always 100% refunded if cancelled before check-in.

---

## 7. Key Features Implemented

1. **Discovery & Search**:
   - Location destination search, date availability filtering (conflicts excluded on server), guest count selector, price slider, and category icons.
2. **Property Details**:
   - Hero 5-photo grid, verified host badges, amenities list, interactive sticky booking widget with live price breakdown quote, and review rating bars.
3. **Checkout Flow**:
   - 15-minute temporary hold countdown timer, snapshot price guarantee, Stripe test-card input, instant reservation confirmation.
4. **Guest Workspace**:
   - Upcoming, past, and cancelled trip tabs, check-in instructions, review submission modal for completed stays, cancellation with live refund quote.
5. **Host Workspace**:
   - Net earnings and occupancy metrics, Recharts monthly revenue chart, listings manager, reservation history, and date blocking / custom pricing calendar.
6. **Real-Time Messaging**:
   - Two-pane chat connected to Socket.IO, linking guests and hosts with specific listings and reservations.
7. **Platform Administration**:
   - Platform metrics (GMV, platform revenue, active accounts), listing moderation queue, and user management.
