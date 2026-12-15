'use strict';
require('dotenv').config({ path: require('node:path').join(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');

async function testConcurrency() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
    database: process.env.DB_NAME || 'koolkarni_trips',
    connectionLimit: 15,
    decimalNumbers: true
  });

  console.log('====================================================');
  console.log('DBMS CONCURRENCY & TRANSACTION ISOLATION STRESS TEST');
  console.log('Testing: Simultaneous race conditions on single seat');
  console.log('====================================================\n');

  const connection = await pool.getConnection();
  let testTripId, testSeatNumber, winnerBookingId;
  const testUsers = [];

  try {
    // 1. Setup: find a scheduled trip and an available seat
    let [trips] = await connection.query(
      `SELECT t.id FROM transport_trips t
       JOIN transport_services s ON s.id = t.service_id
       WHERE t.status = 'scheduled' AND t.departure_at > NOW()
       LIMIT 1`
    );
    if (!trips.length) {
      const [svcs] = await connection.query(
        `SELECT id, base_fare, seat_capacity, internal_category FROM transport_services WHERE status = 'approved' LIMIT 1`
      );
      if (svcs.length) {
        const svc = svcs[0];
        const futureDep = new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 19).replace('T', ' ');
        const futureArr = new Date(Date.now() + 86400000 * 3 + 14400000).toISOString().slice(0, 19).replace('T', ' ');
        const [ins] = await connection.query(
          `INSERT INTO transport_trips(internal_key, service_id, departure_at, arrival_at, fare_class, fare, capacity, status)
           VALUES(?, ?, ?, ?, ?, ?, ?, 'scheduled')`,
          [`test-future:${svc.id}:${Date.now()}`, svc.id, futureDep, futureArr, svc.internal_category || 'AC Coach', svc.base_fare || 450, svc.seat_capacity || 30]
        );
        const cap = Number(svc.seat_capacity || 30);
        for (let n = 1; n <= Math.min(cap, 20); n++) {
          const code = `${String(Math.ceil(n / 4)).padStart(2, '0')}${['A','B','C','D'][(n - 1) % 4]}`;
          await connection.query('INSERT IGNORE INTO trip_seats(trip_id, seat_number) VALUES(?, ?)', [ins.insertId, code]);
        }
        trips = [{ id: ins.insertId }];
      }
    }
    testTripId = trips[0].id;

    const [seats] = await connection.query(
      `SELECT ts.seat_number FROM trip_seats ts
       WHERE ts.trip_id = ? AND NOT EXISTS (
         SELECT 1 FROM seat_reservations sr
         JOIN bookings b ON b.id = sr.booking_id
         WHERE sr.trip_id = ts.trip_id AND sr.seat_number = ts.seat_number AND b.status <> 'cancelled'
       ) LIMIT 1`,
      [testTripId]
    );
    testSeatNumber = seats[0].seat_number;

    const [users] = await connection.query('SELECT id FROM users LIMIT 10');
    const baseUserId = users[0].id;
    console.log(`Target Trip ID: ${testTripId}`);
    console.log(`Contested Seat: ${testSeatNumber}`);
    console.log(`Concurrent Workers: 8 workers simultaneously attempting booking\n`);

    // 2. Launch 8 concurrent booking attempts for the EXACT same seat
    const attempts = [];
    const NUM_WORKERS = 8;

    for (let i = 0; i < NUM_WORKERS; i++) {
      const workerId = i + 1;
      attempts.push((async () => {
        const workerConn = await pool.getConnection();
        try {
          await workerConn.query('SET @p_booking_id = NULL, @p_reference = NULL, @p_total = NULL, @p_status_code = NULL, @p_status_message = NULL');
          await workerConn.execute(
            `CALL sp_book_transport_seat(?, ?, ?, ?, ?, ?, @p_booking_id, @p_reference, @p_total, @p_status_code, @p_status_message)`,
            [baseUserId, testTripId, `Concurrent Traveler ${workerId}`, 25 + workerId, testSeatNumber, `idem-race-${workerId}-${Date.now()}`]
          );
          const [[res]] = await workerConn.query('SELECT @p_booking_id AS booking_id, @p_status_code AS code, @p_status_message AS msg');
          return { workerId, code: res.code, bookingId: res.booking_id, msg: res.msg };
        } catch (err) {
          return { workerId, code: 500, error: err.message };
        } finally {
          workerConn.release();
        }
      })());
    }

    const results = await Promise.all(attempts);

    console.log('Worker Execution Results:');
    let successes = 0;
    let conflicts = 0;

    for (const res of results) {
      console.log(`  Worker #${res.workerId}: Status ${res.code} - ${res.msg || res.error || ''}`);
      if (res.code === 201) {
        successes++;
        winnerBookingId = res.bookingId;
      } else if (res.code === 409) {
        conflicts++;
      }
    }

    console.log(`\nResults Summary:`);
    console.log(`  Successful Bookings (Target: exactly 1): ${successes}`);
    console.log(`  Prevented Conflicts (Target: exactly ${NUM_WORKERS - 1}): ${conflicts}`);

    if (successes !== 1 || conflicts !== NUM_WORKERS - 1) {
      throw new Error(`Concurrency isolation violation! Expected 1 success, ${NUM_WORKERS - 1} conflicts.`);
    }

    // 3. Verify Database Integrity
    const [[seatCheck]] = await connection.query(
      `SELECT COUNT(*) AS total_reservations FROM seat_reservations WHERE trip_id = ? AND seat_number = ?`,
      [testTripId, testSeatNumber]
    );
    console.log(`  Physical Seat Reservations in DB (Target: 1): ${seatCheck.total_reservations}`);
    if (Number(seatCheck.total_reservations) !== 1) {
      throw new Error(`Inconsistent seat reservations count in database!`);
    }

    console.log('\n[PASS] ACID Isolation Verified: Row-level FOR UPDATE locking successfully prevented all race conditions.\n');

    // 4. Cleanup test data
    if (winnerBookingId) {
      await connection.execute('DELETE FROM audit_trail WHERE entity_id = ?', [winnerBookingId]);
      await connection.execute('DELETE FROM request_idempotency WHERE booking_id = ?', [winnerBookingId]);
      await connection.execute('DELETE FROM booking_status_history WHERE booking_id = ?', [winnerBookingId]);
      await connection.execute('DELETE FROM seat_reservations WHERE booking_id = ?', [winnerBookingId]);
      await connection.execute('DELETE FROM passengers WHERE booking_id = ?', [winnerBookingId]);
      await connection.execute('DELETE FROM transport_booking_details WHERE booking_id = ?', [winnerBookingId]);
      await connection.execute('DELETE FROM bookings WHERE id = ?', [winnerBookingId]);
      console.log('Cleaned up test concurrency records.');
    }
  } finally {
    connection.release();
    await pool.end();
  }
}

if (require.main === module) {
  testConcurrency().catch(err => {
    console.error('Concurrency test failed:', err);
    process.exit(1);
  });
}

module.exports = { testConcurrency };
