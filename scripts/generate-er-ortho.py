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
F_SUB = load_font(15, False)
F_HEAD = load_font(14, True)
F_BODY = load_font(12, False)
F_CARD = load_font(11, True)

def draw_box(draw, x, y, w, h, title, fields, header_color, border_color="#1E293B", bg="#FFFFFF"):
    draw.rounded_rectangle([x+4, y+4, x+w+4, y+h+4], radius=9, fill="#CBD5E1")
    draw.rounded_rectangle([x, y, x+w, y+h], radius=9, fill=bg, outline=border_color, width=2)
    draw.rounded_rectangle([x, y, x+w, y+32], radius=9, fill=header_color)
    draw.rectangle([x, y+20, x+w, y+32], fill=header_color)
    draw.text((x+11, y+7), title, fill="#FFFFFF", font=F_HEAD)
    cy = y + 39
    for f in fields:
        color = "#0F172A"
        if f.startswith("PK "):
            color = "#B45309"
        elif f.startswith("FK "):
            color = "#1D4ED8"
        draw.text((x+11, cy), f, fill=color, font=F_BODY)
        cy += 17

def draw_crows_foot(draw, pt, prev_pt, kind, color):
    """Draw 1-bar ('1') or 3-prong crow's foot ('N') at pt arriving from prev_pt."""
    px, py = pt
    ox, oy = prev_pt
    dx = 0 if px == ox else (1 if px > ox else -1)
    dy = 0 if py == oy else (1 if py > oy else -1)
    if kind == "1":
        # Perpendicular bar 7px from box edge
        bx, by = px - dx * 9, py - dy * 9
        if dx != 0:
            draw.line([bx, by - 7, bx, by + 7], fill=color, width=3)
        else:
            draw.line([bx - 7, by, bx + 7, by], fill=color, width=3)
    elif kind == "N":
        # Three-prong fork opening toward the box edge
        bx, by = px - dx * 12, py - dy * 12
        if dx != 0:
            draw.line([bx, by, px, py - 8], fill=color, width=2)
            draw.line([bx, by, px, py], fill=color, width=2)
            draw.line([bx, by, px, py + 8], fill=color, width=2)
        else:
            draw.line([bx, by, px - 8, py], fill=color, width=2)
            draw.line([bx, by, px, py], fill=color, width=2)
            draw.line([bx, by, px + 8, py], fill=color, width=2)

def draw_ortho(draw, points, start_card="1", end_card="N", label="", label_pos=None, color="#334155"):
    for i in range(len(points) - 1):
        x1, y1 = points[i]
        x2, y2 = points[i+1]
        draw.line([x1, y1, x2, y2], fill=color, width=3)
    draw_crows_foot(draw, points[0], points[1], start_card, color)
    draw_crows_foot(draw, points[-1], points[-2], end_card, color)

    if label:
        if label_pos:
            mx, my = label_pos
        else:
            best_i, best_len = 0, -1
            for i in range(len(points) - 1):
                l = abs(points[i+1][0] - points[i][0]) + abs(points[i+1][1] - points[i][1])
                if l > best_len:
                    best_len, best_i = l, i
            mx = (points[best_i][0] + points[best_i+1][0]) // 2
            my = (points[best_i][1] + points[best_i+1][1]) // 2
        bbox = draw.textbbox((0, 0), label, font=F_CARD)
        tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
        draw.rounded_rectangle([mx - tw//2 - 6, my - th//2 - 3, mx + tw//2 + 6, my + th//2 + 4], radius=5, fill="#FEF3C7", outline="#D97706", width=1)
        draw.text((mx - tw//2, my - th//2 - 1), label, fill="#92400E", font=F_CARD)

def make_er_diagram():
    W, H = 1920, 1260
    img = Image.new("RGB", (W, H), "#F8FAFC")
    d = ImageDraw.Draw(img)

    # Header
    d.rectangle([0, 0, W, 84], fill="#071820")
    d.text((34, 15), "Koolkarni Trips — Complete Crow's-Foot Entity-Relationship (ER) Diagram", fill="#F8B048", font=F_TITLE)
    d.text((34, 52), "3NF / BCNF Relational Schema | 21 Core Entities | Dual-Engine MySQL 8.0 & PostgreSQL | Orthogonal Crow's-Foot Connectors", fill="#CBD5E1", font=F_SUB)

    # ROW 1 (y=115): Identity & Geography
    draw_box(d, 30,  115, 220, 115, "ROLES", ["PK id", "name (traveler/op/admin)", "created_at"], "#0F766E")
    draw_box(d, 310, 115, 255, 145, "USERS", ["PK id", "FK role_id -> ROLES(id)", "full_name, username, email", "password_hash (scrypt)", "created_at"], "#0F766E")
    draw_box(d, 630, 115, 255, 130, "USER_PROFILES", ["PK/FK user_id -> USERS(id)", "preferred_currency, gender", "date_of_birth, address", "emergency_contact"], "#0F766E")
    draw_box(d, 955, 115, 255, 130, "LOCATIONS (6,095+)", ["PK id", "city, state, country", "UQ (city, state, country)", "state_id"], "#1D4ED8")
    draw_box(d, 1280, 115, 285, 145, "REAL_PLACES (558,014)", ["PK geoname_id", "name, ascii_name", "country_code, admin1_name", "latitude, longitude, population"], "#1D4ED8")
    draw_box(d, 1625, 115, 265, 135, "REAL_AIRPORTS (337 IN)", ["PK airport_id", "iata_code, airport_type", "name, municipality", "latitude, longitude"], "#1D4ED8")

    # ROW 2 (y=350): Supply & Catalogue
    draw_box(d, 30,  350, 240, 130, "PROVIDERS", ["PK id", "FK operator_id -> USERS(id)", "name, kind, status"], "#7C3AED")
    draw_box(d, 340, 345, 290, 165, "TRANSPORT_SERVICES", ["PK id, service_code", "FK provider_id -> PROVIDERS(id)", "FK from_location, to_location", "mode (bus/train/flight)", "base_fare, seat_capacity"], "#7C3AED")
    draw_box(d, 955, 345, 275, 160, "HOTELS (16,461)", ["PK id, internal_key", "FK location_id -> LOCATIONS(id)", "FK provider_id -> PROVIDERS(id)", "name, property_type, rating", "latitude, longitude, status"], "#B45309")
    draw_box(d, 1305, 350, 265, 150, "ROOM_TYPES (49,302)", ["PK id", "FK hotel_id -> HOTELS(id)", "name, capacity", "nightly_rate, inventory", "amenities (JSON)"], "#B45309")
    draw_box(d, 1635, 350, 255, 145, "HOTEL_IMAGES (37,483+)", ["PK id", "FK hotel_id -> HOTELS(id)", "relative_path, image_kind", "caption, sort_order"], "#B45309")

    # ROW 3 (y=620): Schedules & ACID Reservations
    draw_box(d, 30,  625, 235, 120, "TRIP_SEATS", ["PK (trip_id, seat_number)", "FK trip_id -> TRIPS(id)", "seat_class"], "#0369A1")
    draw_box(d, 340, 615, 290, 155, "TRANSPORT_TRIPS", ["PK id, internal_key", "FK service_id -> SERVICES(id)", "departure_at, arrival_at", "fare_class, fare, capacity", "status (scheduled/cancelled)"], "#0369A1")
    draw_box(d, 700, 610, 300, 175, "BOOKINGS (ACID Core)", ["PK id, reference (PNR)", "FK user_id -> USERS(id)", "type (bus/train/flight/hotel)", "status, payment_status", "subtotal, tax, total, created_at"], "#BE123C")
    draw_box(d, 1080, 615, 275, 135, "TRANSPORT_BOOKING_DETAILS", ["PK/FK booking_id -> BOOKINGS", "FK trip_id -> TRIPS(id)", "fare_class"], "#0369A1")
    draw_box(d, 1425, 615, 285, 150, "HOTEL_BOOKING_DETAILS", ["PK/FK booking_id -> BOOKINGS", "FK hotel_id -> HOTELS(id)", "FK room_type_id -> ROOM_TYPES", "check_in, check_out, rooms"], "#B45309")

    # ROW 4 (y=900): Passengers, Seat Locks, Payments, Refunds & Audit
    draw_box(d, 30,  905, 250, 135, "PASSENGERS & GUESTS", ["PK id", "FK booking_id -> BOOKINGS(id)", "full_name, age", "seat_number"], "#0369A1")
    draw_box(d, 345, 905, 285, 140, "SEAT_RESERVATIONS", ["PK (trip_id, seat_number)", "FK booking_id -> BOOKINGS(id)", "Locked via SELECT ... FOR UPDATE"], "#0369A1")
    draw_box(d, 700, 905, 285, 145, "PAYMENTS", ["PK id, transaction_ref", "FK booking_id -> BOOKINGS(id)", "amount, mode, status", "paid_at, created_at"], "#15803D")
    draw_box(d, 1060, 905, 290, 150, "CANCELLATIONS & REFUNDS", ["PK id", "FK booking_id -> BOOKINGS(id)", "FK payment_id -> PAYMENTS(id)", "reason, refund_amount, status"], "#B91C1C")
    draw_box(d, 1425, 905, 295, 150, "AUDIT_TRAIL", ["PK id", "FK actor_user_id -> USERS(id)", "entity_type, entity_id", "action, old_state, new_state"], "#334155")
    draw_box(d, 1750, 905, 145, 130, "IDEMPOTENCY", ["PK id", "user_id, key", "booking_id"], "#475569")

    # ORTHOGONAL CONNECTORS (Strictly in gutters)
    # 1. ROLES -> USERS
    draw_ortho(d, [(250, 172), (310, 172)], "1", "N", "1 : N", (280, 172), "#0F766E")
    # 2. USERS -> USER_PROFILES
    draw_ortho(d, [(565, 172), (630, 172)], "1", "1", "1 : 1", (597, 172), "#0F766E")
    # 3. USERS -> PROVIDERS (gutter y=300)
    draw_ortho(d, [(400, 260), (400, 300), (150, 300), (150, 350)], "1", "N", "1 : N", (275, 300), "#0F766E")
    # 4. USERS -> BOOKINGS (vertical channel x=665 in open gap)
    draw_ortho(d, [(565, 225), (665, 225), (665, 660), (700, 660)], "1", "N", "1 : N", (665, 440), "#0F766E")
    # 5. LOCATIONS -> TRANSPORT_SERVICES (gutter y=312)
    draw_ortho(d, [(995, 245), (995, 312), (485, 312), (485, 345)], "1", "N", "1 : N", (740, 312), "#1D4ED8")
    # 6. LOCATIONS -> HOTELS
    draw_ortho(d, [(1090, 245), (1090, 345)], "1", "N", "1 : N", (1090, 295), "#1D4ED8")
    # 7. REAL_PLACES -> LOCATIONS
    draw_ortho(d, [(1280, 180), (1210, 180)], "1", "N", "Geo Ref", (1245, 180), "#1D4ED8")
    # 8. REAL_AIRPORTS -> TRANSPORT_SERVICES (gutter y=278)
    draw_ortho(d, [(1755, 250), (1755, 278), (560, 278), (560, 345)], "1", "N", "1 : N", (1420, 278), "#1D4ED8")
    # 9. PROVIDERS -> TRANSPORT_SERVICES
    draw_ortho(d, [(270, 415), (340, 415)], "1", "N", "1 : N", (305, 415), "#7C3AED")
    # 10. HOTELS -> ROOM_TYPES
    draw_ortho(d, [(1230, 425), (1305, 425)], "1", "N", "1 : N", (1267, 425), "#B45309")
    # 11. HOTELS -> HOTEL_IMAGES (routed above ROOM_TYPES via y=322)
    draw_ortho(d, [(1175, 345), (1175, 322), (1760, 322), (1760, 350)], "1", "N", "1 : N", (1465, 322), "#B45309")
    # 12. TRANSPORT_SERVICES -> TRANSPORT_TRIPS
    draw_ortho(d, [(485, 510), (485, 615)], "1", "N", "1 : N", (485, 562), "#0369A1")
    # 13. TRANSPORT_TRIPS -> TRIP_SEATS
    draw_ortho(d, [(340, 685), (265, 685)], "1", "N", "1 : N", (302, 685), "#0369A1")
    # 14. TRANSPORT_TRIPS -> SEAT_RESERVATIONS
    draw_ortho(d, [(485, 770), (485, 905)], "1", "N", "1 : N", (485, 808), "#0369A1")
    # 15. BOOKINGS -> TRANSPORT_BOOKING_DETAILS
    draw_ortho(d, [(1000, 675), (1080, 675)], "1", "1", "1 : 1", (1040, 675), "#BE123C")
    # 16. TRANSPORT_TRIPS -> TRANSPORT_BOOKING_DETAILS (gutter y=585)
    draw_ortho(d, [(560, 615), (560, 585), (1215, 585), (1215, 615)], "1", "N", "1 : N", (890, 585), "#0369A1")
    # 17. BOOKINGS -> HOTEL_BOOKING_DETAILS (gutter y=795)
    draw_ortho(d, [(955, 785), (955, 795), (1565, 795), (1565, 765)], "1", "1", "1 : 1", (1260, 795), "#BE123C")
    # 18. ROOM_TYPES -> HOTEL_BOOKING_DETAILS
    draw_ortho(d, [(1495, 500), (1495, 615)], "1", "N", "1 : N", (1495, 558), "#B45309")
    # 19. BOOKINGS -> PASSENGERS & GUESTS (gutter y=840 left)
    draw_ortho(d, [(740, 785), (740, 840), (155, 840), (155, 905)], "1", "N", "1 : N", (230, 840), "#0369A1")
    # 20. BOOKINGS -> SEAT_RESERVATIONS (gutter y=865)
    draw_ortho(d, [(790, 785), (790, 865), (565, 865), (565, 905)], "1", "N", "1 : N", (675, 865), "#BE123C")
    # 21. BOOKINGS -> PAYMENTS
    draw_ortho(d, [(850, 785), (850, 905)], "1", "N", "1 : N", (850, 845), "#15803D")
    # 22. BOOKINGS -> CANCELLATIONS & REFUNDS (gutter y=865 right)
    draw_ortho(d, [(910, 785), (910, 865), (1205, 865), (1205, 905)], "1", "1", "1 : 1", (1055, 865), "#B91C1C")
    # 23. BOOKINGS -> AUDIT_TRAIL (gutter y=830 right)
    draw_ortho(d, [(980, 785), (980, 830), (1570, 830), (1570, 905)], "1", "N", "Triggers", (1350, 830), "#334155")
    # 24. BOOKINGS -> IDEMPOTENCY
    draw_ortho(d, [(1000, 750), (1040, 750), (1040, 812), (1822, 812), (1822, 905)], "1", "1", "Idempotent", (1710, 812), "#475569")

    # Legend bar at bottom
    d.rectangle([0, H - 56, W, H], fill="#0F172A")
    d.text((34, H - 37), "Crow's-Foot Legend:   |  = One (1)     <  = Many (N)     PK = Primary Key (Amber)     FK = Foreign Key (Blue)     All relations normalized to 3NF / BCNF", fill="#E2E8F0", font=F_SUB)

    img.save(os.path.join(OUT_DIR, "er_diagram.png"))
    print("Saved 21-entity Crow's-Foot er_diagram.png")

if __name__ == "__main__":
    make_er_diagram()
