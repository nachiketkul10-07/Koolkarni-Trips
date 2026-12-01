import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LogIn, UserPlus, ShieldCheck, Building2, Compass, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function LoginPage() {
  const { refreshUser } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const next = searchParams.get('next') || '/';

  const [mode, setMode] = useState(searchParams.get('tab') === 'signup' ? 'signup' : 'login');

  // Login state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  // Signup state
  const [fullName, setFullName] = useState('');
  const [signupUsername, setSignupUsername] = useState('');
  const [email, setEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [accountType, setAccountType] = useState('traveler');
  const [businessName, setBusinessName] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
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

  const handleSignup = async (e) => {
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
          username: signupUsername.trim(),
          email: email.trim(),
          password: signupPassword,
          accountType,
          businessName: accountType === 'operator' ? businessName.trim() : undefined,
          registrationNumber: accountType === 'operator' ? registrationNumber.trim() : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create account');

      // Auto-login
      await fetch('/api/v1/auth/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: signupUsername.trim(), password: signupPassword }),
      });
      await refreshUser();

      if (data.operatorApplicationStatus === 'pending') {
        setNotice('Account created! Your Operator request has been sent to Admin for approval. You can browse as a Traveler until approved.');
        setTimeout(() => navigate('/operator'), 1800);
      } else {
        navigate(next.startsWith('/') ? next : `/${next}`);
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <img src="/images/koolkarni-trips-logo.png" alt="Koolkarni Trips" style={{ width: 52, height: 52, borderRadius: '50%', objectFit: 'cover', border: '2px solid #f8b048' }} />
          <span className="kt-pill">{mode === 'login' ? 'Welcome Back' : 'Join Koolkarni Trips'}</span>
        </div>

        {/* Sign In / Sign Up Tab Switcher */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 6,
            padding: 5,
            borderRadius: 12,
            background: 'var(--kt-soft-surface)',
            marginBottom: 20,
          }}
        >
          <button
            type="button"
            onClick={() => { setMode('login'); setError(''); setNotice(''); }}
            style={{
              padding: '9px 12px',
              borderRadius: 9,
              border: 'none',
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: '0.88rem',
              background: mode === 'login' ? 'linear-gradient(135deg, #f8b048, #f59e0b)' : 'transparent',
              color: mode === 'login' ? '#071820' : 'var(--kt-muted)',
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setMode('signup'); setError(''); setNotice(''); }}
            style={{
              padding: '9px 12px',
              borderRadius: 9,
              border: 'none',
              cursor: 'pointer',
              fontWeight: 700,
              fontSize: '0.88rem',
              background: mode === 'signup' ? 'linear-gradient(135deg, #f8b048, #f59e0b)' : 'transparent',
              color: mode === 'signup' ? '#071820' : 'var(--kt-muted)',
            }}
          >
            Sign Up
          </button>
        </div>

        <h1 style={{ margin: '0 0 6px', fontSize: '1.65rem', fontWeight: 800 }}>
          {mode === 'login' ? 'Sign in to Koolkarni Trips' : 'Create Your Account'}
        </h1>
        <p style={{ color: 'var(--kt-muted)', marginBottom: 20, fontSize: '0.9rem' }}>
          {mode === 'login'
            ? 'Access your scheduled itinerary, e-tickets, and portals.'
            : 'Choose Traveler to book trips & stays, or Operator to apply to list your fleet or properties.'}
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

        {mode === 'login' ? (
          <form onSubmit={handleLogin} style={{ display: 'grid', gap: 14 }}>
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
        ) : (
          <form onSubmit={handleSignup} style={{ display: 'grid', gap: 13 }}>
            {/* Account Type Selector */}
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
              <input type="text" className="ui-input" value={signupUsername} onChange={(e) => setSignupUsername(e.target.value)} required />
            </div>
            <div>
              <label style={lbl}>Email Address</label>
              <input type="email" className="ui-input" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div>
              <label style={lbl}>Password</label>
              <input type="password" className="ui-input" value={signupPassword} onChange={(e) => setSignupPassword(e.target.value)} minLength={10} required placeholder="10+ characters" />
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

            <button type="submit" disabled={busy} className="ui-btn-primary" style={{ marginTop: 4, padding: 13 }}>
              <UserPlus size={17} /> <span>{busy ? 'Creating Account...' : accountType === 'operator' ? 'Sign Up & Request Operator Access' : 'Sign Up'}</span>
            </button>
          </form>
        )}

        <div style={{ marginTop: 18, padding: 12, borderRadius: 12, background: 'var(--kt-soft-surface)', fontSize: '0.82rem', color: 'var(--kt-muted)', display: 'flex', gap: 8, alignItems: 'center' }}>
          <ShieldCheck size={16} color="var(--kt-ocean)" />
          <span>Role-based access: Travelers, Operators &amp; Admins are authenticated via HttpOnly sessions.</span>
        </div>
      </motion.div>
    </div>
  );
}

const lbl = { display: 'block', fontSize: '0.76rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--kt-muted)', marginBottom: 5 };
