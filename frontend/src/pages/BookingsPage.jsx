import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Ticket, XCircle, ArrowRight, CreditCard } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function BookingsPage() {
  const { user, authLoading } = useApp();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadBookings = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/bookings', { credentials: 'same-origin' });
      if (res.status === 401) {
        navigate('/login?next=/bookings');
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load bookings');
      setBookings(data.bookings || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading) {
      if (!user) navigate('/login?next=/bookings');
      else loadBookings();
    }
  }, [authLoading, user]);

  const handleCancel = async (id) => {
    if (!window.confirm('Cancel this booking and release inventory?')) return;
    try {
      const res = await fetch(`/api/v1/bookings/${encodeURIComponent(id)}/cancel`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: 'User requested cancellation' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Cancellation failed');
      loadBookings();
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="kt-container" style={{ paddingTop: 30, paddingBottom: 70 }}>
      <span className="kt-pill">Your Scheduled Plan</span>
      <h1 style={{ margin: '8px 0 6px', fontWeight: 800 }}>My Bookings & e-Tickets</h1>
      <p style={{ color: 'var(--kt-muted)', marginBottom: 24 }}>
        View your confirmed boarding passes, railway ERS slips, bus vouchers, or manage cancellations.
      </p>

      {error && <div className="ui-card" style={{ padding: 16, color: 'var(--kt-danger)' }}>{error}</div>}

      {loading ? (
        <div style={{ display: 'grid', gap: 14 }}>
          {[1, 2, 3].map((i) => <div key={i} className="ui-skeleton" style={{ height: 110 }} />)}
        </div>
      ) : bookings.length === 0 ? (
        <div className="ui-card" style={{ padding: 36, textAlign: 'center' }}>
          <h3>No bookings yet</h3>
          <p style={{ color: 'var(--kt-muted)' }}>Search buses, trains, flights, or hotels to start your journey.</p>
          <Link to="/transport?mode=bus" className="ui-btn-primary">Search Journeys</Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 14 }}>
          {bookings.map((b, idx) => (
            <motion.div
              key={b.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(idx * 0.04, 0.2) }}
              className="ui-card"
              style={{
                padding: '18px 22px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 16,
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, fontSize: '1rem' }}>{b.reference}</span>
                  <span
                    style={{
                      padding: '3px 10px',
                      borderRadius: 999,
                      fontSize: '0.74rem',
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      background: b.status === 'confirmed' ? 'var(--kt-emerald-bg)' : b.status === 'cancelled' ? 'var(--kt-danger-bg)' : 'var(--kt-notice-bg)',
                      color: b.status === 'confirmed' ? 'var(--kt-emerald-ink)' : b.status === 'cancelled' ? 'var(--kt-danger)' : 'var(--kt-notice-ink)',
                    }}
                  >
                    {b.status} · {b.payment_status}
                  </span>
                </div>
                <strong style={{ fontSize: '1.08rem', display: 'block' }}>
                  {b.type === 'hotel' ? `Hotel Stay · ${b.hotel_name || b.reference}` : `${(b.type || 'Journey').toUpperCase()} · ${b.summary || b.service_name || 'Travel Reservation'}`}
                </strong>
                <small style={{ color: 'var(--kt-muted)' }}>
                  Booked {new Date(b.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })} · Total ₹{Number(b.total).toLocaleString('en-IN')}
                </small>
              </div>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {b.status === 'pending' && b.payment_status === 'unpaid' && (
                  <Link to={`/payment?id=${encodeURIComponent(b.id)}`} className="ui-btn-primary" style={{ padding: '9px 14px', fontSize: '0.86rem' }}>
                    <CreditCard size={15} /> Pay Now
                  </Link>
                )}
                <Link to={`/booking-view?id=${encodeURIComponent(b.id)}`} className="ui-btn-secondary" style={{ padding: '9px 14px', fontSize: '0.86rem' }}>
                  <Ticket size={15} /> {b.status === 'confirmed' ? 'View Ticket' : 'Details'} <ArrowRight size={14} />
                </Link>
                {b.status !== 'cancelled' && (
                  <button
                    type="button"
                    onClick={() => handleCancel(b.id)}
                    className="ui-btn-secondary"
                    style={{ padding: '9px 14px', fontSize: '0.86rem', color: 'var(--kt-danger)' }}
                  >
                    <XCircle size={15} /> Cancel
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
