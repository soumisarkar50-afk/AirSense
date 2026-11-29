import { useEffect, useState } from 'react';
import { Send, ShieldCheck, Sparkles } from 'lucide-react';
import type { AirQualityPayload } from '../../../server/indianCities';
import type { ChatHistoryItem, FamilyProfileInput } from '../../../server/geminiService';
import { api } from '../../lib/api';

const STARTER_PROMPTS = [
  'Is it safe for my 8-year-old to play outdoors at 5 PM today?',
  'When should we open windows for fresh air in our apartment?',
  'Which mask works best for a two-wheeler or auto commute?',
  'How can elderly parents reduce indoor dust exposure?'
];

interface GeminiCompanionViewProps {
  aqData: AirQualityPayload | null;
  profile: FamilyProfileInput;
}

export default function GeminiCompanionView({ aqData, profile }: GeminiCompanionViewProps) {
  const [messages, setMessages] = useState<ChatHistoryItem[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!aqData) return;
    setMessages([
      {
        role: 'assistant',
        text: `Namaste! I'm AirAware, your family air quality companion grounded in ${aqData.city.name}'s current context (${aqData.isDemo ? 'Demo Snapshot · ' : ''}AQI ${aqData.aqi ?? 'Unavailable'} — ${aqData.category}). Ask about school runs, outdoor play, masks, or indoor air habits.`
      }
    ]);
  }, [aqData?.city.id]);

  async function sendMessage(textOverride?: string) {
    const trimmed = (textOverride ?? input).trim();
    if (!trimmed || sending || !aqData) return;

    const nextHistory: ChatHistoryItem[] = [...messages, { role: 'user', text: trimmed }];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const res = await api.chatCompanion({
        question: trimmed,
        history: nextHistory,
        cityId: aqData.city.id,
        profile
      });

      if (res.mode === 'unavailable' || !res.reply) {
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            text:
              res.error ||
              'Gemini AI is currently unavailable. Please verify your server configuration.'
          }
        ]);
      } else {
        setMessages((prev) => [...prev, { role: 'assistant', text: res.reply! }]);
      }
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: `Unable to reach Gemini Companion: ${err?.message || 'Network error'}`
        }
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="bg-white rounded-2xl border border-emerald-900/10 overflow-hidden flex flex-col h-[620px]">
      <div className="px-6 py-4 border-b border-emerald-900/10 bg-emerald-50/40 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-[#14532D] text-white flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#14532D]">Gemini Family Companion</h2>
            <p className="text-xs text-slate-600">
              {aqData?.city.name || 'City'} ·{' '}
              {aqData?.isDemo ? 'Demo Snapshot' : 'Live Context'} · AQI{' '}
              <span className="font-mono tabular-nums font-semibold">
                {aqData?.aqi ?? 'Unavailable'}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-slate-600">
          <ShieldCheck className="w-4 h-4 text-[#14532D] shrink-0" />
          <span>Practical guidance only · No medical diagnoses</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 text-sm whitespace-pre-line leading-relaxed ${
                m.role === 'user'
                  ? 'bg-[#14532D] text-white'
                  : 'bg-emerald-50/70 text-slate-800 border border-emerald-900/10'
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}
        {sending && (
          <div className="text-xs text-slate-500">
            Checking {aqData?.city.name} conditions with Gemini...
          </div>
        )}
      </div>

      <div className="px-5 py-2.5 border-t border-slate-100 flex gap-2 overflow-x-auto">
        {STARTER_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => sendMessage(q)}
            disabled={sending || !aqData}
            className="min-h-[36px] shrink-0 text-xs px-3 py-1.5 rounded-lg bg-emerald-50/70 hover:bg-emerald-100/80 text-[#14532D] border border-emerald-900/15 transition-colors whitespace-nowrap"
          >
            {q}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="p-4 border-t border-emerald-900/10 flex gap-2.5"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about school sports, cross-ventilation, or commute masks..."
          className="flex-1 min-h-[42px] rounded-xl border border-slate-200 px-4 py-2 text-sm focus:outline-none focus:border-[#14532D]"
        />
        <button
          type="submit"
          disabled={sending || !input.trim() || !aqData}
          className="min-h-[42px] px-5 py-2 rounded-xl bg-[#14532D] text-white text-sm font-semibold hover:bg-[#166534] disabled:opacity-50 inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <Send className="w-4 h-4" />
          <span>Send</span>
        </button>
      </form>
    </div>
  );
}
