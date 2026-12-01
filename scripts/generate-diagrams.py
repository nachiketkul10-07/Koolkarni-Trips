import os
from PIL import Image, ImageDraw, ImageFont

OUT_DIR = os.path.join(os.path.dirname(__file__), '..', 'DBMS_EVALUATION_DOCS', 'diagrams')
os.makedirs(OUT_DIR, exist_ok=True)

def load_font(size, bold=False):
    candidates = [
        "C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf",
        "C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf",
    ]
    for path in candidates:
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()

F_TITLE = load_font(30, True)
F_SUB = load_font(16, False)
F_HEAD = load_font(15, True)
F_BODY = load_font(13, False)
F_CARD = load_font(13, True)

def draw_box(draw, x, y, w, h, title, fields, header_color, border_color="#1E293B", bg="#FFFFFF"):
    # Shadow
    draw.rounded_rectangle([x+4, y+4, x+w+4, y+h+4], radius=10, fill="#CBD5E1")
    # Body
    draw.rounded_rectangle([x, y, x+w, y+h], radius=10, fill=bg, outline=border_color, width=2)
    # Header
    draw.rounded_rectangle([x, y, x+w, y+34], radius=10, fill=header_color)
    draw.rectangle([x, y+22, x+w, y+34], fill=header_color)
    draw.text((x+12, y+8), title, fill="#FFFFFF", font=F_HEAD)
    cy = y + 42
    for f in fields:
        draw.text((x+12, cy), f, fill="#1E293B", font=F_BODY)
        cy += 19

def draw_line(draw, x1, y1, x2, y2, label="", color="#475569"):
    draw.line([x1, y1, x2, y2], fill=color, width=3)
    if label:
        mx, my = (x1 + x2) // 2, (y1 + y2) // 2
        bbox = draw.textbbox((0, 0), label, font=F_CARD)
        tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
        draw.rounded_rectangle([mx - tw//2 - 6, my - th//2 - 4, mx + tw//2 + 6, my + th//2 + 4], radius=6, fill="#FEF3C7", outline="#D97706", width=1)
        draw.text((mx - tw//2, my - th//2 - 1), label, fill="#92400E", font=F_CARD)

def make_er_diagram():
    img = Image.new("RGB", (1680, 1080), "#F8FAFC")
    d = ImageDraw.Draw(img)

    # Title Banner
    d.rectangle([0, 0, 1680, 88], fill="#071820")
    d.text((36, 18), "Koolkarni Trips — Complete Entity-Relationship (ER) Diagram", fill="#F8B048", font=F_TITLE)
    d.text((36, 56), "3NF Relational Schema | 16 Core Entities | PK (Primary Key), FK (Foreign Key), Cardinalities (1:1, 1:N, M:N)", fill="#CBD5E1", font=F_SUB)

    # Row 1: Auth & Geography
    draw_box(d, 40, 120, 240, 130, "ROLES", ["PK id", "name (traveler/operator/admin)", "created_at"], "#0F766E")
    draw_box(d, 340, 120, 270, 165, "USERS", ["PK id", "FK role_id -> ROLES(id)", "full_name, username, email", "password_hash (salted)", "created_at"], "#0F766E")
    draw_box(d, 680, 120, 280, 145, "LOCATIONS", ["PK id", "city, state, country", "UQ (city, state, country)"], "#1D4ED8")
    draw_box(d, 1030, 120, 290, 165, "REAL_PLACES (558k+)", ["PK geoname_id", "name, ascii_name", "country_code, admin1_name", "latitude, longitude, population"], "#1D4ED8")
    draw_box(d, 1370, 120, 270, 145, "REAL_AIRPORTS (320 IN)", ["PK airport_id", "iata_code, name", "latitude, longitude"], "#1D4ED8")

    # Row 2: Providers, Services, Hotels
    draw_box(d, 40, 360, 260, 145, "PROVIDERS", ["PK id", "FK operator_id -> USERS(id)", "name, kind, status"], "#7C3AED")
    draw_box(d, 360, 350, 300, 185, "TRANSPORT_SERVICES", ["PK id, service_code", "FK provider_id -> PROVIDERS(id)", "FK from_location, to_location", "mode (bus/train/flight)", "base_fare, seat_capacity"], "#7C3AED")
    draw_box(d, 740, 360, 290, 165, "HOTELS (16,452+)", ["PK id", "FK location_id -> LOCATIONS(id)", "name, property_type", "address, rating, status"], "#B45309")
    draw_box(d, 1110, 360, 270, 165, "ROOM_TYPES (49,293+)", ["PK id", "FK hotel_id -> HOTELS(id)", "name, capacity", "nightly_rate, inventory"], "#B45309")

    # Row 3: Trips, Seats, Bookings
    draw_box(d, 360, 610, 300, 165, "TRANSPORT_TRIPS", ["PK id, internal_key", "FK service_id -> SERVICES(id)", "departure_at, arrival_at", "fare, capacity, status"], "#0369A1")
    draw_box(d, 40, 620, 250, 135, "TRIP_SEATS", ["PK (trip_id, seat_number)", "FK trip_id -> TRIPS(id)", "seat_class"], "#0369A1")
    draw_box(d, 740, 600, 310, 190, "BOOKINGS (ACID Core)", ["PK id, reference (PNR)", "FK user_id -> USERS(id)", "type (bus/train/flight/hotel)", "status, payment_status", "subtotal, tax, total"], "#BE123C")
    draw_box(d, 1130, 600, 280, 160, "HOTEL_BOOKING_DETAILS", ["PK booking_id (FK)", "FK hotel_id -> HOTELS(id)", "FK room_type_id -> ROOM_TYPES", "check_in, check_out, rooms"], "#B45309")

    # Row 4: Reservations, Payments, Cancellations, Audit
    draw_box(d, 360, 860, 290, 150, "SEAT_RESERVATIONS", ["PK (trip_id, seat_number)", "FK booking_id -> BOOKINGS(id)", "Lock enforced via FOR UPDATE"], "#0369A1")
    draw_box(d, 740, 860, 290, 155, "PAYMENTS", ["PK id", "FK booking_id -> BOOKINGS(id)", "transaction_ref, amount", "mode, status, paid_at"], "#15803D")
    draw_box(d, 1100, 860, 260, 150, "CANCELLATIONS & REFUNDS", ["PK id", "FK booking_id -> BOOKINGS(id)", "reason, refund_amount, status"], "#B91C1C")
    draw_box(d, 1400, 860, 240, 150, "AUDIT_TRAIL", ["PK id", "FK actor_user_id", "entity_type, entity_id", "action, old_state, new_state"], "#334155")

    # Relationships & Cardinalities
    draw_line(d, 280, 185, 340, 185, "1 : N")
    draw_line(d, 475, 285, 740, 680, "1 : N (places)", "#94A3B8")
    draw_line(d, 170, 285, 170, 360, "1 : N")
    draw_line(d, 300, 430, 360, 430, "1 : N")
    draw_line(d, 660, 210, 680, 350, "1 : N")
    draw_line(d, 820, 265, 850, 360, "1 : N")
    draw_line(d, 1030, 440, 1110, 440, "1 : N")
    draw_line(d, 510, 535, 510, 610, "1 : N")
    draw_line(d, 290, 685, 360, 685, "N : 1")
    draw_line(d, 1050, 685, 1130, 685, "1 : 1")
    draw_line(d, 1250, 525, 1250, 600, "1 : N")
    draw_line(d, 510, 775, 510, 860, "1 : N")
    draw_line(d, 650, 920, 740, 750, "N : 1")
    draw_line(d, 895, 790, 895, 860, "1 : N")
    draw_line(d, 1050, 760, 1180, 860, "1 : 1")
    draw_line(d, 1360, 935, 1400, 935, "Logs")

    img.save(os.path.join(OUT_DIR, "er_diagram.png"))
    print("Saved er_diagram.png")

def make_normalization_diagram():
    img = Image.new("RGB", (1500, 820), "#F8FAFC")
    d = ImageDraw.Draw(img)

    d.rectangle([0, 0, 1500, 86], fill="#071820")
    d.text((34, 18), "Database Normalization Progression: UNF -> 1NF -> 2NF -> 3NF", fill="#F8B048", font=F_TITLE)
    d.text((34, 54), "Eliminating Repeating Groups, Partial Dependencies, and Transitive Dependencies in Koolkarni Trips", fill="#CBD5E1", font=F_SUB)

    steps = [
        ("UNF (Unnormalized)", "#991B1B", [
            "BookingFlat(",
            "  booking_id, user_name, user_email,",
            "  passenger_names [comma-separated],",
            "  seats [10A, 10B],",
            "  city, state, country, hotel_name,",
            "  room_type, nightly_rate, total",
            ")",
            "Issue: Multi-valued attributes &",
            "massive data redundancy."
        ]),
        ("1NF (First Normal Form)", "#B45309", [
            "Atomic values; no repeating groups.",
            "Split passengers into rows:",
            "PK: (booking_id, passenger_seq)",
            "Attributes: user_id, user_name,",
            "  trip_id, service_name, fare,",
            "  seat_number, passenger_name",
            "",
            "Issue: Partial dependencies on",
            "composite key (booking_id, seq)."
        ]),
        ("2NF (Second Normal Form)", "#0369A1", [
            "Remove partial dependencies.",
            "Every non-key depends on full PK:",
            "- BOOKINGS(id, user_id, total)",
            "- PASSENGERS(id, booking_id, name)",
            "- SEAT_RESERVATIONS(trip_id, seat)",
            "- HOTELS(id, name, city, state)",
            "",
            "Issue: Transitive dependency",
            "city -> state -> country in HOTELS."
        ]),
        ("3NF (Third Normal Form)", "#0F766E", [
            "Remove transitive dependencies.",
            "No non-key -> non-key dependency:",
            "- LOCATIONS(id, city, state, country)",
            "- HOTELS(id, location_id, name)",
            "- ROOM_TYPES(id, hotel_id, rate)",
            "- ROLES(id, name) <- USERS(role_id)",
            "- PAYMENTS(id, booking_id, amount)",
            "",
            "Result: Zero update/delete anomalies."
        ])
    ]

    x = 36
    for idx, (title, color, lines) in enumerate(steps):
        draw_box(d, x, 135, 325, 340, title, lines, color)
        if idx < 3:
            draw_line(d, x + 325, 305, x + 370, 305, "->")
        x += 370

    # Summary Footer Box
    draw_box(d, 36, 520, 1428, 250, "Why 3NF Matters in Our Travel Platform (Key Normalization Examples)", [
        "1. Geography Separation: Extracting LOCATIONS(id, city, state, country) ensures 16,461 hotels and 178,362 transport services store only an 8-byte location_id FK.",
        "2. Role Normalization: Extracting ROLES(id, name) from USERS prevents string duplication and enforces strict RBAC ('traveler', 'operator', 'admin').",
        "3. Rate & Inventory Separation: ROOM_TYPES(id, hotel_id, nightly_rate, inventory) & HOTEL_IMAGES separate room rates and room/exterior photos from hotel metadata.",
        "4. Reservation Locking Isolation: SEAT_RESERVATIONS(trip_id, seat_number, booking_id) separates seat locking from PASSENGERS so cancelled seats release cleanly.",
        "5. Financial Auditability: PAYMENTS, CANCELLATIONS, and REFUNDS are separate 3NF tables linked via booking_id & payment_id FKs, preserving full ledger history."
    ], "#1E293B")

    img.save(os.path.join(OUT_DIR, "normalization_flow.png"))
    print("Saved normalization_flow.png")

def make_architecture_diagram():
    img = Image.new("RGB", (1500, 860), "#F8FAFC")
    d = ImageDraw.Draw(img)

    d.rectangle([0, 0, 1500, 86], fill="#071820")
    d.text((34, 18), "3-Tier System Architecture & ACID Transaction Processing Flow", fill="#F8B048", font=F_TITLE)
    d.text((34, 54), "React 19 + Vite Frontend  |  Node.js + Express 5 REST API  |  MySQL 8.0 InnoDB Concurrency Engine", fill="#CBD5E1", font=F_SUB)

    # Tier 1
    draw_box(d, 50, 130, 380, 320, "TIER 1: Presentation (React 19 + Vite)", [
        "- OpeningSplash, CustomCursor (60fps) & HomePage",
        "- TransportPage (Coach Ext/Interior + Seats)",
        "- HotelsPage (Property + Room Photo Galleries)",
        "- CheckoutPage (Room Types + Idempotency-Key)",
        "- PaymentPage (UPI / Card / Test Settlement)",
        "- TicketViewPage (Flight/Train/Bus/Hotel)",
        "- AdminPage (India Network Map & Recharts)",
        "- AiAssistant (Multilingual + Indic/Smart Q&A)"
    ], "#0369A1")

    # Tier 2
    draw_box(d, 530, 130, 420, 320, "TIER 2: Application API (Express 5)", [
        "- server.js: Static Dist, Proxy CSRF & RBAC Auth",
        "- db-adapter.js: Dual MySQL 8.0 / PostgreSQL Pool",
        "- routes-realdata.js: 558,014 Places & Search",
        "- local-inventory.js: All City-Pair Materializer",
        "- routes-extra.js: Bookings, Operator & Hotels",
        "- local-payment-routes.js: Settlement & Refunds",
        "- local-catalog-admin.js: Map, Stats & Audit",
        "- chat-routes.js: Question-Aware DB Chatbot"
    ], "#7C3AED")

    # Tier 3
    draw_box(d, 1050, 130, 400, 320, "TIER 3: Database (MySQL 8.0 / PostgreSQL)", [
        "- 3NF Relational Schema (25+ Tables)",
        "- Live Cloud DB on Antideploy PostgreSQL (253 MB)",
        "- Stored Procedures: sp_book_transport_seat,",
        "    sp_cancel_booking_with_refund",
        "- Triggers: trg_payment_audit, booking_status_audit",
        "- Views: vw_popular_routes, vw_hotel_analytics",
        "- 558,014 Places | 168,036 Buses | 16,461 Hotels",
        "- Composite B+ Tree Indexes (< 3ms lookup)"
    ], "#0F766E")

    draw_line(d, 430, 290, 530, 290, "JSON / HTTP")
    draw_line(d, 950, 290, 1050, 290, "mysql2 / pg")

    # ACID Transaction Flow Box
    draw_box(d, 50, 510, 1400, 300, "ACID Transaction Execution Flow (Row-Level Locking via SELECT ... FOR UPDATE)", [
        "Step 1 [BEGIN]: Client sends POST /api/v1/bookings with unique Idempotency-Key -> Express calls sp_book_transport_seat().",
        "Step 2 [IDEMPOTENCY]: Check request_idempotency; if key already processed, immediately return original booking (prevents duplicate charges).",
        "Step 3 [LOCK]: Execute START TRANSACTION and acquire InnoDB row lock: SELECT ... FROM trip_seats WHERE trip_id=? AND seat_number=? FOR UPDATE.",
        "Step 4 [CONCURRENCY GUARD]: Concurrent worker #2 requesting the same seat blocks until Worker #1 commits, then receives HTTP 409 Conflict.",
        "Step 5 [ATOMIC WRITE]: Insert into bookings (subtotal, 5% tax, total), passengers, seat_reservations, and audit_trail in one atomic unit.",
        "Step 6 [COMMIT / ROLLBACK]: On success -> COMMIT releases lock. On any SQL exception -> EXIT HANDLER executes ROLLBACK, zero partial records."
    ], "#BE123C")

    img.save(os.path.join(OUT_DIR, "architecture_transaction.png"))
    print("Saved architecture_transaction.png")

if __name__ == "__main__":
    make_normalization_diagram()
    make_architecture_diagram()
