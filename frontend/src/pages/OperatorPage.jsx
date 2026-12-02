import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Building2, Bus, Hotel, BookOpen, PlusCircle, Clock, CheckCircle2,
  XCircle, ShieldAlert, Lock, RefreshCw, Layers, Trash2
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import PlaceAutocomplete from '../components/PlaceAutocomplete';

export default function OperatorPage() {
  const { user, authLoading } = useApp();
  const navigate = useNavigate();

  const [tab, setTab] = useState('overview');
  const [profile, setProfile] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [inventory, setInventory] = useState({ hotels: [], trips: [] });
  const [submissions, setSubmissions] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [bookingsLocked, setBookingsLocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Transport form
  const [tripForm, setTripForm] = useState({
    mode: 'bus',
    serviceName: '',
    serviceCode: '',
    from: 'Pune',
    to: 'Mumbai',
    departureAt: '',
    arrivalAt: '',
    fare: '650',
    capacity: '40',
  });
  const [tripBusy, setTripBusy] = useState(false);

  // Hotel form
  const [hotelForm, setHotelForm] = useState({
    name: '',
    propertyType: 'Hotel',
    city: 'Pune, Maharashtra, India',
    address: '',
    description: '',
    roomTypes: [{ name: 'Deluxe Room', capacity: '2', nightlyRate: '2800', inventory: '10' }],
  });
  const [hotelBusy, setHotelBusy] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [mRes, invRes, subRes, bkRes] = await Promise.all([
        fetch('/api/v1/operator/metrics', { credentials: 'same-origin' }),
        fetch('/api/v1/operator/inventory', { credentials: 'same-origin' }),
        fetch('/api/v1/operator/submissions', { credentials: 'same-origin' }),
        fetch('/api/v1/operator/bookings', { credentials: 'same-origin' }),
      ]);

      if ([mRes, invRes, subRes].some((r) => r.status === 401 || r.status === 403)) {
        navigate('/login?next=/operator');
        return;
      }

      const [mData, invData, subData] = await Promise.all([
        mRes.ok ? mRes.json() : { metrics: null, profile: null },
        invRes.ok ? invRes.json() : { hotels: [], trips: [] },
        subRes.ok ? subRes.json() : { submissions: [] },
      ]);

      setMetrics(mData.metrics || null);
      setProfile(mData.profile || null);
      setInventory({ hotels: invData.hotels || [], trips: invData.trips || [] });
      setSubmissions(subData.submissions || []);

      if (bkRes.status === 403) {
        setBookingsLocked(true);
        setBookings([]);
      } else if (bkRes.ok) {
        setBookingsLocked(false);
        const bkData = await bkRes.json();
        setBookings(bkData.bookings || []);
      }
    } catch {
      setError('Could not load operator portal data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/login?next=/operator');
      return;
    }
    if (user.role === 'operator') {
      loadAll();
    } else {
      setLoading(false);
    }
  }, [authLoading, user, navigate]);

  const handleTripSubmit = async (e) => {
    e.preventDefault();
    setTripBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/v1/operator/trips', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...tripForm,
          fare: Number(tripForm.fare),
          capacity: Number(tripForm.capacity),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit trip');
      setNotice(`Transport submission #${data.submissionId} sent to Admin for approval.`);
      setTripForm((f) => ({ ...f, serviceName: '', serviceCode: '' }));
      await loadAll();
      setTab('inventory');
    } catch (err) {
      setError(err.message);
    } finally {
      setTripBusy(false);
    }
  };

  const handleHotelSubmit = async (e) => {
    e.preventDefault();
    setHotelBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch('/api/v1/operator/hotels', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: hotelForm.name.trim(),
          propertyType: hotelForm.propertyType,
          city: hotelForm.city.trim(),
          address: hotelForm.address.trim(),
          description: hotelForm.description.trim(),
          roomTypes: hotelForm.roomTypes.map((r) => ({
            name: r.name.trim(),
            capacity: Number(r.capacity),
            nightlyRate: Number(r.nightlyRate),
            inventory: Number(r.inventory),
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit hotel');
      setNotice(`Stay submission #${data.submissionId} for ${data.city || hotelForm.city} sent to Admin for approval.`);
      setHotelForm({
        name: '',
        propertyType: 'Hotel',
        city: 'Pune, Maharashtra, India',
        address: '',
        description: '',
        roomTypes: [{ name: 'Deluxe Room', capacity: '2', nightlyRate: '2800', inventory: '10' }],
      });
      await loadAll();
      setTab('inventory');
    } catch (err) {
      setError(err.message);
    } finally {
      setHotelBusy(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="kt-container" style={{ paddingTop: 64, paddingBottom: 80 }}>
        <div className="ui-card" style={{ padding: 32, textAlign: 'center', color: 'var(--kt-muted)' }}>
          Loading Operator Portal...
        </div>
      </div>
    );
  }

  // Non-operator view (e.g., pending / rejected application)
  if (user && user.role !== 'operator') {
    const app = user.operatorApplication;
    return (
      <div className="kt-container pattern-grid" style={{ paddingTop: 56, paddingBottom: 80, display: 'grid', placeItems: 'center' }}>
        <div className="ui-card" style={{ width: 'min(540px, 100%)', padding: 32, textAlign: 'center' }}>
          <div style={{ display: 'inline-flex', padding: 14, borderRadius: '50%', background: 'var(--kt-soft-surface)', marginBottom: 14 }}>
            {app?.status === 'rejected' ? <XCircle size={32} color="var(--kt-danger)" /> : <Clock size={32} color="var(--kt-sunset-deep)" />}
          </div>
          <h1 style={{ margin: '0 0 8px', fontSize: '1.55rem', fontWeight: 800 }}>
            {app?.status === 'pending'
              ? 'Operator Application Pending Approval'
              : app?.status === 'rejected'
                ? 'Operator Application Declined'
                : 'Operator Access Required'}
          </h1>
          <p style={{ color: 'var(--kt-muted)', fontSize: '0.94rem', lineHeight: 1.55 }}>
            {app?.status === 'pending'
              ? `Your request for "${app.business_name}" is queued for Admin review. Once approved, your account will automatically unlock the Operator Portal.`
              : app?.status === 'rejected'
                ? `Your application for "${app.business_name}" was not approved by the administrator.`
                : 'This workspace is reserved for approved travel & hospitality operators.'}
          </p>
          <div style={{ marginTop: 22, display: 'flex', justifyContent: 'center', gap: 10 }}>
            <Link to="/" className="ui-btn-primary" style={{ padding: '10px 20px' }}>Explore Koolkarni Trips</Link>
          </div>
        </div>
      </div>
    );
  }

  const isApproved = !profile || profile.approval_status === 'approved';
  const canTrips = isApproved && profile?.can_submit_trips !== false;
  const canHotels = isApproved && profile?.can_submit_hotels !== false;
  const canBookings = isApproved && profile?.can_view_bookings !== false && !bookingsLocked;

  return (
    <div className="kt-container" style={{ paddingTop: 32, paddingBottom: 80 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16, marginBottom: 24 }}>
        <div>
          <span className="kt-pill">Operator Workspace</span>
          <h1 className="kt-page-title" style={{ marginTop: 10 }}>
            {profile?.business_name || 'Operator Portal'}
          </h1>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
            <StatusBadge ok={isApproved} label={isApproved ? 'Account Approved' : `Status: ${profile?.approval_status || 'suspended'}`} />
            <StatusBadge ok={canTrips} label={canTrips ? 'Trips: Enabled' : 'Trips: Disabled by Admin'} />
            <StatusBadge ok={canHotels} label={canHotels ? 'Hotels: Enabled' : 'Hotels: Disabled by Admin'} />
            <StatusBadge ok={canBookings} label={canBookings ? 'Bookings: Enabled' : 'Bookings: Disabled by Admin'} />
          </div>
        </div>
        <button type="button" onClick={loadAll} className="ui-btn-secondary" style={{ padding: '9px 15px', fontSize: '0.86rem' }}>
          <RefreshCw size={15} /> <span>Refresh</span>
        </button>
      </div>

      {!isApproved && (
        <div style={{ padding: 14, borderRadius: 12, background: 'var(--kt-danger-bg)', color: 'var(--kt-danger)', fontWeight: 700, marginBottom: 18, display: 'flex', alignItems: 'center', gap: 10 }}>
          <ShieldAlert size={18} />
          <span>Your operator privileges are currently suspended by an administrator. Contact Admin to restore permissions.</span>
        </div>
      )}

      {notice && (
        <div style={{ padding: 13, borderRadius: 12, background: 'var(--kt-success-bg)', color: 'var(--kt-success)', fontWeight: 700, marginBottom: 16 }}>
          {notice}
        </div>
      )}
      {error && (
        <div style={{ padding: 13, borderRadius: 12, background: 'var(--kt-danger-bg)', color: 'var(--kt-danger)', fontWeight: 700, marginBottom: 16 }}>
          {error}
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 24 }}>
        {[
          { id: 'overview', label: 'Overview', icon: Building2 },
          { id: 'inventory', label: 'My Inventory', icon: Layers },
          { id: 'add-trip', label: 'Add Transport', icon: Bus },
          { id: 'add-hotel', label: 'Add Stay / Hotel', icon: Hotel },
          { id: 'bookings', label: 'Customer Bookings', icon: BookOpen },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={active ? 'ui-btn-primary' : 'ui-btn-secondary'}
              style={{ padding: '9px 15px', fontSize: '0.86rem' }}
            >
              <Icon size={15} /> <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {tab === 'overview' && (
        <div style={{ display: 'grid', gap: 20 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
            <MetricCard label="Approved Providers" value={metrics?.providers ?? 0} />
            <MetricCard label="Pending Submissions" value={metrics?.pending_submissions ?? 0} />
            <MetricCard label="Transport Bookings" value={metrics?.transport_bookings ?? 0} />
            <MetricCard label="Total Listings" value={inventory.trips.length + inventory.hotels.length} />
          </div>

          <div className="ui-card" style={{ padding: 24 }}>
            <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>Submission History ({submissions.length})</h2>
            {submissions.length === 0 ? (
              <p style={{ color: 'var(--kt-muted)', marginBottom: 0 }}>
                No inventory submissions yet. Use <strong>Add Transport</strong> or <strong>Add Stay / Hotel</strong> to submit listings for Admin approval.
              </p>
            ) : (
              <div style={{ display: 'grid', gap: 10 }}>
                {submissions.map((s) => (
                  <div key={s.id} style={{ padding: 14, borderRadius: 12, background: 'var(--kt-soft-surface)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                    <div>
                      <strong style={{ textTransform: 'capitalize' }}>{s.listing_type}</strong> · Listing #{s.listing_id}
                      <div style={{ fontSize: '0.82rem', color: 'var(--kt-muted)' }}>
                        Submitted {s.submitted_at ? new Date(s.submitted_at).toLocaleString('en-IN') : ''}
                        {s.review_note ? ` · Note: ${s.review_note}` : ''}
                      </div>
                    </div>
                    <span className="kt-pill" style={{ textTransform: 'capitalize' }}>{s.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: INVENTORY */}
      {tab === 'inventory' && (
        <div style={{ display: 'grid', gap: 20 }}>
          <div className="ui-card" style={{ padding: 24, overflowX: 'auto' }}>
            <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>Transport Services & Trips ({inventory.trips.length})</h2>
            {inventory.trips.length === 0 ? (
              <p style={{ color: 'var(--kt-muted)' }}>No transport trips submitted yet.</p>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--kt-line)', textAlign: 'left' }}>
                    <th style={th}>Mode</th>
                    <th style={th}>Service</th>
                    <th style={th}>Route</th>
                    <th style={th}>Departure</th>
                    <th style={th}>Fare</th>
                    <th style={th}>Seats</th>
                    <th style={th}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {inventory.trips.map((tr) => (
                    <tr key={tr.trip_id} style={{ borderBottom: '1px solid var(--kt-line)' }}>
                      <td style={{ ...td, textTransform: 'uppercase', fontWeight: 700 }}>{tr.mode}</td>
                      <td style={{ ...td, fontWeight: 700 }}>{tr.service_name}</td>
                      <td style={td}>{tr.source} → {tr.destination}</td>
                      <td style={td}>{tr.departure_at ? new Date(tr.departure_at).toLocaleString('en-IN') : '—'}</td>
                      <td style={td}>₹{Number(tr.fare).toLocaleString('en-IN')}</td>
                      <td style={td}>{tr.capacity}</td>
                      <td style={td}><span className="kt-pill">{tr.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="ui-card" style={{ padding: 24, overflowX: 'auto' }}>
            <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>Hotels & Stays ({inventory.hotels.length})</h2>
            {inventory.hotels.length === 0 ? (
              <p style={{ color: 'var(--kt-muted)' }}>No hotels submitted yet.</p>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--kt-line)', textAlign: 'left' }}>
                    <th style={th}>Property Name</th>
                    <th style={th}>City</th>
                    <th style={th}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {inventory.hotels.map((h) => (
                    <tr key={h.id} style={{ borderBottom: '1px solid var(--kt-line)' }}>
                      <td style={{ ...td, fontWeight: 700 }}>{h.name}</td>
                      <td style={td}>{h.city}</td>
                      <td style={td}><span className="kt-pill">{h.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: ADD TRANSPORT */}
      {tab === 'add-trip' && (
        <div className="ui-card" style={{ padding: 24, maxWidth: 720 }}>
          <h2 style={{ marginTop: 0, fontSize: '1.2rem' }}>Submit New Transport Service & Trip</h2>
          {!canTrips ? (
            <PermissionLockedBanner message="Trip submission is currently disabled for your operator account by Admin." />
          ) : (
            <form onSubmit={handleTripSubmit} style={{ display: 'grid', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                <div>
                  <label style={lbl}>Mode</label>
                  <select className="ui-select" value={tripForm.mode} onChange={(e) => setTripForm({ ...tripForm, mode: e.target.value })}>
                    <option value="bus">Bus</option>
                    <option value="train">Train</option>
                    <option value="flight">Flight</option>
                  </select>
                </div>
                <div>
                  <label style={lbl}>Service Code</label>
                  <input className="ui-input" required placeholder="e.g. KT-BUS-901" value={tripForm.serviceCode} onChange={(e) => setTripForm({ ...tripForm, serviceCode: e.target.value })} />
                </div>
                <div>
                  <label style={lbl}>Service Name</label>
                  <input className="ui-input" required placeholder="e.g. Konkan Express AC Sleeper" value={tripForm.serviceName} onChange={(e) => setTripForm({ ...tripForm, serviceName: e.target.value })} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                <div>
                  <label style={lbl}>Origin City</label>
                  <PlaceAutocomplete value={tripForm.from} onChange={(v) => setTripForm({ ...tripForm, from: v })} placeholder="Origin city..." />
                </div>
                <div>
                  <label style={lbl}>Destination City</label>
                  <PlaceAutocomplete value={tripForm.to} onChange={(v) => setTripForm({ ...tripForm, to: v })} placeholder="Destination city..." />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
                <div>
                  <label style={lbl}>Departure Date & Time</label>
                  <input type="datetime-local" className="ui-input" required value={tripForm.departureAt} onChange={(e) => setTripForm({ ...tripForm, departureAt: e.target.value })} />
                </div>
                <div>
                  <label style={lbl}>Arrival Date & Time</label>
                  <input type="datetime-local" className="ui-input" required value={tripForm.arrivalAt} onChange={(e) => setTripForm({ ...tripForm, arrivalAt: e.target.value })} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
                <div>
                  <label style={lbl}>Fare (₹)</label>
                  <input type="number" min="50" step="1" className="ui-input" required value={tripForm.fare} onChange={(e) => setTripForm({ ...tripForm, fare: e.target.value })} />
                </div>
                <div>
                  <label style={lbl}>Seat Capacity (1–400)</label>
                  <input type="number" min="1" max="400" className="ui-input" required value={tripForm.capacity} onChange={(e) => setTripForm({ ...tripForm, capacity: e.target.value })} />
                </div>
              </div>

              <button type="submit" disabled={tripBusy} className="ui-btn-primary" style={{ padding: '12px 20px', width: 'fit-content' }}>
                <PlusCircle size={16} /> <span>{tripBusy ? 'Submitting...' : 'Submit Trip for Approval'}</span>
              </button>
            </form>
          )}
        </div>
      )}

      {/* TAB 4: ADD HOTEL */}
      {tab === 'add-hotel' && (
        <div className="ui-card" style={{ padding: 24, maxWidth: 760 }}>
          <h2 style={{ marginTop: 0, fontSize: '1.2rem' }}>Submit New Hotel / Stay Listing</h2>
          {!canHotels ? (
            <PermissionLockedBanner message="Hotel submission is currently disabled for your operator account by Admin." />
          ) : (
            <form onSubmit={handleHotelSubmit} style={{ display: 'grid', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                <div>
                  <label style={lbl}>Property Name</label>
                  <input className="ui-input" required placeholder="e.g. Sahyadri Heritage Resort" value={hotelForm.name} onChange={(e) => setHotelForm({ ...hotelForm, name: e.target.value })} />
                </div>
                <div>
                  <label style={lbl}>Property Type</label>
                  <select className="ui-select" value={hotelForm.propertyType} onChange={(e) => setHotelForm({ ...hotelForm, propertyType: e.target.value })}>
                    <option value="Hotel">Hotel</option>
                    <option value="Resort">Resort</option>
                    <option value="Villa">Villa</option>
                    <option value="Homestay">Homestay</option>
                    <option value="Apartment">Apartment</option>
                  </select>
                </div>
                <div>
                  <label style={lbl}>City</label>
                  <PlaceAutocomplete value={hotelForm.city} onChange={(v) => setHotelForm({ ...hotelForm, city: v })} placeholder="Search city..." />
                </div>
              </div>

              <div>
                <label style={lbl}>Street Address</label>
                <input className="ui-input" required placeholder="Full property address" value={hotelForm.address} onChange={(e) => setHotelForm({ ...hotelForm, address: e.target.value })} />
              </div>

              <div>
                <label style={lbl}>Description</label>
                <textarea className="ui-input" rows={3} placeholder="Highlights, amenities, nearby landmarks..." value={hotelForm.description} onChange={(e) => setHotelForm({ ...hotelForm, description: e.target.value })} />
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <label style={{ ...lbl, marginBottom: 0 }}>Room Types</label>
                  <button
                    type="button"
                    className="ui-btn-secondary"
                    style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                    onClick={() => setHotelForm({
                      ...hotelForm,
                      roomTypes: [...hotelForm.roomTypes, { name: '', capacity: '2', nightlyRate: '3200', inventory: '5' }],
                    })}
                  >
                    + Add Room Type
                  </button>
                </div>
                <div style={{ display: 'grid', gap: 10 }}>
                  {hotelForm.roomTypes.map((rt, idx) => (
                    <div key={idx} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr auto', gap: 8, alignItems: 'center' }}>
                      <input
                        className="ui-input"
                        required
                        placeholder="Room Name"
                        value={rt.name}
                        onChange={(e) => {
                          const next = [...hotelForm.roomTypes];
                          next[idx] = { ...rt, name: e.target.value };
                          setHotelForm({ ...hotelForm, roomTypes: next });
                        }}
                      />
                      <input
                        type="number"
                        min="1"
                        className="ui-input"
                        required
                        placeholder="Guests"
                        title="Capacity"
                        value={rt.capacity}
                        onChange={(e) => {
                          const next = [...hotelForm.roomTypes];
                          next[idx] = { ...rt, capacity: e.target.value };
                          setHotelForm({ ...hotelForm, roomTypes: next });
                        }}
                      />
                      <input
                        type="number"
                        min="100"
                        className="ui-input"
                        required
                        placeholder="Rate ₹"
                        title="Nightly Rate"
                        value={rt.nightlyRate}
                        onChange={(e) => {
                          const next = [...hotelForm.roomTypes];
                          next[idx] = { ...rt, nightlyRate: e.target.value };
                          setHotelForm({ ...hotelForm, roomTypes: next });
                        }}
                      />
                      <input
                        type="number"
                        min="1"
                        className="ui-input"
                        required
                        placeholder="Rooms"
                        title="Inventory"
                        value={rt.inventory}
                        onChange={(e) => {
                          const next = [...hotelForm.roomTypes];
                          next[idx] = { ...rt, inventory: e.target.value };
                          setHotelForm({ ...hotelForm, roomTypes: next });
                        }}
                      />
                      {hotelForm.roomTypes.length > 1 && (
                        <button
                          type="button"
                          className="ui-btn-secondary"
                          style={{ padding: '8px', color: 'var(--kt-danger)' }}
                          onClick={() => setHotelForm({
                            ...hotelForm,
                            roomTypes: hotelForm.roomTypes.filter((_, i) => i !== idx),
                          })}
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <button type="submit" disabled={hotelBusy} className="ui-btn-primary" style={{ padding: '12px 20px', width: 'fit-content' }}>
                <PlusCircle size={16} /> <span>{hotelBusy ? 'Submitting...' : 'Submit Stay for Approval'}</span>
              </button>
            </form>
          )}
        </div>
      )}

      {/* TAB 5: BOOKINGS */}
      {tab === 'bookings' && (
        <div className="ui-card" style={{ padding: 24, overflowX: 'auto' }}>
          <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>Customer Bookings ({bookings.length})</h2>
          {!canBookings ? (
            <PermissionLockedBanner message="Booking visibility is currently disabled for your operator account by Admin." />
          ) : bookings.length === 0 ? (
            <p style={{ color: 'var(--kt-muted)' }}>No customer bookings on your listed inventory yet.</p>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--kt-line)', textAlign: 'left' }}>
                  <th style={th}>Reference</th>
                  <th style={th}>Type</th>
                  <th style={th}>Status</th>
                  <th style={th}>Payment</th>
                  <th style={th}>Total</th>
                  <th style={th}>Created</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => (
                  <tr key={b.id} style={{ borderBottom: '1px solid var(--kt-line)' }}>
                    <td style={{ ...td, fontWeight: 700 }}>{b.reference}</td>
                    <td style={{ ...td, textTransform: 'uppercase' }}>{b.type}</td>
                    <td style={td}><span className="kt-pill">{b.status}</span></td>
                    <td style={td}>{b.payment_status}</td>
                    <td style={{ ...td, fontWeight: 700 }}>₹{Number(b.total).toLocaleString('en-IN')}</td>
                    <td style={td}>{b.created_at ? new Date(b.created_at).toLocaleString('en-IN') : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}

function MetricCard({ label, value }) {
  return (
    <div className="ui-card" style={{ padding: 20 }}>
      <div style={{ fontSize: '0.76rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--kt-muted)' }}>{label}</div>
      <div style={{ fontSize: '1.75rem', fontWeight: 800, marginTop: 6 }}>{value}</div>
    </div>
  );
}

function StatusBadge({ ok, label }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '4px 10px',
        borderRadius: 999,
        fontSize: '0.78rem',
        fontWeight: 700,
        background: ok ? 'var(--kt-success-bg)' : 'var(--kt-danger-bg)',
        color: ok ? 'var(--kt-success)' : 'var(--kt-danger)',
      }}
    >
      {ok ? <CheckCircle2 size={13} /> : <Lock size={13} />}
      <span>{label}</span>
    </span>
  );
}

function PermissionLockedBanner({ message }) {
  return (
    <div style={{ padding: 16, borderRadius: 12, background: 'var(--kt-soft-surface)', color: 'var(--kt-muted)', display: 'flex', alignItems: 'center', gap: 10 }}>
      <Lock size={18} color="var(--kt-danger)" />
      <span>{message}</span>
    </div>
  );
}

const lbl = { display: 'block', fontSize: '0.76rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--kt-muted)', marginBottom: 5 };
const th = { padding: '10px 12px', fontSize: '0.78rem', textTransform: 'uppercase', color: 'var(--kt-muted)' };
const td = { padding: '10px 12px' };
