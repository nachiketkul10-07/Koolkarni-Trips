import React, { useState, useEffect, useRef } from 'react';
import { MapPin } from 'lucide-react';

export default function PlaceAutocomplete({
  value,
  onChange,
  placeholder = 'Search city or town...',
  required = false,
  id,
}) {
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const timerRef = useRef(null);
  const wrapRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handleInput = (val) => {
    onChange(val);
    clearTimeout(timerRef.current);
    const trimmed = val.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setOpen(false);
      return;
    }
    timerRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/v1/places?q=${encodeURIComponent(trimmed)}`);
        if (!res.ok) return;
        const data = await res.json();
        const items = (data.places || []).slice(0, 7);
        setSuggestions(items);
        setOpen(items.length > 0);
      } catch {}
    }, 180);
  };

  const formatLabel = (p) => [p.name, p.admin1Name, p.countryName].filter(Boolean).join(', ');

  return (
    <div ref={wrapRef} style={{ position: 'relative', width: '100%' }}>
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
        <MapPin
          size={17}
          style={{
            position: 'absolute',
            left: 12,
            color: 'var(--kt-muted)',
            pointerEvents: 'none',
          }}
        />
        <input
          id={id}
          type="text"
          className="ui-input"
          style={{ paddingLeft: 36 }}
          value={value}
          onChange={(e) => handleInput(e.target.value)}
          onFocus={() => { if (suggestions.length) setOpen(true); }}
          placeholder={placeholder}
          required={required}
          autoComplete="off"
        />
      </div>

      {open && suggestions.length > 0 && (
        <ul
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            left: 0,
            right: 0,
            zIndex: 500,
            margin: 0,
            padding: 6,
            listStyle: 'none',
            background: 'var(--kt-surface)',
            border: '1px solid var(--kt-line)',
            borderRadius: 14,
            boxShadow: 'var(--shadow-lg)',
            maxHeight: 260,
            overflowY: 'auto',
          }}
        >
          {suggestions.map((place) => {
            const label = formatLabel(place);
            return (
              <li key={place.id}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(label);
                    setOpen(false);
                  }}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '9px 12px',
                    border: 0,
                    background: 'transparent',
                    color: 'var(--kt-ink)',
                    borderRadius: 10,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    fontSize: '0.9rem',
                    fontWeight: 600,
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--kt-soft-surface)')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                >
                  <span>{label}</span>
                  {place.population ? (
                    <span style={{ fontSize: '0.74rem', color: 'var(--kt-muted)' }}>
                      {Number(place.population).toLocaleString('en-IN')}
                    </span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
