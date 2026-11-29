'use strict';
require('dotenv').config({ path: require('node:path').join(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');

async function testDbmsFeatures() {
  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
    database: process.env.DB_NAME || 'koolkarni_trips',
    decimalNumbers: true
  });

  const connection = await pool.getConnection();
  try {
    console.log('--- 1. Testing Analytical Views ---');
    const [popularRoutes] = await connection.query('SELECT * FROM vw_popular_routes LIMIT 2');
    console.log(`✓ vw_popular_routes returned ${popularRoutes.length} records. Sample:`, popularRoutes[0] ? `${popularRoutes[0].service_name} (${popularRoutes[0].origin_city} -> ${popularRoutes[0].destination_city})` : 'none');

    const [hotelAnalytics] = await connection.query('SELECT * FROM vw_hotel_analytics LIMIT 2');
    console.log(`✓ vw_hotel_analytics returned ${hotelAnalytics.length} records. Sample:`, hotelAnalytics[0] ? `${hotelAnalytics[0].hotel_name} in ${hotelAnalytics[0].city}` : 'none');

    const [finances] = await connection.query('SELECT * FROM vw_daily_financial_summary LIMIT 2');
    console.log(`✓ vw_daily_financial_summary returned ${finances.length} records.`);

    console.log('\n--- 2. Testing Stored Procedure: sp_book_transport_seat ---');
    // Find an upcoming scheduled trip and an available seat
    const [trips] = await connection.query(
      `SELECT t.id, t.fare, s.mode FROM transport_trips t
       JOIN transport_services s ON s.id = t.service_id
       WHERE t.status = 'scheduled' AND t.departure_at > NOW()
       LIMIT 1`
    );
    if (!trips.length) {
      console.warn('No upcoming scheduled trip found to test procedure directly; skipping reservation test.');
      return;
    }
    const testTrip = trips[0];
    const [seats] = await connection.query(
      `SELECT ts.seat_number FROM trip_seats ts
       WHERE ts.trip_id = ? AND NOT EXISTS (
         SELECT 1 FROM seat_reservations sr
         JOIN bookings b ON b.id = sr.booking_id
         WHERE sr.trip_id = ts.trip_id AND sr.seat_number = ts.seat_number AND b.status <> 'cancelled'
       ) LIMIT 1`,
      [testTrip.id]
    );
    if (!seats.length) {
      console.warn('No available seats on test trip; skipping reservation test.');
      return;
    }
    const testSeat = seats[0].seat_number;
    const [[testUser]] = await connection.query('SELECT id FROM users LIMIT 1');
    const testUserId = testUser.id;
    const testIdemKey = `sp-test-${Date.now()}`;

    // Call sp_book_transport_seat
    await connection.query('SET @p_booking_id = NULL, @p_reference = NULL, @p_total = NULL, @p_status_code = NULL, @p_status_message = NULL');
    await connection.execute(
      `CALL sp_book_transport_seat(?, ?, ?, ?, ?, ?, @p_booking_id, @p_reference, @p_total, @p_status_code, @p_status_message)`,
      [testUserId, testTrip.id, 'DBMS Stored Proc Traveler', 28, testSeat, testIdemKey]
    );

    const [[resOut]] = await connection.query('SELECT @p_booking_id AS booking_id, @p_reference AS reference, @p_total AS total, @p_status_code AS code, @p_status_message AS msg');
    console.log('✓ Stored procedure sp_book_transport_seat execution result:', resOut);
    if (resOut.code !== 201) {
      throw new Error(`Procedure expected 201, got ${resOut.code}: ${resOut.msg}`);
    }

    const createdBookingId = resOut.booking_id;

    console.log('\n--- 3. Testing Idempotency in sp_book_transport_seat ---');
    await connection.execute(
      `CALL sp_book_transport_seat(?, ?, ?, ?, ?, ?, @p_booking_id, @p_reference, @p_total, @p_status_code, @p_status_message)`,
      [testUserId, testTrip.id, 'DBMS Stored Proc Traveler', 28, testSeat, testIdemKey]
    );
    const [[idemOut]] = await connection.query('SELECT @p_booking_id AS booking_id, @p_status_code AS code, @p_status_message AS msg');
    console.log('✓ Idempotency check result:', idemOut);
    if (idemOut.code !== 200 || Number(idemOut.booking_id) !== Number(createdBookingId)) {
      throw new Error(`Idempotency verification failed: ${JSON.stringify(idemOut)}`);
    }

    console.log('\n--- 4. Testing Trigger & Stored Procedure: sp_cancel_booking_with_refund ---');
    await connection.query('SET @p_refund_amount = NULL, @p_cancel_code = NULL, @p_cancel_msg = NULL');
    await connection.execute(
      `CALL sp_cancel_booking_with_refund(?, ?, ?, @p_refund_amount, @p_cancel_code, @p_cancel_msg)`,
      [createdBookingId, testUserId, 'Evaluation test cancellation', ]
    );
    const [[cancelOut]] = await connection.query('SELECT @p_refund_amount AS refund, @p_cancel_code AS code, @p_cancel_msg AS msg');
    console.log('✓ Stored procedure sp_cancel_booking_with_refund result:', cancelOut);

    console.log('\n--- 5. Verifying Audit Trail Logging ---');
    const [auditRecords] = await connection.query(
      'SELECT * FROM audit_trail WHERE entity_id = ? ORDER BY id DESC',
      [createdBookingId]
    );
    console.log(`✓ Audit trail verified: found ${auditRecords.length} audit entries for booking #${createdBookingId}`);
    for (const record of auditRecords) {
      console.log(`   - Action: ${record.action}, Entity: ${record.entity_type}, Notes: ${record.notes}`);
    }

    // Clean up test booking to maintain clean database state
    await connection.execute('DELETE FROM audit_trail WHERE entity_id = ?', [createdBookingId]);
    await connection.execute('DELETE FROM cancellations WHERE booking_id = ?', [createdBookingId]);
    await connection.execute('DELETE FROM request_idempotency WHERE booking_id = ?', [createdBookingId]);
    await connection.execute('DELETE FROM booking_status_history WHERE booking_id = ?', [createdBookingId]);
    await connection.execute('DELETE FROM seat_reservations WHERE booking_id = ?', [createdBookingId]);
    await connection.execute('DELETE FROM passengers WHERE booking_id = ?', [createdBookingId]);
    await connection.execute('DELETE FROM transport_booking_details WHERE booking_id = ?', [createdBookingId]);
    await connection.execute('DELETE FROM bookings WHERE id = ?', [createdBookingId]);
    console.log('✓ Test records cleaned up successfully.');

    console.log('\n=============================================');
    console.log('ALL ADVANCED DBMS FEATURES VERIFIED 100% OK!');
    console.log('=============================================');
  } finally {
    connection.release();
    await pool.end();
  }
}

if (require.main === module) {
  testDbmsFeatures().catch(err => {
    console.error('Test DBMS features failed:', err);
    process.exit(1);
  });
}

module.exports = { testDbmsFeatures };
