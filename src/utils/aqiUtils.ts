import type { PollutantCode } from '../../server/indianCities';

/**
 * Strictly distinguishes numeric zero (e.g. 0 ppb) from null/undefined ("Unavailable").
 */
export function formatPollutantValue(value: number | null | undefined): string | null {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return null;
  }
  return Number(value).toString();
}

export interface AqiAppearance {
  label: string;
  surfaceTint: string;
  borderTone: string;
  accentText: string;
  badgeText: string;
  summary: string;
}

export function getAqiAppearance(aqi: number | null | undefined): AqiAppearance {
  if (aqi === null || aqi === undefined || Number.isNaN(Number(aqi))) {
    return {
      label: 'Unavailable',
      surfaceTint: 'bg-slate-50/80',
      borderTone: 'border-slate-200',
      accentText: 'text-slate-700',
      badgeText: 'text-slate-700',
      summary: 'Live air quality data is currently unavailable for this location.'
    };
  }
  if (aqi <= 50) {
    return {
      label: 'Good',
      surfaceTint: 'bg-emerald-50/70',
      borderTone: 'border-emerald-200',
      accentText: 'text-emerald-900',
      badgeText: 'text-emerald-800',
      summary: 'Clean air conditions. Suitable for outdoor school play and morning walks.'
    };
  }
  if (aqi <= 100) {
    return {
      label: 'Satisfactory',
      surfaceTint: 'bg-lime-50/70',
      borderTone: 'border-lime-200',
      accentText: 'text-lime-950',
      badgeText: 'text-lime-900',
      summary: 'Acceptable for most families; unusually sensitive groups should watch for irritation.'
    };
  }
  if (aqi <= 200) {
    return {
      label: 'Moderate',
      surfaceTint: 'bg-amber-50/70',
      borderTone: 'border-amber-200',
      accentText: 'text-amber-950',
      badgeText: 'text-amber-900',
      summary: 'Children, seniors, and anyone with asthma should avoid strenuous roadside activity.'
    };
  }
  if (aqi <= 300) {
    return {
      label: 'Poor',
      surfaceTint: 'bg-orange-50/75',
      borderTone: 'border-orange-200',
      accentText: 'text-orange-950',
      badgeText: 'text-orange-900',
      summary: 'Breathing discomfort on prolonged exposure. Prefer indoor play and enclosed AC transit.'
    };
  }
  if (aqi <= 400) {
    return {
      label: 'Very Poor',
      surfaceTint: 'bg-rose-50/75',
      borderTone: 'border-rose-200',
      accentText: 'text-rose-950',
      badgeText: 'text-rose-900',
      summary: 'Significant respiratory risk. Cancel outdoor sports and wear a well-fitted N95 outdoors.'
    };
  }
  return {
    label: 'Severe',
    surfaceTint: 'bg-red-50/85',
    borderTone: 'border-red-300',
    accentText: 'text-red-950',
    badgeText: 'text-red-900',
    summary: 'High health alert for all family members. Stay indoors and keep windows sealed.'
  };
}

export const POLLUTANT_META: Record<
  PollutantCode,
  { name: string; fullName: string; safeRef: string }
> = {
  pm25: {
    name: 'PM2.5',
    fullName: 'Fine Particulate Matter',
    safeRef: 'India 24h NAAQS: 60 µg/m³'
  },
  pm10: {
    name: 'PM10',
    fullName: 'Coarse Particulate Matter',
    safeRef: 'India 24h NAAQS: 100 µg/m³'
  },
  no2: {
    name: 'NO₂',
    fullName: 'Nitrogen Dioxide',
    safeRef: 'Traffic & combustion indicator'
  },
  so2: {
    name: 'SO₂',
    fullName: 'Sulfur Dioxide',
    safeRef: 'Industrial & fuel emissions'
  },
  co: {
    name: 'CO',
    fullName: 'Carbon Monoxide',
    safeRef: 'Incomplete vehicle exhaust'
  },
  o3: {
    name: 'O₃',
    fullName: 'Ground-Level Ozone',
    safeRef: 'Peaks in sunny afternoons'
  }
};

export interface CommuteModeSpec {
  id: string;
  label: string;
  co2GramsPerKm: number;
  exhaustPmMgPerKm: number;
  inrPerKm: number;
  exposureNote: string;
}

export const COMMUTE_MODES: CommuteModeSpec[] = [
  {
    id: 'car',
    label: 'Private Car (Petrol/Diesel)',
    co2GramsPerKm: 171,
    exhaustPmMgPerKm: 18,
    inrPerKm: 8.5,
    exposureNote: 'Lower direct PM intake with AC recirculation on, but highest per-commuter road emissions.'
  },
  {
    id: 'two-wheeler',
    label: 'Two-Wheeler (Scooter/Bike)',
    co2GramsPerKm: 48,
    exhaustPmMgPerKm: 11,
    inrPerKm: 2.8,
    exposureNote: 'Direct exposure to road dust and tailpipe exhaust; wear a fitted N95 mask.'
  },
  {
    id: 'public',
    label: 'Public Transport (Metro / Electric Bus)',
    co2GramsPerKm: 32,
    exhaustPmMgPerKm: 3,
    inrPerKm: 2.2,
    exposureNote: 'Strong per-passenger efficiency and lower particulate intake inside AC metro coaches.'
  },
  {
    id: 'cycle',
    label: 'Cycling',
    co2GramsPerKm: 0,
    exhaustPmMgPerKm: 0,
    inrPerKm: 0.3,
    exposureNote: 'Zero tailpipe emissions, though rapid breathing increases intake when AQI > 200.'
  },
  {
    id: 'walk',
    label: 'Walking',
    co2GramsPerKm: 0,
    exhaustPmMgPerKm: 0,
    inrPerKm: 0,
    exposureNote: 'Zero tailpipe emissions; choose shaded inner streets away from main junctions when AQI > 150.'
  }
];
