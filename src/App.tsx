import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import type { AirQualityPayload, IndianCity } from '../server/indianCities';
import type { FamilyProfileInput } from '../server/geminiService';
import { api } from './lib/api';
import {
  auth,
  googleProvider,
  loadUserPreferences,
  saveUserPreferences,
  type StoredUserPreferences
} from './lib/firebase';
import Sidebar, { type NavTab } from './components/Layout/Sidebar';
import TopBar from './components/Layout/TopBar';
import DashboardView from './components/Dashboard/DashboardView';
import AirQualityMapView from './components/Map/AirQualityMapView';
import GeminiCompanionView from './components/Companion/GeminiCompanionView';
import DailyPlannerView from './components/Planner/DailyPlannerView';
import GreenImpactView from './components/Simulator/GreenImpactView';
import SmartAlertsView, { type AlertConfigState } from './components/Alerts/SmartAlertsView';

const FALLBACK_CITIES: IndianCity[] = [
  {
    id: 'delhi-ncr',
    name: 'New Delhi (Central)',
    state: 'Delhi NCR',
    lat: 28.6139,
    lng: 77.209,
    urbanContext: 'Winter temperature inversion, dense arterial traffic, and regional biomass smoke corridor'
  }
];

const DEFAULT_PROFILE: FamilyProfileInput = {
  householdType: 'Nuclear Family with Children',
  childrenGroup: 'School-age (6-14 yrs)',
  commuteMethod: 'Metro / Public Transit',
  plannedActivities: ['School Drop-off', 'Kids Outdoor Sports']
};

const DEFAULT_ALERTS: AlertConfigState = {
  enabled: true,
  aqiThreshold: 200,
  sensitiveKids: true
};

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [cities, setCities] = useState<IndianCity[]>(FALLBACK_CITIES);
  const [selectedCityId, setSelectedCityId] = useState('delhi-ncr');
  const [aqData, setAqData] = useState<AirQualityPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  const [profile, setProfile] = useState<FamilyProfileInput>(DEFAULT_PROFILE);
  const [alertConfig, setAlertConfig] = useState<AlertConfigState>(DEFAULT_ALERTS);
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  // Listen to Google Maps Platform quota events (Tier 1 & Tier 2)
  useEffect(() => {
    const handler = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, []);

  // Load city catalog
  useEffect(() => {
    api
      .getCities()
      .then((res) => {
        if (res.cities?.length) setCities(res.cities);
      })
      .catch(() => {});
  }, []);

  const loadCityAirQuality = useCallback(async (cityId: string) => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getAirQuality(cityId);
      setAqData(data);
    } catch (err: any) {
      setError(err?.message || 'Unable to connect to the AirAware backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCityAirQuality(selectedCityId);
  }, [selectedCityId, loadCityAirQuality]);

  // Listen to Firebase Auth state and load Firestore user preferences
  useEffect(() => {
    return onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        try {
          const saved = await loadUserPreferences(firebaseUser.uid);
          if (saved) {
            setSelectedCityId(saved.selectedCityId);
            setProfile({
              householdType: saved.householdType,
              childrenGroup: saved.childrenGroup,
              commuteMethod: saved.commuteMethod,
              plannedActivities: saved.plannedActivities
            });
            setAlertConfig({
              enabled: saved.alertEnabled,
              aqiThreshold: saved.aqiThreshold,
              sensitiveKids: saved.sensitiveKids
            });
          }
        } catch (err: any) {
          setAuthError(err?.message || 'Could not load saved preferences.');
        }
      }
    });
  }, []);

  async function persistAllPreferences(overrides?: {
    cityId?: string;
    nextProfile?: FamilyProfileInput;
    nextAlerts?: AlertConfigState;
  }) {
    if (!user || !authReady) return;
    const merged: StoredUserPreferences = {
      selectedCityId: overrides?.cityId ?? selectedCityId,
      householdType: (overrides?.nextProfile ?? profile).householdType,
      childrenGroup: (overrides?.nextProfile ?? profile).childrenGroup,
      commuteMethod: (overrides?.nextProfile ?? profile).commuteMethod,
      plannedActivities: (overrides?.nextProfile ?? profile).plannedActivities,
      alertEnabled: (overrides?.nextAlerts ?? alertConfig).enabled,
      aqiThreshold: (overrides?.nextAlerts ?? alertConfig).aqiThreshold,
      sensitiveKids: (overrides?.nextAlerts ?? alertConfig).sensitiveKids
    };
    await saveUserPreferences(user.uid, merged);
  }

  async function handleGoogleSignIn() {
    setAuthBusy(true);
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      if (err?.code !== 'auth/popup-closed-by-user') {
        setAuthError(err?.message || 'Sign in failed. Please try again.');
      }
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSignOut() {
    setAuthBusy(true);
    try {
      await signOut(auth);
    } finally {
      setAuthBusy(false);
    }
  }

  const alertEvaluation = useMemo(() => {
    if (!alertConfig.enabled || typeof aqData?.aqi !== 'number') {
      return { count: 0, banner: null };
    }
    const effectiveThreshold = alertConfig.sensitiveKids
      ? Math.max(50, alertConfig.aqiThreshold - 50)
      : alertConfig.aqiThreshold;

    if (aqData.aqi >= alertConfig.aqiThreshold) {
      return {
        count: 1,
        banner: `In-App Alert · ${aqData.city.name} ${aqData.isDemo ? '(Demo) ' : ''}AQI ${aqData.aqi} exceeds your ${alertConfig.aqiThreshold} threshold.`
      };
    }
    if (aqData.aqi >= effectiveThreshold) {
      return {
        count: 1,
        banner: `Child Caution · ${aqData.city.name} ${aqData.isDemo ? '(Demo) ' : ''}AQI ${aqData.aqi} reached your early children-protection threshold (${effectiveThreshold}).`
      };
    }
    return { count: 0, banner: null };
  }, [aqData, alertConfig]);

  return (
    <div className="min-h-screen flex bg-[#F6FAF7]">
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        activeAlertCount={alertEvaluation.count}
      />

      <div className="flex-1 flex flex-col min-w-0 pb-16 lg:pb-0">
        <TopBar
          cities={cities}
          selectedCityId={selectedCityId}
          onSelectCity={(cityId) => {
            setSelectedCityId(cityId);
            persistAllPreferences({ cityId }).catch(() => {});
          }}
          onRefresh={() => loadCityAirQuality(selectedCityId)}
          loading={loading}
          aqData={aqData}
          user={user}
          authBusy={authBusy}
          onSignIn={handleGoogleSignIn}
          onSignOut={handleSignOut}
          alertBanner={alertEvaluation.banner}
          quotaExceeded={quotaExceeded}
        />

        {authError && (
          <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-4">
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs text-rose-900">
              {authError}
            </div>
          </div>
        )}

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6">
          {activeTab === 'dashboard' && (
            <DashboardView
              aqData={aqData}
              loading={loading}
              error={error}
              onRetry={() => loadCityAirQuality(selectedCityId)}
              onOpenTab={setActiveTab}
            />
          )}
          {activeTab === 'map' && <AirQualityMapView aqData={aqData} />}
          {activeTab === 'companion' && (
            <GeminiCompanionView aqData={aqData} profile={profile} />
          )}
          {activeTab === 'planner' && (
            <DailyPlannerView
              aqData={aqData}
              profile={profile}
              setProfile={setProfile}
              onSaveProfile={(nextProfile) => persistAllPreferences({ nextProfile })}
              user={user}
            />
          )}
          {activeTab === 'simulator' && <GreenImpactView aqData={aqData} />}
          {activeTab === 'alerts' && (
            <SmartAlertsView
              aqData={aqData}
              alertConfig={alertConfig}
              setAlertConfig={setAlertConfig}
              onSaveAlerts={(nextAlerts) => persistAllPreferences({ nextAlerts })}
              user={user}
            />
          )}
        </main>
      </div>
    </div>
  );
}
