import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';

const DEFAULT_CENTER = [20.5937, 78.9629]; // India center fallback
const DEFAULT_ZOOM = 5;
const PIN_ZOOM = 15;

const pinIcon = L.divIcon({
  className: 'nivaran-map-pin',
  html: `<div style="width:26px;height:26px;border-radius:50% 50% 50% 0;background:#713B3B;border:2px solid #FAF8F4;transform:rotate(-45deg);box-shadow:0 2px 6px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;"><div style="width:8px;height:8px;border-radius:50%;background:#FAF8F4;transform:rotate(45deg);"></div></div>`,
  iconSize: [26, 26],
  iconAnchor: [13, 26],
});

export default function LocationPickerMap({
  lat,
  lng,
  onChange,
  onClear,
  readOnly = false,
  height = '240px',
}) {
  const { t } = useLanguage();
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const hasCoords =
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    !Number.isNaN(lat) &&
    !Number.isNaN(lng);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter = hasCoords ? [lat, lng] : DEFAULT_CENTER;
    const initialZoom = hasCoords ? PIN_ZOOM : DEFAULT_ZOOM;

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: initialZoom,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    if (!readOnly) {
      map.on('click', (e) => {
        const nextLat = Number(e.latlng.lat.toFixed(6));
        const nextLng = Number(e.latlng.lng.toFixed(6));
        onChangeRef.current?.({ lat: nextLat, lng: nextLng });
      });
    }

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [readOnly]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (hasCoords) {
      if (!markerRef.current) {
        const marker = L.marker([lat, lng], {
          icon: pinIcon,
          draggable: !readOnly,
        }).addTo(map);

        if (!readOnly) {
          marker.on('dragend', () => {
            const pos = marker.getLatLng();
            onChangeRef.current?.({
              lat: Number(pos.lat.toFixed(6)),
              lng: Number(pos.lng.toFixed(6)),
            });
          });
        }
        markerRef.current = marker;
      } else {
        markerRef.current.setLatLng([lat, lng]);
      }

      const targetZoom = Math.max(map.getZoom(), PIN_ZOOM);
      map.setView([lat, lng], targetZoom, { animate: true });
    } else if (markerRef.current) {
      map.removeLayer(markerRef.current);
      markerRef.current = null;
      map.setView(DEFAULT_CENTER, DEFAULT_ZOOM, { animate: true });
    }
  }, [hasCoords, lat, lng, readOnly]);

  const handleManualInput = (axis, rawValue) => {
    if (rawValue === '') {
      onClear?.();
      return;
    }
    const num = Number(rawValue);
    if (Number.isNaN(num)) return;
    if (axis === 'lat' && (num < -90 || num > 90)) return;
    if (axis === 'lng' && (num < -180 || num > 180)) return;

    onChange?.({
      lat: axis === 'lat' ? Number(num.toFixed(6)) : hasCoords ? lat : 0,
      lng: axis === 'lng' ? Number(num.toFixed(6)) : hasCoords ? lng : 0,
    });
  };

  return (
    <div className="space-y-2.5">
      <div className="border border-[#C9C1B2] bg-[#FAF8F4] overflow-hidden relative">
        <div
          ref={containerRef}
          style={{ height }}
          className="w-full z-0"
          aria-label="Interactive grievance location map"
        />
      </div>

      {!readOnly && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 text-[#585751]">
              <span className="font-mono uppercase">{t('citizen.lodge.mapLat')}</span>
              <input
                type="number"
                step="any"
                min="-90"
                max="90"
                value={hasCoords ? lat : ''}
                onChange={(e) => handleManualInput('lat', e.target.value)}
                placeholder="e.g. 28.6139"
                className="w-28 px-2 py-1 border border-[#C9C1B2] bg-[#FFFFFF] text-[#242725] font-mono text-xs focus:outline-none focus:border-[#713B3B]"
              />
            </label>
            <label className="flex items-center gap-1.5 text-[#585751]">
              <span className="font-mono uppercase">{t('citizen.lodge.mapLng')}</span>
              <input
                type="number"
                step="any"
                min="-180"
                max="180"
                value={hasCoords ? lng : ''}
                onChange={(e) => handleManualInput('lng', e.target.value)}
                placeholder="e.g. 77.2090"
                className="w-28 px-2 py-1 border border-[#C9C1B2] bg-[#FFFFFF] text-[#242725] font-mono text-xs focus:outline-none focus:border-[#713B3B]"
              />
            </label>
          </div>

          <div className="flex items-center gap-3">
            {hasCoords ? (
              <button
                type="button"
                onClick={onClear}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#713B3B] hover:underline cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>{t('citizen.lodge.mapClearPin')}</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 text-[#77766F]">
                <MapPin className="w-3.5 h-3.5" />
                <span>{t('citizen.lodge.mapClickHint')}</span>
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
