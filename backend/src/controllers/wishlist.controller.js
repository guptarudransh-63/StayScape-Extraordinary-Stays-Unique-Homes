import { Wishlist } from '../models/Wishlist.js';

export async function getWishlists(req, res, next) {
  try {
    const userId = req.user._id;
    let wishlist = await Wishlist.findOne({ userId }).populate({
      path: 'listingIds',
      populate: { path: 'hostId', select: 'firstName lastName avatarUrl' },
    });

    if (!wishlist) {
      wishlist = await Wishlist.create({ userId, name: 'My Wishlist', listingIds: [] });
    }

    return res.status(200).json({
      success: true,
      data: { wishlist },
    });
  } catch (err) {
    next(err);
  }
}

export async function toggleWishlist(req, res, next) {
  try {
    const userId = req.user._id;
    const { listingId } = req.body;

    let wishlist = await Wishlist.findOne({ userId });
    if (!wishlist) {
      wishlist = new Wishlist({ userId, name: 'My Wishlist', listingIds: [] });
    }

    const index = wishlist.listingIds.findIndex((id) => id.toString() === listingId.toString());
    let inWishlist = false;

    if (index > -1) {
      wishlist.listingIds.splice(index, 1);
      inWishlist = false;
    } else {
      wishlist.listingIds.push(listingId);
      inWishlist = true;
    }

    await wishlist.save();

    return res.status(200).json({
      success: true,
      data: { inWishlist, listingIds: wishlist.listingIds },
    });
  } catch (err) {
    next(err);
  }
}
