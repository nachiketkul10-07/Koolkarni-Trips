import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Hotel, Star, MapPin, ArrowRight, Sparkles } from 'lucide-react';
import PlaceAutocomplete from '../components/PlaceAutocomplete';
import { EmptySearchIllustration } from '../components/TravelIllustrations';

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
  const [cardImgIdx, setCardImgIdx] = useState({});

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

      {!loading && !error && hotels.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: 20 }}>
          {hotels.map((h, idx) => {
            const cardKey = `${h.id}-${h.roomTypeId || idx}`;
            const imgs = (h.images && h.images.length) ? h.images : [{ url: '/images/hotel1.jpeg', kind: 'PROPERTY_PHOTO', caption: h.name }];
            const activeIdx = Math.min(cardImgIdx[cardKey] || 0, imgs.length - 1);
            const activeImg = imgs[activeIdx] || imgs[0];
            const imgUrl = activeImg?.url || '/images/hotel1.jpeg';
            const isRoomPhoto = /room/i.test(String(activeImg?.kind || activeImg?.caption || ''));
            let amenities = [];
            if (Array.isArray(h.amenities)) amenities = h.amenities;
            else if (typeof h.amenities === 'string') {
              try { amenities = JSON.parse(h.amenities); } catch {}
            }

            return (
              <motion.article
                key={cardKey}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: Math.min(idx * 0.04, 0.25) }}
                className="ui-card ui-card-interactive"
                style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
              >
                <div>
                  <div style={{ position: 'relative', height: 205 }}>
                    <img src={imgUrl} alt={activeImg?.caption || h.name} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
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
                          background: 'rgba(7, 24, 32, 0.72)',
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
                              setCardImgIdx((prev) => ({ ...prev, [cardKey]: iIdx }));
                            }}
                            title={/room/i.test(String(im.kind || im.caption || '')) ? 'View Room Photo' : 'View Property Photo'}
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
                    <h3 style={{ margin: '0 0 6px', fontSize: '1.14rem', fontWeight: 800 }}>{h.name}</h3>
                    <p style={{ margin: '0 0 10px', fontSize: '0.84rem', color: 'var(--kt-muted)', display: 'flex', gap: 5, alignItems: 'flex-start' }}>
                      <MapPin size={14} style={{ flex: 'none', marginTop: 2 }} />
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
              </motion.article>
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
