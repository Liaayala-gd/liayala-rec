import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useMap,
  useApiLoadingStatus,
  APILoadingStatus,
  useAdvancedMarkerRef,
} from '@vis.gl/react-google-maps';
import L from 'leaflet';
import { MapPin, Phone, Clock, FileCheck2, ExternalLink, Layers, Pencil, Compass } from 'lucide-react';
import { ASUNCION_CENTER, type CentroReciclaje } from '../types/centro';

interface InteractiveMapProps {
  centros: CentroReciclaje[];
  selectedCentro: CentroReciclaje | null;
  onSelectCentro: (centro: CentroReciclaje) => void;
  onEditCentro: (centro: CentroReciclaje) => void;
  googleMapsApiKey: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function GoogleMapsStatusWatcher({ onFallback }: { onFallback: (reason: string) => void }) {
  const status = useApiLoadingStatus();

  useEffect(() => {
    if (status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE) {
      onFallback(status === APILoadingStatus.AUTH_FAILURE ? 'auth_failure' : 'load_failed');
    }
  }, [status, onFallback]);

  useEffect(() => {
    if (status === APILoadingStatus.LOADED) return;
    const timer = window.setTimeout(() => {
      onFallback('timeout');
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [status, onFallback]);

  return null;
}

function GoogleMapCameraSync({ selectedCentro }: { selectedCentro: CentroReciclaje | null }) {
  const map = useMap();

  useEffect(() => {
    if (!map || !selectedCentro) return;
    map.panTo({ lat: selectedCentro.latitud, lng: selectedCentro.longitud });
    const currentZoom = map.getZoom() ?? 13;
    if (currentZoom < 14) {
      map.setZoom(15);
    }
  }, [map, selectedCentro]);

  return null;
}

function GoogleCenterMarker({
  centro,
  isSelected,
  onSelect,
}: {
  centro: CentroReciclaje;
  isSelected: boolean;
  onSelect: (centro: CentroReciclaje) => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: centro.latitud, lng: centro.longitud }}
        title={centro.nombre}
        onClick={() => onSelect(centro)}
        zIndex={isSelected ? 50 : 10}
      >
        <Pin
          background={isSelected ? '#064e3b' : '#059669'}
          borderColor={isSelected ? '#022c22' : '#047857'}
          glyphColor="#ffffff"
          scale={isSelected ? 1.25 : 1}
        />
      </AdvancedMarker>
      {isSelected && marker && (
        <InfoWindow anchor={marker} maxWidth={280} onCloseClick={() => {}}>
          <div className="p-1 text-slate-900">
            <p className="text-[11px] font-medium text-emerald-700">{centro.tipo_centro}</p>
            <p className="mt-0.5 text-sm font-semibold text-slate-900">{centro.nombre}</p>
            <p className="mt-1 text-xs text-slate-600">{centro.direccion}</p>
            <p className="mt-1 text-xs text-slate-500">{centro.horarios}</p>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function LeafletFallbackMap({
  centros,
  selectedCentro,
  onSelectCentro,
}: {
  centros: CentroReciclaje[];
  selectedCentro: CentroReciclaje | null;
  onSelectCentro: (centro: CentroReciclaje) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelectCentro);

  useEffect(() => {
    onSelectRef.current = onSelectCentro;
  }, [onSelectCentro]);

  useEffect(() => {
    if (!containerRef.current || mapInstanceRef.current) return;

    const map = L.map(containerRef.current, {
      center: [ASUNCION_CENTER.lat, ASUNCION_CENTER.lng],
      zoom: 13,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    markersLayerRef.current = layerGroup;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    const validCoords: [number, number][] = [];

    centros.forEach((centro) => {
      if (!Number.isFinite(centro.latitud) || !Number.isFinite(centro.longitud)) return;
      const isSelected = selectedCentro?.id === centro.id;
      validCoords.push([centro.latitud, centro.longitud]);

      const icon = L.divIcon({
        className: 'ecoruta-leaflet-pin',
        html: `<div style="
          width:${isSelected ? 34 : 26}px;
          height:${isSelected ? 34 : 26}px;
          border-radius:9999px;
          background:${isSelected ? '#064e3b' : '#059669'};
          border:3px solid #ffffff;
          box-shadow:0 4px 12px rgba(6,78,59,0.35);
          display:flex;
          align-items:center;
          justify-content:center;
          color:#ffffff;
          font-weight:700;
          font-size:${isSelected ? 13 : 11}px;
          transform:translate(-50%,-50%);
        ">♻</div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([centro.latitud, centro.longitud], {
        icon,
        zIndexOffset: isSelected ? 500 : 100,
      });

      marker.bindPopup(
        `<div style="min-width:200px;font-family:'Plus Jakarta Sans',sans-serif;">
          <div style="font-size:11px;font-weight:600;color:#047857;">${escapeHtml(centro.tipo_centro)}</div>
          <div style="font-size:14px;font-weight:700;color:#0f172a;margin-top:2px;">${escapeHtml(centro.nombre)}</div>
          <div style="font-size:12px;color:#475569;margin-top:4px;">${escapeHtml(centro.direccion)}</div>
          <div style="font-size:11px;color:#64748b;margin-top:4px;">${escapeHtml(centro.horarios)}</div>
        </div>`,
        { offset: [0, -14] }
      );

      marker.on('click', () => {
        onSelectRef.current(centro);
      });

      marker.addTo(layer);

      if (isSelected) {
        marker.openPopup();
      }
    });

    if (selectedCentro && Number.isFinite(selectedCentro.latitud) && Number.isFinite(selectedCentro.longitud)) {
      map.setView([selectedCentro.latitud, selectedCentro.longitud], Math.max(map.getZoom(), 14), {
        animate: true,
      });
    } else if (validCoords.length > 1) {
      map.fitBounds(validCoords, { padding: [36, 36], maxZoom: 14 });
    }
  }, [centros, selectedCentro]);

  return <div ref={containerRef} className="h-full w-full" aria-label="Mapa interactivo con OpenStreetMap y Leaflet" />;
}

export function InteractiveMap({
  centros,
  selectedCentro,
  onSelectCentro,
  onEditCentro,
  googleMapsApiKey,
}: InteractiveMapProps) {
  const [fallbackReason, setFallbackReason] = useState<string | null>(
    googleMapsApiKey ? null : 'no_key'
  );
  const [preferLeaflet, setPreferLeaflet] = useState<boolean>(false);

  useEffect(() => {
    if (!googleMapsApiKey) {
      setFallbackReason('no_key');
    } else {
      setFallbackReason(null);
    }
  }, [googleMapsApiKey]);

  useEffect(() => {
    const handleFallback = (ev: Event) => {
      const customEv = ev as CustomEvent<string>;
      setFallbackReason(customEv.detail || 'maps_error');
    };
    window.addEventListener('gmp-map-fallback', handleFallback);
    return () => window.removeEventListener('gmp-map-fallback', handleFallback);
  }, []);

  const handleFallback = useCallback((reason: string) => {
    setFallbackReason((prev) => prev ?? reason);
  }, []);

  const usingLeaflet = !googleMapsApiKey || Boolean(fallbackReason) || preferLeaflet;

  const engineLabel = usingLeaflet
    ? 'OpenStreetMap · Leaflet'
    : 'Google Maps Platform';

  const fallbackMessage =
    fallbackReason === 'no_key'
      ? 'Modo OpenStreetMap activo automáticamente (agrega VITE_GOOGLE_MAPS_API_KEY para usar Google Maps).'
      : fallbackReason
        ? 'Google Maps no pudo completarse en este entorno; se activó automáticamente el mapa interactivo con Leaflet y OpenStreetMap.'
        : null;

  return (
    <section
      id="mapa"
      className="rounded-xl border border-slate-200 bg-white overflow-hidden"
      aria-label="Mapa interactivo de centros de reciclaje"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-emerald-700 shrink-0" />
            <h2 className="text-base font-semibold text-slate-900">
              Mapa de puntos de recolección en Asunción
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Motor activo: <span className="font-medium text-slate-700">{engineLabel}</span>
            <span aria-hidden="true"> · </span>
            <span className="font-mono tabular-nums">{centros.length}</span> ubicaciones visibles
          </p>
        </div>

        {googleMapsApiKey && !fallbackReason && (
          <button
            type="button"
            onClick={() => setPreferLeaflet((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Layers className="h-3.5 w-3.5 text-emerald-700" />
            {preferLeaflet ? 'Usar Google Maps' : 'Cambiar a OpenStreetMap'}
          </button>
        )}
      </div>

      {fallbackMessage && (
        <div className="border-b border-emerald-100 bg-emerald-50/70 px-4 py-2 text-xs text-emerald-900 sm:px-5">
          {fallbackMessage}
        </div>
      )}

      <div className="relative h-[380px] sm:h-[440px] w-full bg-slate-100">
        {usingLeaflet ? (
          <LeafletFallbackMap
            centros={centros}
            selectedCentro={selectedCentro}
            onSelectCentro={onSelectCentro}
          />
        ) : (
          <APIProvider apiKey={googleMapsApiKey} libraries={['marker']} language="es" region="PY">
            <GoogleMapsStatusWatcher onFallback={handleFallback} />
            <GoogleMap
              mapId="DEMO_MAP_ID"
              defaultCenter={ASUNCION_CENTER}
              defaultZoom={13}
              gestureHandling="greedy"
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              style={{ width: '100%', height: '100%' }}
            >
              <GoogleMapCameraSync selectedCentro={selectedCentro} />
              {centros.map((centro) => (
                <GoogleCenterMarker
                  key={centro.id}
                  centro={centro}
                  isSelected={selectedCentro?.id === centro.id}
                  onSelect={onSelectCentro}
                />
              ))}
            </GoogleMap>
          </APIProvider>
        )}
      </div>

      <div className="border-t border-slate-200 bg-slate-50/60 p-4 sm:p-5">
        {selectedCentro ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-emerald-700">
                  {selectedCentro.tipo_centro}
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono tabular-nums text-slate-500">
                    {selectedCentro.latitud.toFixed(4)}, {selectedCentro.longitud.toFixed(4)}
                  </span>
                </p>
                <h3 className="mt-1 text-lg font-semibold text-slate-900">
                  {selectedCentro.nombre}
                </h3>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onEditCentro(selectedCentro)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Editar
                </button>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${selectedCentro.latitud},${selectedCentro.longitud}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-medium text-white hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Abrir ruta
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 text-sm text-slate-700 sm:grid-cols-2">
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 text-emerald-700 shrink-0" />
                <div>
                  <span className="block text-xs font-medium text-slate-500">Dirección</span>
                  <span>{selectedCentro.direccion}</span>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Phone className="mt-0.5 h-4 w-4 text-emerald-700 shrink-0" />
                <div>
                  <span className="block text-xs font-medium text-slate-500">Contacto</span>
                  <span className="tabular-nums">{selectedCentro.contacto}</span>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Clock className="mt-0.5 h-4 w-4 text-emerald-700 shrink-0" />
                <div>
                  <span className="block text-xs font-medium text-slate-500">Horarios</span>
                  <span>{selectedCentro.horarios}</span>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <FileCheck2 className="mt-0.5 h-4 w-4 text-emerald-700 shrink-0" />
                <div>
                  <span className="block text-xs font-medium text-slate-500">Condiciones de recepción</span>
                  <span>{selectedCentro.condiciones}</span>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-3">
              <span className="text-xs font-medium text-slate-500">Materiales aceptados: </span>
              <span className="text-sm font-medium text-emerald-800">
                {selectedCentro.materiales.join(' · ')}
              </span>
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-500">
            Haz clic en cualquier marcador del mapa o en «Ver en mapa» en una tarjeta para consultar la dirección, contacto, horarios, materiales y condiciones del centro.
          </p>
        )}
      </div>
    </section>
  );
}
