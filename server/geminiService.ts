import { GoogleGenAI, Type } from '@google/genai';
import type { AirQualityPayload } from './indianCities.ts';

export interface FamilyProfileInput {
  householdType: string;
  childrenGroup: string;
  commuteMethod: string;
  plannedActivities: string[];
}

export interface ChatHistoryItem {
  role: 'user' | 'assistant';
  text: string;
}

export interface DailyPlanSlot {
  window: string;
  riskLevel: string;
  actions: string[];
}

export interface DailyPlanResponse {
  mode: 'gemini_live' | 'offline_reference';
  summary: string;
  morning: DailyPlanSlot;
  afternoon: DailyPlanSlot;
  evening: DailyPlanSlot;
  notice?: string;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
}

function buildAQContextBlock(aqData: AirQualityPayload, profile?: Partial<FamilyProfileInput>): string {
  const pollutantLines = Object.entries(aqData.pollutants)
    .map(([code, reading]) => {
      const val =
        reading.value !== null && reading.value !== undefined
          ? `${reading.value} ${reading.unit}`
          : 'Unavailable';
      return `${code.toUpperCase()}: ${val}`;
    })
    .join(', ');

  return [
    'CURRENT AIR QUALITY CONTEXT:',
    `- City: ${aqData.city.name}, ${aqData.city.state}`,
    `- Data Status: ${
      aqData.isDemo
        ? 'DEMO REFERENCE SNAPSHOT (Not live readings)'
        : aqData.mode === 'live'
          ? 'LIVE Google Air Quality API'
          : 'API UNAVAILABLE'
    }`,
    `- Last Updated: ${aqData.lastUpdated || 'Not available'}`,
    `- AQI: ${aqData.aqi !== null && aqData.aqi !== undefined ? `${aqData.aqi} (${aqData.category})` : 'Unavailable'}`,
    `- Index Scale: ${aqData.indexName}`,
    `- Dominant Pollutant: ${aqData.dominantPollutant ? aqData.dominantPollutant.toUpperCase() : 'Unavailable'}`,
    `- Pollutants: ${pollutantLines}`,
    `- Urban Context: ${aqData.city.urbanContext}`,
    '',
    'HOUSEHOLD PROFILE:',
    `- Household Type: ${profile?.householdType || 'Urban Indian Family'}`,
    `- Children: ${profile?.childrenGroup || 'Not specified'}`,
    `- Primary Commute: ${profile?.commuteMethod || 'Not specified'}`,
    `- Planned Activities: ${
      Array.isArray(profile?.plannedActivities) && profile.plannedActivities.length > 0
        ? profile.plannedActivities.join(', ')
        : 'General daily routine'
    }`
  ].join('\n');
}

export async function askGeminiCompanion(params: {
  question: string;
  history: ChatHistoryItem[];
  aqData: AirQualityPayload;
  profile?: Partial<FamilyProfileInput>;
}): Promise<{ mode: 'live' | 'unavailable'; reply?: string; error?: string }> {
  const ai = getGeminiClient();
  if (!ai) {
    return {
      mode: 'unavailable',
      error:
        'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Secrets to enable live AI guidance.'
    };
  }

  const contextBlock = buildAQContextBlock(params.aqData, params.profile);
  const systemInstruction = [
    'You are AirAware, an empathetic, practical urban air quality assistant for Indian families (parents, children, working adults, and seniors).',
    'STRICT GUARDRAILS:',
    '1. Ground every answer in the provided CURRENT AIR QUALITY CONTEXT and HOUSEHOLD PROFILE.',
    '2. Never invent, guess, or fabricate AQI numbers or pollutant readings. If a value is Unavailable or Data Status is DEMO REFERENCE SNAPSHOT, explicitly note that.',
    '3. Never provide medical diagnoses, prescriptions, or clinical directives. Advise consulting a qualified physician for respiratory symptoms, asthma flares, or chest discomfort.',
    '4. Give culturally practical advice for Indian cities (school runs, morning walks, metro/auto-rickshaw commutes, cross-ventilation windows, N95 masks, wet mopping vs dry sweeping).',
    '5. Keep answers concise (under 180 words) using clear bullet points.'
  ].join('\n');

  const recentHistory = params.history
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'Family' : 'AirAware'}: ${m.text}`)
    .join('\n');

  const prompt = `${contextBlock}\n\n${recentHistory ? `RECENT CONVERSATION:\n${recentHistory}\n\n` : ''}USER QUESTION:\n${params.question}`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction
      }
    });

    const text = response.text?.trim();
    if (!text) {
      return {
        mode: 'unavailable',
        error: 'Gemini returned an empty response. Please try asking again.'
      };
    }

    return { mode: 'live', reply: text };
  } catch (err: any) {
    const status = err?.status || err?.code;
    if (status === 403 || status === 400) {
      return {
        mode: 'unavailable',
        error: 'Gemini API key rejected. Please check GEMINI_API_KEY in Settings > Secrets.'
      };
    }
    if (status === 429) {
      return {
        mode: 'unavailable',
        error: 'Gemini API rate limit reached. Please try again in a moment.'
      };
    }
    return {
      mode: 'unavailable',
      error: 'Unable to reach Gemini right now. Please try again shortly.'
    };
  }
}

function buildOfflineReferencePlan(
  aqData: AirQualityPayload,
  profile: FamilyProfileInput,
  notice: string
): DailyPlanResponse {
  const aqi = aqData.aqi;
  const isHigh = typeof aqi === 'number' && aqi > 200;
  const isModerate = typeof aqi === 'number' && aqi > 100 && aqi <= 200;
  const hasChildren = profile.childrenGroup !== 'None';

  return {
    mode: 'offline_reference',
    notice,
    summary:
      typeof aqi === 'number'
        ? `Offline reference routine for ${aqData.city.name} (${aqData.isDemo ? 'Demo Snapshot ' : ''}AQI ${aqi} · ${aqData.category}) tailored for ${profile.householdType}.`
        : `Live AQI is currently unavailable for ${aqData.city.name}. Showing a precautionary urban family schedule.`,
    morning: {
      window: '6:00 AM – 10:00 AM',
      riskLevel: isHigh ? 'High Caution' : isModerate ? 'Moderate Caution' : 'Generally Favourable',
      actions: [
        isHigh
          ? 'Keep morning fitness indoors; calm pre-sunrise air often traps fine particles close to street level.'
          : 'Walk in inner residential lanes or green parks away from main arterial intersections.',
        hasChildren
          ? 'During school drop-off, keep vehicle windows up in slow traffic and switch AC to cabin recirculation.'
          : 'Keep road-facing windows shut during the 8:00–10:00 AM peak traffic surge.'
      ]
    },
    afternoon: {
      window: '12:00 PM – 4:00 PM',
      riskLevel: isHigh ? 'Limit Prolonged Outdoors' : 'Better Dispersion Window',
      actions: [
        'Ventilate bedrooms for 15–20 minutes only if outdoor visibility is clear and away from active construction dust.',
        `Commute note (${profile.commuteMethod}): ${
          profile.commuteMethod === 'Two-Wheeler' ||
          profile.commuteMethod === 'Walk / Cycle' ||
          profile.commuteMethod === 'Auto-Rickshaw'
            ? 'Wear a snug N95/FFP2 respirator along busy commuter corridors.'
            : 'Enclosed AC transit with clean cabin filters lowers roadside particulate intake.'
        }`
      ]
    },
    evening: {
      window: '5:00 PM – 9:00 PM',
      riskLevel: isHigh ? 'Move Play Indoors' : 'Monitor Evening Haze',
      actions: [
        isHigh || isModerate
          ? 'Shift children’s evening play indoors and run a HEPA purifier in sleeping spaces if available.'
          : 'Light outdoor play is reasonable; rinse face and hands after returning from traffic-heavy streets.',
        'Use wet mopping indoors instead of dry sweeping to keep settled dust out of indoor air.'
      ]
    }
  };
}

export async function generateDailyPlan(params: {
  aqData: AirQualityPayload;
  profile: FamilyProfileInput;
}): Promise<DailyPlanResponse> {
  const ai = getGeminiClient();
  if (!ai) {
    return buildOfflineReferencePlan(
      params.aqData,
      params.profile,
      'Gemini API key not configured on server — showing rule-based offline reference schedule.'
    );
  }

  const contextBlock = buildAQContextBlock(params.aqData, params.profile);
  const prompt = `${contextBlock}

Create a practical, non-medical daily routine for this urban Indian family for Morning, Afternoon, and Evening.
Respect the data status (if DEMO REFERENCE SNAPSHOT or Unavailable, note it transparently in the summary).
Never fabricate AQI readings or give medical diagnoses.
Reference the family's commute method (${params.profile.commuteMethod}), children (${params.profile.childrenGroup}), and planned activities (${params.profile.plannedActivities.join(', ') || 'routine errands'}).`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction:
          'You are AirAware, an urban Indian family air-quality planner. Output clear, concise, actionable guidance grounded strictly in the provided context.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: {
              type: Type.STRING,
              description: '1-2 sentence overview referencing city, data status, and household profile.'
            },
            morning: {
              type: Type.OBJECT,
              properties: {
                window: { type: Type.STRING },
                riskLevel: { type: Type.STRING },
                actions: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                }
              },
              required: ['window', 'riskLevel', 'actions']
            },
            afternoon: {
              type: Type.OBJECT,
              properties: {
                window: { type: Type.STRING },
                riskLevel: { type: Type.STRING },
                actions: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                }
              },
              required: ['window', 'riskLevel', 'actions']
            },
            evening: {
              type: Type.OBJECT,
              properties: {
                window: { type: Type.STRING },
                riskLevel: { type: Type.STRING },
                actions: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING }
                }
              },
              required: ['window', 'riskLevel', 'actions']
            }
          },
          required: ['summary', 'morning', 'afternoon', 'evening']
        }
      }
    });

    const jsonStr = (response.text ?? '').trim();
    if (!jsonStr) {
      throw new Error('Empty JSON response');
    }
    const parsed = JSON.parse(jsonStr);
    return {
      mode: 'gemini_live',
      summary: parsed.summary,
      morning: parsed.morning,
      afternoon: parsed.afternoon,
      evening: parsed.evening
    };
  } catch {
    return buildOfflineReferencePlan(
      params.aqData,
      params.profile,
      'Gemini AI temporarily unavailable — showing rule-based offline reference schedule.'
    );
  }
}
