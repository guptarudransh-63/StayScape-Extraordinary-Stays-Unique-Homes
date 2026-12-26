import React from 'react';
import { Globe, DollarSign, Shield, Heart } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-stone-100 border-t border-warm-200 mt-20 text-xs text-stone-600">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
          <div>
            <h4 className="font-bold text-sm text-charcoal-900 mb-3.5">Support</h4>
            <ul className="space-y-2.5">
              <li><a href="#" className="hover:underline">Help Center</a></li>
              <li><a href="#" className="hover:underline">AirCover Safety Protection</a></li>
              <li><a href="#" className="hover:underline">Anti-discrimination</a></li>
              <li><a href="#" className="hover:underline">Disability support</a></li>
              <li><a href="#" className="hover:underline">Cancellation options</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-sm text-charcoal-900 mb-3.5">Hosting</h4>
            <ul className="space-y-2.5">
              <li><a href="#" className="hover:underline">StayScape your home</a></li>
              <li><a href="#" className="hover:underline">Host insurance & damage waiver</a></li>
              <li><a href="#" className="hover:underline">Hosting resources</a></li>
              <li><a href="#" className="hover:underline">Community forum</a></li>
              <li><a href="#" className="hover:underline">Host responsibly</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-sm text-charcoal-900 mb-3.5">StayScape</h4>
            <ul className="space-y-2.5">
              <li><a href="#" className="hover:underline">Newsroom</a></li>
              <li><a href="#" className="hover:underline">New features</a></li>
              <li><a href="#" className="hover:underline">Careers</a></li>
              <li><a href="#" className="hover:underline">Investors</a></li>
              <li><a href="#" className="hover:underline">Gift cards</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-sm text-charcoal-900 mb-3.5">Safety & Ethics</h4>
            <p className="text-stone-500 leading-relaxed mb-4">
              All properties are verified and hosted by committed community members. Transactional bookings protected under StayScape Guarantee.
            </p>
            <div className="flex items-center gap-4 text-stone-700">
              <span className="flex items-center gap-1 font-medium"><Globe className="w-4 h-4" /> English (US)</span>
              <span className="flex items-center gap-1 font-medium"><DollarSign className="w-4 h-4" /> USD</span>
            </div>
          </div>
        </div>

        <div className="border-t border-stone-200 pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-stone-500">
            <span>© 2026 StayScape, Inc. All rights reserved.</span>
            <span>·</span>
            <a href="#" className="hover:underline">Privacy</a>
            <span>·</span>
            <a href="#" className="hover:underline">Terms</a>
            <span>·</span>
            <a href="#" className="hover:underline">Sitemap</a>
          </div>
          <div className="flex items-center gap-1.5 text-stone-400">
            Crafted with <Heart className="w-3.5 h-3.5 text-coral-500 fill-coral-500" /> for thoughtful travelers
          </div>
        </div>
      </div>
    </footer>
  );
}
