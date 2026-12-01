import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, X } from 'lucide-react';

function SteeringWheelIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-label="Driver Steering Wheel">
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="2.2" />
      <path d="M12 3v6.8" />
      <path d="M4.6 15.5l5.4-2.5" />
      <path d="M19.4 15.5l-5.4-2.5" />
    </svg>
  );
}

function SeaterIcon({ status, isLadies }) {
  const fill =
    status === 'selected' ? '#10b981' :
    status === 'booked' ? '#cbd5e1' :
    isLadies ? '#fdf2f8' : '#ffffff';
  const stroke =
    status === 'selected' ? '#047857' :
    status === 'booked' ? '#94a3b8' :
    isLadies ? '#db2777' : '#64748b';
  const cushion =
    status === 'selected' ? '#34d399' :
    status === 'booked' ? '#94a3b8' :
    isLadies ? '#fbcfe8' : '#e2e8f0';

  return (
    <svg width="32" height="34" viewBox="0 0 32 34" fill="none" aria-hidden="true">
      {/* Seat backrest */}
      <rect x="4" y="3" width="24" height="20" rx="5" fill={fill} stroke={stroke} strokeWidth="1.8" />
      {/* Headrest / cushion */}
      <rect x="8" y="6" width="16" height="5" rx="2.5" fill={cushion} />
      {/* Armrests */}
      <rect x="2" y="13" width="3" height="12" rx="1.5" fill={stroke} />
      <rect x="27" y="13" width="3" height="12" rx="1.5" fill={stroke} />
      {/* Seat base */}
      <rect x="6" y="23" width="20" height="7" rx="3" fill={fill} stroke={stroke} strokeWidth="1.8" />
    </svg>
  );
}

function SleeperIcon({ status, isLadies }) {
  const fill =
    status === 'selected' ? '#10b981' :
    status === 'booked' ? '#cbd5e1' :
    isLadies ? '#fdf2f8' : '#ffffff';
  const stroke =
    status === 'selected' ? '#047857' :
    status === 'booked' ? '#94a3b8' :
    isLadies ? '#db2777' : '#64748b';
  const pillow =
    status === 'selected' ? '#6ee7b7' :
    status === 'booked' ? '#94a3b8' :
    isLadies ? '#f9a8d4' : '#cbd5e1';

  return (
    <svg width="56" height="28" viewBox="0 0 56 28" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="52" height="24" rx="5" fill={fill} stroke={stroke} strokeWidth="1.8" />
      {/* Pillow at head end */}
      <rect x="41" y="6" width="9" height="16" rx="3" fill={pillow} />
    </svg>
  );
}

export default function VisualSeatMap({
  open,
  onClose,
  mode = 'bus',
  serviceName = '',
  seats = [],
  selectedSeat = '',
  selectedSeats,
  maxSeats = 1,
  onSelectSeat,
  onChangeSeats,
}) {
  const isSleeper = /sleeper|berth/i.test(`${serviceName} ${seats[0]?.seat_class || ''}`);
  const [deck, setDeck] = useState('lower');

  const chosenList = Array.isArray(selectedSeats)
    ? selectedSeats
    : (selectedSeat ? [selectedSeat] : []);

  const handleSeatClick = (seatNo) => {
    let next;
    if (chosenList.includes(seatNo)) {
      next = chosenList.filter((s) => s !== seatNo);
    } else if (maxSeats <= 1) {
      next = [seatNo];
    } else if (chosenList.length < maxSeats) {
      next = [...chosenList, seatNo];
    } else {
      next = [...chosenList.slice(1), seatNo];
    }
    onChangeSeats?.(next);
    onSelectSeat?.(next[0] || '');
  };

  const { lowerRows, upperRows, colsPerRow } = useMemo(() => {
    const list = seats.length
      ? seats
      : Array.from({ length: 24 }, (_, i) => ({
          seat_number: `S${String(i + 1).padStart(2, '0')}`,
          seat_class: isSleeper ? 'Sleeper' : 'Seater',
          available: true,
        }));

    const half = isSleeper ? Math.ceil(list.length / 2) : list.length;
    const lower = list.slice(0, half);
    const upper = isSleeper ? list.slice(half) : [];
    const cols = mode === 'bus' ? (isSleeper ? 3 : 4) : mode === 'train' ? 4 : 6;

    const toRows = (arr) => {
      const out = [];
      for (let i = 0; i < arr.length; i += cols) out.push(arr.slice(i, i + cols));
      return out;
    };
    return { lowerRows: toRows(lower), upperRows: toRows(upper), colsPerRow: cols };
  }, [seats, isSleeper, mode]);

  if (!open) return null;

  const activeRows = deck === 'upper' && upperRows.length ? upperRows : lowerRows;
  const splitAt = colsPerRow === 3 ? 1 : colsPerRow === 4 ? 2 : 3;

  return createPortal(
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(7, 24, 32, 0.72)',
          backdropFilter: 'blur(5px)',
          zIndex: 99950,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 14,
        }}
      >
        <motion.div
          initial={{ scale: 0.94, opacity: 0, y: 14 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.96, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="ui-card"
          style={{
            width: 'min(100%, 520px)',
            maxHeight: '90dvh',
            overflowY: 'auto',
            padding: 20,
            background: 'var(--kt-surface)',
          }}
        >
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 14 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>
                {mode === 'bus' ? 'Select Your Bus Seat' : mode === 'train' ? 'Select Coach Berth' : 'Select Cabin Seat'}
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: 'var(--kt-muted)' }}>
                Click any available icon on the layout below
              </p>
            </div>
            <button type="button" onClick={onClose} className="ui-btn-secondary" style={{ padding: '6px 10px', borderRadius: 10 }} aria-label="Close seat map">
              <X size={16} />
            </button>
          </div>

          {/* Color Legend */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 12,
              padding: '9px 12px',
              borderRadius: 12,
              background: 'var(--kt-soft-surface)',
              marginBottom: 14,
              fontSize: '0.76rem',
              fontWeight: 700,
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 14, height: 14, borderRadius: 4, background: '#fff', border: '1.8px solid #64748b', display: 'inline-block' }} />
              Available
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 14, height: 14, borderRadius: 4, background: '#10b981', border: '1.8px solid #047857', display: 'inline-block' }} />
              Selected
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 14, height: 14, borderRadius: 4, background: '#cbd5e1', border: '1.8px solid #94a3b8', display: 'inline-block' }} />
              Booked
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 14, height: 14, borderRadius: 4, background: '#fdf2f8', border: '1.8px solid #db2777', display: 'inline-block' }} />
              Ladies / Window
            </span>
          </div>

          {/* Lower / Upper Deck Tabs */}
          {upperRows.length > 0 && (
            <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
              {[
                { id: 'lower', label: 'Lower Deck' },
                { id: 'upper', label: 'Upper Deck' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setDeck(t.id)}
                  className={deck === t.id ? 'ui-btn-primary' : 'ui-btn-secondary'}
                  style={{ flex: 1, padding: '8px 12px', fontSize: '0.84rem' }}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}

          {/* Vehicle Chassis / Deck Layout */}
          <div
            style={{
              border: '2px solid var(--kt-line)',
              borderRadius: 18,
              padding: '14px 16px',
              background: 'var(--kt-cream)',
            }}
          >
            {/* Front Cabin / Steering Wheel (Lower Deck) */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingBottom: 10,
                marginBottom: 12,
                borderBottom: '1.5px dashed var(--kt-line)',
                color: 'var(--kt-muted)',
                fontSize: '0.75rem',
                fontWeight: 700,
              }}
            >
              <span>{mode === 'flight' ? 'FRONT CABIN / COCKPIT' : mode === 'train' ? 'COACH ENTRY' : deck === 'upper' ? 'UPPER DECK FRONT' : 'ENTRY DOOR'}</span>
              {(mode === 'bus' && deck === 'lower') && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--kt-ink)' }}>
                  <SteeringWheelIcon />
                </span>
              )}
            </div>

            {/* Seat Rows */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {activeRows.map((row, rIdx) => {
                const leftSeats = row.slice(0, splitAt);
                const rightSeats = row.slice(splitAt);
                return (
                  <div key={rIdx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14 }}>
                    <div style={{ display: 'flex', gap: 8 }}>
                      {leftSeats.map((s, sIdx) => {
                        const isSelected = chosenList.includes(s.seat_number);
                        const status = !s.available ? 'booked' : isSelected ? 'selected' : 'available';
                        const isLadies = s.available && (rIdx === 0 && sIdx === 0);
                        return (
                          <button
                            key={s.seat_number}
                            type="button"
                            disabled={!s.available}
                            onClick={() => handleSeatClick(s.seat_number)}
                            title={s.available ? `${s.seat_class || 'Seat'} · Click to select` : 'Already booked'}
                            aria-label={`Seat ${s.seat_number} ${status}`}
                            style={{
                              border: 0,
                              background: 'transparent',
                              padding: 2,
                              cursor: s.available ? 'pointer' : 'not-allowed',
                              opacity: s.available ? 1 : 0.6,
                              transform: isSelected ? 'scale(1.08)' : 'scale(1)',
                              transition: 'transform 140ms ease',
                            }}
                          >
                            {isSleeper ? <SleeperIcon status={status} isLadies={isLadies} /> : <SeaterIcon status={status} isLadies={isLadies} />}
                          </button>
                        );
                      })}
                    </div>

                    {/* Aisle */}
                    <div style={{ width: 22 }} />

                    <div style={{ display: 'flex', gap: 8 }}>
                      {rightSeats.map((s, sIdx) => {
                        const isSelected = chosenList.includes(s.seat_number);
                        const status = !s.available ? 'booked' : isSelected ? 'selected' : 'available';
                        const isLadies = s.available && (rIdx === 1 && sIdx === rightSeats.length - 1);
                        return (
                          <button
                            key={s.seat_number}
                            type="button"
                            disabled={!s.available}
                            onClick={() => handleSeatClick(s.seat_number)}
                            title={s.available ? `${s.seat_class || 'Seat'} · Click to select` : 'Already booked'}
                            aria-label={`Seat ${s.seat_number} ${status}`}
                            style={{
                              border: 0,
                              background: 'transparent',
                              padding: 2,
                              cursor: s.available ? 'pointer' : 'not-allowed',
                              opacity: s.available ? 1 : 0.6,
                              transform: isSelected ? 'scale(1.08)' : 'scale(1)',
                              transition: 'transform 140ms ease',
                            }}
                          >
                            {isSleeper ? <SleeperIcon status={status} isLadies={isLadies} /> : <SeaterIcon status={status} isLadies={isLadies} />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Footer Selection Bar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginTop: 16 }}>
            <div style={{ fontSize: '0.88rem', fontWeight: 700 }}>
              {chosenList.length > 0 ? (
                <span style={{ color: '#059669' }}>
                  {chosenList.length} of {maxSeats} seat{maxSeats > 1 ? 's' : ''} selected
                </span>
              ) : (
                <span style={{ color: 'var(--kt-muted)' }}>
                  Tap up to {maxSeats} seat icon{maxSeats > 1 ? 's' : ''}
                </span>
              )}
            </div>
            <button type="button" onClick={onClose} className="ui-btn-primary" style={{ padding: '10px 18px', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Check size={15} />
              <span>Confirm {maxSeats > 1 ? 'Seats' : 'Seat'}</span>
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body
  );
}
