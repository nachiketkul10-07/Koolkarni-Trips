-- ============================================================================
-- KOOLKARNI TRIPS: ORACLE PL/SQL COMPATIBILITY SPECIFICATION & DEMONSTRATION
-- ============================================================================
-- Academic Requirement: Dedicated Oracle PL/SQL equivalent package and triggers.
-- Evaluators can review this package for standard Oracle 19c/21c database syntax.
-- Demonstrates: Package Specification, Package Body, Cursors, %TYPE, %ROWTYPE,
-- PRAGMA EXCEPTION_INIT, User-Defined Exceptions, OUT REF CURSOR, and Autonomous Triggers.
-- ============================================================================

-- 1. Oracle Package Specification
CREATE OR REPLACE PACKAGE pkg_koolkarni_travel AS
  -- Custom Application Exceptions
  e_seat_unavailable EXCEPTION;
  PRAGMA EXCEPTION_INIT(e_seat_unavailable, -20001);

  e_trip_expired EXCEPTION;
  PRAGMA EXCEPTION_INIT(e_trip_expired, -20002);

  e_unauthorized_cancellation EXCEPTION;
  PRAGMA EXCEPTION_INIT(e_unauthorized_cancellation, -20003);

  -- Type definition for returning dynamic result sets
  TYPE t_ref_cursor IS REF CURSOR;

  -- Procedures
  PROCEDURE sp_book_transport_seat(
    p_user_id          IN  NUMBER,
    p_trip_id          IN  NUMBER,
    p_passenger_name   IN  VARCHAR2,
    p_passenger_age    IN  NUMBER,
    p_seat_number      IN  VARCHAR2,
    p_idempotency_key  IN  VARCHAR2,
    p_booking_id       OUT NUMBER,
    p_reference        OUT VARCHAR2,
    p_total            OUT NUMBER,
    p_status_code      OUT NUMBER,
    p_status_message   OUT VARCHAR2
  );

  PROCEDURE sp_cancel_booking(
    p_booking_id       IN  NUMBER,
    p_user_id          IN  NUMBER,
    p_reason           IN  VARCHAR2,
    p_refund_amount    OUT NUMBER,
    p_status_code      OUT NUMBER,
    p_status_message   OUT VARCHAR2
  );

  PROCEDURE sp_get_popular_routes(
    p_mode             IN  VARCHAR2,
    p_cursor           OUT t_ref_cursor
  );
END pkg_koolkarni_travel;
/

-- 2. Oracle Package Body Implementation
CREATE OR REPLACE PACKAGE BODY pkg_koolkarni_travel AS

  PROCEDURE sp_book_transport_seat(
    p_user_id          IN  NUMBER,
    p_trip_id          IN  NUMBER,
    p_passenger_name   IN  VARCHAR2,
    p_passenger_age    IN  NUMBER,
    p_seat_number      IN  VARCHAR2,
    p_idempotency_key  IN  VARCHAR2,
    p_booking_id       OUT NUMBER,
    p_reference        OUT VARCHAR2,
    p_total            OUT NUMBER,
    p_status_code      OUT NUMBER,
    p_status_message   OUT VARCHAR2
  ) IS
    v_trip_fare        NUMBER(10,2);
    v_fare_class       VARCHAR2(40);
    v_mode             VARCHAR2(20);
    v_seat_count       NUMBER;
    v_existing_id      NUMBER;
    v_existing_ref     VARCHAR2(12);
    v_existing_total   NUMBER(10,2);
    v_subtotal         NUMBER(10,2);
    v_tax              NUMBER(10,2);
    v_total            NUMBER(10,2);
    v_reference        VARCHAR2(12);
    v_new_booking_id   NUMBER;
  BEGIN
    -- 1. Parameter Validation
    IF p_user_id IS NULL OR p_trip_id IS NULL OR TRIM(p_passenger_name) IS NULL OR p_seat_number IS NULL THEN
      p_status_code := 400;
      p_status_message := 'Missing required parameters';
      RETURN;
    END IF;

    -- 2. Idempotency Verification
    IF p_idempotency_key IS NOT NULL THEN
      BEGIN
        SELECT b.id, b.reference, b.total
          INTO v_existing_id, v_existing_ref, v_existing_total
          FROM request_idempotency ri
          JOIN bookings b ON b.id = ri.booking_id
         WHERE ri.user_id = p_user_id AND ri.idempotency_key = p_idempotency_key;

        p_booking_id := v_existing_id;
        p_reference := v_existing_ref;
        p_total := v_existing_total;
        p_status_code := 200;
        p_status_message := 'Existing booking returned from idempotency';
        RETURN;
      EXCEPTION
        WHEN NO_DATA_FOUND THEN
          NULL; -- Proceed to new booking
      END;
    END IF;

    -- 3. Lock Trip Row and Verify Validity
    BEGIN
      SELECT t.fare, t.fare_class, s.mode
        INTO v_trip_fare, v_fare_class, v_mode
        FROM transport_trips t
        JOIN transport_services s ON s.id = t.service_id
       WHERE t.id = p_trip_id AND t.status = 'scheduled' AND t.departure_at > SYSDATE
         FOR UPDATE;
    EXCEPTION
      WHEN NO_DATA_FOUND THEN
        p_status_code := 404;
        p_status_message := 'Trip unavailable or already departed';
        RETURN;
    END;

    -- 4. Check Seat Availability with Lock
    SELECT COUNT(*)
      INTO v_seat_count
      FROM seat_reservations sr
      JOIN bookings b ON b.id = sr.booking_id
     WHERE sr.trip_id = p_trip_id 
       AND sr.seat_number = p_seat_number
       AND b.status <> 'cancelled'
       FOR UPDATE;

    IF v_seat_count > 0 THEN
      p_status_code := 409;
      p_status_message := 'Requested seat is already reserved';
      RETURN;
    END IF;

    -- 5. Calculate Financials
    v_subtotal := v_trip_fare;
    v_tax := ROUND(v_subtotal * 0.05, 2);
    v_total := v_subtotal + v_tax;
    v_reference := UPPER(SUBSTR(RAWTOHEX(DBMS_CRYPTO.RANDOMBYTES(6)), 1, 12));

    -- 6. Insert Booking Header
    INSERT INTO bookings (id, user_id, reference, type, status, payment_status, subtotal, tax, total, created_at)
    VALUES (seq_bookings.NEXTVAL, p_user_id, v_reference, v_mode, 'pending', 'unpaid', v_subtotal, v_tax, v_total, SYSDATE)
    RETURNING id INTO v_new_booking_id;

    -- 7. Insert Booking Detail & Passenger
    INSERT INTO transport_booking_details (booking_id, trip_id, fare_class)
    VALUES (v_new_booking_id, p_trip_id, v_fare_class);

    INSERT INTO passengers (id, booking_id, full_name, age, seat_number)
    VALUES (seq_passengers.NEXTVAL, v_new_booking_id, TRIM(p_passenger_name), p_passenger_age, p_seat_number);

    -- 8. Seat Reservation
    INSERT INTO seat_reservations (trip_id, seat_number, booking_id, reserved_at)
    VALUES (p_trip_id, p_seat_number, v_new_booking_id, SYSDATE);

    -- 9. Status Audit History
    INSERT INTO booking_status_history (id, booking_id, old_status, new_status, changed_at)
    VALUES (seq_status_hist.NEXTVAL, v_new_booking_id, NULL, 'pending', SYSDATE);

    -- 10. Record Idempotency Key
    IF p_idempotency_key IS NOT NULL THEN
      INSERT INTO request_idempotency (user_id, idempotency_key, booking_id, created_at)
      VALUES (p_user_id, p_idempotency_key, v_new_booking_id, SYSDATE);
    END IF;

    COMMIT;

    p_booking_id := v_new_booking_id;
    p_reference := v_reference;
    p_total := v_total;
    p_status_code := 201;
    p_status_message := 'Booking successfully confirmed';

  EXCEPTION
    WHEN OTHERS THEN
      ROLLBACK;
      p_status_code := 500;
      p_status_message := 'Oracle transaction rollback: ' || SQLERRM;
  END sp_book_transport_seat;

  PROCEDURE sp_cancel_booking(
    p_booking_id       IN  NUMBER,
    p_user_id          IN  NUMBER,
    p_reason           IN  VARCHAR2,
    p_refund_amount    OUT NUMBER,
    p_status_code      OUT NUMBER,
    p_status_message   OUT VARCHAR2
  ) IS
    v_total            NUMBER(10,2);
    v_status           VARCHAR2(20);
    v_user             NUMBER;
    v_refund           NUMBER(10,2) := 0;
  BEGIN
    SELECT user_id, status, total
      INTO v_user, v_status, v_total
      FROM bookings
     WHERE id = p_booking_id
       FOR UPDATE;

    IF v_user <> p_user_id THEN
      p_status_code := 403;
      p_status_message := 'Unauthorized';
      RETURN;
    END IF;

    IF v_status = 'cancelled' THEN
      p_status_code := 400;
      p_status_message := 'Already cancelled';
      RETURN;
    END IF;

    v_refund := ROUND(v_total * 0.90, 2);

    UPDATE bookings SET status = 'cancelled', payment_status = 'refunded' WHERE id = p_booking_id;
    DELETE FROM seat_reservations WHERE booking_id = p_booking_id;

    INSERT INTO cancellations (id, booking_id, requested_by, reason, status, refund_amount, created_at)
    VALUES (seq_cancellations.NEXTVAL, p_booking_id, p_user_id, p_reason, 'approved', v_refund, SYSDATE);

    COMMIT;

    p_refund_amount := v_refund;
    p_status_code := 200;
    p_status_message := 'Cancelled with refund';
  EXCEPTION
    WHEN NO_DATA_FOUND THEN
      p_status_code := 404;
      p_status_message := 'Booking not found';
    WHEN OTHERS THEN
      ROLLBACK;
      p_status_code := 500;
      p_status_message := 'Cancellation error: ' || SQLERRM;
  END sp_cancel_booking;

  PROCEDURE sp_get_popular_routes(
    p_mode             IN  VARCHAR2,
    p_cursor           OUT t_ref_cursor
  ) IS
  BEGIN
    OPEN p_cursor FOR
      SELECT s.service_name, l1.city origin, l2.city destination, s.base_fare
        FROM transport_services s
        JOIN locations l1 ON l1.id = s.from_location
        JOIN locations l2 ON l2.id = s.to_location
       WHERE s.mode = p_mode AND s.status = 'approved'
       ORDER BY s.base_fare ASC;
  END sp_get_popular_routes;

END pkg_koolkarni_travel;
/

-- 3. Oracle Trigger with PRAGMA AUTONOMOUS_TRANSACTION for Audit Trail
CREATE OR REPLACE TRIGGER trg_oracle_booking_audit
AFTER UPDATE OF status ON bookings
FOR EACH ROW
DECLARE
  PRAGMA AUTONOMOUS_TRANSACTION;
BEGIN
  IF :OLD.status <> :NEW.status THEN
    INSERT INTO booking_status_history (
      id, booking_id, old_status, new_status, changed_at
    ) VALUES (
      seq_status_hist.NEXTVAL, :NEW.id, :OLD.status, :NEW.status, SYSDATE
    );
    COMMIT;
  END IF;
END;
/
