import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Compass } from 'lucide-react';
import { useWishlistStore } from '../store/useWishlistStore';
import { ListingCard } from '../components/common/ListingCard';
import { useAuth } from '../context/AuthContext';

export function WishlistPage() {
  const { wishlist, isLoading, fetchWishlist } = useWishlistStore();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated) {
      fetchWishlist();
    }
  }, [isAuthenticated]);

  const items = wishlist?.listingIds || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-center gap-3 mb-8">
        <Heart className="w-8 h-8 fill-coral-500 text-coral-500" />
        <h1 className="text-3xl font-black text-charcoal-900 tracking-tight">Wishlists</h1>
      </div>

      {isLoading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="aspect-[20/19] bg-stone-200 rounded-2xl"></div>
          ))}
        </div>
      )}

      {!isLoading && items.length === 0 && (
        <div className="py-24 text-center max-w-sm mx-auto">
          <div className="w-16 h-16 rounded-full bg-stone-100 text-stone-400 flex items-center justify-center mx-auto mb-4">
            <Heart className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-charcoal-900 mb-1">Your wishlist is empty</h3>
          <p className="text-stone-500 text-xs mb-6">
            As you search, tap the heart icon to save your favorite extraordinary places.
          </p>
          <Link
            to="/"
            className="px-6 py-2.5 bg-coral-500 hover:bg-coral-600 text-white font-bold text-sm rounded-xl transition-all shadow-md shadow-coral-500/20"
          >
            Start exploring
          </Link>
        </div>
      )}

      {!isLoading && items.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-10">
          {items.map((listing) => (
            <ListingCard key={listing._id} listing={listing} />
          ))}
        </div>
      )}
    </div>
  );
}
