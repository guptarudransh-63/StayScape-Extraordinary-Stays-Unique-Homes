import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Calendar,
  MapPin,
  Clock,
  Star,
  MessageSquare,
  AlertCircle,
  X,
  CheckCircle,
  ChevronRight,
} from 'lucide-react';
import { api } from '../api/client';

export function GuestTripsPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('upcoming');
  const [cancelModalBooking, setCancelModalBooking] = useState(null);
  const [cancelRefundQuote, setCancelRefundQuote] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelLoading, setCancelLoading] = useState(false);

  // Review modal state
  const [reviewModalBooking, setReviewModalBooking] = useState(null);
  const [rating, setRating] = useState(5);
  const [cleanliness, setCleanliness] = useState(5);
  const [accuracy, setAccuracy] = useState(5);
  const [communication, setCommunication] = useState(5);
  const [location, setLocation] = useState(5);
  const [value, setValue] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState('');

  const { data: bookingsData, isLoading } = useQuery({
    queryKey: ['myTrips'],
    queryFn: async () => {
      const res = await api.get('/bookings/my-trips');
      return res.data.bookings;
    },
  });

  const bookings = bookingsData || [];

  // Filter bookings into categories
  const now = new Date().toISOString().split('T')[0];
  const upcomingTrips = bookings.filter(
    (b) => (b.status === 'confirmed' || b.status === 'pending_payment') && b.checkOut >= now
  );
  const pastTrips = bookings.filter(
    (b) => b.status === 'completed' || ((b.status === 'confirmed' || b.status === 'completed') && b.checkOut < now)
  );
  const cancelledTrips = bookings.filter(
    (b) => b.status === 'cancelled' || b.status === 'expired'
  );

  const displayedTrips =
    activeTab === 'upcoming'
      ? upcomingTrips
      : activeTab === 'past'
      ? pastTrips
      : cancelledTrips;

  // Handle opening cancellation modal and previewing refund
  const openCancelModal = async (booking) => {
    setCancelModalBooking(booking);
    setCancelReason('');
    try {
      const res = await api.get(`/bookings/${booking._id}/refund-quote`);
      setCancelRefundQuote(res.data.refundQuote);
    } catch (e) {
      setCancelRefundQuote(null);
    }
  };

  const confirmCancel = async () => {
    if (!cancelModalBooking) return;
    try {
      setCancelLoading(true);
      await api.post(`/bookings/${cancelModalBooking._id}/cancel`, {
        reason: cancelReason,
      });
      queryClient.invalidateQueries({ queryKey: ['myTrips'] });
      setCancelModalBooking(null);
    } catch (err) {
      alert(err.message || 'Failed to cancel reservation');
    } finally {
      setCancelLoading(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) {
      setReviewError('Please write a brief comment.');
      return;
    }

    try {
      setReviewError('');
      await api.post('/reviews', {
        bookingId: reviewModalBooking._id,
        rating,
        cleanliness,
        accuracy,
        communication,
        location,
        value,
        comment,
      });
      setReviewSuccess('Review published successfully!');
      queryClient.invalidateQueries({ queryKey: ['myTrips'] });
      setTimeout(() => {
        setReviewModalBooking(null);
        setReviewSuccess('');
        setComment('');
      }, 1500);
    } catch (err) {
      setReviewError(err.message || 'Could not submit review.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-3xl font-black text-charcoal-900 tracking-tight mb-8">Trips</h1>

      {/* Tabs */}
      <div className="flex border-b border-warm-200 mb-8 space-x-8 text-sm font-bold">
        <button
          onClick={() => setActiveTab('upcoming')}
          className={`pb-3.5 border-b-2 transition-all cursor-pointer ${
            activeTab === 'upcoming'
              ? 'border-charcoal-900 text-charcoal-900'
              : 'border-transparent text-stone-400 hover:text-stone-600'
          }`}
        >
          Upcoming ({upcomingTrips.length})
        </button>
        <button
          onClick={() => setActiveTab('past')}
          className={`pb-3.5 border-b-2 transition-all cursor-pointer ${
            activeTab === 'past'
              ? 'border-charcoal-900 text-charcoal-900'
              : 'border-transparent text-stone-400 hover:text-stone-600'
          }`}
        >
          Past stays ({pastTrips.length})
        </button>
        <button
          onClick={() => setActiveTab('cancelled')}
          className={`pb-3.5 border-b-2 transition-all cursor-pointer ${
            activeTab === 'cancelled'
              ? 'border-charcoal-900 text-charcoal-900'
              : 'border-transparent text-stone-400 hover:text-stone-600'
          }`}
        >
          Cancelled ({cancelledTrips.length})
        </button>
      </div>

      {/* Loading */}
      {isLoading && (
        <div className="space-y-4 animate-pulse">
          <div className="h-44 bg-stone-200 rounded-3xl"></div>
          <div className="h-44 bg-stone-200 rounded-3xl"></div>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && displayedTrips.length === 0 && (
        <div className="py-20 text-center max-w-sm mx-auto">
          <div className="w-16 h-16 rounded-full bg-stone-100 text-stone-400 flex items-center justify-center mx-auto mb-4">
            <Calendar className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-charcoal-900 mb-1">No trips booked... yet!</h3>
          <p className="text-stone-500 text-xs mb-6">
            Time to dust off your bags and start planning your next great adventure.
          </p>
          <Link
            to="/"
            className="px-6 py-2.5 bg-coral-500 hover:bg-coral-600 text-white font-bold text-sm rounded-xl transition-all shadow-md shadow-coral-500/20"
          >
            Start searching
          </Link>
        </div>
      )}

      {/* Trips List */}
      {!isLoading && displayedTrips.length > 0 && (
        <div className="space-y-6">
          {displayedTrips.map((b) => {
            const listing = b.listingId;
            const host = b.hostId;
            const isConfirmed = b.status === 'confirmed';
            const isCompleted = b.status === 'completed' || (b.status === 'confirmed' && b.checkOut < now);

            return (
              <div
                key={b._id}
                className="bg-white rounded-3xl p-6 shadow-soft border border-warm-200 flex flex-col md:flex-row gap-6 items-start md:items-center justify-between"
              >
                <div className="flex items-center gap-5">
                  <img
                    src={listing?.photos?.[0]?.url || 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=400&q=80'}
                    alt={listing?.title}
                    className="w-28 h-28 rounded-2xl object-cover flex-shrink-0"
                  />
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide ${
                          b.status === 'confirmed'
                            ? 'bg-green-100 text-green-700'
                            : b.status === 'completed'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-stone-100 text-stone-600'
                        }`}
                      >
                        {b.status.replace('_', ' ')}
                      </span>
                      <span className="text-xs text-stone-400 font-mono">Code: {b.code}</span>
                    </div>

                    <h3 className="font-extrabold text-base text-charcoal-900 mb-1">
                      {listing?.title}
                    </h3>
                    <p className="text-xs text-stone-500 flex items-center gap-1 mb-2">
                      <MapPin className="w-3.5 h-3.5" />
                      {listing?.address?.city}, {listing?.address?.country}
                    </p>

                    <p className="text-xs font-semibold text-charcoal-900">
                      {b.checkIn} → {b.checkOut} ({b.totalNights} nights)
                    </p>
                    <p className="text-xs text-stone-500 mt-0.5">
                      Total paid: ${(b.priceBreakdown?.totalPayable / 100).toFixed(2)}
                    </p>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap md:flex-col items-stretch gap-2.5 w-full md:w-auto">
                  <Link
                    to={`/rooms/${listing?.slug || listing?._id}`}
                    className="px-4 py-2 rounded-xl border border-warm-200 text-xs font-bold text-charcoal-900 hover:bg-stone-50 transition-colors text-center"
                  >
                    View Listing
                  </Link>

                  <Link
                    to={`/messages?recipientId=${host?._id}&listingId=${listing?._id}&bookingId=${b._id}`}
                    className="px-4 py-2 rounded-xl border border-warm-200 text-xs font-bold text-charcoal-900 hover:bg-stone-50 transition-colors flex items-center justify-center gap-1.5"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    Message Host
                  </Link>

                  {/* Review Button for completed stays */}
                  {isCompleted && !b.reviewSubmitted && (
                    <button
                      onClick={() => setReviewModalBooking(b)}
                      className="px-4 py-2 rounded-xl bg-coral-500 hover:bg-coral-600 text-white text-xs font-bold shadow-sm transition-all"
                    >
                      Write a Review
                    </button>
                  )}

                  {b.reviewSubmitted && (
                    <span className="text-xs text-green-600 font-semibold text-center flex items-center justify-center gap-1">
                      <CheckCircle className="w-3.5 h-3.5" /> Review submitted
                    </span>
                  )}

                  {/* Cancel Button */}
                  {isConfirmed && (
                    <button
                      onClick={() => openCancelModal(b)}
                      className="px-4 py-2 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 border border-red-200 transition-colors"
                    >
                      Cancel Reservation
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Cancellation Modal with Real-time Refund Quote */}
      {cancelModalBooking && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-elevated border border-warm-200 space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-warm-200">
              <h3 className="font-extrabold text-xl text-charcoal-900">Cancel Reservation</h3>
              <button
                onClick={() => setCancelModalBooking(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-stone-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-stone-600">
              Are you sure you want to cancel your reservation for{' '}
              <span className="font-bold text-charcoal-900">{cancelModalBooking.listingId?.title}</span>?
            </p>

            {cancelRefundQuote && (
              <div className="p-4 rounded-2xl bg-stone-50 border border-warm-200 text-sm space-y-2">
                <p className="font-bold text-charcoal-900">Refund Summary</p>
                <p className="text-xs text-stone-500">{cancelRefundQuote.reason}</p>
                <div className="pt-2 border-t border-warm-200 flex items-center justify-between font-black text-base text-green-700">
                  <span>Eligible Refund</span>
                  <span>${(cancelRefundQuote.refundAmount / 100).toFixed(2)}</span>
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase text-stone-500 mb-1.5">
                Reason for cancellation
              </label>
              <textarea
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Let the host know why plans changed..."
                rows={3}
                className="w-full p-3 rounded-xl border border-warm-200 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-warm-200">
              <button
                type="button"
                onClick={() => setCancelModalBooking(null)}
                className="px-5 py-2.5 rounded-xl text-xs font-bold text-stone-600 hover:bg-stone-100"
              >
                Keep Reservation
              </button>
              <button
                type="button"
                disabled={cancelLoading}
                onClick={confirmCancel}
                className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-md transition-all disabled:opacity-50"
              >
                {cancelLoading ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Review Submission Modal */}
      {reviewModalBooking && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleReviewSubmit}
            className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-elevated border border-warm-200 space-y-5"
          >
            <div className="flex items-center justify-between pb-3 border-b border-warm-200">
              <h3 className="font-extrabold text-xl text-charcoal-900">Review your stay</h3>
              <button
                type="button"
                onClick={() => setReviewModalBooking(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-stone-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-stone-500">
              Stayed at <span className="font-bold text-charcoal-900">{reviewModalBooking.listingId?.title}</span>
            </p>

            {/* Overall Rating Stars */}
            <div>
              <label className="block text-xs font-bold uppercase text-stone-500 mb-2">Overall Rating</label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star
                    key={s}
                    onClick={() => setRating(s)}
                    className={`w-7 h-7 cursor-pointer transition-colors ${
                      s <= rating ? 'fill-coral-500 text-coral-500' : 'text-stone-300'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Sub-ratings sliders */}
            <div className="grid grid-cols-2 gap-4 text-xs font-medium text-charcoal-900">
              <div>
                <label className="block mb-1">Cleanliness ({cleanliness}/5)</label>
                <input
                  type="range"
                  min="1"
                  max="5"
                  value={cleanliness}
                  onChange={(e) => setCleanliness(Number(e.target.value))}
                  className="w-full accent-coral-500"
                />
              </div>
              <div>
                <label className="block mb-1">Accuracy ({accuracy}/5)</label>
                <input
                  type="range"
                  min="1"
                  max="5"
                  value={accuracy}
                  onChange={(e) => setAccuracy(Number(e.target.value))}
                  className="w-full accent-coral-500"
                />
              </div>
              <div>
                <label className="block mb-1">Communication ({communication}/5)</label>
                <input
                  type="range"
                  min="1"
                  max="5"
                  value={communication}
                  onChange={(e) => setCommunication(Number(e.target.value))}
                  className="w-full accent-coral-500"
                />
              </div>
              <div>
                <label className="block mb-1">Location ({location}/5)</label>
                <input
                  type="range"
                  min="1"
                  max="5"
                  value={location}
                  onChange={(e) => setLocation(Number(e.target.value))}
                  className="w-full accent-coral-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-stone-500 mb-1.5">
                Your Public Review
              </label>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Describe your experience, the property, and the host..."
                rows={4}
                className="w-full p-3 rounded-xl border border-warm-200 text-sm focus:outline-none focus:ring-2 focus:ring-coral-500"
              />
            </div>

            {reviewError && <p className="text-xs text-red-600 font-bold">{reviewError}</p>}
            {reviewSuccess && <p className="text-xs text-green-600 font-bold">{reviewSuccess}</p>}

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-warm-200">
              <button
                type="button"
                onClick={() => setReviewModalBooking(null)}
                className="px-5 py-2.5 rounded-xl text-xs font-bold text-stone-600 hover:bg-stone-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-coral-500 hover:bg-coral-600 text-white text-xs font-bold shadow-md shadow-coral-500/20"
              >
                Submit Review
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
