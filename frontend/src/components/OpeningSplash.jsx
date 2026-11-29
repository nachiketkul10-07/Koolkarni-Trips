import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function OpeningSplash() {
  // Play opening animation on every load / reload of the homepage
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
    }, 1800);
    return () => clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: 0, opacity: 1 }}
          exit={{ y: '-100%', opacity: 0.96 }}
          transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
          onClick={() => setVisible(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            background: 'radial-gradient(circle at 30% 20%, #154552 0%, #071820 75%)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#faf7f0',
            cursor: 'pointer',
            padding: 24,
            overflow: 'hidden',
          }}
          aria-label="Koolkarni Trips opening animation"
        >
          {/* Animated Logo Crest */}
          <motion.div
            initial={{ scale: 0.65, opacity: 0, rotate: -8 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ duration: 0.65, type: 'spring', stiffness: 220, damping: 18 }}
            style={{
              width: 118,
              height: 118,
              borderRadius: '50%',
              padding: 4,
              background: 'linear-gradient(135deg, #f8b048, #10b981)',
              boxShadow: '0 18px 45px rgba(248, 176, 72, 0.35)',
              marginBottom: 14,
            }}
          >
            <img
              src="/images/koolkarni-trips-logo.png"
              alt="Koolkarni Trips Logo"
              style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover', display: 'block' }}
            />
          </motion.div>

          {/* Animated Flight & Route Arc */}
          <motion.svg
            width="280"
            height="68"
            viewBox="0 0 280 68"
            fill="none"
            style={{ marginBottom: 8 }}
          >
            <motion.path
              d="M20 54 Q140 6 260 54"
              stroke="url(#splashGrad)"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray="6 6"
              initial={{ pathLength: 0, opacity: 0.2 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.95, ease: 'easeOut' }}
            />
            <motion.circle cx="20" cy="54" r="5" fill="#f8b048" initial={{ scale: 0 }} animate={{ scale: 1 }} />
            <motion.circle cx="260" cy="54" r="5" fill="#10b981" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.7 }} />
            <motion.g
              initial={{ x: 16, y: 48, opacity: 0 }}
              animate={{ x: [16, 134, 248], y: [48, 18, 48], opacity: 1 }}
              transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
            >
              <path d="M-7 3 L7 -2 L11 3 L7 8 Z" fill="#faf7f0" />
            </motion.g>
            <defs>
              <linearGradient id="splashGrad" x1="20" y1="54" x2="260" y2="54" gradientUnits="userSpaceOnUse">
                <stop stopColor="#f8b048" />
                <stop offset="1" stopColor="#10b981" />
              </linearGradient>
            </defs>
          </motion.svg>

          {/* Brand Emblem Reveal */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            style={{ textAlign: 'center' }}
          >
            <h1 style={{ margin: 0, fontSize: 'clamp(2.1rem, 5.5vw, 3.4rem)', fontWeight: 800, letterSpacing: '-0.03em' }}>
              Koolkarni <span style={{ color: '#f8b048' }}>Trips</span>
            </h1>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.8 }}
              transition={{ delay: 0.45, duration: 0.45 }}
              style={{ marginTop: 8, fontSize: '0.98rem', color: '#cbd5e1' }}
            >
              558,013 Places · Luxury Coaches · Express Rail · Flights · Stays
            </motion.p>
          </motion.div>

          <motion.span
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.55 }}
            transition={{ delay: 0.75 }}
            style={{ position: 'absolute', bottom: 24, fontSize: '0.76rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}
          >
            Click anywhere to enter
          </motion.span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
