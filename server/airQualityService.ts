import {
  INDIAN_CITIES,
  getDemoSnapshot,
  type AirQualityPayload,
  type PollutantCode,
  type PollutantReading
} from './indianCities.ts';

const AQ_BASE_URL = 'https://airquality.googleapis.com/v1';
const CACHE_TTL_MS = 5 * 60 * 1000;
const cache = new Map<string, { ts: number; data: AirQualityPayload }>();

const ALLOWED_TILE_TYPES = new Set([
  'UAQI_RED_GREEN',
  'UAQI_INDIGO_PERSIAN',
  'PM25_INDIGO_PERSIAN',
  'IND_CPCB'
]);

const POLLUTANT_CODES: PollutantCode[] = ['pm25', 'pm10', 'no2', 'so2', 'co', 'o3'];

function getMapsServerKey(): string | undefined {
  const key =
    process.env.GOOGLE_MAPS_SERVER_KEY?.trim() ||
    process.env.GOOGLE_MAPS_API_KEY?.trim() ||
    process.env.VITE_GOOGLE_MAPS_API_KEY?.trim();
  return key || undefined;
}

function formatUnits(rawUnits?: string): string {
  if (!rawUnits) return 'µg/m³';
  if (rawUnits === 'MICROGRAMS_PER_CUBIC_METER') return 'µg/m³';
  if (rawUnits === 'PARTS_PER_BILLION') return 'ppb';
  if (rawUnits === 'PARTS_PER_MILLION') return 'ppm';
  return rawUnits;
}

function normalizePollutants(apiPollutants: any[] = []): Record<PollutantCode, PollutantReading> {
  const result = {} as Record<PollutantCode, PollutantReading>;

  for (const code of POLLUTANT_CODES) {
    const match = apiPollutants.find((p) => p?.code?.toLowerCase() === code);
    if (
      match &&
      match.concentration &&
      typeof match.concentration.value === 'number' &&
      !Number.isNaN(match.concentration.value)
    ) {
      result[code] = {
        value: Number(match.concentration.value.toFixed(2)),
        unit: formatUnits(match.concentration.units),
        displayName: match.displayName || code.toUpperCase(),
        fullName: match.fullName || null,
        sources: match.additionalInfo?.sources || null,
        effects: match.additionalInfo?.effects || null
      };
    } else {
      result[code] = {
        value: null, // Explicitly null when omitted — never coerced to 0
        unit: code === 'pm25' || code === 'pm10' ? 'µg/m³' : 'ppb',
        displayName: code.toUpperCase(),
        fullName: null
      };
    }
  }

  return result;
}

export async function getCityAirQuality(cityId: string): Promise<AirQualityPayload> {
  const city = INDIAN_CITIES.find((c) => c.id === cityId) || INDIAN_CITIES[0];
  const apiKey = getMapsServerKey();

  if (!apiKey) {
    return getDemoSnapshot(city);
  }

  const cached = cache.get(city.id);
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return cached.data;
  }

  try {
    const response = await fetch(
      `${AQ_BASE_URL}/currentConditions:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Maps-Solution-ID': 'gmp_mcp_codeassist_v1_aistudio'
        },
        body: JSON.stringify({
          universalAqi: true,
          location: {
            latitude: city.lat,
            longitude: city.lng
          },
          extraComputations: [
            'LOCAL_AQI',
            'HEALTH_RECOMMENDATIONS',
            'POLLUTANT_CONCENTRATION',
            'DOMINANT_POLLUTANT_CONCENTRATION',
            'POLLUTANT_ADDITIONAL_INFO'
          ],
          languageCode: 'en'
        })
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      const isQuota =
        response.status === 429 ||
        errorText.includes('RESOURCE_EXHAUSTED') ||
        errorText.includes('RATE_LIMIT_EXCEEDED');
      return {
        city,
        mode: 'api_unavailable',
        isDemo: false,
        quotaExceeded: isQuota,
        error: isQuota
          ? 'Google Air Quality API quota reached. Please verify quota or billing settings.'
          : `Google Air Quality API returned HTTP ${response.status}. Live data is temporarily unavailable.`,
        source: 'Google Maps Platform — Air Quality API (Unavailable)',
        lastUpdated: null,
        aqi: null,
        indexName: 'Unavailable',
        category: 'Unavailable',
        dominantPollutant: null,
        pollutants: normalizePollutants([]),
        healthRecommendations: null
      };
    }

    const raw = (await response.json()) as any;
    const indexes: any[] = Array.isArray(raw.indexes) ? raw.indexes : [];
    const localIndex = indexes.find((idx) => idx.code && idx.code !== 'uaqi');
    const universalIndex = indexes.find((idx) => idx.code === 'uaqi');
    const primaryIndex = localIndex || universalIndex || null;

    const payload: AirQualityPayload = {
      city,
      mode: 'live',
      isDemo: false,
      source: 'Google Maps Platform — Air Quality API',
      lastUpdated: raw.dateTime || new Date().toISOString(),
      aqi: typeof primaryIndex?.aqi === 'number' ? primaryIndex.aqi : null,
      indexName: primaryIndex?.displayName || 'Air Quality Index',
      category: primaryIndex?.category || 'Unavailable',
      dominantPollutant: primaryIndex?.dominantPollutant || null,
      pollutants: normalizePollutants(raw.pollutants),
      healthRecommendations: raw.healthRecommendations || null,
      regionCode: raw.regionCode || 'in'
    };

    cache.set(city.id, { ts: Date.now(), data: payload });
    return payload;
  } catch {
    return {
      city,
      mode: 'api_unavailable',
      isDemo: false,
      error: 'Unable to reach Google Air Quality API right now. Check network connectivity.',
      source: 'Google Maps Platform — Air Quality API (Unavailable)',
      lastUpdated: null,
      aqi: null,
      indexName: 'Unavailable',
      category: 'Unavailable',
      dominantPollutant: null,
      pollutants: normalizePollutants([]),
      healthRecommendations: null
    };
  }
}

export async function fetchHeatmapTile(
  mapType: string,
  z: string,
  x: string,
  y: string
): Promise<{ status: number; contentType?: string; buffer?: Buffer; error?: string; quotaExceeded?: boolean }> {
  const apiKey = getMapsServerKey();
  if (!apiKey) {
    return { status: 503, error: 'Google Air Quality API key is not configured on the server.' };
  }
  if (!ALLOWED_TILE_TYPES.has(mapType)) {
    return { status: 400, error: 'Unsupported heatmap map type.' };
  }

  const zoom = Number(z);
  const tileX = Number(x);
  const tileY = Number(y);
  const maxTiles = Number.isInteger(zoom) && zoom >= 0 && zoom <= 16 ? 1 << zoom : 0;

  if (
    !Number.isInteger(zoom) ||
    zoom < 0 ||
    zoom > 16 ||
    !Number.isInteger(tileX) ||
    tileX < 0 ||
    tileX >= maxTiles ||
    !Number.isInteger(tileY) ||
    tileY < 0 ||
    tileY >= maxTiles
  ) {
    return { status: 400, error: 'Invalid tile coordinates for requested zoom level.' };
  }

  try {
    const tileUrl = `${AQ_BASE_URL}/mapTypes/${encodeURIComponent(mapType)}/heatmapTiles/${zoom}/${tileX}/${tileY}?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(tileUrl, {
      headers: {
        'X-Goog-Maps-Solution-ID': 'gmp_mcp_codeassist_v1_aistudio'
      }
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      const isQuota = res.status === 429 || errBody.includes('RESOURCE_EXHAUSTED');
      return {
        status: res.status,
        quotaExceeded: isQuota,
        error: isQuota ? 'Air Quality tile quota exceeded.' : 'Tile unavailable for requested region or zoom.'
      };
    }

    const arrayBuffer = await res.arrayBuffer();
    return {
      status: 200,
      contentType: res.headers.get('content-type') || 'image/png',
      buffer: Buffer.from(arrayBuffer)
    };
  } catch {
    return { status: 502, error: 'Failed to retrieve heatmap tile from upstream service.' };
  }
}
