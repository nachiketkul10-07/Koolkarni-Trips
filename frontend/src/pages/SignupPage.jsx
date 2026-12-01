import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { UserPlus, Building2, Compass, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function SignupPage() {
  const { refreshUser } = useApp();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [accountType, setAccountType] = useState('traveler');
  const [businessName, setBusinessName] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/v1/auth/signup', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          username: username.trim(),
          email: email.trim(),
          password,
          accountType,
          businessName: accountType === 'operator' ? businessName.trim() : undefined,
          registrationNumber: accountType === 'operator' ? registrationNumber.trim() : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create account');

      await fetch('/api/v1/auth/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      await refreshUser();

      if (data.operatorApplicationStatus === 'pending') {
        setNotice('Account created! Your Operator request has been sent to Admin for approval. You can browse as a Traveler until approved.');
        setTimeout(() => navigate('/operator'), 1800);
      } else {
        navigate('/');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="kt-container pattern-grid" style={{ paddingTop: 48, paddingBottom: 80, display: 'grid', placeItems: 'center' }}>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="ui-card"
        style={{ width: 'min(480px, 100%)', padding: 32 }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
          <img src="/images/koolkarni-trips-logo.png" alt="Koolkarni Trips" style={{ width: 52, height: 52, borderRadius: '50%', objectFit: 'cover', border: '2px solid #f8b048' }} />
          <span className="kt-pill">Join Koolkarni Trips</span>
        </div>
        <h1 style={{ margin: '10px 0 6px', fontSize: '1.75rem', fontWeight: 800 }}>Create Your Account</h1>
        <p style={{ color: 'var(--kt-muted)', marginBottom: 22, fontSize: '0.92rem' }}>
          Choose Traveler to book buses, trains, flights &amp; stays, or Operator to apply to manage listings.
        </p>

        {error && (
          <div style={{ padding: 12, borderRadius: 10, background: 'var(--kt-danger-bg)', color: 'var(--kt-danger)', fontWeight: 700, marginBottom: 16 }}>
            {error}
          </div>
        )}
        {notice && (
          <div style={{ padding: 12, borderRadius: 10, background: 'var(--kt-success-bg)', color: 'var(--kt-success)', fontWeight: 700, marginBottom: 16, display: 'flex', gap: 8, alignItems: 'center' }}>
            <CheckCircle2 size={18} />
            <span>{notice}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 13 }}>
          <div>
            <label style={lbl}>Account Type</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button
                type="button"
                onClick={() => setAccountType('traveler')}
                style={{
                  padding: '10px 12px',
                  borderRadius: 11,
                  border: accountType === 'traveler' ? '2px solid #f59e0b' : '1px solid var(--kt-line)',
                  background: accountType === 'traveler' ? 'rgba(248, 176, 72, 0.14)' : 'var(--kt-soft-surface)',
                  color: 'var(--kt-ink)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  fontWeight: 700,
                  fontSize: '0.88rem',
                }}
              >
                <Compass size={16} /> <span>Traveler</span>
              </button>
              <button
                type="button"
                onClick={() => setAccountType('operator')}
                style={{
                  padding: '10px 12px',
                  borderRadius: 11,
                  border: accountType === 'operator' ? '2px solid #f59e0b' : '1px solid var(--kt-line)',
                  background: accountType === 'operator' ? 'rgba(248, 176, 72, 0.14)' : 'var(--kt-soft-surface)',
                  color: 'var(--kt-ink)',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  fontWeight: 700,
                  fontSize: '0.88rem',
                }}
              >
                <Building2 size={16} /> <span>Operator</span>
              </button>
            </div>
          </div>

          <div>
            <label style={lbl}>Full Name</label>
            <input type="text" className="ui-input" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </div>
          <div>
            <label style={lbl}>Username</label>
            <input type="text" className="ui-input" value={username} onChange={(e) => setUsername(e.target.value)} required />
          </div>
          <div>
            <label style={lbl}>Email Address</label>
            <input type="email" className="ui-input" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div>
            <label style={lbl}>Password</label>
            <input type="password" className="ui-input" value={password} onChange={(e) => setPassword(e.target.value)} minLength={10} required placeholder="10+ characters" />
          </div>

          {accountType === 'operator' && (
            <div style={{ padding: 14, borderRadius: 12, background: 'var(--kt-soft-surface)', display: 'grid', gap: 10 }}>
              <div>
                <label style={lbl}>Business / Fleet Name</label>
                <input type="text" className="ui-input" value={businessName} onChange={(e) => setBusinessName(e.target.value)} required placeholder="e.g. Sahyadri Travels" />
              </div>
              <div>
                <label style={lbl}>Registration / GST Number (Optional)</label>
                <input type="text" className="ui-input" value={registrationNumber} onChange={(e) => setRegistrationNumber(e.target.value)} placeholder="e.g. MH12-OP-2026" />
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--kt-muted)' }}>
                Your Operator request will be sent to Admin. Once approved, your account unlocks the Operator Portal.
              </div>
            </div>
          )}

          <button type="submit" disabled={busy} className="ui-btn-primary" style={{ marginTop: 6, padding: 13 }}>
            <UserPlus size={17} /> <span>{busy ? 'Creating Account...' : accountType === 'operator' ? 'Sign Up & Request Operator Access' : 'Sign Up'}</span>
          </button>
        </form>

        <p style={{ marginTop: 18, fontSize: '0.88rem', color: 'var(--kt-muted)', textAlign: 'center' }}>
          Already have an account? <Link to="/login" style={{ color: 'var(--kt-ocean)', fontWeight: 800 }}>Sign in</Link>
        </p>
      </motion.div>
    </div>
  );
}

const lbl = { display: 'block', fontSize: '0.76rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--kt-muted)', marginBottom: 5 };
