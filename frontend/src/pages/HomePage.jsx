import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Bus, Train, Plane, Hotel, ArrowRight, ShieldCheck, Zap, Sparkles, MapPin, Star, Compass } from 'lucide-react';
import OpeningSplash from '../components/OpeningSplash';
import PlaceAutocomplete from '../components/PlaceAutocomplete';
import { WaveDivider, CurveDivider } from '../components/ShapeDividers';
import { SecurityShieldIllustration } from '../components/TravelIllustrations';
import TravelCardShell from '../components/TravelCardShell';

const HERO_SCENES = [
  { img: '/images/hero-mountains.jpeg', region: 'Spiti & Himachal Himalayas', title: 'All-India Mountain & Coastal Routes' },
  { img: '/images/hotel38.jpeg', region: 'Udaipur · Lake Pichola', title: 'Royal Heritage Palace Stays' },
  { img: '/images/train_in2.jpeg', region: 'Vande Bharat · Executive Chair Car', title: 'High-Speed Rail Corridors' },
  { img: '/images/flight_in1.jpeg', region: 'SkyVista · Business & Economy', title: 'Seamless Domestic Air Links' },
];

const DESTINATIONS = [
  { name: 'Goa, Goa, India', title: 'Goa', tag: 'Beaches & Resorts', imgs: ['/images/hotel10.jpeg', '/images/room4.jpeg', '/images/hotel12.jpeg'], price: 'From ₹450' },
  { name: 'Mumbai, Maharashtra, India', title: 'Mumbai', tag: 'City of Dreams', imgs: ['/images/hotel1.jpeg', '/images/room8.jpeg', '/images/hotel2.jpeg'], price: 'From ₹380' },
  { name: 'Udaipur, Rajasthan, India', title: 'Udaipur', tag: 'Palaces & Lakes', imgs: ['/images/hotel38.jpeg', '/images/room12.jpeg', '/images/hotel40.jpeg'], price: 'From ₹890' },
  { name: 'Bengaluru, Karnataka, India', title: 'Bengaluru', tag: 'Garden & Tech Hub', imgs: ['/images/hotel70.jpeg', '/images/room15.jpeg', '/images/hotel71.jpeg'], price: 'From ₹520' },
  { name: 'Kochi, Kerala, India', title: 'Kochi', tag: 'Backwaters & Spice', imgs: ['/images/hotel30.jpeg', '/images/room19.jpeg', '/images/hotel31.jpeg'], price: 'From ₹610' },
  { name: 'Jaipur, Rajasthan, India', title: 'Jaipur', tag: 'Pink City Heritage', imgs: ['/images/hotel78.jpeg', '/images/room22.jpeg', '/images/hotel79.jpeg'], price: 'From ₹490' },
];

const FLEET_GALLERY = [
  { title: 'Volvo 9600 Multi-Axle', sub: 'Night Mountain & Highway Express', imgs: ['/images/bus1.jpeg', '/images/bus6.jpeg'], tag: 'Coach · Hover to Tour', mode: 'bus' },
  { title: 'Marcopolo Panoramic Decker', sub: 'Diamond-Stitched Recliner Cabin', imgs: ['/images/bus2.jpeg', '/images/bus12.jpeg'], tag: 'Coach · Hover to Tour', mode: 'bus' },
  { title: 'Vande Bharat Executive Rail', sub: 'Wide Panorama Windows & Pantry', imgs: ['/images/train2.jpeg', '/images/train_in2.jpeg'], tag: 'Rail · Hover to Tour', mode: 'train' },
  { title: 'SkyVista Airbus Wing', sub: 'Priority Cabin & In-Flight Service', imgs: ['/images/flight3.jpeg', '/images/flight_in3.jpeg'], tag: 'Air · Hover to Tour', mode: 'flight' },
];

function DestinationCard({ d, i, onOpen }) {
  const [hovered, setHovered] = useState(false);
  const [imgIdx, setImgIdx] = useState(0);

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (reduced) return;
    const ms = hovered ? 1400 : 5200 + i * 700;
    const timer = setInterval(() => setImgIdx((c) => (c + 1) % d.imgs.length), ms);
    return () => clearInterval(timer);
  }, [hovered, d.imgs.length, i]);

  const activeImg = d.imgs[imgIdx % d.imgs.length];

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.4, delay: i * 0.05 }}
    >
      <TravelCardShell onClick={onOpen} onHoverChange={setHovered} style={{ overflow: 'hidden', cursor: 'pointer' }}>
        <div style={{ position: 'relative', height: 195, overflow: 'hidden' }}>
          <AnimatePresence mode="wait">
            <motion.img
              key={activeImg}
              src={activeImg}
              alt={d.title}
              loading="lazy"
              className="kt-img-zoom"
              initial={{ opacity: 0.4, scale: 1.05 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0.3 }}
              transition={{ duration: 0.45 }}
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
          </AnimatePresence>
          <span
            style={{
              position: 'absolute',
              top: 12,
              right: 12,
              background: 'rgba(7, 24, 32, 0.82)',
              color: '#ffd58f',
              padding: '4px 10px',
              borderRadius: 999,
              fontSize: '0.76rem',
              fontWeight: 800,
            }}
          >
            {d.price}
          </span>
        </div>
        <div style={{ padding: '16px 18px' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--kt-ocean)', textTransform: 'uppercase' }}>
            {d.tag}
          </div>
          <h3 style={{ margin: '4px 0 8px', fontSize: '1.22rem', fontWeight: 800 }}>{d.title}</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem', color: 'var(--kt-muted)' }}>
            <Compass size={15} className="kt-compass-hover" color="var(--kt-sunset-deep)" />
            <div className="kt-route-track" style={{ maxWidth: 110 }}>
              <div className="kt-route-line" />
              <span className="kt-route-vehicle"><Plane size={11} /></span>
            </div>
            <span>Stays &amp; Departures</span>
          </div>
        </div>
      </TravelCardShell>
    </motion.div>
  );
}

function FleetCard({ item, idx }) {
  const [hovered, setHovered] = useState(false);
  const [imgIdx, setImgIdx] = useState(0);

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (reduced) return;
    const ms = hovered ? 1200 : 4800 + idx * 650;
    const timer = setInterval(() => setImgIdx((c) => (c + 1) % item.imgs.length), ms);
    return () => clearInterval(timer);
  }, [hovered, item.imgs.length, idx]);

  const activeImg = item.imgs[imgIdx % item.imgs.length];
  const isInside = imgIdx % item.imgs.length === 1;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: idx * 0.06 }}
    >
      <TravelCardShell onHoverChange={setHovered} style={{ overflow: 'hidden' }}>
        <div style={{ position: 'relative', height: 185, overflow: 'hidden' }}>
          <AnimatePresence mode="wait">
            <motion.img
              key={activeImg}
              src={activeImg}
              alt={item.title}
              loading="lazy"
              className="kt-img-zoom"
              initial={{ opacity: 0.4, scale: 1.05 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0.3 }}
              transition={{ duration: 0.4 }}
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            />
          </AnimatePresence>
          <span
            style={{
              position: 'absolute',
              bottom: 10,
              left: 10,
              background: isInside ? '#10b981' : '#f8b048',
              color: '#071820',
              padding: '3px 10px',
              borderRadius: 8,
              fontSize: '0.74rem',
              fontWeight: 800,
            }}
          >
            {isInside ? 'Cabin Interior' : 'Exterior Fleet'}
          </span>
        </div>
        <div style={{ padding: '14px 16px' }}>
          <h3 style={{ margin: '0 0 4px', fontSize: '1.05rem', fontWeight: 800 }}>{item.title}</h3>
          <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--kt-muted)' }}>{item.sub}</p>
        </div>
      </TravelCardShell>
    </motion.div>
  );
}

export default function HomePage() {
  const navigate = useNavigate();
  const defaultDate = new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10);
  const defaultOut = new Date(Date.now() + 86400000 * 4).toISOString().slice(0, 10);

  const [tab, setTab] = useState('bus');
  const [from, setFrom] = useState('Pune, Maharashtra, India');
  const [to, setTo] = useState('Mumbai, Maharashtra, India');
  const [date, setDate] = useState(defaultDate);
  const [checkOut, setCheckOut] = useState(defaultOut);
  const [guests, setGuests] = useState(2);
  const [heroIdx, setHeroIdx] = useState(0);

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (reduced) return;
    const t = setInterval(() => setHeroIdx((v) => (v + 1) % HERO_SCENES.length), 4200);
    return () => clearInterval(t);
  }, []);

  const heroScene = HERO_SCENES[heroIdx % HERO_SCENES.length];

  const handleSearch = (e) => {
    e.preventDefault();
    if (tab === 'hotel') {
      const q = new URLSearchParams({
        destination: to,
        checkIn: date,
        checkOut: checkOut > date ? checkOut : defaultOut,
        guests: String(guests),
        rooms: '1',
      });
      navigate(`/hotels?${q.toString()}`);
    } else {
      const q = new URLSearchParams({ mode: tab, from, to, date });
      navigate(`/transport?${q.toString()}`);
    }
  };

  return (
    <div>
      <OpeningSplash />

      {/* HERO SECTION with PatternPad Dots + Gradient */}
      <section
        className="pattern-dots"
        style={{
          backgroundColor: '#071820',
          backgroundImage:
            'radial-gradient(circle at 85% 18%, rgba(248, 176, 72, 0.22), transparent 42%), radial-gradient(rgba(248, 176, 72, 0.16) 1.2px, transparent 1.2px)',
          backgroundSize: 'auto, 26px 26px',
          color: '#faf7f0',
          paddingTop: 52,
          paddingBottom: 24,
        }}
      >
        <div className="kt-container">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 285px), 1fr))',
              gap: 36,
              alignItems: 'center',
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <span className="kt-pill" style={{ background: 'rgba(248,176,72,0.18)', color: '#ffd58f' }}>
                <Sparkles size={14} /> 558,013 Places · All India Routes
              </span>
              <h1
                style={{
                  fontSize: 'clamp(2.2rem, 4.8vw, 3.6rem)',
                  lineHeight: 1.08,
                  fontWeight: 800,
                  margin: '16px 0 14px',
                  letterSpacing: '-0.03em',
                }}
              >
                Travel Across India With{' '}
                <span style={{ color: '#f8b048' }}>Precision & Comfort.</span>
              </h1>
              <p style={{ fontSize: '1.05rem', lineHeight: 1.65, color: '#cbd5e1', maxWidth: 540, margin: 0 }}>
                Book luxury Volvo coaches, express trains, domestic flights, and curated stays across every city pair—powered by ACID MySQL transactions and an intelligent multilingual assistant.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.65, delay: 0.1 }}
              style={{ position: 'relative', display: 'flex', justifyContent: 'center' }}
            >
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  maxWidth: 490,
                  borderRadius: 26,
                  overflow: 'hidden',
                  boxShadow: '0 28px 65px rgba(0, 0, 0, 0.45)',
                  border: '1px solid rgba(255, 255, 255, 0.16)',
                }}
              >
                <AnimatePresence mode="wait">
                  <motion.img
                    key={heroScene.img}
                    src={heroScene.img}
                    alt={heroScene.title}
                    initial={{ opacity: 0.35, scale: 1.06 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0.3 }}
                    transition={{ duration: 0.65, ease: 'easeOut' }}
                    style={{ width: '100%', height: 295, objectFit: 'cover', display: 'block' }}
                  />
                </AnimatePresence>
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'linear-gradient(to top, rgba(7,24,32,0.86) 0%, rgba(7,24,32,0.12) 55%, transparent 100%)',
                  }}
                />
                <div style={{ position: 'absolute', bottom: 16, left: 18, right: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 }}>
                  <div>
                    <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#f8b048', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                      {heroScene.region}
                    </span>
                    <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#ffffff' }}>
                      {heroScene.title}
                    </div>
                  </div>
                  <span style={{ background: 'rgba(16,185,129,0.92)', color: '#fff', padding: '4px 10px', borderRadius: 999, fontSize: '0.74rem', fontWeight: 800 }}>
                    Live Inventory
                  </span>
                </div>
              </div>

              {/* Floating Secondary Coach Preview Card */}
              <motion.div
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                style={{
                  position: 'absolute',
                  top: -14,
                  right: -6,
                  background: 'rgba(14, 44, 54, 0.92)',
                  backdropFilter: 'blur(12px)',
                  border: '1px solid rgba(248, 176, 72, 0.4)',
                  borderRadius: 16,
                  padding: '8px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  boxShadow: '0 12px 28px rgba(0,0,0,0.35)',
                }}
              >
                <img src="/images/bus1.jpeg" alt="Volvo Luxury Coach" style={{ width: 44, height: 34, borderRadius: 8, objectFit: 'cover' }} />
                <div>
                  <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#ffd58f' }}>4.9★ Luxury Coaches</div>
                  <div style={{ fontSize: '0.7rem', color: '#cbd5e1' }}>1,68,000+ Bus Corridors</div>
                </div>
              </motion.div>
            </motion.div>
          </div>

          {/* Glassmorphic Multi-Mode Search Widget */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.2 }}
            className="ui-card"
            style={{
              marginTop: 32,
              padding: '22px 24px 26px',
              borderRadius: 24,
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.3)',
            }}
          >
            {/* Mode Tabs */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
              {[
                { id: 'bus', label: 'Buses & Coaches', icon: Bus },
                { id: 'train', label: 'Express Trains', icon: Train },
                { id: 'flight', label: 'Flights', icon: Plane },
                { id: 'hotel', label: 'Hotels & Villas', icon: Hotel },
              ].map((m) => {
                const Icon = m.icon;
                const active = tab === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setTab(m.id)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '10px 18px',
                      borderRadius: 12,
                      border: active ? '0' : '1px solid var(--kt-line)',
                      background: active
                        ? 'linear-gradient(135deg, #071820, #186070)'
                        : 'var(--kt-soft-surface)',
                      color: active ? '#ffd58f' : 'var(--kt-ink)',
                      fontWeight: 700,
                      fontSize: '0.9rem',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <Icon size={17} />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={handleSearch}
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                gap: 14,
                alignItems: 'end',
              }}
            >
              {tab !== 'hotel' && (
                <div>
                  <label style={labelStyle}>From City</label>
                  <PlaceAutocomplete value={from} onChange={setFrom} placeholder="Origin city" required />
                </div>
              )}

              <div>
                <label style={labelStyle}>{tab === 'hotel' ? 'Destination City' : 'To City'}</label>
                <PlaceAutocomplete value={to} onChange={setTo} placeholder="Destination city" required />
              </div>

              <div>
                <label style={labelStyle}>{tab === 'hotel' ? 'Check-in Date' : 'Travel Date'}</label>
                <input
                  type="date"
                  className="ui-input"
                  value={date}
                  min={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>

              {tab === 'hotel' && (
                <>
                  <div>
                    <label style={labelStyle}>Check-out Date</label>
                    <input
                      type="date"
                      className="ui-input"
                      value={checkOut}
                      min={date}
                      onChange={(e) => setCheckOut(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Guests</label>
                    <select className="ui-select" value={guests} onChange={(e) => setGuests(Number(e.target.value))}>
                      {[1, 2, 3, 4, 6].map((n) => (
                        <option key={n} value={n}>{n} Guest{n > 1 ? 's' : ''}</option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              <button type="submit" className="ui-btn-primary" style={{ height: 46 }}>
                <span>Search {tab === 'hotel' ? 'Stays' : 'Departures'}</span>
                <ArrowRight size={17} />
              </button>
            </form>
          </motion.div>
        </div>

        <WaveDivider fill="var(--kt-cream)" height={68} />
      </section>

      {/* FEATURED DESTINATIONS */}
      <section className="kt-container" style={{ paddingTop: 48, paddingBottom: 40 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12, marginBottom: 26 }}>
          <div>
            <span className="kt-pill">Curated Destinations</span>
            <h2 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', margin: '8px 0 4px', fontWeight: 800 }}>
              Popular Places Across India
            </h2>
            <p style={{ margin: 0, color: 'var(--kt-muted)' }}>
              Every destination pairs directly with our verified hotel and multimodal transport catalog.
            </p>
          </div>
          <button type="button" onClick={() => navigate('/hotels')} className="ui-btn-secondary">
            Explore All Stays <ArrowRight size={16} />
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 20 }}>
          {DESTINATIONS.map((d, i) => (
            <DestinationCard
              key={d.title}
              d={d}
              i={i}
              onOpen={() => navigate(`/hotels?destination=${encodeURIComponent(d.name)}&checkIn=${defaultDate}&checkOut=${defaultOut}&guests=2&rooms=1`)}
            />
          ))}
        </div>
      </section>

      {/* COACH FLEET & INTERIOR PREVIEW */}
      <CurveDivider fill="var(--kt-soft-surface)" height={48} />
      <section className="pattern-grid" style={{ backgroundColor: 'var(--kt-soft-surface)', padding: '36px 0 64px' }}>
        <div className="kt-container">
          <div style={{ marginBottom: 26 }}>
            <span className="kt-pill">Verified Fleet Gallery</span>
            <h2 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.1rem)', margin: '8px 0 4px', fontWeight: 800 }}>
              Inspect Coach Exteriors & Inside Cabins
            </h2>
            <p style={{ margin: 0, color: 'var(--kt-muted)' }}>
              Real exterior coaches and interior seating views so you know your exact comfort level before booking.
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(255px, 1fr))', gap: 18 }}>
            {FLEET_GALLERY.map((item, idx) => (
              <FleetCard key={item.title} item={item} idx={idx} />
            ))}
          </div>

          {/* Trust & DBMS Pillars */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 18, marginTop: 42 }}>
            <div className="ui-card" style={{ padding: 22, display: 'flex', gap: 14, alignItems: 'flex-start' }}>
              <SecurityShieldIllustration />
              <div>
                <h3 style={{ margin: '0 0 4px', fontSize: '1.05rem', fontWeight: 800 }}>ACID Row-Level Locking</h3>
                <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--kt-muted)', lineHeight: 1.5 }}>
                  MySQL InnoDB <code>FOR UPDATE</code> seat locking eliminates double-bookings even under simultaneous demand.
                </p>
              </div>
            </div>
            <div className="ui-card" style={{ padding: 22, display: 'flex', gap: 14, alignItems: 'flex-start' }}>
              <div style={{ width: 52, height: 52, borderRadius: 14, background: 'rgba(248,176,72,0.16)', display: 'grid', placeItems: 'center', flex: 'none' }}>
                <Zap size={26} color="#d97706" />
              </div>
              <div>
                <h3 style={{ margin: '0 0 4px', fontSize: '1.05rem', fontWeight: 800 }}>All City Pairs Connected</h3>
                <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--kt-muted)', lineHeight: 1.5 }}>
                  Search any two cities across 558,013 Indian places for instant bus, rail, flight, and stay inventory.
                </p>
              </div>
            </div>
            <div className="ui-card" style={{ padding: 22, display: 'flex', gap: 14, alignItems: 'flex-start' }}>
              <div style={{ width: 52, height: 52, borderRadius: 14, background: 'rgba(16,185,129,0.14)', display: 'grid', placeItems: 'center', flex: 'none' }}>
                <Star size={26} color="#10b981" />
              </div>
              <div>
                <h3 style={{ margin: '0 0 4px', fontSize: '1.05rem', fontWeight: 800 }}>Official Ticket Formats</h3>
                <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--kt-muted)', lineHeight: 1.5 }}>
                  IATA flight boarding passes, IRCTC railway ERS slips, luxury bus vouchers, and print-ready PDFs.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

const labelStyle = {
  display: 'block',
  fontSize: '0.78rem',
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
  color: 'var(--kt-muted)',
  marginBottom: 6,
};
