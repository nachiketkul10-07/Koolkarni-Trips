import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LogIn, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function LoginPage() {
  const { refreshUser } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const next = searchParams.get('next') || '/';

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Invalid credentials');
      await refreshUser();
      const target = next.startsWith('/') ? next : `/${next}`;
      navigate(target);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="kt-container pattern-grid" style={{ paddingTop: 54, paddingBottom: 80, display: 'grid', placeItems: 'center' }}>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="ui-card"
        style={{ width: 'min(440px, 100%)', padding: 32 }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
          <img src="/images/koolkarni-trips-logo.png" alt="Koolkarni Trips" style={{ width: 52, height: 52, borderRadius: '50%', objectFit: 'cover', border: '2px solid #f8b048' }} />
          <span className="kt-pill">Welcome Back</span>
        </div>
        <h1 style={{ margin: '10px 0 6px', fontSize: '1.75rem', fontWeight: 800 }}>Sign in to Koolkarni Trips</h1>
        <p style={{ color: 'var(--kt-muted)', marginBottom: 22, fontSize: '0.92rem' }}>
          Access your scheduled itinerary, e-tickets, and instant reservations.
        </p>

        {error && (
          <div style={{ padding: 12, borderRadius: 10, background: 'var(--kt-danger-bg)', color: 'var(--kt-danger)', fontWeight: 700, marginBottom: 16 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
          <div>
            <label style={lbl}>Username or Email</label>
            <input type="text" className="ui-input" value={username} onChange={(e) => setUsername(e.target.value)} required autoComplete="username" />
          </div>
          <div>
            <label style={lbl}>Password</label>
            <input type="password" className="ui-input" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
          </div>
          <button type="submit" disabled={busy} className="ui-btn-primary" style={{ marginTop: 6, padding: 13 }}>
            <LogIn size={17} /> <span>{busy ? 'Signing in...' : 'Sign In'}</span>
          </button>
        </form>

        <div style={{ marginTop: 18, padding: 12, borderRadius: 12, background: 'var(--kt-soft-surface)', fontSize: '0.82rem', color: 'var(--kt-muted)', display: 'flex', gap: 8, alignItems: 'center' }}>
          <ShieldCheck size={16} color="var(--kt-ocean)" />
          <span>New traveler? <Link to="/signup" style={{ color: 'var(--kt-ocean)', fontWeight: 800 }}>Create an account</Link></span>
        </div>
      </motion.div>
    </div>
  );
}

const lbl = { display: 'block', fontSize: '0.76rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--kt-muted)', marginBottom: 5 };
