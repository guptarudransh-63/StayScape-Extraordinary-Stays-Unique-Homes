import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Star,
  MapPin,
  Share,
  Heart,
  Shield,
  Wifi,
  Sparkles,
  Calendar,
  ChevronDown,
  CheckCircle2,
  Award,
  Key,
  MessageSquare,
  AlertCircle,
} from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useWishlistStore } from '../store/useWishlistStore';

export function ListingDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { isSaved, toggleListing } = useWishlistStore();

  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [adults, setAdults] = useState(1);
  const [children, setChildren] = useState(0);
  const [couponCode, setCouponCode] = useState('');
  const [quote, setQuote] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [guestDropdownOpen, setGuestDropdownOpen] = useState(false);

  // Fetch listing details
  const {
    data: listingData,
    isLoading: isListingLoading,
    isError: isListingError,
  } = useQuery({
    queryKey: ['listing', id],
    queryFn: async () => {
      const res = await api.get(`/listings/${id}`);
      return res.data.listing;
    },
  });

  const listing = listingData;

  // Fetch availability (booked / blocked dates)
  const { data: availabilityData } = useQuery({
    queryKey: ['availability', listing?._id],
    enabled: Boolean(listing?._id),
    queryFn: async () => {
      const res = await api.get(`/availability/${listing._id}`);
      return res.data;
    },
  });

  // Fetch reviews
  const { data: reviewsData } = useQuery({
    queryKey: ['reviews', listing?._id],
    enabled: Boolean(listing?._id),
    queryFn: async () => {
      const res = await api.get(`/reviews/listing/${listing._id}`);
      return res.data.reviews;
    },
  });

  // Automatically recalculate quote whenever dates, guests, or coupon change
  useEffect(() => {
    if (listing && checkIn && checkOut) {
      const fetchQuote = async () => {
        try {
          setQuoteLoading(true);
          setQuoteError('');
          const res = await api.post('/pricing/quote', {
            listingId: listing._id,
            checkIn,
            checkOut,
            guestCount: { adults, children },
            couponCode: couponCode || null,
          });
          setQuote(res.data.priceBreakdown);
        } catch (err) {
          setQuote(null);
          setQuoteError(err.message || 'Selected dates are not eligible for booking.');
        } finally {
          setQuoteLoading(false);
        }
      };

      fetchQuote();
    } else {
      setQuote(null);
      setQuoteError('');
    }
  }, [listing, checkIn, checkOut, adults, children, couponCode]);

  if (isListingLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-pulse space-y-6">
        <div className="h-8 bg-stone-200 rounded w-1/2"></div>
        <div className="h-4 bg-stone-200 rounded w-1/4"></div>
        <div className="h-[460px] bg-stone-200 rounded-3xl"></div>
      </div>
    );
  }

  if (isListingError || !listing) {
    return (
      <div className="max-w-md mx-auto py-24 text-center">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-3" />
        <h2 className="text-xl font-bold text-charcoal-900 mb-2">Listing not found</h2>
        <p className="text-stone-500 text-sm mb-6">This listing may have been unlisted or removed.</p>
        <button
          onClick={() => navigate('/')}
          className="px-5 py-2.5 bg-charcoal-900 text-white rounded-xl font-semibold text-sm"
        >
          Explore other stays
        </button>
      </div>
    );
  }

  const photos = listing.photos?.length
    ? listing.photos
    : [{ url: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80' }];

  const reviews = reviewsData || [];
  const saved = isSaved(listing._id);

  const handleReserve = async () => {
    if (!isAuthenticated) {
      navigate('/login?redirect=' + encodeURIComponent(window.location.pathname));
      return;
    }

    if (!checkIn || !checkOut) {
      setQuoteError('Please select both check-in and check-out dates.');
      return;
    }

    try {
      setBookingLoading(true);
      setQuoteError('');

      // Create atomic temporary booking hold
      const res = await api.post('/bookings/holds', {
        listingId: listing._id,
        checkIn,
        checkOut,
        guestCount: { adults, children },
        couponCode: couponCode || null,
      });

      const newBooking = res.data.booking;
      navigate(`/checkout/${newBooking._id}`);
    } catch (err) {
      setQuoteError(err.message || 'Could not hold dates. Please try another date range.');
    } finally {
      setBookingLoading(false);
    }
  };

  const handleContactHost = async () => {
    if (!isAuthenticated) {
      navigate('/login?redirect=' + encodeURIComponent(window.location.pathname));
      return;
    }

    try {
      const res = await api.post('/conversations', {
        recipientId: listing.hostId._id,
        listingId: listing._id,
      });
      navigate(`/messages?conversationId=${res.data.conversation._id}`);
    } catch (e) {
      navigate('/messages');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Title & Top Actions */}
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-charcoal-900 tracking-tight mb-2">
          {listing.title}
        </h1>

        <div className="flex flex-wrap items-center justify-between gap-4 text-sm text-charcoal-900">
          <div className="flex items-center gap-2">
            <span className="flex items-center gap-1 font-bold">
              <Star className="w-4 h-4 fill-current text-charcoal-900" />
              {listing.ratingSummary?.count > 0 ? listing.ratingSummary.average.toFixed(2) : 'New'}
            </span>
            <span>·</span>
            <span className="underline font-semibold cursor-pointer">
              {listing.ratingSummary?.count || 0} reviews
            </span>
            <span>·</span>
            <span className="flex items-center gap-1 text-stone-600">
              <MapPin className="w-4 h-4 text-stone-400" />
              {listing.address?.city}, {listing.address?.state ? `${listing.address.state}, ` : ''}{listing.address?.country}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() => {
                if (navigator.clipboard) {
                  navigator.clipboard.writeText(window.location.href);
                  alert('Link copied to clipboard!');
                }
              }}
              className="flex items-center gap-1.5 text-xs font-semibold text-charcoal-900 hover:bg-stone-100 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
            >
              <Share className="w-4 h-4" />
              Share
            </button>
            <button
              onClick={() => {
                if (!isAuthenticated) return navigate('/login');
                toggleListing(listing._id);
              }}
              className="flex items-center gap-1.5 text-xs font-semibold text-charcoal-900 hover:bg-stone-100 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
            >
              <Heart className={`w-4 h-4 ${saved ? 'fill-coral-500 text-coral-500' : ''}`} />
              {saved ? 'Saved' : 'Save'}
            </button>
          </div>
        </div>
      </div>

      {/* Hero Photo Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5 h-[340px] sm:h-[460px] rounded-3xl overflow-hidden mb-10 shadow-sm">
        {/* Main Cover Image */}
        <div className="md:col-span-2 h-full overflow-hidden">
          <img
            src={photos[0]?.url}
            alt={photos[0]?.caption || listing.title}
            className="w-full h-full object-cover hover:scale-105 transition-transform duration-500 cursor-pointer"
          />
        </div>

        {/* 2x2 Thumbnail Grid */}
        <div className="hidden md:grid md:col-span-2 grid-cols-2 gap-2.5 h-full">
          {[1, 2, 3, 4].map((idx) => {
            const p = photos[idx] || photos[0];
            return (
              <div key={idx} className="h-full overflow-hidden bg-stone-100">
                <img
                  src={p.url}
                  alt={p.caption || `Photo ${idx + 1}`}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-500 cursor-pointer"
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Content & Sticky Booking Widget */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* Left Column: Details */}
        <div className="lg:col-span-2 space-y-8">
          {/* Host header */}
          <div className="flex items-center justify-between pb-6 border-b border-warm-200">
            <div>
              <h2 className="text-xl font-bold text-charcoal-900">
                Entire {listing.propertyType} hosted by {listing.hostId?.firstName} {listing.hostId?.lastName}
              </h2>
              <p className="text-stone-500 text-sm mt-1">
                {listing.maxGuests} guests · {listing.bedrooms} bedroom{listing.bedrooms !== 1 ? 's' : ''} · {listing.beds} bed{listing.beds !== 1 ? 's' : ''} · {listing.bathrooms} bath{listing.bathrooms !== 1 ? 's' : ''}
              </p>
            </div>
            {listing.hostId?.avatarUrl ? (
              <img
                src={listing.hostId.avatarUrl}
                alt={listing.hostId.firstName}
                className="w-14 h-14 rounded-full object-cover border-2 border-warm-200 shadow-sm"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-stone-700 text-white font-bold flex items-center justify-center text-lg">
                {listing.hostId?.firstName?.[0]}
              </div>
            )}
          </div>

          {/* Key Highlights */}
          <div className="space-y-4 pb-6 border-b border-warm-200 text-sm">
            <div className="flex items-start gap-4">
              <Key className="w-5 h-5 text-stone-700 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-bold text-charcoal-900">Self check-in</p>
                <p className="text-stone-500 text-xs">Check yourself in with the digital smart keypad.</p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <Award className="w-5 h-5 text-coral-500 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-bold text-charcoal-900">Superhost experience</p>
                <p className="text-stone-500 text-xs">
                  {listing.hostId?.firstName} has 100% 5-star ratings from recent verified guests.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <Shield className="w-5 h-5 text-stone-700 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-bold text-charcoal-900">StayScape Guarantee</p>
                <p className="text-stone-500 text-xs">
                  Every booking is protected by host verification, verified payment holds, and 24/7 guest support.
                </p>
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="pb-6 border-b border-warm-200">
            <h3 className="text-lg font-bold text-charcoal-900 mb-3">About this space</h3>
            <p className="text-stone-700 leading-relaxed text-sm whitespace-pre-line">
              {listing.description}
            </p>
          </div>

          {/* Amenities */}
          <div className="pb-6 border-b border-warm-200">
            <h3 className="text-lg font-bold text-charcoal-900 mb-4">What this place offers</h3>
            <div className="grid grid-cols-2 gap-y-3.5 gap-x-6 text-sm text-charcoal-900">
              {listing.amenities?.map((amenity) => (
                <div key={amenity} className="flex items-center gap-3">
                  <CheckCircle2 className="w-4 h-4 text-coral-500" />
                  <span>{amenity}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Cancellation Policy Banner */}
          <div className="p-5 rounded-2xl bg-stone-50 border border-warm-200">
            <h3 className="text-base font-bold text-charcoal-900 mb-1.5 capitalize">
              {listing.cancellationPolicy} Cancellation Policy
            </h3>
            <p className="text-xs text-stone-600 leading-relaxed">
              {listing.cancellationPolicy === 'flexible' &&
                'Free cancellation up to 24 hours before check-in. If you cancel within 24 hours of check-in, cleaning fee is refunded.'}
              {listing.cancellationPolicy === 'moderate' &&
                'Free cancellation up to 5 days before check-in. Non-refundable after that.'}
              {listing.cancellationPolicy === 'strict' &&
                'Full 50% refund up to 7 days before check-in. Non-refundable after 7 days.'}
            </p>
          </div>

          {/* Contact Host Shortcut */}
          <div className="pt-2">
            <button
              onClick={handleContactHost}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-charcoal-900 font-bold text-sm text-charcoal-900 hover:bg-stone-100 transition-colors cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" />
              Contact Host {listing.hostId?.firstName}
            </button>
          </div>
        </div>

        {/* Right Column: Sticky Booking Widget */}
        <div className="lg:col-span-1">
          <div className="sticky top-28 bg-white rounded-3xl p-6 shadow-elevated border border-warm-200">
            {/* Price Header */}
            <div className="flex items-baseline justify-between mb-5">
              <div>
                <span className="text-2xl font-black text-charcoal-900">
                  ${Math.round(listing.basePrice / 100)}
                </span>
                <span className="text-stone-500 text-sm font-normal"> / night</span>
              </div>
              <div className="flex items-center gap-1 text-xs font-bold">
                <Star className="w-3.5 h-3.5 fill-current text-charcoal-900" />
                <span>
                  {listing.ratingSummary?.count > 0 ? listing.ratingSummary.average.toFixed(2) : 'New'}
                </span>
                <span className="text-stone-400 font-normal">
                  ({listing.ratingSummary?.count || 0})
                </span>
              </div>
            </div>

            {/* Inputs Box */}
            <div className="border border-warm-200 rounded-2xl overflow-hidden mb-4">
              <div className="grid grid-cols-2 divide-x divide-warm-200 border-b border-warm-200">
                <div className="p-3">
                  <label className="block text-[10px] font-extrabold uppercase text-stone-500 tracking-wider">
                    Check-in
                  </label>
                  <input
                    type="date"
                    value={checkIn}
                    onChange={(e) => setCheckIn(e.target.value)}
                    className="w-full text-xs font-semibold text-charcoal-900 bg-transparent focus:outline-none"
                  />
                </div>
                <div className="p-3">
                  <label className="block text-[10px] font-extrabold uppercase text-stone-500 tracking-wider">
                    Check-out
                  </label>
                  <input
                    type="date"
                    value={checkOut}
                    min={checkIn || undefined}
                    onChange={(e) => setCheckOut(e.target.value)}
                    className="w-full text-xs font-semibold text-charcoal-900 bg-transparent focus:outline-none"
                  />
                </div>
              </div>

              {/* Guest Count */}
              <div className="p-3 relative">
                <div
                  onClick={() => setGuestDropdownOpen(!guestDropdownOpen)}
                  className="cursor-pointer flex items-center justify-between"
                >
                  <div>
                    <label className="block text-[10px] font-extrabold uppercase text-stone-500 tracking-wider">
                      Guests
                    </label>
                    <span className="text-xs font-semibold text-charcoal-900">
                      {adults + children} guest{adults + children > 1 ? 's' : ''}
                    </span>
                  </div>
                  <ChevronDown className="w-4 h-4 text-stone-400" />
                </div>

                {guestDropdownOpen && (
                  <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-elevated border border-warm-200 p-4 z-20 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-charcoal-900">Adults</p>
                        <p className="text-[10px] text-stone-500">Age 13+</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          disabled={adults <= 1}
                          onClick={() => setAdults((a) => Math.max(1, a - 1))}
                          className="w-7 h-7 rounded-full border border-warm-200 flex items-center justify-center text-xs font-bold disabled:opacity-30"
                        >
                          -
                        </button>
                        <span className="text-xs font-bold">{adults}</span>
                        <button
                          type="button"
                          disabled={adults + children >= listing.maxGuests}
                          onClick={() => setAdults((a) => a + 1)}
                          className="w-7 h-7 rounded-full border border-warm-200 flex items-center justify-center text-xs font-bold disabled:opacity-30"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-charcoal-900">Children</p>
                        <p className="text-[10px] text-stone-500">Ages 0-12</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          disabled={children <= 0}
                          onClick={() => setChildren((c) => Math.max(0, c - 1))}
                          className="w-7 h-7 rounded-full border border-warm-200 flex items-center justify-center text-xs font-bold disabled:opacity-30"
                        >
                          -
                        </button>
                        <span className="text-xs font-bold">{children}</span>
                        <button
                          type="button"
                          disabled={adults + children >= listing.maxGuests}
                          onClick={() => setChildren((c) => c + 1)}
                          className="w-7 h-7 rounded-full border border-warm-200 flex items-center justify-center text-xs font-bold disabled:opacity-30"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setGuestDropdownOpen(false)}
                      className="w-full text-right text-xs font-bold text-charcoal-900 underline"
                    >
                      Close
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Promo Code Input */}
            <div className="mb-4">
              <input
                type="text"
                placeholder="Promo code (e.g. STAY10)"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                className="w-full px-3 py-2 text-xs uppercase font-medium rounded-xl border border-warm-200 focus:outline-none focus:ring-1 focus:ring-coral-500"
              />
            </div>

            {/* Error Message */}
            {quoteError && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-600 font-medium">
                {quoteError}
              </div>
            )}

            {/* Primary Action Button */}
            <button
              onClick={handleReserve}
              disabled={bookingLoading || quoteLoading}
              className="w-full py-3.5 rounded-2xl bg-coral-500 hover:bg-coral-600 active:scale-[0.98] text-white font-extrabold text-sm shadow-md shadow-coral-500/25 transition-all disabled:opacity-50 cursor-pointer"
            >
              {bookingLoading ? 'Reserving hold...' : 'Reserve'}
            </button>
            <p className="text-center text-xs text-stone-400 mt-2">You won't be charged yet</p>

            {/* Authoritative Live Price Breakdown */}
            {quote && (
              <div className="mt-6 pt-6 border-t border-warm-200 space-y-3 text-sm">
                <div className="flex items-center justify-between text-stone-600">
                  <span className="underline">
                    ${Math.round(listing.basePrice / 100)} x {quote.totalNights} night{quote.totalNights !== 1 ? 's' : ''}
                  </span>
                  <span>${(quote.baseSubtotal / 100).toFixed(2)}</span>
                </div>

                {quote.discountTotal > 0 && (
                  <div className="flex items-center justify-between text-green-600 font-medium">
                    <span>Special stay discount</span>
                    <span>-${(quote.discountTotal / 100).toFixed(2)}</span>
                  </div>
                )}

                {quote.cleaningFee > 0 && (
                  <div className="flex items-center justify-between text-stone-600">
                    <span className="underline">Cleaning fee</span>
                    <span>${(quote.cleaningFee / 100).toFixed(2)}</span>
                  </div>
                )}

                <div className="flex items-center justify-between text-stone-600">
                  <span className="underline">StayScape service fee (12%)</span>
                  <span>${(quote.serviceFee / 100).toFixed(2)}</span>
                </div>

                <div className="flex items-center justify-between text-stone-600">
                  <span className="underline">Taxes (8%)</span>
                  <span>${(quote.taxes / 100).toFixed(2)}</span>
                </div>

                <div className="pt-3 border-t border-warm-200 flex items-center justify-between font-extrabold text-base text-charcoal-900">
                  <span>Total (USD)</span>
                  <span>${(quote.totalPayable / 100).toFixed(2)}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <div className="mt-16 pt-12 border-t border-warm-200">
        <div className="flex items-center gap-3 mb-8">
          <Star className="w-6 h-6 fill-current text-charcoal-900" />
          <h2 className="text-2xl font-extrabold text-charcoal-900">
            {listing.ratingSummary?.count > 0 ? listing.ratingSummary.average.toFixed(2) : 'No reviews yet'}
          </h2>
          <span className="text-stone-400">·</span>
          <span className="text-xl font-bold text-stone-600">
            {listing.ratingSummary?.count || 0} reviews
          </span>
        </div>

        {/* Rating Breakdown Bars */}
        {listing.ratingSummary?.count > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-3 mb-10 text-xs font-semibold text-charcoal-900">
            <div className="flex items-center justify-between">
              <span>Cleanliness</span>
              <div className="flex items-center gap-3 w-1/2">
                <div className="h-1 bg-stone-200 rounded-full flex-1 overflow-hidden">
                  <div
                    className="h-full bg-charcoal-900 rounded-full"
                    style={{ width: `${(listing.ratingSummary.cleanliness / 5) * 100}%` }}
                  ></div>
                </div>
                <span>{listing.ratingSummary.cleanliness.toFixed(1)}</span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span>Accuracy</span>
              <div className="flex items-center gap-3 w-1/2">
                <div className="h-1 bg-stone-200 rounded-full flex-1 overflow-hidden">
                  <div
                    className="h-full bg-charcoal-900 rounded-full"
                    style={{ width: `${(listing.ratingSummary.accuracy / 5) * 100}%` }}
                  ></div>
                </div>
                <span>{listing.ratingSummary.accuracy.toFixed(1)}</span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span>Communication</span>
              <div className="flex items-center gap-3 w-1/2">
                <div className="h-1 bg-stone-200 rounded-full flex-1 overflow-hidden">
                  <div
                    className="h-full bg-charcoal-900 rounded-full"
                    style={{ width: `${(listing.ratingSummary.communication / 5) * 100}%` }}
                  ></div>
                </div>
                <span>{listing.ratingSummary.communication.toFixed(1)}</span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span>Location</span>
              <div className="flex items-center gap-3 w-1/2">
                <div className="h-1 bg-stone-200 rounded-full flex-1 overflow-hidden">
                  <div
                    className="h-full bg-charcoal-900 rounded-full"
                    style={{ width: `${(listing.ratingSummary.location / 5) * 100}%` }}
                  ></div>
                </div>
                <span>{listing.ratingSummary.location.toFixed(1)}</span>
              </div>
            </div>
          </div>
        )}

        {/* Reviews List */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {reviews.map((r) => (
            <div key={r._id} className="space-y-3">
              <div className="flex items-center gap-3">
                <img
                  src={r.guestId?.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'}
                  alt={r.guestId?.firstName}
                  className="w-10 h-10 rounded-full object-cover"
                />
                <div>
                  <p className="font-bold text-sm text-charcoal-900">
                    {r.guestId?.firstName} {r.guestId?.lastName}
                  </p>
                  <p className="text-stone-400 text-xs">
                    {new Date(r.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 text-xs">
                {[...Array(r.rating)].map((_, i) => (
                  <Star key={i} className="w-3.5 h-3.5 fill-current text-charcoal-900" />
                ))}
              </div>

              <p className="text-stone-700 text-sm leading-relaxed">{r.comment}</p>

              {r.hostReply?.comment && (
                <div className="mt-3 pl-4 border-l-2 border-stone-200 text-xs text-stone-600 bg-stone-50 p-3 rounded-r-xl">
                  <p className="font-bold text-charcoal-900 mb-1">
                    Response from {listing.hostId?.firstName}:
                  </p>
                  <p>{r.hostReply.comment}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
