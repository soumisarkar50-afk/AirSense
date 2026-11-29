import { CalendarCheck, Clock, Database, Info, ShieldAlert, Sparkles } from 'lucide-react';
import type { AirQualityPayload, PollutantCode } from '../../../server/indianCities';
import { getAqiAppearance } from '../../utils/aqiUtils';
import type { NavTab } from '../Layout/Sidebar';
import PollutantCard from './PollutantCard';

const POLLUTANT_ORDER: PollutantCode[] = ['pm25', 'pm10', 'no2', 'so2', 'co', 'o3'];

interface DashboardViewProps {
  aqData: AirQualityPayload | null;
  loading: boolean;
  error: string;
  onRetry: () => void;
  onOpenTab: (tab: NavTab) => void;
}

export default function DashboardView({
  aqData,
  loading,
  error,
  onRetry,
  onOpenTab
}: DashboardViewProps) {
  if (loading && !aqData) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-52 rounded-2xl bg-white border border-emerald-900/10" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-40 rounded-2xl bg-white border border-emerald-900/10" />
          ))}
        </div>
      </div>
    );
  }

  if (error && !aqData) {
    return (
      <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center space-y-3">
        <ShieldAlert className="w-9 h-9 text-rose-700 mx-auto" />
        <h2 className="text-lg font-bold text-slate-900">Unable to load air quality data</h2>
        <p className="text-sm text-slate-600 max-w-md mx-auto">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-[#14532D] text-white text-sm font-semibold hover:bg-[#166534] transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (!aqData) return null;

  const appearance = getAqiAppearance(aqData.aqi);
  const formattedTime = aqData.lastUpdated
    ? new Date(aqData.lastUpdated).toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short'
      })
    : 'Not available (Demo / Offline)';

  return (
    <div className="space-y-6">
      {aqData.isDemo && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-start gap-3">
          <Info className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm text-amber-950 leading-relaxed">
            <strong>Demo Mode:</strong> Displaying an illustrative urban India reference snapshot
            because a live Air Quality API key is not configured on the server. Readings shown below
            are <strong>not live sensor measurements</strong>.
          </p>
        </div>
      )}

      {aqData.mode === 'api_unavailable' && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm text-rose-950 leading-relaxed">
            <strong>Live API Unavailable:</strong> {aqData.error}
          </p>
        </div>
      )}

      <section
        className={`rounded-2xl border ${appearance.borderTone} ${appearance.surfaceTint} p-6 sm:p-8`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-600">
              <span className="text-[#14532D]">
                {aqData.city.name}, {aqData.city.state}
              </span>
              <span aria-hidden="true">·</span>
              <span>{aqData.indexName}</span>
              <span aria-hidden="true">·</span>
              <span className={`font-bold ${appearance.badgeText}`}>{aqData.category}</span>
            </div>

            <div className="flex items-baseline gap-4 pt-1">
              <span className="text-5xl sm:text-6xl font-extrabold font-mono tabular-nums tracking-tight text-slate-900">
                {aqData.aqi !== null && aqData.aqi !== undefined ? aqData.aqi : '—'}
              </span>
              <div className="text-sm text-slate-700">
                <p className="font-semibold text-slate-900">Air Quality Index</p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Dominant pollutant:{' '}
                  <span className="font-semibold uppercase text-slate-900">
                    {aqData.dominantPollutant || 'Unavailable'}
                  </span>
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-800 leading-relaxed max-w-xl">{appearance.summary}</p>
            <p className="text-xs text-slate-600 leading-relaxed">{aqData.city.urbanContext}</p>
          </div>

          <div className="lg:col-span-5 lg:border-l lg:border-emerald-900/10 lg:pl-6 space-y-4">
            <div className="space-y-3 text-xs text-slate-700">
              <div className="flex items-start gap-2.5">
                <Database className="w-4 h-4 text-[#14532D] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-slate-900">Data Source</p>
                  <p className="text-slate-600 mt-0.5">{aqData.source}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#14532D] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-slate-900">Last Updated</p>
                  <p className="text-slate-600 font-mono tabular-nums mt-0.5">{formattedTime}</p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2 border-t border-emerald-900/10">
              <button
                type="button"
                onClick={() => onOpenTab('companion')}
                className="min-h-[40px] flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#14532D] text-white text-xs font-semibold hover:bg-[#166534] transition-colors whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Ask Gemini AI</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenTab('planner')}
                className="min-h-[40px] flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-white text-[#14532D] border border-emerald-900/15 text-xs font-semibold hover:bg-emerald-50 transition-colors whitespace-nowrap shrink-0"
              >
                <CalendarCheck className="w-3.5 h-3.5" />
                <span>Open Daily Plan</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-bold text-[#14532D]">Pollutant Concentrations</h2>
          <p className="text-xs text-slate-500">
            Zero readings (<span className="font-mono">0</span>) are shown numerically · Missing
            stations show <span className="font-medium">Unavailable</span>
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {POLLUTANT_ORDER.map((code) => (
            <PollutantCard key={code} code={code} data={aqData.pollutants?.[code]} />
          ))}
        </div>
      </section>
    </div>
  );
}
