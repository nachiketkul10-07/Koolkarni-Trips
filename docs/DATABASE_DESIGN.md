# Koolkarni Trips database design

MySQL 8/InnoDB schema is versioned in `database/migrations/001_initial.sql` through `013_local_catalog.sql`. Migration execution records applied filenames in `schema_migrations`, orders numeric versions and handles stored-routine delimiters. The optional legacy fixtures are isolated behind `seed:fixtures`; the offline catalogue uses `backend/seed-local-inventory.js` and separate `data_source='internal'` classification.

## Main relations and ownership

- `roles`, `users`, `user_profiles`, `operator_profiles`, `operator_applications`, `login_events`: identity and approval. Password KDF hashes live only on users; security events store a hash of the login identifier, never a password.
- `countries`, `states`, `locations`, `terminals`: shared geography and airport/rail/bus terminals. A location is uniquely identified by city/state/country and state points to country.
- `providers` -> `transport_services` -> `transport_trips`: provider, reusable bus/train/flight service and dated departure are separate relations. Each trip has fare/capacity and `trip_seats`.
- `seat_reservations` has a composite trip/seat primary key, so two active reservations cannot own the same seat. Booking creation locks the trip row, checks available seats and writes reservation and passenger rows in one transaction.
- `hotels`, `room_types`, `amenities`, `hotel_amenities`: lodging properties, inventory-bearing room types and normalized amenity links. A room-type's inventory is total rooms; `hotel_booking_details` records stay ranges. Availability is derived for every overlapping date. Creation locks the room type and checks complete-stay occupancy before writing.
- Internal catalogue additions: `transport_services.data_source='internal'` separates Koolkarni-managed sample schedules from operator inventory; `internal_key` values make service upserts deterministic. `transport_trips.internal_key` stores date-specific departures materialized from a local service only when a date is searched. `hotel_images` maps a property to a relative local file and states whether it is representative. `local_catalog_runs` records repeatable generation history. These local listings are explicitly not external service/property identities.
- `bookings` is the parent for transport and hotel detail rows. It owns a unique reference, traveler, status, payment status and DECIMAL total. `passengers` and `hotel_guests` store booking-specific traveler names. `payments`, `refunds`, `cancellations`, `cancellation_policies`, and `booking_status_history` store payment lifecycle and audit history.
- `operator_submissions`, `admin_audit_log`, `feedback`, `hotel_reviews`, and `request_idempotency` support workflow, moderation, user feedback, and safe retry behavior.

## Keys and integrity

Primary keys are surrogate numeric IDs except `roles.id`, `trip_seats(trip_id,seat_number)`, `seat_reservations(trip_id,seat_number)`, and `request_idempotency(user_id,idempotency_key)`. Candidate keys include user username/email, provider service code, booking reference, terminal code and refund/payment transaction references. Foreign keys prevent orphan records. Cascades are used for dependent profile, seat, and booking detail data; historical bookings restrict user deletion. CHECK constraints validate fare/total ranges, occupancy, and time ordering. Indexes cover route lookup, date schedules, hotel destination, booking ownership and status, overlapping stays, operator review queues and audit history.

## Normalization and functional dependencies

Core entities are in 3NF. Representative dependencies: `user_id -> name,email,phone,role`; `(provider_id, service_code) -> transport service fields`; `trip_id -> service_id, departure, arrival, fare, capacity`; `hotel_id -> provider, location, address`; `(hotel_id,room_type_name) -> capacity, rate, inventory`; `booking_id -> user, reference, type, status, totals`; and `transaction_ref -> payment`. City/state/country and provider data are not copied into each trip. Stay inventory is a derived sum of non-cancelled overlapping detail records rather than a duplicated daily count. `hotels.rating` is a cached aggregate refreshed after a review; the source reviews remain normalized and authoritative.

## Transactions, routines, views and trigger

Express booking creation starts a transaction, locks the selected inventory row, verifies totals and occupancy, writes the parent/detail/passenger/seat/idempotency/history records, then commits. Errors roll back. `local-payment-routes.js` exposes a no-charge test payment only for internal catalog reservations in non-production; its transaction updates booking/payment status and records a `mode='demo'` payment. Cancellations of these local test payments record local test refunds, not movement of money. Production booking/payment still needs an authorized gateway/provider. External operators are not reported as reserved unless their actual inventory and approval records match.

The database includes `booking_summary`, `revenue_summary`, and `operator_performance` views; procedures `get_trip_availability`, `get_user_booking_summary`, and `get_revenue_by_type`; and an `AFTER UPDATE` trigger that records booking-status changes. The trigger records history only; Express owns booking decisions. `database/queries.sql` demonstrates joins, aggregates, subqueries, CTEs, window functions, `EXPLAIN`, transaction rollback, and DCL references.

## Privileges and query plans

Run migrations with a schema administrator, then run the web service under a dedicated application account. `database/users.sql` shows least-privilege `CREATE USER`, `GRANT`, `REVOKE`, and `SHOW GRANTS` syntax. Do not place setup credentials in the app configuration. `EXPLAIN` examples in `queries.sql` correspond to `ix_trip_search`, `ix_service_route`, `ix_hotel_destination`, and booking/date indexes; compare estimated rows before and after schema/index changes.

## Documented tradeoffs

There is no per-day hotel stock table: locking the room type row and calculating date-range overlap gives one authoritative inventory count without storing redundant daily balances. The `booking_summary` and reporting views are derived. `hotels.rating` is denormalized only as a display cache. Provider-owned submissions use a typed `listing_type`/`listing_id` pair because a submission can refer to either hotel or transport tables; review code validates and updates the corresponding concrete relation.
