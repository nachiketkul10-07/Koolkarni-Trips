import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Compass, Sun, Moon, User, LogOut, Menu, X, ShieldCheck, Ticket } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function Navbar() {
  const { user, logout, theme, toggleTheme } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { to: '/', label: 'Explore' },
    { to: '/transport?mode=bus', label: 'Journeys', match: '/transport' },
    { to: '/hotels', label: 'Stays' },
    { to: '/bookings', label: 'My Bookings' },
    ...(user?.role === 'operator' ? [{ to: '/operator', label: 'Operator Portal' }] : []),
    ...(user?.role === 'admin' ? [{ to: '/admin', label: 'Admin Portal' }] : []),
  ];

  const isActive = (item) => {
    if (item.to === '/') return location.pathname === '/';
    return location.pathname.startsWith(item.match || item.to);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header
      className="no-print ui-glass"
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 1000,
        borderBottom: '1px solid var(--kt-line)',
      }}
    >
      <div
        className="kt-container"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: 68,
          gap: 16,
        }}
      >
        {/* Brand Logo */}
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 800, fontSize: '1.18rem' }}>
          <img
            src="/images/koolkarni-trips-logo.png"
            alt="Koolkarni Trips"
            style={{
              width: 42,
              height: 42,
              borderRadius: '50%',
              objectFit: 'cover',
              boxShadow: '0 3px 10px rgba(7,24,32,0.22)',
              border: '1.5px solid rgba(248, 176, 72, 0.6)',
            }}
          />
          <span>
            Koolkarni <span style={{ color: 'var(--kt-sunset-deep)' }}>Trips</span>
          </span>
        </Link>

        {/* Desktop Nav Links with 60fps layoutId pill */}
        <nav className="kt-desktop-nav" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {navItems.map((item) => {
            const active = isActive(item);
            return (
              <Link
                key={item.to}
                to={item.to}
                style={{
                  position: 'relative',
                  padding: '8px 15px',
                  borderRadius: 999,
                  fontSize: '0.92rem',
                  fontWeight: active ? 700 : 600,
                  color: active ? '#071820' : 'var(--kt-ink)',
                  transition: 'color 0.2s ease',
                }}
              >
                {active && (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      borderRadius: 999,
                      background: 'linear-gradient(135deg, #f8b048, #f59e0b)',
                      zIndex: -1,
                      boxShadow: '0 4px 12px rgba(248, 176, 72, 0.35)',
                    }}
                  />
                )}
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            className="ui-btn-secondary"
            style={{ padding: '8px 10px', borderRadius: 12 }}
          >
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} color="#f8b048" />}
          </button>

          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Link
                to="/bookings"
                className="ui-btn-secondary"
                style={{ padding: '8px 14px', borderRadius: 12, fontSize: '0.86rem' }}
              >
                {user.role === 'admin' ? <ShieldCheck size={16} color="#f59e0b" /> : <User size={16} />}
                <span>{user.fullName || user.username}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="ui-btn-secondary"
                style={{ padding: '8px 10px', borderRadius: 12 }}
                title="Sign out"
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Link to="/login" className="ui-btn-secondary" style={{ padding: '8px 15px', borderRadius: 12 }}>
                Sign in
              </Link>
              <Link to="/signup" className="ui-btn-primary" style={{ padding: '8px 16px', borderRadius: 12 }}>
                Get Started
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="ui-btn-secondary kt-mobile-toggle"
            style={{ display: 'none', padding: '8px 10px' }}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div style={{ padding: '12px 20px 18px', borderTop: '1px solid var(--kt-line)', display: 'grid', gap: 8 }}>
          {navItems.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              style={{
                padding: '10px 14px',
                borderRadius: 10,
                fontWeight: 700,
                background: isActive(item) ? 'var(--kt-sunset)' : 'var(--kt-soft-surface)',
                color: isActive(item) ? '#071820' : 'var(--kt-ink)',
              }}
            >
              {item.label}
            </Link>
          ))}
        </div>
      )}

      <style>{`
        @media (max-width: 820px) {
          .kt-desktop-nav { display: none !important; }
          .kt-mobile-toggle { display: inline-flex !important; }
        }
      `}</style>
    </header>
  );
}
