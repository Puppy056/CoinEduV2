import React from 'react';
import { Home, BookOpen, Gamepad2, Compass, User } from 'lucide-react';

export type StudentDestination = 'home' | 'learn' | 'play' | 'explore' | 'profile';

export const STUDENT_DESTINATIONS: {
  id: StudentDestination;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'learn', label: 'Learn', icon: BookOpen },
  { id: 'play', label: 'Play', icon: Gamepad2 },
  { id: 'explore', label: 'Explore', icon: Compass },
  { id: 'profile', label: 'Profile', icon: User },
];

interface StudentNavProps {
  active: StudentDestination;
  onChange: (dest: StudentDestination) => void;
}

/**
 * Clean desktop tab bar + mobile bottom navigation bar (<= 60px height to honor 15% mobile sticky cap).
 */
export const StudentDestinationNav: React.FC<StudentNavProps> = ({ active, onChange }) => {
  return (
    <>
      {/* Desktop compact destination bar */}
      <nav
        aria-label="Student Portal Destinations"
        className="hidden md:block border-b border-slate-200 bg-white sticky top-[61px] z-30"
      >
        <div className="mx-auto flex max-w-7xl items-center gap-1 px-4 sm:px-6 lg:px-8">
          {STUDENT_DESTINATIONS.map((item) => {
            const Icon = item.icon;
            const isActive = active === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChange(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative inline-flex items-center gap-2 px-4 py-3.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                  isActive
                    ? 'text-[#0A1124]'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? 'text-cyan-600' : 'text-slate-400'}`} />
                <span>{item.label}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-cyan-500"
                  />
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile bottom tab bar */}
      <nav
        aria-label="Student Mobile Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden"
      >
        <div className="grid grid-cols-5 h-[58px] items-center px-1">
          {STUDENT_DESTINATIONS.map((item) => {
            const Icon = item.icon;
            const isActive = active === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChange(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                  isActive ? 'text-cyan-700' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className={`h-5 w-5 ${isActive ? 'text-cyan-600' : 'text-slate-400'}`} />
                <span className={`text-[10px] leading-none ${isActive ? 'font-bold text-[#0A1124]' : 'font-medium'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
