import { useCallback, useEffect, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  APILoadingStatus,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useApiLoadingStatus,
  useMap
} from '@vis.gl/react-google-maps';
import { Info, Layers, MapPin } from 'lucide-react';
import type { AirQualityPayload } from '../../../server/indianCities';
import { getAqiAppearance } from '../../utils/aqiUtils';

const HEATMAP_TYPES = [
  { id: 'UAQI_RED_GREEN', label: 'Universal AQI (Red–Green)' },
  { id: 'IND_CPCB', label: 'India CPCB AQI' },
  { id: 'UAQI_INDIGO_PERSIAN', label: 'Universal AQI (Indigo)' },
  { id: 'PM25_INDIGO_PERSIAN', label: 'PM2.5 Concentration' }
] as const;

type HeatmapTypeId = (typeof HEATMAP_TYPES)[number]['id'];

function HeatmapOverlayLayer({
  mapType,
  visible,
  opacity,
  onTileAvailabilityChange
}: {
  mapType: HeatmapTypeId;
  visible: boolean;
  opacity: number;
  onTileAvailabilityChange: (msg: string | null) => void;
}) {
  const map = useMap();

  useEffect(() => {
    const gMaps = (window as unknown as { google?: { maps?: any } }).google?.maps;
    if (!map || !gMaps) return;

    map.overlayMapTypes.clear();
    onTileAvailabilityChange(null);

    if (!visible) return;

    const tileLayer = new gMaps.ImageMapType({
      getTileUrl: (coord: { x: number; y: number }, zoom: number) => {
        if (zoom < 0 || zoom > 16) return null;
        const maxTiles = 1 << zoom;
        if (coord.y < 0 || coord.y >= maxTiles) return null;
        const normalizedX = ((coord.x % maxTiles) + maxTiles) % maxTiles;
        return `/api/air-quality/tiles/${encodeURIComponent(mapType)}/${zoom}/${normalizedX}/${coord.y}`;
      },
      tileSize: new gMaps.Size(256, 256),
      maxZoom: 16,
      minZoom: 0,
      opacity,
      name: 'Google Air Quality Heatmap'
    });

    map.overlayMapTypes.insertAt(0, tileLayer);

    return () => {
      map.overlayMapTypes.clear();
    };
  }, [map, mapType, visible, opacity, onTileAvailabilityChange]);

  return null;
}

function InteractiveMapCanvas({
  aqData,
  mapType,
  showOverlay,
  opacity,
  onTileNote
}: {
  aqData: AirQualityPayload;
  mapType: HeatmapTypeId;
  showOverlay: boolean;
  opacity: number;
  onTileNote: (msg: string | null) => void;
}) {
  const status = useApiLoadingStatus();
  const [infoOpen, setInfoOpen] = useState(true);
  const [markerEl, setMarkerEl] = useState<any>(null);
  const handleMarkerRef = useCallback((m: any) => setMarkerEl(m), []);

  const city = aqData.city;

  if (status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE) {
    return (
      <div className="h-[440px] flex flex-col items-center justify-center p-8 text-center bg-emerald-50/40">
        <MapPin className="w-8 h-8 text-[#14532D] mb-2" />
        <h3 className="text-base font-bold text-slate-900">Google Maps Basemap Unavailable</h3>
        <p className="text-xs text-slate-600 mt-1 max-w-md leading-relaxed">
          Check that Maps JavaScript API is enabled for your key and domain referrers are allowed.
          Selected location: {city.name} ({city.lat.toFixed(4)}°N, {city.lng.toFixed(4)}°E).
        </p>
      </div>
    );
  }

  return (
    <div className="w-full h-[440px]">
      <GoogleMap
        center={{ lat: city.lat, lng: city.lng }}
        defaultZoom={11}
        mapId="DEMO_MAP_ID"
        gestureHandling="greedy"
        streetViewControl={false}
        mapTypeControl={false}
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        style={{ width: '100%', height: '100%' }}
      >
        <HeatmapOverlayLayer
          mapType={mapType}
          visible={showOverlay}
          opacity={opacity}
          onTileAvailabilityChange={onTileNote}
        />

        <AdvancedMarker
          ref={handleMarkerRef}
          position={{ lat: city.lat, lng: city.lng }}
          onClick={() => setInfoOpen(true)}
          title={`${city.name} Air Quality`}
        >
          <Pin background="#14532D" glyphColor="#FFFFFF" borderColor="#0F291E" />
        </AdvancedMarker>

        {infoOpen && markerEl && (
          <InfoWindow anchor={markerEl} onCloseClick={() => setInfoOpen(false)}>
            <div className="p-1 text-slate-900 max-w-[210px]">
              <p className="font-bold text-sm">{city.name}</p>
              <p className="text-xs text-slate-600 mt-0.5">
                {aqData.isDemo ? 'Demo Snapshot · ' : ''}AQI:{' '}
                <span className="font-mono font-semibold">{aqData.aqi ?? 'Unavailable'}</span> (
                {aqData.category})
              </p>
            </div>
          </InfoWindow>
        )}
      </GoogleMap>
    </div>
  );
}

export default function AirQualityMapView({ aqData }: { aqData: AirQualityPayload | null }) {
  const [mapType, setMapType] = useState<HeatmapTypeId>('UAQI_RED_GREEN');
  const [showOverlay, setShowOverlay] = useState(true);
  const [opacity, setOpacity] = useState(0.65);
  const [tileNote, setTileNote] = useState<string | null>(null);

  if (!aqData) return null;

  const mapsBrowserKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim();
  const city = aqData.city;
  const appearance = getAqiAppearance(aqData.aqi);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-emerald-900/10 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[#14532D]">Regional Air Quality Map</h2>
          <p className="text-xs text-slate-600 mt-0.5 font-mono tabular-nums">
            {city.name} · {city.lat.toFixed(4)}°N, {city.lng.toFixed(4)}°E
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2 bg-emerald-50/70 border border-emerald-900/15 rounded-xl px-3 min-h-[40px]">
            <Layers className="w-4 h-4 text-[#14532D] shrink-0" />
            <label htmlFor="heatmap-layer-select" className="sr-only">
              Select Air Quality Heatmap Layer
            </label>
            <select
              id="heatmap-layer-select"
              value={mapType}
              onChange={(e) => setMapType(e.target.value as HeatmapTypeId)}
              className="bg-transparent text-xs font-semibold text-[#14532D] focus:outline-none cursor-pointer"
            >
              {HEATMAP_TYPES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer min-h-[40px]">
            <input
              type="checkbox"
              checked={showOverlay}
              onChange={(e) => setShowOverlay(e.target.checked)}
              className="accent-[#14532D]"
            />
            <span>Heatmap Overlay</span>
          </label>

          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span>Opacity</span>
            <input
              type="range"
              min="0.2"
              max="0.9"
              step="0.05"
              value={opacity}
              onChange={(e) => setOpacity(Number(e.target.value))}
              className="w-20 accent-[#14532D]"
              aria-label="Heatmap overlay opacity"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-emerald-900/10 overflow-hidden min-h-[440px]">
          {mapsBrowserKey ? (
            <APIProvider
              apiKey={mapsBrowserKey}
              language="en"
              region="IN"
            >
              <InteractiveMapCanvas
                aqData={aqData}
                mapType={mapType}
                showOverlay={showOverlay}
                opacity={opacity}
                onTileNote={setTileNote}
              />
            </APIProvider>
          ) : (
            <div className="h-[440px] flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-emerald-50/60 to-white">
              <div className="h-12 w-12 rounded-2xl bg-[#14532D] text-white flex items-center justify-center mb-3">
                <MapPin className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                Google Maps Interactive Viewport Ready
              </h3>
              <p className="text-xs text-slate-600 mt-1.5 max-w-md leading-relaxed">
                Configure <code className="font-mono">VITE_GOOGLE_MAPS_API_KEY</code> in Settings to
                render the interactive Google Map with proxied 500m-resolution Air Quality heatmap
                tiles over {city.name}.
              </p>
              <p className="text-xs font-mono tabular-nums text-[#14532D] mt-4">
                Pinned Location: {city.name} ({city.lat.toFixed(4)}°N, {city.lng.toFixed(4)}°E)
              </p>
            </div>
          )}
        </div>

        <aside className="lg:col-span-4 bg-white rounded-2xl border border-emerald-900/10 p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <h3 className="text-base font-bold text-[#14532D]">Understanding Local Levels</h3>

            <div className={`rounded-xl border ${appearance.borderTone} ${appearance.surfaceTint} p-4`}>
              <p className="text-xs font-medium text-slate-600">
                {aqData.isDemo ? 'Demo Snapshot Reading' : 'Current Reading'}
              </p>
              <p className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 mt-1">
                {aqData.aqi ?? '—'}{' '}
                <span className={`text-sm font-sans font-bold ${appearance.badgeText}`}>
                  · {aqData.category}
                </span>
              </p>
            </div>

            <div className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
              <p>
                <strong className="text-slate-900">Local Drivers:</strong> {city.urbanContext}.
              </p>
              <p>
                <strong className="text-slate-900">Dominant Pollutant:</strong>{' '}
                <span className="uppercase font-semibold">
                  {aqData.dominantPollutant || 'Unavailable'}
                </span>
                . {appearance.summary}
              </p>
            </div>

            <div className="border-t border-slate-100 pt-3 space-y-2">
              <p className="text-xs font-semibold text-slate-900">Heatmap Colour Guide</p>
              <div className="grid grid-cols-3 gap-1.5 text-[11px] text-slate-600">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600 shrink-0" />
                  <span>Low / Good</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-amber-500 shrink-0" />
                  <span>Moderate</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-xs bg-rose-600 shrink-0" />
                  <span>Poor / Severe</span>
                </div>
              </div>
            </div>
          </div>

          <div className="text-xs text-slate-500 border-t border-slate-100 pt-3 flex items-start gap-2">
            <Info className="w-4 h-4 text-[#14532D] shrink-0 mt-0.5" />
            <span>
              {tileNote ||
                'Heatmap tiles are served through the AirAware Node.js proxy so Air Quality credentials stay strictly on the server.'}
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
