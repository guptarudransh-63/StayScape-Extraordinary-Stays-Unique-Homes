import React from 'react';
import {
  Compass,
  Home,
  Waves,
  TreePine,
  Building2,
  Sparkles,
  Mountain,
  Palmtree,
  Flame,
  Crown,
} from 'lucide-react';
import { useSearchStore } from '../../store/useSearchStore';

const CATEGORIES = [
  { label: 'All', icon: Compass },
  { label: 'Beachfront', icon: Waves },
  { label: 'Cabins', icon: TreePine },
  { label: 'Iconic cities', icon: Building2 },
  { label: 'Luxury', icon: Crown },
  { label: 'Lakefront', icon: Palmtree },
  { label: 'Mountains', icon: Mountain },
  { label: 'Countryside', icon: Home },
  { label: 'Trending', icon: Flame },
  { label: 'Design', icon: Sparkles },
];

export function CategoryBar() {
  const { category: activeCategory, setCategory } = useSearchStore();

  return (
    <div className="bg-white border-b border-warm-200 py-4 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8 overflow-x-auto no-scrollbar scroll-smooth">
          {CATEGORIES.map((item) => {
            const Icon = item.icon;
            const isActive = activeCategory === item.label;

            return (
              <button
                key={item.label}
                onClick={() => setCategory(item.label)}
                className={`flex flex-col items-center gap-2 pb-2 border-b-2 transition-all group flex-shrink-0 cursor-pointer ${
                  isActive
                    ? 'border-charcoal-900 text-charcoal-900 font-semibold opacity-100'
                    : 'border-transparent text-stone-500 hover:text-charcoal-900 hover:border-stone-300 opacity-70 hover:opacity-100'
                }`}
              >
                <Icon className={`w-6 h-6 transition-transform group-hover:scale-110 ${isActive ? 'text-coral-500' : ''}`} />
                <span className="text-xs whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
