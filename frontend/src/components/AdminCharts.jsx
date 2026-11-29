import React, { useState } from 'react';

const MODE_COLORS = {
  hotel: '#186070',
  train: '#f59e0b',
  flight: '#38bdf8',
  bus: '#10b981',
};

const STATUS_COLORS = {
  confirmed: '#10b981',
  pending: '#f59e0b',
  cancelled: '#ef4444',
};

export default function AdminCharts({ byType = [], byStatus = [], daily = [], catalog = {} }) {
  const [hoveredSlice, setHoveredSlice] = useState(null);

  const totalByType = byType.reduce((acc, item) => acc + Number(item.count || 0), 0) || 1;
  const totalByStatus = byStatus.reduce((acc, item) => acc + Number(item.count || 0), 0) || 1;

  // Compute Donut Chart segments
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let cumulative = 0;
  const segments = byType.map((item) => {
    const count = Number(item.count || 0);
    const pct = count / totalByType;
    const dash = pct * circumference;
    const offset = -cumulative * circumference;
    cumulative += pct;
    return { ...item, count, pct, dash, offset, color: MODE_COLORS[item.type] || '#64748b' };
  });

  const maxDailyCount = Math.max(1, ...daily.map((d) => Number(d.count || 0)));
  const maxDailyRev = Math.max(1, ...daily.map((d) => Number(d.revenue || 0)));

  const catalogBars = [
    { label: 'Bus Services', value: Number(catalog.localBusOptions || 0), color: '#10b981' },
    { label: 'Hotel Rooms', value: Number(catalog.localRooms || 0), color: '#186070' },
    { label: 'Properties', value: Number(catalog.localProperties || 0), color: '#0ea5e9' },
    { label: 'Train Services', value: Number(catalog.localTrainOptions || 0), color: '#f59e0b' },
    { label: 'Flight Services', value: Number(catalog.localFlightOptions || 0), color: '#8b5cf6' },
  ];
  const maxCatalogVal = Math.max(1, ...catalogBars.map((b) => b.value));

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20, marginTop: 22 }}>
      {/* 1. DONUT CHART: Bookings by Travel Mode */}
      <div className="ui-card" style={{ padding: 22 }}>
        <h3 style={{ margin: '0 0 14px', fontSize: '1.08rem', fontWeight: 800 }}>Bookings Distribution by Mode</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: 22, flexWrap: 'wrap' }}>
          <svg width="150" height="150" viewBox="0 0 150 150" style={{ flex: 'none' }}>
            <circle cx="75" cy="75" r={radius} fill="none" stroke="var(--kt-soft-surface)" strokeWidth="22" />
            {segments.map((seg) => (
              <circle
                key={seg.type}
                cx="75"
                cy="75"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={hoveredSlice === seg.type ? 26 : 22}
                strokeDasharray={`${seg.dash} ${circumference}`}
                strokeDashoffset={seg.offset}
                transform="rotate(-90 75 75)"
                style={{ cursor: 'pointer', transition: 'stroke-width 0.2s ease' }}
                onMouseEnter={() => setHoveredSlice(seg.type)}
                onMouseLeave={() => setHoveredSlice(null)}
              />
            ))}
            <text x="75" y="72" textAnchor="middle" fill="var(--kt-ink)" fontSize="20" fontWeight="800">
              {hoveredSlice ? segments.find((s) => s.type === hoveredSlice)?.count : totalByType}
            </text>
            <text x="75" y="90" textAnchor="middle" fill="var(--kt-muted)" fontSize="10" fontWeight="700">
              {hoveredSlice ? hoveredSlice.toUpperCase() : 'TOTAL'}
            </text>
          </svg>

          <div style={{ flex: 1, display: 'grid', gap: 8 }}>
            {segments.map((seg) => (
              <div
                key={seg.type}
                onMouseEnter={() => setHoveredSlice(seg.type)}
                onMouseLeave={() => setHoveredSlice(null)}
                style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.88rem', cursor: 'pointer' }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 700, textTransform: 'capitalize' }}>
                  <span style={{ width: 10, height: 10, borderRadius: 3, background: seg.color }} />
                  {seg.type}
                </span>
                <span>
                  <strong>{seg.count}</strong>{' '}
                  <small style={{ color: 'var(--kt-muted)' }}>({(seg.pct * 100).toFixed(1)}%)</small>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 2. BOOKING STATUS BREAKDOWN */}
      <div className="ui-card" style={{ padding: 22 }}>
        <h3 style={{ margin: '0 0 14px', fontSize: '1.08rem', fontWeight: 800 }}>Reservation Status Breakdown</h3>
        <div style={{ display: 'grid', gap: 14 }}>
          {byStatus.map((st) => {
            const pct = ((Number(st.count || 0) / totalByStatus) * 100).toFixed(1);
            const color = STATUS_COLORS[st.status] || '#64748b';
            return (
              <div key={st.status}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', fontWeight: 700, marginBottom: 5 }}>
                  <span style={{ textTransform: 'capitalize' }}>{st.status}</span>
                  <span>{st.count} ({pct}%)</span>
                </div>
                <div style={{ height: 10, borderRadius: 999, background: 'var(--kt-soft-surface)', overflow: 'hidden' }}>
                  <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 999, transition: 'width 0.5s ease' }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. DAILY BOOKINGS & REVENUE BAR CHART */}
      <div className="ui-card" style={{ padding: 22 }}>
        <h3 style={{ margin: '0 0 6px', fontSize: '1.08rem', fontWeight: 800 }}>Daily Booking & Revenue Activity</h3>
        <p style={{ margin: '0 0 16px', fontSize: '0.8rem', color: 'var(--kt-muted)' }}>Last {daily.length} active days</p>
        {daily.length === 0 ? (
          <p style={{ color: 'var(--kt-muted)', fontSize: '0.88rem' }}>No daily booking data available.</p>
        ) : (
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 150, paddingTop: 10 }}>
            {daily.map((d) => {
              const barH = Math.max(10, Math.round((Number(d.count) / maxDailyCount) * 115));
              return (
                <div
                  key={d.day}
                  title={`${d.day}: ${d.count} bookings · ₹${Number(d.revenue).toLocaleString('en-IN')}`}
                  style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}
                >
                  <small style={{ fontSize: '0.72rem', fontWeight: 800 }}>{d.count}</small>
                  <div
                    style={{
                      width: '100%',
                      maxWidth: 32,
                      height: barH,
                      borderRadius: '8px 8px 3px 3px',
                      background: 'linear-gradient(180deg, #f8b048 0%, #186070 100%)',
                    }}
                  />
                  <small style={{ fontSize: '0.68rem', color: 'var(--kt-muted)' }}>{d.day.slice(5)}</small>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. INVENTORY SCALE COMPARISON */}
      <div className="ui-card" style={{ padding: 22 }}>
        <h3 style={{ margin: '0 0 14px', fontSize: '1.08rem', fontWeight: 800 }}>Catalog Inventory Distribution</h3>
        <div style={{ display: 'grid', gap: 11 }}>
          {catalogBars.map((item) => {
            const pct = Math.max(4, Math.round((item.value / maxCatalogVal) * 100));
            return (
              <div key={item.label}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', fontWeight: 700, marginBottom: 4 }}>
                  <span>{item.label}</span>
                  <span>{item.value.toLocaleString('en-IN')}</span>
                </div>
                <div style={{ height: 9, borderRadius: 999, background: 'var(--kt-soft-surface)', overflow: 'hidden' }}>
                  <div style={{ width: `${pct}%`, height: '100%', background: item.color, borderRadius: 999 }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
