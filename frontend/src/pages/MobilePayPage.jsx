import React, { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldCheck, Smartphone, CheckCircle2, Sparkles, ArrowRight } from 'lucide-react';

export default function MobilePayPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') || '';

  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [paid, setPaid] = useState(false);
  const [error, setError] = useState('');
  const [booking, setBooking] = useState(null);

  useEffect(() => {
    if (!token) {
      setError('Missing QR payment token.');
      setLoading(false);
      return;
    }
    fetch(`/api/v1/mobile-pay/details?token=${encodeURIComponent(token)}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || 'Invalid QR session');
        setBooking(d.booking);
        if (d.booking.status === 'confirmed' && d.booking.paymentStatus === 'paid') {
          setPaid(true);
        }
      })
      .catch((e) => setError(e.message || 'Could not load payment details'))
      .finally(() => setLoading(false));
  }, [token]);

  const handleConfirmPay = async () => {
    setPaying(true);
    setError('');
    try {
      const res = await fetch('/api/v1/mobile-pay/confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Payment failed');
      setBooking(data.booking);
      setPaid(true);
    } catch (e) {
      setError(e.message || 'Could not complete payment');
    } finally {
      setPaying(false);
    }
  };

  return (
    <div
      className="kt-container"
      style={{
        minHeight: '78vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '28px 14px',
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        className="ui-card"
        style={{
          width: 'min(100%, 420px)',
          overflow: 'hidden',
          border: '1.5px solid rgba(248, 176, 72, 0.45)',
          boxShadow: '0 24px 60px rgba(7, 24, 32, 0.18)',
        }}
      >
        {/* Top Merchant Header */}
        <div
          style={{
            background: 'linear-gradient(135deg, #071820 0%, #0e3545 100%)',
            color: '#fff',
            padding: '22px 22px 18px',
            textAlign: 'center',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <img
              src="/images/koolkarni-trips-logo.png"
              alt="Koolkarni Trips"
              style={{ width: 42, height: 42, borderRadius: '50%', border: '2px solid #f8b048', objectFit: 'cover' }}
            />
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#f8b048' }}>Koolkarni Trips</div>
              <div style={{ fontSize: '0.74rem', color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: 4 }}>
                <ShieldCheck size={13} color="#34d399" /> Verified UPI Gateway
              </div>
            </div>
          </div>
        </div>

        <div style={{ padding: 24, textAlign: 'center' }}>
          {loading && <p style={{ color: 'var(--kt-muted)' }}>Loading payment request...</p>}

          {error && (
            <div style={{ padding: 14, borderRadius: 12, background: 'var(--kt-danger-bg)', color: 'var(--kt-danger)', fontWeight: 700, marginBottom: 12 }}>
              {error}
            </div>
          )}

          {!loading && booking && !paid && (
            <>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '5px 12px',
                  borderRadius: 999,
                  background: 'var(--kt-notice-bg)',
                  color: 'var(--kt-notice-ink)',
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  marginBottom: 12,
                }}
              >
                <Smartphone size={14} /> Mobile UPI Approval
              </div>

              <h1 style={{ margin: '0 0 6px', fontSize: '1.35rem', fontWeight: 800 }}>
                Please click to pay
              </h1>
              <p style={{ margin: '0 0 18px', fontSize: '0.88rem', color: 'var(--kt-muted)' }}>
                Tap the button below to confirm your <strong>{String(booking.type || 'travel').toUpperCase()}</strong> reservation (PNR: <strong className="mono">{booking.reference}</strong>).
              </p>

              <div
                style={{
                  padding: '16px 18px',
                  borderRadius: 16,
                  background: 'var(--kt-soft-surface)',
                  marginBottom: 20,
                  border: '1px solid var(--kt-line)',
                }}
              >
                <div style={{ fontSize: '0.76rem', color: 'var(--kt-muted)', fontWeight: 700, textTransform: 'uppercase' }}>
                  Payable Amount
                </div>
                <div className="mono" style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--kt-ink)', marginTop: 4 }}>
                  ₹{Number(booking.total || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </div>
              </div>

              <button
                type="button"
                disabled={paying}
                onClick={handleConfirmPay}
                className="ui-btn-primary"
                style={{
                  width: '100%',
                  padding: '15px 18px',
                  fontSize: '1.05rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                }}
              >
                <Sparkles size={18} />
                <span>{paying ? 'Processing Payment...' : `Pay ₹${Number(booking.total || 0).toLocaleString('en-IN')} Now`}</span>
              </button>
            </>
          )}

          {!loading && paid && booking && (
            <motion.div initial={{ scale: 0.92, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
              <CheckCircle2 size={54} color="#10b981" style={{ margin: '0 auto 12px', display: 'block' }} />
              <h2 style={{ margin: '0 0 8px', fontWeight: 800, color: '#059669' }}>Payment Successful!</h2>
              <p style={{ margin: '0 0 18px', fontSize: '0.9rem', color: 'var(--kt-muted)', lineHeight: 1.5 }}>
                Your reservation <strong>{booking.reference}</strong> is confirmed. Your ticket is being generated automatically on your website!
              </p>
              <button
                type="button"
                onClick={() => navigate(`/booking-view?id=${booking.id}`)}
                className="ui-btn-primary"
                style={{ width: '100%', padding: 13, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
              >
                <span>View E-Ticket</span>
                <ArrowRight size={16} />
              </button>
            </motion.div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
