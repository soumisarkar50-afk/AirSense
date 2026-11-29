import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { INDIAN_CITIES } from './server/indianCities.ts';
import { fetchHeatmapTile, getCityAirQuality } from './server/airQualityService.ts';
import { askGeminiCompanion, generateDailyPlan, type ChatHistoryItem, type FamilyProfileInput } from './server/geminiService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_HOUSEHOLD_TYPES = new Set([
  'Nuclear Family with Children',
  'Joint Family (Kids & Seniors)',
  'Working Couple',
  'Senior Citizen Household'
]);

const ALLOWED_CHILDREN_GROUPS = new Set([
  'None',
  'Toddlers (0-5 yrs)',
  'School-age (6-14 yrs)',
  'Teens (15-18 yrs)'
]);

const ALLOWED_COMMUTE_METHODS = new Set([
  'Metro / Public Transit',
  'Private Car (AC)',
  'Two-Wheeler',
  'Auto-Rickshaw',
  'Walk / Cycle'
]);

function sanitizeProfile(raw: any): FamilyProfileInput {
  const householdType = ALLOWED_HOUSEHOLD_TYPES.has(raw?.householdType)
    ? raw.householdType
    : 'Nuclear Family with Children';
  const childrenGroup = ALLOWED_CHILDREN_GROUPS.has(raw?.childrenGroup)
    ? raw.childrenGroup
    : 'School-age (6-14 yrs)';
  const commuteMethod = ALLOWED_COMMUTE_METHODS.has(raw?.commuteMethod)
    ? raw.commuteMethod
    : 'Metro / Public Transit';
  const plannedActivities = Array.isArray(raw?.plannedActivities)
    ? raw.plannedActivities
        .filter((item: unknown): item is string => typeof item === 'string' && item.trim().length > 0)
        .map((item: string) => item.trim().slice(0, 60))
        .slice(0, 10)
    : ['School Drop-off', 'Kids Outdoor Sports'];

  return {
    householdType,
    childrenGroup,
    commuteMethod,
    plannedActivities
  };
}

function sanitizeCityId(rawCityId: unknown): string {
  if (typeof rawCityId === 'string' && /^[a-z0-9-]+$/.test(rawCityId)) {
    return rawCityId;
  }
  return 'delhi-ncr';
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    const mapsServerKey = Boolean(
      process.env.GOOGLE_MAPS_SERVER_KEY?.trim() ||
        process.env.GOOGLE_MAPS_API_KEY?.trim() ||
        process.env.VITE_GOOGLE_MAPS_API_KEY?.trim()
    );
    res.json({
      ok: true,
      services: {
        airQualityConfigured: mapsServerKey,
        geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim())
      }
    });
  });

  app.get('/api/cities', (_req, res) => {
    res.json({ cities: INDIAN_CITIES });
  });

  app.get('/api/air-quality/tiles/:mapType/:z/:x/:y', async (req, res) => {
    const { mapType, z, x, y } = req.params;
    const tile = await fetchHeatmapTile(mapType, z, x, y);
    if (tile.status !== 200 || !tile.buffer) {
      return res.status(tile.status).json({
        error: tile.error || 'Tile unavailable',
        quotaExceeded: Boolean(tile.quotaExceeded)
      });
    }
    res.setHeader('Content-Type', tile.contentType || 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=1800');
    return res.send(tile.buffer);
  });

  app.get('/api/air-quality/:cityId', async (req, res) => {
    const cityId = sanitizeCityId(req.params.cityId);
    const data = await getCityAirQuality(cityId);
    return res.json(data);
  });

  app.post('/api/companion/chat', async (req, res) => {
    const body = req.body || {};
    const question = typeof body.question === 'string' ? body.question.trim().slice(0, 1000) : '';
    if (!question) {
      return res.status(400).json({ error: 'Please enter a question for AirAware.' });
    }

    const cityId = sanitizeCityId(body.cityId);
    const profile = sanitizeProfile(body.profile);
    const history: ChatHistoryItem[] = Array.isArray(body.history)
      ? body.history
          .filter(
            (m: any): m is ChatHistoryItem =>
              (m?.role === 'user' || m?.role === 'assistant') && typeof m?.text === 'string'
          )
          .slice(-6)
          .map((m: ChatHistoryItem) => ({ role: m.role, text: m.text.slice(0, 1200) }))
      : [];

    const aqData = await getCityAirQuality(cityId);
    const result = await askGeminiCompanion({ question, history, aqData, profile });
    return res.json(result);
  });

  app.post('/api/planner/generate', async (req, res) => {
    const body = req.body || {};
    const cityId = sanitizeCityId(body.cityId);
    const profile = sanitizeProfile(body.profile);

    const aqData = await getCityAirQuality(cityId);
    const plan = await generateDailyPlan({ aqData, profile });
    return res.json(plan);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`AirAware server running on http://0.0.0.0:${port}`);
  });
}

startServer();
