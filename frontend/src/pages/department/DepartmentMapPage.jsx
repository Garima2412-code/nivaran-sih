import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, AlertCircle, ArrowRight } from 'lucide-react';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge, PriorityBadge } from '../../components/common/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import { getAllGrievances } from '../../services/grievanceService';
import { extractApiError } from '../../services/api';
import { pageTransition } from '../../utils/motion';

export default function DepartmentMapPage() {
  const { user } = useAuth();
  const [grievances, setGrievances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);

  useEffect(() => {
    let active = true;
    getAllGrievances()
      .then((list) => {
        if (active) {
          setGrievances(Array.isArray(list) ? list : []);
          setError('');
        }
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Unable to load complaint locations.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const geoComplaints = useMemo(
    () =>
      grievances.filter(
        (g) =>
          typeof g.location?.lat === 'number' &&
          typeof g.location?.lng === 'number' &&
          !Number.isNaN(g.location.lat) &&
          !Number.isNaN(g.location.lng)
      ),
    [grievances]
  );

  useEffect(() => {
    if (loading || !mapContainerRef.current) return;

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const defaultCenter =
      geoComplaints.length > 0
        ? [geoComplaints[0].location.lat, geoComplaints[0].location.lng]
        : [28.6139, 77.209];

    const map = L.map(mapContainerRef.current).setView(defaultCenter, geoComplaints.length > 0 ? 12 : 5);
    mapInstanceRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    const bounds = [];
    geoComplaints.forEach((g) => {
      const pos = [g.location.lat, g.location.lng];
      bounds.push(pos);
      const color = g.priority === 'High' ? '#713B3B' : '#A68B59';
      L.circleMarker(pos, {
        radius: 8,
        color,
        fillColor: color,
        fillOpacity: 0.75,
        weight: 2,
      })
        .addTo(map)
        .bindPopup(
          `<strong>${g.grievanceId}</strong><br/>${g.title}<br/><small>Status: ${g.status} · Priority: ${g.priority}</small>`
        );
    });

    if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [30, 30] });
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [loading, geoComplaints]);

  return (
    <motion.div {...pageTransition} className="space-y-8">
      <div className="border-b border-[#D6CFC2] pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#713B3B]">
          {user?.department?.name || 'Department'} Geo-Operations
        </p>
        <h1 className="font-heading text-2xl sm:text-3xl font-semibold text-[#242725] mt-1">
          Department Location Map
        </h1>
        <p className="text-sm text-[#585751] mt-1">
          Geo-tagged complaint hotspots within your department ({geoComplaints.length} mapped of {grievances.length} total).
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="border border-[#713B3B]/40 bg-[#713B3B]/8 px-4 py-3 text-sm text-[#713B3B] flex items-center gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <LoadingState label="Loading complaint locations..." rows={4} />
      ) : (
        <div className="space-y-6">
          <div className="border border-[#D6CFC2] bg-[#FAF8F4] overflow-hidden">
            <div ref={mapContainerRef} className="w-full h-[380px] z-0" />
          </div>

          <div className="border border-[#D6CFC2] bg-[#FAF8F4] divide-y divide-[#E8E3D9]">
            <div className="px-4 py-3 bg-[#E8E3D9]/60 text-[11px] uppercase tracking-[0.1em] font-semibold text-[#585751]">
              Complaints with Location Details ({grievances.filter((g) => g.location?.address || g.location?.lat).length})
            </div>
            {grievances.filter((g) => g.location?.address || typeof g.location?.lat === 'number').length === 0 ? (
              <p className="p-6 text-sm text-[#585751]">
                No complaints in your department have location addresses or coordinates yet.
              </p>
            ) : (
              grievances
                .filter((g) => g.location?.address || typeof g.location?.lat === 'number')
                .map((g) => (
                  <div key={g._id} className="p-4 flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[#713B3B]">{g.grievanceId}</span>
                        <StatusBadge status={g.status} />
                        <PriorityBadge priority={g.priority} />
                      </div>
                      <p className="text-sm font-medium text-[#242725]">{g.title}</p>
                      <p className="text-xs text-[#585751] flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#713B3B]" />
                        <span>
                          {g.location?.address || `${g.location?.lat}, ${g.location?.lng}`}
                        </span>
                      </p>
                    </div>
                    <Link
                      to={`/department/grievances/${g._id}`}
                      className="text-xs font-semibold text-[#713B3B] hover:underline inline-flex items-center gap-1"
                    >
                      <span>Inspect</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ))
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}
