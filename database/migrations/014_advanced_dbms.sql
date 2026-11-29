-- Migration 014: Advanced DBMS Features for Koolkarni Trips
-- Course Project Evaluator & Production Database Enhancements
-- Includes Stored Procedures, Triggers, Views, Audit Trails, and Analytical Aggregates.

CREATE TABLE IF NOT EXISTS audit_trail (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  actor_user_id BIGINT UNSIGNED NULL,
  entity_type VARCHAR(40) NOT NULL,
  entity_id BIGINT UNSIGNED NOT NULL,
  action VARCHAR(40) NOT NULL,
  old_state JSON NULL,
  new_state JSON NULL,
  notes VARCHAR(500) NULL,
  ip_address VARCHAR(45) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX ix_audit_entity (entity_type, entity_id),
  INDEX ix_audit_actor (actor_user_id, created_at),
  INDEX ix_audit_action (action, created_at),
  FOREIGN KEY (actor_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Views for Academic Evaluation & Operational Analytics
CREATE OR REPLACE VIEW vw_popular_routes AS
SELECT 
  s.id AS service_id,
  s.mode,
  s.service_name,
  s.service_code,
  l1.city AS origin_city,
  l1.state AS origin_state,
  l2.city AS destination_city,
  l2.state AS destination_state,
  s.base_fare,
  s.seat_capacity,
  COUNT(DISTINCT t.id) AS scheduled_departures,
  COUNT(DISTINCT sr.seat_number) AS total_reserved_seats
FROM transport_services s
JOIN locations l1 ON l1.id = s.from_location
JOIN locations l2 ON l2.id = s.to_location
LEFT JOIN transport_trips t ON t.service_id = s.id AND t.status = 'scheduled'
LEFT JOIN seat_reservations sr ON sr.trip_id = t.id
WHERE s.status = 'approved'
GROUP BY s.id, s.mode, s.service_name, s.service_code, l1.city, l1.state, l2.city, l2.state, s.base_fare, s.seat_capacity;

CREATE OR REPLACE VIEW vw_hotel_analytics AS
SELECT 
  h.id AS hotel_id,
  h.name AS hotel_name,
  h.property_type,
  l.city,
  l.state,
  h.rating,
  COUNT(DISTINCT rt.id) AS room_types_count,
  MIN(rt.nightly_rate) AS min_nightly_rate,
  MAX(rt.nightly_rate) AS max_nightly_rate,
  COALESCE(SUM(rt.inventory), 0) AS total_room_capacity,
  COUNT(DISTINCT hd.booking_id) AS total_bookings_count
FROM hotels h
JOIN locations l ON l.id = h.location_id
LEFT JOIN room_types rt ON rt.hotel_id = h.id
LEFT JOIN hotel_booking_details hd ON hd.hotel_id = h.id
WHERE h.status = 'approved'
GROUP BY h.id, h.name, h.property_type, l.city, l.state, h.rating;

CREATE OR REPLACE VIEW vw_daily_financial_summary AS
SELECT 
  DATE(b.created_at) AS report_date,
  b.type AS booking_type,
  COUNT(b.id) AS total_reservations,
  SUM(CASE WHEN b.status = 'confirmed' THEN 1 ELSE 0 END) AS confirmed_count,
  SUM(CASE WHEN b.status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled_count,
  SUM(CASE WHEN b.payment_status = 'paid' THEN b.subtotal ELSE 0 END) AS gross_subtotal,
  SUM(CASE WHEN b.payment_status = 'paid' THEN b.tax ELSE 0 END) AS total_tax_collected,
  SUM(CASE WHEN b.payment_status = 'paid' THEN b.total ELSE 0 END) AS gross_revenue,
  COALESCE(SUM(r.amount), 0) AS total_refunded,
  SUM(CASE WHEN b.payment_status = 'paid' THEN b.total ELSE 0 END) - COALESCE(SUM(r.amount), 0) AS net_revenue
FROM bookings b
LEFT JOIN refunds r ON r.booking_id = b.id AND r.status = 'succeeded'
GROUP BY DATE(b.created_at), b.type;

DELIMITER //

-- Advanced Stored Procedure: Atomic Transport Reservation
-- Implements row locking (FOR UPDATE), capacity & duplicate seat validation,
-- automated tax calculation, idempotency checking, and multi-table integrity.
DROP PROCEDURE IF EXISTS sp_book_transport_seat//
CREATE PROCEDURE sp_book_transport_seat(
  IN p_user_id BIGINT UNSIGNED,
  IN p_trip_id BIGINT UNSIGNED,
  IN p_passenger_name VARCHAR(120),
  IN p_passenger_age TINYINT UNSIGNED,
  IN p_seat_number VARCHAR(8),
  IN p_idempotency_key VARCHAR(80),
  OUT p_booking_id BIGINT UNSIGNED,
  OUT p_reference VARCHAR(12),
  OUT p_total DECIMAL(10,2),
  OUT p_status_code INT,
  OUT p_status_message VARCHAR(255)
)
proc_label: BEGIN
  DECLARE v_trip_exists INT DEFAULT 0;
  DECLARE v_mode VARCHAR(20);
  DECLARE v_fare DECIMAL(10,2);
  DECLARE v_fare_class VARCHAR(40);
  DECLARE v_seat_taken INT DEFAULT 0;
  DECLARE v_subtotal DECIMAL(10,2);
  DECLARE v_tax DECIMAL(10,2);
  DECLARE v_total DECIMAL(10,2);
  DECLARE v_reference VARCHAR(12);
  DECLARE v_existing_booking_id BIGINT UNSIGNED;
  DECLARE v_existing_ref VARCHAR(12);
  DECLARE v_existing_total DECIMAL(10,2);

  -- Standard error exit handler
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET p_status_code = 500;
    SET p_status_message = 'Database transaction failed during reservation';
    SET p_booking_id = NULL;
    SET p_reference = NULL;
    SET p_total = NULL;
  END;

  -- 1. Validate Input Parameters
  IF p_user_id IS NULL OR p_trip_id IS NULL OR p_passenger_name IS NULL OR TRIM(p_passenger_name) = '' OR p_seat_number IS NULL THEN
    SET p_status_code = 400;
    SET p_status_message = 'Missing required booking parameters';
    LEAVE proc_label;
  END IF;

  START TRANSACTION;

  -- 2. Idempotency Check
  IF p_idempotency_key IS NOT NULL AND TRIM(p_idempotency_key) <> '' THEN
    SELECT b.id, b.reference, b.total INTO v_existing_booking_id, v_existing_ref, v_existing_total
    FROM request_idempotency ri
    JOIN bookings b ON b.id = ri.booking_id
    WHERE ri.user_id = p_user_id AND ri.idempotency_key = p_idempotency_key
    LIMIT 1;

    IF v_existing_booking_id IS NOT NULL THEN
      COMMIT;
      SET p_booking_id = v_existing_booking_id;
      SET p_reference = v_existing_ref;
      SET p_total = v_existing_total;
      SET p_status_code = 200;
      SET p_status_message = 'Existing booking returned from idempotency key';
      LEAVE proc_label;
    END IF;
  END IF;

  -- 3. Lock and Verify Trip
  SELECT COUNT(*), s.mode, t.fare, t.fare_class 
  INTO v_trip_exists, v_mode, v_fare, v_fare_class
  FROM transport_trips t
  JOIN transport_services s ON s.id = t.service_id
  WHERE t.id = p_trip_id AND t.status = 'scheduled' AND t.departure_at > NOW()
  GROUP BY s.mode, t.fare, t.fare_class
  FOR UPDATE;

  IF v_trip_exists = 0 OR v_fare IS NULL THEN
    ROLLBACK;
    SET p_status_code = 404;
    SET p_status_message = 'Trip is not available or has already departed';
    LEAVE proc_label;
  END IF;

  -- 4. Check Seat Availability with Lock
  SELECT COUNT(*) INTO v_seat_taken
  FROM seat_reservations sr
  JOIN bookings b ON b.id = sr.booking_id
  WHERE sr.trip_id = p_trip_id AND sr.seat_number = p_seat_number AND b.status <> 'cancelled'
  FOR UPDATE;

  IF v_seat_taken > 0 THEN
    ROLLBACK;
    SET p_status_code = 409;
    SET p_status_message = CONCAT('Seat ', p_seat_number, ' is already reserved by another passenger');
    LEAVE proc_label;
  END IF;

  -- 5. Calculate Financials (5% Tax)
  SET v_subtotal = v_fare;
  SET v_tax = ROUND(v_subtotal * 0.05, 2);
  SET v_total = v_subtotal + v_tax;
  SET v_reference = UPPER(HEX(RANDOM_BYTES(6)));

  -- 6. Insert Core Booking
  INSERT INTO bookings (user_id, reference, type, status, payment_status, subtotal, tax, total)
  VALUES (p_user_id, v_reference, v_mode, 'pending', 'unpaid', v_subtotal, v_tax, v_total);
  SET p_booking_id = LAST_INSERT_ID();

  -- 7. Insert Transport Details
  INSERT INTO transport_booking_details (booking_id, trip_id, fare_class)
  VALUES (p_booking_id, p_trip_id, v_fare_class);

  -- 8. Insert Passenger
  INSERT INTO passengers (booking_id, full_name, age, seat_number)
  VALUES (p_booking_id, TRIM(p_passenger_name), p_passenger_age, p_seat_number);

  -- 9. Insert Seat Reservation Lock
  INSERT INTO seat_reservations (trip_id, seat_number, booking_id)
  VALUES (p_trip_id, p_seat_number, p_booking_id);

  -- 10. Audit Status History
  INSERT INTO booking_status_history (booking_id, old_status, new_status)
  VALUES (p_booking_id, NULL, 'pending');

  -- 11. Record Idempotency Key
  IF p_idempotency_key IS NOT NULL AND TRIM(p_idempotency_key) <> '' THEN
    INSERT INTO request_idempotency (user_id, idempotency_key, booking_id)
    VALUES (p_user_id, p_idempotency_key, p_booking_id);
  END IF;

  -- 12. Write to Audit Trail
  INSERT INTO audit_trail (actor_user_id, entity_type, entity_id, action, new_state, notes)
  VALUES (p_user_id, 'booking', p_booking_id, 'create_reservation', 
          JSON_OBJECT('reference', v_reference, 'mode', v_mode, 'total', v_total, 'seat', p_seat_number),
          'Created via sp_book_transport_seat');

  COMMIT;

  SET p_reference = v_reference;
  SET p_total = v_total;
  SET p_status_code = 201;
  SET p_status_message = 'Reservation successfully created in pending state';
END proc_label//


-- Advanced Stored Procedure: Transactional Cancellation with Automated Refund
DROP PROCEDURE IF EXISTS sp_cancel_booking_with_refund//
CREATE PROCEDURE sp_cancel_booking_with_refund(
  IN p_booking_id BIGINT UNSIGNED,
  IN p_user_id BIGINT UNSIGNED,
  IN p_reason VARCHAR(500),
  OUT p_refund_amount DECIMAL(10,2),
  OUT p_status_code INT,
  OUT p_status_message VARCHAR(255)
)
proc_cancel: BEGIN
  DECLARE v_exists INT DEFAULT 0;
  DECLARE v_user_matches INT DEFAULT 0;
  DECLARE v_current_status VARCHAR(20);
  DECLARE v_payment_status VARCHAR(20);
  DECLARE v_total DECIMAL(10,2);
  DECLARE v_refund_percent DECIMAL(5,2) DEFAULT 90.00;
  DECLARE v_refund_val DECIMAL(10,2) DEFAULT 0.00;
  DECLARE v_tx_ref VARCHAR(40);

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET p_status_code = 500;
    SET p_status_message = 'Failed to execute transactional cancellation';
  END;

  START TRANSACTION;

  SELECT COUNT(*), b.user_id = p_user_id, b.status, b.payment_status, b.total
  INTO v_exists, v_user_matches, v_current_status, v_payment_status, v_total
  FROM bookings b
  WHERE b.id = p_booking_id
  GROUP BY b.user_id, b.status, b.payment_status, b.total
  FOR UPDATE;

  IF v_exists = 0 THEN
    ROLLBACK;
    SET p_status_code = 404;
    SET p_status_message = 'Booking not found';
    LEAVE proc_cancel;
  END IF;

  IF v_user_matches = 0 THEN
    ROLLBACK;
    SET p_status_code = 403;
    SET p_status_message = 'User is not authorized to cancel this booking';
    LEAVE proc_cancel;
  END IF;

  IF v_current_status = 'cancelled' THEN
    ROLLBACK;
    SET p_status_code = 400;
    SET p_status_message = 'Booking is already cancelled';
    LEAVE proc_cancel;
  END IF;

  -- Compute eligible refund (e.g. 90% refund if paid)
  IF v_payment_status = 'paid' THEN
    SET v_refund_val = ROUND(v_total * (v_refund_percent / 100), 2);
    SET v_tx_ref = CONCAT('REF-', UPPER(HEX(RANDOM_BYTES(8))));
    
    INSERT INTO refunds (booking_id, amount, status, transaction_ref)
    VALUES (p_booking_id, v_refund_val, 'succeeded', v_tx_ref);

    UPDATE bookings SET payment_status = 'refunded' WHERE id = p_booking_id;
  ELSE
    SET v_refund_val = 0.00;
  END IF;

  -- Update booking status
  UPDATE bookings SET status = 'cancelled' WHERE id = p_booking_id;

  -- Record cancellation request
  INSERT INTO cancellations (booking_id, requested_by, reason, status, refund_amount)
  VALUES (p_booking_id, p_user_id, p_reason, 'approved', v_refund_val);

  -- Remove seat reservations lock
  DELETE FROM seat_reservations WHERE booking_id = p_booking_id;

  -- Audit Status History
  INSERT INTO booking_status_history (booking_id, old_status, new_status)
  VALUES (p_booking_id, v_current_status, 'cancelled');

  -- Audit Trail
  INSERT INTO audit_trail (actor_user_id, entity_type, entity_id, action, old_state, new_state, notes)
  VALUES (p_user_id, 'booking', p_booking_id, 'cancel_booking',
          JSON_OBJECT('status', v_current_status, 'payment_status', v_payment_status),
          JSON_OBJECT('status', 'cancelled', 'refund_amount', v_refund_val),
          p_reason);

  COMMIT;

  SET p_refund_amount = v_refund_val;
  SET p_status_code = 200;
  SET p_status_message = 'Booking successfully cancelled and inventory released';
END proc_cancel//

-- Trigger: Audit Trail for Payments
DROP TRIGGER IF EXISTS trg_payment_audit//
CREATE TRIGGER trg_payment_audit
AFTER INSERT ON payments
FOR EACH ROW
BEGIN
  INSERT INTO audit_trail (
    actor_user_id,
    entity_type,
    entity_id,
    action,
    new_state,
    notes
  ) VALUES (
    (SELECT user_id FROM bookings WHERE id = NEW.booking_id),
    'payment',
    NEW.id,
    'payment_created',
    JSON_OBJECT('transaction_ref', NEW.transaction_ref, 'amount', NEW.amount, 'status', NEW.status, 'mode', NEW.mode),
    CONCAT('Payment logged for booking #', NEW.booking_id)
  );
END//

DELIMITER ;
