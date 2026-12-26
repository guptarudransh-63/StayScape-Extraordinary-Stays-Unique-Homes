import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, ChevronLeft, ChevronRight, Heart } from 'lucide-react';
import { useWishlistStore } from '../../store/useWishlistStore';
import { useAuth } from '../../context/AuthContext';

export function ListingCard({ listing }) {
  const [currentPhotoIdx, setCurrentPhotoIdx] = useState(0);
  const { isSaved, toggleListing } = useWishlistStore();
  const { isAuthenticated } = useAuth();

  const photos = listing.photos && listing.photos.length > 0
    ? listing.photos
    : [{ url: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80' }];

  const saved = isSaved(listing._id);

  const handlePrev = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentPhotoIdx((prev) => (prev > 0 ? prev - 1 : photos.length - 1));
  };

  const handleNext = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentPhotoIdx((prev) => (prev < photos.length - 1 ? prev + 1 : 0));
  };

  const handleHeartClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      window.location.href = '/login';
      return;
    }
    toggleListing(listing._id);
  };

  const formattedPrice = Math.round(listing.basePrice / 100);

  return (
    <Link
      to={`/rooms/${listing.slug || listing._id}`}
      className="group block flex flex-col focus:outline-none"
    >
      {/* Image Container */}
      <div className="relative aspect-[20/19] w-full overflow-hidden rounded-2xl bg-stone-200">
        <img
          src={photos[currentPhotoIdx]?.url || photos[0]?.url}
          alt={listing.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        {/* Wishlist Heart Button */}
        <button
          onClick={handleHeartClick}
          className="absolute top-3 right-3 p-2 rounded-full transition-transform active:scale-75 focus:outline-none z-10"
          title={saved ? 'Remove from wishlist' : 'Save to wishlist'}
        >
          <Heart
            className={`w-6 h-6 drop-shadow-md transition-colors ${
              saved
                ? 'fill-coral-500 text-coral-500'
                : 'fill-black/30 text-white hover:scale-110'
            }`}
          />
        </button>

        {/* Carousel Prev/Next Buttons (Visible on card hover) */}
        {photos.length > 1 && (
          <>
            <button
              onClick={handlePrev}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 text-charcoal-900 shadow-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:scale-110 hover:bg-white"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={handleNext}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 text-charcoal-900 shadow-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:scale-110 hover:bg-white"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {/* Pagination Dots */}
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-10">
              {photos.slice(0, 5).map((_, idx) => (
                <div
                  key={idx}
                  className={`w-1.5 h-1.5 rounded-full transition-all ${
                    idx === currentPhotoIdx
                      ? 'bg-white w-2.5'
                      : 'bg-white/60'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Listing Metadata */}
      <div className="mt-3 flex flex-col gap-1 text-sm">
        <div className="flex items-center justify-between font-semibold text-charcoal-900">
          <span className="truncate pr-2">
            {listing.address?.city}, {listing.address?.country}
          </span>
          <div className="flex items-center gap-1 text-xs font-semibold flex-shrink-0">
            <Star className="w-3.5 h-3.5 fill-current text-charcoal-900" />
            <span>
              {listing.ratingSummary?.count > 0
                ? listing.ratingSummary.average.toFixed(2)
                : 'New'}
            </span>
          </div>
        </div>

        <p className="text-stone-500 text-xs truncate">{listing.title}</p>
        <p className="text-stone-500 text-xs">
          {listing.bedrooms} bed{listing.bedrooms !== 1 ? 's' : ''} · Up to {listing.maxGuests} guests
        </p>

        <div className="mt-1 flex items-baseline gap-1">
          <span className="font-bold text-base text-charcoal-900">${formattedPrice}</span>
          <span className="text-stone-500 text-xs font-normal">night</span>
        </div>
      </div>
    </Link>
  );
}
