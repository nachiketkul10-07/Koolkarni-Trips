import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart3, Globe, ShieldAlert, Users, BookOpen, CheckSquare } from 'lucide-react';
import { useApp } from '../context/AppContext';
import IndiaNetworkMap from '../components/IndiaNetworkMap';
import AdminCharts from '../components/AdminCharts';

export default function AdminPage() {
  const { user, authLoading } = useApp();
  const navigate = useNavigate();

  const [tab, setTab] = useState('overview');
  const [analytics, setAnalytics] = useState(null);
  const [catalogData, setCatalogData] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [users, setUsers] = useState([]);
  const [applications, setApplications] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [networkData, setNetworkData] = useState({ hubs: [], airports: [], daily: [], byStatus: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [anRes, catRes, bkRes, audRes, usrRes, appRes, subRes, mapRes] = await Promise.all([
        fetch('/api/v1/admin/analytics', { credentials: 'same-origin' }),
        fetch('/api/v1/admin/local-catalog', { credentials: 'same-origin' }),
        fetch('/api/v1/admin/bookings', { credentials: 'same-origin' }),
        fetch('/api/v1/admin/audit-logs', { credentials: 'same-origin' }),
        fetch('/api/v1/admin/users', { credentials: 'same-origin' }),
        fetch('/api/v1/admin/operator-applications', { credentials: 'same-origin' }),
        fetch('/api/v1/admin/submissions', { credentials: 'same-origin' }),
        fetch('/api/v1/admin/network-map', { credentials: 'same-origin' }),
      ]);

      if ([anRes, catRes, bkRes, audRes].some((r) => r.status === 401 || r.status === 403)) {
        navigate('/login?next=/admin');
        return;
      }

      const [an, cat, bk, aud, usr, app, sub, net] = await Promise.all([
        anRes.ok ? anRes.json() : null,
        catRes.ok ? catRes.json() : null,
        bkRes.ok ? bkRes.json() : { bookings: [] },
        audRes.ok ? audRes.json() : { logs: [] },
        usrRes.ok ? usrRes.json() : { users: [] },
        appRes.ok ? appRes.json() : { applications: [] },
        subRes.ok ? subRes.json() : { submissions: [] },
        mapRes.ok ? mapRes.json() : { hubs: [], airports: [], daily: [], byStatus: [] },
      ]);

      setAnalytics(an);
      setCatalogData(cat);
      setBookings(bk.bookings || []);
      setAuditLogs(aud.logs || []);
      setUsers(usr.users || []);
      setApplications(app.applications || []);
      setSubmissions(sub.submissions || []);
      setNetworkData(net);
    } catch {
      setError('Could not load admin metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user || user.role !== 'admin') {
      navigate('/login?next=/admin');
      return;
    }
    loadAll();
  }, [authLoading, user, navigate]);

  const handleRoleChange = async (userId, newRole) => {
    try {
      const res = await fetch(`/api/v1/admin/users/${userId}/role`, {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Role update failed');
      loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleAppDecision = async (appId, decision) => {
    try {
      const res = await fetch(`/api/v1/admin/operator-applications/${appId}/${decision}`, {
        method: 'PUT',
        credentials: 'same-origin',
      });
      if (!res.ok) throw new Error('Decision failed');
      loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleSubmissionDecision = async (subId, decision) => {
    try {
      const res = await fetch(`/api/v1/admin/submissions/${subId}/${decision}`, {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (!res.ok) throw new Error('Submission review failed');
      loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleOperatorPerm = async (userId, patch) => {
    try {
      const res = await fetch(`/api/v1/admin/operators/${userId}/permissions`, {
        method: 'PUT',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Permission update failed');
      loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const catalogLabels = {
    indiaPlaces: 'India Places',
    indiaAirports: 'India Airports',
    candidateRoutes: 'Candidate Routes',
    localBusOptions: 'Local Bus Options',
    localTrainOptions: 'Local Train Options',
    localFlightOptions: 'Local Flight Options',
    localProperties: 'Local Properties',
    localRooms: 'Local Rooms',
    mappedImages: 'Mapped Images',
    datedLocalDepartures: 'Dated Local Departures',
  };

  return (
    <div className="kt-container" style={{ paddingTop: 30, paddingBottom: 70 }}>
      <span className="kt-pill">Administrator Console</span>
      <h1 style={{ margin: '8px 0 6px', fontWeight: 800 }}>Koolkarni Trips Admin Portal</h1>
      <p style={{ color: 'var(--kt-muted)', marginBottom: 22 }}>
        Live MySQL catalog metrics, bookings ledger, ACID audit trail, and operational diagnostics.
      </p>

      {error && (
        <div className="ui-card" style={{ padding: 16, marginBottom: 18, color: 'var(--kt-danger)', fontWeight: 700 }}>
          {error}
        </div>
      )}

      {/* Navigation Tabs */}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 24 }}>
        {[
          { id: 'overview', label: 'Overview & Metrics', icon: BarChart3 },
          { id: 'catalog', label: 'Geographic Catalog', icon: Globe },
          { id: 'bookings', label: 'Bookings History', icon: BookOpen },
          { id: 'audit', label: 'ACID Audit Trail', icon: ShieldAlert },
          { id: 'users', label: 'User Roles', icon: Users },
          { id: 'approvals', label: 'Operator Approvals', icon: CheckSquare },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={active ? 'ui-btn-primary' : 'ui-btn-secondary'}
              style={{ padding: '10px 16px' }}
            >
              <Icon size={16} /> <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="ui-skeleton" style={{ height: 260 }} />
      ) : (
        <>
          {/* 1. OVERVIEW */}
          {tab === 'overview' && analytics && (
            <div style={{ display: 'grid', gap: 20 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
                <MetricCard label="Total Bookings" value={Number(analytics.metrics?.bookings || 0).toLocaleString('en-IN')} />
                <MetricCard label="Active Travelers" value={Number(analytics.metrics?.travelers || 0).toLocaleString('en-IN')} />
                <MetricCard label="Gross Revenue" value={`₹${Number(analytics.metrics?.gross_revenue || 0).toLocaleString('en-IN')}`} />
                <MetricCard label="Pending Operator Apps" value={Number(analytics.pending?.operator_applications || 0)} />
                <MetricCard label="Pending Inventory" value={Number(analytics.pending?.inventory_submissions || 0)} />
              </div>

              {analytics.byType?.length > 0 && (
                <div className="ui-card" style={{ padding: 22 }}>
                  <h3 style={{ margin: '0 0 14px' }}>Bookings by Travel Mode</h3>
                  <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                    {analytics.byType.map((b) => (
                      <div key={b.type} style={{ padding: '12px 18px', borderRadius: 12, background: 'var(--kt-soft-surface)', minWidth: 140 }}>
                        <div style={{ fontSize: '0.76rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--kt-muted)' }}>{b.type}</div>
                        <div style={{ fontSize: '1.4rem', fontWeight: 800, marginTop: 4 }}>{b.count}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <AdminCharts
                byType={analytics.byType || []}
                byStatus={networkData.byStatus || []}
                daily={networkData.daily || []}
                catalog={catalogData?.catalog || {}}
              />
            </div>
          )}

          {/* 2. GEOGRAPHIC CATALOG */}
          {tab === 'catalog' && catalogData && (
            <div className="ui-card" style={{ padding: 24 }}>
              <h2 style={{ marginTop: 0 }}>Offline Geographic & Inventory Catalog</h2>
              <p style={{ color: 'var(--kt-muted)', fontSize: '0.9rem' }}>{catalogData.notice}</p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 14, marginTop: 18 }}>
                {Object.entries(catalogData.catalog || {}).map(([k, v]) => (
                  <div key={k} style={{ padding: 16, borderRadius: 14, background: 'var(--kt-soft-surface)', border: '1px solid var(--kt-line)' }}>
                    <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--kt-muted)', textTransform: 'uppercase' }}>
                      {catalogLabels[k] || k}
                    </div>
                    <div style={{ fontSize: '1.55rem', fontWeight: 800, marginTop: 4 }}>
                      {Number(v).toLocaleString('en-IN')}
                    </div>
                  </div>
                ))}
              </div>
              <IndiaNetworkMap hubs={networkData.hubs || []} airports={networkData.airports || []} />
            </div>
          )}

          {/* 3. BOOKINGS HISTORY */}
          {tab === 'bookings' && (
            <div className="ui-card" style={{ padding: 24, overflowX: 'auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <h2 style={{ margin: 0 }}>Recent Bookings ({bookings.length})</h2>
                <a href="/api/v1/admin/bookings.csv" className="ui-btn-secondary" style={{ padding: '8px 14px' }}>
                  Export CSV
                </a>
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--kt-line)', textAlign: 'left' }}>
                    <th style={th}>Reference</th>
                    <th style={th}>Type</th>
                    <th style={th}>Status</th>
                    <th style={th}>Payment</th>
                    <th style={th}>Total</th>
                    <th style={th}>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.slice(0, 50).map((b) => (
                    <tr key={b.id || b.reference} style={{ borderBottom: '1px solid var(--kt-line)' }}>
                      <td style={{ ...td, fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{b.reference}</td>
                      <td style={{ ...td, textTransform: 'uppercase' }}>{b.type}</td>
                      <td style={td}>{b.status}</td>
                      <td style={td}>{b.payment_status}</td>
                      <td style={{ ...td, fontWeight: 700 }}>₹{Number(b.total).toLocaleString('en-IN')}</td>
                      <td style={td}>{b.created_at ? new Date(b.created_at).toLocaleString('en-IN') : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 4. ACID AUDIT TRAIL */}
          {tab === 'audit' && (
            <div className="ui-card" style={{ padding: 24, overflowX: 'auto' }}>
              <h2 style={{ marginTop: 0 }}>ACID Audit Trail ({auditLogs.length} entries)</h2>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--kt-line)', textAlign: 'left' }}>
                    <th style={th}>ID</th>
                    <th style={th}>Action</th>
                    <th style={th}>Entity</th>
                    <th style={th}>Actor</th>
                    <th style={th}>Details</th>
                    <th style={th}>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map((row) => (
                    <tr key={row.id} style={{ borderBottom: '1px solid var(--kt-line)' }}>
                      <td style={td}>{row.id}</td>
                      <td style={{ ...td, fontWeight: 700 }}>{row.action}</td>
                      <td style={td}>{row.entity_type} #{row.entity_id}</td>
                      <td style={td}>{row.username || row.full_name || 'System'}</td>
                      <td style={{ ...td, maxWidth: 280, fontSize: '0.82rem', color: 'var(--kt-muted)' }}>
                        {typeof row.details === 'object' ? JSON.stringify(row.details) : (row.details || row.notes || '—')}
                      </td>
                      <td style={td}>{row.created_at ? new Date(row.created_at).toLocaleString('en-IN') : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 5. USER ROLES */}
          {tab === 'users' && (
            <div className="ui-card" style={{ padding: 24, overflowX: 'auto' }}>
              <h2 style={{ marginTop: 0 }}>Registered Users ({users.length})</h2>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--kt-line)', textAlign: 'left' }}>
                    <th style={th}>Name</th>
                    <th style={th}>Username</th>
                    <th style={th}>Email</th>
                    <th style={th}>Role</th>
                    <th style={th}>Operator Permissions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} style={{ borderBottom: '1px solid var(--kt-line)' }}>
                      <td style={{ ...td, fontWeight: 700 }}>{u.full_name}</td>
                      <td style={td}>{u.username}</td>
                      <td style={td}>{u.email}</td>
                      <td style={td}>
                        <select
                          className="ui-select"
                          style={{ width: 'auto', padding: '5px 10px' }}
                          value={u.role}
                          disabled={u.id === user.id}
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        >
                          <option value="traveler">traveler</option>
                          <option value="operator">operator</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td style={td}>
                        {u.role === 'operator' ? (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
                            <select
                              className="ui-select"
                              style={{ width: 'auto', padding: '4px 8px', fontSize: '0.8rem' }}
                              value={u.operator_status || 'approved'}
                              onChange={(e) => handleOperatorPerm(u.id, { approvalStatus: e.target.value })}
                            >
                              <option value="approved">Active</option>
                              <option value="suspended">Suspended</option>
                            </select>
                            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.8rem', cursor: 'pointer' }}>
                              <input
                                type="checkbox"
                                checked={u.can_submit_trips !== false}
                                onChange={(e) => handleOperatorPerm(u.id, { canSubmitTrips: e.target.checked })}
                              />
                              Trips
                            </label>
                            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.8rem', cursor: 'pointer' }}>
                              <input
                                type="checkbox"
                                checked={u.can_submit_hotels !== false}
                                onChange={(e) => handleOperatorPerm(u.id, { canSubmitHotels: e.target.checked })}
                              />
                              Hotels
                            </label>
                            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.8rem', cursor: 'pointer' }}>
                              <input
                                type="checkbox"
                                checked={u.can_view_bookings !== false}
                                onChange={(e) => handleOperatorPerm(u.id, { canViewBookings: e.target.checked })}
                              />
                              Bookings
                            </label>
                          </div>
                        ) : (
                          <span style={{ color: 'var(--kt-muted)', fontSize: '0.8rem' }}>—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* 6. OPERATOR APPROVALS */}
          {tab === 'approvals' && (
            <div style={{ display: 'grid', gap: 20 }}>
              <div className="ui-card" style={{ padding: 24 }}>
                <h2 style={{ marginTop: 0 }}>Pending Operator Applications ({applications.length})</h2>
                {applications.length === 0 ? (
                  <p style={{ color: 'var(--kt-muted)' }}>No pending operator applications.</p>
                ) : (
                  <div style={{ display: 'grid', gap: 12 }}>
                    {applications.map((a) => (
                      <div key={a.id} style={{ padding: 16, borderRadius: 12, background: 'var(--kt-soft-surface)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                        <div>
                          <strong>{a.business_name}</strong> {a.registration_number ? `(${a.registration_number})` : ''}
                          <div style={{ fontSize: '0.85rem', color: 'var(--kt-muted)' }}>{a.full_name} · @{a.username} · {a.email}</div>
                        </div>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button type="button" className="ui-btn-primary" style={{ padding: '8px 14px' }} onClick={() => handleAppDecision(a.id, 'approve')}>Approve</button>
                          <button type="button" className="ui-btn-secondary" style={{ padding: '8px 14px', color: 'var(--kt-danger)' }} onClick={() => handleAppDecision(a.id, 'reject')}>Reject</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="ui-card" style={{ padding: 24 }}>
                <h2 style={{ marginTop: 0 }}>Pending Inventory Submissions ({submissions.length})</h2>
                {submissions.length === 0 ? (
                  <p style={{ color: 'var(--kt-muted)' }}>No pending trip or hotel submissions from operators.</p>
                ) : (
                  <div style={{ display: 'grid', gap: 12 }}>
                    {submissions.map((s) => (
                      <div key={s.id} style={{ padding: 16, borderRadius: 12, background: 'var(--kt-soft-surface)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                        <div>
                          <strong style={{ textTransform: 'capitalize' }}>{s.listing_type}</strong> · {s.listing_name || `Listing #${s.listing_id}`} {s.listing_location ? `(${s.listing_location})` : ''}
                          <div style={{ fontSize: '0.85rem', color: 'var(--kt-muted)' }}>Operator: {s.full_name} (@{s.username}) · Listing #{s.listing_id}</div>
                        </div>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button type="button" className="ui-btn-primary" style={{ padding: '8px 14px' }} onClick={() => handleSubmissionDecision(s.id, 'approve')}>Approve</button>
                          <button type="button" className="ui-btn-secondary" style={{ padding: '8px 14px', color: 'var(--kt-danger)' }} onClick={() => handleSubmissionDecision(s.id, 'reject')}>Reject</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </>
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

const th = { padding: '10px 12px', fontSize: '0.78rem', textTransform: 'uppercase', color: 'var(--kt-muted)' };
const td = { padding: '10px 12px' };
