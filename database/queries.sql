-- Koolkarni Trips DBMS laboratory query set (MySQL 8)
-- DDL: database/migrations/*.sql. DML examples follow. Values are illustrative.

-- DML: update, insert and delete (use a test schema/transaction in a viva).
UPDATE users SET phone='+91-9000000000' WHERE username='demo-traveler';
INSERT INTO feedback(user_id,rating,comments) SELECT id,5,'Great trip' FROM users WHERE username='demo-traveler';
DELETE FROM login_events WHERE succeeded=0 AND created_at<NOW()-INTERVAL 365 DAY;

-- DQL / INNER JOIN: upcoming trips with service, provider, city and seat availability.
SELECT s.mode,s.service_name,p.name provider,origin.city source,dest.city destination,
       t.departure_at,t.arrival_at,t.fare_class,t.fare,t.capacity-COUNT(sr.seat_number) seats_left
FROM transport_trips t JOIN transport_services s ON s.id=t.service_id
JOIN providers p ON p.id=s.provider_id JOIN locations origin ON origin.id=s.from_location
JOIN locations dest ON dest.id=s.to_location LEFT JOIN seat_reservations sr ON sr.trip_id=t.id
LEFT JOIN bookings b ON b.id=sr.booking_id AND b.status<>'cancelled'
WHERE t.departure_at>NOW() AND s.status='approved' AND p.status='approved'
GROUP BY t.id,s.mode,s.service_name,p.name,origin.city,dest.city,t.departure_at,t.arrival_at,t.fare_class,t.fare,t.capacity;

-- LEFT JOIN: keep users with zero bookings in the report.
SELECT u.username,COUNT(b.id) bookings,COALESCE(SUM(CASE WHEN b.payment_status='paid' THEN b.total END),0) paid_total
FROM users u LEFT JOIN bookings b ON b.user_id=u.id GROUP BY u.id,u.username;

-- Aggregation: COUNT, SUM, AVG, GROUP BY and HAVING.
SELECT type,COUNT(*) booking_count,AVG(total) average_total,
       SUM(CASE WHEN payment_status IN ('paid','partially_refunded') THEN total ELSE 0 END) paid_volume
FROM bookings GROUP BY type HAVING COUNT(*)>=1;

-- Self-join on the location dimension: distinct same-state travel pairs.
SELECT a.city origin,b.city destination,a.state
FROM locations a JOIN locations b ON a.state_id=b.state_id AND a.id<b.id ORDER BY a.state,a.city,b.city;

-- Correlated subquery: room types with availability for the entire requested stay.
SELECT rt.id,rt.name,rt.inventory-COALESCE((SELECT SUM(hd.rooms) FROM hotel_booking_details hd
 JOIN bookings b ON b.id=hd.booking_id WHERE hd.room_type_id=rt.id AND b.status<>'cancelled'
 AND hd.check_in<'2027-01-10' AND hd.check_out>'2027-01-06'),0) rooms_available
FROM room_types rt WHERE rt.inventory>COALESCE((SELECT SUM(hd.rooms) FROM hotel_booking_details hd
 JOIN bookings b ON b.id=hd.booking_id WHERE hd.room_type_id=rt.id AND b.status<>'cancelled'
 AND hd.check_in<'2027-01-10' AND hd.check_out>'2027-01-06'),0);

-- EXISTS / NOT EXISTS: hotels with published reviews; trips with no seat reservations yet.
SELECT h.name FROM hotels h WHERE EXISTS(SELECT 1 FROM hotel_reviews r WHERE r.hotel_id=h.id AND r.status='published');
SELECT t.id FROM transport_trips t WHERE NOT EXISTS(SELECT 1 FROM seat_reservations sr WHERE sr.trip_id=t.id);

-- CTE and window ranking: top revenue-generating transport routes by mode.
WITH route_sales AS (SELECT s.mode,l1.city source,l2.city destination,COUNT(b.id) bookings,
 SUM(CASE WHEN b.payment_status IN ('paid','partially_refunded') THEN b.total ELSE 0 END) revenue
 FROM transport_services s JOIN locations l1 ON l1.id=s.from_location JOIN locations l2 ON l2.id=s.to_location
 JOIN transport_trips t ON t.service_id=s.id LEFT JOIN transport_booking_details d ON d.trip_id=t.id
 LEFT JOIN bookings b ON b.id=d.booking_id GROUP BY s.mode,l1.city,l2.city)
SELECT *,DENSE_RANK() OVER(PARTITION BY mode ORDER BY revenue DESC) mode_rank FROM route_sales;

-- Hotel rating report.
SELECT l.city,COUNT(DISTINCT h.id) properties,AVG(r.rating) average_review
FROM locations l JOIN hotels h ON h.location_id=l.id LEFT JOIN hotel_reviews r ON r.hotel_id=h.id AND r.status='published'
GROUP BY l.city HAVING COUNT(DISTINCT h.id)>0 ORDER BY average_review DESC;

-- Views and procedures: use SELECT * FROM booking_summary / revenue_summary / operator_performance;
-- CALL get_trip_availability(1); CALL get_user_booking_summary(1); CALL get_revenue_by_type('2026-10-01','2026-10-31');

-- EXPLAIN search path, compare plans before/after indexes in DATABASE_DESIGN.md.
EXPLAIN SELECT id,departure_at,fare FROM transport_trips WHERE service_id=1 AND status='scheduled' AND departure_at>NOW() ORDER BY departure_at;
EXPLAIN SELECT id,name FROM hotels WHERE status='approved' AND location_id=1;

-- TCL demonstration: rollback removes the test row, commit persists it.
START TRANSACTION;
INSERT INTO feedback(user_id,rating,comments) SELECT id,4,'Rollback demonstration' FROM users WHERE username='demo-traveler';
ROLLBACK;
START TRANSACTION;
UPDATE bookings SET status='cancelled' WHERE reference='REPLACE_WITH_TEST_REFERENCE' AND status='pending';
COMMIT;

-- DCL: see database/users.sql for CREATE USER, GRANT and REVOKE examples.
