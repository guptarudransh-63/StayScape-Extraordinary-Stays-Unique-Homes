import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ChevronLeft,
  ShieldCheck,
  CreditCard,
  Clock,
  Lock,
  Star,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';
import { api } from '../api/client';

export function CheckoutPage() {
  const { bookingId } = useParams();
  const navigate = useNavigate();

  const [timeLeftSeconds, setTimeLeftSeconds] = useState(15 * 60);
  const [cardNumber, setCardNumber] = useState('4242 •••• •••• 4242');
  const [cardExp, setCardExp] = useState('12/28');
  const [cardCvc, setCardCvc] = useState('123');
  const [billingZip, setBillingZip] = useState('90265');
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Fetch temporary booking details
  const { data: booking, isLoading, isError } = useQuery({
    queryKey: ['booking', bookingId],
    queryFn: async () => {
      const res = await api.get(`/bookings/${bookingId}`);
      return res.data.booking;
    },
  });

  // Countdown timer for 15-minute temporary hold
  useEffect(() => {
    if (!booking?.holdExpiresAt) return;

    const interval = setInterval(() => {
      const diff = Math.max(0, Math.floor((new Date(booking.holdExpiresAt).getTime() - Date.now()) / 1000));
      setTimeLeftSeconds(diff);
      if (diff === 0) {
        clearInterval(interval);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [booking]);

  const formatTimer = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const handlePay = async (e) => {
    e.preventDefault();
    if (timeLeftSeconds <= 0) {
      setErrorMessage('Your hold has expired. Please return to the listing to reserve fresh dates.');
      return;
    }

    try {
      setIsProcessing(true);
      setErrorMessage('');

      // 1. Create PaymentIntent
      const intentRes = await api.post('/payments/create-intent', { bookingId });
      const intentId = intentRes.data.paymentIntentId;

      // 2. Trigger verified payment success webhook simulation
      await api.post('/payments/simulate-success', {
        bookingId,
        paymentIntentId: intentId,
      });

      // 3. Navigate to confirmation page
      navigate(`/booking-confirmation/${bookingId}`);
    } catch (err) {
      setErrorMessage(err.message || 'Payment processing failed. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 animate-pulse space-y-6">
        <div className="h-8 bg-stone-200 rounded w-1/3"></div>
        <div className="h-64 bg-stone-200 rounded-3xl"></div>
      </div>
    );
  }

  if (isError || !booking) {
    return (
      <div className="max-w-md mx-auto py-24 text-center">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-3" />
        <h2 className="text-xl font-bold text-charcoal-900 mb-2">Booking reservation not found</h2>
        <button
          onClick={() => navigate('/')}
          className="px-5 py-2.5 bg-charcoal-900 text-white rounded-xl font-semibold text-sm"
        >
          Return to home
        </button>
      </div>
    );
  }

  const listing = booking.listingId;
  const price = booking.priceBreakdown;
  const isExpired = timeLeftSeconds <= 0 || booking.status === 'expired';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Back button */}
      <div className="mb-8">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-sm font-semibold text-stone-600 hover:text-charcoal-900 transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
          Back
        </button>
        <h1 className="text-3xl font-black text-charcoal-900 tracking-tight mt-2">
          Confirm and pay
        </h1>
      </div>

      {/* Temporary Hold Countdown Alert */}
      <div
        className={`mb-8 p-4 rounded-2xl border flex items-center justify-between text-sm ${
          isExpired
            ? 'bg-red-50 border-red-200 text-red-700 font-semibold'
            : 'bg-stone-50 border-warm-200 text-stone-800'
        }`}
      >
        <div className="flex items-center gap-3">
          <Clock className={`w-5 h-5 ${isExpired ? 'text-red-600' : 'text-coral-500'}`} />
          <span>
            {isExpired
              ? 'This temporary hold has expired. Your dates may no longer be available.'
              : 'Dates held exclusively for you. Complete payment before the timer expires.'}
          </span>
        </div>
        <div className="font-mono font-bold text-base bg-white px-3 py-1 rounded-xl border border-warm-200 shadow-sm">
          {formatTimer(timeLeftSeconds)}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Left: Payment Form */}
        <div className="lg:col-span-7 space-y-8">
          {/* Trip Details */}
          <div className="pb-8 border-b border-warm-200 space-y-4">
            <h2 className="text-xl font-bold text-charcoal-900">Your trip</h2>

            <div className="flex items-center justify-between text-sm">
              <div>
                <p className="font-semibold text-charcoal-900">Dates</p>
                <p className="text-stone-500">{booking.checkIn} to {booking.checkOut}</p>
              </div>
              <span className="text-xs font-semibold text-stone-600 bg-stone-100 px-3 py-1 rounded-full">
                {booking.totalNights} night{booking.totalNights !== 1 ? 's' : ''}
              </span>
            </div>

            <div className="flex items-center justify-between text-sm">
              <div>
                <p className="font-semibold text-charcoal-900">Guests</p>
                <p className="text-stone-500">
                  {booking.guestCount?.adults || 1} adult{booking.guestCount?.adults > 1 ? 's' : ''}
                  {booking.guestCount?.children > 0 ? `, ${booking.guestCount.children} children` : ''}
                </p>
              </div>
            </div>
          </div>

          {/* Payment Section */}
          <form onSubmit={handlePay} className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-charcoal-900">Pay with</h2>
              <div className="flex items-center gap-2 text-stone-400">
                <CreditCard className="w-5 h-5" />
                <span className="text-xs font-medium text-green-700 bg-green-50 px-2 py-0.5 rounded-md border border-green-200">
                  Stripe Test Mode
                </span>
              </div>
            </div>

            {/* Test Card Simulator Form */}
            <div className="p-4 rounded-2xl border border-warm-200 bg-white shadow-sm space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase text-stone-500 tracking-wider mb-1.5">
                  Card number
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-warm-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-coral-500"
                  />
                  <Lock className="w-4 h-4 text-stone-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase text-stone-500 tracking-wider mb-1.5">
                    Expiration
                  </label>
                  <input
                    type="text"
                    value={cardExp}
                    onChange={(e) => setCardExp(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-warm-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-coral-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-stone-500 tracking-wider mb-1.5">
                    CVC
                  </label>
                  <input
                    type="text"
                    value={cardCvc}
                    onChange={(e) => setCardCvc(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-warm-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-coral-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-stone-500 tracking-wider mb-1.5">
                  Billing ZIP code
                </label>
                <input
                  type="text"
                  value={billingZip}
                  onChange={(e) => setBillingZip(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-warm-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-coral-500"
                />
              </div>
            </div>

            {/* Error banner */}
            {errorMessage && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Ground Rules & Policies */}
            <div className="text-xs text-stone-500 space-y-3 leading-relaxed">
              <p>
                By selecting the button below, I agree to the Host's House Rules, Ground Rules for Guests,
                and the StayScape Refund Policy.
              </p>
              <div className="flex items-center gap-2 text-stone-700 font-medium">
                <ShieldCheck className="w-4 h-4 text-green-600" />
                <span>Your payment is protected with 256-bit test-mode SSL encryption</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={isProcessing || isExpired}
              className="w-full py-4 rounded-2xl bg-coral-500 hover:bg-coral-600 text-white font-extrabold text-base shadow-elevated shadow-coral-500/20 active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer"
            >
              {isProcessing
                ? 'Processing authorized payment...'
                : `Confirm & Pay $${(price.totalPayable / 100).toFixed(2)}`}
            </button>
          </form>
        </div>

        {/* Right: Price Breakdown Snapshot Card */}
        <div className="lg:col-span-5">
          <div className="bg-white rounded-3xl p-6 shadow-elevated border border-warm-200 sticky top-28 space-y-6">
            {/* Listing Snapshot */}
            <div className="flex gap-4 pb-6 border-b border-warm-200">
              <img
                src={listing?.photos?.[0]?.url || 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=400&q=80'}
                alt={listing?.title}
                className="w-28 h-24 rounded-2xl object-cover flex-shrink-0"
              />
              <div className="flex flex-col justify-between">
                <div>
                  <p className="text-xs text-stone-500">{listing?.propertyType} in {listing?.address?.city}</p>
                  <h3 className="font-bold text-sm text-charcoal-900 line-clamp-2 mt-0.5">
                    {listing?.title}
                  </h3>
                </div>
                <div className="flex items-center gap-1 text-xs font-semibold">
                  <Star className="w-3.5 h-3.5 fill-current text-charcoal-900" />
                  <span>
                    {listing?.ratingSummary?.count > 0 ? listing.ratingSummary.average.toFixed(2) : 'New'}
                  </span>
                  <span className="text-stone-400">({listing?.ratingSummary?.count || 0})</span>
                </div>
              </div>
            </div>

            {/* Price Details */}
            <div className="space-y-3.5 text-sm">
              <h4 className="font-bold text-base text-charcoal-900">Price details</h4>

              <div className="flex items-center justify-between text-stone-600">
                <span>
                  Accommodation ({booking.totalNights} night{booking.totalNights !== 1 ? 's' : ''})
                </span>
                <span>${(price.baseSubtotal / 100).toFixed(2)}</span>
              </div>

              {price.discountTotal > 0 && (
                <div className="flex items-center justify-between text-green-600 font-semibold">
                  <span>Long-stay / Promo discount</span>
                  <span>-${(price.discountTotal / 100).toFixed(2)}</span>
                </div>
              )}

              {price.cleaningFee > 0 && (
                <div className="flex items-center justify-between text-stone-600">
                  <span>Cleaning fee</span>
                  <span>${(price.cleaningFee / 100).toFixed(2)}</span>
                </div>
              )}

              <div className="flex items-center justify-between text-stone-600">
                <span>StayScape platform service fee (12%)</span>
                <span>${(price.serviceFee / 100).toFixed(2)}</span>
              </div>

              <div className="flex items-center justify-between text-stone-600">
                <span>Occupancy taxes (8%)</span>
                <span>${(price.taxes / 100).toFixed(2)}</span>
              </div>

              <div className="pt-4 border-t border-warm-200 flex items-center justify-between font-black text-lg text-charcoal-900">
                <span>Total payable (USD)</span>
                <span>${(price.totalPayable / 100).toFixed(2)}</span>
              </div>
            </div>

            <div className="pt-4 border-t border-warm-200 flex items-center gap-2.5 text-xs text-stone-500">
              <CheckCircle className="w-4 h-4 text-coral-500" />
              <span>Immutable price guarantee snapshot attached to reservation</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
