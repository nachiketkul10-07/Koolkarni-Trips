'use strict';
module.exports = function registerLocalCatalogAdmin(app, { pool, auth, roles }) {
  app.get('/api/v1/admin/local-catalog', auth, roles('admin'), async (_req, res) => {
    try {
      const [[counts]] = await pool.query(`SELECT
        (SELECT COUNT(*) FROM real_places WHERE country_code='IN') indiaPlaces,
        (SELECT COUNT(*) FROM real_airports WHERE country_code='IN') indiaAirports,
        (SELECT COUNT(*) FROM demo_routes WHERE country_code='IN' AND route_mode='bus') candidateRoutes,
        (SELECT COUNT(*) FROM transport_services WHERE data_source='internal' AND mode='bus') localBusOptions,
        (SELECT COUNT(*) FROM transport_services WHERE data_source='internal' AND mode='train') localTrainOptions,
        (SELECT COUNT(*) FROM transport_services WHERE data_source='internal' AND mode='flight') localFlightOptions,
        (SELECT COUNT(*) FROM hotels WHERE data_source='internal') localProperties,
        (SELECT COUNT(*) FROM room_types rt JOIN hotels h ON h.id=rt.hotel_id WHERE h.data_source='internal') localRooms,
        (SELECT COUNT(*) FROM hotel_images hi JOIN hotels h ON h.id=hi.hotel_id WHERE h.data_source='internal') mappedImages,
        (SELECT COUNT(*) FROM transport_trips t JOIN transport_services s ON s.id=t.service_id WHERE s.data_source='internal') datedLocalDepartures`);
      const [runs] = await pool.query("SELECT catalog_version version,status,started_at,completed_at,places_seen,records_created,records_updated FROM local_catalog_runs WHERE catalog_name='india-local-inventory' ORDER BY run_id DESC LIMIT 5");
      res.json({ catalog: counts, runs, notice: 'Internal catalogue inventory is for Koolkarni Trips reservations and is not an external carrier/property booking.' });
    } catch (error) {
      console.error('Local catalogue admin summary failed:', error.message);
      res.status(500).json({ error: 'Local catalogue summary is unavailable' });
    }
  });

  app.get('/api/v1/admin/audit-logs', auth, roles('admin'), async (_req, res) => {
    try {
      const [rows] = await pool.query('SELECT a.*, u.username, u.full_name FROM audit_trail a LEFT JOIN users u ON u.id=a.actor_user_id ORDER BY a.id DESC LIMIT 50');
      res.json({ logs: rows });
    } catch (e) {
      console.error('Audit logs query failed:', e.message);
      res.status(500).json({ error: 'Could not load audit logs' });
    }
  });

  app.get('/api/v1/admin/network-map', auth, roles('admin'), async (_req, res) => {
    try {
      const [hubs] = await pool.query(
        `SELECT geoname_id id, name, admin1_name state, latitude, longitude, population
           FROM real_places
          WHERE country_code='IN' AND latitude IS NOT NULL AND longitude IS NOT NULL
          ORDER BY population DESC LIMIT 36`
      );
      const [airports] = await pool.query(
        `SELECT airport_id id, name, iata_code code, latitude, longitude
           FROM real_airports
          WHERE country_code='IN' AND iata_code IS NOT NULL AND scheduled_service=1
            AND airport_type IN ('large_airport','medium_airport')
          ORDER BY FIELD(airport_type,'large_airport','medium_airport') LIMIT 30`
      );
      const [daily] = await pool.query(
        `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') day, COUNT(*) count, COALESCE(SUM(total), 0) revenue
           FROM bookings
          GROUP BY DATE_FORMAT(created_at, '%Y-%m-%d')
          ORDER BY day DESC LIMIT 14`
      );
      const [byStatus] = await pool.query(
        `SELECT status, COUNT(*) count FROM bookings GROUP BY status`
      );
      res.json({ hubs, airports, daily: daily.reverse(), byStatus });
    } catch (e) {
      console.error('Network map query failed:', e.message);
      res.status(500).json({ error: 'Could not load network map data' });
    }
  });
};
