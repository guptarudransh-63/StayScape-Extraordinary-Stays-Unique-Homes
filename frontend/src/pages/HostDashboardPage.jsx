import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  DollarSign,
  Calendar,
  Home,
  TrendingUp,
  Plus,
  Eye,
  CheckCircle,
  XCircle,
  Clock,
  Sparkles,
  Lock,
  Unlock,
  AlertCircle,
  X,
  MapPin,
  MessageSquare,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { PROPERTY_TYPES, LISTING_CATEGORIES } from '../constants/index.js';

export function HostDashboardPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('overview');
  const [createModalOpen, setCreateModalOpen] = useState(false);

  // New listing form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [propertyType, setPropertyType] = useState('Villa');
  const [category, setCategory] = useState('Beachfront');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('United States');
  const [maxGuests, setMaxGuests] = useState(4);
  const [bedrooms, setBedrooms] = useState(2);
  const [beds, setBeds] = useState(2);
  const [bathrooms, setBathrooms] = useState(2);
  const [basePriceDollars, setBasePriceDollars] = useState(250);
  const [cleaningFeeDollars, setCleaningFeeDollars] = useState(80);
  const [photoUrl, setPhotoUrl] = useState('https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80');
  const [formError, setFormError] = useState('');

  // Calendar blocking state
  const [selectedListingId, setSelectedListingId] = useState('');
  const [blockDate, setBlockDate] = useState('');
  const [overridePrice, setOverridePrice] = useState('');

  // Fetch host dashboard data
  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ['hostDashboard'],
    queryFn: async () => {
      const res = await api.get('/host/dashboard');
      return res.data;
    },
  });

  // Fetch host listings
  const { data: listingsData } = useQuery({
    queryKey: ['hostListings'],
    queryFn: async () => {
      const res = await api.get('/host/listings');
      return res.data.listings;
    },
  });

  // Fetch host reservations
  const { data: reservationsData } = useQuery({
    queryKey: ['hostReservations'],
    queryFn: async () => {
      const res = await api.get('/host/reservations');
      return res.data.reservations;
    },
  });

  const stats = dashboardData?.stats;
  const monthlyEarnings = dashboardData?.monthlyEarnings || [];
  const listings = listingsData || [];
  const reservations = reservationsData || [];

  // Toggle publish mutation
  const togglePublish = async (listingId, isPublished) => {
    try {
      const endpoint = isPublished
        ? `/listings/${listingId}/unpublish`
        : `/listings/${listingId}/publish`;
      await api.post(endpoint);
      queryClient.invalidateQueries({ queryKey: ['hostListings'] });
      queryClient.invalidateQueries({ queryKey: ['hostDashboard'] });
    } catch (e) {
      alert(e.message || 'Operation failed');
    }
  };

  const handleCreateListing = async (e) => {
    e.preventDefault();
    if (!title || !description || !city) {
      setFormError('Please fill in required fields.');
      return;
    }

    try {
      setFormError('');
      const res = await api.post('/listings', {
        title,
        description,
        propertyType,
        category,
        address: { street, city, country },
        maxGuests: Number(maxGuests),
        bedrooms: Number(bedrooms),
        beds: Number(beds),
        bathrooms: Number(bathrooms),
        basePrice: Math.round(Number(basePriceDollars) * 100),
        cleaningFee: Math.round(Number(cleaningFeeDollars) * 100),
        photos: [{ url: photoUrl, isCover: true }],
      });

      // Auto publish
      await api.post(`/listings/${res.data.listing._id}/publish`);

      queryClient.invalidateQueries({ queryKey: ['hostListings'] });
      queryClient.invalidateQueries({ queryKey: ['hostDashboard'] });
      setCreateModalOpen(false);
      alert('Listing created and published successfully!');
    } catch (err) {
      setFormError(err.message || 'Failed to create listing.');
    }
  };

  const handleBlockDate = async (isBlocked) => {
    if (!selectedListingId || !blockDate) {
      alert('Please select a listing and date');
      return;
    }
    try {
      await api.post('/host/calendar/block-dates', {
        listingId: selectedListingId,
        dates: [blockDate],
        isBlocked,
      });
      alert(`Date ${blockDate} ${isBlocked ? 'blocked' : 'unblocked'}!`);
      setBlockDate('');
    } catch (err) {
      alert(err.message || 'Failed to update calendar block');
    }
  };

  const handleSetCustomPrice = async () => {
    if (!selectedListingId || !blockDate || !overridePrice) {
      alert('Please select a listing, date, and price');
      return;
    }
    try {
      await api.post('/host/calendar/price-override', {
        listingId: selectedListingId,
        dates: [blockDate],
        price: Math.round(Number(overridePrice) * 100),
      });
      alert(`Price for ${blockDate} updated to $${overridePrice}!`);
      setOverridePrice('');
    } catch (err) {
      alert(err.message || 'Failed to update price override');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-black text-charcoal-900 tracking-tight">Host Workspace</h1>
          <p className="text-stone-500 text-sm mt-1">
            Manage your properties, review reservation earnings, and adjust live calendar availability.
          </p>
        </div>

        <button
          onClick={() => setCreateModalOpen(true)}
          className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-coral-500 hover:bg-coral-600 text-white font-extrabold text-sm shadow-md shadow-coral-500/20 transition-all hover:scale-[1.02] cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Create New Listing
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-warm-200 mb-8 space-x-8 text-sm font-bold">
        <button
          onClick={() => setActiveTab('overview')}
          className={`pb-3.5 border-b-2 transition-all cursor-pointer ${
            activeTab === 'overview'
              ? 'border-charcoal-900 text-charcoal-900'
              : 'border-transparent text-stone-400 hover:text-stone-600'
          }`}
        >
          Overview & Analytics
        </button>
        <button
          onClick={() => setActiveTab('listings')}
          className={`pb-3.5 border-b-2 transition-all cursor-pointer ${
            activeTab === 'listings'
              ? 'border-charcoal-900 text-charcoal-900'
              : 'border-transparent text-stone-400 hover:text-stone-600'
          }`}
        >
          My Listings ({listings.length})
        </button>
        <button
          onClick={() => setActiveTab('reservations')}
          className={`pb-3.5 border-b-2 transition-all cursor-pointer ${
            activeTab === 'reservations'
              ? 'border-charcoal-900 text-charcoal-900'
              : 'border-transparent text-stone-400 hover:text-stone-600'
          }`}
        >
          Reservations ({reservations.length})
        </button>
        <button
          onClick={() => setActiveTab('calendar')}
          className={`pb-3.5 border-b-2 transition-all cursor-pointer ${
            activeTab === 'calendar'
              ? 'border-charcoal-900 text-charcoal-900'
              : 'border-transparent text-stone-400 hover:text-stone-600'
          }`}
        >
          Calendar & Pricing Rules
        </button>
      </div>

      {/* TAB 1: OVERVIEW & ANALYTICS */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          {/* Metric cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded-3xl shadow-soft border border-warm-200">
              <div className="flex items-center justify-between text-stone-400 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Estimated Earnings
                </span>
                <DollarSign className="w-5 h-5 text-green-600" />
              </div>
              <p className="text-2xl font-black text-charcoal-900">
                ${((stats?.totalEarnings || 0) / 100).toFixed(2)}
              </p>
              <p className="text-xs text-stone-400 mt-1">Net host revenue</p>
            </div>

            <div className="bg-white p-6 rounded-3xl shadow-soft border border-warm-200">
              <div className="flex items-center justify-between text-stone-400 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Confirmed Bookings
                </span>
                <Calendar className="w-5 h-5 text-coral-500" />
              </div>
              <p className="text-2xl font-black text-charcoal-900">
                {stats?.totalBookings || 0}
              </p>
              <p className="text-xs text-stone-400 mt-1">Paid guest stays</p>
            </div>

            <div className="bg-white p-6 rounded-3xl shadow-soft border border-warm-200">
              <div className="flex items-center justify-between text-stone-400 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Occupancy Rate
                </span>
                <TrendingUp className="w-5 h-5 text-blue-600" />
              </div>
              <p className="text-2xl font-black text-charcoal-900">
                {stats?.occupancyRate || 0}%
              </p>
              <p className="text-xs text-stone-400 mt-1">Past 30 days ratio</p>
            </div>

            <div className="bg-white p-6 rounded-3xl shadow-soft border border-warm-200">
              <div className="flex items-center justify-between text-stone-400 mb-2">
                <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                  Active Listings
                </span>
                <Home className="w-5 h-5 text-purple-600" />
              </div>
              <p className="text-2xl font-black text-charcoal-900">
                {stats?.activeListingsCount || 0}
              </p>
              <p className="text-xs text-stone-400 mt-1">Published online</p>
            </div>
          </div>

          {/* Monthly Revenue Chart */}
          <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-soft border border-warm-200">
            <h3 className="font-extrabold text-lg text-charcoal-900 mb-6">
              Monthly Earnings Overview (USD)
            </h3>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyEarnings}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ebebea" vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: '#78716c', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#78716c', fontSize: 12 }} />
                  <Tooltip
                    formatter={(value) => [`$${value}`, 'Net Revenue']}
                    contentStyle={{ borderRadius: '12px', border: '1px solid #ebebea' }}
                  />
                  <Bar dataKey="earnings" fill="#ff385c" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MY LISTINGS */}
      {activeTab === 'listings' && (
        <div className="bg-white rounded-3xl shadow-soft border border-warm-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-50 border-b border-warm-200 text-xs font-extrabold text-stone-500 uppercase tracking-wider">
                <tr>
                  <th className="py-4 px-6">Property</th>
                  <th className="py-4 px-6">Category</th>
                  <th className="py-4 px-6">Base Price</th>
                  <th className="py-4 px-6">Rating</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-warm-200">
                {listings.map((l) => {
                  const isPub = l.status === 'published';
                  return (
                    <tr key={l._id} className="hover:bg-stone-50/50 transition-colors">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-4">
                          <img
                            src={l.photos?.[0]?.url || 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=200&q=80'}
                            alt={l.title}
                            className="w-14 h-14 rounded-xl object-cover"
                          />
                          <div>
                            <p className="font-bold text-charcoal-900 line-clamp-1">{l.title}</p>
                            <p className="text-xs text-stone-400">
                              {l.address?.city}, {l.address?.country}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-stone-600 font-medium">{l.category}</td>
                      <td className="py-4 px-6 font-bold text-charcoal-900">
                        ${Math.round(l.basePrice / 100)} / night
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-1 font-bold text-xs text-charcoal-900">
                          <Star className="w-3.5 h-3.5 fill-current" />
                          <span>{l.ratingSummary?.count > 0 ? l.ratingSummary.average.toFixed(2) : 'New'}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase ${
                            isPub ? 'bg-green-100 text-green-700' : 'bg-stone-100 text-stone-500'
                          }`}
                        >
                          {l.status}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            to={`/rooms/${l.slug || l._id}`}
                            className="p-2 rounded-xl text-stone-500 hover:bg-stone-100 transition-colors"
                            title="View public page"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                          <button
                            onClick={() => togglePublish(l._id, isPub)}
                            className={`px-3 py-1.5 rounded-xl font-bold text-xs transition-colors ${
                              isPub
                                ? 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                                : 'bg-coral-500 text-white hover:bg-coral-600'
                            }`}
                          >
                            {isPub ? 'Unpublish' : 'Publish'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: RESERVATIONS */}
      {activeTab === 'reservations' && (
        <div className="bg-white rounded-3xl shadow-soft border border-warm-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-50 border-b border-warm-200 text-xs font-extrabold text-stone-500 uppercase tracking-wider">
                <tr>
                  <th className="py-4 px-6">Booking Code</th>
                  <th className="py-4 px-6">Guest</th>
                  <th className="py-4 px-6">Property</th>
                  <th className="py-4 px-6">Dates</th>
                  <th className="py-4 px-6">Earnings</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6 text-right">Contact</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-warm-200">
                {reservations.map((r) => (
                  <tr key={r._id} className="hover:bg-stone-50/50 transition-colors">
                    <td className="py-4 px-6 font-mono font-bold text-xs text-charcoal-900">
                      {r.code}
                    </td>
                    <td className="py-4 px-6">
                      <div>
                        <p className="font-bold text-charcoal-900">
                          {r.guestId?.firstName} {r.guestId?.lastName}
                        </p>
                        <p className="text-xs text-stone-400">{r.guestId?.email}</p>
                      </div>
                    </td>
                    <td className="py-4 px-6 font-medium text-stone-700 line-clamp-1">
                      {r.listingId?.title}
                    </td>
                    <td className="py-4 px-6 text-stone-600">
                      {r.checkIn} → {r.checkOut} ({r.totalNights} nights)
                    </td>
                    <td className="py-4 px-6 font-bold text-green-700">
                      ${((r.priceBreakdown?.totalPayable - r.priceBreakdown?.serviceFee) / 100).toFixed(2)}
                    </td>
                    <td className="py-4 px-6">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          r.status === 'confirmed'
                            ? 'bg-green-100 text-green-700'
                            : r.status === 'completed'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-stone-100 text-stone-600'
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <Link
                        to={`/messages?recipientId=${r.guestId?._id}&listingId=${r.listingId?._id}&bookingId=${r._id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-warm-200 text-xs font-bold text-charcoal-900 hover:bg-stone-100"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        Message
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: CALENDAR & PRICING RULES */}
      {activeTab === 'calendar' && (
        <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-soft border border-warm-200 space-y-6">
          <h3 className="font-extrabold text-xl text-charcoal-900">
            Host Date Blocking & Custom Nightly Pricing
          </h3>
          <p className="text-stone-500 text-xs">
            Block specific dates for maintenance or set custom seasonal prices for special events.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
            <div>
              <label className="block text-xs font-bold uppercase text-stone-500 mb-2">
                1. Select Property
              </label>
              <select
                value={selectedListingId}
                onChange={(e) => setSelectedListingId(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl border border-warm-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-coral-500"
              >
                <option value="">-- Choose Listing --</option>
                {listings.map((l) => (
                  <option key={l._id} value={l._id}>
                    {l.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-stone-500 mb-2">
                2. Select Date
              </label>
              <input
                type="date"
                value={blockDate}
                onChange={(e) => setBlockDate(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl border border-warm-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-coral-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-stone-500 mb-2">
                3. Action
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleBlockDate(true)}
                  className="flex-1 py-3 rounded-2xl bg-stone-900 text-white font-bold text-xs flex items-center justify-center gap-1 hover:bg-black"
                >
                  <Lock className="w-3.5 h-3.5" /> Block Date
                </button>
                <button
                  type="button"
                  onClick={() => handleBlockDate(false)}
                  className="flex-1 py-3 rounded-2xl bg-stone-100 text-charcoal-900 font-bold text-xs flex items-center justify-center gap-1 hover:bg-stone-200"
                >
                  <Unlock className="w-3.5 h-3.5" /> Unblock
                </button>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-warm-200 max-w-sm">
            <label className="block text-xs font-bold uppercase text-stone-500 mb-2">
              Set Custom Price for Selected Date ($ USD)
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                placeholder="e.g. 350"
                value={overridePrice}
                onChange={(e) => setOverridePrice(e.target.value)}
                className="flex-1 px-4 py-3 rounded-2xl border border-warm-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-coral-500"
              />
              <button
                type="button"
                onClick={handleSetCustomPrice}
                className="px-5 py-3 rounded-2xl bg-coral-500 hover:bg-coral-600 text-white font-bold text-xs"
              >
                Apply Price
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CREATE NEW LISTING MODAL */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleCreateListing}
            className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-elevated border border-warm-200 space-y-6 my-8 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-4 border-b border-warm-200">
              <h2 className="text-xl font-extrabold text-charcoal-900">Create a New Property</h2>
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && <p className="text-xs text-red-600 font-bold">{formError}</p>}

            <div>
              <label className="block text-xs font-bold uppercase text-stone-500 mb-1.5">Title</label>
              <input
                type="text"
                placeholder="e.g. Seaside Mid-Century Sanctuary"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-warm-200 text-sm focus:outline-none focus:ring-2 focus:ring-coral-500"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-stone-500 mb-1.5">Property Type</label>
                <select
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-warm-200 text-sm focus:outline-none focus:ring-2 focus:ring-coral-500"
                >
                  {['House', 'Apartment', 'Villa', 'Cabin', 'Loft', 'Chalet', 'Cottage'].map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-stone-500 mb-1.5">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-warm-200 text-sm focus:outline-none focus:ring-2 focus:ring-coral-500"
                >
                  {['Beachfront', 'Cabins', 'Iconic cities', 'Countryside', 'Luxury', 'Lakefront', 'Mountains'].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-stone-500 mb-1.5">Description</label>
              <textarea
                placeholder="Tell guests about your space, neighborhood, and special amenities..."
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-warm-200 text-sm focus:outline-none focus:ring-2 focus:ring-coral-500"
                required
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-stone-500 mb-1.5">City</label>
                <input
                  type="text"
                  placeholder="e.g. Malibu"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-warm-200 text-sm focus:outline-none focus:ring-2 focus:ring-coral-500"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-stone-500 mb-1.5">Street Address</label>
                <input
                  type="text"
                  placeholder="e.g. 120 Ocean Ave"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-warm-200 text-sm focus:outline-none focus:ring-2 focus:ring-coral-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-stone-500 mb-1.5">Country</label>
                <input
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-warm-200 text-sm focus:outline-none focus:ring-2 focus:ring-coral-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-stone-500 mb-1.5">Max Guests</label>
                <input
                  type="number"
                  min="1"
                  value={maxGuests}
                  onChange={(e) => setMaxGuests(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-warm-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-stone-500 mb-1.5">Bedrooms</label>
                <input
                  type="number"
                  min="0"
                  value={bedrooms}
                  onChange={(e) => setBedrooms(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-warm-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-stone-500 mb-1.5">Beds</label>
                <input
                  type="number"
                  min="1"
                  value={beds}
                  onChange={(e) => setBeds(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-warm-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-stone-500 mb-1.5">Bathrooms</label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  value={bathrooms}
                  onChange={(e) => setBathrooms(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-warm-200 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase text-stone-500 mb-1.5">
                  Base Price ($ USD/night)
                </label>
                <input
                  type="number"
                  min="10"
                  value={basePriceDollars}
                  onChange={(e) => setBasePriceDollars(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-warm-200 text-sm focus:outline-none focus:ring-2 focus:ring-coral-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-stone-500 mb-1.5">
                  Cleaning Fee ($ USD)
                </label>
                <input
                  type="number"
                  min="0"
                  value={cleaningFeeDollars}
                  onChange={(e) => setCleaningFeeDollars(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-warm-200 text-sm focus:outline-none focus:ring-2 focus:ring-coral-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-stone-500 mb-1.5">
                Cover Photo URL
              </label>
              <input
                type="url"
                value={photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-warm-200 text-sm focus:outline-none focus:ring-2 focus:ring-coral-500"
                required
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-warm-200">
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="px-5 py-2.5 rounded-xl text-xs font-bold text-stone-600 hover:bg-stone-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-coral-500 hover:bg-coral-600 text-white font-bold text-xs shadow-md shadow-coral-500/20"
              >
                Create and Publish
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
