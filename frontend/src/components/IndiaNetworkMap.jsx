import React, { useState } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Plane, MapPin, GitBranch } from 'lucide-react';

// Accurate lat/lon bounding box for India (68°E to 97.5°E, 6.5°N to 37°N)
const MIN_LON = 67.5;
const MAX_LON = 98.0;
const MIN_LAT = 6.0;
const MAX_LAT = 37.5;
const W = 600;
const H = 640;

function project(lat, lon) {
  const x = ((Number(lon) - MIN_LON) / (MAX_LON - MIN_LON)) * W;
  const y = H - ((Number(lat) - MIN_LAT) / (MAX_LAT - MIN_LAT)) * H;
  return [x, y];
}

// Simplified accurate India geographic boundary polygon in lat/lon
const INDIA_BOUNDARY = [
  [35.5, 74.0], [37.0, 74.8], [36.0, 77.5], [34.5, 79.0], [32.5, 78.8], [31.0, 79.5],
  [29.8, 81.0], [28.0, 81.5], [27.5, 84.5], [26.8, 88.2], [28.0, 89.0], [27.8, 92.0],
  [29.0, 95.5], [27.5, 97.2], [25.5, 95.2], [23.8, 93.3], [22.5, 92.8], [24.0, 91.5],
  [25.2, 90.0], [25.8, 88.5], [22.2, 89.0], [21.6, 87.5], [19.8, 85.8], [17.7, 83.3],
  [15.8, 80.5], [13.1, 80.3], [10.3, 79.8], [8.1, 77.5], [9.5, 76.3], [12.8, 74.8],
  [15.4, 73.8], [19.0, 72.8], [21.0, 72.6], [20.7, 70.4], [22.8, 68.7], [23.8, 68.5],
  [24.5, 71.0], [27.0, 69.8], [29.8, 73.8], [32.5, 74.6], [35.5, 74.0],
];

const INDIA_PATH = INDIA_BOUNDARY.map(([lat, lon], idx) => {
  const [x, y] = project(lat, lon);
  return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
}).join(' ') + ' Z';

const MAJOR_CORRIDOR_PAIRS = [
  ['Delhi', 'Mumbai'], ['Mumbai', 'Pune'], ['Pune', 'Bengaluru'], ['Bengaluru', 'Chennai'],
  ['Mumbai', 'Goa'], ['Delhi', 'Jaipur'], ['Jaipur', 'Udaipur'], ['Delhi', 'Kolkata'],
  ['Kolkata', 'Bhubaneswar'], ['Hyderabad', 'Bengaluru'], ['Hyderabad', 'Nagpur'],
  ['Nagpur', 'Varanasi'], ['Ahmedabad', 'Mumbai'], ['Bengaluru', 'Kochi'], ['Delhi', 'Lucknow'],
];

export default function IndiaNetworkMap({ hubs = [], airports = [] }) {
  const [layer, setLayer] = useState('all');
  const [zoom, setZoom] = useState(1);
  const [selected, setSelected] = useState(null);

  const findHub = (name) => hubs.find((h) => h.name.toLowerCase() === name.toLowerCase());

  const showHubs = layer === 'all' || layer === 'hubs' || layer === 'routes';
  const showAirports = layer === 'all' || layer === 'airports';
  const showRoutes = layer === 'all' || layer === 'routes';

  return (
    <div style={{ marginTop: 24, borderTop: '1px dashed var(--kt-line)', paddingTop: 22 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <div>
          <h3 style={{ margin: '0 0 4px', fontSize: '1.18rem', fontWeight: 800 }}>
            Interactive India Network Spread Map
          </h3>
          <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--kt-muted)' }}>
            Live coordinates plotted from MySQL <code>real_places</code> & <code>real_airports</code>. Click any hub or airport to inspect.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {[
            { id: 'all', label: 'All Network' },
            { id: 'hubs', label: `City Hubs (${hubs.length})` },
            { id: 'airports', label: `Airports (${airports.length})` },
            { id: 'routes', label: 'Corridors' },
          ].map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => setLayer(l.id)}
              className={layer === l.id ? 'ui-btn-primary' : 'ui-btn-secondary'}
              style={{ padding: '6px 12px', fontSize: '0.8rem', borderRadius: 10 }}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.45fr) minmax(250px, 0.75fr)', gap: 18, alignItems: 'stretch' }}>
        {/* Interactive Map Viewport */}
        <div
          style={{
            position: 'relative',
            background: 'radial-gradient(circle at 50% 45%, #0e2c36 0%, #071820 100%)',
            borderRadius: 18,
            border: '1px solid rgba(255,255,255,0.12)',
            overflow: 'hidden',
            minHeight: 440,
            display: 'grid',
            placeItems: 'center',
          }}
        >
          {/* Zoom Controls */}
          <div style={{ position: 'absolute', top: 12, right: 12, zIndex: 10, display: 'flex', gap: 6 }}>
            <button type="button" onClick={() => setZoom((z) => Math.min(2.2, +(z + 0.25).toFixed(2)))} style={mapCtrlBtn} title="Zoom In"><ZoomIn size={15} /></button>
            <button type="button" onClick={() => setZoom((z) => Math.max(0.85, +(z - 0.25).toFixed(2)))} style={mapCtrlBtn} title="Zoom Out"><ZoomOut size={15} /></button>
            <button type="button" onClick={() => setZoom(1)} style={mapCtrlBtn} title="Reset Zoom"><RotateCcw size={15} /></button>
          </div>

          {/* Legend */}
          <div style={{ position: 'absolute', bottom: 12, left: 12, zIndex: 10, background: 'rgba(7,24,32,0.85)', padding: '8px 12px', borderRadius: 10, fontSize: '0.75rem', color: '#e2e8f0', display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><span style={{ width: 8, height: 8, borderRadius: '50%', background: '#f8b048' }} /> City Hub</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><span style={{ width: 8, height: 8, borderRadius: '50%', background: '#38bdf8' }} /> Airport (IATA)</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><span style={{ width: 14, height: 2, background: '#10b981' }} /> Active Corridor</span>
          </div>

          <svg
            viewBox={`0 0 ${W} ${H}`}
            style={{
              width: '100%',
              maxHeight: 480,
              transform: `scale(${zoom})`,
              transition: 'transform 0.25s ease',
            }}
          >
            {/* Subtle Coordinate Grid */}
            {[150, 300, 450].map((v) => (
              <React.Fragment key={v}>
                <line x1={v} y1={0} x2={v} y2={H} stroke="rgba(255,255,255,0.04)" />
                <line x1={0} y1={v} x2={W} y2={v} stroke="rgba(255,255,255,0.04)" />
              </React.Fragment>
            ))}

            {/* India Map Polygon */}
            <path d={INDIA_PATH} fill="rgba(24, 96, 112, 0.35)" stroke="#38bdf8" strokeOpacity="0.45" strokeWidth="2" />

            {/* Active Corridor Lines */}
            {showRoutes && MAJOR_CORRIDOR_PAIRS.map(([a, b], idx) => {
              const ha = findHub(a);
              const hb = findHub(b);
              if (!ha || !hb) return null;
              const [x1, y1] = project(ha.latitude, ha.longitude);
              const [x2, y2] = project(hb.latitude, hb.longitude);
              return (
                <line
                  key={idx}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="#10b981"
                  strokeWidth="1.6"
                  strokeDasharray="4 4"
                  strokeOpacity="0.7"
                />
              );
            })}

            {/* Airports */}
            {showAirports && airports.map((ap) => {
              const [x, y] = project(ap.latitude, ap.longitude);
              const isSel = selected?.kind === 'airport' && selected.id === ap.id;
              return (
                <g
                  key={`ap-${ap.id}`}
                  style={{ cursor: 'pointer' }}
                  onClick={() => setSelected({ kind: 'airport', ...ap })}
                >
                  <circle cx={x} cy={y} r={isSel ? 7 : 4} fill="#38bdf8" stroke="#071820" strokeWidth="1.2" />
                </g>
              );
            })}

            {/* Major City Hubs */}
            {showHubs && hubs.map((h) => {
              const [x, y] = project(h.latitude, h.longitude);
              const isSel = selected?.kind === 'hub' && selected.id === h.id;
              return (
                <g
                  key={`hub-${h.id}`}
                  style={{ cursor: 'pointer' }}
                  onClick={() => setSelected({ kind: 'hub', ...h })}
                >
                  <circle cx={x} cy={y} r={isSel ? 9 : 5.5} fill="#f8b048" stroke="#071820" strokeWidth="1.5" />
                  {Number(h.population) > 2500000 && (
                    <text x={x + 8} y={y + 3} fill="#faf7f0" fontSize="10.5" fontWeight="700" style={{ pointerEvents: 'none' }}>
                      {h.name}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Inspector Panel */}
        <div className="ui-card" style={{ padding: 20, background: 'var(--kt-soft-surface)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
          {selected ? (
            <div>
              <span className="kt-pill" style={{ marginBottom: 10 }}>
                {selected.kind === 'airport' ? 'IATA Airport Node' : 'City Transit Hub'}
              </span>
              <h4 style={{ margin: '6px 0 4px', fontSize: '1.25rem', fontWeight: 800 }}>
                {selected.name} {selected.code ? `(${selected.code})` : ''}
              </h4>
              {selected.state && (
                <p style={{ margin: '0 0 12px', color: 'var(--kt-muted)', fontSize: '0.9rem' }}>{selected.state}, India</p>
              )}
              <div style={{ display: 'grid', gap: 8, fontSize: '0.86rem' }}>
                <div style={infoItem}>
                  <span style={{ color: 'var(--kt-muted)' }}>Latitude / Longitude</span>
                  <strong>{Number(selected.latitude).toFixed(4)}° N, {Number(selected.longitude).toFixed(4)}° E</strong>
                </div>
                {selected.population && (
                  <div style={infoItem}>
                    <span style={{ color: 'var(--kt-muted)' }}>Settlement Population</span>
                    <strong>{Number(selected.population).toLocaleString('en-IN')}</strong>
                  </div>
                )}
                <div style={infoItem}>
                  <span style={{ color: 'var(--kt-muted)' }}>Network Status</span>
                  <strong style={{ color: '#10b981' }}>Active · All City Pairs Connected</strong>
                </div>
              </div>
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--kt-ocean)', fontWeight: 800, marginBottom: 8 }}>
                <GitBranch size={18} /> Pan-India Coverage
              </div>
              <p style={{ fontSize: '0.88rem', color: 'var(--kt-muted)', lineHeight: 1.55 }}>
                Click any <strong style={{ color: '#d97706' }}>City Hub</strong> or <strong style={{ color: '#0284c7' }}>IATA Airport</strong> pin on the map to inspect its live database coordinates, state, and network connectivity.
              </p>
            </div>
          )}

          <div style={{ borderTop: '1px solid var(--kt-line)', paddingTop: 12, fontSize: '0.82rem', color: 'var(--kt-muted)' }}>
            Showing {hubs.length} primary metropolitan hubs & {airports.length} scheduled airports from the 5,58,013-place catalog.
          </div>
        </div>
      </div>
    </div>
  );
}

const mapCtrlBtn = {
  width: 32,
  height: 32,
  borderRadius: 8,
  border: '1px solid rgba(255,255,255,0.2)',
  background: 'rgba(7,24,32,0.85)',
  color: '#faf7f0',
  display: 'grid',
  placeItems: 'center',
  cursor: 'pointer',
};

const infoItem = {
  padding: '10px 12px',
  borderRadius: 10,
  background: 'var(--kt-surface)',
  border: '1px solid var(--kt-line)',
  display: 'flex',
  flexDirection: 'column',
  gap: 2,
};
