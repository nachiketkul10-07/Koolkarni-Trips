import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { UserPlus } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function SignupPage() {
  const { refreshUser } = useApp();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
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
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create account');
      // Auto login
      await fetch('/api/v1/auth/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      await refreshUser();
      navigate('/');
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
        style={{ width: 'min(460px, 100%)', padding: 32 }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
          <img src="/images/koolkarni-trips-logo.png" alt="Koolkarni Trips" style={{ width: 52, height: 52, borderRadius: '50%', objectFit: 'cover', border: '2px solid #f8b048' }} />
          <span className="kt-pill">Join Koolkarni Trips</span>
        </div>
        <h1 style={{ margin: '10px 0 6px', fontSize: '1.75rem', fontWeight: 800 }}>Create Your Account</h1>
        <p style={{ color: 'var(--kt-muted)', marginBottom: 22, fontSize: '0.92rem' }}>
          Book buses, trains, flights, and verified stays across India.
        </p>

        {error && (
          <div style={{ padding: 12, borderRadius: 10, background: 'var(--kt-danger-bg)', color: 'var(--kt-danger)', fontWeight: 700, marginBottom: 16 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 13 }}>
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
          <button type="submit" disabled={busy} className="ui-btn-primary" style={{ marginTop: 6, padding: 13 }}>
            <UserPlus size={17} /> <span>{busy ? 'Creating Account...' : 'Sign Up'}</span>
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
