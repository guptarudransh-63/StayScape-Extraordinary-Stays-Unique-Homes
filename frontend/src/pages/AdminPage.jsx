import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Shield, Users, Home, DollarSign, Activity, CheckCircle, Ban } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export function AdminPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: metricsData } = useQuery({
    queryKey: ['adminMetrics'],
    queryFn: async () => {
      const res = await api.get('/admin/metrics');
      return res.data.metrics;
    },
  });

  const { data: listingsData } = useQuery({
    queryKey: ['adminListings'],
    queryFn: async () => {
      const res = await api.get('/admin/listings?limit=50');
      return res.data.listings;
    },
  });

  const { data: usersData } = useQuery({
    queryKey: ['adminUsers'],
    queryFn: async () => {
      const res = await api.get('/admin/users?limit=50');
      return res.data.users;
    },
  });

  const metrics = metricsData || {};
  const listings = listingsData || [];
  const users = usersData || [];

  const handleModerate = async (listingId, newStatus) => {
    try {
      await api.post(`/admin/listings/${listingId}/moderate`, { status: newStatus });
      queryClient.invalidateQueries({ queryKey: ['adminListings'] });
      queryClient.invalidateQueries({ queryKey: ['adminMetrics'] });
    } catch (err) {
      alert(err.message || 'Moderation action failed');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 rounded-2xl bg-purple-600 text-white flex items-center justify-center shadow-md">
          <Shield className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-3xl font-black text-charcoal-900 tracking-tight">Platform Administration</h1>
          <p className="text-stone-500 text-xs">System oversight, content moderation, and marketplace statistics.</p>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
        <div className="bg-white p-6 rounded-3xl shadow-soft border border-warm-200">
          <div className="flex items-center justify-between text-stone-400 mb-2">
            <span className="text-xs font-bold uppercase text-stone-500">Gross Booking Volume</span>
            <DollarSign className="w-5 h-5 text-green-600" />
          </div>
          <p className="text-2xl font-black text-charcoal-900">
            ${((metrics.grossVolume || 0) / 100).toFixed(2)}
          </p>
          <p className="text-xs text-stone-400 mt-1">Platform gross merchandise volume</p>
        </div>

        <div className="bg-white p-6 rounded-3xl shadow-soft border border-warm-200">
          <div className="flex items-center justify-between text-stone-400 mb-2">
            <span className="text-xs font-bold uppercase text-stone-500">Platform Revenue</span>
            <DollarSign className="w-5 h-5 text-purple-600" />
          </div>
          <p className="text-2xl font-black text-charcoal-900">
            ${((metrics.platformRevenue || 0) / 100).toFixed(2)}
          </p>
          <p className="text-xs text-stone-400 mt-1">Total collected service fees</p>
        </div>

        <div className="bg-white p-6 rounded-3xl shadow-soft border border-warm-200">
          <div className="flex items-center justify-between text-stone-400 mb-2">
            <span className="text-xs font-bold uppercase text-stone-500">Total Users</span>
            <Users className="w-5 h-5 text-blue-600" />
          </div>
          <p className="text-2xl font-black text-charcoal-900">{metrics.totalUsers || 0}</p>
          <p className="text-xs text-stone-400 mt-1">Registered accounts</p>
        </div>

        <div className="bg-white p-6 rounded-3xl shadow-soft border border-warm-200">
          <div className="flex items-center justify-between text-stone-400 mb-2">
            <span className="text-xs font-bold uppercase text-stone-500">Total Listings</span>
            <Home className="w-5 h-5 text-coral-500" />
          </div>
          <p className="text-2xl font-black text-charcoal-900">{metrics.totalListings || 0}</p>
          <p className="text-xs text-stone-400 mt-1">Created properties</p>
        </div>
      </div>

      {/* Listing Moderation Table */}
      <div className="bg-white rounded-3xl shadow-soft border border-warm-200 overflow-hidden mb-12">
        <div className="p-6 border-b border-warm-200 bg-stone-50/50 flex items-center justify-between">
          <h2 className="font-extrabold text-base text-charcoal-900">Listing Moderation Queue</h2>
          <span className="text-xs text-stone-500">{listings.length} listings registered</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-50 border-b border-warm-200 text-xs font-extrabold text-stone-500 uppercase tracking-wider">
              <tr>
                <th className="py-4 px-6">Property</th>
                <th className="py-4 px-6">Host</th>
                <th className="py-4 px-6">Category</th>
                <th className="py-4 px-6">Status</th>
                <th className="py-4 px-6 text-right">Moderation Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-warm-200">
              {listings.map((l) => (
                <tr key={l._id} className="hover:bg-stone-50/50 transition-colors">
                  <td className="py-4 px-6 font-bold text-charcoal-900">{l.title}</td>
                  <td className="py-4 px-6 text-stone-600">
                    {l.hostId?.firstName} {l.hostId?.lastName} ({l.hostId?.email})
                  </td>
                  <td className="py-4 px-6 text-stone-600 font-medium">{l.category}</td>
                  <td className="py-4 px-6">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase ${
                        l.status === 'published'
                          ? 'bg-green-100 text-green-700'
                          : l.status === 'archived'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-stone-100 text-stone-600'
                      }`}
                    >
                      {l.status}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {l.status !== 'published' && (
                        <button
                          onClick={() => handleModerate(l._id, 'published')}
                          className="px-3 py-1.5 rounded-xl bg-green-50 text-green-700 hover:bg-green-100 font-bold text-xs"
                        >
                          Approve
                        </button>
                      )}
                      {l.status !== 'archived' && (
                        <button
                          onClick={() => handleModerate(l._id, 'archived')}
                          className="px-3 py-1.5 rounded-xl bg-red-50 text-red-700 hover:bg-red-100 font-bold text-xs"
                        >
                          Archive
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-3xl shadow-soft border border-warm-200 overflow-hidden">
        <div className="p-6 border-b border-warm-200 bg-stone-50/50">
          <h2 className="font-extrabold text-base text-charcoal-900">User Accounts</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-50 border-b border-warm-200 text-xs font-extrabold text-stone-500 uppercase tracking-wider">
              <tr>
                <th className="py-4 px-6">User</th>
                <th className="py-4 px-6">Email</th>
                <th className="py-4 px-6">Role</th>
                <th className="py-4 px-6">Host Status</th>
                <th className="py-4 px-6">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-warm-200">
              {users.map((u) => (
                <tr key={u._id} className="hover:bg-stone-50/50 transition-colors">
                  <td className="py-4 px-6 font-bold text-charcoal-900">
                    {u.firstName} {u.lastName}
                  </td>
                  <td className="py-4 px-6 text-stone-600">{u.email}</td>
                  <td className="py-4 px-6">
                    <span className="px-2.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase bg-stone-100 text-stone-700">
                      {u.role}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-stone-600 font-medium">
                    {u.isHost ? 'Active Host' : 'Guest'}
                  </td>
                  <td className="py-4 px-6 text-stone-400 text-xs">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
