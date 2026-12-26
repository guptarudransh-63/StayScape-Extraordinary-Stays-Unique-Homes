import React, { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import { useSearchStore } from '../store/useSearchStore';
import { useWishlistStore } from '../store/useWishlistStore';
import { useAuth } from '../context/AuthContext';
import { CategoryBar } from '../components/common/CategoryBar';
import { ListingCard } from '../components/common/ListingCard';
import { Search, RotateCcw, Home } from 'lucide-react';

export function DiscoverPage({ onOpenSearch }) {
  const store = useSearchStore();
  const { isAuthenticated } = useAuth();
  const { fetchWishlist } = useWishlistStore();

  useEffect(() => {
    if (isAuthenticated) {
      fetchWishlist();
    }
  }, [isAuthenticated]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: [
      'listings',
      store.category,
      store.destination,
      store.checkIn,
      store.checkOut,
      store.adults,
      store.children,
      store.minPrice,
      store.maxPrice,
      store.sort,
    ],
    queryFn: async () => {
      const params = {};
      if (store.category && store.category !== 'All') params.category = store.category;
      if (store.destination) params.destination = store.destination;
      if (store.checkIn) params.checkIn = store.checkIn;
      if (store.checkOut) params.checkOut = store.checkOut;
      if (store.adults || store.children) params.guests = store.adults + store.children;
      if (store.minPrice) params.minPrice = store.minPrice;
      if (store.maxPrice) params.maxPrice = store.maxPrice;
      if (store.sort) params.sort = store.sort;

      const res = await api.get('/listings', { params });
      return res.data;
    },
  });

  const listings = data?.listings || [];
  const hasActiveFilters = Boolean(
    store.destination || store.checkIn || store.checkOut || store.minPrice || store.maxPrice || store.category !== 'All'
  );

  return (
    <div>
      <CategoryBar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Active Filter Pills Banner */}
        {hasActiveFilters && (
          <div className="mb-6 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-stone-500">Filters:</span>
            {store.destination && (
              <span className="px-3 py-1 bg-stone-100 rounded-full font-medium text-charcoal-900">
                Location: {store.destination}
              </span>
            )}
            {store.checkIn && store.checkOut && (
              <span className="px-3 py-1 bg-stone-100 rounded-full font-medium text-charcoal-900">
                Dates: {store.checkIn} to {store.checkOut}
              </span>
            )}
            {store.category !== 'All' && (
              <span className="px-3 py-1 bg-stone-100 rounded-full font-medium text-charcoal-900">
                Category: {store.category}
              </span>
            )}
            <button
              onClick={() => store.resetFilters()}
              className="flex items-center gap-1 text-coral-600 hover:text-coral-700 font-bold ml-2 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset all
            </button>
          </div>
        )}

        {/* Loading Skeletons */}
        {isLoading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-10">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div key={i} className="animate-pulse flex flex-col gap-3">
                <div className="aspect-[20/19] bg-stone-200 rounded-2xl"></div>
                <div className="h-4 bg-stone-200 rounded w-3/4"></div>
                <div className="h-3 bg-stone-200 rounded w-1/2"></div>
                <div className="h-4 bg-stone-200 rounded w-1/3"></div>
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {isError && (
          <div className="py-20 text-center">
            <p className="text-red-500 font-semibold mb-2">Failed to load listings</p>
            <button
              onClick={() => refetch()}
              className="px-4 py-2 bg-coral-500 text-white rounded-xl text-sm font-semibold"
            >
              Try again
            </button>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !isError && listings.length === 0 && (
          <div className="py-24 text-center max-w-md mx-auto">
            <div className="w-16 h-16 rounded-full bg-stone-100 text-stone-400 flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-charcoal-900 mb-2">No exact matches found</h3>
            <p className="text-stone-500 text-sm mb-6">
              Try changing or clearing some of your dates or destination filters to discover more extraordinary stays.
            </p>
            <button
              onClick={() => {
                store.resetFilters();
                onOpenSearch();
              }}
              className="px-6 py-2.5 bg-charcoal-900 hover:bg-black text-white font-semibold text-sm rounded-xl transition-colors cursor-pointer"
            >
              Clear filters and search again
            </button>
          </div>
        )}

        {/* Listing Grid */}
        {!isLoading && !isError && listings.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-6 gap-y-10">
            {listings.map((listing) => (
              <ListingCard key={listing._id} listing={listing} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
