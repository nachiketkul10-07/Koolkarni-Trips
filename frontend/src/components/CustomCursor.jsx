import React, { useEffect, useRef, useState } from 'react';

export default function CustomCursor() {
  const dotRef = useRef(null);
  const ringRef = useRef(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const coarse = window.matchMedia?.('(pointer: coarse)')?.matches;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (coarse || reduced || 'ontouchstart' in window && navigator.maxTouchPoints > 0) return;

    setEnabled(true);
    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;
    let visible = false;
    let hovering = false;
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
    };

    const onDown = () => { pressed = true; };
    const onUp = () => { pressed = false; };
    const onLeave = () => { visible = false; };

    const tick = () => {
      ringX += (mouseX - ringX) * 0.18;
      ringY += (mouseY - ringY) * 0.18;

      if (dotRef.current) {
        dotRef.current.style.opacity = visible ? '1' : '0';
        dotRef.current.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%) scale(${pressed ? 0.75 : hovering ? 1.35 : 1})`;
      }
      if (ringRef.current) {
        const scale = pressed ? 0.82 : hovering ? 1.48 : 1;
        ringRef.current.style.opacity = visible ? (hovering ? '0.9' : '0.65') : '0';
        ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%) scale(${scale})`;
        ringRef.current.style.borderColor = hovering ? '#d97706' : 'rgba(245, 158, 11, 0.75)';
        ringRef.current.style.backgroundColor = hovering ? 'rgba(245, 158, 11, 0.10)' : 'transparent';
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
          width: 32,
          height: 32,
          borderRadius: '9999px',
          border: '1.5px solid rgba(245, 158, 11, 0.75)',
          boxShadow: '0 0 14px rgba(245, 158, 11, 0.22)',
          pointerEvents: 'none',
          zIndex: 99998,
          opacity: 0,
          transition: 'width 160ms ease, height 160ms ease, border-color 160ms ease, background-color 160ms ease, opacity 180ms ease',
          willChange: 'transform',
        }}
      />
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
          boxShadow: '0 0 8px rgba(245, 158, 11, 0.55)',
          pointerEvents: 'none',
          zIndex: 99999,
          opacity: 0,
          willChange: 'transform',
        }}
      />
    </>
  );
}
