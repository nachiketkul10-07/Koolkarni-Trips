import React from 'react';
import { Link } from 'react-router-dom';
import { WaveDivider } from './ShapeDividers';

export default function Footer() {
  return (
    <footer className="no-print" style={{ marginTop: 64 }}>
      <WaveDivider fill="#071820" flip height={56} />
      <div
        style={{
          background: '#071820',
          color: '#e2e8f0',
          padding: '36px 20px 44px',
        }}
      >
        <div
          className="kt-container"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 20,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <img
              src="/images/koolkarni-trips-logo.png"
              alt="Koolkarni Trips"
              style={{ width: 48, height: 48, borderRadius: '50%', objectFit: 'cover', border: '1.5px solid rgba(248,176,72,0.5)' }}
            />
            <div>
              <strong style={{ fontSize: '1.15rem', color: '#f8b048' }}>
                Koolkarni Trips · Places · People · Stories
              </strong>
              <p style={{ margin: '6px 0 0', fontSize: '0.88rem', color: '#94a3b8' }}>
                558,013 Indian Places · 168,000+ Bus Corridors · 320 Airports · ACID MySQL 8.0 Engine
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', fontSize: '0.9rem', fontWeight: 600 }}>
            <Link to="/transport?mode=bus" style={{ color: '#f8b048' }}>Journeys</Link>
            <Link to="/hotels" style={{ color: '#f8b048' }}>Stays & Villas</Link>
            <Link to="/bookings" style={{ color: '#f8b048' }}>My Bookings</Link>
            <Link to="/data-sources" style={{ color: '#cbd5e1' }}>Data Sources & DBMS</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
