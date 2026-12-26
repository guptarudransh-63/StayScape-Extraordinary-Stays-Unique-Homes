import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle, Calendar, MapPin, MessageSquare, Home, Sparkles } from 'lucide-react';
import { api } from '../api/client';

export function BookingConfirmationPage() {
  const { bookingId } = useParams();

  const { data: booking, isLoading } = useQuery({
    queryKey: ['booking', bookingId],
    queryFn: async () => {
      const res = await api.get(`/bookings/${bookingId}`);
      return res.data.booking;
    },
  });

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto py-24 text-center animate-pulse">
        <div className="w-16 h-16 bg-stone-200 rounded-full mx-auto mb-4"></div>
        <div className="h-6 bg-stone-200 rounded w-1/2 mx-auto mb-2"></div>
      </div>
    );
  }

  const listing = booking?.listingId;
  const host = booking?.hostId;

  return (
    <div className="max-w-3xl mx-auto px-4 py-16 text-center">
      <div className="w-20 h-20 rounded-full bg-green-50 text-green-600 flex items-center justify-center mx-auto mb-6 shadow-soft border border-green-100">
        <CheckCircle className="w-10 h-10" />
      </div>

      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-coral-50 text-coral-600 font-bold text-xs uppercase tracking-wide mb-3">
        <Sparkles className="w-3.5 h-3.5" />
        Reservation Confirmed
      </span>

      <h1 className="text-3xl sm:text-4xl font-black text-charcoal-900 tracking-tight mb-2">
        You're going to {listing?.address?.city || 'your stay'}!
      </h1>
      <p className="text-stone-500 text-sm mb-8">
        Booking Code: <span className="font-mono font-bold text-charcoal-900">{booking?.code}</span>
      </p>

      {/* Confirmation Card */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-elevated border border-warm-200 text-left mb-8 space-y-6">
        <div className="flex items-center gap-4 pb-6 border-b border-warm-200">
          <img
            src={listing?.photos?.[0]?.url || 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=400&q=80'}
            alt={listing?.title}
            className="w-24 h-20 rounded-2xl object-cover"
          />
          <div>
            <h3 className="font-bold text-base text-charcoal-900">{listing?.title}</h3>
            <p className="text-xs text-stone-500 flex items-center gap-1 mt-1">
              <MapPin className="w-3.5 h-3.5" />
              {listing?.address?.street}, {listing?.address?.city}, {listing?.address?.country}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="p-4 rounded-2xl bg-stone-50 border border-warm-200">
            <span className="text-xs font-bold uppercase text-stone-400">Check-in</span>
            <p className="text-base font-bold text-charcoal-900 mt-1">{booking?.checkIn}</p>
            <p className="text-xs text-stone-500">After {listing?.checkInTime || '3:00 PM'}</p>
          </div>

          <div className="p-4 rounded-2xl bg-stone-50 border border-warm-200">
            <span className="text-xs font-bold uppercase text-stone-400">Check-out</span>
            <p className="text-base font-bold text-charcoal-900 mt-1">{booking?.checkOut}</p>
            <p className="text-xs text-stone-500">Before {listing?.checkOutTime || '11:00 AM'}</p>
          </div>
        </div>

        <div className="pt-2 flex items-center justify-between text-sm">
          <div>
            <p className="font-bold text-charcoal-900">Host: {host?.firstName} {host?.lastName}</p>
            <p className="text-xs text-stone-500">{host?.phone || host?.email}</p>
          </div>
          <Link
            to={`/messages?recipientId=${host?._id}&listingId=${listing?._id}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-warm-200 font-bold text-xs hover:bg-stone-50 transition-colors"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Message Host
          </Link>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
        <Link
          to="/trips"
          className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-charcoal-900 hover:bg-black text-white font-bold text-sm shadow-md transition-all"
        >
          View in My Trips
        </Link>
        <Link
          to="/"
          className="w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-stone-100 hover:bg-stone-200 text-charcoal-900 font-bold text-sm transition-all"
        >
          Explore more stays
        </Link>
      </div>
    </div>
  );
}
