import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Link } from 'react-router-dom';
import { ThumbsUp, ExternalLink } from 'lucide-react';
import { DEFAULT_MAP_CENTER } from '../constants/civicData';

function getMarkerColor(status) {
  if (['Resolved', 'Closed'].includes(status)) return '#10b981'; // green
  if (status === 'In Progress') return '#0d9488'; // teal/blue
  return '#f59e0b'; // amber/pending
}

function createColoredPin(color) {
  return L.divIcon({
    className: 'custom-civic-pin',
    html: `<div style="width:26px;height:26px;border-radius:50% 50% 50% 0;background:${color};transform:rotate(-45deg);border:3px solid #ffffff;box-shadow:0 3px 8px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;"><div style="width:8px;height:8px;border-radius:50%;background:#ffffff;transform:rotate(45deg);"></div></div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 26],
    popupAnchor: [0, -24],
  });
}

function RecenterMap({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center && center[0] && center[1]) {
      map.setView(center, map.getZoom(), { animate: true });
    }
  }, [center, map]);
  return null;
}

function LocationPickerHandler({ onLocationSelect }) {
  useMapEvents({
    click(e) {
      if (onLocationSelect) {
        onLocationSelect(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
      }
    },
  });
  return null;
}

export default function ComplaintMap({
  complaints = [],
  center = DEFAULT_MAP_CENTER,
  zoom = 13,
  height = '480px',
  selectionMode = false,
  selectedPosition = null,
  onLocationSelect = null,
  onUpvote = null,
}) {
  const mapCenter =
    selectedPosition && selectedPosition.lat && selectedPosition.lng
      ? [selectedPosition.lat, selectedPosition.lng]
      : center;

  return (
    <div style={{ height }} className="w-full overflow-hidden rounded-xl border border-slate-200 shadow-sm">
      <MapContainer center={mapCenter} zoom={zoom} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <RecenterMap center={mapCenter} />

        {selectionMode && <LocationPickerHandler onLocationSelect={onLocationSelect} />}

        {selectionMode && selectedPosition?.lat && selectedPosition?.lng && (
          <Marker
            position={[selectedPosition.lat, selectedPosition.lng]}
            icon={createColoredPin('#0f2942')}
            draggable
            eventHandlers={{
              dragend: (e) => {
                const pos = e.target.getLatLng();
                if (onLocationSelect) {
                  onLocationSelect(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
                }
              },
            }}
          >
            <Popup>
              <div className="text-xs font-semibold text-navy-900">
                Selected Issue Location
                <div className="font-normal text-slate-600 mt-1">
                  {selectedPosition.lat.toFixed(5)}, {selectedPosition.lng.toFixed(5)}
                </div>
              </div>
            </Popup>
          </Marker>
        )}

        {!selectionMode &&
          complaints.map((c) => {
            const lat = c.location?.coordinates?.lat;
            const lng = c.location?.coordinates?.lng;
            if (typeof lat !== 'number' || typeof lng !== 'number') return null;

            return (
              <Marker
                key={c._id || c.complaintId}
                position={[lat, lng]}
                icon={createColoredPin(getMarkerColor(c.status))}
              >
                <Popup maxWidth={270}>
                  <div className="space-y-2 py-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded bg-navy-800 px-2 py-0.5 text-[11px] font-bold text-white">
                        {c.complaintId}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-600">{c.status}</span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 leading-snug">{c.title}</h4>
                    <p className="text-xs text-slate-600">
                      {c.category} • {c.location?.address}
                    </p>
                    <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                      {onUpvote ? (
                        <button
                          onClick={() => onUpvote(c._id)}
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold transition ${
                            c.hasUpvoted
                              ? 'bg-teal-600 text-white'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          <ThumbsUp className="h-3.5 w-3.5" /> {c.upvoteCount || 0}
                        </button>
                      ) : (
                        <span className="text-xs font-semibold text-slate-600">
                          👍 {c.upvoteCount || 0} supporters
                        </span>
                      )}
                      <Link
                        to={`/track/${c.complaintId}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
                      >
                        Track Details <ExternalLink className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}
      </MapContainer>
    </div>
  );
}
