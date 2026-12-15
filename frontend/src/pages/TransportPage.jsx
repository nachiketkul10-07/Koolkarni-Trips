import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Bus, Train, Plane, Star, Clock, Users, Eye, ArrowRight, Sparkles, Navigation } from 'lucide-react';
import PlaceAutocomplete from '../components/PlaceAutocomplete';
import { EmptySearchIllustration } from '../components/TravelIllustrations';
import VisualSeatMap from '../components/VisualSeatMap';
import TravelCardShell from '../components/TravelCardShell';

const BUS_EXTERIORS = [
  '/images/bus1.jpeg', '/images/bus2.jpeg', '/images/bus3.jpeg', '/images/bus5.jpeg',
  '/images/bus8.jpeg', '/images/bus11.jpeg', '/images/bus13.jpeg', '/images/bus15.jpeg',
  '/images/bus17.jpeg', '/images/bus18.jpeg', '/images/bus19.jpeg', '/images/bus20.jpeg',
  '/images/bus21.jpeg', '/images/bus22.jpeg', '/images/bus4.jpeg', '/images/bus6.jpeg',
  '/images/bus7.jpeg', '/images/bus9.jpeg', '/images/bus10.jpeg', '/images/bus12.jpeg',
  '/images/bus14.jpeg', '/images/bus16.jpeg',
];

const BUS_INTERIORS = [
  '/images/bus6.jpeg', '/images/bus12.jpeg', '/images/bus4.jpeg', '/images/bus7.jpeg',
  '/images/bus9.jpeg', '/images/bus10.jpeg', '/images/bus14.jpeg', '/images/bus16.jpeg',
];

const TRAIN_EXTERIORS = [
  '/images/train1.jpeg', '/images/train2.jpeg', '/images/train3.jpeg', '/images/train4.jpeg',
  '/images/train5.jpeg', '/images/train6.jpeg', '/images/train7.jpeg', '/images/train8.jpeg',
  '/images/train9.jpeg', '/images/train10.jpeg', '/images/train11.jpeg', '/images/train12.jpeg',
  '/images/train.webp', '/images/train.jpeg', '/images/train.jpg', '/images/train.png',
];

const TRAIN_INTERIORS = [
  '/images/train_in1.jpeg', '/images/train_in2.jpeg', '/images/train_in3.jpeg', '/images/train_in4.jpeg',
  '/images/train_in5.jpeg', '/images/train_in6.jpeg', '/images/train_in7.jpeg', '/images/train_in8.jpeg',
];

const FLIGHT_EXTERIORS = [
  '/images/flight1.jpeg', '/images/flight2.jpeg', '/images/flight3.jpeg', '/images/flight4.jpeg',
  '/images/flight5.jpeg', '/images/flight6.jpeg', '/images/flight7.jpeg', '/images/flight8.jpeg',
  '/images/flight9.jpeg', '/images/flight10.jpeg', '/images/flight11.jpeg', '/images/flight12.jpeg',
  '/images/flight.webp',
];

const FLIGHT_INTERIORS = [
  '/images/flight_in1.jpeg', '/images/flight_in2.jpeg', '/images/flight_in3.jpeg', '/images/flight_in4.jpeg',
  '/images/flight_in5.jpeg', '/images/flight_in6.jpeg', '/images/flight_in7.jpeg', '/images/flight_in8.jpeg',
];

function TripCard({ trip, index }) {
  const navigate = useNavigate();
  const [showInside, setShowInside] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [cycleIdx, setCycleIdx] = useState(0);
  const [manualPinned, setManualPinned] = useState(false);
  const [seats, setSeats] = useState([]);
  const [seatMapOpen, setSeatMapOpen] = useState(false);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [passengerCount, setPassengerCount] = useState(1);
  const [passengerName, setPassengerName] = useState('');
  const [nameError, setNameError] = useState('');

  useEffect(() => {
    let mounted = true;
    if (trip.bookable && ['operator', 'internal'].includes(trip.dataSource)) {
      fetch(`/api/v1/trips/${encodeURIComponent(trip.id)}/seats`)
        .then((r) => (r.ok ? r.json() : { seats: [] }))
        .then((d) => {
          if (mounted) setSeats(d.seats || []);
        })
        .catch(() => {});
    }
    return () => { mounted = false; };
  }, [trip.id, trip.bookable, trip.dataSource]);

  const gallery = trip._gallery || [BUS_EXTERIORS[0], BUS_INTERIORS[0]];
  const reducedMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

  useEffect(() => {
    if (reducedMotion || manualPinned || showInside || gallery.length < 2) return;
    const ms = hovered ? 1600 : 4400 + (index % 5) * 900;
    const id = setInterval(() => {
      setCycleIdx((c) => (c + 1) % gallery.length);
    }, ms);
    return () => clearInterval(id);
  }, [hovered, manualPinned, showInside, gallery.length, index, reducedMotion]);

  const insideUrl = trip._insideImg || gallery[1] || gallery[0];
  const imgSrc = showInside ? insideUrl : gallery[cycleIdx % gallery.length];
  const isInsideNow = showInside || imgSrc === insideUrl || /_in\d/.test(imgSrc);
  const displayName = trip._uniqueName || trip.service_name;

  const ratingScore = (4.5 + ((Math.abs(Number(trip.id) * 7) % 5) * 0.1)).toFixed(1);
  const ratingCount = 420 + (Math.abs(Number(trip.id) * 31) % 1200);

  const depTime = trip.departure_at ? new Date(trip.departure_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—';
  const arrTime = trip.arrival_at ? new Date(trip.arrival_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—';
  const durationHrs = trip.departure_at && trip.arrival_at
    ? ((Date.parse(trip.arrival_at) - Date.parse(trip.departure_at)) / 3600000).toFixed(1)
    : null;

  let amenities = [];
  if (trip.amenities) {
    if (Array.isArray(trip.amenities)) amenities = trip.amenities;
    else if (typeof trip.amenities === 'string') {
      try { amenities = JSON.parse(trip.amenities); } catch {}
    }
  }

  const handleBook = () => {
    if (!passengerName.trim()) {
      setNameError('Enter lead passenger name');
      return;
    }
    setNameError('');
    const p = new URLSearchParams({
      type: trip.mode,
      tripId: String(trip.id),
      passengers: String(passengerCount),
      firstPassenger: passengerName.trim(),
    });
    if (selectedSeats.length) p.set('seats', selectedSeats.join(','));
    navigate(`/checkout?${p.toString()}`);
  };

  const ModeIcon = trip.mode === 'flight' ? Plane : trip.mode === 'train' ? Train : Bus;

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.04, 0.25) }}
    >
      <TravelCardShell
        onHoverChange={setHovered}
        className="kt-trip-card"
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(220px, 275px) minmax(0, 1fr)',
          gap: 20,
          padding: 18,
          marginBottom: 16,
        }}
      >
        {/* Dynamic Image & Interior/Exterior Switcher */}
        <div style={{ position: 'relative', borderRadius: 14, overflow: 'hidden', minHeight: 195, maxHeight: 228, background: 'var(--kt-soft-surface)' }}>
          <AnimatePresence mode="wait">
            <motion.img
              key={imgSrc}
              src={imgSrc}
              alt={displayName}
              loading="lazy"
              className="kt-img-zoom"
              initial={{ opacity: 0.35, scale: 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0.25 }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              style={{ width: '100%', height: '100%', minHeight: 195, maxHeight: 228, objectFit: 'cover', display: 'block' }}
            />
          </AnimatePresence>

          <span
            style={{
              position: 'absolute',
              top: 10,
              left: 10,
              background: isInsideNow ? 'rgba(16, 185, 129, 0.92)' : 'rgba(7, 24, 32, 0.78)',
              color: '#fff',
              padding: '3px 9px',
              borderRadius: 999,
              fontSize: '0.68rem',
              fontWeight: 700,
              letterSpacing: '0.03em',
            }}
          >
            {isInsideNow ? 'Cabin Interior' : 'Exterior Fleet'}
          </span>

          <div
            style={{
              position: 'absolute',
              bottom: 10,
              left: 10,
              background: 'rgba(7, 24, 32, 0.86)',
              color: '#ffd58f',
              padding: '4px 9px',
              borderRadius: 8,
              fontSize: '0.78rem',
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <Star size={13} fill="#ffd58f" color="#ffd58f" />
            <span>{ratingScore}</span>
            <span style={{ color: '#e2e8f0', fontWeight: 500 }}>({ratingCount})</span>
          </div>

          <button
            type="button"
            onClick={() => setShowInside((v) => !v)}
            style={{
              position: 'absolute',
              top: 10,
              right: 10,
              background: showInside ? '#10b981' : 'rgba(255,255,255,0.92)',
              color: showInside ? '#ffffff' : '#071820',
              border: 0,
              padding: '5px 10px',
              borderRadius: 8,
              fontSize: '0.74rem',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
            }}
          >
            <Eye size={13} />
            <span>{showInside ? 'Inside View ✓' : 'See Inside'}</span>
          </button>

          {gallery.length > 1 && (
            <div style={{ position: 'absolute', bottom: 11, right: 10, display: 'flex', gap: 5, background: 'rgba(7,24,32,0.72)', padding: '4px 7px', borderRadius: 999 }}>
              {gallery.map((gUrl, gi) => (
                <button
                  key={gUrl + gi}
                  type="button"
                  aria-label={`View photo ${gi + 1}`}
                  onClick={() => { setShowInside(false); setManualPinned(true); setCycleIdx(gi); }}
                  style={{
                    width: !showInside && (cycleIdx % gallery.length) === gi ? 14 : 6,
                    height: 6,
                    borderRadius: 999,
                    border: 0,
                    padding: 0,
                    cursor: 'pointer',
                    background: !showInside && (cycleIdx % gallery.length) === gi ? '#fbbf24' : 'rgba(255,255,255,0.5)',
                    transition: 'width 0.2s ease, background 0.2s ease',
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Content */}
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <span className="kt-pill" style={{ fontSize: '0.7rem', padding: '4px 10px' }}>
                  {trip.internal_category || trip.fare_class || trip.mode.toUpperCase()}
                </span>
                <h3 style={{ margin: '8px 0 4px', fontSize: '1.16rem', fontWeight: 800 }}>{displayName}</h3>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '1.45rem', fontWeight: 800, color: 'var(--kt-ocean)' }}>
                  ₹{Number(trip.fare || 0).toLocaleString('en-IN')}
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--kt-muted)', fontWeight: 600 }}>
                  {trip.seats_available} seats available
                </div>
              </div>
            </div>

            {/* Animated Travel Route Track */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8, padding: '8px 12px', borderRadius: 12, background: 'var(--kt-soft-surface)' }}>
              <span style={{ fontWeight: 800, fontSize: '0.84rem' }}>{trip.originAirportCode || trip.source}</span>
              <div className="kt-route-track" aria-hidden="true">
                <div className="kt-route-line" />
                <span className="kt-route-vehicle">
                  <ModeIcon size={13} />
                </span>
              </div>
              <span style={{ fontWeight: 800, fontSize: '0.84rem' }}>{trip.destinationAirportCode || trip.destination}</span>
              {durationHrs && (
                <span style={{ fontSize: '0.76rem', color: 'var(--kt-muted)', fontWeight: 700, whiteSpace: 'nowrap' }}>
                  · {durationHrs}h
                </span>
              )}
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, fontSize: '0.86rem', color: 'var(--kt-muted)', marginTop: 8 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Clock size={14} /> {depTime} → {arrTime}
              </span>
            </div>

            {amenities.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                {amenities.map((a) => (
                  <span
                    key={a}
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      padding: '3px 9px',
                      borderRadius: 999,
                      background: 'var(--kt-soft-surface)',
                      border: '1px solid var(--kt-line)',
                    }}
                  >
                    {a}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Booking Controls */}
          {trip.bookable && ['operator', 'internal'].includes(trip.dataSource) && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
                gap: 10,
                paddingTop: 12,
                borderTop: '1px dashed var(--kt-line)',
                alignItems: 'center',
              }}
            >
              <select
                className="ui-select"
                value={passengerCount}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  setPassengerCount(n);
                  setSelectedSeats((prev) => prev.slice(0, n));
                }}
                aria-label="Passenger count"
              >
                {[1, 2, 3, 4, 5].filter((n) => n <= (trip.seats_available || 5)).map((n) => (
                  <option key={n} value={n}>{n} Passenger{n > 1 ? 's' : ''}</option>
                ))}
              </select>

              <div>
                <input
                  type="text"
                  className="ui-input"
                  placeholder="Lead passenger name"
                  value={passengerName}
                  onChange={(e) => { setPassengerName(e.target.value); setNameError(''); }}
                />
                {nameError && <small style={{ color: 'var(--kt-danger)', fontWeight: 700 }}>{nameError}</small>}
              </div>

              <button
                type="button"
                onClick={() => setSeatMapOpen(true)}
                className="ui-btn-secondary"
                style={{
                  padding: '10px 14px',
                  borderRadius: 12,
                  fontSize: '0.86rem',
                  fontWeight: 700,
                  borderColor: selectedSeats.length ? '#10b981' : undefined,
                  color: selectedSeats.length ? '#059669' : undefined,
                }}
              >
                {selectedSeats.length
                  ? `Seats (${selectedSeats.length}/${passengerCount}) ✓`
                  : `Select Seats (${passengerCount})`}
              </button>

              <VisualSeatMap
                open={seatMapOpen}
                onClose={() => setSeatMapOpen(false)}
                mode={trip.mode}
                serviceName={displayName}
                seats={seats}
                selectedSeats={selectedSeats}
                maxSeats={passengerCount}
                onChangeSeats={setSelectedSeats}
              />

              <button type="button" onClick={handleBook} className="ui-btn-primary" style={{ padding: '11px 16px' }}>
                <span>Book Seat</span>
                <ArrowRight size={16} />
              </button>
            </div>
          )}
        </div>
      </TravelCardShell>
      <style>{`
        @media (max-width: 720px) {
          .kt-trip-card {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </motion.div>
  );
}

export default function TransportPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const defaultDate = new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10);

  const [mode, setMode] = useState(searchParams.get('mode') || 'bus');
  const [from, setFrom] = useState(searchParams.get('from') || 'Pune, Maharashtra, India');
  const [to, setTo] = useState(searchParams.get('to') || 'Mumbai, Maharashtra, India');
  const [date, setDate] = useState(searchParams.get('date') || defaultDate);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [trips, setTrips] = useState([]);
  const [estimates, setEstimates] = useState([]);
  const [searched, setSearched] = useState(false);

  const fetchTrips = async (m, f, t, d) => {
    if (!f.trim() || !t.trim()) return;
    setLoading(true);
    setError('');
    setSearched(true);
    try {
      const q = new URLSearchParams({ mode: m, from: f.trim(), to: t.trim(), date: d });
      const res = await fetch(`/api/v1/trips?${q.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not load journeys.');
        setTrips([]);
      } else {
        setTrips(data.trips || []);
        setEstimates(data.routeEstimates || []);
      }
    } catch {
      setError('Network error while searching routes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const qMode = searchParams.get('mode');
    const qFrom = searchParams.get('from');
    const qTo = searchParams.get('to');
    const qDate = searchParams.get('date') || defaultDate;
    if (qMode) setMode(qMode);
    if (qFrom) setFrom(qFrom);
    if (qTo) setTo(qTo);
    if (qDate) setDate(qDate);
    if (qFrom && qTo) {
      fetchTrips(qMode || 'bus', qFrom, qTo, qDate);
    }
  }, [searchParams]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSearchParams({ mode, from, to, date });
  };

  const enrichedTrips = useMemo(() => {
    const usedNames = new Set();
    const usedPrimaryImgs = new Set();
    return trips.map((trip, idx) => {
      const extPool = trip.mode === 'train' ? TRAIN_EXTERIORS : trip.mode === 'flight' ? FLIGHT_EXTERIORS : BUS_EXTERIORS;
      const intPool = trip.mode === 'train' ? TRAIN_INTERIORS : trip.mode === 'flight' ? FLIGHT_INTERIORS : BUS_INTERIORS;
      const baseSeed = Math.abs(Number(trip.id) || 0) + idx * 3;

      let primaryExt = extPool[baseSeed % extPool.length];
      for (let k = 0; k < extPool.length; k++) {
        const candidate = extPool[(baseSeed + k) % extPool.length];
        if (!usedPrimaryImgs.has(candidate)) {
          primaryExt = candidate;
          break;
        }
      }
      if (usedPrimaryImgs.has(primaryExt)) {
        for (const candidate of intPool) {
          if (!usedPrimaryImgs.has(candidate)) {
            primaryExt = candidate;
            break;
          }
        }
      }
      usedPrimaryImgs.add(primaryExt);

      const insideImg = intPool[(baseSeed + idx) % intPool.length];
      const altExt = extPool.find((u) => u !== primaryExt && u !== insideImg) || extPool[(baseSeed + 5) % extPool.length];
      const gallery = [primaryExt, insideImg, altExt].filter((u, i, arr) => u && arr.indexOf(u) === i);

      let uniqueName = String(trip.service_name || `${trip.mode} #${trip.id}`).trim();
      if (usedNames.has(uniqueName.toLowerCase())) {
        const depLabel = trip.departure_at
          ? new Date(trip.departure_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false })
          : `#${idx + 1}`;
        uniqueName = `${uniqueName} · ${depLabel}`;
      }
      if (usedNames.has(uniqueName.toLowerCase())) {
        uniqueName = `${uniqueName} (#${trip.id})`;
      }
      usedNames.add(uniqueName.toLowerCase());

      return { ...trip, _uniqueName: uniqueName, _insideImg: insideImg, _gallery: gallery };
    });
  }, [trips]);

  const modeTrips = enrichedTrips.filter((t) => t.mode === mode);
  const otherTrips = enrichedTrips.filter((t) => t.mode !== mode);

  return (
    <div className="kt-container" style={{ paddingTop: 28, paddingBottom: 60 }}>
      {/* Hero Banner */}
      <div
        style={{
          background: 'linear-gradient(135deg, #071820 0%, #154552 100%)',
          color: '#faf7f0',
          padding: '28px 30px',
          borderRadius: 24,
          marginBottom: 24,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <div>
          <span className="kt-pill" style={{ background: 'rgba(248,176,72,0.2)', color: '#ffd58f' }}>
            <Sparkles size={13} /> All City Pairs Available
          </span>
          <h1 style={{ margin: '8px 0 4px', fontSize: 'clamp(1.7rem, 3.2vw, 2.4rem)', fontWeight: 800 }}>
            Search Buses, Trains & Flights
          </h1>
          <p style={{ margin: 0, color: '#cbd5e1', fontSize: '0.94rem' }}>
            Inspect coach exteriors & cabin interiors, compare fares, and lock your seat atomically.
          </p>
        </div>
      </div>

      {/* Mode Tiles + Search Form */}
      <div className="ui-card" style={{ padding: 22, marginBottom: 28 }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 18 }}>
          {[
            { id: 'bus', label: 'Bus & Luxury Coach', icon: Bus },
            { id: 'train', label: 'Express Train', icon: Train },
            { id: 'flight', label: 'Domestic Flight', icon: Plane },
          ].map((m) => {
            const Icon = m.icon;
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setMode(m.id);
                  if (searched) setSearchParams({ mode: m.id, from, to, date });
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '10px 18px',
                  borderRadius: 12,
                  border: active ? '0' : '1px solid var(--kt-line)',
                  background: active ? 'linear-gradient(135deg, #f8b048, #f59e0b)' : 'var(--kt-soft-surface)',
                  color: active ? '#071820' : 'var(--kt-ink)',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                <Icon size={17} />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>

        <form
          onSubmit={handleSubmit}
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 14, alignItems: 'end' }}
        >
          <div>
            <label style={lblStyle}>Origin City</label>
            <PlaceAutocomplete value={from} onChange={setFrom} required />
          </div>
          <div>
            <label style={lblStyle}>Destination City</label>
            <PlaceAutocomplete value={to} onChange={setTo} required />
          </div>
          <div>
            <label style={lblStyle}>Travel Date</label>
            <input
              type="date"
              className="ui-input"
              value={date}
              min={new Date().toISOString().slice(0, 10)}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="ui-btn-primary" style={{ height: 46 }}>
            Search Journeys
          </button>
        </form>
      </div>

      {/* Results Area */}
      {loading && (
        <div style={{ display: 'grid', gap: 16 }}>
          {[1, 2, 3].map((i) => (
            <div key={i} className="ui-skeleton" style={{ height: 180 }} />
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="ui-card" style={{ padding: 20, borderColor: 'var(--kt-danger)', color: 'var(--kt-danger)', fontWeight: 700 }}>
          {error}
        </div>
      )}

      {!loading && !error && !searched && (
        <div className="ui-card" style={{ padding: 40, textAlign: 'center' }}>
          <EmptySearchIllustration />
          <h3 style={{ margin: '12px 0 6px' }}>Ready to explore routes across India</h3>
          <p style={{ color: 'var(--kt-muted)', margin: 0 }}>
            Enter any origin and destination city above and click <strong>Search Journeys</strong>.
          </p>
        </div>
      )}

      {!loading && !error && searched && (
        <>
          <h2 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: 14 }}>
            {mode.toUpperCase()} Departures ({modeTrips.length} found)
          </h2>
          {modeTrips.length > 0 ? (
            modeTrips.map((trip, i) => <TripCard key={trip.id} trip={trip} index={i} />)
          ) : (
            <p style={{ color: 'var(--kt-muted)' }}>No departures found for this mode on the selected date.</p>
          )}

          {otherTrips.length > 0 && (
            <div style={{ marginTop: 32 }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: 14 }}>
                Other Modes on This Route ({otherTrips.length})
              </h2>
              {otherTrips.map((trip, i) => <TripCard key={trip.id} trip={trip} index={i} />)}
            </div>
          )}

          {estimates.length > 0 && (
            <aside className="ui-card" style={{ padding: 18, marginTop: 28, background: 'var(--kt-notice-bg)', color: 'var(--kt-notice-ink)' }}>
              <strong style={{ display: 'block', marginBottom: 6 }}>Route Planning Distance & Time Estimates</strong>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, fontSize: '0.88rem' }}>
                {estimates.map((e) => (
                  <span key={e.mode}>
                    <strong>{e.mode.toUpperCase()}:</strong> {e.airportRoute || `${Number(e.estimatedDistanceKm).toLocaleString()} km`} · ~{e.estimatedHours} hrs
                  </span>
                ))}
              </div>
            </aside>
          )}
        </>
      )}
    </div>
  );
}

const lblStyle = {
  display: 'block',
  fontSize: '0.76rem',
  fontWeight: 700,
  textTransform: 'uppercase',
  color: 'var(--kt-muted)',
  marginBottom: 6,
};
