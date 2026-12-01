'use strict';

const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell,
  WidthType, BorderStyle, ShadingType, AlignmentType, ImageRun, PageBreak,
  Header, Footer, PageNumber
} = require('docx');

const OUT_DIR = path.join(__dirname, '..', 'DBMS_EVALUATION_DOCS');
const DIAG_DIR = path.join(OUT_DIR, 'diagrams');
const LOGO_PATH = path.join(__dirname, '..', 'images', 'koolkarni-trips-logo.png');

const C_NAVY = '071820';
const C_TEAL = '0F766E';
const C_AMBER = 'D97706';
const C_TEXT = '1E293B';
const C_MUTED = '475569';
const C_BG_SOFT = 'F8FAFC';
const C_BORDER = 'CBD5E1';

function titleBanner(title, subtitle, sectionLabel) {
  return [
    new Paragraph({
      shading: { type: ShadingType.CLEAR, fill: C_NAVY },
      spacing: { before: 0, after: 120 },
      children: [new TextRun({ text: `  ${sectionLabel.toUpperCase()}  `, bold: true, color: 'F8B048', size: 20, font: 'Segoe UI' })],
    }),
    new Paragraph({
      spacing: { before: 60, after: 100 },
      children: [new TextRun({ text: title, bold: true, size: 40, color: C_NAVY, font: 'Segoe UI' })],
    }),
    new Paragraph({
      spacing: { before: 0, after: 220 },
      children: [new TextRun({ text: subtitle, italics: true, size: 22, color: C_MUTED, font: 'Segoe UI' })],
    }),
  ];
}

function h1(text, pageBreakBefore = false) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    pageBreakBefore,
    spacing: { before: 240, after: 110 },
    border: { bottom: { color: C_TEAL, space: 4, style: BorderStyle.SINGLE, size: 12 } },
    children: [new TextRun({ text, bold: true, size: 30, color: C_NAVY, font: 'Segoe UI' })],
  });
}

function h2(text, pageBreakBefore = false) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    pageBreakBefore,
    spacing: { before: 180, after: 80 },
    children: [new TextRun({ text, bold: true, size: 24, color: C_TEAL, font: 'Segoe UI' })],
  });
}

function p(text, boldPrefix = '') {
  const runs = [];
  if (boldPrefix) runs.push(new TextRun({ text: boldPrefix, bold: true, size: 21, color: C_NAVY, font: 'Segoe UI' }));
  runs.push(new TextRun({ text, size: 21, color: C_TEXT, font: 'Segoe UI' }));
  return new Paragraph({ spacing: { before: 40, after: 95 }, children: runs });
}

function bullet(text, boldPrefix = '') {
  const runs = [];
  if (boldPrefix) runs.push(new TextRun({ text: boldPrefix, bold: true, size: 20, color: C_NAVY, font: 'Segoe UI' }));
  runs.push(new TextRun({ text, size: 20, color: C_TEXT, font: 'Segoe UI' }));
  return new Paragraph({ bullet: { level: 0 }, spacing: { before: 30, after: 65 }, children: runs });
}

function codeBlock(lines) {
  return new Paragraph({
    shading: { type: ShadingType.CLEAR, fill: 'F1F5F9' },
    border: { left: { color: C_TEAL, space: 8, style: BorderStyle.SINGLE, size: 18 } },
    spacing: { before: 80, after: 120 },
    children: lines.map((line, idx) =>
      new TextRun({
        text: line + (idx < lines.length - 1 ? '\n' : ''),
        font: 'Consolas',
        size: 18,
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
        margins: { top: 90, bottom: 90, left: 120, right: 120 },
        children: [new Paragraph({ children: [new TextRun({ text: h, bold: true, size: 19, color: 'FFFFFF', font: 'Segoe UI' })] })],
      })
    ),
  });

  const bodyRows = rows.map((row, idx) =>
    new TableRow({
      children: row.map((cell) =>
        new TableCell({
          shading: { type: ShadingType.CLEAR, fill: idx % 2 === 1 ? C_BG_SOFT : 'FFFFFF' },
          margins: { top: 75, bottom: 75, left: 120, right: 120 },
          children: [new Paragraph({ children: [new TextRun({ text: String(cell), size: 18, color: C_TEXT, font: 'Segoe UI' })] })],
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

function embedImage(imgPath, widthPx = 620, heightPx = 380) {
  if (!fs.existsSync(imgPath)) return p(`[Missing diagram: ${path.basename(imgPath)}]`);
  const data = fs.readFileSync(imgPath);
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 120, after: 140 },
    children: [
      new ImageRun({
        data,
        transformation: { width: widthPx, height: heightPx },
        type: 'png',
      }),
    ],
  });
}

function makeHeaderFooter(docTitle) {
  return {
    headers: {
      default: new Header({
        children: [
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [new TextRun({ text: `Koolkarni Trips DBMS Project  |  ${docTitle}`, size: 17, color: C_MUTED, font: 'Segoe UI' })],
          }),
        ],
      }),
    },
    footers: {
      default: new Footer({
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({ text: 'Koolkarni Trips — Technical DBMS Documentation   •   Page ', size: 17, color: C_MUTED, font: 'Segoe UI' }),
              new TextRun({ children: [PageNumber.CURRENT], size: 17, bold: true, color: C_NAVY, font: 'Segoe UI' }),
              new TextRun({ text: ' of ', size: 17, color: C_MUTED, font: 'Segoe UI' }),
              new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 17, bold: true, color: C_NAVY, font: 'Segoe UI' }),
            ],
          }),
        ],
      }),
    },
  };
}

async function saveDoc(filename, docTitle, children) {
  const hf = makeHeaderFooter(docTitle);
  const doc = new Document({
    sections: [
      {
        properties: { page: { margin: { top: 900, right: 900, bottom: 900, left: 900 } } },
        headers: hf.headers,
        footers: hf.footers,
        children,
      },
    ],
  });
  const buf = await Packer.toBuffer(doc);
  fs.writeFileSync(path.join(OUT_DIR, filename), buf);
  console.log('Generated', filename, `(${Math.round(buf.length / 1024)} KB)`);
}

async function buildAll() {
  const erImg = path.join(DIAG_DIR, 'er_diagram.png');
  const normImg = path.join(DIAG_DIR, 'normalization_flow.png');
  const archImg = path.join(DIAG_DIR, 'architecture_transaction.png');
  const buildMasterSections = require('./master-doc-sections');
  const buildMasterAppendix = require('./master-doc-appendix');

  // 1. Requirement Analysis & ER Diagram
  await saveDoc('01_Requirement_Analysis_and_ER_Diagram.docx', 'Requirement Analysis & ER Diagram', [
    ...titleBanner('Requirement Analysis & ER Diagram', 'Koolkarni Trips — Multimodal Travel & Stay Reservation DBMS', 'Part 1 • Requirement Analysis & ER Modeling'),
    h1('1. Problem Statement & Scope'),
    p('Travelers booking intercity buses, trains, flights, and hotel stays normally use separate portals with inconsistent pricing, stale seat counts, and no protection against simultaneous double-bookings. Koolkarni Trips unifies 5,58,014 Indian settlements, 337 Indian airports, 1,68,036 bus corridors, 5,222 rail services, 5,104 flight services, 16,461 uniquely named properties, 49,302 rooms, and 37,483+ mapped property and room interior images inside a single relational database.'),
    p('Every reservation—from seat selection and room allocation to payment settlement and cancellation—executes under strict transactional isolation so no two concurrent users can reserve the same seat or overbook room inventory. The platform operates seamlessly on local MySQL 8.0 (InnoDB) as well as live cloud Antideploy Managed PostgreSQL (https://koolkarni-trips.antideploy.app).'),
    h1('2. Functional & Non-Functional Requirements'),
    h2('2.1 Functional Requirements'),
    bullet('Multi-role access control (Traveler, Operator, Administrator) using salted scrypt passwords and HMAC-SHA256 signed HTTP-only session cookies.', 'FR-1 Role-Based Auth: '),
    bullet('Prefix, case-insensitive, and alias autocomplete across 5,58,014 Indian places (including Devanagari/Indic resolution such as "पुणे" -> Pune and "Bombay" -> Mumbai).', 'FR-2 Geographic Search: '),
    bullet('Any-city-pair departure materialization across Bus, Train, and Flight with real seat layouts and coach exterior/interior previews.', 'FR-3 Multimodal Transport: '),
    bullet('16,461 uniquely named hotels/resorts/villas with check-in/check-out date-overlap availability validation and interactive property + room interior photo galleries.', 'FR-4 Accommodation & Room Photos: '),
    bullet('Atomic checkout with Idempotency-Key deduplication, 5% GST calculation, multi-method payment settlement, and printable e-tickets.', 'FR-5 Booking & Settlement: '),
    bullet('Tiered cancellation (>48h = 90%, 24-48h = 50%, <24h = 0%) that releases seats/rooms back into live inventory.', 'FR-6 Automated Refunds: '),
    bullet('Question-aware multilingual AI assistant (English, Hindi, Marathi, Hinglish, Minglish) connected to live database tables.', 'FR-7 AI Travel Companion: '),
    h2('2.2 Non-Functional Requirements'),
    bullet('All booking and cancellation operations satisfy Atomicity, Consistency, Isolation, and Durability (ACID).', 'Data Integrity: '),
    bullet('Place autocomplete and route lookups resolve in under 10 ms via composite B+ Tree indexing.', 'Query Speed: '),
    bullet('Zero external paid API dependency required for core search, booking, or admin analytics; cloud-ready via Antideploy.', 'Offline-First & Cloud-Ready: '),
    h1('3. Entity-Relationship (ER) Model Breakdown'),
    makeTable(
      ['Entity', 'Key Attributes', 'Primary Key', 'Relationships'],
      [
        ['ROLES', 'name (traveler, operator, admin)', 'id', '1:N with USERS'],
        ['USERS & USER_PROFILES', 'full_name, username, email, password_hash, preferred_currency', 'id / user_id', 'N:1 ROLES; 1:1 USER_PROFILES; 1:N BOOKINGS'],
        ['LOCATIONS', 'city, state, country, state_id', 'id', '1:N HOTELS, 1:N TRANSPORT_SERVICES'],
        ['REAL_PLACES', 'name, admin1_name, latitude, longitude, population', 'geoname_id', '5,58,014 Indian settlements catalog'],
        ['REAL_AIRPORTS', 'iata_code, name, municipality, airport_type', 'airport_id', '337 Indian airports reference'],
        ['PROVIDERS', 'operator_id, name, kind, status', 'id', '1:N TRANSPORT_SERVICES, 1:N HOTELS'],
        ['TRANSPORT_SERVICES', 'mode, service_code, base_fare, seat_capacity', 'id', '1:N TRANSPORT_TRIPS'],
        ['TRANSPORT_TRIPS & TRIP_SEATS', 'departure_at, arrival_at, fare, seat_number', 'id / (trip_id, seat_number)', '1:N SEAT_RESERVATIONS'],
        ['HOTELS, ROOM_TYPES & HOTEL_IMAGES', 'name, property_type, nightly_rate, inventory, image_kind', 'id', '1:N ROOM_TYPES, HOTEL_IMAGES, HOTEL_BOOKING_DETAILS'],
        ['BOOKINGS & DETAILS', 'reference (PNR), type, status, payment_status, total', 'id', '1:1 TRANSPORT/HOTEL_BOOKING_DETAILS; 1:N PAYMENTS'],
        ['PASSENGERS & SEAT_RESERVATIONS', 'full_name, age, trip_id, seat_number, booking_id', 'id / (trip_id, seat_number)', 'Enforces unique seat lock per trip'],
        ['PAYMENTS, CANCELLATIONS, REFUNDS & AUDIT_TRAIL', 'transaction_ref, refund_amount, action, old_state, new_state', 'id', 'Financial settlement & trigger-logged audit trail'],
      ]
    ),
    h1('4. Complete Crow\'s-Foot ER Diagram'),
    p('The diagram below presents all 21 core entities, primary/foreign keys, and orthogonal Crow\'s-Foot cardinality connectors (| for One, < for Many).'),
    embedImage(erImg, 660, 433),
  ]);

  // 2. Schema Design & Normalization
  await saveDoc('02_Schema_Design_and_Normalization.docx', 'Schema Design & Normalization', [
    ...titleBanner('Schema Design & Normalization (UNF to 3NF/BCNF)', 'Conversion of ER Model to Normalized RDBMS Tables', 'Part 2 • Relational Schema Design & Normalization'),
    h1('1. ER-to-RDBMS Mapping Rules Applied'),
    bullet('Each strong entity (USERS, HOTELS, BOOKINGS, TRANSPORT_SERVICES) maps to its own table with a 64-bit BIGINT surrogate key.', 'Strong Entities: '),
    bullet('1:N relationships map by placing the parent primary key as a FOREIGN KEY on the child table with explicit ON DELETE / ON UPDATE rules.', '1:N Foreign Keys: '),
    bullet('The M:N relationship between BOOKINGS and TRIP_SEATS resolves through SEAT_RESERVATIONS(trip_id, seat_number, booking_id) with composite PK(trip_id, seat_number).', 'Composite Keys: '),
    bullet('Weak / subtype entities (USER_PROFILES, TRANSPORT_BOOKING_DETAILS, HOTEL_BOOKING_DETAILS) share the parent PK as both Primary Key and Foreign Key.', '1:1 Subtype Tables: '),
    h1('2. Step-by-Step Normalization Proof'),
    embedImage(normImg, 640, 350),
    h2('2.1 Unnormalized Form (UNF)'),
    codeBlock(['BookingFlat(booking_id, user_name, user_email, role_name, trip_code, origin_city,', '            origin_state, dest_city, passenger_names_list, seat_list, total_amount)']),
    p('Problems in UNF: Repeating groups (multiple passengers and seats in comma-separated strings) cause update, insertion, and search anomalies.'),
    h2('2.2 First Normal Form (1NF)'),
    p('Every column holds atomic values and repeating passenger/seat pairs are split into rows with composite key (booking_id, seat_number). Partial dependencies remain because user_name and total_amount depend only on booking_id.'),
    h2('2.3 Second Normal Form (2NF)'),
    p('All partial dependencies are removed by separating BOOKINGS, PASSENGERS, and SEAT_RESERVATIONS. Transitive dependencies remain (e.g., city -> state -> country inside HOTELS).'),
    h2('2.4 Third Normal Form (3NF) & BCNF'),
    bullet('Extracted LOCATIONS(id, city, state, country) so 16,461 HOTELS and 1,78,362 TRANSPORT_SERVICES reference location_id only.', 'Geography 3NF: '),
    bullet('Extracted ROLES(id, name) so USERS references role_id only.', 'RBAC 3NF: '),
    bullet('Extracted HOTEL_IMAGES(id, hotel_id, relative_path, image_kind) to store multiple exterior and ROOM_PHOTO images cleanly.', 'Media 3NF: '),
    bullet('Separated PAYMENTS, CANCELLATIONS, and REFUNDS from BOOKINGS for clean financial tracking.', 'Financial 3NF: '),
    h1('3. Core RDBMS Table Summary'),
    makeTable(
      ['Table Name', 'Normal Form', 'Key Constraints & Integrity'],
      [
        ['users', 'BCNF', 'PK(id), UQ(username), UQ(email), FK(role_id -> roles.id)'],
        ['locations', 'BCNF', 'PK(id), UQ(city, state, country)'],
        ['transport_services', '3NF', 'PK(id), UQ(internal_key), FK(from_location, to_location, provider_id)'],
        ['transport_trips', '3NF', 'PK(id), UQ(internal_key), FK(service_id -> transport_services.id)'],
        ['seat_reservations', 'BCNF', 'PK(trip_id, seat_number), FK(booking_id -> bookings.id)'],
        ['hotels & hotel_images', '3NF', 'PK(id), FK(location_id -> locations.id), FK(hotel_id -> hotels.id)'],
        ['room_types', '3NF', 'PK(id), FK(hotel_id -> hotels.id), CHECK(inventory >= 0)'],
        ['bookings', '3NF', 'PK(id), UQ(reference), FK(user_id -> users.id)'],
        ['payments & refunds', '3NF', 'PK(id), UQ(transaction_ref), FK(booking_id -> bookings.id), FK(payment_id -> payments.id)'],
      ]
    ),
  ]);

  // 3. SQL & PL/SQL Implementation
  await saveDoc('03_SQL_and_PLSQL_Implementation.docx', 'SQL & PL/SQL Implementation', [
    ...titleBanner('SQL & PL/SQL Implementation', 'Stored Procedures, Database Triggers, Analytical Views & Queries', 'Part 3 • SQL & PL/SQL Implementation'),
    h1('1. Stored Procedures Implemented'),
    h2('1.1 sp_book_transport_seat (Atomic Seat Reservation)'),
    p('Handles idempotency checks, row-level locking on trip_seats, duplicate seat checks, 5% GST tax computation, booking header creation, passenger insertion, and audit logging in one atomic transaction.'),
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

  // 4. Query Optimization & Transaction Processing
  await saveDoc('04_Query_Optimization_and_Transactions.docx', 'Query Optimization & Transactions', [
    ...titleBanner('Query Optimization & Transaction Processing', 'ACID Compliance, Row-Level Locking & High-Speed B+ Tree Indexing', 'Part 4 • Query Optimization & Transactions'),
    h1('1. Transaction Processing & ACID Implementation'),
    embedImage(archImg, 640, 360),
    bullet('All multi-table writes run inside START TRANSACTION ... COMMIT with EXIT HANDLER FOR SQLEXCEPTION -> ROLLBACK.', 'Atomicity: '),
    bullet('CHECK constraints, FOREIGN KEY references, and composite PK(trip_id, seat_number) preserve validity.', 'Consistency: '),
    bullet('Row-level pessimistic locking (SELECT ... FOR UPDATE) serializes concurrent seat requests without table locks.', 'Isolation: '),
    bullet('InnoDB redo/undo logs (and PostgreSQL WAL in cloud deployment) guarantee committed bookings survive restarts.', 'Durability: '),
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
        ['real_places', 'ix_places_country_name (country_code, name)', 'Sub-3ms city autocomplete lookup across 5,58,014 rows'],
        ['transport_services', 'ix_transport_local_search (data_source, mode, status, from_location, to_location)', 'Instant corridor filtering across 1,78,362 services'],
        ['hotel_booking_details', 'ix_hotel_overlap (room_type_id, check_in, check_out)', 'Fast date-overlap room availability checks across 16,461 hotels'],
        ['audit_trail', 'ix_audit_entity (entity_type, entity_id)', 'Admin audit log timeline filtering'],
      ]
    ),
  ]);

  // 5. Architecture & Application Functionality
  await saveDoc('05_Architecture_and_Application_Functionality.docx', 'Architecture & Application Functionality', [
    ...titleBanner('Architecture & Application Functionality', 'Full-Stack React 19, Express 5 & Dual-Engine Database System', 'Part 5 • System Architecture & Functionality'),
    h1('1. 3-Tier Software Architecture'),
    bullet('React 19 + Vite 8 SPA with Framer Motion 60fps animations, custom spring cursor (CustomCursor.jsx), Lucide icons, and Light/Dark themes.', 'Presentation Tier (frontend/): '),
    bullet('Node.js + Express 5 REST API serving /api/v1/* endpoints, scrypt password hashing, HMAC-signed cookies, X-Forwarded-Host proxy CSRF guard, and React static bundle with no-store HTML caching.', 'Application Tier (backend/): '),
    bullet('Dual-Engine Relational Layer: Local MySQL 8.0 InnoDB and Cloud Antideploy Managed PostgreSQL via backend/db-adapter.js (live at https://koolkarni-trips.antideploy.app).', 'Data Tier (database/ + db-adapter.js): '),
    h1('2. Core Application Modules'),
    bullet('Animated opening splash on every reload, unified Bus/Train/Flight/Hotel search bar, and Himalayan scenic showcase.', 'Homepage & Discovery: '),
    bullet('Dynamic all-city-pair route materializer, coach exterior & inside cabin photo toggle, star ratings, and live seat picker.', 'Multimodal Transport: '),
    bullet('16,461 uniquely named properties, 49,302 rooms, 37,483+ mapped images (including 20 imported room interior photos), interactive Property/Room photo switchers on Stays & Checkout, and date-overlap availability.', 'Hotels, Stays & Room Galleries: '),
    bullet('Idempotent checkout, multi-method payment UI, and authentic Flight Boarding Pass, IRCTC ERS, Bus Voucher & Hotel Confirmation PDFs.', 'Checkout, Payment & Tickets: '),
    bullet('Interactive geo-projected India Network Spread Map (36 hubs + 30 IATA airports), statistical SVG charts, Audit Trail, and Role management.', 'Admin Analytics Portal: '),
    bullet('Question-aware multilingual chatbot supporting English, Hindi, Marathi, Hinglish ("bolo na"), and Minglish ("bol na") with Devanagari & case-insensitive city matching.', 'AI Travel Companion: '),
  ]);

  // 6. DETAILED ~40-PAGE MASTER DOCUMENT
  const masterCtx = {
    C_NAVY, C_TEAL, C_AMBER, C_TEXT, C_MUTED,
    LOGO_PATH, erImg, normImg, archImg,
    titleBanner, h1, h2, p, bullet, codeBlock, makeTable, embedImage,
    Paragraph, TextRun, AlignmentType
  };
  const mainSections = buildMasterSections(masterCtx);
  const finalPageIdx = mainSections.findIndex((node) => node?.root?.[0]?.rootKey === 'w:p' && JSON.stringify(node).includes('Live Presentation & Demo Guide'));
  const appendixSections = buildMasterAppendix(masterCtx);
  const masterChildren = finalPageIdx > 0
    ? [...mainSections.slice(0, finalPageIdx), ...appendixSections, ...mainSections.slice(finalPageIdx)]
    : [...mainSections, ...appendixSections];
  await saveDoc('00_KOOLKARNI_TRIPS_MASTER_DOCUMENT.docx', 'Comprehensive Master Document (Detailed Study)', masterChildren);
}

buildAll().catch((err) => {
  console.error(err);
  process.exit(1);
});
