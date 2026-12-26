import { create } from 'zustand';
import { api } from '../api/client';

export const useWishlistStore = create((set, get) => ({
  savedListingIds: new Set(),
  wishlist: null,
  isLoading: false,

  fetchWishlist: async () => {
    try {
      set({ isLoading: true });
      const res = await api.get('/wishlists');
      const listingIds = res.data.wishlist.listingIds.map((item) =>
        typeof item === 'object' ? item._id : item
      );
      set({
        wishlist: res.data.wishlist,
        savedListingIds: new Set(listingIds),
      });
    } catch (e) {
      // Ignore if not logged in
    } finally {
      set({ isLoading: false });
    }
  },

  toggleListing: async (listingId) => {
    const current = get().savedListingIds;
    const isSaved = current.has(listingId);
    const updated = new Set(current);

    if (isSaved) {
      updated.delete(listingId);
    } else {
      updated.add(listingId);
    }

    set({ savedListingIds: updated });

    try {
      await api.post('/wishlists/toggle', { listingId });
    } catch (e) {
      // Revert on error
      set({ savedListingIds: current });
    }
  },

  isSaved: (listingId) => {
    return get().savedListingIds.has(listingId);
  },
}));
