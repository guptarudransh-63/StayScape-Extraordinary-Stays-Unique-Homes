import React, { useState } from 'react';
import { X, Search, MapPin, Calendar, Users, RotateCcw } from 'lucide-react';
import { useSearchStore } from '../../store/useSearchStore';

const POPULAR_DESTINATIONS = [
  'Malibu, United States',
  'Aspen, United States',
  'New York, United States',
  'South Lake Tahoe, United States',
  'Chipping Campden, United Kingdom',
  'Ubud, Indonesia',
];

export function SearchModal({ isOpen, onClose }) {
  const store = useSearchStore();

  const [destination, setDestination] = useState(store.destination);
  const [checkIn, setCheckIn] = useState(store.checkIn);
  const [checkOut, setCheckOut] = useState(store.checkOut);
  const [adults, setAdults] = useState(store.adults);
  const [children, setChildren] = useState(store.children);
  const [minPrice, setMinPrice] = useState(store.minPrice ? store.minPrice / 100 : '');
  const [maxPrice, setMaxPrice] = useState(store.maxPrice ? store.maxPrice / 100 : '');

  if (!isOpen) return null;

  const handleSearch = () => {
    store.setDestination(destination);
    store.setDates(checkIn, checkOut);
    store.setGuests({ adults, children });
    store.setPriceRange(
      minPrice ? Math.round(Number(minPrice) * 100) : '',
      maxPrice ? Math.round(Number(maxPrice) * 100) : ''
    );
    onClose();
  };

  const handleReset = () => {
    store.resetFilters();
    setDestination('');
    setCheckIn('');
    setCheckOut('');
    setAdults(1);
    setChildren(0);
    setMinPrice('');
    setMaxPrice('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-sm flex items-start justify-center p-4 sm:p-6 md:p-20 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-2xl w-full shadow-elevated border border-warm-200 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-warm-200">
          <h2 className="text-xl font-bold text-charcoal-900">Find your next stay</h2>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-stone-100 text-stone-500 hover:text-charcoal-900 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Destination */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
              Where to?
            </label>
            <div className="relative">
              <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
              <input
                type="text"
                placeholder="Search destinations, cities, or countries"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                className="w-full pl-12 pr-4 py-3 rounded-2xl border border-warm-200 focus:outline-none focus:ring-2 focus:ring-coral-500 text-sm font-medium"
              />
            </div>

            {/* Quick chips */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {POPULAR_DESTINATIONS.map((dest) => (
                <button
                  key={dest}
                  type="button"
                  onClick={() => setDestination(dest.split(',')[0])}
                  className="px-3 py-1.5 rounded-full text-xs bg-stone-100 text-stone-700 hover:bg-stone-200 transition-colors font-medium cursor-pointer"
                >
                  {dest}
                </button>
              ))}
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
                Check-in Date
              </label>
              <div className="relative">
                <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
                <input
                  type="date"
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 rounded-2xl border border-warm-200 focus:outline-none focus:ring-2 focus:ring-coral-500 text-sm font-medium"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
                Check-out Date
              </label>
              <div className="relative">
                <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-400" />
                <input
                  type="date"
                  value={checkOut}
                  min={checkIn || undefined}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 rounded-2xl border border-warm-200 focus:outline-none focus:ring-2 focus:ring-coral-500 text-sm font-medium"
                />
              </div>
            </div>
          </div>

          {/* Guests */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
              Who is coming?
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-center justify-between p-3.5 rounded-2xl border border-warm-200">
                <div>
                  <p className="text-sm font-semibold text-charcoal-900">Adults</p>
                  <p className="text-xs text-stone-500">Ages 13 or above</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={adults <= 1}
                    onClick={() => setAdults((prev) => Math.max(1, prev - 1))}
                    className="w-8 h-8 rounded-full border border-warm-200 flex items-center justify-center text-charcoal-900 disabled:opacity-30"
                  >
                    -
                  </button>
                  <span className="text-sm font-semibold w-4 text-center">{adults}</span>
                  <button
                    type="button"
                    onClick={() => setAdults((prev) => prev + 1)}
                    className="w-8 h-8 rounded-full border border-warm-200 flex items-center justify-center text-charcoal-900"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-2xl border border-warm-200">
                <div>
                  <p className="text-sm font-semibold text-charcoal-900">Children</p>
                  <p className="text-xs text-stone-500">Ages 0 to 12</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={children <= 0}
                    onClick={() => setChildren((prev) => Math.max(0, prev - 1))}
                    className="w-8 h-8 rounded-full border border-warm-200 flex items-center justify-center text-charcoal-900 disabled:opacity-30"
                  >
                    -
                  </button>
                  <span className="text-sm font-semibold w-4 text-center">{children}</span>
                  <button
                    type="button"
                    onClick={() => setChildren((prev) => prev + 1)}
                    className="w-8 h-8 rounded-full border border-warm-200 flex items-center justify-center text-charcoal-900"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Price Range */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-2">
              Nightly Price ($ USD)
            </label>
            <div className="grid grid-cols-2 gap-4">
              <input
                type="number"
                placeholder="Min price ($)"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl border border-warm-200 focus:outline-none focus:ring-2 focus:ring-coral-500 text-sm font-medium"
              />
              <input
                type="number"
                placeholder="Max price ($)"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl border border-warm-200 focus:outline-none focus:ring-2 focus:ring-coral-500 text-sm font-medium"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 bg-stone-50 border-t border-warm-200 flex items-center justify-between">
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-1.5 text-sm font-semibold text-stone-600 hover:text-charcoal-900 underline"
          >
            <RotateCcw className="w-4 h-4" />
            Clear all
          </button>

          <button
            type="button"
            onClick={handleSearch}
            className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-coral-500 hover:bg-coral-600 text-white font-bold text-sm shadow-md shadow-coral-500/20 transition-all hover:scale-[1.02] cursor-pointer"
          >
            <Search className="w-4 h-4" />
            Search Stays
          </button>
        </div>
      </div>
    </div>
  );
}
