import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Compass,
  Heart,
  Briefcase,
  MessageSquare,
  User,
  Menu,
  Shield,
  PlusCircle,
  LogOut,
  Search,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function Navbar({ onOpenSearch }) {
  const { user, isAuthenticated, isHost, isAdmin, logout, becomeHost } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    setDropdownOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-warm-200 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-xl bg-coral-500 flex items-center justify-center text-white shadow-md shadow-coral-500/20 group-hover:scale-105 transition-transform">
              <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24">
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
              </svg>
            </div>
            <span className="text-2xl font-black tracking-tight text-charcoal-900">
              Stay<span className="text-coral-500">Scape</span>
            </span>
          </Link>

          {/* Compact Global Search Pill */}
          <button
            onClick={onOpenSearch}
            className="hidden md:flex items-center border border-warm-200 rounded-full py-2.5 px-4 shadow-sm hover:shadow-md transition-all text-sm font-medium text-charcoal-900 divide-x divide-warm-200 bg-white cursor-pointer"
          >
            <span className="px-3.5 hover:text-coral-500 transition-colors">Anywhere</span>
            <span className="px-3.5 hover:text-coral-500 transition-colors">Any week</span>
            <span className="pl-3.5 pr-2 text-stone-500 font-normal flex items-center gap-3">
              Add guests
              <div className="w-8 h-8 rounded-full bg-coral-500 text-white flex items-center justify-center">
                <Search className="w-4 h-4" />
              </div>
            </span>
          </button>

          {/* User & Navigation Actions */}
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <>
                {isHost ? (
                  <Link
                    to="/host"
                    className="hidden sm:inline-flex items-center text-sm font-semibold text-charcoal-900 px-3.5 py-2 rounded-full hover:bg-stone-100 transition-colors"
                  >
                    Switch to hosting
                  </Link>
                ) : (
                  <button
                    onClick={async () => {
                      await becomeHost();
                      navigate('/host');
                    }}
                    className="hidden sm:inline-flex items-center text-sm font-semibold text-charcoal-900 px-3.5 py-2 rounded-full hover:bg-stone-100 transition-colors"
                  >
                    Become a host
                  </button>
                )}

                <Link
                  to="/messages"
                  title="Messages"
                  className="w-10 h-10 rounded-full flex items-center justify-center text-charcoal-800 hover:bg-stone-100 transition-colors"
                >
                  <MessageSquare className="w-5 h-5" />
                </Link>

                <Link
                  to="/wishlist"
                  title="Wishlist"
                  className="w-10 h-10 rounded-full flex items-center justify-center text-charcoal-800 hover:bg-stone-100 transition-colors"
                >
                  <Heart className="w-5 h-5" />
                </Link>
              </>
            ) : (
              <Link
                to="/register?host=true"
                className="hidden sm:inline-flex items-center text-sm font-semibold text-charcoal-900 px-3.5 py-2 rounded-full hover:bg-stone-100 transition-colors"
              >
                Become a host
              </Link>
            )}

            {/* Profile Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-3 border border-warm-200 rounded-full p-1.5 pl-3.5 hover:shadow-md transition-all bg-white"
              >
                <Menu className="w-4 h-4 text-charcoal-800" />
                {user?.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.firstName}
                    className="w-8 h-8 rounded-full object-cover border border-warm-200"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-stone-700 text-white flex items-center justify-center text-xs font-semibold">
                    {user?.firstName ? user.firstName.charAt(0) : <User className="w-4 h-4" />}
                  </div>
                )}
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-elevated border border-warm-200 py-2 z-50 text-sm animate-in fade-in slide-in-from-top-2 duration-150">
                  {isAuthenticated ? (
                    <>
                      <div className="px-4 py-2.5 border-b border-warm-200">
                        <p className="font-semibold text-charcoal-900 truncate">
                          {user.firstName} {user.lastName}
                        </p>
                        <p className="text-xs text-stone-500 truncate">{user.email}</p>
                        {user.role === 'admin' && (
                          <span className="inline-block mt-1 px-2 py-0.5 bg-purple-100 text-purple-700 font-semibold rounded-md text-[10px] uppercase">
                            Admin
                          </span>
                        )}
                      </div>

                      <Link
                        to="/trips"
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 hover:bg-stone-50 text-charcoal-900 transition-colors"
                      >
                        <Briefcase className="w-4 h-4 text-stone-400" />
                        Trips
                      </Link>

                      <Link
                        to="/wishlist"
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 hover:bg-stone-50 text-charcoal-900 transition-colors"
                      >
                        <Heart className="w-4 h-4 text-stone-400" />
                        Wishlists
                      </Link>

                      <Link
                        to="/messages"
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 hover:bg-stone-50 text-charcoal-900 transition-colors"
                      >
                        <MessageSquare className="w-4 h-4 text-stone-400" />
                        Messages
                      </Link>

                      {isHost && (
                        <Link
                          to="/host"
                          onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2.5 hover:bg-stone-50 text-charcoal-900 font-semibold border-t border-warm-200 transition-colors"
                        >
                          <Compass className="w-4 h-4 text-coral-500" />
                          Host Dashboard
                        </Link>
                      )}

                      {isAdmin && (
                        <Link
                          to="/admin"
                          onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2.5 hover:bg-stone-50 text-charcoal-900 font-semibold text-purple-700 transition-colors"
                        >
                          <Shield className="w-4 h-4 text-purple-600" />
                          Platform Admin
                        </Link>
                      )}

                      <div className="border-t border-warm-200 mt-1 pt-1">
                        <button
                          onClick={handleLogout}
                          className="w-full text-left flex items-center gap-2.5 px-4 py-2.5 text-red-600 hover:bg-red-50 transition-colors"
                        >
                          <LogOut className="w-4 h-4" />
                          Log out
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <Link
                        to="/login"
                        onClick={() => setDropdownOpen(false)}
                        className="block px-4 py-2.5 font-semibold text-charcoal-900 hover:bg-stone-50 transition-colors"
                      >
                        Log in
                      </Link>
                      <Link
                        to="/register"
                        onClick={() => setDropdownOpen(false)}
                        className="block px-4 py-2.5 text-stone-600 hover:bg-stone-50 transition-colors"
                      >
                        Sign up
                      </Link>
                      <div className="border-t border-warm-200 my-1"></div>
                      <Link
                        to="/register?host=true"
                        onClick={() => setDropdownOpen(false)}
                        className="block px-4 py-2.5 text-stone-600 hover:bg-stone-50 transition-colors"
                      >
                        Host your home
                      </Link>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
