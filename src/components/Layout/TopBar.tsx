import { AlertTriangle, LogIn, LogOut, MapPin, RefreshCw } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AirQualityPayload, IndianCity } from '../../../server/indianCities';

interface TopBarProps {
  cities: IndianCity[];
  selectedCityId: string;
  onSelectCity: (cityId: string) => void;
  onRefresh: () => void;
  loading: boolean;
  aqData: AirQualityPayload | null;
  user: User | null;
  authBusy: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  alertBanner: string | null;
  quotaExceeded: boolean;
}

export default function TopBar({
  cities,
  selectedCityId,
  onSelectCity,
  onRefresh,
  loading,
  aqData,
  user,
  authBusy,
  onSignIn,
  onSignOut,
  alertBanner,
  quotaExceeded
}: TopBarProps) {
  const modeLabel =
    aqData?.mode === 'live'
      ? 'Live Google Air Quality API'
      : aqData?.mode === 'demo'
        ? 'Demo Reference · Not Live'
        : aqData?.mode === 'api_unavailable'
          ? 'Live API Unavailable'
          : 'Loading';

  return (
    <header className="bg-white/95 backdrop-blur border-b border-emerald-900/10 sticky top-0 z-30">
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2 text-xs md:text-sm text-center">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-2 bg-emerald-50/70 border border-emerald-900/15 rounded-xl px-3 min-h-[40px] max-w-[240px] sm:max-w-xs">
            <MapPin className="w-4 h-4 text-[#14532D] shrink-0" />
            <label htmlFor="city-select" className="sr-only">
              Select Indian city
            </label>
            <select
              id="city-select"
              value={selectedCityId}
              onChange={(e) => onSelectCity(e.target.value)}
              className="bg-transparent text-sm font-semibold text-[#14532D] focus:outline-none cursor-pointer truncate pr-1"
            >
              {cities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}, {c.state}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-emerald-50/70 hover:border-emerald-900/20 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          {aqData && (
            <span className="hidden md:inline-block text-xs font-medium text-slate-600 whitespace-nowrap shrink-0">
              {modeLabel}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {user ? (
            <div className="flex items-center gap-2.5 pl-3 pr-1.5 py-1 rounded-xl border border-emerald-900/15 bg-emerald-50/40 min-h-[40px]">
              <span className="text-xs font-medium text-[#14532D] truncate max-w-[130px] sm:max-w-[180px]">
                {user.displayName || user.email}
              </span>
              <button
                type="button"
                onClick={onSignOut}
                disabled={authBusy}
                className="min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-lg text-slate-600 hover:text-rose-700 hover:bg-rose-50 transition-colors"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={authBusy}
              className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#14532D] text-white text-xs font-semibold hover:bg-[#166534] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <LogIn className="w-3.5 h-3.5 shrink-0" />
              <span>{authBusy ? 'Signing in...' : 'Sign In with Google'}</span>
            </button>
          )}
        </div>
      </div>

      {alertBanner && (
        <div className="bg-amber-50/90 border-t border-amber-200 px-4 sm:px-6 py-2">
          <div className="max-w-6xl mx-auto flex items-center gap-2 text-xs font-medium text-amber-950">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>{alertBanner}</span>
          </div>
        </div>
      )}
    </header>
  );
}
