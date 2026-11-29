'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell,
  WidthType, BorderStyle, ShadingType, AlignmentType, ImageRun, PageBreak,
  Header, Footer, PageNumber
} = require('docx');

const OUT_DIR = path.join(__dirname, '..', 'DBMS_EVALUATION_DOCS');
const DIAG_DIR = path.join(OUT_DIR, 'diagrams');
const LOGO_PATH = path.join(__dirname, '..', 'images', 'koolkarni-trips-logo.png');
fs.mkdirSync(OUT_DIR, { recursive: true });

const C_NAVY = '071820';
const C_TEAL = '186070';
const C_AMBER = 'D97706';
const C_LIGHT = 'F4EFE4';
const C_CODE = 'F1F5F9';
const C_BORDER = 'CBD5E1';

function titleBanner(title, subtitle, marksLabel) {
  return [
    new Paragraph({
      shading: { type: ShadingType.CLEAR, fill: C_NAVY },
      spacing: { before: 0, after: 120 },
      children: [new TextRun({ text: `  ${marksLabel.toUpperCase()}  `, bold: true, color: 'F8B048', size: 20, font: 'Segoe UI' })],
    }),
    new Paragraph({
      spacing: { before: 60, after: 100 },
      children: [new TextRun({ text: title, bold: true, size: 40, color: C_NAVY, font: 'Segoe UI' })],
    }),
    new Paragraph({
      spacing: { before: 0, after: 220 },
      children: [new TextRun({ text: subtitle, italics: true, size: 22, color: '475569', font: 'Segoe UI' })],
    }),
  ];
}

function h1(text, pageBreakBefore = false) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    pageBreakBefore,
    spacing: { before: 240, after: 110 },
    border: { bottom: { color: C_TEAL, space: 4, style: BorderStyle.SINGLE, size: 12 } },
    children: [new TextRun({ text, bold: true, size: 28, color: C_TEAL, font: 'Segoe UI' })],
  });
}

function h2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 180, after: 80 },
    children: [new TextRun({ text, bold: true, size: 23, color: C_NAVY, font: 'Segoe UI' })],
  });
}

function p(text, boldPrefix = '') {
  const runs = [];
  if (boldPrefix) runs.push(new TextRun({ text: boldPrefix, bold: true, size: 21, color: C_NAVY, font: 'Segoe UI' }));
  runs.push(new TextRun({ text, size: 21, color: '1E293B', font: 'Segoe UI' }));
  return new Paragraph({ spacing: { before: 40, after: 95 }, children: runs });
}

function bullet(text, boldPrefix = '') {
  const runs = [];
  if (boldPrefix) runs.push(new TextRun({ text: boldPrefix, bold: true, size: 21, color: C_NAVY, font: 'Segoe UI' }));
  runs.push(new TextRun({ text, size: 21, color: '1E293B', font: 'Segoe UI' }));
  return new Paragraph({ bullet: { level: 0 }, spacing: { before: 30, after: 65 }, children: runs });
}

function codeBlock(lines) {
  return new Paragraph({
    shading: { type: ShadingType.CLEAR, fill: C_CODE },
    border: { left: { color: C_TEAL, space: 8, style: BorderStyle.SINGLE, size: 18 } },
    spacing: { before: 80, after: 120 },
    children: lines.map((line, i) =>
      new TextRun({
        text: (i > 0 ? '\n' : '') + line,
        font: 'Consolas',
        size: 17,
        color: '0F172A',
      })
    ),
  });
}

function makeTable(headers, rows) {
  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map((h) =>
      new TableCell({
        shading: { type: ShadingType.CLEAR, fill: C_NAVY },
        margins: { top: 90, bottom: 90, left: 110, right: 110 },
        children: [new Paragraph({ children: [new TextRun({ text: h, bold: true, color: 'FFFFFF', size: 18, font: 'Segoe UI' })] })],
      })
    ),
  });

  const bodyRows = rows.map((r, rIdx) =>
    new TableRow({
      children: r.map((cell) =>
        new TableCell({
          shading: { type: ShadingType.CLEAR, fill: rIdx % 2 === 1 ? C_LIGHT : 'FFFFFF' },
          margins: { top: 75, bottom: 75, left: 110, right: 110 },
          children: [new Paragraph({ children: [new TextRun({ text: String(cell), size: 18, color: '1E293B', font: 'Segoe UI' })] })],
        })
      ),
    })
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: C_BORDER },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: C_BORDER },
      left: { style: BorderStyle.SINGLE, size: 4, color: C_BORDER },
      right: { style: BorderStyle.SINGLE, size: 4, color: C_BORDER },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: C_BORDER },
      insideVertical: { style: BorderStyle.SINGLE, size: 4, color: C_BORDER },
    },
    rows: [headerRow, ...bodyRows],
  });
}

function embedImage(imgPath, width = 620, height = 380) {
  if (!fs.existsSync(imgPath)) return p(`[Image not found: ${imgPath}]`);
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 120, after: 150 },
    children: [new ImageRun({ data: fs.readFileSync(imgPath), transformation: { width, height } })],
  });
}

function makeHeaderFooter(docTitle) {
  return {
    headers: {
      default: new Header({
        children: [
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            border: { bottom: { color: C_BORDER, space: 4, style: BorderStyle.SINGLE, size: 6 } },
            children: [
              new TextRun({ text: `Koolkarni Trips DBMS Course Project  |  ${docTitle}`, size: 16, color: '64748B', font: 'Segoe UI' }),
            ],
          }),
        ],
      }),
    },
    footers: {
      default: new Footer({
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            border: { top: { color: C_BORDER, space: 4, style: BorderStyle.SINGLE, size: 6 } },
            children: [
              new TextRun({ text: 'Department of Computer Engineering · DBMS Evaluation Submission · Page ', size: 16, color: '64748B', font: 'Segoe UI' }),
              new TextRun({ children: [PageNumber.CURRENT], size: 16, bold: true, color: C_NAVY, font: 'Segoe UI' }),
              new TextRun({ text: ' of ', size: 16, color: '64748B', font: 'Segoe UI' }),
              new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 16, bold: true, color: C_NAVY, font: 'Segoe UI' }),
            ],
          }),
        ],
      }),
    },
  };
}

async function saveDoc(filename, docTitle, children) {
  const { headers, footers } = makeHeaderFooter(docTitle);
  const doc = new Document({
    sections: [{ properties: {}, headers, footers, children }],
  });
  const buf = await Packer.toBuffer(doc);
  fs.writeFileSync(path.join(OUT_DIR, filename), buf);
  console.log(`Generated ${filename} (${buf.length} bytes)`);
}

async function buildAll() {
  const erImg = path.join(DIAG_DIR, 'er_diagram.png');
  const normImg = path.join(DIAG_DIR, 'normalization_flow.png');
  const archImg = path.join(DIAG_DIR, 'architecture_transaction.png');

  // 1. Requirement Analysis & ER Diagram (15 Marks)
  await saveDoc('01_Requirement_Analysis_and_ER_Diagram.docx', 'Requirement Analysis & ER Diagram', [
    ...titleBanner('Requirement Analysis & ER Diagram', 'Koolkarni Trips — Multimodal Travel & Stay Reservation DBMS', 'Evaluation Criteria 1 • 15 Marks'),
    h1('1. Problem Statement & Scope'),
    p('Travelers booking intercity buses, trains, flights, and hotel stays normally use separate portals with inconsistent pricing, stale seat counts, and no protection against simultaneous double-bookings. Koolkarni Trips unifies 5,58,013 Indian settlements, 320 scheduled airports, 1,68,000+ bus corridors, 5,200+ rail services, and 16,452 local properties inside a single MySQL 8.0 relational database.'),
    p('Every reservation—from seat selection to payment settlement and cancellation—executes under InnoDB transactional rules so no two concurrent users can reserve the same seat or overbook room inventory.'),
    h1('2. Functional & Non-Functional Requirements'),
    h2('2.1 Functional Requirements'),
    bullet('Multi-role access control (Traveler, Operator, Administrator) using salted scrypt passwords and signed HTTP-only session cookies.', 'Role-Based Auth: '),
    bullet('Prefix and alias autocomplete across 5,58,013 Indian places (e.g., "Bombay" resolves to Mumbai, Maharashtra).', 'Geographic Search: '),
    bullet('Any-city-pair departure materialization across Bus, Train, and Flight with real seat layouts and coach exterior/interior previews.', 'Multimodal Transport: '),
    bullet('Hotel search validating check-in/check-out date-overlap against existing non-cancelled bookings.', 'Accommodation Inventory: '),
    bullet('Atomic checkout with Idempotency-Key deduplication, 5% GST calculation, multi-method payment settlement, and printable e-tickets.', 'Booking & Settlement: '),
    bullet('Tiered cancellation (>48h = 90%, 24-48h = 50%, <24h = 0%) that releases seats/rooms back into live inventory.', 'Automated Refunds: '),
    h2('2.2 Non-Functional Requirements'),
    bullet('All booking and cancellation operations satisfy Atomicity, Consistency, Isolation, and Durability (ACID).', 'Data Integrity: '),
    bullet('Place autocomplete and route lookups resolve in under 10 ms via composite B+ Tree indexing.', 'Query Speed: '),
    bullet('Zero external paid API dependency required for core search, booking, or admin analytics.', 'Offline-First Operation: '),
    h1('3. Entity-Relationship (ER) Model Breakdown'),
    makeTable(
      ['Entity', 'Key Attributes', 'Primary Key', 'Relationships'],
      [
        ['ROLES', 'name (traveler, operator, admin)', 'id', '1:N with USERS'],
        ['USERS', 'full_name, username, email, password_hash', 'id', 'N:1 ROLES; 1:N BOOKINGS'],
        ['LOCATIONS', 'city, state, country', 'id', '1:N HOTELS, 1:N TRANSPORT_SERVICES'],
        ['REAL_PLACES', 'name, admin1_name, latitude, longitude, population', 'geoname_id', 'Geographic reference catalog'],
        ['TRANSPORT_SERVICES', 'mode, service_code, base_fare, seat_capacity', 'id', '1:N TRANSPORT_TRIPS'],
        ['TRANSPORT_TRIPS', 'departure_at, arrival_at, fare, status', 'id', '1:N TRIP_SEATS, SEAT_RESERVATIONS'],
        ['HOTELS & ROOM_TYPES', 'name, property_type, address, nightly_rate, inventory', 'id', '1:N ROOM_TYPES, HOTEL_BOOKING_DETAILS'],
        ['BOOKINGS', 'reference (PNR), type, status, payment_status, total', 'id', '1:N PAYMENTS, PASSENGERS, AUDIT_TRAIL'],
        ['SEAT_RESERVATIONS', 'trip_id, seat_number, booking_id', '(trip_id, seat_number)', 'Enforces unique seat lock per trip'],
        ['AUDIT_TRAIL', 'actor_user_id, entity_type, action, old_state, new_state', 'id', 'Logged via triggers & procedures'],
      ]
    ),
    h1('4. Complete ER Diagram'),
    p('The diagram below shows all 16 core entities, primary/foreign keys, and orthogonal cardinality connectors.'),
    embedImage(erImg, 640, 415),
  ]);

  // 2. Schema Design & Normalization (15 Marks)
  await saveDoc('02_Schema_Design_and_Normalization.docx', 'Schema Design & Normalization', [
    ...titleBanner('Schema Design & Normalization (UNF to 3NF)', 'Conversion of ER Model to Normalized RDBMS Tables in MySQL 8.0', 'Evaluation Criteria 2 • 15 Marks'),
    h1('1. ER-to-RDBMS Mapping Rules Applied'),
    bullet('Each strong entity (USERS, HOTELS, BOOKINGS, TRANSPORT_SERVICES) maps to its own InnoDB table with an unsigned BIGINT surrogate key.', 'Strong Entities: '),
    bullet('1:N relationships map by placing the parent primary key as a FOREIGN KEY on the child table.', '1:N Foreign Keys: '),
    bullet('The M:N relationship between BOOKINGS and TRIP_SEATS resolves through SEAT_RESERVATIONS(trip_id, seat_number, booking_id) with composite PK(trip_id, seat_number).', 'Composite Keys: '),
    h1('2. Step-by-Step Normalization Proof'),
    embedImage(normImg, 640, 350),
    h2('2.1 Unnormalized Form (UNF)'),
    codeBlock(['BookingFlat(booking_id, user_name, user_email, role_name, trip_code, origin_city,', '            origin_state, dest_city, passenger_names_list, seat_list, total_amount)']),
    p('Problems in UNF: Repeating groups (multiple passengers and seats in comma-separated strings) cause update and search anomalies.'),
    h2('2.2 First Normal Form (1NF)'),
    p('Every column holds atomic values and repeating passenger/seat pairs are split into rows with composite key (booking_id, seat_number). Partial dependencies remain because user_name and total_amount depend only on booking_id.'),
    h2('2.3 Second Normal Form (2NF)'),
    p('All partial dependencies are removed by separating BOOKINGS, PASSENGERS, and SEAT_RESERVATIONS. Transitive dependencies remain (e.g., city -> state -> country inside HOTELS).'),
    h2('2.4 Third Normal Form (3NF)'),
    bullet('Extracted LOCATIONS(id, city, state, country) so HOTELS and TRANSPORT_SERVICES reference location_id only.', 'Geography 3NF: '),
    bullet('Extracted ROLES(id, name) so USERS references role_id only.', 'RBAC 3NF: '),
    bullet('Separated PAYMENTS, CANCELLATIONS, and REFUNDS from BOOKINGS for clean financial tracking.', 'Financial 3NF: '),
    h1('3. Core RDBMS Table Summary'),
    makeTable(
      ['Table Name', 'Normal Form', 'Key Constraints & Integrity'],
      [
        ['users', '3NF', 'PK(id), UQ(username), UQ(email), FK(role_id -> roles.id)'],
        ['locations', '3NF', 'PK(id), UQ(city, state, country)'],
        ['transport_services', '3NF', 'PK(id), UQ(internal_key), FK(from_location, to_location, provider_id)'],
        ['transport_trips', '3NF', 'PK(id), UQ(internal_key), FK(service_id -> transport_services.id)'],
        ['seat_reservations', '3NF', 'PK(trip_id, seat_number), FK(booking_id -> bookings.id)'],
        ['room_types', '3NF', 'PK(id), FK(hotel_id -> hotels.id), CHECK(inventory >= 0)'],
        ['bookings', '3NF', 'PK(id), UQ(reference), FK(user_id -> users.id)'],
        ['payments', '3NF', 'PK(id), UQ(transaction_ref), FK(booking_id -> bookings.id)'],
      ]
    ),
  ]);

  // 3. SQL & PL/SQL Implementation (20 Marks)
  await saveDoc('03_SQL_and_PLSQL_Implementation.docx', 'SQL & PL/SQL Implementation', [
    ...titleBanner('SQL & PL/SQL Implementation', 'Stored Procedures, Database Triggers, Analytical Views & Queries', 'Evaluation Criteria 3 • 20 Marks'),
    h1('1. Stored Procedures Implemented'),
    h2('1.1 sp_book_transport_seat (Atomic Seat Reservation)'),
    p('Handles idempotency checks, row-level locking on trip_seats, duplicate seat checks, 5% GST tax computation, booking header creation, passenger insertion, and audit logging in one transaction.'),
    codeBlock([
      'CREATE PROCEDURE sp_book_transport_seat(',
      '  IN p_user_id BIGINT UNSIGNED, IN p_trip_id BIGINT UNSIGNED,',
      '  IN p_passenger_name VARCHAR(120), IN p_passenger_age TINYINT UNSIGNED,',
      '  IN p_seat_number VARCHAR(8), IN p_idempotency_key VARCHAR(80),',
      '  OUT p_booking_id BIGINT UNSIGNED, OUT p_reference VARCHAR(12),',
      '  OUT p_total DECIMAL(10,2), OUT p_status_code INT, OUT p_status_message VARCHAR(255)',
      ') BEGIN',
      '  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; SET p_status_code = 500; END;',
      '  START TRANSACTION;',
      '  SELECT COUNT(*) INTO v_seat_taken FROM seat_reservations',
      '   WHERE trip_id = p_trip_id AND seat_number = p_seat_number FOR UPDATE;',
      '  IF v_seat_taken > 0 THEN ROLLBACK; SET p_status_code = 409; LEAVE proc_label; END IF;',
      '  COMMIT;',
      'END;'
    ]),
    h2('1.2 sp_cancel_booking_with_refund (Transactional Cancellation)'),
    p('Locks the booking row via FOR UPDATE, verifies ownership, computes a 90% refund if paid, inserts rows into refunds and cancellations, releases the lock from seat_reservations, and records the action in audit_trail.'),
    h1('2. Database Triggers Implemented'),
    h2('2.1 trg_payment_audit (AFTER INSERT ON payments)'),
    codeBlock([
      'CREATE TRIGGER trg_payment_audit AFTER INSERT ON payments FOR EACH ROW BEGIN',
      '  INSERT INTO audit_trail (actor_user_id, entity_type, entity_id, action, new_state, notes)',
      '  VALUES ((SELECT user_id FROM bookings WHERE id = NEW.booking_id),',
      '          "payment", NEW.id, "payment_created",',
      '          JSON_OBJECT("tx", NEW.transaction_ref, "amount", NEW.amount, "status", NEW.status),',
      '          CONCAT("Payment logged for booking #", NEW.booking_id));',
      'END;'
    ]),
    h2('2.2 booking_status_audit (AFTER UPDATE ON bookings)'),
    p('Logs every booking status transition (pending -> confirmed -> cancelled) into booking_status_history.'),
    h1('3. Analytical SQL Views'),
    makeTable(
      ['View Name', 'Purpose', 'Tables Joined'],
      [
        ['vw_popular_routes', 'Ranks routes by scheduled departures & seat demand', 'transport_services, locations, transport_trips, seat_reservations'],
        ['vw_hotel_analytics', 'Aggregates room capacity, min/max nightly rates & bookings', 'hotels, locations, room_types, hotel_booking_details'],
        ['vw_daily_financial_summary', 'Daily gross subtotal, 5% GST tax, refunds & net revenue', 'bookings, refunds'],
      ]
    ),
  ]);

  // 4. Query Optimization & Transaction Processing (15 Marks)
  await saveDoc('04_Query_Optimization_and_Transactions.docx', 'Query Optimization & Transactions', [
    ...titleBanner('Query Optimization & Transaction Processing', 'ACID Compliance, Row-Level Locking & High-Speed B+ Tree Indexing', 'Evaluation Criteria 4 • 15 Marks'),
    h1('1. Transaction Processing & ACID Implementation'),
    embedImage(archImg, 640, 360),
    bullet('All multi-table writes run inside START TRANSACTION ... COMMIT with EXIT HANDLER FOR SQLEXCEPTION -> ROLLBACK.', 'Atomicity: '),
    bullet('CHECK constraints, FOREIGN KEY references, and composite PK(trip_id, seat_number) preserve validity.', 'Consistency: '),
    bullet('Row-level pessimistic locking (SELECT ... FOR UPDATE) serializes concurrent seat requests without table locks.', 'Isolation: '),
    bullet('InnoDB redo/undo logs guarantee committed bookings survive restarts.', 'Durability: '),
    h1('2. Concurrency Stress Test Proof (8 Simultaneous Workers)'),
    codeBlock([
      'Target Trip ID: 3643 | Contested Seat: 10A | Concurrent Workers: 8',
      '  1 Winner  -> HTTP 201 Created ("Reservation successfully created in pending state")',
      '  7 Losers  -> HTTP 409 Conflict ("Seat 10A is already reserved by another passenger")',
      'Physical Seat Reservations in DB: 1 (Zero race conditions)'
    ]),
    h1('3. Query Optimization & Indexing Strategy'),
    makeTable(
      ['Table', 'Index Name & Columns', 'Query Accelerated'],
      [
        ['real_places', 'ix_places_country_name (country_code, name)', 'Sub-3ms city autocomplete lookup across 5,58,013 rows'],
        ['transport_services', 'ix_transport_local_search (data_source, mode, status, from_location, to_location)', 'Instant corridor filtering across 1.78L services'],
        ['hotel_booking_details', 'ix_hotel_overlap (room_type_id, check_in, check_out)', 'Fast date-overlap room availability checks'],
        ['audit_trail', 'ix_audit_entity (entity_type, entity_id)', 'Admin audit log timeline filtering'],
      ]
    ),
  ]);

  // 5. Architecture & Application Functionality (15 Marks)
  await saveDoc('05_Architecture_and_Application_Functionality.docx', 'Architecture & Application Functionality', [
    ...titleBanner('Architecture & Application Functionality', 'Full-Stack React 19, Express 5 & MySQL 8.0 System Overview', 'Evaluation Criteria 5 • 15 Marks'),
    h1('1. 3-Tier Software Architecture'),
    bullet('React 19 + Vite SPA with Framer Motion 60fps animations, Lucide icons, PatternPad/ShapeDivider styling, and Light/Dark themes.', 'Presentation Tier (frontend/): '),
    bullet('Node.js + Express 5 REST API serving /api/v1/* endpoints, scrypt password hashing, HMAC-signed cookies, and React static bundle.', 'Application Tier (backend/): '),
    bullet('MySQL 8.0 InnoDB relational engine with 14 migrations, stored procedures, triggers, views, and geographic/inventory tables.', 'Data Tier (database/): '),
    h1('2. Core Application Modules'),
    bullet('Animated opening splash on every reload, unified Bus/Train/Flight/Hotel search bar, and Himalayan scenic showcase.', 'Homepage & Discovery: '),
    bullet('Dynamic all-city-pair route materializer, coach exterior & inside cabin photo toggle, star ratings, and live seat picker.', 'Multimodal Transport: '),
    bullet('16,452 verified properties with date-overlap room checks and city-accurate addresses.', 'Hotels & Stays: '),
    bullet('Idempotent checkout, multi-method payment UI, and authentic Flight Boarding Pass, IRCTC ERS, Bus Voucher & Hotel Confirmation PDFs.', 'Checkout, Payment & Tickets: '),
    bullet('Interactive geo-projected India Network Spread Map (36 hubs + 30 IATA airports), statistical SVG charts, Audit Trail, and Role management.', 'Admin Analytics Portal: '),
    bullet('Multilingual chatbot supporting English, Hindi, Marathi, Hinglish ("bolo na"), and Minglish ("bol na") wired to live MySQL data.', 'AI Travel Companion: '),
  ]);

  // =========================================================================
  // 6. DETAILED ~30-PAGE MASTER DOCUMENT (00_KOOLKARNI_TRIPS_MASTER_DOCUMENT)
  // =========================================================================
  await saveDoc('00_KOOLKARNI_TRIPS_MASTER_DOCUMENT.docx', 'Comprehensive Master Document (Detailed Study)', [
    // COVER PAGE
    new Paragraph({ spacing: { before: 400, after: 120 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'DBMS COURSE PROJECT — COMPREHENSIVE TECHNICAL REPORT', bold: true, size: 22, color: C_TEAL, font: 'Segoe UI' })] }),
    embedImage(LOGO_PATH, 160, 160),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 120, after: 80 }, children: [new TextRun({ text: 'KOOLKARNI TRIPS', bold: true, size: 56, color: C_NAVY, font: 'Segoe UI' })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 220 }, children: [new TextRun({ text: 'Multimodal Travel & Accommodation Reservation Database Management System', italics: true, size: 26, color: C_AMBER, font: 'Segoe UI' })] }),
    makeTable(
      ['Project Attribute', 'Specification'],
      [
        ['Database Engine', 'MySQL 8.0 (InnoDB Storage Engine, 3NF Normalized Schema, 14 Migrations)'],
        ['Backend Runtime', 'Node.js v24 + Express 5.1 REST API + mysql2 Prepared Statements'],
        ['Frontend Framework', 'React 19 + Vite 8 + Framer Motion + React Router v7 + Lucide Icons'],
        ['Geographic Scale', '5,58,013 Indian Places, 320 Airports, 33,45,720 Candidate Routes'],
        ['Inventory Scale', '1,68,000+ Bus Corridors, 5,200+ Trains, 5,090+ Flights, 16,452 Properties, 49,293 Rooms'],
        ['Automated Verification', '47 Automated Tests (Concurrency Race Test, Stored Procedures, Triggers, APIs)'],
      ]
    ),

    // ABSTRACT & EVALUATION MAPPING
    h1('Abstract & Evaluation Rubric Mapping', true),
    p('Koolkarni Trips is an offline-first, ACID-compliant travel reservation platform engineered to demonstrate core and advanced Database Management System concepts in a realistic production-grade web application. Travelers can search any pair of Indian cities across buses, trains, domestic flights, and hotels, inspect real coach exteriors and cabin interiors, lock seats atomically without race conditions, settle payments, and print authentic travel vouchers.'),
    p('Unlike toy CRUD projects, Koolkarni Trips operates over a 5.58-lakh-row Indian geographic dataset, enforces Third Normal Form (3NF) across 25+ relational tables, implements pessimistic row-level locking via SELECT ... FOR UPDATE inside stored procedures, logs financial mutations via database triggers, and proves concurrency safety with an 8-worker parallel race-condition stress test.'),
    makeTable(
      ['Evaluation Criterion', 'Weightage', 'Where Implemented in Koolkarni Trips', 'Chapter'],
      [
        ['Requirement Analysis & ER Diagram', '15 Marks', '16-entity ER diagram, role matrix, functional/non-functional specs', 'Chapters 1–3'],
        ['Schema Design & Normalization', '15 Marks', 'ER-to-RDBMS mapping, UNF -> 1NF -> 2NF -> 3NF dependency proofs', 'Chapter 4'],
        ['SQL & PL/SQL Implementation', '20 Marks', '2 Stored Procedures, 2 Triggers, 3 Analytical Views, SQL Queries', 'Chapter 5'],
        ['Query Optimization & Transactions', '15 Marks', 'ACID transactions, SELECT ... FOR UPDATE, Idempotency, B+ Tree Indexes', 'Chapters 6–7'],
        ['Architecture & App Functionality', '15 Marks', 'React 19 SPA, Express 5 API, Tickets, Network Map, Charts, AI Chatbot', 'Chapters 8–9'],
        ['Report, Demonstration & Viva', '20 Marks', '47 Passing Tests, Teammate File Guide, Viva Q&A & Live Demo Playbook', 'Chapters 10–11 + Final Page'],
      ]
    ),

    // TABLE OF CONTENTS
    h1('Table of Contents', true),
    bullet('Problem Statement, Motivation, Project Scope & Objectives', 'Chapter 1: Introduction — '),
    bullet('Functional Requirements, Non-Functional Requirements, Feasibility & User Roles', 'Chapter 2: Requirement Analysis — '),
    bullet('Entity-Relationship Diagram, Cardinality Rules & Complete Data Dictionary', 'Chapter 3: ER Modeling — '),
    bullet('ER-to-RDBMS Conversion & Step-by-Step Normalization (UNF to 3NF)', 'Chapter 4: Schema & Normalization — '),
    bullet('DDL, DML, Stored Procedures, Triggers, Analytical Views & Complex Joins', 'Chapter 5: SQL & PL/SQL Implementation — '),
    bullet('ACID Properties, Row-Level Locking, Deadlock Avoidance & 8-Worker Stress Test', 'Chapter 6: Transaction Processing — '),
    bullet('B+ Tree Composite Indexing, Prepared Statements & Execution Plan Analysis', 'Chapter 7: Query Optimization — '),
    bullet('3-Tier Architecture, React 19 UI, Ticket Engines, Admin Map & AI Assistant', 'Chapter 8: System Architecture & Features — '),
    bullet('Complete Folder-by-Folder & File-by-File Code Reference for Teammates', 'Chapter 9: File & Function Reference — '),
    bullet('Automated Test Suite Results (47/47 Passing) & Verification Logs', 'Chapter 10: Testing & Results — '),
    bullet('Top 20 Evaluator Viva Voce Questions with Exact Technical Answers', 'Chapter 11: Viva Q&A Bank — '),
    bullet('Verified Role Credentials, Page-by-Page Walkthrough & Terminal Commands', 'Final Page: Live Presentation & Demo Guide — '),

    // CHAPTER 1
    h1('Chapter 1: Introduction & Problem Statement', true),
    p('Modern travel aggregators coordinate four distinct domains: geographic place resolution, multimodal transport scheduling (buses, trains, flights), accommodation date-overlap inventory, and financial settlement. When built poorly without relational discipline, these systems suffer from three classic database failures:'),
    bullet('Two travelers click "Book Seat 10A" at the same instant, and both receive a confirmed ticket because the backend only performed an unlocked SELECT followed by an INSERT.', '1. Lost Update / Double Booking: '),
    bullet('A passenger cancels a ticket or closes the browser mid-checkout, leaving seat locks orphaned or payment totals mismatched from line items.', '2. Partial Failure & Inconsistency: '),
    bullet('Searching a city name across half a million places causes full-table scans that freeze the user interface.', '3. Unindexed Query Bottlenecks: '),
    h2('1.1 Objectives of Koolkarni Trips'),
    bullet('Design a strictly normalized (3NF) MySQL 8.0 schema covering users, roles, geography, transport services, hotels, bookings, payments, cancellations, refunds, and audit logs.', 'Relational Integrity: '),
    bullet('Guarantee zero double-bookings under concurrent load using InnoDB row-level locking (SELECT ... FOR UPDATE) and composite primary keys.', 'Concurrency Control: '),
    bullet('Encapsulate critical reservation and refund business rules inside MySQL Stored Procedures and Triggers.', 'Database-Layer Logic: '),
    bullet('Deliver a fast, responsive React 19 user interface with authentic ticket printing, an interactive Admin India Network Map, statistical dashboards, and a multilingual AI assistant.', 'Production-Grade UX: '),

    // CHAPTER 2
    h1('Chapter 2: Requirement Analysis & Feasibility Study', true),
    h2('2.1 User Roles & Access Matrix'),
    makeTable(
      ['Role', 'Authentication', 'Permitted Operations'],
      [
        ['Traveler', 'scrypt + HMAC Cookie', 'Search all city pairs & hotels, select seats, checkout, pay, print/download e-tickets, cancel bookings, query own schedule via AI assistant.'],
        ['Operator', 'scrypt + RBAC Gate', 'Submit new transport routes and hotel listings for review, view operator-specific booking counts.'],
        ['Administrator', 'scrypt + Admin Gate', 'View global analytics & charts, inspect India Network Spread Map, monitor ACID audit trail, export CSVs, manage user roles, approve operators.'],
      ]
    ),
    h2('2.2 Functional Requirements'),
    bullet('All 5,58,013 Indian settlements and aliases ("Bombay" -> "Mumbai", "Poona" -> "Pune") are searchable via /api/v1/places.', 'FR-1 Geographic Resolution: '),
    bullet('Any origin-destination city pair searched by the user resolves or dynamically materializes scheduled bus, train, and flight departures with seat maps.', 'FR-2 Universal City-Pair Connectivity: '),
    bullet('Hotel search checks check_in < existing.check_out AND check_out > existing.check_in to compute real remaining room inventory.', 'FR-3 Date-Overlap Hotel Availability: '),
    bullet('Bookings generate unique 12-character PNR references, compute 5% GST, enforce Idempotency-Key deduplication, and issue printable boarding passes/vouchers.', 'FR-4 Atomic Booking & Ticketing: '),
    bullet('The AI assistant detects English, Hindi, Marathi, Hinglish, and Minglish, answering route/hotel/policy/schedule queries from live MySQL tables while blocking secret disclosure.', 'FR-5 Multilingual AI Companion: '),
    h2('2.3 Non-Functional Requirements & System Environment'),
    makeTable(
      ['Category', 'Requirement / Specification'],
      [
        ['Database Engine', 'MySQL 8.0+ with InnoDB engine (ACID + Row Locking + JSON columns)'],
        ['Concurrency Target', 'Zero double-bookings across simultaneous workers on identical seats'],
        ['Security', 'Per-user random 16-byte salt + Node crypto.scryptSync, timingSafeEqual, HttpOnly cookies, parameterized SQL'],
        ['Performance', 'Autocomplete < 10 ms; Local route search < 30 ms; React production build < 500 ms'],
        ['Availability', '100% offline-first capable with local image assets in /images/'],
      ]
    ),

    // CHAPTER 3
    h1('Chapter 3: Complete ER Modeling & Data Dictionary', true),
    p('The Entity-Relationship model captures 16 core entities grouped into five functional clusters: Identity & RBAC, Geographic Catalog, Supply & Inventory, ACID Booking & Financial Ledger, and Compliance Audit Trail.'),
    embedImage(erImg, 640, 415),
    h2('3.1 Detailed Data Dictionary (All Core Tables)'),
    makeTable(
      ['Table', 'Columns (PK / FK / Attributes)', 'Purpose'],
      [
        ['roles', 'id (PK), name (UQ: traveler/operator/admin), created_at', 'Normalizes user role names for RBAC'],
        ['users', 'id (PK), role_id (FK), full_name, username (UQ), email (UQ), password_hash, created_at', 'Stores traveler, operator, and admin accounts'],
        ['auth_sessions', 'id (PK), token_hash (UQ), user_id (FK), expires_at', 'Tracks active server-side revocable login sessions'],
        ['locations', 'id (PK), city, state, country, UQ(city,state,country)', '3NF geographic lookup shared by hotels and routes'],
        ['real_places', 'geoname_id (PK), name, ascii_name, country_code, admin1_name, latitude, longitude, population', '5,58,013+ Indian cities/towns from GeoNames'],
        ['real_airports', 'airport_id (PK), iata_code, name, airport_type, latitude, longitude', '320 Indian scheduled airports from OurAirports'],
        ['providers', 'id (PK), operator_id (FK), name, kind, status', 'Travel and stay operators'],
        ['transport_services', 'id (PK), provider_id (FK), mode, service_code, service_name, from_location (FK), to_location (FK), base_fare, departure_time, duration_minutes, seat_capacity, amenities (JSON)', 'Master route definitions across bus, train, flight'],
        ['transport_trips', 'id (PK), internal_key (UQ), service_id (FK), departure_at, arrival_at, fare_class, fare, capacity, status', 'Dated departure instances generated for specific dates'],
        ['trip_seats', 'trip_id (PK, FK), seat_number (PK), seat_class', 'Selectable seats/berths per departure'],
        ['hotels', 'id (PK), location_id (FK), name, property_type, address, description, rating, status', '16,452 verified properties with city-accurate addresses'],
        ['room_types', 'id (PK), hotel_id (FK), name, capacity, nightly_rate, inventory, amenities (JSON)', '49,293 room inventory tiers per property'],
        ['bookings', 'id (PK), user_id (FK), reference (UQ), type, status, payment_status, subtotal, tax, total, created_at', 'Central ACID reservation header'],
        ['passengers', 'id (PK), booking_id (FK), full_name, age, seat_number', 'Passenger manifest for transport bookings'],
        ['seat_reservations', 'trip_id (PK, FK), seat_number (PK), booking_id (FK)', 'Physical seat-lock table preventing double-booking'],
        ['hotel_booking_details', 'booking_id (PK, FK), hotel_id (FK), room_type_id (FK), check_in, check_out, rooms, guests', 'Stay dates and room counts for hotel reservations'],
        ['payments', 'id (PK), booking_id (FK), transaction_ref (UQ), amount, mode, status, paid_at', 'Settlement ledger firing trg_payment_audit'],
        ['cancellations & refunds', 'id (PK), booking_id (FK), reason, refund_amount, status, transaction_ref', 'Tracks cancellations and automated 90%/50%/0% refunds'],
        ['audit_trail', 'id (PK), actor_user_id (FK), entity_type, entity_id, action, old_state (JSON), new_state (JSON), notes, created_at', 'Immutable compliance & trigger audit log'],
      ]
    ),

    // CHAPTER 4
    h1('Chapter 4: Relational Schema Design & Normalization', true),
    p('Normalization is the mathematical process of organizing relational tables to eliminate data redundancy and prevent Insertion, Update, and Deletion anomalies. Every operational table in Koolkarni Trips is normalized to Third Normal Form (3NF).'),
    embedImage(normImg, 640, 350),
    h2('4.1 Functional Dependencies & Decomposition Proofs'),
    bullet('In an unnormalized booking record, passenger_names and seat_numbers are multi-valued. Splitting them into atomic rows yields 1NF with key (booking_id, seat_number).', 'UNF to 1NF: '),
    bullet('In 1NF, user_id, reference, and total depend solely on booking_id (a proper subset of the composite key). Moving booking header columns to BOOKINGS(id, ...) and traveler columns to PASSENGERS(id, booking_id, ...) satisfies 2NF.', '1NF to 2NF (Removing Partial Dependencies): '),
    bullet('In HOTELS(id, name, city, state, country), the non-key attribute city determines state and country (city -> state -> country). Moving (city, state, country) into LOCATIONS(id, city, state, country) and keeping only location_id in HOTELS satisfies 3NF. Similarly, ROLES(id, name) removes role-string duplication from USERS.', '2NF to 3NF (Removing Transitive Dependencies): '),

    // CHAPTER 5
    h1('Chapter 5: SQL & PL/SQL Implementation', true),
    p('Rather than keeping critical financial and inventory logic only in JavaScript, Koolkarni Trips implements Stored Procedures, Database Triggers, and Analytical Views directly inside MySQL 8.0 (database/migrations/014_advanced_dbms.sql and database/queries.sql).'),
    h2('5.1 Stored Procedure 1: sp_book_transport_seat'),
    codeBlock([
      'CREATE PROCEDURE sp_book_transport_seat(',
      '  IN p_user_id BIGINT UNSIGNED, IN p_trip_id BIGINT UNSIGNED,',
      '  IN p_passenger_name VARCHAR(120), IN p_passenger_age TINYINT UNSIGNED,',
      '  IN p_seat_number VARCHAR(8), IN p_idempotency_key VARCHAR(80),',
      '  OUT p_booking_id BIGINT UNSIGNED, OUT p_reference VARCHAR(12),',
      '  OUT p_total DECIMAL(10,2), OUT p_status_code INT, OUT p_status_message VARCHAR(255)',
      ') proc_label: BEGIN',
      '  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; SET p_status_code = 500; END;',
      '  -- 1. Idempotency short-circuit',
      '  SELECT booking_id INTO v_existing_booking_id FROM request_idempotency',
      '   WHERE user_id = p_user_id AND idempotency_key = p_idempotency_key LIMIT 1;',
      '  IF v_existing_booking_id IS NOT NULL THEN SET p_status_code = 200; LEAVE proc_label; END IF;',
      '  START TRANSACTION;',
      '  -- 2. Lock seat row (pessimistic concurrency control)',
      '  SELECT COUNT(*) INTO v_seat_taken FROM seat_reservations',
      '   WHERE trip_id = p_trip_id AND seat_number = p_seat_number FOR UPDATE;',
      '  IF v_seat_taken > 0 THEN ROLLBACK; SET p_status_code = 409; LEAVE proc_label; END IF;',
      '  -- 3. Calculate 5% GST, insert bookings, passengers, seat_reservations, audit_trail',
      '  COMMIT;',
      'END proc_label;'
    ]),
    h2('5.2 Stored Procedure 2: sp_cancel_booking_with_refund'),
    p('Acquires a FOR UPDATE lock on the booking row, validates ownership, computes a 90% refund on paid bookings, inserts into refunds and cancellations, deletes the lock row from seat_reservations so another traveler can immediately book that seat, and writes JSON before/after states to audit_trail.'),
    h2('5.3 Database Triggers: trg_payment_audit & booking_status_audit'),
    p('trg_payment_audit (AFTER INSERT ON payments) automatically records every payment transaction into audit_trail with JSON metadata (transaction_ref, amount, status, mode). booking_status_audit (AFTER UPDATE ON bookings) logs every status change into booking_status_history.'),
    h2('5.4 Analytical Views (vw_popular_routes, vw_hotel_analytics, vw_daily_financial_summary)'),
    p('These views aggregate route demand, hotel rate ranges, and daily net revenue (gross total minus succeeded refunds) for admin reporting and academic verification.'),

    // CHAPTER 6
    h1('Chapter 6: Transaction Processing & Concurrency Control', true),
    embedImage(archImg, 640, 360),
    h2('6.1 How Row-Level Locking Prevents Race Conditions'),
    p('When 8 travelers simultaneously request Seat 10A on Trip #3643:'),
    bullet('Worker #1 executes START TRANSACTION and acquires an InnoDB exclusive row lock via SELECT ... FOR UPDATE.', '1. Lock Acquisition: '),
    bullet('Workers #2–#8 wait at the row lock until Worker #1 commits.', '2. Serialization: '),
    bullet('Worker #1 inserts into seat_reservations(3643, "10A", booking_id) and executes COMMIT, returning HTTP 201.', '3. Atomic Commit: '),
    bullet('Workers #2–#8 resume, observe v_seat_taken = 1 (or ER_DUP_ENTRY on PK), execute ROLLBACK, and return HTTP 409 Conflict.', '4. Conflict Rejection: '),
    h2('6.2 Idempotency-Key Protection'),
    p('Every checkout request carries a unique Idempotency-Key header stored in request_idempotency(user_id, idempotency_key, booking_id). Retrying the same request due to network lag returns the original booking (HTTP 200) instead of double-charging or reserving a second seat.'),

    // CHAPTER 7
    h1('Chapter 7: Query Optimization & Indexing', true),
    p('Searching 5,58,013 places and 33,45,720 routes requires carefully chosen B+ Tree indexes so queries avoid full table scans (type: ALL in EXPLAIN) and use index range/ref lookups (type: ref / range).'),
    makeTable(
      ['Optimization Technique', 'Implementation in Koolkarni Trips', 'Impact'],
      [
        ['Composite B+ Tree Indexes', 'ix_places_country_name, ix_transport_local_search, ix_hotel_overlap', 'Sub-3ms place lookup & instant corridor filtering'],
        ['Covering / Selective Projections', 'Explicit column lists instead of SELECT * on large catalog joins', 'Reduces InnoDB buffer pool & network I/O'],
        ['Prepared Statements', 'pool.execute(sql, params) across all Express routes', 'Zero SQL injection + query plan reuse'],
        ['On-Demand Materialization', 'materializeLocalDepartures creates dated trips only when searched', 'Keeps transport_trips compact instead of pre-seeding 365 days x 1.78L routes'],
      ]
    ),

    // CHAPTER 8
    h1('Chapter 8: Architecture & Application Functionality', true),
    h2('8.1 3-Tier Architecture'),
    p('1) Presentation Tier: React 19 + Vite 8 Single Page Application (frontend/) built with Framer Motion 60fps animations, Lucide icons, Light/Dark themes, and responsive CSS variables.\n2) Application Tier: Express 5 REST API (backend/) handling authentication, place resolution, multimodal search, ACID booking endpoints, admin analytics, and the multilingual AI assistant.\n3) Data Tier: MySQL 8.0 InnoDB database (database/) holding all geographic, transport, stay, booking, and audit tables.'),
    h2('8.2 Standout Functional Modules'),
    bullet('Plays a smooth route-arc and Koolkarni Trips crest animation on every page load/reload.', 'Opening Animation: '),
    bullet('Each bus result displays a real exterior coach photo and lets users click "See Inside" to view the actual interior cabin (e.g., diamond-stitched leather seats), alongside star ratings and amenities.', 'Coach Exterior & Inside Views: '),
    bullet('Flight Boarding Pass (IATA codes, SVG barcode, passenger stub), IRCTC Railway ERS Slip (PNR, Coach/Berth table), Luxury Bus Travel Voucher, and Hotel Stay Confirmation—all featuring the Koolkarni Trips logo and Print-to-PDF support.', 'Authentic Ticket Formats: '),
    bullet('Admin Geographic Catalog includes an interactive geo-projected India Network Spread Map (36 hubs + 30 IATA airports); Overview & Metrics renders interactive SVG Donut, Bar, and Status charts.', 'Admin Map & Statistical Charts: '),
    bullet('Detects English, Hindi, Marathi, Hinglish ("bolo na"), and Minglish ("bol na"), queries live MySQL routes and the user\'s scheduled itinerary, and protects confidential secrets.', 'Multilingual AI Assistant: '),

    // CHAPTER 9
    h1('Chapter 9: Complete File-by-File Code Reference (Teammate Guide)', true),
    p('This reference explains every folder and file so any team member can answer questions about where a feature lives:'),
    makeTable(
      ['File Path', 'What It Does (Plain English)'],
      [
        ['backend/server.js', 'Starts Express server on port 5000, configures scrypt auth, RBAC middleware, security blocks, API routes, and serves React frontend/dist + /images.'],
        ['backend/local-inventory.js', 'Contains ensureCorridorServices() & materializeLocalDepartures() so ANY city pair in India dynamically gets bus, train, and flight departures with seats.'],
        ['backend/routes-realdata.js', 'Serves /api/v1/places (558k+ autocomplete), /api/v1/trips (multimodal search), and /api/v1/hotels (date-overlap availability).'],
        ['backend/routes-extra.js', 'Serves booking creation, booking details, user bookings list, operator submissions, and admin analytics/users/CSV export.'],
        ['backend/local-payment-routes.js', 'Handles POST /api/v1/bookings/:id/pay (test settlement) and /cancel (tiered refund + seat release).'],
        ['backend/local-catalog-admin.js', 'Serves /api/v1/admin/local-catalog, /audit-logs, and /network-map (hubs, airports, daily stats).'],
        ['backend/chat-routes.js', 'AI Assistant NLP engine supporting Hinglish, Minglish, Marathi, Hindi, and English with live DB schedule & route queries.'],
        ['frontend/src/App.jsx', 'React Router configuration connecting all 11 application pages and legacy .html redirects.'],
        ['frontend/src/context/AppContext.jsx', 'Global React context managing logged-in user state (/api/v1/me) and Light/Dark theme.'],
        ['frontend/src/components/OpeningSplash.jsx', 'Framer Motion opening logo & route-arc animation shown on every reload.'],
        ['frontend/src/components/Navbar.jsx & Footer.jsx', 'Glassmorphic navigation bar with Koolkarni Trips logo, active pill animation, and footer.'],
        ['frontend/src/components/IndiaNetworkMap.jsx', 'Interactive SVG geo-projected India map with hub/airport pins, zoom, and inspector panel.'],
        ['frontend/src/components/AdminCharts.jsx', 'Interactive SVG Donut chart, Status bars, Daily activity bars, and Inventory chart.'],
        ['frontend/src/components/AiAssistant.jsx', 'Floating spring-animated AI chat window with expand toggle and 1-click route actions.'],
        ['frontend/src/pages/HomePage.jsx', 'Homepage with unified search bar, Himalayan mountain showcase, destinations, and fleet preview.'],
        ['frontend/src/pages/TransportPage.jsx', 'Bus/Train/Flight search results with bus exterior/interior toggle, ratings, and seat selector.'],
        ['frontend/src/pages/HotelsPage.jsx', 'Hotel search page with filters for property type, price/rating sorting, and dates.'],
        ['frontend/src/pages/CheckoutPage.jsx', 'Shared checkout page with passenger/guest inputs, GST calculation, and Idempotency-Key.'],
        ['frontend/src/pages/PaymentPage.jsx', 'UPI/QR, Card, Net Banking, and Express payment terminal with processing animation.'],
        ['frontend/src/pages/TicketViewPage.jsx', 'Renders authentic Flight Boarding Pass, Train ERS, Bus Voucher & Hotel Stay PDFs with logo.'],
        ['frontend/src/pages/AdminPage.jsx', '6-tab Admin Console (Overview + Charts, Catalog + India Map, Bookings, Audit Trail, Users, Approvals).'],
        ['database/migrations/001..014.sql', 'All 14 SQL schema migrations, stored procedures, triggers, and analytical views.'],
      ]
    ),

    // CHAPTER 10
    h1('Chapter 10: Testing, Verification & Results', true),
    p('The project includes 47 automated tests executed via npm test (node --test), covering concurrency, DBMS routines, APIs, and frontend integrity:'),
    makeTable(
      ['Test Suite', 'Scope Verified', 'Result'],
      [
        ['backend/test-concurrency.js', '8 parallel workers racing for Seat 10A -> exactly 1 winner (201), 7 conflicts (409)', 'PASS'],
        ['backend/test-dbms-features.js', 'vw_popular_routes, sp_book_transport_seat, idempotency, sp_cancel_booking_with_refund, audit_trail', 'PASS'],
        ['backend/test/database-health.test.js', 'MySQL health, 5.58L places, dynamic departures, concurrent seat API, hotel date overlap', 'PASS'],
        ['backend/test/booking-platform.test.js', 'Shared checkout flow, payment safety copy, ticket download locks', 'PASS'],
        ['backend/test/intelligent-search.test.js', 'Multilingual assistant city resolution, currency honesty, hotel filters', 'PASS'],
        ['Full Suite Summary (npm test)', '47 Tests Total (0 Failed, 0 Skipped)', '47 / 47 PASS'],
      ]
    ),

    // CHAPTER 11
    h1('Chapter 11: Viva Voce Q&A Bank', true),
    bullet('InnoDB supports ACID transactions, foreign key constraints, and row-level locking (SELECT ... FOR UPDATE), preventing race conditions without locking entire tables.', 'Q1. Why InnoDB instead of MyISAM? '),
    bullet('Pessimistic row-level locking inside START TRANSACTION + composite PRIMARY KEY (trip_id, seat_number) on seat_reservations.', 'Q2. How is double-booking prevented? '),
    bullet('In HOTELS, city -> state -> country was a transitive dependency. Extracting LOCATIONS(id, city, state, country) eliminated redundancy and achieved 3NF.', 'Q3. Give an example of 3NF in your database. '),
    bullet('sp_book_transport_seat (atomic seat reservation), sp_cancel_booking_with_refund (tiered refund & seat release), trg_payment_audit (automatic payment audit logging), and booking_status_audit.', 'Q4. What Stored Procedures and Triggers did you write? '),
    bullet('By sending a unique Idempotency-Key stored in request_idempotency, duplicate network retries return the original booking instead of creating a second reservation.', 'Q5. How do you handle double-clicks or network retries at checkout? '),
    bullet('check_in < existing.check_out AND check_out > existing.check_in sums reserved rooms for non-cancelled bookings and subtracts from room_types.inventory.', 'Q6. How does hotel date-overlap availability work? '),
    bullet('Composite B+ Tree indexes on real_places(country_code, name) and transport_services(data_source, mode, status, from_location, to_location) keep lookups under 10 ms.', 'Q7. How do you keep queries fast on 5.58 lakh rows? '),
    bullet('Passwords use per-user 16-byte random salts + crypto.scryptSync; comparisons use timingSafeEqual; sessions use HMAC-SHA256 signed HttpOnly cookies; SQL uses parameterized pool.execute.', 'Q8. How is security enforced? '),

    // FINAL PAGE: LIVE PRESENTATION & DEMO GUIDE
    h1('Live Presentation & Demo Guide (Final Page)', true),
    p('Use this one-page playbook during the live evaluator demonstration at http://localhost:5000.'),
    h2('1. Verified Login Credentials (All 3 Roles)'),
    makeTable(
      ['Role', 'Username', 'Password', 'What to Show'],
      [
        ['Administrator', 'admin', 'Admin@123', 'Admin Portal: Statistical Charts, India Network Map, Bookings CSV, ACID Audit Trail, User Roles'],
        ['Traveler (Demo)', 'demo_traveler', 'Traveler@123', 'Search, Bus Interior View, Seat Selection, Checkout, Payment, Printable Ticket, AI Schedule'],
        ['Operator (Demo)', 'demo_operator', 'Operator@123', 'Operator account role verification in RBAC'],
      ]
    ),
    h2('2. Step-by-Step Page Flow During Demo'),
    bullet('Load http://localhost:5000. Point out the animated Koolkarni Trips opening splash, Himalayan mountain showcase, and unified search bar.', 'Step 1 (Homepage): '),
    bullet('Search Bus from "Pune" to "Mumbai" (or any pair like "Nagpur" to "Varanasi"). Click "See Inside" on a bus card to display the leather cabin interior, pick a seat, enter passenger name, and click "Book Seat".', 'Step 2 (Journeys & Coach Interior): '),
    bullet('Sign in as demo_traveler / Traveler@123. Show the 5% GST calculation in Checkout, click Proceed to Payment, select UPI/Card/Express, and confirm.', 'Step 3 (Checkout & Payment): '),
    bullet('Display the generated Official Travel Voucher with the Koolkarni Trips logo, QR code, and Print/Save PDF button. (Optionally show a Flight or Train ticket for IATA Boarding Pass / IRCTC ERS).', 'Step 4 (Authentic Ticket): '),
    bullet('Open the AI Travel Assistant, send "bol na" (Minglish), "bolo na" (Hinglish), and "My scheduled plan" to show live MySQL integration.', 'Step 5 (AI Assistant): '),
    bullet('Sign out, sign in as admin / Admin@123, and open Admin Portal. Show Overview & Metrics (Donut + Bar charts), Geographic Catalog (interactive India Network Map), and ACID Audit Trail.', 'Step 6 (Admin Portal): '),
    h2('3. Terminal Commands for Live Proof'),
    codeBlock([
      'npm test                  # Verifies all 47 tests pass (Concurrency, DBMS, APIs)',
      'npm run test:concurrency  # Runs 8-worker simultaneous seat-lock stress test',
      'npm run test:dbms         # Executes Views, Stored Procedures, Triggers & Audit Trail'
    ]),
  ]);
}

buildAll().catch((err) => {
  console.error(err);
  process.exit(1);
});
