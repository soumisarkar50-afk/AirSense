import type { AirQualityPayload, IndianCity } from '../../server/indianCities';
import type {
  ChatHistoryItem,
  DailyPlanResponse,
  FamilyProfileInput
} from '../../server/geminiService';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {})
    },
    ...options
  });

  if (res.status === 429) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (data?.error?.status === 'RESOURCE_EXHAUSTED' || data?.quotaExceeded) {
      window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
    }
    throw new Error(data?.error || `Request failed (${res.status})`);
  }

  if ((data as any)?.quotaExceeded) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }

  return data as T;
}

export const api = {
  getHealth: () =>
    request<{ ok: boolean; services: { airQualityConfigured: boolean; geminiConfigured: boolean } }>(
      '/api/health'
    ),
  getCities: () => request<{ cities: IndianCity[] }>('/api/cities'),
  getAirQuality: (cityId: string) =>
    request<AirQualityPayload>(`/api/air-quality/${encodeURIComponent(cityId)}`),
  chatCompanion: (payload: {
    question: string;
    history: ChatHistoryItem[];
    cityId: string;
    profile: FamilyProfileInput;
  }) =>
    request<{ mode: 'live' | 'unavailable'; reply?: string; error?: string }>(
      '/api/companion/chat',
      {
        method: 'POST',
        body: JSON.stringify(payload)
      }
    ),
  generatePlan: (payload: { cityId: string; profile: FamilyProfileInput }) =>
    request<DailyPlanResponse>('/api/planner/generate', {
      method: 'POST',
      body: JSON.stringify(payload)
    })
};
