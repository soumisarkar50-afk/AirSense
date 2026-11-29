export interface IndianCity {
  id: string;
  name: string;
  state: string;
  lat: number;
  lng: number;
  urbanContext: string;
}

export interface PollutantReading {
  value: number | null;
  unit: string;
  displayName: string;
  fullName: string | null;
  sources?: string | null;
  effects?: string | null;
}

export type PollutantCode = 'pm25' | 'pm10' | 'no2' | 'so2' | 'co' | 'o3';

export interface AirQualityPayload {
  city: IndianCity;
  mode: 'live' | 'demo' | 'api_unavailable';
  isDemo: boolean;
  quotaExceeded?: boolean;
  error?: string;
  source: string;
  lastUpdated: string | null;
  aqi: number | null;
  indexName: string;
  category: string;
  dominantPollutant: string | null;
  pollutants: Record<PollutantCode, PollutantReading>;
  healthRecommendations: {
    generalPopulation?: string;
    children?: string;
    elderly?: string;
    athletes?: string;
    lungDiseasePopulation?: string;
    heartDiseasePopulation?: string;
    pregnantWomen?: string;
  } | null;
  regionCode?: string;
}

export const INDIAN_CITIES: IndianCity[] = [
  {
    id: 'delhi-ncr',
    name: 'New Delhi (Central)',
    state: 'Delhi NCR',
    lat: 28.6139,
    lng: 77.209,
    urbanContext: 'Winter temperature inversion, dense arterial traffic, and regional biomass smoke corridor'
  },
  {
    id: 'gurugram',
    name: 'Gurugram',
    state: 'Haryana (NCR)',
    lat: 28.4595,
    lng: 77.0266,
    urbanContext: 'NH-48 expressway emissions, construction particulate dust, and NCR seasonal haze'
  },
  {
    id: 'noida',
    name: 'Noida',
    state: 'Uttar Pradesh (NCR)',
    lat: 28.5355,
    lng: 77.391,
    urbanContext: 'Residential sectors along Yamuna floodplains and high-density commuter corridors'
  },
  {
    id: 'mumbai',
    name: 'Mumbai (BKC)',
    state: 'Maharashtra',
    lat: 19.0653,
    lng: 72.868,
    urbanContext: 'Sea-breeze dispersion balanced against heavy metro works and arterial road congestion'
  },
  {
    id: 'bengaluru',
    name: 'Bengaluru (Indiranagar)',
    state: 'Karnataka',
    lat: 12.9784,
    lng: 77.6408,
    urbanContext: 'Plateau elevation with peak-hour commuter corridor emissions and dry road dust'
  },
  {
    id: 'kolkata',
    name: 'Kolkata (Park Street)',
    state: 'West Bengal',
    lat: 22.5513,
    lng: 88.352,
    urbanContext: 'Humid river-delta airshed trapping fine particulates during calm evenings'
  },
  {
    id: 'chennai',
    name: 'Chennai (Adyar)',
    state: 'Tamil Nadu',
    lat: 13.0012,
    lng: 80.2565,
    urbanContext: 'Coastal breeze ventilation with humid marine air and urban transport corridors'
  },
  {
    id: 'hyderabad',
    name: 'Hyderabad (Jubilee Hills)',
    state: 'Telangana',
    lat: 17.4326,
    lng: 78.4071,
    urbanContext: 'Deccan plateau winds with rapid urban infrastructure growth and commuter traffic'
  },
  {
    id: 'pune',
    name: 'Pune (Shivajinagar)',
    state: 'Maharashtra',
    lat: 18.5308,
    lng: 73.8475,
    urbanContext: 'Bowl-shaped valley topography with cool morning haze and high two-wheeler density'
  },
  {
    id: 'lucknow',
    name: 'Lucknow (Gomti Nagar)',
    state: 'Uttar Pradesh',
    lat: 26.8467,
    lng: 80.9462,
    urbanContext: 'Indo-Gangetic plain winter stagnation and fine particulate accumulation'
  }
];

interface DemoPreset {
  aqi: number;
  category: string;
  dominantPollutant: string;
  pollutants: Record<PollutantCode, { value: number | null; unit: string }>;
}

const DEMO_SNAPSHOTS: Record<string, DemoPreset> = {
  'delhi-ncr': {
    aqi: 318,
    category: 'Very Poor',
    dominantPollutant: 'pm25',
    pollutants: {
      pm25: { value: 142.4, unit: 'µg/m³' },
      pm10: { value: 248.0, unit: 'µg/m³' },
      no2: { value: 64.2, unit: 'ppb' },
      so2: { value: 14.5, unit: 'ppb' },
      co: { value: 1.85, unit: 'ppm' },
      o3: { value: 28.0, unit: 'ppb' }
    }
  },
  gurugram: {
    aqi: 274,
    category: 'Poor',
    dominantPollutant: 'pm10',
    pollutants: {
      pm25: { value: 112.0, unit: 'µg/m³' },
      pm10: { value: 264.5, unit: 'µg/m³' },
      no2: { value: 52.1, unit: 'ppb' },
      so2: { value: null, unit: 'ppb' },
      co: { value: 1.4, unit: 'ppm' },
      o3: { value: 34.2, unit: 'ppb' }
    }
  },
  noida: {
    aqi: 295,
    category: 'Poor',
    dominantPollutant: 'pm25',
    pollutants: {
      pm25: { value: 124.8, unit: 'µg/m³' },
      pm10: { value: 231.0, unit: 'µg/m³' },
      no2: { value: 58.3, unit: 'ppb' },
      so2: { value: 12.2, unit: 'ppb' },
      co: { value: 1.62, unit: 'ppm' },
      o3: { value: null, unit: 'ppb' }
    }
  },
  mumbai: {
    aqi: 138,
    category: 'Moderate',
    dominantPollutant: 'pm25',
    pollutants: {
      pm25: { value: 51.2, unit: 'µg/m³' },
      pm10: { value: 112.0, unit: 'µg/m³' },
      no2: { value: 38.4, unit: 'ppb' },
      so2: { value: 8.1, unit: 'ppb' },
      co: { value: 0.9, unit: 'ppm' },
      o3: { value: 41.0, unit: 'ppb' }
    }
  },
  bengaluru: {
    aqi: 78,
    category: 'Satisfactory',
    dominantPollutant: 'pm10',
    pollutants: {
      pm25: { value: 24.5, unit: 'µg/m³' },
      pm10: { value: 62.0, unit: 'µg/m³' },
      no2: { value: 26.8, unit: 'ppb' },
      so2: { value: 0, unit: 'ppb' },
      co: { value: 0.55, unit: 'ppm' },
      o3: { value: 36.5, unit: 'ppb' }
    }
  },
  chennai: {
    aqi: 68,
    category: 'Satisfactory',
    dominantPollutant: 'pm25',
    pollutants: {
      pm25: { value: 21.0, unit: 'µg/m³' },
      pm10: { value: 54.0, unit: 'µg/m³' },
      no2: { value: 19.4, unit: 'ppb' },
      so2: { value: 0, unit: 'ppb' },
      co: { value: 0.48, unit: 'ppm' },
      o3: { value: 33.0, unit: 'ppb' }
    }
  }
};

export function getDemoSnapshot(city: IndianCity): AirQualityPayload {
  const preset = DEMO_SNAPSHOTS[city.id] || {
    aqi: 164,
    category: 'Moderate',
    dominantPollutant: 'pm25',
    pollutants: {
      pm25: { value: 61.5, unit: 'µg/m³' },
      pm10: { value: 128.0, unit: 'µg/m³' },
      no2: { value: 41.2, unit: 'ppb' },
      so2: { value: 10.4, unit: 'ppb' },
      co: { value: 1.05, unit: 'ppm' },
      o3: { value: null, unit: 'ppb' }
    }
  };

  return {
    city,
    mode: 'demo',
    isDemo: true,
    source: 'Illustrative Demo Reference (Live Google Air Quality API key not configured on server)',
    lastUpdated: null,
    aqi: preset.aqi,
    indexName: 'India NAQI (Demo Reference)',
    category: preset.category,
    dominantPollutant: preset.dominantPollutant,
    pollutants: {
      pm25: { ...preset.pollutants.pm25, displayName: 'PM2.5', fullName: 'Fine particulate matter (<2.5µm)' },
      pm10: { ...preset.pollutants.pm10, displayName: 'PM10', fullName: 'Coarse particulate matter (<10µm)' },
      no2: { ...preset.pollutants.no2, displayName: 'NO2', fullName: 'Nitrogen dioxide' },
      so2: { ...preset.pollutants.so2, displayName: 'SO2', fullName: 'Sulfur dioxide' },
      co: { ...preset.pollutants.co, displayName: 'CO', fullName: 'Carbon monoxide' },
      o3: { ...preset.pollutants.o3, displayName: 'O3', fullName: 'Ground-level ozone' }
    },
    healthRecommendations: {
      generalPopulation: 'Illustrative demo advice: Verify local official monitors before prolonged outdoor exertion.',
      children: 'Illustrative demo advice: Prefer enclosed or inner-courtyard activities during morning and evening rush hours.',
      elderly: 'Illustrative demo advice: Avoid walking directly beside busy arterial roads during peak traffic.'
    }
  };
}
