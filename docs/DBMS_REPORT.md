# DBMS Course Report — Koolkarni Trips

**Updated:** 27 October 2026

## Overview

Koolkarni Trips is a Node.js/Express and MySQL 8 travel catalog and internal reservation coursework application. It contains geographic reference data, internally managed transport and stay inventory, traveler accounts, booking flows, operator/admin workflows, and an optional natural-language assistant. It is designed to run locally using MySQL and local images.

Internal catalog departures and properties are application-managed records. They are not evidence of a live external operator schedule, airline ticket, room quote, or independent hotel listing. A local test settlement does not charge money and does not issue a carrier or hotel-provider confirmation.

## Architecture and data flow

- The vanilla HTML/CSS/JavaScript frontend uses same-origin `/api/v1` APIs.
- Express validates requests, applies role/ownership checks, and uses mysql2 prepared queries.
- MySQL stores normalized geography, services, dated departures, seats, properties, room types, bookings, guests/passengers, payments, cancellations/refunds, and status history.
- Reference places and airports are imported from local GeoNames and OurAirports seed files; they are not schedules.
- Local inventory creation is repeatable and keyed. Search creates only eligible local departure instances for the requested date; route candidate records are separate from departures.
- Images are served from `/images/`. Property mappings mark images representative where they do not depict an exact property.
- Optional provider and AI integrations are opt-in using `ENABLE_EXTERNAL_PROVIDERS` and `ENABLE_EXTERNAL_AI`. Default local catalog searches do not require those providers.

## Relational design and integrity

Migrations `001_initial.sql` through `013_local_catalog.sql` define the current schema; `schema_migrations` records applied versions. The ER model is in [ER_DIAGRAM.md](ER_DIAGRAM.md), and [DATABASE_DESIGN.md](DATABASE_DESIGN.md) describes the implementation details.

The schema separates reusable `transport_services` from dated `transport_trips`, and `hotels` from inventory-bearing `room_types`. `bookings` is the unified parent row with transport or stay detail rows. Shared city, state, country, provider, service, room, and amenity facts are stored once. Booking-specific traveler data belongs to passenger/guest relations.

Primary/foreign keys, unique source identifiers, route and lookup indexes, candidate constraints, and check constraints protect important relationships. `request_idempotency` prevents repeat client requests from creating duplicate bookings. Seat reservations use trip/seat uniqueness. Hotel availability is derived from active bookings overlapping the requested stay, rather than a second mutable daily-inventory counter.

## Transactions, procedures, views and trigger

Booking creation runs a transaction, locks the requested trip or room type, checks seat/room inventory and guest capacity, calculates totals from database rates, writes booking details and status history, and commits; errors roll back. The local no-charge payment test path updates a local internal reservation only and is disabled in production. Cancellation records local cancellation/refund status; it does not represent a real refund.

The migrations define the `booking_summary`, `revenue_summary`, and `operator_performance` views; procedures `get_trip_availability`, `get_user_booking_summary`, and `get_revenue_by_type`; and `booking_status_audit` trigger. Reporting counts paid records only for revenue. See [DATABASE_DESIGN.md](DATABASE_DESIGN.md) and [../database/queries.sql](../database/queries.sql) for query/index rationale and examples.

## Current offline catalog snapshot

The latest GeoNames/OurAirports validator reported 722,461 populated-place rows (558,013 Indian), 48,105 airport rows (320 Indian), and 921,199 aliases. It verified 3,345,720 directional geographic candidate routes, all seven required major corridors, and zero cross-country violations in its 10,000-edge sample. Forty-three India locations are isolated; zero are classified as major. The local inventory validator reported 1,200 bus routes with 12,000 options, 724 train options, 1,078 flight options, 2,250 properties, 4,500 rooms, and 9,065 image mappings. It found no missing image files, unsafe paths, or bus route below ten options. Candidate routes and internally managed inventory are not external service coverage.

## Verification

The complete test suite passed 37 tests, including MySQL-backed flight reservation and details, checkout sign-in return handling, amenity filtering, date/guest changes, local image fetch, concurrent seat reservation, idempotent retry, no-charge payment, cancellation, and cleanup of the disposable test account. The latest inventory and geographic validators were run against the current workspace; see the accompanying verification record.

## Reproducible local run

1. Ensure MySQL 8 and the existing private `.env` are available. Do not share the file or print secrets.
2. Run `npm.cmd run start` from the project root.
3. Open [http://127.0.0.1:5000/](http://127.0.0.1:5000/).
4. Check `GET /api/v1/health` for `database: connected` and schema version.
5. Search a local stay (for example Kolkata, dates after today) or local journey. Confirm the internal-catalogue notice.
6. Run `npm.cmd test` and `npm.cmd run validate:local-inventory` for automated checks.

The health endpoint exposes approximate table row counts. Use the validator for exact catalog counts. Live external payment/provider success is outside the offline demonstration and requires authorized credentials and contracts.

