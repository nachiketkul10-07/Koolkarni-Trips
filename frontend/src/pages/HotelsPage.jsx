import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Hotel, Star, MapPin, ArrowRight, Sparkles, Compass } from 'lucide-react';
import PlaceAutocomplete from '../components/PlaceAutocomplete';
import { EmptySearchIllustration } from '../components/TravelIllustrations';
import TravelCardShell from '../components/TravelCardShell';

function HotelCard({ h, idx, cardKey, checkIn, checkOut, rooms, guests, navigate }) {
  const [hovered, setHovered] = useState(false);
  const [imgIdx, setImgIdx] = useState(0);
  const [pinned, setPinned] = useState(false);

  const imgs = h._gallery || (h.images && h.images.length ? h.images : [{ url: '/images/hotel1.jpeg', kind: 'PROPERTY_PHOTO', caption: h.name }]);
  const reducedMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

  useEffect(() => {
    if (reducedMotion || pinned || imgs.length < 2) return;
    const ms = hovered ? 1650 : 4600 + (idx % 6) * 850;
    const timer = setInterval(() => {
      setImgIdx((v) => (v + 1) % imgs.length);
    }, ms);
    return () => clearInterval(timer);
  }, [hovered, pinned, imgs.length, idx, reducedMotion]);

  const activeIdx = imgIdx % imgs.length;
  const activeImg = imgs[activeIdx] || imgs[0];
  const imgUrl = activeImg?.url || '/images/hotel1.jpeg';
  const isRoomPhoto = /room/i.test(String(activeImg?.kind || activeImg?.caption || imgUrl));
  const displayName = h._uniqueName || h.name;

  let amenities = [];
  if (Array.isArray(h.amenities)) amenities = h.amenities;
  else if (typeof h.amenities === 'string') {
    try { amenities = JSON.parse(h.amenities); } catch {}
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(idx * 0.04, 0.25) }}
    >
      <TravelCardShell
        onHoverChange={setHovered}
        style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%' }}
      >
        <div>
          <div style={{ position: 'relative', height: 210, overflow: 'hidden', background: 'var(--kt-soft-surface)' }}>
            <AnimatePresence mode="wait">
              <motion.img
                key={imgUrl}
                src={imgUrl}
                alt={activeImg?.caption || displayName}
                loading="lazy"
                className="kt-img-zoom"
                initial={{ opacity: 0.35, scale: 1.04 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0.25 }}
                transition={{ duration: 0.45, ease: 'easeOut' }}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            </AnimatePresence>

            <span
              style={{
                position: 'absolute',
                top: 10,
                left: 10,
                background: isRoomPhoto ? 'rgba(217, 119, 6, 0.92)' : 'rgba(7, 24, 32, 0.78)',
                color: '#fff',
                padding: '3px 9px',
                borderRadius: 999,
                fontSize: '0.7rem',
                fontWeight: 700,
              }}
            >
              {isRoomPhoto ? 'Room Interior' : 'Property View'}
            </span>

            {imgs.length > 1 && (
              <div
                style={{
                  position: 'absolute',
                  bottom: 10,
                  right: 10,
                  display: 'flex',
                  gap: 5,
                  background: 'rgba(7, 24, 32, 0.74)',
                  padding: 4,
                  borderRadius: 10,
                }}
              >
                {imgs.slice(0, 4).map((im, iIdx) => (
                  <button
                    key={im.url + iIdx}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPinned(true);
                      setImgIdx(iIdx);
                    }}
                    title={/room/i.test(String(im.kind || im.caption || im.url)) ? 'View Room Photo' : 'View Property Photo'}
                    style={{
                      width: 34,
                      height: 26,
                      padding: 0,
                      borderRadius: 6,
                      overflow: 'hidden',
                      border: activeIdx === iIdx ? '2px solid #fbbf24' : '1px solid rgba(255,255,255,0.45)',
                      cursor: 'pointer',
                      background: '#000',
                    }}
                  >
                    <img src={im.url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                  </button>
                ))}
              </div>
            )}

            {h.rating && (
              <span
                style={{
                  position: 'absolute',
                  bottom: 10,
                  left: 10,
                  background: 'rgba(7, 24, 32, 0.85)',
                  color: '#ffd58f',
                  padding: '4px 9px',
                  borderRadius: 8,
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <Star size={13} fill="#ffd58f" color="#ffd58f" /> {h.rating} ({h.reviewCount || 1})
              </span>
            )}

            <span
              style={{
                position: 'absolute',
                top: 10,
                right: 10,
                background: 'rgba(255,255,255,0.92)',
                color: '#071820',
                padding: '3px 10px',
                borderRadius: 999,
                fontSize: '0.74rem',
                fontWeight: 800,
              }}
            >
              {h.roomType || h.propertyType || 'Room'}
            </span>
          </div>

          <div style={{ padding: '16px 18px 10px' }}>
            <h3 style={{ margin: '0 0 6px', fontSize: '1.14rem', fontWeight: 800 }}>{displayName}</h3>
            <p style={{ margin: '0 0 10px', fontSize: '0.84rem', color: 'var(--kt-muted)', display: 'flex', gap: 6, alignItems: 'flex-start' }}>
              <Compass size={15} className="kt-compass-hover" style={{ flex: 'none', marginTop: 2, color: 'var(--kt-ocean)' }} />
              <span>{h.address || h.destination}</span>
            </p>

            {amenities.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 10 }}>
                {amenities.slice(0, 5).map((a) => (
                  <span
                    key={a}
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      padding: '2px 8px',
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
        </div>

        <div
          style={{
            padding: '12px 18px 18px',
            borderTop: '1px dashed var(--kt-line)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div>
            <div style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--kt-ocean)' }}>
              ₹{Number(h.totalPrice || h.nightlyRate || 0).toLocaleString('en-IN')}
            </div>
            <div style={{ fontSize: '0.74rem', color: 'var(--kt-muted)' }}>
              ₹{Number(h.nightlyRate || 0).toLocaleString('en-IN')}/night · {h.roomsAvailable} rooms left
            </div>
          </div>

          {h.bookable && h.roomTypeId && (
            <button
              type="button"
              className="ui-btn-primary"
              style={{ padding: '10px 16px', fontSize: '0.86rem' }}
              onClick={() => {
                const p = new URLSearchParams({
                  type: 'hotel',
                  hotelId: String(h.id),
                  roomTypeId: String(h.roomTypeId),
                  checkIn,
                  checkOut,
                  rooms: String(rooms),
                  guests: String(guests),
                });
                navigate(`/checkout?${p.toString()}`);
              }}
            >
              <span>Reserve</span>
              <ArrowRight size={15} />
            </button>
          )}
        </div>
      </TravelCardShell>
    </motion.div>
  );
}

export default function HotelsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const defaultIn = new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10);
  const defaultOut = new Date(Date.now() + 86400000 * 4).toISOString().slice(0, 10);

  const [destination, setDestination] = useState(searchParams.get('destination') || 'Goa, Goa, India');
  const [checkIn, setCheckIn] = useState(searchParams.get('checkIn') || defaultIn);
  const [checkOut, setCheckOut] = useState(searchParams.get('checkOut') || defaultOut);
  const [guests, setGuests] = useState(Number(searchParams.get('guests') || 2));
  const [rooms, setRooms] = useState(Number(searchParams.get('rooms') || 1));
  const [propertyType, setPropertyType] = useState(searchParams.get('propertyType') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'relevance');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [hotels, setHotels] = useState([]);
  const [searched, setSearched] = useState(false);

  const uniqueHotels = useMemo(() => {
    const usedNames = new Set();
    const usedPrimaryImgs = new Set();
    const fallbackExts = ['/images/hotel1.jpeg', '/images/hotel10.jpeg', '/images/hotel15.jpeg', '/images/hotel20.jpeg', '/images/hotel26.jpeg', '/images/hotel30.jpeg', '/images/hotel38.jpeg', '/images/hotel70.jpeg', '/images/hotel78.jpeg', '/images/hotel5.jpeg', '/images/hotel12.jpeg', '/images/hotel18.jpeg'];
    return hotels.map((h, idx) => {
      let name = String(h.name || `Stay #${h.id}`).trim();
      if (usedNames.has(name.toLowerCase())) name = `${name} · ${h.roomType || 'Suite'}`;
      if (usedNames.has(name.toLowerCase())) name = `${name} #${h.roomTypeId || idx + 1}`;
      usedNames.add(name.toLowerCase());

      const rawImgs = (h.images && h.images.length) ? [...h.images] : [{ url: fallbackExts[idx % fallbackExts.length], kind: 'PROPERTY_PHOTO', caption: name }];
      let primary = rawImgs[0];
      if (usedPrimaryImgs.has(primary?.url)) {
        const alt = rawImgs.find((im) => im?.url && !usedPrimaryImgs.has(im.url))
          || { url: fallbackExts.find((u) => !usedPrimaryImgs.has(u)) || `/images/hotel${(idx % 100) + 1}.jpeg`, kind: 'PROPERTY_PHOTO', caption: name };
        primary = alt;
      }
      usedPrimaryImgs.add(primary.url);
      const gallery = [primary, ...rawImgs.filter((im) => im?.url && im.url !== primary.url)];
      return { ...h, _uniqueName: name, _gallery: gallery };
    });
  }, [hotels]);

  const fetchHotels = async (paramsObj) => {
    setLoading(true);
    setError('');
    setSearched(true);
    try {
      const q = new URLSearchParams(paramsObj);
      const res = await fetch(`/api/v1/hotels?${q.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not load properties.');
        setHotels([]);
      } else {
        setHotels(data.hotels || []);
      }
    } catch {
      setError('Network error while searching hotels.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const d = searchParams.get('destination') || 'Goa, Goa, India';
    const ci = searchParams.get('checkIn') || defaultIn;
    const co = searchParams.get('checkOut') || defaultOut;
    const g = searchParams.get('guests') || '2';
    const r = searchParams.get('rooms') || '1';
    const pt = searchParams.get('propertyType') || '';
    const s = searchParams.get('sort') || 'relevance';

    setDestination(d);
    setCheckIn(ci);
    setCheckOut(co);
    setGuests(Number(g));
    setRooms(Number(r));
    setPropertyType(pt);
    setSort(s);

    const req = { destination: d, checkIn: ci, checkOut: co, guests: g, rooms: r, sort: s };
    if (pt) req.propertyType = pt;
    fetchHotels(req);
  }, [searchParams]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const next = {
      destination: destination.trim(),
      checkIn,
      checkOut,
      guests: String(guests),
      rooms: String(rooms),
      sort,
    };
    if (propertyType) next.propertyType = propertyType;
    setSearchParams(next);
  };

  return (
    <div className="kt-container" style={{ paddingTop: 28, paddingBottom: 60 }}>
      <div
        style={{
          background: 'linear-gradient(135deg, #071820 0%, #164b54 100%)',
          color: '#faf7f0',
          padding: '28px 30px',
          borderRadius: 24,
          marginBottom: 24,
        }}
      >
        <span className="kt-pill" style={{ background: 'rgba(248,176,72,0.2)', color: '#ffd58f' }}>
          <Sparkles size={13} /> 16,452 Verified Local Properties
        </span>
        <h1 style={{ margin: '8px 0 4px', fontSize: 'clamp(1.7rem, 3.2vw, 2.4rem)', fontWeight: 800 }}>
          Hotels, Heritage Resorts & Villas
        </h1>
        <p style={{ margin: 0, color: '#cbd5e1', fontSize: '0.94rem' }}>
          Live date-overlap room availability checks with verified city addresses and transparent pricing.
        </p>
      </div>

      {/* Search & Filter Panel */}
      <form
        onSubmit={handleSubmit}
        className="ui-card"
        style={{
          padding: 22,
          marginBottom: 28,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: 14,
          alignItems: 'end',
        }}
      >
        <div style={{ gridColumn: 'span 2' }}>
          <label style={lblStyle}>Destination</label>
          <PlaceAutocomplete value={destination} onChange={setDestination} required />
        </div>
        <div>
          <label style={lblStyle}>Check-in</label>
          <input type="date" className="ui-input" value={checkIn} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setCheckIn(e.target.value)} required />
        </div>
        <div>
          <label style={lblStyle}>Check-out</label>
          <input type="date" className="ui-input" value={checkOut} min={checkIn} onChange={(e) => setCheckOut(e.target.value)} required />
        </div>
        <div>
          <label style={lblStyle}>Guests / Rooms</label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <input type="number" className="ui-input" min={1} max={40} value={guests} onChange={(e) => setGuests(Number(e.target.value))} title="Guests" />
            <input type="number" className="ui-input" min={1} max={20} value={rooms} onChange={(e) => setRooms(Number(e.target.value))} title="Rooms" />
          </div>
        </div>
        <div>
          <label style={lblStyle}>Property Type</label>
          <select className="ui-select" value={propertyType} onChange={(e) => setPropertyType(e.target.value)}>
            <option value="">All Types</option>
            <option value="Hotel">Hotel</option>
            <option value="Resort">Resort</option>
            <option value="Villa">Villa</option>
            <option value="Homestay">Homestay</option>
            <option value="Apartment">Apartment</option>
          </select>
        </div>
        <div>
          <label style={lblStyle}>Sort By</label>
          <select className="ui-select" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="relevance">Relevance</option>
            <option value="price">Lowest Price</option>
            <option value="rating">Highest Rated</option>
          </select>
        </div>
        <button type="submit" className="ui-btn-primary" style={{ height: 46 }}>
          Search Stays
        </button>
      </form>

      {loading && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 18 }}>
          {[1, 2, 3, 4].map((i) => <div key={i} className="ui-skeleton" style={{ height: 320 }} />)}
        </div>
      )}

      {!loading && error && (
        <div className="ui-card" style={{ padding: 20, color: 'var(--kt-danger)', fontWeight: 700 }}>{error}</div>
      )}

      {!loading && !error && searched && hotels.length === 0 && (
        <div className="ui-card" style={{ padding: 40, textAlign: 'center' }}>
          <EmptySearchIllustration />
          <h3>No matching properties found</h3>
          <p style={{ color: 'var(--kt-muted)' }}>Try adjusting your dates, room count, or property type filter.</p>
        </div>
      )}

      {!loading && !error && uniqueHotels.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: 20 }}>
          {uniqueHotels.map((h, idx) => {
            const cardKey = `${h.id}-${h.roomTypeId || idx}`;
            return (
              <HotelCard
                key={cardKey}
                h={h}
                idx={idx}
                cardKey={cardKey}
                checkIn={checkIn}
                checkOut={checkOut}
                rooms={rooms}
                guests={guests}
                navigate={navigate}
              />
            );
          })}
        </div>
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
