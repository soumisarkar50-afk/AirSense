import type { PollutantCode, PollutantReading } from '../../../server/indianCities';
import { POLLUTANT_META, formatPollutantValue } from '../../utils/aqiUtils';

interface PollutantCardProps {
  code: PollutantCode;
  data?: PollutantReading;
}

export default function PollutantCard({ code, data }: PollutantCardProps) {
  const meta = POLLUTANT_META[code];
  const formatted = formatPollutantValue(data?.value);
  const isUnavailable = formatted === null;

  return (
    <article className="bg-white rounded-2xl border border-emerald-900/10 p-5 flex flex-col justify-between transition-colors hover:border-emerald-900/20">
      <div>
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-sm font-bold text-[#14532D]">{meta.name}</h3>
          <span className="text-xs text-slate-500 font-mono">
            {isUnavailable ? 'No reading' : data?.unit}
          </span>
        </div>
        <p className="text-xs text-slate-500 mt-0.5">{meta.fullName}</p>
      </div>

      <div className="my-5">
        {isUnavailable ? (
          <div>
            <p className="text-2xl font-bold text-slate-400">Unavailable</p>
            <p className="text-xs text-slate-400 mt-1">
              Station reading omitted (distinct from 0)
            </p>
          </div>
        ) : (
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-extrabold font-mono tabular-nums text-slate-900">
              {formatted}
            </span>
            <span className="text-xs font-medium text-slate-500">{data?.unit}</span>
          </div>
        )}
      </div>

      <p className="text-xs text-slate-500 border-t border-slate-100 pt-2.5">
        {meta.safeRef}
      </p>
    </article>
  );
}
