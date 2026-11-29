'use strict';
require('dotenv').config({ path: require('node:path').join(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');

async function benchmarkQueries() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
    database: process.env.DB_NAME || 'koolkarni_trips',
    decimalNumbers: true
  });

  const connection = await pool.getConnection();

  console.log('====================================================');
  console.log('DBMS QUERY EXECUTION PLAN & PERFORMANCE BENCHMARK');
  console.log('Testing: Real SQL Query Optimization and EXPLAIN Plans');
  console.log('====================================================\n');

  try {
    const queries = [
      {
        name: 'Query 1: City & Alias Autocomplete (Prefix Search)',
        sql: `EXPLAIN SELECT p.geoname_id, p.name, p.admin1_name, p.population 
              FROM real_places p 
              WHERE p.name LIKE 'Mum%' OR p.ascii_name LIKE 'Mum%' 
              ORDER BY p.population DESC LIMIT 15`
      },
      {
        name: 'Query 2: High-Traffic Corridor Service Search (Pune to Mumbai)',
        sql: `EXPLAIN SELECT s.id, s.mode, s.service_name, s.base_fare, l1.city AS origin, l2.city AS destination
              FROM transport_services s
              JOIN locations l1 ON l1.id = s.from_location
              JOIN locations l2 ON l2.id = s.to_location
              WHERE s.mode = 'bus' AND s.status = 'approved' AND l1.city = 'Pune' AND l2.city = 'Mumbai'
              LIMIT 50`
      },
      {
        name: 'Query 3: Scheduled Departures & Dynamic Seat Inventory',
        sql: `EXPLAIN SELECT t.id, t.departure_at, t.fare, t.capacity - COALESCE(COUNT(sr.seat_number), 0) AS seats_left
              FROM transport_trips t
              JOIN transport_services s ON s.id = t.service_id
              LEFT JOIN seat_reservations sr ON sr.trip_id = t.id
              WHERE s.mode = 'bus' AND t.status = 'scheduled' AND t.departure_at > NOW()
              GROUP BY t.id, t.departure_at, t.fare, t.capacity
              LIMIT 20`
      },
      {
        name: 'Query 4: Accommodation Filtering with Nightly Rate & Capacity',
        sql: `EXPLAIN SELECT h.id, h.name, h.property_type, rt.name AS room, rt.nightly_rate, rt.capacity
              FROM hotels h
              JOIN locations l ON l.id = h.location_id
              JOIN room_types rt ON rt.hotel_id = h.id
              WHERE h.status = 'approved' AND l.city = 'Goa' AND rt.capacity >= 2 AND rt.nightly_rate <= 5000
              ORDER BY rt.nightly_rate ASC LIMIT 25`
      },
      {
        name: 'Query 5: Financial Aggregate Report (View Query Plan)',
        sql: `EXPLAIN SELECT * FROM vw_daily_financial_summary`
      }
    ];

    for (const q of queries) {
      console.log(`\n------------------------------------------------------------`);
      console.log(`📌 ${q.name}`);
      console.log(`------------------------------------------------------------`);
      const [explainRows] = await connection.query(q.sql);
      for (const row of explainRows) {
        console.log(`  Table: ${row.table || '(derived)'} | Type: ${row.type} | Key: ${row.key || 'NONE'} | Ref: ${row.ref || 'NONE'} | Rows: ${row.rows} | Filtered: ${row.filtered}% | Extra: ${row.Extra || ''}`);
      }

      // Execute actual query and measure elapsed time
      const actualSql = q.sql.replace(/^EXPLAIN\s+/i, '');
      const t0 = performance.now();
      const [res] = await connection.query(actualSql);
      const elapsed = (performance.now() - t0).toFixed(2);
      console.log(`  ⏱ Actual Execution Time: ${elapsed} ms | Returned: ${res.length} rows`);
    }

    console.log('\n============================================================');
    console.log('QUERY OPTIMIZATION REPORT SUCCESSFULLY GENERATED!');
    console.log('============================================================');
  } finally {
    connection.release();
    await pool.end();
  }
}

if (require.main === module) {
  benchmarkQueries().catch(err => {
    console.error('Benchmark failed:', err);
    process.exit(1);
  });
}

module.exports = { benchmarkQueries };
