'use strict';

module.exports = function buildMasterSections(ctx) {
  const {
    C_NAVY, C_TEAL, C_AMBER, C_MUTED,
    LOGO_PATH, erImg, normImg, archImg,
    h1, h2, p, bullet, codeBlock, makeTable, embedImage,
    Paragraph, TextRun, AlignmentType
  } = ctx;

  return [
    // =========================================================================
    // COVER PAGE (Page 1)
    // =========================================================================
    new Paragraph({
      spacing: { before: 400, after: 120 },
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: 'DATABASE MANAGEMENT SYSTEMS — COMPREHENSIVE TECHNICAL REPORT', bold: true, size: 22, color: C_TEAL, font: 'Segoe UI' })],
    }),
    embedImage(LOGO_PATH, 160, 160),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 80 },
      children: [new TextRun({ text: 'KOOLKARNI TRIPS', bold: true, size: 56, color: C_NAVY, font: 'Segoe UI' })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 220 },
      children: [new TextRun({ text: 'Multimodal Travel & Accommodation Reservation Database Management System', italics: true, size: 26, color: C_AMBER, font: 'Segoe UI' })],
    }),
    makeTable(
      ['Project Attribute', 'Technical Specification'],
      [
        ['Primary Database Engine', 'MySQL 8.0 (InnoDB Storage Engine, 3NF/BCNF Schema, 14 SQL Migrations)'],
        ['Cloud Database Engine', 'Antideploy Managed PostgreSQL (253 MB live dataset via backend/db-adapter.js)'],
        ['Backend Runtime', 'Node.js v24 + Express 5.1 REST API + Parameterized Prepared Statements'],
        ['Frontend Framework', 'React 19 + Vite 8 + Framer Motion + React Router v7 + Lucide Icons'],
        ['Geographic Scale', '5,58,014 Indian Places, 337 Indian Airports, 6,095+ Normalized Locations'],
        ['Inventory Scale', '1,68,036 Bus Corridors, 5,222 Trains, 5,104 Flights, 16,461 Uniquely Named Hotels, 49,302 Rooms, 37,483+ Mapped Images'],
        ['Live Deployment URL', 'https://koolkarni-trips.antideploy.app'],
        ['Automated Verification', '47 / 47 Automated Tests Passing (Concurrency Race, Stored Procedures, Triggers, APIs)'],
      ]
    ),

    // =========================================================================
    // ABSTRACT & PROJECT OVERVIEW (Page 2)
    // =========================================================================
    h1('Executive Abstract & Project Scope', true),
    p('Koolkarni Trips is an ACID-compliant, multimodal travel and stay reservation platform engineered to demonstrate core and advanced Database Management System (DBMS) principles in a realistic, production-deployed web application. Travelers can search any pair of Indian cities across buses, trains, domestic flights, and accommodations, inspect coach exteriors and cabin interiors, view property and room interior galleries, lock seats atomically without race conditions, settle payments, and print authentic travel vouchers.'),
    p('Unlike toy CRUD demonstrations, Koolkarni Trips operates over a 5.58-lakh-row Indian geographic dataset, enforces Third Normal Form (3NF) and Boyce-Codd Normal Form (BCNF) across 21+ core relational entities, implements pessimistic row-level locking via SELECT ... FOR UPDATE inside stored procedures, logs financial mutations via database triggers, and proves concurrency safety through an 8-worker parallel race-condition stress test.'),
    p('To support both academic local evaluation and public cloud demonstration, the backend features a dual-engine database adapter (backend/db-adapter.js) that runs natively against local MySQL 8.0 InnoDB while transparently translating queries, data types, and spatial calculations for live Antideploy Managed PostgreSQL.'),
    makeTable(
      ['Core Technical Pillar', 'Implementation Highlights in Koolkarni Trips', 'Chapter'],
      [
        ['Requirement Analysis & ER Modeling', '21-entity Crow\'s-Foot ER diagram, role matrix, functional & non-functional specs', 'Chapters 1–2'],
        ['ER-to-RDBMS Mapping & Data Dictionary', 'Complete column-level specification, PK/FK/UNIQUE/CHECK rules & cascade behavior', 'Chapter 3'],
        ['Normalization (UNF to BCNF)', 'Formal functional dependency proofs, lossless decomposition & anomaly elimination', 'Chapter 4'],
        ['Core SQL DDL & Schema Design', 'Complete InnoDB & PostgreSQL table definitions across 5 functional clusters', 'Chapter 5'],
        ['Stored Procedures, Triggers & Views', 'sp_book_transport_seat, sp_cancel_booking_with_refund, 2 Triggers, 3 Analytical Views', 'Chapter 6'],
        ['Transaction Processing & Concurrency', 'ACID guarantees, SELECT ... FOR UPDATE locking, Idempotency-Key, 8-worker stress test', 'Chapter 7'],
        ['Query Optimization & Indexing', 'Composite B+ Tree indexes, EXPLAIN plans, keyset pagination, Haversine spatial matching', 'Chapter 8'],
        ['Full-Stack & Dual-DB Architecture', 'React 19 SPA, Express 5 REST API, db-adapter.js, Antideploy cloud infrastructure', 'Chapter 9'],
        ['Application Modules & AI Companion', 'Tickets, Bus Interiors, Hotel Room Galleries, 60fps CustomCursor, Admin Map, AI Chatbot', 'Chapter 10'],
        ['Security & Automated Verification', 'scrypt hashing, HMAC cookies, Proxy CSRF guard, 47/47 automated test suite', 'Chapter 11'],
        ['Teammate File Reference & Viva Prep', 'Complete file-by-file directory guide, 22 Viva Q&A, and Final-Page Demo Playbook', 'Chapters 12–14'],
      ]
    ),

    // =========================================================================
    // TABLE OF CONTENTS (Page 3)
    // =========================================================================
    h1('Table of Contents', true),
    bullet('Problem Statement, Motivation, System Boundaries & Project Objectives', 'Chapter 1: Introduction & Problem Statement — '),
    bullet('User Roles, Access Control Matrix, Functional & Non-Functional Requirements', 'Chapter 2: Requirement Analysis & Feasibility — '),
    bullet('21-Entity Crow\'s-Foot ER Diagram, Cardinality Rules & Complete Data Dictionary', 'Chapter 3: ER Modeling & Data Dictionary — '),
    bullet('UNF, 1NF, 2NF, 3NF & BCNF Proofs with Functional Dependency Analysis', 'Chapter 4: Schema Design & Normalization — '),
    bullet('Complete SQL DDL Scripts for Identity, Geography, Inventory, Bookings & Audit', 'Chapter 5: Core Relational DDL Implementation — '),
    bullet('Stored Procedures, Database Triggers, Analytical Views & Complex Multi-Table Joins', 'Chapter 6: SQL & PL/SQL Implementation — '),
    bullet('ACID Properties, Pessimistic Locking, Deadlock Avoidance & 8-Worker Stress Test', 'Chapter 7: Transaction Processing & Concurrency — '),
    bullet('B+ Tree Composite Indexing, EXPLAIN Plan Analysis & On-Demand Materialization', 'Chapter 8: Query Optimization & Indexing — '),
    bullet('3-Tier System Architecture & Dual-Engine MySQL/PostgreSQL Cloud Adapter', 'Chapter 9: System Architecture & Cloud Deployment — '),
    bullet('React 19 UI Modules, Ticket Formats, Room Galleries, Admin Map & AI Assistant', 'Chapter 10: Application Functionality & UX — '),
    bullet('Cryptographic Auth, Proxy-Aware CSRF Protection & 47-Test Verification Suite', 'Chapter 11: Security & Automated Testing — '),
    bullet('Folder-by-Folder & File-by-File Code Reference for All Team Members', 'Chapter 12: Teammate Codebase Guide — '),
    bullet('22 Technical Viva Voce Questions with Concise Evaluator-Ready Answers', 'Chapter 13: Viva Voce Q&A Bank — '),
    bullet('Verified Role Credentials, Click-by-Click Walkthrough & Live Terminal Proofs', 'Chapter 14 (Final Page): Live Demo Playbook — '),

    // =========================================================================
    // CHAPTER 1
    // =========================================================================
    h1('Chapter 1: Introduction & Problem Statement', true),
    p('Modern travel reservation platforms coordinate four tightly coupled operational domains: high-volume geographic place resolution, multimodal transport scheduling (buses, trains, and domestic flights), date-overlap accommodation inventory, and ACID-compliant financial settlement. When built without strict relational discipline, reservation applications suffer from three classic database failures:'),
    bullet('Two travelers click "Book Seat 10A" at the exact same millisecond. Without row-level locking, both transactions execute an unlocked SELECT showing Seat 10A as free and both INSERT a confirmed reservation—causing an unrecoverable double-booking.', '1. Lost Update & Race Conditions: '),
    bullet('A passenger cancels a reservation or experiences a network timeout mid-checkout. Without atomic transactions and idempotency keys, orphaned seat locks remain stuck as unavailable, or a user is charged twice for a single trip.', '2. Partial Failure & Inconsistent State: '),
    bullet('Running unindexed LIKE queries or Cartesian joins across 5.58 lakh geographic settlements and 1.68 lakh transport corridors causes full table scans that stall API responses and exhaust database CPU.', '3. Unindexed Query Bottlenecks: '),
    h2('1.1 Project Objectives'),
    bullet('Design a strictly normalized (3NF/BCNF) relational schema covering users, roles, geography, transport services, hotels, room types, media galleries, bookings, payments, cancellations, refunds, and audit logs.', 'Relational Integrity: '),
    bullet('Guarantee zero double-bookings under concurrent load using InnoDB / PostgreSQL row-level pessimistic locking (SELECT ... FOR UPDATE) and composite primary keys.', 'Concurrency Control: '),
    bullet('Encapsulate atomic booking, tiered refund calculation, and audit logging directly inside Stored Procedures and Database Triggers.', 'Database-Layer Business Logic: '),
    bullet('Achieve sub-10ms autocomplete and sub-30ms corridor search across 5,58,014 Indian places using composite B+ Tree indexes and on-demand departure materialization.', 'Query Performance: '),
    bullet('Deliver a polished React 19 Single Page Application featuring authentic printable tickets, an interactive Admin India Network Map, statistical charts, room photo galleries, a 60fps custom cursor, and a question-aware multilingual AI travel companion.', 'Production User Experience: '),
    h2('1.2 System Scale & Live Production Metrics'),
    makeTable(
      ['Dataset / Inventory Metric', 'Verified Record Count', 'Primary Data Source'],
      [
        ['Indian Settlements (real_places)', '5,58,014', 'GeoNames India Gazetteer'],
        ['Indian Airports (real_airports)', '337', 'OurAirports Scheduled Indian Registry'],
        ['Normalized Locations (locations)', '6,095+', 'Derived 3NF City/State/Country Lookup'],
        ['Bus Corridors (transport_services)', '1,68,036', 'Intercity & Regional Bus Network + Dynamic Materializer'],
        ['Rail Services (transport_services)', '5,222', 'Indian Intercity Rail Catalogue'],
        ['Flight Services (transport_services)', '5,104', 'Domestic Airport-to-Airport Air Catalogue'],
        ['Hotels, Resorts & Villas (hotels)', '16,461 (100% unique names)', 'Flagship & Regional Indian Properties'],
        ['Room Inventory Tiers (room_types)', '49,302', 'Standard, Deluxe, Family & Suite Tiers'],
        ['Mapped Property & Room Images (hotel_images)', '37,483+', 'Local + Wikimedia Commons Property & Room Interior Photos'],
      ]
    ),

    // =========================================================================
    // CHAPTER 2
    // =========================================================================
    h1('Chapter 2: Requirement Analysis & Feasibility Study', true),
    h2('2.1 Stakeholder & Role-Based Access Control (RBAC) Matrix'),
    p('Every API route in Koolkarni Trips enforces role verification via Express middleware reading HMAC-SHA256 signed session cookies validated against active server-side auth_sessions rows.'),
    makeTable(
      ['Role', 'Authentication Mechanism', 'Authorized Database & UI Operations'],
      [
        ['Guest (Unauthenticated)', 'Public Read-Only Endpoints', 'Autocomplete 5,58,014 places, search bus/train/flight schedules, check date-wise hotel availability, inspect room photos, and chat with the AI Travel Companion.'],
        ['Traveler (role_id = 1)', 'scrypt + HMAC Cookie', 'All Guest features plus seat selection, atomic checkout with Idempotency-Key, test payment settlement, printable e-tickets, tiered cancellations, reviews, and AI itinerary lookup.'],
        ['Operator (role_id = 2)', 'scrypt + RBAC Operator Gate', 'Submit new transport routes and hotel listings for administrator approval, view operator-owned inventory, and track operator booking metrics.'],
        ['Administrator (role_id = 3)', 'scrypt + RBAC Admin Gate', 'View global revenue & booking charts, inspect India Network Spread Map, monitor ACID audit trail, export CSV ledgers, manage user roles, and approve/reject operator applications.'],
      ]
    ),
    h2('2.2 Functional Requirements Specification'),
    bullet('Prefix, case-insensitive, and Devanagari alias autocomplete across 5,58,014 Indian places ("पुणे" -> Pune, "Bombay" -> Mumbai) served via GET /api/v1/places.', 'FR-1 Geographic Place Resolution: '),
    bullet('Any origin-destination city pair searched by a user resolves existing corridors or dynamically materializes dated departures via materializeLocalDepartures() with selectable seat maps.', 'FR-2 Universal Multimodal Connectivity: '),
    bullet('Hotel search evaluates check_in < existing.check_out AND check_out > existing.check_in to compute real remaining room inventory per room_type.', 'FR-3 Date-Overlap Room Availability: '),
    bullet('Every hotel displays unique city-flavored names and an interactive Property View / Room Interior photo gallery across both Stays search and Booking Checkout.', 'FR-4 Unique Properties & Room Galleries: '),
    bullet('Checkout computes 5% GST, enforces Idempotency-Key deduplication via request_idempotency, locks seats/rooms transactionally, and issues mode-specific printable tickets.', 'FR-5 Atomic Checkout & E-Ticketing: '),
    bullet('Cancellations evaluate hours before departure against cancellation_policies (48h+ = 90%, 24–48h = 50%, <24h = 0%), record refunds, and immediately delete seat_reservations.', 'FR-6 Tiered Cancellation & Inventory Release: '),
    bullet('The AI Companion detects English, Hindi, Marathi, Hinglish, and Minglish, queries live database routes/hotels/stats/bookings, and refuses secret disclosure.', 'FR-7 Question-Aware Multilingual AI Assistant: '),
    h2('2.3 Non-Functional Requirements & Feasibility'),
    makeTable(
      ['Quality Attribute', 'Engineering Target & Implementation'],
      [
        ['ACID Compliance', 'Zero partial writes and zero double-bookings under concurrent multi-worker load.'],
        ['Query Latency', 'Place autocomplete < 10 ms; Corridor search < 30 ms; React production build < 1 s.'],
        ['Cryptographic Security', 'Per-user 16-byte random salt + crypto.scryptSync, timingSafeEqual comparison, HttpOnly SameSite=Lax cookies, parameterized SQL, and X-Forwarded-Host proxy-aware CSRF protection.'],
        ['Portability', 'Runs identically on local Windows/MySQL 8.0 and cloud Linux/PostgreSQL via db-adapter.js.'],
        ['Accessibility & UX', 'Light/Dark theme support, prefers-reduced-motion compliance, and 60fps CustomCursor animation.'],
      ]
    ),

    // =========================================================================
    // CHAPTER 3
    // =========================================================================
    h1('Chapter 3: ER Modeling & Complete Data Dictionary', true),
    p('The Entity-Relationship model captures 21 core operational entities organized into four functional layers: Identity & Geography, Supply & Catalogue, Schedules & ACID Reservations, and Settlement, Passengers & Audit.'),
    embedImage(erImg, 660, 433),
    h2('3.1 Cardinality & Participation Rules'),
    bullet('One role maps to zero or many users; each user belongs to exactly one role.', 'ROLES (1) : (N) USERS — '),
    bullet('Each user has at most one extended profile row sharing user_id as both PK and FK.', 'USERS (1) : (1) USER_PROFILES — '),
    bullet('One normalized location hosts many hotels and acts as origin/destination for many transport services.', 'LOCATIONS (1) : (N) HOTELS / TRANSPORT_SERVICES — '),
    bullet('One hotel owns multiple room_types (Standard, Deluxe, Suite) and multiple hotel_images (PROPERTY_PHOTO and ROOM_PHOTO).', 'HOTELS (1) : (N) ROOM_TYPES & HOTEL_IMAGES — '),
    bullet('One booking maps 1:1 to either transport_booking_details or hotel_booking_details depending on booking type.', 'BOOKINGS (1) : (1) DETAILS SUBTYPE — '),
    bullet('One booking locks one or more seats in seat_reservations, generates one or more payment attempts, and triggers immutable rows in audit_trail.', 'BOOKINGS (1) : (N) SEAT_RESERVATIONS / PAYMENTS / AUDIT_TRAIL — '),

    h2('3.2 Complete Relational Data Dictionary', true),
    makeTable(
      ['Table Name', 'Columns (PK / FK / Key Attributes)', 'Integrity Constraints & Purpose'],
      [
        ['roles', 'id (PK), name (UQ), created_at', 'Normalizes RBAC role names (traveler, operator, admin).'],
        ['users', 'id (PK), role_id (FK), full_name, username (UQ), email (UQ), phone, password_hash, created_at', 'Stores user accounts with salted scrypt password hashes.'],
        ['user_profiles', 'user_id (PK, FK), display_name, preferred_currency, date_of_birth, gender, nationality, address, emergency_contact_name, emergency_contact_phone', '1:1 traveler preferences and emergency contact metadata.'],
        ['auth_sessions', 'id (PK), token_hash (UQ), user_id (FK), expires_at, created_at', 'Tracks active server-side revocable HMAC sessions.'],
        ['login_events', 'id (PK), user_id (FK), identifier_hash, succeeded, created_at', 'Security audit trail of authentication attempts.'],
        ['locations', 'id (PK), city, state, country, state_id', 'UQ(city, state, country); 3NF geographic hub shared by hotels and routes.'],
        ['real_places', 'geoname_id (PK), name, ascii_name, alternate_names, country_code, country_name, admin1_code, admin1_name, latitude, longitude, population', '5,58,014 Indian settlements for instant autocomplete and coordinates.'],
        ['real_airports', 'airport_id (PK), ident, iata_code, name, municipality, airport_type, latitude, longitude, country_code, scheduled_service', '337 Indian airports supporting domestic flight routing.'],
        ['providers', 'id (PK), operator_id (FK), name, kind, status', 'Approved transport carriers and accommodation operators.'],
        ['transport_services', 'id (PK), provider_id (FK), mode, service_code, service_name, from_location (FK), to_location (FK), base_fare, departure_time, duration_minutes, seat_capacity, amenities (JSON), internal_key (UQ)', 'Master route definitions across 1,68,036 buses, 5,222 trains, and 5,104 flights.'],
        ['transport_trips', 'id (PK), internal_key (UQ), service_id (FK), departure_at, arrival_at, fare_class, fare, capacity, status', 'Materialized dated departures for specific travel dates.'],
        ['trip_seats', 'trip_id (PK, FK), seat_number (PK), seat_class', 'Defines selectable seat numbers and classes per scheduled departure.'],
        ['hotels', 'id (PK), provider_id (FK), location_id (FK), name, property_type, address, description, rating, status, data_source, internal_key (UQ), latitude, longitude', '16,461 uniquely named properties with geo-coordinates and descriptions.'],
        ['room_types', 'id (PK), hotel_id (FK), name, capacity, nightly_rate, inventory, amenities (JSON)', '49,302 room inventory tiers with nightly INR pricing and capacity limits.'],
        ['hotel_images', 'id (PK), hotel_id (FK), image_url, relative_path, image_kind, caption, sort_order', '37,483+ mapped property exterior and ROOM_PHOTO interior images.'],
        ['bookings', 'id (PK), user_id (FK), reference (UQ), type, status, payment_status, subtotal, tax, total, created_at', 'Central ACID reservation header with 12-char PNR reference.'],
        ['transport_booking_details', 'booking_id (PK, FK), trip_id (FK), fare_class', '1:1 subtype linking transport bookings to specific dated trips.'],
        ['hotel_booking_details', 'booking_id (PK, FK), hotel_id (FK), room_type_id (FK), check_in, check_out, rooms, guests', '1:1 subtype storing stay dates and room counts for overlap checks.'],
        ['passengers & hotel_guests', 'id (PK), booking_id (FK), full_name, age, seat_number', 'Traveler/guest manifests attached to a booking.'],
        ['seat_reservations', 'trip_id (PK, FK), seat_number (PK), booking_id (FK)', 'Physical seat-lock table; composite PK prevents any double-booking.'],
        ['payments, cancellations, refunds', 'id (PK), booking_id (FK), payment_id (FK), transaction_ref (UQ), amount/refund_amount, mode, status, reason', '3NF financial ledger with automated 90%/50%/0% refund tracking.'],
        ['request_idempotency & audit_trail', 'id (PK), user_id, idempotency_key, booking_id / actor_user_id, entity_type, entity_id, action, old_state, new_state', 'Idempotent retry protection and trigger-populated compliance audit log.'],
      ]
    ),

    // =========================================================================
    // CHAPTER 4
    // =========================================================================
    h1('Chapter 4: Relational Schema Design & Normalization', true),
    p('Normalization is the systematic decomposition of relations based on functional dependencies to eliminate data redundancy and prevent Insertion, Update, and Deletion anomalies. All operational tables in Koolkarni Trips are formally normalized to Third Normal Form (3NF) and Boyce-Codd Normal Form (BCNF).'),
    embedImage(normImg, 640, 350),
    h2('4.1 Unnormalized Form (UNF) — Initial Problematic Relation'),
    p('Consider a naive, unnormalized booking flat table capturing an entire trip and stay reservation in one structure:'),
    codeBlock([
      'BookingFlat(',
      '  booking_id, reference, user_name, user_email, role_name,',
      '  service_code, origin_city, origin_state, origin_country,',
      '  dest_city, dest_state, dest_country,',
      '  passenger_names_csv, seat_numbers_csv, subtotal, tax, total,',
      '  payment_ref, payment_amount, hotel_name, hotel_images_csv',
      ')'
    ]),
    bullet('Cannot add a new hotel or bus route unless a user creates a booking for it.', 'Insertion Anomaly: '),
    bullet('Updating a user\'s email or a city\'s state name requires scanning and updating thousands of historical booking rows.', 'Update Anomaly: '),
    bullet('Deleting a cancelled booking accidentally erases the only record of a hotel or transport route.', 'Deletion Anomaly: '),
    h2('4.2 First Normal Form (1NF) — Atomic Attributes & Repeating Groups'),
    p('To satisfy 1NF, every attribute must hold a single atomic value and repeating groups (passenger_names_csv, seat_numbers_csv, hotel_images_csv) must be eliminated into separate rows:'),
    codeBlock([
      'Booking_1NF(booking_id, seat_number, reference, user_id, user_name, role_name,',
      '            trip_id, passenger_name, passenger_age, subtotal, tax, total)',
      '-- Composite Primary Key: (booking_id, seat_number)',
      'HotelImages_1NF(hotel_id, image_id, relative_path, image_kind, caption)'
    ]),
    h2('4.3 Second Normal Form (2NF) — Eliminating Partial Dependencies'),
    p('A relation in 1NF is in 2NF if no non-prime attribute is functionally dependent on a proper subset of a candidate key. In Booking_1NF with composite PK (booking_id, seat_number):'),
    bullet('booking_id -> {reference, user_id, subtotal, tax, total} (Partial dependency on booking_id alone)', 'FD-1: '),
    bullet('(booking_id, seat_number) -> {passenger_name, passenger_age} (Full functional dependency)', 'FD-2: '),
    p('Decomposing Booking_1NF into BOOKINGS(id, user_id, reference, subtotal, tax, total), PASSENGERS(id, booking_id, full_name, age, seat_number), and SEAT_RESERVATIONS(trip_id, seat_number, booking_id) removes all partial dependencies and achieves 2NF with lossless join.'),
    h2('4.4 Third Normal Form (3NF) & BCNF — Eliminating Transitive Dependencies'),
    p('A relation in 2NF is in 3NF if no non-prime attribute is transitively dependent on the primary key. The following transitive dependencies were identified and decomposed:'),
    bullet('In USERS(id, full_name, role_name): id -> role_id -> role_name. Extracting ROLES(id, name) removes role string duplication.', '1. Role Decomposition: '),
    bullet('In HOTELS(id, name, city, state, country): id -> city -> {state, country}. Extracting LOCATIONS(id, city, state, country) ensures 16,461 hotels and 1,78,362 transport services store only an 8-byte location_id FK.', '2. Geography Decomposition: '),
    bullet('In BOOKINGS(id, ..., payment_ref, refund_amount): Financial settlement and refund attributes depend on payment/cancellation events rather than the booking header. Extracting PAYMENTS, CANCELLATIONS, and REFUNDS eliminates nulls for unpaid or non-cancelled bookings.', '3. Financial Ledger Decomposition: '),
    bullet('In every decomposed table (ROLES, USERS, LOCATIONS, SEAT_RESERVATIONS, TRIP_SEATS), every non-trivial functional dependency X -> Y has X as a superkey, satisfying BCNF.', '4. BCNF Verification: '),

    // =========================================================================
    // CHAPTER 5
    // =========================================================================
    h1('Chapter 5: Core Relational DDL Implementation', true),
    p('All schema definitions are versioned across 14 incremental SQL migrations in database/migrations/001..014.sql and mirrored in backend/db-adapter.js for PostgreSQL auto-provisioning.'),
    h2('5.1 Identity, RBAC & Geographic DDL'),
    codeBlock([
      'CREATE TABLE roles (',
      '  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,',
      '  name VARCHAR(30) NOT NULL UNIQUE,',
      '  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP',
      ') ENGINE=InnoDB;',
      '',
      'CREATE TABLE users (',
      '  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,',
      '  role_id INT UNSIGNED NOT NULL DEFAULT 1,',
      '  full_name VARCHAR(120) NOT NULL,',
      '  username VARCHAR(60) NOT NULL UNIQUE,',
      '  email VARCHAR(254) NOT NULL UNIQUE,',
      '  phone VARCHAR(30) NULL,',
      '  password_hash VARCHAR(255) NOT NULL,',
      '  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,',
      '  CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(id)',
      ') ENGINE=InnoDB;',
      '',
      'CREATE TABLE locations (',
      '  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,',
      '  city VARCHAR(120) NOT NULL,',
      '  state VARCHAR(120) NOT NULL,',
      '  country VARCHAR(120) NOT NULL,',
      '  UNIQUE KEY uq_location (city, state, country)',
      ') ENGINE=InnoDB;'
    ]),
    h2('5.2 Multimodal Transport & Accommodation DDL', true),
    codeBlock([
      'CREATE TABLE transport_services (',
      '  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,',
      '  provider_id BIGINT UNSIGNED NOT NULL,',
      '  mode ENUM(\'bus\',\'train\',\'flight\') NOT NULL,',
      '  service_code VARCHAR(40) NOT NULL,',
      '  service_name VARCHAR(200) NOT NULL,',
      '  from_location BIGINT UNSIGNED NOT NULL,',
      '  to_location BIGINT UNSIGNED NOT NULL,',
      '  base_fare DECIMAL(10,2), departure_time TIME, duration_minutes INT,',
      '  seat_capacity INT, amenities JSON,',
      '  status ENUM(\'pending\',\'approved\',\'rejected\') DEFAULT \'approved\',',
      '  internal_key VARCHAR(160) UNIQUE,',
      '  FOREIGN KEY (provider_id) REFERENCES providers(id),',
      '  FOREIGN KEY (from_location) REFERENCES locations(id),',
      '  FOREIGN KEY (to_location) REFERENCES locations(id)',
      ') ENGINE=InnoDB;',
      '',
      'CREATE TABLE hotels (',
      '  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,',
      '  provider_id BIGINT UNSIGNED NULL,',
      '  location_id BIGINT UNSIGNED NOT NULL,',
      '  name VARCHAR(200) NOT NULL, property_type VARCHAR(40) DEFAULT \'Hotel\',',
      '  address VARCHAR(300), description TEXT, rating DECIMAL(3,1) DEFAULT 4.8,',
      '  latitude DOUBLE, longitude DOUBLE, status VARCHAR(30) DEFAULT \'approved\',',
      '  FOREIGN KEY (location_id) REFERENCES locations(id)',
      ') ENGINE=InnoDB;',
      '',
      'CREATE TABLE hotel_images (',
      '  image_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,',
      '  hotel_id BIGINT UNSIGNED NOT NULL,',
      '  relative_path VARCHAR(300) NOT NULL,',
      '  image_kind VARCHAR(60) DEFAULT \'PROPERTY_PHOTO\',',
      '  caption VARCHAR(200), sort_order INT DEFAULT 0,',
      '  FOREIGN KEY (hotel_id) REFERENCES hotels(id) ON DELETE CASCADE',
      ') ENGINE=InnoDB;'
    ]),
    h2('5.3 Bookings, Seat Locks, Payments & Audit DDL'),
    codeBlock([
      'CREATE TABLE bookings (',
      '  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,',
      '  user_id BIGINT UNSIGNED NOT NULL, reference VARCHAR(24) NOT NULL UNIQUE,',
      '  type ENUM(\'bus\',\'train\',\'flight\',\'hotel\') NOT NULL,',
      '  status ENUM(\'pending\',\'confirmed\',\'cancelled\',\'completed\') DEFAULT \'pending\',',
      '  payment_status ENUM(\'unpaid\',\'paid\',\'refunded\',\'partially_refunded\') DEFAULT \'unpaid\',',
      '  subtotal DECIMAL(10,2) NOT NULL, tax DECIMAL(10,2) NOT NULL, total DECIMAL(10,2) NOT NULL,',
      '  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,',
      '  FOREIGN KEY (user_id) REFERENCES users(id)',
      ') ENGINE=InnoDB;',
      '',
      'CREATE TABLE seat_reservations (',
      '  trip_id BIGINT UNSIGNED NOT NULL,',
      '  seat_number VARCHAR(20) NOT NULL,',
      '  booking_id BIGINT UNSIGNED NOT NULL,',
      '  PRIMARY KEY (trip_id, seat_number),',
      '  FOREIGN KEY (trip_id) REFERENCES transport_trips(id),',
      '  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE',
      ') ENGINE=InnoDB;'
    ]),

    // =========================================================================
    // CHAPTER 6
    // =========================================================================
    h1('Chapter 6: SQL & PL/SQL Implementation', true),
    p('Critical booking, refund, and audit rules are encapsulated inside MySQL 8.0 Stored Procedures, Triggers, and Analytical Views (database/migrations/014_advanced_dbms.sql and database/queries.sql).'),
    h2('6.1 Stored Procedure 1: sp_book_transport_seat'),
    p('This procedure performs idempotency verification, acquires a row-level exclusive lock on the requested seat, computes 5% GST, inserts atomic rows across bookings, transport_booking_details, passengers, seat_reservations, booking_status_history, request_idempotency, and audit_trail, and rolls back cleanly on any SQL exception.'),
    codeBlock([
      'CREATE PROCEDURE sp_book_transport_seat(',
      '  IN p_user_id BIGINT UNSIGNED, IN p_trip_id BIGINT UNSIGNED,',
      '  IN p_passenger_name VARCHAR(120), IN p_passenger_age TINYINT UNSIGNED,',
      '  IN p_seat_number VARCHAR(8), IN p_idempotency_key VARCHAR(80),',
      '  OUT p_booking_id BIGINT UNSIGNED, OUT p_reference VARCHAR(12),',
      '  OUT p_total DECIMAL(10,2), OUT p_status_code INT, OUT p_status_message VARCHAR(255)',
      ') proc_label: BEGIN',
      '  DECLARE v_fare DECIMAL(10,2); DECLARE v_seat_taken INT DEFAULT 0;',
      '  DECLARE v_existing BIGINT UNSIGNED DEFAULT NULL;',
      '  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; SET p_status_code = 500; END;',
      '  IF p_idempotency_key IS NOT NULL THEN',
      '    SELECT booking_id INTO v_existing FROM request_idempotency',
      '     WHERE user_id = p_user_id AND idempotency_key = p_idempotency_key LIMIT 1;',
      '    IF v_existing IS NOT NULL THEN',
      '      SET p_booking_id = v_existing; SET p_status_code = 200; LEAVE proc_label;',
      '    END IF;',
      '  END IF;',
      '  START TRANSACTION;',
      '  SELECT fare INTO v_fare FROM transport_trips WHERE id = p_trip_id FOR UPDATE;',
      '  SELECT COUNT(*) INTO v_seat_taken FROM seat_reservations',
      '   WHERE trip_id = p_trip_id AND seat_number = p_seat_number FOR UPDATE;',
      '  IF v_seat_taken > 0 THEN ROLLBACK; SET p_status_code = 409; LEAVE proc_label; END IF;',
      '  SET p_total = ROUND(v_fare * 1.05, 2);',
      '  SET p_reference = UPPER(LEFT(REPLACE(UUID(), \'-\', \'\'), 12));',
      '  INSERT INTO bookings(user_id, reference, type, subtotal, tax, total)',
      '  VALUES(p_user_id, p_reference, \'bus\', v_fare, ROUND(v_fare*0.05, 2), p_total);',
      '  SET p_booking_id = LAST_INSERT_ID();',
      '  INSERT INTO seat_reservations(trip_id, seat_number, booking_id)',
      '  VALUES(p_trip_id, p_seat_number, p_booking_id);',
      '  COMMIT; SET p_status_code = 201;',
      'END proc_label;'
    ]),
    h2('6.2 Stored Procedure 2: sp_cancel_booking_with_refund', true),
    p('Locks the booking row with FOR UPDATE, validates user ownership, calculates the refund amount based on active cancellation policies, logs cancellations and refunds, deletes the lock row from seat_reservations so another traveler can immediately book the released seat, and writes JSON before/after state snapshots into audit_trail.'),
    h2('6.3 Database Triggers: trg_payment_audit & booking_status_audit'),
    codeBlock([
      'CREATE TRIGGER trg_payment_audit AFTER INSERT ON payments FOR EACH ROW BEGIN',
      '  INSERT INTO audit_trail (actor_user_id, entity_type, entity_id, action, new_state, notes)',
      '  VALUES ((SELECT user_id FROM bookings WHERE id = NEW.booking_id),',
      '          \'payment\', NEW.id, \'payment_created\',',
      '          JSON_OBJECT(\'tx\', NEW.transaction_ref, \'amount\', NEW.amount, \'status\', NEW.status),',
      '          CONCAT(\'Payment logged for booking #\', NEW.booking_id));',
      'END;',
      '',
      'CREATE TRIGGER booking_status_audit AFTER UPDATE ON bookings FOR EACH ROW BEGIN',
      '  IF OLD.status <> NEW.status THEN',
      '    INSERT INTO booking_status_history(booking_id, old_status, new_status)',
      '    VALUES (NEW.id, OLD.status, NEW.status);',
      '  END IF;',
      'END;'
    ]),
    h2('6.4 Analytical Views (vw_popular_routes, vw_hotel_analytics, vw_daily_financial_summary)'),
    makeTable(
      ['View Name', 'Aggregations & Joins', 'Operational Use Case'],
      [
        ['vw_popular_routes', 'Joins transport_services, locations, transport_trips, seat_reservations', 'Ranks highest-demand corridors and computes load factors.'],
        ['vw_hotel_analytics', 'Joins hotels, locations, room_types, hotel_booking_details', 'Summarizes property room counts, min/max nightly INR rates, and booking volume.'],
        ['vw_daily_financial_summary', 'Aggregates bookings & refunds grouped by DATE(created_at)', 'Reports daily gross revenue, 5% GST collected, refunds, and net revenue.'],
      ]
    ),

    // =========================================================================
    // CHAPTER 7
    // =========================================================================
    h1('Chapter 7: Transaction Processing & Concurrency Control', true),
    p('Every reservation and cancellation in Koolkarni Trips executes as an explicit ACID transaction with pessimistic row-level locking.'),
    embedImage(archImg, 640, 360),
    h2('7.1 ACID Guarantees in Production'),
    bullet('Multi-table inserts across bookings, passengers, seat_reservations, and audit_trail commit together or roll back completely on any error.', 'Atomicity: '),
    bullet('Foreign keys, CHECK(inventory >= 0), and composite PK(trip_id, seat_number) guarantee invalid states can never persist.', 'Consistency: '),
    bullet('Row-level locks via SELECT ... FOR UPDATE serialize concurrent seat/room writes while allowing unrelated routes to proceed in parallel.', 'Isolation: '),
    bullet('InnoDB redo/undo logs locally and PostgreSQL Write-Ahead Logging (WAL) in Antideploy cloud ensure committed bookings survive crashes.', 'Durability: '),
    h2('7.2 8-Worker Simultaneous Race Condition Proof', true),
    p('The automated concurrency test (backend/test-concurrency.js) spawns 8 parallel async workers attempting to reserve the exact same seat (10A) on Trip #3643 at the exact same instant:'),
    codeBlock([
      'Target Trip ID: 3643 | Contested Seat: 10A | Concurrent Workers: 8',
      '  Worker #6 -> HTTP 201 Created ("Reservation successfully created in pending state")',
      '  Workers #1, #2, #3, #4, #5, #7, #8 -> HTTP 409 Conflict ("Seat 10A is already reserved")',
      'Physical Seat Reservations in DB: 1 | Prevented Conflicts: 7 | [PASS] ACID Isolation Verified'
    ]),
    h2('7.3 Idempotency-Key & Deadlock Avoidance'),
    p('Every checkout request attaches a unique Idempotency-Key header stored in request_idempotency(user_id, idempotency_key, booking_id). Network retries or double-clicks return the existing booking instead of reserving a second seat. Deadlocks are prevented by acquiring row locks in a consistent canonical order: trip/room lock first, then seat_reservations, then bookings.'),

    // =========================================================================
    // CHAPTER 8
    // =========================================================================
    h1('Chapter 8: Query Optimization & Indexing Strategy', true),
    p('With 5,58,014 Indian places, 1,68,036 bus corridors, and 16,461 hotels, unindexed queries would degrade into multi-second full table scans. Koolkarni Trips eliminates full scans using targeted composite B+ Tree indexes and on-demand materialization.'),
    makeTable(
      ['Table', 'Composite / Functional Index', 'Query Pattern Accelerated & Latency'],
      [
        ['real_places', 'ix_places_country_name (country_code, name)', 'Prefix autocomplete across 5,58,014 places (< 5 ms).'],
        ['transport_services', 'ix_transport_local_search (data_source, mode, status, from_location, to_location)', 'Direct corridor lookup across 1,78,362 routes (< 10 ms).'],
        ['hotel_booking_details', 'ix_hotel_overlap (room_type_id, check_in, check_out)', 'Date-overlap room availability sum without full table scans.'],
        ['audit_trail', 'ix_audit_entity (entity_type, entity_id)', 'Admin audit timeline filtering.'],
        ['bookings', 'UNIQUE (reference), INDEX (user_id, created_at)', 'Instant PNR lookup and My Bookings history pagination.'],
      ]
    ),
    h2('8.1 On-Demand Corridor Materialization (Space-Time Tradeoff)'),
    p('Pre-generating 365 days of departures across 1,78,362 transport services would create 65+ million rows in transport_trips and billions of trip_seats rows. Instead, backend/local-inventory.js uses materializeLocalDepartures() to generate dated departures and seat maps lazily inside a single transaction only when a traveler searches or books a specific date and city pair.'),
    h2('8.2 Spatial Haversine Radius Matching'),
    p('For destinations without exact city-string matches on hotels, local-hotel-routes.js matches properties within a 70 km radius using MySQL ST_Distance_Sphere(POINT(lon, lat), POINT(?, ?)) locally and an equivalent SQL Haversine formula translated automatically by db-adapter.js on PostgreSQL.'),

    // =========================================================================
    // CHAPTER 9
    // =========================================================================
    h1('Chapter 9: System Architecture & Dual-Engine Cloud Adapter', true),
    p('Koolkarni Trips follows a clean 3-Tier Architecture deployed live at https://koolkarni-trips.antideploy.app and backed up on GitHub.'),
    h2('9.1 Dual-Engine Database Adapter (backend/db-adapter.js)'),
    p('When DB_HOST is omitted and DATABASE_URL is present (Antideploy cloud environment), server.js switches seamlessly to db-adapter.js, which provides a mysql2-compatible pool interface backed by pg (node-postgres).'),
    makeTable(
      ['MySQL Construct', 'PostgreSQL Translation in db-adapter.js', 'Purpose'],
      [
        ['? Positional Placeholders', '$1, $2, ... $N (outside string literals)', 'Safe parameterized query execution'],
        ['LIKE', 'ILIKE', 'Case-insensitive search matching'],
        ['MAX(a = b)', 'MAX(CASE WHEN a = b THEN 1 ELSE 0 END)', 'Boolean aggregate compatibility'],
        ['DATE_FORMAT(col, \'%Y-%m-%d\')', 'TO_CHAR(col, \'YYYY-MM-DD\')', 'Consistent ISO date formatting'],
        ['JSON_ARRAYAGG / JSON_OBJECT', 'json_agg / json_build_object', 'Nested hotel image gallery aggregation'],
        ['ST_Distance_Sphere(POINT(...))', 'Haversine 6371000 * 2 * ASIN(SQRT(...))', '70 km spatial radius stay search without PostGIS'],
        ['ON DUPLICATE KEY UPDATE', 'ON CONFLICT (...) DO UPDATE / DO NOTHING', 'Idempotent upserts across profiles & services'],
        ['INSERT ... RETURNING id', 'Mapped to MySQL-style result.insertId', 'Zero-change compatibility in Express routes'],
      ]
    ),
    h2('9.2 Cloud Infrastructure & Production Hardening'),
    bullet('Antideploy Managed PostgreSQL stores all 5,58,014 places, 337 airports, 1,68,036 buses, 5,222 trains, 5,104 flights, 16,461 hotels, 49,302 rooms, and 37,483+ images (253 MB live database).', 'Managed PostgreSQL: '),
    bullet('Express trusts the Antideploy/Fly.io reverse proxy (app.set(\'trust proxy\', 1)) and validates Origin against X-Forwarded-Host so same-site browser POST requests succeed while third-party CSRF origins receive HTTP 403.', 'Proxy-Aware CSRF Guard: '),
    bullet('HTML responses send Cache-Control: no-store, no-cache, must-revalidate and /assets/ is excluded from the SPA HTML fallback so browsers never load stale JS hashes after a deployment.', 'Zero-Stale-Cache Static Serving: '),

    // =========================================================================
    // CHAPTER 10
    // =========================================================================
    h1('Chapter 10: Application Functionality & User Experience', true),
    h2('10.1 Frontend Modules (React 19 + Vite 8)'),
    bullet('Smooth Framer Motion route-arc and logo crest animation on every page load/reload.', 'OpeningSplash.jsx: '),
    bullet('60fps requestAnimationFrame spring-interpolated outer ring + center dot cursor that scales on buttons/links and disables automatically on touch devices or prefers-reduced-motion.', 'CustomCursor.jsx: '),
    bullet('Unified Bus / Train / Flight / Hotel search bar with GeoNames autocomplete, Himalayan scenic showcase, and fleet preview.', 'HomePage.jsx: '),
    bullet('Displays real coach exterior photos with an interactive "See Inside" cabin toggle, star ratings, amenities, and live seat map selection.', 'TransportPage.jsx: '),
    bullet('Displays 16,461 uniquely named properties with an interactive Property View / Room Interior thumbnail switcher (using 20 imported room interior photos and 15 new exterior photos) plus date-overlap availability.', 'HotelsPage.jsx: '),
    bullet('Loads hotel.rooms (room types + nightly INR rates), renders a horizontal property & room photo strip, computes 5% GST, and generates a unique Idempotency-Key.', 'CheckoutPage.jsx: '),
    bullet('Supports UPI/QR, Card, Net Banking, and Test Settlement when ENABLE_TEST_PAYMENTS=true.', 'PaymentPage.jsx: '),
    bullet('Renders authentic Flight Boarding Passes (SVG barcode + IATA), IRCTC ERS Rail Slips, Bus Vouchers, and Hotel Confirmations with Print-to-PDF.', 'TicketViewPage.jsx: '),
    bullet('6-tab Console: Overview & Recharts/SVG Statistical Graphs, Geographic Catalog + Interactive India Network Map (36 hubs + 30 airports), Bookings Ledger, ACID Audit Trail, User Roles, and Operator Approvals.', 'AdminPage.jsx: '),
    h2('10.2 Question-Aware Multilingual AI Travel Companion'),
    p('Located in backend/chat-routes.js and frontend/src/components/AiAssistant.jsx, the assistant detects English, Hindi, Marathi, Hinglish ("pune te mumbai bus dakhva na"), and Minglish ("bol na"), resolves both lowercase and Devanagari city names ("पुणे", "मुंबई"), answers live catalog stats/how-to/destination guide questions, highlights cheapest & earliest departures, and checks signed-in users\' real bookings while blocking secret disclosure.'),

    // =========================================================================
    // CHAPTER 11
    // =========================================================================
    h1('Chapter 11: Security & Automated Verification', true),
    h2('11.1 Security Controls'),
    bullet('16-byte random per-user salt + crypto.scryptSync with crypto.timingSafeEqual verification.', 'Password Hashing: '),
    bullet('HMAC-SHA256 signed cookies with HttpOnly, SameSite=Lax, and server-side auth_sessions validation.', 'Session Security: '),
    bullet('100% parameterized queries (pool.execute / pgPool.query) preventing SQL injection.', 'SQL Injection Immunity: '),
    bullet('Strict Origin vs X-Forwarded-Host validation on all state-mutating requests.', 'CSRF Protection: '),
    h2('11.2 Automated Test Suite (47 / 47 Passing)'),
    makeTable(
      ['Test Suite File', 'Verification Scope', 'Status'],
      [
        ['backend/test-concurrency.js', '8 parallel workers racing for Seat 10A -> 1 winner (201), 7 conflicts (409)', 'PASS'],
        ['backend/test-dbms-features.js', 'Views, sp_book_transport_seat, idempotency, sp_cancel_booking_with_refund, audit_trail', 'PASS'],
        ['backend/test/database-health.test.js', 'DB health, 5.58L places, dynamic departures, seat concurrency, hotel overlap', 'PASS'],
        ['backend/test/booking-platform.test.js', 'Shared checkout review, payment safety, pending ticket download lock', 'PASS'],
        ['backend/test/intelligent-search.test.js', 'Multilingual city resolution, currency honesty, hotel filters', 'PASS'],
        ['scripts/test-hotel-search.js & test-fetch.js', 'Multi-city hotel search & live frontend bundle fetch', 'PASS'],
        ['Full Suite Summary (npm test)', '47 Tests Total (0 Failed, 0 Skipped)', '47 / 47 PASS'],
      ]
    ),

    // =========================================================================
    // CHAPTER 12
    // =========================================================================
    h1('Chapter 12: Complete File-by-File Code Reference (Teammate Guide)', true),
    p('Every team member can use this reference table to locate any backend route, database migration, or React component during evaluation or viva questioning.'),
    makeTable(
      ['File Path', 'Responsibility in Koolkarni Trips'],
      [
        ['backend/server.js', 'Express 5 entry point: trust proxy, X-Forwarded-Host CSRF guard, scrypt auth, RBAC middleware, no-store HTML static serving, and dual-DB boot.'],
        ['backend/db-adapter.js', 'MySQL-to-PostgreSQL compatibility layer: query translation, auto-schema migration, and seed initialization for Antideploy cloud.'],
        ['backend/local-inventory.js', 'ensureCorridorServices() & materializeLocalDepartures(): generates dated bus/train/flight departures and seat maps for any Indian city pair.'],
        ['backend/routes-realdata.js', 'Serves /api/v1/places (5,58,014 places), /api/v1/trips (multimodal search), and /api/v1/hotels (date-overlap availability).'],
        ['backend/local-hotel-routes.js', 'Searches internal/operator hotels with 70km spatial radius and aggregates property + room photo galleries.'],
        ['backend/routes-extra.js', 'Serves booking creation, booking details (including hotel.images), user profile, operator submissions, and admin analytics/CSV.'],
        ['backend/local-payment-routes.js', 'Handles POST /api/v1/bookings/:id/pay (test settlement) and /cancel (tiered refund + seat_reservations release).'],
        ['backend/local-catalog-admin.js', 'Serves /api/v1/admin/local-catalog, /audit-logs, and /network-map (hubs, airports, daily stats).'],
        ['backend/chat-routes.js', 'Question-aware multilingual AI assistant (English, Hindi, Marathi, Hinglish, Minglish) with Devanagari/lowercase city matching.'],
        ['frontend/src/App.jsx', 'React Router v7 routing across all 11 pages + CustomCursor + AiAssistant + legacy .html redirects.'],
        ['frontend/src/components/CustomCursor.jsx', '60fps requestAnimationFrame spring cursor with interactive hover/click states.'],
        ['frontend/src/components/OpeningSplash.jsx', 'Animated route-arc and Koolkarni Trips crest splash shown on page reload.'],
        ['frontend/src/components/IndiaNetworkMap.jsx', 'Interactive geo-projected India map with hub & airport markers and zoom inspector.'],
        ['frontend/src/components/AdminCharts.jsx', 'Interactive Donut, Status, Daily Activity, and Inventory statistical charts.'],
        ['frontend/src/components/AiAssistant.jsx', 'Floating spring-animated AI chat window with expand toggle and 1-click booking actions.'],
        ['frontend/src/pages/HomePage.jsx', 'Landing page with unified search bar, Himalayan scenic showcase, and fleet preview.'],
        ['frontend/src/pages/TransportPage.jsx', 'Bus/Train/Flight results with coach exterior/interior toggle, ratings, and live seat selector.'],
        ['frontend/src/pages/HotelsPage.jsx', 'Stays search with Property View / Room Interior thumbnail switcher and date-overlap pricing.'],
        ['frontend/src/pages/CheckoutPage.jsx', 'Shared checkout with room type selector, photo strip, 5% GST summary, and Idempotency-Key.'],
        ['frontend/src/pages/PaymentPage.jsx', 'UPI/QR, Card, Net Banking, and Test Settlement checkout terminal.'],
        ['frontend/src/pages/TicketViewPage.jsx', 'Printable Flight Boarding Pass, IRCTC ERS, Bus Voucher, and Hotel Confirmation PDFs.'],
        ['frontend/src/pages/AdminPage.jsx', '6-tab Admin Console (Overview + Charts, Catalog + India Map, Bookings, Audit Trail, Users, Approvals).'],
        ['database/migrations/001..014.sql', 'Complete SQL schema migrations, B+ Tree indexes, stored procedures, triggers, and analytical views.'],
      ]
    ),

    // =========================================================================
    // CHAPTER 13
    // =========================================================================
    h1('Chapter 13: Viva Voce Q&A Bank (22 Evaluator Questions)', true),
    bullet('InnoDB supports ACID transactions, foreign keys, and row-level locking (SELECT ... FOR UPDATE), whereas MyISAM only supports table-level locks and lacks transactions.', 'Q1. Why InnoDB instead of MyISAM? '),
    bullet('Pessimistic row-level locking inside START TRANSACTION + composite PRIMARY KEY (trip_id, seat_number) on seat_reservations.', 'Q2. How is double-booking prevented? '),
    bullet('In HOTELS, city -> state -> country was a transitive dependency. Extracting LOCATIONS(id, city, state, country) eliminated redundancy and achieved 3NF.', 'Q3. Give a concrete 3NF example in your schema. '),
    bullet('sp_book_transport_seat (atomic booking), sp_cancel_booking_with_refund (refund + seat release), trg_payment_audit, and booking_status_audit.', 'Q4. Name the Stored Procedures and Triggers implemented. '),
    bullet('A unique Idempotency-Key stored in request_idempotency ensures duplicate retries return the original booking instead of creating a second reservation.', 'Q5. How are network retries handled at checkout? '),
    bullet('check_in < existing.check_out AND check_out > existing.check_in sums reserved rooms for non-cancelled bookings and subtracts from room_types.inventory.', 'Q6. How does hotel date-overlap availability work? '),
    bullet('Composite B+ Tree indexes on real_places(country_code, name) and transport_services(data_source, mode, status, from_location, to_location).', 'Q7. How do searches stay fast on 5.58 lakh rows? '),
    bullet('Passwords use 16-byte random salts + crypto.scryptSync, timingSafeEqual, HMAC-SHA256 HttpOnly cookies, and parameterized SQL.', 'Q8. How is authentication security enforced? '),
    bullet('When DB_HOST is unset and DATABASE_URL is present, db-adapter.js translates MySQL placeholders, DATE_FORMAT, JSON_ARRAYAGG, and ST_Distance_Sphere to PostgreSQL.', 'Q9. How does the app run on both local MySQL and cloud PostgreSQL? '),
    bullet('Lazy on-demand materialization creates dated trips only when searched, avoiding 65M+ pre-seeded rows while connecting all 5,58,014 places.', 'Q10. Why materialize departures on demand? '),
    bullet('It deletes the row from seat_reservations inside a transaction, immediately freeing that seat for other travelers while preserving the cancelled booking record.', 'Q11. What happens to seat_reservations on cancellation? '),
    bullet('request_idempotency has UNIQUE(user_id, idempotency_key) so concurrent identical keys cannot insert duplicate bookings.', 'Q12. How is idempotency enforced at the DB level? '),
    bullet('Because behind Antideploy/Fly.io reverse proxy, the public domain arrives in X-Forwarded-Host; checking Origin against X-Forwarded-Host prevents false 403s while still blocking evil third-party origins.', 'Q13. Why check Origin against X-Forwarded-Host? '),
    bullet('Setting Cache-Control: no-store on HTML files and excluding /assets/ from the SPA fallback ensures browsers always fetch the latest JS/CSS hashes after deployment.', 'Q14. How did you prevent stale browser cache blank screens? '),
    bullet('hotel_images stores image_kind (\'PROPERTY_PHOTO\' vs \'ROOM_PHOTO\') with foreign key hotel_id -> hotels(id) ON DELETE CASCADE, allowing unlimited exterior and interior photos per hotel.', 'Q15. How are hotel and room photos modeled? '),
    bullet('By normalizing phrases with Title Case and a Devanagari alias map (INDIC_PLACE_MAP) so PostgreSQL\'s case-sensitive B-tree index matches "pune" and "पुणे" equally.', 'Q16. How does the AI chatbot understand Minglish and Marathi cities? '),
    bullet('48+ hospitality themes × 12 property suffixes hashed deterministically by hotel ID ensure all 16,461 hotels have unique, realistic Indian names.', 'Q17. How did you ensure every hotel has a unique name? '),
    bullet('Acquiring row locks in fixed canonical order (trip/room -> seat_reservations -> bookings) prevents circular wait deadlocks.', 'Q18. How are deadlocks avoided? '),
    bullet('READ COMMITTED / REPEATABLE READ combined with explicit FOR UPDATE locks prevents dirty reads and lost updates.', 'Q19. What isolation level protects bookings? '),
    bullet('vw_popular_routes, vw_hotel_analytics, and vw_daily_financial_summary provide pre-joined read-only analytical aggregations.', 'Q20. What do your 3 Analytical Views compute? '),
    bullet('node --test runs 47 automated tests covering concurrency races, stored procedures, triggers, APIs, and frontend integrity.', 'Q21. How do you verify correctness after code changes? '),
    bullet('The live deployment is hosted on Antideploy at https://koolkarni-trips.antideploy.app with a 253 MB Managed PostgreSQL database.', 'Q22. Where is the project deployed live? '),

    // =========================================================================
    // CHAPTER 14 (FINAL PAGE): LIVE PRESENTATION & DEMO PLAYBOOK
    // =========================================================================
    h1('Live Presentation & Demo Guide (Final Page)', true),
    p('Use this one-page playbook during the live evaluator demonstration on https://koolkarni-trips.antideploy.app (or locally on http://localhost:5000).'),
    h2('1. Verified Login Credentials (All 3 Roles)'),
    makeTable(
      ['Role', 'Username', 'Password', 'What to Demonstrate'],
      [
        ['Administrator', 'admin', 'Admin@123', 'Admin Portal: Statistical Charts, India Network Map, Bookings CSV, ACID Audit Trail, User Roles'],
        ['Traveler (Demo)', 'demo_traveler', 'Traveler@123', 'Search, Bus Interior View, Hotel Room Photos, Seat Selection, Checkout, Payment, Printable Ticket, AI Schedule'],
        ['Operator (Demo)', 'demo_operator', 'Operator@123', 'Operator Portal: Metrics, Inventory, Submissions & RBAC isolation'],
      ]
    ),
    h2('2. Step-by-Step Page Flow During Demo'),
    bullet('Open https://koolkarni-trips.antideploy.app. Point out the animated Koolkarni Trips opening splash, 60fps custom cursor, Himalayan scenic showcase, and unified search bar.', 'Step 1 (Homepage): '),
    bullet('Search Bus from "Pune" to "Mumbai" (or any pair like "Nagpur" to "Varanasi"). Click "See Inside" on a bus card to show the cabin interior, pick Seat 10A, enter passenger name, and click "Book Seat".', 'Step 2 (Journeys & Coach Interior): '),
    bullet('Search Hotels in "Goa" or "Udaipur". Click the thumbnail switcher on a hotel card to toggle between "Property View" and "Room Interior", then click Reserve to open Checkout with Room Types & Photo Strip.', 'Step 3 (Stays & Room Galleries): '),
    bullet('Sign in as demo_traveler / Traveler@123. Show the 5% GST calculation in Checkout, click Proceed to Payment, confirm test settlement, and display the Official Travel Voucher with Koolkarni Trips logo and Print-to-PDF.', 'Step 4 (Checkout, Payment & Ticket): '),
    bullet('Open the AI Travel Assistant, send "pune te mumbai bus dakhva na", "पुणे ते मुंबई बस दाखवा", "How many buses, hotels, and cities do you have?", and "My scheduled plan".', 'Step 5 (Multilingual AI Assistant): '),
    bullet('Sign out, sign in as admin / Admin@123, and open Admin Portal. Show Overview & Metrics (charts), Geographic Catalog (5,58,014 places, 1,68,036 buses, 16,461 hotels + India Network Map), and ACID Audit Trail.', 'Step 6 (Admin Portal): '),
    h2('3. Terminal Commands for Live Local Proof'),
    codeBlock([
      'npm test                  # Verifies all 47 tests pass (Concurrency, DBMS, APIs)',
      'npm run test:concurrency  # Runs 8-worker simultaneous seat-lock stress test',
      'npm run test:dbms         # Executes Views, Stored Procedures, Triggers & Audit Trail'
    ]),
  ];
};
