import React from 'react';

export function TravelHeroIllustration({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 420 300" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="210" cy="150" r="126" fill="url(#heroGlow)" opacity="0.22" />
      <path d="M40 245 Q210 195 380 245" stroke="#F8B048" strokeWidth="3" strokeDasharray="8 8" strokeLinecap="round" />
      {/* Stylized Mountain & Sun */}
      <circle cx="310" cy="78" r="28" fill="#F8B048" opacity="0.88" />
      <path d="M75 230 L155 110 L225 230 Z" fill="#186070" opacity="0.85" />
      <path d="M160 230 L245 95 L340 230 Z" fill="#0E2C36" />
      <path d="M245 95 L270 135 L252 142 L238 128 L220 136 Z" fill="#FAF7F0" opacity="0.9" />
      {/* Animated Plane */}
      <g transform="translate(115, 62) rotate(-12)">
        <path d="M0 16 L44 6 L56 16 L44 26 Z" fill="#FAF7F0" />
        <path d="M18 11 L28 -8 L36 10 Z" fill="#F8B048" />
        <path d="M18 21 L28 38 L36 22 Z" fill="#F8B048" />
      </g>
      {/* Location Pins */}
      <g transform="translate(88, 196)">
        <circle cx="14" cy="14" r="14" fill="#F8B048" />
        <circle cx="14" cy="14" r="5" fill="#071820" />
      </g>
      <g transform="translate(318, 198)">
        <circle cx="14" cy="14" r="14" fill="#10B981" />
        <circle cx="14" cy="14" r="5" fill="#FFFFFF" />
      </g>
      <defs>
        <radialGradient id="heroGlow" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(210 150) rotate(90) scale(126)">
          <stop stopColor="#F8B048" />
          <stop offset="1" stopColor="#186070" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  );
}

export function EmptySearchIllustration() {
  return (
    <svg width="180" height="140" viewBox="0 0 220 170" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="110" cy="148" rx="76" ry="12" fill="rgba(24,96,112,0.12)" />
      <rect x="48" y="34" width="124" height="92" rx="14" fill="var(--kt-surface)" stroke="var(--kt-line)" strokeWidth="2.5" />
      <rect x="64" y="52" width="54" height="10" rx="5" fill="#F8B048" />
      <rect x="64" y="72" width="92" height="8" rx="4" fill="var(--kt-soft-surface)" />
      <rect x="64" y="88" width="70" height="8" rx="4" fill="var(--kt-soft-surface)" />
      <circle cx="152" cy="108" r="24" fill="#186070" />
      <circle cx="150" cy="106" r="10" stroke="#FAF7F0" strokeWidth="3" />
      <path d="M158 114 L167 123" stroke="#FAF7F0" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

export function SecurityShieldIllustration() {
  return (
    <svg width="64" height="64" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M32 6 L52 14 V30 C52 44 43 54 32 58 C21 54 12 44 12 30 V14 L32 6 Z" fill="#186070" opacity="0.14" stroke="#186070" strokeWidth="2.5" />
      <path d="M23 32 L29 38 L42 25" stroke="#10B981" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
