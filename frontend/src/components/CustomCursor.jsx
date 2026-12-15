import React, { useEffect, useRef, useState } from 'react';

export default function CustomCursor() {
  const dotRef = useRef(null);
  const ringRef = useRef(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const coarse = window.matchMedia?.('(pointer: coarse)')?.matches;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (coarse || reduced || ('ontouchstart' in window && navigator.maxTouchPoints > 0)) return;

    setEnabled(true);
    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;
    let angle = 0;
    let visible = false;
    let hovering = false;
    let onTravelCard = false;
    let pressed = false;
    let rafId = 0;

    const isInteractive = (el) =>
      Boolean(el?.closest?.('a, button, input, select, textarea, label, [role="button"], [tabindex]:not([tabindex="-1"])'));

    const onMove = (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!visible) {
        visible = true;
        ringX = mouseX;
        ringY = mouseY;
      }
      hovering = isInteractive(e.target);
      onTravelCard = Boolean(e.target?.closest?.('.kt-travel-card'));
    };

    const onDown = () => { pressed = true; };
    const onUp = () => { pressed = false; };
    const onLeave = () => { visible = false; };

    const tick = () => {
      ringX += (mouseX - ringX) * 0.18;
      ringY += (mouseY - ringY) * 0.18;
      if (onTravelCard) angle = (angle + 1.4) % 360;

      if (dotRef.current) {
        dotRef.current.style.opacity = visible ? '1' : '0';
        dotRef.current.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%) scale(${pressed ? 0.72 : hovering ? 1.35 : 1})`;
      }
      if (ringRef.current) {
        const scale = pressed ? 0.82 : onTravelCard ? 1.65 : hovering ? 1.45 : 1;
        ringRef.current.style.opacity = visible ? (hovering || onTravelCard ? '0.95' : '0.68') : '0';
        ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%) scale(${scale}) rotate(${onTravelCard ? angle : 0}deg)`;
        ringRef.current.style.borderStyle = onTravelCard ? 'dashed' : 'solid';
        ringRef.current.style.borderColor = hovering || onTravelCard ? '#f59e0b' : 'rgba(248, 176, 72, 0.75)';
        ringRef.current.style.backgroundColor = onTravelCard
          ? 'rgba(248, 176, 72, 0.12)'
          : hovering
            ? 'rgba(245, 158, 11, 0.09)'
            : 'transparent';
      }
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mousedown', onDown, { passive: true });
    window.addEventListener('mouseup', onUp, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('mouseup', onUp);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  if (!enabled) return null;

  return (
    <>
      <div
        ref={ringRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: 34,
          height: 34,
          borderRadius: '9999px',
          border: '1.5px solid rgba(248, 176, 72, 0.75)',
          boxShadow: '0 0 16px rgba(245, 158, 11, 0.25)',
          pointerEvents: 'none',
          zIndex: 99998,
          opacity: 0,
          transition: 'border-color 160ms ease, background-color 160ms ease, opacity 180ms ease',
          willChange: 'transform',
        }}
      >
        <span style={{ position: 'absolute', top: -3, left: '50%', transform: 'translateX(-50%)', width: 3, height: 3, borderRadius: '50%', background: '#f59e0b' }} />
        <span style={{ position: 'absolute', bottom: -3, left: '50%', transform: 'translateX(-50%)', width: 3, height: 3, borderRadius: '50%', background: '#f59e0b' }} />
      </div>
      <div
        ref={dotRef}
        aria-hidden="true"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: 7,
          height: 7,
          borderRadius: '9999px',
          background: 'linear-gradient(135deg, #f59e0b, #ea580c)',
          boxShadow: '0 0 10px rgba(245, 158, 11, 0.65)',
          pointerEvents: 'none',
          zIndex: 99999,
          opacity: 0,
          willChange: 'transform',
        }}
      />
    </>
  );
}
