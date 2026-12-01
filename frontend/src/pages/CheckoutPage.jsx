import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { ShieldCheck, ArrowRight, Users, Calendar } from 'lucide-react';
import { useApp } from '../context/AppContext';
import VisualSeatMap from '../components/VisualSeatMap';

export default function CheckoutPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, authLoading } = useApp();

  const type = searchParams.get('type') || 'bus';
  const tripId = searchParams.get('tripId');
  const hotelId = searchParams.get('hotelId');
  const roomTypeIdParam = searchParams.get('roomTypeId');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Transport state
  const [trip, setTrip] = useState(null);
  const [availableSeats, setAvailableSeats] = useState([]);
  const [passengers, setPassengers] = useState([]);
  const [seatPickerIdx, setSeatPickerIdx] = useState(null);

  // Hotel state
  const [hotel, setHotel] = useState(null);
  const [roomTypes, setRoomTypes] = useState([]);
  const [selectedRoomTypeId, setSelectedRoomTypeId] = useState(roomTypeIdParam || '');
  const [checkIn, setCheckIn] = useState(searchParams.get('checkIn') || new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10));
  const [checkOut, setCheckOut] = useState(searchParams.get('checkOut') || new Date(Date.now() + 86400000 * 4).toISOString().slice(0, 10));
  const [rooms, setRooms] = useState(Number(searchParams.get('rooms') || 1));
  const [guests, setGuests] = useState(Number(searchParams.get('guests') || 2));
  const [guestNames, setGuestNames] = useState(['']);

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        if (['bus', 'train', 'flight'].includes(type)) {
          if (!tripId) throw new Error('No journey was selected.');
          const [tRes, sRes] = await Promise.all([
            fetch(`/api/v1/trips/${encodeURIComponent(tripId)}`),
            fetch(`/api/v1/trips/${encodeURIComponent(tripId)}/seats`),
          ]);
          const tData = await tRes.json();
          const sData = await sRes.json();
          if (!tRes.ok) throw new Error(tData.error || 'Trip not found');
          if (!mounted) return;
          setTrip(tData.trip);
          setAvailableSeats(sData.seats || []);

          const count = Math.max(1, Math.min(5, Number(searchParams.get('passengers') || 1)));
          const firstName = searchParams.get('firstPassenger') || '';
          const initialSeats = (searchParams.get('seats') || searchParams.get('seat') || '').split(',').map((s) => s.trim()).filter(Boolean);
          const arr = Array.from({ length: count }, (_, idx) => ({
            name: idx === 0 ? firstName : '',
            seat: initialSeats[idx] || '',
          }));
          setPassengers(arr);
        } else if (type === 'hotel') {
          if (!hotelId) throw new Error('No hotel was selected.');
          const hRes = await fetch(`/api/v1/hotels/${encodeURIComponent(hotelId)}`);
          const hData = await hRes.json();
          if (!hRes.ok) throw new Error(hData.error || 'Hotel not found');
          if (!mounted) return;
          setHotel(hData.hotel);
          const loadedRooms = hData.roomTypes || hData.hotel?.rooms || [];
          setRoomTypes(loadedRooms);
          if ((!roomTypeIdParam || !loadedRooms.some((r) => String(r.id) === String(roomTypeIdParam))) && loadedRooms.length) {
            setSelectedRoomTypeId(String(loadedRooms[0].id));
          }
          const gCount = Math.max(1, Number(searchParams.get('guests') || 2));
          setGuestNames(Array.from({ length: Math.min(gCount, 6) }, () => ''));
        }
      } catch (err) {
        if (mounted) setError(err.message || 'Could not load checkout details.');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, [type, tripId, hotelId]);

  const activeRoom = roomTypes.find((r) => String(r.id) === String(selectedRoomTypeId)) || roomTypes[0];
  const nights = Math.max(1, Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / 86400000) || 1);

  const subtotal = type === 'hotel'
    ? Number(activeRoom?.nightly_rate || 0) * nights * rooms
    : Number(trip?.fare || 0) * passengers.length;
  const tax = Number((subtotal * 0.05).toFixed(2));
  const total = Number((subtotal + tax).toFixed(2));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const idempKey = `kt-${type}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      let bodyPayload;
      if (type === 'hotel') {
        const cleanedGuests = guestNames.map((n) => n.trim()).filter(Boolean);
        bodyPayload = {
          type: 'hotel',
          roomTypeId: Number(selectedRoomTypeId || activeRoom?.id),
          checkIn,
          checkOut,
          rooms: Number(rooms),
          guests: Number(guests),
          guestNames: cleanedGuests.length ? cleanedGuests : [user.fullName || user.username],
        };
      } else {
        bodyPayload = {
          type: trip.mode,
          tripId: Number(trip.id),
          passengers: passengers.map((p) => ({
            name: p.name.trim(),
            seat: p.seat || undefined,
          })),
        };
      }

      const res = await fetch('/api/v1/bookings', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': idempKey,
        },
        body: JSON.stringify(bodyPayload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create reservation.');
      navigate(`/payment?id=${encodeURIComponent(data.booking.id)}`);
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  if (loading || authLoading) {
    return (
      <div className="kt-container" style={{ paddingTop: 40 }}>
        <div className="ui-skeleton" style={{ height: 340 }} />
      </div>
    );
  }

  return (
    <div className="kt-container" style={{ paddingTop: 30, paddingBottom: 70 }}>
      <span className="kt-pill">Review & Lock Inventory</span>
      <h1 style={{ margin: '8px 0 6px', fontSize: 'clamp(1.7rem, 3vw, 2.3rem)', fontWeight: 800 }}>
        Booking Checkout
      </h1>
      <p style={{ color: 'var(--kt-muted)', marginBottom: 24 }}>
        Verify your itinerary and traveler details before locking your reservation with an atomic database transaction.
      </p>

      {!user && (
        <div className="ui-card" style={{ padding: 18, marginBottom: 20, background: 'var(--kt-notice-bg)', color: 'var(--kt-notice-ink)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <strong>Sign in required to complete this booking.</strong>
          <button
            type="button"
            className="ui-btn-primary"
            style={{ padding: '8px 16px' }}
            onClick={() => navigate(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`)}
          >
            Sign in to Continue
          </button>
        </div>
      )}

      {error && (
        <div className="ui-card" style={{ padding: 16, marginBottom: 20, borderColor: 'var(--kt-danger)', color: 'var(--kt-danger)', fontWeight: 700 }}>
          {error}
        </div>
      )}

      {(trip || hotel) && (
        <div className="kt-checkout-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.45fr) minmax(280px, 0.85fr)', gap: 24, alignItems: 'start' }}>
          {/* Left Form */}
          <form onSubmit={handleSubmit} className="ui-card" style={{ padding: 26, display: 'grid', gap: 20, minWidth: 0, width: '100%', overflow: 'hidden' }}>
            {trip && (
              <div>
                <h2 style={{ margin: '0 0 6px', fontSize: '1.25rem' }}>{trip.service_name}</h2>
                <p style={{ margin: 0, color: 'var(--kt-muted)', fontSize: '0.92rem' }}>
                  {trip.source} → {trip.destination} · {new Date(trip.departure_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                </p>

                <div style={{ display: 'grid', gap: 12, marginTop: 18 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <h3 style={{ margin: 0, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Users size={16} /> Passenger & Seat Assignment
                    </h3>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <select
                        className="ui-select"
                        aria-label="Number of passengers"
                        value={passengers.length}
                        onChange={(e) => {
                          const n = Number(e.target.value);
                          setPassengers((prev) =>
                            Array.from({ length: n }, (_, i) => prev[i] || { name: '', seat: '' })
                          );
                        }}
                        style={{ padding: '7px 10px', fontSize: '0.84rem' }}
                      >
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>{n} Passenger{n > 1 ? 's' : ''}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => setSeatPickerIdx(0)}
                        className="ui-btn-secondary"
                        style={{
                          padding: '8px 12px',
                          borderRadius: 10,
                          fontSize: '0.84rem',
                          fontWeight: 700,
                          borderColor: passengers.every((x) => x.seat) ? '#10b981' : undefined,
                          color: passengers.every((x) => x.seat) ? '#059669' : undefined,
                        }}
                      >
                        {`Select Seats (${passengers.filter((x) => x.seat).length}/${passengers.length})`}
                      </button>
                    </div>
                  </div>
                  {passengers.map((p, idx) => (
                    <div
                      key={idx}
                      className="kt-passenger-row"
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 160px',
                        gap: 12,
                        padding: 14,
                        borderRadius: 14,
                        background: 'var(--kt-soft-surface)',
                      }}
                    >
                      <input
                        type="text"
                        className="ui-input"
                        placeholder={`Passenger ${idx + 1} Full Name`}
                        value={p.name}
                        onChange={(e) => {
                          const copy = [...passengers];
                          copy[idx].name = e.target.value;
                          setPassengers(copy);
                        }}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setSeatPickerIdx(idx)}
                        className="ui-btn-secondary"
                        style={{
                          padding: '10px 12px',
                          borderRadius: 12,
                          fontSize: '0.86rem',
                          fontWeight: 700,
                          borderColor: p.seat ? '#10b981' : undefined,
                          color: p.seat ? '#059669' : undefined,
                        }}
                      >
                        {p.seat ? 'Seat Locked ✓' : `Pick Seat #${idx + 1}`}
                      </button>
                    </div>
                  ))}
                  <VisualSeatMap
                    open={seatPickerIdx !== null}
                    onClose={() => setSeatPickerIdx(null)}
                    mode={trip.mode}
                    serviceName={trip.service_name}
                    seats={availableSeats}
                    selectedSeats={passengers.map((x) => x.seat).filter(Boolean)}
                    maxSeats={passengers.length}
                    onChangeSeats={(chosen) => {
                      setPassengers((prev) =>
                        prev.map((item, i) => ({ ...item, seat: chosen[i] || '' }))
                      );
                    }}
                  />
                </div>
              </div>
            )}

            {hotel && (
              <div style={{ minWidth: 0 }}>
                <h2 style={{ margin: '0 0 6px', fontSize: '1.25rem' }}>{hotel.name}</h2>
                <p style={{ margin: 0, color: 'var(--kt-muted)', fontSize: '0.92rem' }}>
                  {hotel.address || hotel.city}
                </p>

                {hotel.images?.length > 0 && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(115px, 1fr))', gap: 10, marginTop: 14 }}>
                    {hotel.images.slice(0, 4).map((im, i) => (
                      <div key={im.url + i} style={{ position: 'relative', height: 98, borderRadius: 12, overflow: 'hidden', border: '1px solid var(--kt-line)' }}>
                        <img src={im.url} alt={im.caption || hotel.name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                        <span style={{ position: 'absolute', bottom: 6, left: 6, background: 'rgba(7,24,32,0.78)', color: '#fff', fontSize: '0.68rem', fontWeight: 700, padding: '2px 7px', borderRadius: 999 }}>
                          {/room/i.test(String(im.kind || im.caption || '')) ? 'Room Photo' : 'Property'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12, marginTop: 18, padding: 16, borderRadius: 14, background: 'var(--kt-soft-surface)' }}>
                  <div>
                    <label style={lbl}>Check-in</label>
                    <input type="date" className="ui-input" value={checkIn} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setCheckIn(e.target.value)} required />
                  </div>
                  <div>
                    <label style={lbl}>Check-out</label>
                    <input type="date" className="ui-input" value={checkOut} min={checkIn} onChange={(e) => setCheckOut(e.target.value)} required />
                  </div>
                  <div>
                    <label style={lbl}>Rooms</label>
                    <input type="number" className="ui-input" min={1} max={10} value={rooms} onChange={(e) => setRooms(Number(e.target.value))} required />
                  </div>
                  <div>
                    <label style={lbl}>Guests</label>
                    <input type="number" className="ui-input" min={1} max={20} value={guests} onChange={(e) => setGuests(Number(e.target.value))} required />
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={lbl}>Room Type</label>
                    <select className="ui-select" value={selectedRoomTypeId} onChange={(e) => setSelectedRoomTypeId(e.target.value)} required>
                      {roomTypes.map((rt) => (
                        <option key={rt.id} value={rt.id}>
                          {rt.name} · ₹{Number(rt.nightly_rate).toLocaleString('en-IN')}/night (Max {rt.capacity} guests/room)
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div style={{ display: 'grid', gap: 10, marginTop: 16 }}>
                  <h3 style={{ margin: 0, fontSize: '1rem' }}>Primary Guest Name</h3>
                  <input
                    type="text"
                    className="ui-input"
                    placeholder="Lead guest full name"
                    value={guestNames[0] || ''}
                    onChange={(e) => setGuestNames([e.target.value])}
                    required
                  />
                </div>
              </div>
            )}

            <div style={{ padding: 14, borderRadius: 12, background: 'var(--kt-notice-bg)', color: 'var(--kt-notice-ink)', fontSize: '0.86rem' }}>
              This checkout reserves Koolkarni Trips inventory for an internal reservation. No external carrier ticket or charge is taken until settlement confirmation.
            </div>

            <button type="submit" disabled={submitting} className="ui-btn-primary" style={{ padding: '14px 20px', fontSize: '1rem' }}>
              <span>{submitting ? 'Locking Inventory...' : 'Proceed to Payment Review'}</span>
              <ArrowRight size={18} />
            </button>
          </form>

          {/* Right Fare Summary */}
          <aside className="ui-card" style={{ padding: 24, position: 'sticky', top: 88, background: 'var(--kt-soft-surface)' }}>
            <h2 style={{ margin: '0 0 16px', fontSize: '1.2rem' }}>Fare Summary</h2>
            <div style={lineRow}>
              <span>{type === 'hotel' ? `${nights} night(s) × ${rooms} room(s)` : `${passengers.length} passenger(s)`}</span>
              <strong>₹{subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
            </div>
            <div style={lineRow}>
              <span>GST & Service Tax (5%)</span>
              <strong>₹{tax.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong>
            </div>
            <div style={{ ...lineRow, borderTop: '2px solid var(--kt-line)', paddingTop: 14, marginTop: 10, fontSize: '1.28rem', fontWeight: 800 }}>
              <span>Total</span>
              <span style={{ color: 'var(--kt-ocean)' }}>₹{total.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 14, fontSize: '0.8rem', color: 'var(--kt-muted)' }}>
              <ShieldCheck size={16} color="#10b981" /> ACID Idempotent Reservation
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

const lbl = { display: 'block', fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--kt-muted)', marginBottom: 5 };
const lineRow = { display: 'flex', justifyContent: 'space-between', padding: '7px 0', fontSize: '0.95rem' };
