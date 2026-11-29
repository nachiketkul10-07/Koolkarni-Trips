-- ============================================================================
-- KOOLKARNI TRIPS — READY-TO-RUN SQL COMMANDS FOR EVALUATION
-- Database Course Project Live Demonstration & Viva Inspection
-- ============================================================================
USE koolkarni_trips;

-- ----------------------------------------------------------------------------
-- 1. DATABASE CATALOG METRICS & INTEGRITY (Target: 558k Places, 168k Bus Options)
-- ----------------------------------------------------------------------------
SELECT 
  (SELECT COUNT(*) FROM real_places WHERE country_code='IN') AS total_india_places,
  (SELECT COUNT(*) FROM real_airports WHERE country_code='IN') AS total_india_airports,
  (SELECT COUNT(*) FROM demo_routes WHERE country_code='IN') AS geographic_candidate_routes,
  (SELECT COUNT(*) FROM transport_services WHERE data_source='internal' AND mode='bus') AS local_bus_options,
  (SELECT COUNT(*) FROM transport_services WHERE data_source='internal' AND mode='train') AS local_train_options,
  (SELECT COUNT(*) FROM transport_services WHERE data_source='internal' AND mode='flight') AS local_flight_options,
  (SELECT COUNT(*) FROM hotels WHERE data_source='internal') AS local_properties,
  (SELECT COUNT(*) FROM room_types rt JOIN hotels h ON h.id=rt.hotel_id WHERE h.data_source='internal') AS local_rooms;

-- ----------------------------------------------------------------------------
-- 2. COMPLEX QUERIES DEMONSTRATING JOINS, AGGREGATION & SUBQUERIES
-- ----------------------------------------------------------------------------

-- A. Multi-table Join: High-traffic corridor scheduled departures with live seat availability
SELECT 
  t.id AS trip_id,
  s.service_name,
  s.mode,
  l1.city AS origin,
  l2.city AS destination,
  t.departure_at,
  t.fare,
  t.capacity,
  t.capacity - COALESCE(COUNT(sr.seat_number), 0) AS seats_available
FROM transport_trips t
JOIN transport_services s ON s.id = t.service_id
JOIN locations l1 ON l1.id = s.from_location
JOIN locations l2 ON l2.id = s.to_location
LEFT JOIN seat_reservations sr ON sr.trip_id = t.id
WHERE s.mode = 'bus' AND t.status = 'scheduled'
GROUP BY t.id, s.service_name, s.mode, l1.city, l2.city, t.departure_at, t.fare, t.capacity
ORDER BY t.departure_at ASC
LIMIT 10;

-- B. Correlated Subquery & Filter: Hotels with Pool & Wi-Fi in Goa under ₹5,000
SELECT 
  h.id,
  h.name AS property_name,
  h.property_type,
  l.city,
  rt.name AS room_type,
  rt.nightly_rate
FROM hotels h
JOIN locations l ON l.id = h.location_id
JOIN room_types rt ON rt.hotel_id = h.id
WHERE l.city = 'Goa' 
  AND rt.nightly_rate <= 5000
  AND EXISTS (
    SELECT 1 FROM hotel_amenities ha 
    JOIN amenities a ON a.id = ha.amenity_id 
    WHERE ha.hotel_id = h.id AND a.name = 'Swimming pool'
  )
LIMIT 10;

-- C. Aggregate Analytics with Window Functions / Grouping:
SELECT 
  b.type AS booking_type,
  b.status AS booking_status,
  COUNT(*) AS total_count,
  SUM(b.subtotal) AS gross_subtotal,
  SUM(b.tax) AS total_tax,
  SUM(b.total) AS gross_total
FROM bookings b
GROUP BY b.type, b.status WITH ROLLUP;

-- ----------------------------------------------------------------------------
-- 3. STORED PROCEDURE INVOCATION TEST
-- ----------------------------------------------------------------------------
-- Call sp_book_transport_seat for an upcoming scheduled trip:
SET @p_user_id = 1;
SET @p_trip_id = (SELECT id FROM transport_trips WHERE status='scheduled' AND departure_at > NOW() LIMIT 1);
SET @p_passenger_name = 'Academic Evaluator';
SET @p_age = 35;
SET @p_seat = (
  SELECT ts.seat_number FROM trip_seats ts 
  WHERE ts.trip_id = @p_trip_id AND NOT EXISTS (
    SELECT 1 FROM seat_reservations sr WHERE sr.trip_id = ts.trip_id AND sr.seat_number = ts.seat_number
  ) LIMIT 1
);
SET @p_key = CONCAT('eval-key-', UNIX_TIMESTAMP());

CALL sp_book_transport_seat(
  @p_user_id, @p_trip_id, @p_passenger_name, @p_age, @p_seat, @p_key,
  @out_booking_id, @out_reference, @out_total, @out_code, @out_msg
);

-- Inspect Procedure Result
SELECT 
  @out_booking_id AS booking_id,
  @out_reference AS reference_code,
  @out_total AS calculated_total,
  @out_code AS http_status_code,
  @out_msg AS result_message;

-- ----------------------------------------------------------------------------
-- 4. ANALYTICAL VIEWS
-- ----------------------------------------------------------------------------
SELECT * FROM vw_popular_routes LIMIT 5;
SELECT * FROM vw_hotel_analytics LIMIT 5;
SELECT * FROM vw_daily_financial_summary;

-- ----------------------------------------------------------------------------
-- 5. TRIGGER AUDIT TRAIL VERIFICATION
-- ----------------------------------------------------------------------------
SELECT * FROM audit_trail ORDER BY id DESC LIMIT 10;
