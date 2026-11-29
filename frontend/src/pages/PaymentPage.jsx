import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Smartphone, CreditCard, Building2, Zap, Lock, CheckCircle2 } from 'lucide-react';

export default function PaymentPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const id = searchParams.get('id');

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [method, setMethod] = useState('upi');
  const [processingStage, setProcessingStage] = useState('');

  useEffect(() => {
    if (!id) {
      setError('No booking ID supplied.');
      setLoading(false);
      return;
    }
    fetch(`/api/v1/bookings/${encodeURIComponent(id)}`, { credentials: 'same-origin' })
      .then(async (r) => {
        if (r.status === 401) {
          navigate(`/login?next=${encodeURIComponent('/payment?id=' + id)}`);
          return null;
        }
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || 'Could not load reservation');
        return d;
      })
      .then((d) => { if (d) setData(d); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id, navigate]);

  const handlePay = async () => {
    setProcessingStage('Authorizing Settlement...');
    try {
      await new Promise((r) => setTimeout(r, 550));
      setProcessingStage('Committing ACID Transaction...');
      const res = await fetch(`/api/v1/bookings/${encodeURIComponent(id)}/pay`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'demo', method }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || 'Settlement failed');
      setProcessingStage('Confirmed! Issuing Official Ticket...');
      await new Promise((r) => setTimeout(r, 450));
      navigate(`/booking-view?id=${encodeURIComponent(id)}`);
    } catch (err) {
      setProcessingStage('');
      setError(err.message);
    }
  };

  if (loading) {
    return (
      <div className="kt-container" style={{ paddingTop: 40 }}>
        <div className="ui-skeleton" style={{ height: 320 }} />
      </div>
    );
  }

  const b = data?.booking;

  return (
    <div className="kt-container" style={{ paddingTop: 32, paddingBottom: 70, maxWidth: 920 }}>
      <span className="kt-pill">Secure Settlement</span>
      <h1 style={{ margin: '8px 0 6px', fontWeight: 800 }}>Payment Review & Checkout</h1>
      <p style={{ color: 'var(--kt-muted)', marginBottom: 24 }}>
        Complete your reservation using your preferred payment method.
      </p>

      {error && (
        <div className="ui-card" style={{ padding: 16, marginBottom: 20, color: 'var(--kt-danger)', fontWeight: 700 }}>
          {error}
        </div>
      )}

      {b && (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.35fr) minmax(260px, 0.85fr)', gap: 22, alignItems: 'start' }}>
          <div className="ui-card" style={{ padding: 26 }}>
            <h2 style={{ margin: '0 0 16px', fontSize: '1.2rem' }}>Choose Payment Method</h2>

            <div style={{ display: 'grid', gap: 10, marginBottom: 20 }}>
              {[
                { id: 'upi', title: 'UPI / Dynamic QR', sub: 'Google Pay, PhonePe, Paytm, BHIM', icon: Smartphone },
                { id: 'card', title: 'Credit / Debit Card', sub: 'Visa, Mastercard, RuPay', icon: CreditCard },
                { id: 'netbanking', title: 'Net Banking', sub: 'HDFC, SBI, ICICI, Axis, Kotak', icon: Building2 },
                { id: 'express', title: 'Koolkarni Express Pay', sub: 'Instant 1-click internal test settlement', icon: Zap },
              ].map((m) => {
                const Icon = m.icon;
                const active = method === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMethod(m.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 14,
                      padding: '13px 16px',
                      borderRadius: 14,
                      border: active ? '2px solid var(--kt-sunset-deep)' : '1.5px solid var(--kt-line)',
                      background: active ? 'rgba(248, 176, 72, 0.1)' : 'var(--kt-surface)',
                      color: 'var(--kt-ink)',
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <Icon size={22} color={active ? '#d97706' : 'var(--kt-ocean)'} />
                    <div>
                      <strong style={{ display: 'block', fontSize: '0.96rem' }}>{m.title}</strong>
                      <small style={{ color: 'var(--kt-muted)' }}>{m.sub}</small>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Method-Specific Form */}
            <div style={{ padding: 18, borderRadius: 14, background: 'var(--kt-soft-surface)', marginBottom: 18 }}>
              {method === 'upi' && (
                <div style={{ display: 'grid', gap: 10 }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700 }}>UPI ID</label>
                  <input type="text" className="ui-input" defaultValue="traveler@okhdfcbank" />
                </div>
              )}
              {method === 'card' && (
                <div style={{ display: 'grid', gap: 10 }}>
                  <input type="text" className="ui-input" defaultValue="4532 9821 7734 8912" placeholder="Card Number" />
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <input type="text" className="ui-input" defaultValue="12/28" placeholder="MM/YY" />
                    <input type="password" className="ui-input" defaultValue="789" placeholder="CVV" />
                  </div>
                </div>
              )}
              {method === 'netbanking' && (
                <select className="ui-select">
                  <option>HDFC Bank</option>
                  <option>State Bank of India (SBI)</option>
                  <option>ICICI Bank</option>
                  <option>Axis Bank</option>
                </select>
              )}
              {method === 'express' && (
                <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--kt-muted)' }}>
                  Instant authorized test settlement with zero external charges.
                </p>
              )}
            </div>

            <div style={{ padding: 14, borderRadius: 12, background: 'var(--kt-notice-bg)', color: 'var(--kt-notice-ink)', fontSize: '0.84rem', marginBottom: 18 }}>
              This development payment option records a local test settlement only. No money is charged and no external carrier ticket is issued.
            </div>

            {b.status === 'pending' && b.payment_status === 'unpaid' ? (
              <button type="button" onClick={handlePay} className="ui-btn-primary" style={{ width: '100%', padding: 15, fontSize: '1.05rem' }}>
                Pay & Confirm ₹{Number(b.total).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate(`/booking-view?id=${encodeURIComponent(id)}`)}
                className="ui-btn-primary"
                style={{ width: '100%', padding: 15 }}
              >
                <CheckCircle2 size={18} /> View Confirmed Ticket
              </button>
            )}

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 14, fontSize: '0.8rem', color: 'var(--kt-muted)' }}>
              <Lock size={14} /> End-to-End Encrypted · ACID Verified
            </div>
          </div>

          <aside className="ui-card" style={{ padding: 22, background: 'var(--kt-soft-surface)' }}>
            <h3 style={{ margin: '0 0 12px' }}>Order Summary</h3>
            <div style={{ fontSize: '0.86rem', color: 'var(--kt-muted)', marginBottom: 14 }}>
              <strong>{data.hotel ? data.hotel.name : data.transport?.service_name}</strong>
              <div>Ref: <code>{b.reference}</code></div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}>
              <span>Subtotal</span>
              <strong>₹{Number(b.subtotal).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}>
              <span>Tax (5%)</span>
              <strong>₹{Number(b.tax).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0 0', marginTop: 8, borderTop: '2px solid var(--kt-line)', fontSize: '1.25rem', fontWeight: 800 }}>
              <span>Total</span>
              <span style={{ color: 'var(--kt-ocean)' }}>₹{Number(b.total).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            </div>
          </aside>
        </div>
      )}

      {/* Animated Processing Modal */}
      <AnimatePresence>
        {processingStage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 99999,
              background: 'rgba(7, 24, 32, 0.88)',
              backdropFilter: 'blur(8px)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#faf7f0',
            }}
          >
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
              style={{
                width: 52,
                height: 52,
                borderRadius: '50%',
                border: '4px solid rgba(255,255,255,0.18)',
                borderTopColor: '#f8b048',
                marginBottom: 18,
              }}
            />
            <h2 style={{ margin: 0 }}>{processingStage}</h2>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
