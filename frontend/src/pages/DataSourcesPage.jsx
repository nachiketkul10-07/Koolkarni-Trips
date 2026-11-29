import React from 'react';
import { Database, Lock, Globe, Layers } from 'lucide-react';

export default function DataSourcesPage() {
  return (
    <div className="kt-container" style={{ paddingTop: 34, paddingBottom: 70, maxWidth: 920 }}>
      <span className="kt-pill">Architecture & Data Transparency</span>
      <h1 style={{ margin: '8px 0 8px', fontWeight: 800 }}>Data Sources & MySQL 8.0 DBMS Engine</h1>
      <p style={{ color: 'var(--kt-muted)', marginBottom: 28, lineHeight: 1.6 }}>
        Koolkarni Trips is an offline-first relational database application powered by MySQL 8.0 InnoDB, GeoNames geographic data, OurAirports aviation coordinates, and React + Express.
      </p>

      <div style={{ display: 'grid', gap: 18 }}>
        <div className="ui-card" style={{ padding: 24, display: 'flex', gap: 16 }}>
          <Globe size={28} color="var(--kt-ocean)" style={{ flex: 'none' }} />
          <div>
            <h3 style={{ margin: '0 0 6px' }}>558,013+ Indian Geographic Places & 320 Airports</h3>
            <p style={{ margin: 0, color: 'var(--kt-muted)', lineHeight: 1.55 }}>
              Hosted directly inside local MySQL tables (`real_places`, `real_place_aliases`, `real_airports`) with composite B+ Tree indexing for sub-3ms autocomplete lookup.
            </p>
          </div>
        </div>

        <div className="ui-card" style={{ padding: 24, display: 'flex', gap: 16 }}>
          <Lock size={28} color="#10b981" style={{ flex: 'none' }} />
          <div>
            <h3 style={{ margin: '0 0 6px' }}>ACID Concurrency & Stored Procedures</h3>
            <p style={{ margin: 0, color: 'var(--kt-muted)', lineHeight: 1.55 }}>
              `sp_book_transport_seat` uses `SELECT ... FOR UPDATE` row-level locking and idempotency keys to guarantee zero double-bookings under concurrent load.
            </p>
          </div>
        </div>

        <div className="ui-card" style={{ padding: 24, display: 'flex', gap: 16 }}>
          <Layers size={28} color="#d97706" style={{ flex: 'none' }} />
          <div>
            <h3 style={{ margin: '0 0 6px' }}>3NF Normalized Schema & Triggers</h3>
            <p style={{ margin: 0, color: 'var(--kt-muted)', lineHeight: 1.55 }}>
              All entities follow Third Normal Form (3NF). Automated triggers (`trg_payment_audit`) and `sp_cancel_booking_with_refund` maintain strict auditability.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
