import { useState } from 'react';
import { CalendarCheck, Info, Save, Sun, Sunrise, Sunset } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AirQualityPayload } from '../../../server/indianCities';
import type { DailyPlanResponse, FamilyProfileInput } from '../../../server/geminiService';
import { api } from '../../lib/api';

const ACTIVITY_OPTIONS = [
  'Morning Walk / Run',
  'School Drop-off',
  'Kids Outdoor Sports',
  'Evening Market Errands'
];

interface DailyPlannerViewProps {
  aqData: AirQualityPayload | null;
  profile: FamilyProfileInput;
  setProfile: (profile: FamilyProfileInput) => void;
  onSaveProfile: (profile: FamilyProfileInput) => Promise<void>;
  user: User | null;
}

export default function DailyPlannerView({
  aqData,
  profile,
  setProfile,
  onSaveProfile,
  user
}: DailyPlannerViewProps) {
  const [plan, setPlan] = useState<DailyPlanResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');

  function toggleActivity(act: string) {
    const exists = profile.plannedActivities.includes(act);
    setProfile({
      ...profile,
      plannedActivities: exists
        ? profile.plannedActivities.filter((a) => a !== act)
        : [...profile.plannedActivities, act]
    });
  }

  async function handleGenerate() {
    if (!aqData) return;
    setLoading(true);
    setError('');
    try {
      const result = await api.generatePlan({
        cityId: aqData.city.id,
        profile
      });
      setPlan(result);
    } catch (err: any) {
      setError(err?.message || 'Unable to generate daily plan right now.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    setSavedMsg('');
    try {
      await onSaveProfile(profile);
      setSavedMsg(
        user
          ? 'Family profile saved to Cloud Firestore.'
          : 'Saved for this session. Sign in with Google to sync across devices.'
      );
      setTimeout(() => setSavedMsg(''), 4000);
    } finally {
      setSaving(false);
    }
  }

  const slots = plan
    ? [
        { key: 'Morning', icon: Sunrise, data: plan.morning },
        { key: 'Afternoon', icon: Sun, data: plan.afternoon },
        { key: 'Evening', icon: Sunset, data: plan.evening }
      ]
    : [];

  return (
    <div className="space-y-6">
      <section className="bg-white rounded-2xl border border-emerald-900/10 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[#14532D]">Personalised Daily Planner</h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Adapted for {aqData?.city.name || 'your city'} · AQI{' '}
              <span className="font-mono tabular-nums font-semibold">
                {aqData?.aqi ?? 'Unavailable'}
              </span>{' '}
              ({aqData?.category || 'Pending'})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-emerald-900/15 text-xs font-semibold text-[#14532D] hover:bg-emerald-50 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'Saving...' : 'Save Preferences'}</span>
            </button>
            <button
              type="button"
              onClick={handleGenerate}
              disabled={loading || !aqData}
              className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#14532D] text-white text-xs font-semibold hover:bg-[#166534] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <CalendarCheck className="w-3.5 h-3.5" />
              <span>{loading ? 'Planning...' : 'Generate Today’s Plan'}</span>
            </button>
          </div>
        </div>

        {savedMsg && <p className="text-xs font-medium text-emerald-800">{savedMsg}</p>}
        {error && <p className="text-xs font-medium text-rose-700">{error}</p>}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label
              htmlFor="household-select"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Household Type
            </label>
            <select
              id="household-select"
              value={profile.householdType}
              onChange={(e) => setProfile({ ...profile, householdType: e.target.value })}
              className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#14532D]"
            >
              <option>Nuclear Family with Children</option>
              <option>Joint Family (Kids & Seniors)</option>
              <option>Working Couple</option>
              <option>Senior Citizen Household</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="children-select"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Children in Household
            </label>
            <select
              id="children-select"
              value={profile.childrenGroup}
              onChange={(e) => setProfile({ ...profile, childrenGroup: e.target.value })}
              className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#14532D]"
            >
              <option>None</option>
              <option>Toddlers (0-5 yrs)</option>
              <option>School-age (6-14 yrs)</option>
              <option>Teens (15-18 yrs)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="commute-select"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Primary Commute Method
            </label>
            <select
              id="commute-select"
              value={profile.commuteMethod}
              onChange={(e) => setProfile({ ...profile, commuteMethod: e.target.value })}
              className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white focus:outline-none focus:border-[#14532D]"
            >
              <option>Metro / Public Transit</option>
              <option>Private Car (AC)</option>
              <option>Two-Wheeler</option>
              <option>Auto-Rickshaw</option>
              <option>Walk / Cycle</option>
            </select>
          </div>
        </div>

        <div>
          <span className="block text-xs font-semibold text-slate-700 mb-2">
            Planned Outdoor Activities
          </span>
          <div className="flex flex-wrap gap-2">
            {ACTIVITY_OPTIONS.map((act) => {
              const selected = profile.plannedActivities.includes(act);
              return (
                <button
                  key={act}
                  type="button"
                  onClick={() => toggleActivity(act)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                    selected
                      ? 'bg-[#14532D] text-white border-[#14532D]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-emerald-50/70'
                  }`}
                >
                  {act}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {plan ? (
        <div className="space-y-4">
          {plan.notice && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-950">
              <Info className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" />
              <span>{plan.notice}</span>
            </div>
          )}

          <div className="rounded-2xl bg-emerald-50/70 border border-emerald-900/15 p-4 text-sm text-[#14532D] leading-relaxed">
            <strong>{plan.mode === 'gemini_live' ? 'Gemini Summary:' : 'Routine Summary:'}</strong>{' '}
            {plan.summary}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {slots.map(({ key, icon: Icon, data }) => (
              <article
                key={key}
                className="bg-white rounded-2xl border border-emerald-900/10 p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[#14532D] font-bold text-sm">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{key}</span>
                  </div>
                  <span className="text-xs font-semibold text-emerald-900">{data.riskLevel}</span>
                </div>
                <p className="text-xs font-mono tabular-nums text-slate-500">{data.window}</p>
                <ul className="space-y-2 text-xs text-slate-700 list-disc pl-4 leading-relaxed border-t border-slate-100 pt-3">
                  {data.actions.map((action, idx) => (
                    <li key={idx}>{action}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-dashed border-emerald-900/20 p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-800">No daily schedule generated yet</p>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Configure your household profile above and click <strong>Generate Today’s Plan</strong>{' '}
            to view morning, afternoon, and evening guidance for {aqData?.city.name || 'your city'}.
          </p>
        </div>
      )}
    </div>
  );
}
