import React, { useState, useRef, useCallback, useEffect } from 'react';

/**
 * 3D perspective tilt + cursor spotlight + travel hover wrapper.
 * Automatically degrades to a flat elevated card on touch devices or reduced-motion.
 */
export default function TravelCardShell({
  children,
  className = '',
  style = {},
  onClick,
  onHoverChange,
  accent = 'rgba(248, 176, 72, 0.22)',
  maxTilt = 4.5,
}) {
  const cardRef = useRef(null);
  const [hovered, setHovered] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, mx: '50%', my: '50%' });
  const [allowMotion, setAllowMotion] = useState(true);

  useEffect(() => {
    const coarse = window.matchMedia?.('(pointer: coarse)')?.matches;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (coarse || reduced) setAllowMotion(false);
  }, []);

  const handleEnter = useCallback(() => {
    setHovered(true);
    onHoverChange?.(true);
  }, [onHoverChange]);

  const handleLeave = useCallback(() => {
    setHovered(false);
    onHoverChange?.(false);
    setTilt({ rx: 0, ry: 0, mx: '50%', my: '50%' });
  }, [onHoverChange]);

  const handleMove = useCallback(
    (e) => {
      if (!allowMotion || !cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const rx = (0.5 - py) * maxTilt * 2;
      const ry = (px - 0.5) * maxTilt * 2;
      setTilt({
        rx: Number(rx.toFixed(2)),
        ry: Number(ry.toFixed(2)),
        mx: `${Math.round(px * 100)}%`,
        my: `${Math.round(py * 100)}%`,
      });
    },
    [allowMotion, maxTilt]
  );

  return (
    <div
      ref={cardRef}
      onClick={onClick}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      onMouseMove={handleMove}
      className={`ui-card kt-travel-card ${hovered ? 'is-hovered' : ''} ${className}`}
      style={{
        position: 'relative',
        '--mx': tilt.mx,
        '--my': tilt.my,
        '--kt-spotlight': accent,
        transform: allowMotion && hovered
          ? `perspective(1100px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-5px)`
          : 'perspective(1100px) rotateX(0deg) rotateY(0deg) translateY(0px)',
        transition: hovered
          ? 'transform 0.14s ease-out, box-shadow 0.25s ease, border-color 0.25s ease'
          : 'transform 0.38s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.25s ease, border-color 0.25s ease',
        ...style,
      }}
    >
      {allowMotion && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 'inherit',
            pointerEvents: 'none',
            opacity: hovered ? 1 : 0,
            background: `radial-gradient(420px circle at var(--mx, 50%) var(--my, 50%), var(--kt-spotlight), transparent 65%)`,
            transition: 'opacity 0.28s ease',
            zIndex: 1,
          }}
        />
      )}
      <div style={{ position: 'relative', zIndex: 2, height: '100%', display: 'contents' }}>
        {children}
      </div>
    </div>
  );
}
