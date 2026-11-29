import { useState } from 'react';
import { AlertTriangle, BellRing, CheckCircle2, Info, Save } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { AirQualityPayload } from '../../../server/indianCities';

export interface AlertConfigState {
  enabled: boolean;
  aqiThreshold: number;
  sensitiveKids: boolean;
}

interface SmartAlertsViewProps {
  aqData: AirQualityPayload | null;
  alertConfig: AlertConfigState;
  setAlertConfig: (cfg: AlertConfigState) => void;
  onSaveAlerts: (cfg: AlertConfigState) => Promise<void>;
  user: User | null;
}

export default function SmartAlertsView({
  aqData,
  alertConfig,
  setAlertConfig,
  onSaveAlerts,
  user
}: SmartAlertsViewProps) {
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  const currentAqi = aqData?.aqi;
  const effectiveThreshold = alertConfig.sensitiveKids
    ? Math.max(50, alertConfig.aqiThreshold - 50)
    : alertConfig.aqiThreshold;

  const primaryTriggered =
    alertConfig.enabled &&
    typeof currentAqi === 'number' &&
    currentAqi >= alertConfig.aqiThreshold;

  const kidsTriggered =
    alertConfig.enabled &&
    !primaryTriggered &&
    alertConfig.sensitiveKids &&
    typeof currentAqi === 'number' &&
    currentAqi >= effectiveThreshold;

  async function handleSave() {
    setSaving(true);
    setSavedMsg('');
    try {
      await onSaveAlerts(alertConfig);
      setSavedMsg(
        user
          ? 'Alert rules saved to Cloud Firestore.'
          : 'Alert rules saved for this session. Sign in with Google to sync across devices.'
      );
      setTimeout(() => setSavedMsg(''), 4000);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="bg-white rounded-2xl border border-emerald-900/10 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-emerald-50 text-[#14532D] flex items-center justify-center shrink-0">
              <BellRing className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#14532D]">Smart Exposure Alerts</h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Configure family AQI thresholds for {aqData?.city.name || 'your selected city'}.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#14532D] text-white text-xs font-semibold hover:bg-[#166534] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save Alert Rules'}</span>
          </button>
        </div>

        {savedMsg && <p className="text-xs font-medium text-emerald-800">{savedMsg}</p>}

        <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 flex items-start gap-2.5 text-xs text-slate-700 leading-relaxed">
          <Info className="w-4 h-4 text-[#14532D] shrink-0 mt-0.5" />
          <p>
            <strong>Delivery Channel Notice:</strong> In-app alert banners are active while using
            AirAware. Background mobile or browser push notifications are{' '}
            <strong>not enabled</strong> in this application.
          </p>
        </div>

        <div
          className={`rounded-2xl border p-4 flex items-start gap-3 ${
            primaryTriggered || kidsTriggered
              ? 'bg-amber-50 border-amber-200 text-amber-950'
              : 'bg-emerald-50/70 border-emerald-900/15 text-emerald-950'
          }`}
        >
          {primaryTriggered || kidsTriggered ? (
            <AlertTriangle className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-emerald-800 shrink-0 mt-0.5" />
          )}
          <div className="text-sm leading-relaxed">
            {!alertConfig.enabled ? (
              <p>
                <strong>In-App Alerts Paused:</strong> Re-enable in-app banners below to monitor{' '}
                {aqData?.city.name}.
              </p>
            ) : typeof currentAqi !== 'number' ? (
              <p>
                <strong>Status Pending:</strong> Current AQI is unavailable for {aqData?.city.name}.
              </p>
            ) : primaryTriggered ? (
              <p>
                <strong>Threshold Exceeded:</strong> {aqData?.city.name}{' '}
                {aqData?.isDemo ? '(Demo Snapshot) ' : ''}AQI is{' '}
                <span className="font-mono font-bold tabular-nums">{currentAqi}</span>, at or above
                your configured limit of{' '}
                <span className="font-mono font-bold tabular-nums">{alertConfig.aqiThreshold}</span>.
              </p>
            ) : kidsTriggered ? (
              <p>
                <strong>Child Sensitivity Caution:</strong> {aqData?.city.name}{' '}
                {aqData?.isDemo ? '(Demo Snapshot) ' : ''}AQI is{' '}
                <span className="font-mono font-bold tabular-nums">{currentAqi}</span>, reaching your
                early children-outdoor caution level (
                <span className="font-mono font-bold tabular-nums">{effectiveThreshold}</span>).
              </p>
            ) : (
              <p>
                <strong>Within Configured Limit:</strong> {aqData?.city.name}{' '}
                {aqData?.isDemo ? '(Demo Snapshot) ' : ''}AQI (
                <span className="font-mono font-bold tabular-nums">{currentAqi}</span>) is below your
                active threshold (
                <span className="font-mono font-bold tabular-nums">{effectiveThreshold}</span>).
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
            <label htmlFor="aqi-threshold-slider" className="text-xs font-bold text-slate-800 block">
              Primary AQI Alert Threshold ·{' '}
              <span className="font-mono tabular-nums text-[#14532D]">
                AQI ≥ {alertConfig.aqiThreshold}
              </span>
            </label>
            <input
              id="aqi-threshold-slider"
              type="range"
              min="50"
              max="400"
              step="25"
              value={alertConfig.aqiThreshold}
              onChange={(e) =>
                setAlertConfig({ ...alertConfig, aqiThreshold: Number(e.target.value) })
              }
              className="w-full accent-[#14532D]"
            />
            <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-500">
              <span>50 Good</span>
              <span>150 Mod</span>
              <span>250 Poor</span>
              <span>400 Severe</span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
            <p className="text-xs font-bold text-slate-800">Alert Preferences</p>
            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={alertConfig.sensitiveKids}
                onChange={(e) =>
                  setAlertConfig({ ...alertConfig, sensitiveKids: e.target.checked })
                }
                className="accent-[#14532D] mt-0.5"
              />
              <span>
                Child protection buffer (−50 AQI): trigger an earlier caution banner when AQI
                reaches <span className="font-mono font-semibold">{effectiveThreshold}</span>.
              </span>
            </label>

            <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={alertConfig.enabled}
                onChange={(e) => setAlertConfig({ ...alertConfig, enabled: e.target.checked })}
                className="accent-[#14532D] mt-0.5"
              />
              <span>Show in-app top alert banner when threshold is crossed.</span>
            </label>
          </div>
        </div>
      </section>
    </div>
  );
}
