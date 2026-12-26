import { create } from 'zustand';

export const useSearchStore = create((set) => ({
  destination: '',
  checkIn: '',
  checkOut: '',
  adults: 1,
  children: 0,
  infants: 0,
  pets: 0,
  category: 'All',
  propertyType: '',
  minPrice: '',
  maxPrice: '',
  amenities: [],
  sort: 'recommended',

  setDestination: (destination) => set({ destination }),
  setDates: (checkIn, checkOut) => set({ checkIn, checkOut }),
  setGuests: ({ adults, children, infants, pets }) =>
    set((state) => ({
      adults: adults !== undefined ? adults : state.adults,
      children: children !== undefined ? children : state.children,
      infants: infants !== undefined ? infants : state.infants,
      pets: pets !== undefined ? pets : state.pets,
    })),
  setCategory: (category) => set({ category }),
  setPropertyType: (propertyType) => set({ propertyType }),
  setPriceRange: (minPrice, maxPrice) => set({ minPrice, maxPrice }),
  toggleAmenity: (amenity) =>
    set((state) => {
      const exists = state.amenities.includes(amenity);
      return {
        amenities: exists
          ? state.amenities.filter((a) => a !== amenity)
          : [...state.amenities, amenity],
      };
    }),
  setSort: (sort) => set({ sort }),
  resetFilters: () =>
    set({
      destination: '',
      checkIn: '',
      checkOut: '',
      adults: 1,
      children: 0,
      infants: 0,
      pets: 0,
      category: 'All',
      propertyType: '',
      minPrice: '',
      maxPrice: '',
      amenities: [],
      sort: 'recommended',
    }),
}));
