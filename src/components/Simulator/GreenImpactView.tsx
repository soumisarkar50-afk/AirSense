import { useState } from 'react';
import { AlertTriangle, Info, Leaf } from 'lucide-react';
import type { AirQualityPayload } from '../../../server/indianCities';
import { COMMUTE_MODES } from '../../utils/aqiUtils';

export default function GreenImpactView({ aqData }: { aqData: AirQualityPayload | null }) {
  const [baselineId, setBaselineId] = useState('car');
  const [alternativeId, setAlternativeId] = useState('public');
  const [roundTripKm, setRoundTripKm] = useState(18);
  const [daysPerWeek, setDaysPerWeek] = useState(5);

  const base = COMMUTE_MODES.find((m) => m.id === baselineId) || COMMUTE_MODES[0];
  const alt = COMMUTE_MODES.find((m) => m.id === alternativeId) || COMMUTE_MODES[2];

  const weeklyKm = roundTripKm * daysPerWeek;
  const weeklyCo2DiffKg = ((base.co2GramsPerKm - alt.co2GramsPerKm) * weeklyKm) / 1000;
  const weeklyPmDiffGrams = ((base.exhaustPmMgPerKm - alt.exhaustPmMgPerKm) * weeklyKm) / 1000;
  const weeklyCostDiffInr = (base.inrPerKm - alt.inrPerKm) * weeklyKm;

  const showExposureTradeoff =
    typeof aqData?.aqi === 'number' &&
    aqData.aqi > 200 &&
    (alternativeId === 'walk' || alternativeId === 'cycle' || alternativeId === 'two-wheeler');

  return (
    <div className="space-y-6">
      <section className="bg-white rounded-2xl border border-emerald-900/10 p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-emerald-50 text-[#14532D] flex items-center justify-center shrink-0">
            <Leaf className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#14532D]">Green Impact Simulator</h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Compare estimated emissions, direct fuel cost differences, and personal air exposure.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label
              htmlFor="baseline-mode"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Current Commute Mode
            </label>
            <select
              id="baseline-mode"
              value={baselineId}
              onChange={(e) => setBaselineId(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#14532D]"
            >
              {COMMUTE_MODES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="alternative-mode"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Compare With
            </label>
            <select
              id="alternative-mode"
              value={alternativeId}
              onChange={(e) => setAlternativeId(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#14532D]"
            >
              {COMMUTE_MODES.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="distance-slider"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Daily Round-Trip ·{' '}
              <span className="font-mono tabular-nums">{roundTripKm} km</span>
            </label>
            <input
              id="distance-slider"
              type="range"
              min="2"
              max="60"
              value={roundTripKm}
              onChange={(e) => setRoundTripKm(Number(e.target.value))}
              className="w-full accent-[#14532D] mt-2"
            />
          </div>

          <div>
            <label
              htmlFor="days-slider"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Commute Days / Week ·{' '}
              <span className="font-mono tabular-nums">{daysPerWeek}</span>
            </label>
            <input
              id="days-slider"
              type="range"
              min="1"
              max="7"
              value={daysPerWeek}
              onChange={(e) => setDaysPerWeek(Number(e.target.value))}
              className="w-full accent-[#14532D] mt-2"
            />
          </div>
        </div>
      </section>

      {showExposureTradeoff && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-start gap-3 text-xs text-amber-950 leading-relaxed">
          <AlertTriangle className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
          <p>
            <strong>Personal Exposure Trade-off ({aqData?.city.name}):</strong>{' '}
            {aqData?.isDemo ? 'Demo Snapshot ' : ''}AQI is{' '}
            <span className="font-mono font-bold">{aqData?.aqi}</span> ({aqData?.category}).
            Open-air commuting ({alt.label}) eliminates tailpipe emissions but raises inhaled
            roadside particulate matter. On high-AQI days, enclosed AC Metro or an N95 mask helps
            protect your family.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <article className="bg-white rounded-2xl border border-emerald-900/10 p-5 space-y-2">
          <p className="text-xs font-semibold text-slate-500">
            Estimated Weekly CO₂e Impact
          </p>
          <p className="text-3xl font-extrabold font-mono tabular-nums text-[#14532D]">
            {weeklyCo2DiffKg >= 0
              ? `${weeklyCo2DiffKg.toFixed(1)} kg saved`
              : `${Math.abs(weeklyCo2DiffKg).toFixed(1)} kg added`}
          </p>
          <p className="text-xs text-slate-600 font-mono tabular-nums">
            ~{(weeklyCo2DiffKg * 52).toFixed(0)} kg CO₂e / year ({weeklyKm} km/week)
          </p>
        </article>

        <article className="bg-white rounded-2xl border border-emerald-900/10 p-5 space-y-2">
          <p className="text-xs font-semibold text-slate-500">
            Estimated Exhaust PM Proxy
          </p>
          <p className="text-3xl font-extrabold font-mono tabular-nums text-[#14532D]">
            {weeklyPmDiffGrams >= 0
              ? `${weeklyPmDiffGrams.toFixed(2)} g reduced`
              : `${Math.abs(weeklyPmDiffGrams).toFixed(2)} g added`}
          </p>
          <p className="text-xs text-slate-600">
            Street-level tailpipe particulate estimate
          </p>
        </article>

        <article className="bg-white rounded-2xl border border-emerald-900/10 p-5 space-y-2">
          <p className="text-xs font-semibold text-slate-500">
            Estimated Weekly Spend Difference
          </p>
          <p className="text-3xl font-extrabold font-mono tabular-nums text-[#14532D]">
            {weeklyCostDiffInr >= 0
              ? `₹${Math.round(weeklyCostDiffInr).toLocaleString('en-IN')} saved`
              : `₹${Math.round(Math.abs(weeklyCostDiffInr)).toLocaleString('en-IN')} more`}
          </p>
          <p className="text-xs text-slate-600 leading-relaxed">{alt.exposureNote}</p>
        </article>
      </div>

      <section className="rounded-2xl bg-emerald-50/70 border border-emerald-900/15 p-5 space-y-2 text-xs text-slate-700 leading-relaxed">
        <div className="flex items-center gap-2 font-bold text-[#14532D]">
          <Info className="w-4 h-4 shrink-0" />
          <span>Transparent Assumptions (Educational Estimates Only)</span>
        </div>
        <p>
          All figures are illustrative Indian urban transport estimates—not certified carbon
          audits. Emission factors used: Private Car (171 g CO₂e/km · 18 mg PM/km), Two-Wheeler
          (48 g CO₂e/km · 11 mg PM/km), Metro/Electric Bus (32 g CO₂e/passenger-km · 3 mg PM/km),
          Cycling &amp; Walking (0 g tailpipe).
        </p>
        <p>
          Cost estimates compare typical urban running fuel vs. transit fares (Car ₹8.5/km,
          Two-Wheeler ₹2.8/km, Metro/Bus ₹2.2/km, Cycling ₹0.3/km, Walking ₹0/km) and exclude
          parking, tolls, or depreciation.
        </p>
      </section>
    </div>
  );
}
