import {
  BellRing,
  CalendarCheck,
  LayoutDashboard,
  Leaf,
  Map as MapIcon,
  Sparkles,
  Wind
} from 'lucide-react';

export type NavTab = 'dashboard' | 'map' | 'companion' | 'planner' | 'simulator' | 'alerts';

export const NAV_ITEMS: { id: NavTab; label: string; shortLabel: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'map', label: 'Air Quality Map', shortLabel: 'Map', icon: MapIcon },
  { id: 'companion', label: 'Gemini Companion', shortLabel: 'AI Chat', icon: Sparkles },
  { id: 'planner', label: 'Daily Planner', shortLabel: 'Planner', icon: CalendarCheck },
  { id: 'simulator', label: 'Green Simulator', shortLabel: 'Impact', icon: Leaf },
  { id: 'alerts', label: 'Smart Alerts', shortLabel: 'Alerts', icon: BellRing }
];

interface SidebarProps {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  activeAlertCount: number;
}

export default function Sidebar({ activeTab, setActiveTab, activeAlertCount }: SidebarProps) {
  return (
    <>
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-emerald-900/10 min-h-screen px-4 py-6 justify-between">
        <div>
          <div className="flex items-center gap-3 px-3 mb-8">
            <div className="h-10 w-10 rounded-xl bg-[#14532D] text-white flex items-center justify-center shrink-0">
              <Wind className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="block font-bold text-lg tracking-tight text-[#14532D] leading-none whitespace-nowrap">
                AirAware
              </span>
              <span className="block text-xs text-slate-500 mt-1 whitespace-nowrap">
                Urban Family Assistant
              </span>
            </div>
          </div>

          <nav className="space-y-1" aria-label="Primary navigation">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`w-full min-h-[42px] flex items-center justify-between px-3.5 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D] ${
                    isActive
                      ? 'bg-[#14532D] text-white'
                      : 'text-slate-700 hover:bg-emerald-50/80 hover:text-[#14532D]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{label}</span>
                  </span>
                  {id === 'alerts' && activeAlertCount > 0 && (
                    <span
                      className={`text-xs font-mono tabular-nums font-semibold ${
                        isActive ? 'text-amber-300' : 'text-rose-700'
                      }`}
                    >
                      {activeAlertCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="px-3 pt-4 border-t border-emerald-900/10">
          <p className="text-xs font-semibold text-[#14532D]">Urban India Air Intelligence</p>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Google Maps Platform · Gemini AI · Firebase
          </p>
        </div>
      </aside>

      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-emerald-900/10 px-1 py-1 flex justify-around"
        aria-label="Mobile navigation"
      >
        {NAV_ITEMS.map(({ id, shortLabel, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`min-h-[44px] min-w-[44px] flex flex-col items-center justify-center gap-0.5 px-2 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap shrink-0 ${
                isActive ? 'text-[#14532D] font-semibold' : 'text-slate-500'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
