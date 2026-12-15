import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { Printer, Download, ArrowLeft, Plane, Train, Bus, Hotel } from 'lucide-react';

function BarcodeSvg() {
  const pattern = [2, 1, 3, 1, 1, 2, 4, 1, 2, 3, 1, 2, 1, 3, 2, 1, 4, 2, 1, 3, 1, 2, 3, 1, 2, 1, 3, 2];
  let x = 2;
  return (
    <svg height="44" width="210" viewBox="0 0 190 44" aria-hidden="true">
      {pattern.map((w, idx) => {
        const curX = x;
        x += w + (idx % 2 === 0 ? 2 : 1);
        return <rect key={idx} x={curX} y="0" width={w} height="44" fill="#111827" />;
      })}
    </svg>
  );
}

function QrSvg() {
  return (
    <svg width="70" height="70" viewBox="0 0 24 24" fill="none" stroke="#111827" strokeWidth="1.8" style={{ background: '#fff', padding: 4, border: '1px solid #cbd5e1', borderRadius: 6 }}>
      <rect width="6" height="6" x="3" y="3" rx="1" />
      <rect width="6" height="6" x="15" y="3" rx="1" />
      <rect width="6" height="6" x="3" y="15" rx="1" />
      <path d="M14 14h2v2h-2zM18 14v4M14 18h4M7 7h.01M17 7h.01M7 17h.01" />
    </svg>
  );
}

export default function TicketViewPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const id = searchParams.get('id');

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) {
      setError('No booking selected.');
      setLoading(false);
      return;
    }
    fetch(`/api/v1/bookings/${encodeURIComponent(id)}`, { credentials: 'same-origin' })
      .then(async (r) => {
        if (r.status === 401) {
          navigate(`/login?next=${encodeURIComponent('/booking-view?id=' + id)}`);
          return null;
        }
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || 'Booking not found');
        return d;
      })
      .then((d) => {
        if (d) {
          setData(d);
          const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
          if (!reduced && d.booking?.status === 'confirmed' && d.booking?.payment_status === 'paid') {
            try {
              confetti({ particleCount: 55, spread: 70, origin: { y: 0.65 }, colors: ['#f59e0b', '#10b981', '#186070', '#fbbf24'] });
            } catch {}
          }
        }
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id, navigate]);

  const fmt = (v) => (v ? new Date(v).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—');
  const fmtDate = (v) => (v ? new Date(v).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : '—');
  const fmtTime = (v) => (v ? new Date(v).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—');
  const money = (v) => `₹${Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  if (loading) {
    return (
      <div className="kt-container" style={{ paddingTop: 40 }}>
        <div className="ui-skeleton" style={{ height: 400 }} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="kt-container" style={{ paddingTop: 40 }}>
        <div className="ui-card" style={{ padding: 24, color: 'var(--kt-danger)' }}>{error || 'Not found'}</div>
      </div>
    );
  }

  const { booking: b, transport: t, hotel: h, passengers = [], guests = [], payment, cancellation } = data;
  const confirmed = b.status === 'confirmed' && b.payment_status === 'paid';
  const localSettlement = payment?.mode === 'demo';

  return (
    <div className="kt-container" style={{ paddingTop: 28, paddingBottom: 70, maxWidth: 940 }}>
      <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
        <Link to="/bookings" className="ui-btn-secondary" style={{ padding: '8px 14px' }}>
          <ArrowLeft size={16} /> My Bookings
        </Link>
        <div style={{ display: 'flex', gap: 10 }}>
          {!confirmed && b.status === 'pending' && (
            <button type="button" className="ui-btn-primary" onClick={() => navigate(`/payment?id=${encodeURIComponent(id)}`)}>
              Complete Payment
            </button>
          )}
          <button type="button" className="ui-btn-secondary" onClick={() => window.print()}>
            <Printer size={16} /> Print / Save PDF
          </button>
        </div>
      </div>

      <article className="ui-card print-only-sheet" style={{ overflow: 'hidden' }}>
        {/* Header */}
        <div style={{ padding: '26px 30px', background: 'linear-gradient(135deg, #071820 0%, #186070 100%)', color: '#faf7f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <img
              src="/images/koolkarni-trips-logo.png"
              alt="Koolkarni Trips Logo"
              style={{ width: 68, height: 68, borderRadius: '50%', objectFit: 'cover', border: '2px solid #f8b048', boxShadow: '0 4px 14px rgba(0,0,0,0.3)', flex: 'none' }}
            />
            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.16em', textTransform: 'uppercase', color: '#f8b048' }}>
                ✦ Koolkarni Trips Official Travel Document
              </div>
              <h1 style={{ margin: '4px 0 8px', fontSize: '1.7rem', fontWeight: 800 }}>
                {confirmed ? 'Official e-Ticket & Voucher' : 'Booking Request'}
              </h1>
              <span
                style={{
                  display: 'inline-block',
                  padding: '5px 12px',
                  borderRadius: 999,
                  background: confirmed ? '#e6f7ef' : '#fff0d1',
                  color: confirmed ? '#0d5c3e' : '#80500e',
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                }}
              >
                ● {confirmed ? (localSettlement ? 'Internal Reservation · No Money Charged' : 'Confirmed · Paid') : `${b.status} · ${b.payment_status}`}
              </span>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.74rem', textTransform: 'uppercase', opacity: 0.75 }}>Booking Reference / PNR</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, fontFamily: 'var(--font-mono)', color: '#ffd58f' }}>{b.reference}</div>
            <div style={{ fontSize: '0.8rem', opacity: 0.75 }}>Issued {fmtDate(b.created_at)}</div>
          </div>
        </div>

        <div style={{ padding: '26px 30px' }}>
          {/* 1. FLIGHT BOARDING PASS */}
          {t?.mode === 'flight' && (
            <div
              style={{
                background: '#ffffff',
                color: '#0c2129',
                border: '2px solid #cbd5e1',
                borderRadius: 16,
                display: 'grid',
                gridTemplateColumns: '1fr 240px',
                overflow: 'hidden',
                marginBottom: 24,
              }}
            >
              <div style={{ padding: 22, borderRight: '2px dashed #cbd5e1' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '1.05rem' }}>
                    <Plane size={18} color="#186070" /> {t.provider || 'Koolkarni Air Connect'}
                  </strong>
                  <span style={{ background: '#e6f7ef', color: '#0d5c3e', padding: '4px 10px', borderRadius: 6, fontSize: '0.74rem', fontWeight: 800 }}>
                    BOARDING PASS
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 16, borderBottom: '1px solid #e2e8f0', marginBottom: 16 }}>
                  <div>
                    <div style={{ fontSize: '2.1rem', fontWeight: 900 }}>{t.originAirportCode || t.source.slice(0, 3).toUpperCase()}</div>
                    <div style={{ fontSize: '0.9rem', color: '#526870', fontWeight: 600 }}>{t.source}</div>
                  </div>
                  <Plane size={24} color="#f59e0b" />
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '2.1rem', fontWeight: 900 }}>{t.destinationAirportCode || t.destination.slice(0, 3).toUpperCase()}</div>
                    <div style={{ fontSize: '0.9rem', color: '#526870', fontWeight: 600 }}>{t.destination}</div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 16 }}>
                  <InfoCell label="Passenger" value={passengers[0]?.full_name || 'Traveler'} />
                  <InfoCell label="Flight" value={t.service_code || 'KT-304'} />
                  <InfoCell label="Departure" value={fmtTime(t.departure_at)} />
                  <InfoCell label="Seat" value={passengers[0]?.seat_number || '12A'} highlight />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <BarcodeSvg />
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: '#64748b' }}>ETKT: 098-{b.reference}</span>
                </div>
              </div>

              <div style={{ padding: 20, background: '#faf7f0', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', alignItems: 'center', textAlign: 'center' }}>
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>Passenger Stub</div>
                  <div style={{ fontWeight: 800, fontSize: '1.05rem', margin: '6px 0' }}>{passengers[0]?.full_name || 'Traveler'}</div>
                  <div style={{ fontWeight: 800, color: '#d97706', fontSize: '1.2rem' }}>Seat {passengers[0]?.seat_number || '12A'}</div>
                </div>
                <QrSvg />
              </div>
            </div>
          )}

          {/* 2. TRAIN IRCTC ERS SLIP */}
          {t?.mode === 'train' && (
            <div style={{ background: '#fffefb', color: '#0f172a', border: '2px solid #1e3a5f', borderRadius: 12, overflow: 'hidden', marginBottom: 24 }}>
              <div style={{ background: '#1e3a5f', color: '#ffffff', padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Train size={22} />
                  <div>
                    <strong style={{ display: 'block', fontSize: '1rem' }}>ELECTRONIC RESERVATION SLIP (ERS)</strong>
                    <small style={{ opacity: 0.85 }}>Koolkarni Rail Network</small>
                  </div>
                </div>
                <strong style={{ fontFamily: 'var(--font-mono)' }}>PNR: {b.reference}</strong>
              </div>

              <div style={{ padding: 20 }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, marginBottom: 16 }}>
                  <InfoBox label="Train" value={`${t.service_code || '12128'} / ${t.service_name}`} />
                  <InfoBox label="Class" value={t.fare_class || '3A'} />
                  <InfoBox label="From" value={t.source} />
                  <InfoBox label="To" value={t.destination} />
                  <InfoBox label="Departure" value={fmt(t.departure_at)} />
                  <InfoBox label="Arrival" value={fmt(t.arrival_at)} />
                </div>

                <div style={{ overflowX: 'auto', marginBottom: 14 }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ background: '#f1f5f9' }}>
                      <th style={thStyle}>#</th>
                      <th style={thStyle}>Passenger</th>
                      <th style={thStyle}>Status</th>
                      <th style={thStyle}>Coach & Berth</th>
                    </tr>
                  </thead>
                  <tbody>
                    {passengers.map((p, i) => (
                      <tr key={i}>
                        <td style={tdStyle}>{i + 1}</td>
                        <td style={tdStyle}><strong>{p.full_name}</strong></td>
                        <td style={{ ...tdStyle, color: '#15803d', fontWeight: 700 }}>CNF / Confirmed</td>
                        <td style={{ ...tdStyle, color: '#1e40af', fontWeight: 800 }}>{p.seat_number || 'B3-24'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc', padding: 12, borderRadius: 8 }}>
                  <small style={{ color: '#64748b' }}>Valid Government Photo ID required during journey.</small>
                  <QrSvg />
                </div>
              </div>
            </div>
          )}

          {/* 3. LUXURY BUS TRAVEL VOUCHER */}
          {t?.mode === 'bus' && (
            <div style={{ background: '#ffffff', color: '#0c2129', border: '2px solid #d97706', borderRadius: 16, overflow: 'hidden', marginBottom: 24 }}>
              <div style={{ background: 'linear-gradient(135deg, #b45309 0%, #f59e0b 100%)', color: '#ffffff', padding: '18px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Bus size={16} /> PREMIUM COACH TRAVEL VOUCHER
                  </div>
                  <h3 style={{ margin: '6px 0 2px', fontSize: '1.3rem' }}>{t.service_name}</h3>
                </div>
                <div style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 800, fontSize: '1.2rem' }}>{b.reference}</div>
              </div>

              <div style={{ padding: 22 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 16, alignItems: 'center', background: '#fffbeb', padding: 16, borderRadius: 12, marginBottom: 16 }}>
                  <div>
                    <small style={{ fontWeight: 800, color: '#92400e' }}>BOARDING</small>
                    <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>{t.source}</div>
                    <div style={{ fontSize: '0.86rem' }}>{fmt(t.departure_at)}</div>
                  </div>
                  <strong style={{ fontSize: '1.5rem', color: '#d97706' }}>→</strong>
                  <div style={{ textAlign: 'right' }}>
                    <small style={{ fontWeight: 800, color: '#92400e' }}>DROPPING</small>
                    <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>{t.destination}</div>
                    <div style={{ fontSize: '0.86rem' }}>{fmt(t.arrival_at)}</div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, marginBottom: 14 }}>
                  <InfoBox label="Coach Class" value={t.fare_class || 'AC Sleeper'} />
                  <InfoBox label="Reserved Seats" value={passengers.map((p) => p.seat_number || '04A').join(', ')} />
                  <InfoBox label="Passengers" value={passengers.map((p) => p.full_name).join(', ')} />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fffbeb', padding: 12, borderRadius: 8 }}>
                  <small style={{ color: '#78350f' }}>Reporting time: 15 minutes prior to departure. Central AC, USB Charging & Live GPS.</small>
                  <QrSvg />
                </div>
              </div>
            </div>
          )}

          {/* 4. HOTEL STAY CONFIRMATION VOUCHER */}
          {h && (
            <div style={{ background: '#ffffff', color: '#0c2129', border: '2px solid #186070', borderRadius: 16, overflow: 'hidden', marginBottom: 24 }}>
              <div style={{ background: 'linear-gradient(135deg, #071820, #186070)', color: '#faf7f0', padding: '20px 24px', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#ffd58f', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Hotel size={15} /> HOTEL STAY CONFIRMATION
                  </div>
                  <h3 style={{ margin: '6px 0 2px', fontSize: '1.4rem' }}>{h.name}</h3>
                  <small style={{ opacity: 0.85 }}>{h.address || h.destination}</small>
                </div>
                <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, fontSize: '1.25rem', color: '#ffd58f' }}>{b.reference}</div>
              </div>

              <div style={{ padding: 22 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, background: '#f0f7f7', padding: 16, borderRadius: 12, marginBottom: 16 }}>
                  <div>
                    <small style={{ fontWeight: 800, color: '#186070' }}>CHECK-IN (14:00 HRS)</small>
                    <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>{fmtDate(h.check_in)}</div>
                  </div>
                  <div>
                    <small style={{ fontWeight: 800, color: '#186070' }}>CHECK-OUT (11:00 HRS)</small>
                    <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>{fmtDate(h.check_out)}</div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, marginBottom: 14 }}>
                  <InfoBox label="Room Type" value={h.room_type} />
                  <InfoBox label="Rooms / Guests" value={`${h.rooms} Room(s) · ${h.guests} Guest(s)`} />
                  <InfoBox label="Guests" value={guests.map((g) => g.full_name).join(', ') || 'Primary Guest'} />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f0f7f7', padding: 12, borderRadius: 8 }}>
                  <small style={{ color: '#0c2129' }}>Present a valid Government Photo ID at reception upon check-in.</small>
                  <QrSvg />
                </div>
              </div>
            </div>
          )}

          {/* Fare Breakdown */}
          <div style={{ borderTop: '1px dashed var(--kt-line)', paddingTop: 18 }}>
            <h2 style={{ margin: '0 0 12px', fontSize: '1.15rem' }}>Payment & Fare Summary</h2>
            <div style={row}><span>Subtotal</span><strong>{money(b.subtotal)}</strong></div>
            <div style={row}><span>GST / Tax (5%)</span><strong>{money(b.tax)}</strong></div>
            <div style={{ ...row, borderTop: '2px solid var(--kt-line)', marginTop: 8, paddingTop: 10, fontSize: '1.22rem', fontWeight: 800 }}>
              <span>Total Paid</span>
              <span>{money(b.total)}</span>
            </div>
            {cancellation && (
              <div style={{ marginTop: 14, padding: 12, borderRadius: 10, background: 'var(--kt-danger-bg)', color: 'var(--kt-danger)', fontWeight: 700 }}>
                Cancelled ({cancellation.status}) · Refund estimate: {money(cancellation.refund_amount)}
              </div>
            )}
          </div>
        </div>
      </article>
    </div>
  );
}

function InfoCell({ label, value, highlight }) {
  return (
    <div>
      <span style={{ display: 'block', fontSize: '0.7rem', textTransform: 'uppercase', color: '#64748b', fontWeight: 700 }}>{label}</span>
      <strong style={{ fontSize: '1rem', color: highlight ? '#d97706' : '#0c2129' }}>{value}</strong>
    </div>
  );
}

function InfoBox({ label, value }) {
  return (
    <div style={{ border: '1px solid #e2e8f0', background: '#f8fafc', padding: '10px 12px', borderRadius: 8 }}>
      <span style={{ display: 'block', fontSize: '0.7rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>{label}</span>
      <strong style={{ fontSize: '0.94rem', color: '#0f172a' }}>{value || '—'}</strong>
    </div>
  );
}

const thStyle = { border: '1px solid #cbd5e1', padding: '8px 10px', textAlign: 'left', fontSize: '0.78rem' };
const tdStyle = { border: '1px solid #cbd5e1', padding: '8px 10px' };
const row = { display: 'flex', justifyContent: 'space-between', padding: '5px 0' };
