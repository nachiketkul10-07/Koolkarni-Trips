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
F_CARD = load_font(12, True)

def draw_box(draw, x, y, w, h, title, fields, header_color, border_color="#1E293B", bg="#FFFFFF"):
    draw.rounded_rectangle([x+4, y+4, x+w+4, y+h+4], radius=10, fill="#CBD5E1")
    draw.rounded_rectangle([x, y, x+w, y+h], radius=10, fill=bg, outline=border_color, width=2)
    draw.rounded_rectangle([x, y, x+w, y+34], radius=10, fill=header_color)
    draw.rectangle([x, y+22, x+w, y+34], fill=header_color)
    draw.text((x+12, y+8), title, fill="#FFFFFF", font=F_HEAD)
    cy = y + 42
    for f in fields:
        draw.text((x+12, cy), f, fill="#1E293B", font=F_BODY)
        cy += 19

def draw_ortho(draw, points, label="", label_pos=None, color="#334155"):
    # Draw multi-segment orthogonal polyline with dots at endpoints
    for i in range(len(points) - 1):
        x1, y1 = points[i]
        x2, y2 = points[i+1]
        draw.line([x1, y1, x2, y2], fill=color, width=3)
    # Endpoint circles
    sx, sy = points[0]
    ex, ey = points[-1]
    draw.ellipse([sx-4, sy-4, sx+4, sy+4], fill=color)
    draw.ellipse([ex-4, ey-4, ex+4, ey+4], fill=color)

    if label:
        if label_pos:
            mx, my = label_pos
        else:
            # midpoint of longest segment
            best_i, best_len = 0, -1
            for i in range(len(points) - 1):
                l = abs(points[i+1][0] - points[i][0]) + abs(points[i+1][1] - points[i][1])
                if l > best_len:
                    best_len, best_i = l, i
            mx = (points[best_i][0] + points[best_i+1][0]) // 2
            my = (points[best_i][1] + points[best_i+1][1]) // 2
        bbox = draw.textbbox((0, 0), label, font=F_CARD)
        tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
        draw.rounded_rectangle([mx - tw//2 - 6, my - th//2 - 3, mx + tw//2 + 6, my + th//2 + 4], radius=6, fill="#FEF3C7", outline="#D97706", width=1)
        draw.text((mx - tw//2, my - th//2 - 1), label, fill="#92400E", font=F_CARD)

def make_er_diagram():
    # Wider, taller canvas with dedicated horizontal and vertical routing gutters
    img = Image.new("RGB", (1760, 1140), "#F8FAFC")
    d = ImageDraw.Draw(img)

    d.rectangle([0, 0, 1760, 88], fill="#071820")
    d.text((36, 18), "Koolkarni Trips — Complete Entity-Relationship (ER) Diagram", fill="#F8B048", font=F_TITLE)
    d.text((36, 56), "3NF Relational Schema | 16 Core Entities | Clean Orthogonal Cardinality Connectors (1:1, 1:N, N:1)", fill="#CBD5E1", font=F_SUB)

    # Row 1 (y=120): ROLES, USERS, LOCATIONS, REAL_PLACES, REAL_AIRPORTS
    draw_box(d, 40, 120, 240, 125, "ROLES", ["PK id", "name (traveler/operator/admin)", "created_at"], "#0F766E")
    draw_box(d, 360, 120, 280, 160, "USERS", ["PK id", "FK role_id -> ROLES(id)", "full_name, username, email", "password_hash (scrypt)", "created_at"], "#0F766E")
    draw_box(d, 740, 120, 280, 140, "LOCATIONS", ["PK id", "city, state, country", "UQ (city, state, country)"], "#1D4ED8")
    draw_box(d, 1100, 120, 300, 155, "REAL_PLACES (558k+)", ["PK geoname_id", "name, ascii_name", "country_code, admin1_name", "latitude, longitude, population"], "#1D4ED8")
    draw_box(d, 1450, 120, 270, 140, "REAL_AIRPORTS (320 IN)", ["PK airport_id", "iata_code, name", "latitude, longitude"], "#1D4ED8")

    # Row 2 (y=360): PROVIDERS, TRANSPORT_SERVICES, HOTELS, ROOM_TYPES
    draw_box(d, 40, 360, 250, 140, "PROVIDERS", ["PK id", "FK operator_id -> USERS(id)", "name, kind, status"], "#7C3AED")
    draw_box(d, 360, 355, 300, 175, "TRANSPORT_SERVICES", ["PK id, service_code", "FK provider_id -> PROVIDERS(id)", "FK from_location, to_location", "mode (bus/train/flight)", "base_fare, seat_capacity"], "#7C3AED")
    draw_box(d, 750, 360, 290, 160, "HOTELS (16,452+)", ["PK id", "FK location_id -> LOCATIONS(id)", "name, property_type", "address, rating, status"], "#B45309")
    draw_box(d, 1130, 360, 280, 160, "ROOM_TYPES (49,293+)", ["PK id", "FK hotel_id -> HOTELS(id)", "name, capacity", "nightly_rate, inventory"], "#B45309")

    # Row 3 (y=620): TRIP_SEATS, TRANSPORT_TRIPS, BOOKINGS, HOTEL_BOOKING_DETAILS
    draw_box(d, 40, 625, 250, 130, "TRIP_SEATS", ["PK (trip_id, seat_number)", "FK trip_id -> TRIPS(id)", "seat_class"], "#0369A1")
    draw_box(d, 360, 615, 300, 160, "TRANSPORT_TRIPS", ["PK id, internal_key", "FK service_id -> SERVICES(id)", "departure_at, arrival_at", "fare, capacity, status"], "#0369A1")
    draw_box(d, 750, 610, 310, 180, "BOOKINGS (ACID Core)", ["PK id, reference (PNR)", "FK user_id -> USERS(id)", "type (bus/train/flight/hotel)", "status, payment_status", "subtotal, tax, total"], "#BE123C")
    draw_box(d, 1150, 615, 280, 155, "HOTEL_BOOKING_DETAILS", ["PK booking_id (FK)", "FK hotel_id -> HOTELS(id)", "FK room_type_id -> ROOM_TYPES", "check_in, check_out, rooms"], "#B45309")

    # Row 4 (y=885): SEAT_RESERVATIONS, PAYMENTS, CANCELLATIONS & REFUNDS, AUDIT_TRAIL
    draw_box(d, 360, 885, 300, 150, "SEAT_RESERVATIONS", ["PK (trip_id, seat_number)", "FK booking_id -> BOOKINGS(id)", "Locked via SELECT ... FOR UPDATE"], "#0369A1")
    draw_box(d, 750, 885, 300, 155, "PAYMENTS", ["PK id", "FK booking_id -> BOOKINGS(id)", "transaction_ref, amount", "mode, status, paid_at"], "#15803D")
    draw_box(d, 1130, 885, 270, 150, "CANCELLATIONS & REFUNDS", ["PK id", "FK booking_id -> BOOKINGS(id)", "reason, refund_amount, status"], "#B91C1C")
    draw_box(d, 1460, 885, 260, 155, "AUDIT_TRAIL", ["PK id", "FK actor_user_id -> USERS(id)", "entity_type, entity_id", "action, old_state, new_state"], "#334155")

    # CLEAN ORTHOGONAL CONNECTORS (Routed strictly in gutters)
    # 1. ROLES -> USERS
    draw_ortho(d, [(280, 182), (360, 182)], "1 : N", (320, 182))
    # 2. USERS -> PROVIDERS (drop down left of USERS)
    draw_ortho(d, [(410, 280), (410, 315), (165, 315), (165, 360)], "1 : N", (285, 315))
    # 3. USERS -> BOOKINGS (routed cleanly through gutter x=700)
    draw_ortho(d, [(640, 200), (700, 200), (700, 660), (750, 660)], "1 : N", (700, 420), "#0F766E")
    # 4. LOCATIONS -> TRANSPORT_SERVICES (gutter y=325)
    draw_ortho(d, [(780, 260), (780, 325), (510, 325), (510, 355)], "1 : N", (645, 325), "#1D4ED8")
    # 5. LOCATIONS -> HOTELS
    draw_ortho(d, [(895, 260), (895, 360)], "1 : N", (895, 310), "#1D4ED8")
    # 6. PROVIDERS -> TRANSPORT_SERVICES
    draw_ortho(d, [(290, 430), (360, 430)], "1 : N", (325, 430))
    # 7. HOTELS -> ROOM_TYPES
    draw_ortho(d, [(1040, 440), (1130, 440)], "1 : N", (1085, 440))
    # 8. TRANSPORT_SERVICES -> TRANSPORT_TRIPS
    draw_ortho(d, [(510, 530), (510, 615)], "1 : N", (510, 572))
    # 9. TRIP_SEATS -> TRANSPORT_TRIPS
    draw_ortho(d, [(290, 690), (360, 690)], "N : 1", (325, 690))
    # 10. TRANSPORT_TRIPS -> SEAT_RESERVATIONS
    draw_ortho(d, [(510, 775), (510, 885)], "1 : N", (510, 830))
    # 11. BOOKINGS -> SEAT_RESERVATIONS (gutter y=835)
    draw_ortho(d, [(790, 790), (790, 835), (610, 835), (610, 885)], "1 : N", (700, 835), "#BE123C")
    # 12. BOOKINGS -> HOTEL_BOOKING_DETAILS
    draw_ortho(d, [(1060, 692), (1150, 692)], "1 : 1", (1105, 692), "#BE123C")
    # 13. ROOM_TYPES -> HOTEL_BOOKING_DETAILS
    draw_ortho(d, [(1270, 520), (1270, 615)], "1 : N", (1270, 568))
    # 14. BOOKINGS -> PAYMENTS
    draw_ortho(d, [(900, 790), (900, 885)], "1 : N", (900, 838), "#15803D")
    # 15. BOOKINGS -> CANCELLATIONS & REFUNDS (gutter y=835 right)
    draw_ortho(d, [(1010, 790), (1010, 835), (1265, 835), (1265, 885)], "1 : 1", (1140, 835), "#B91C1C")
    # 16. BOOKINGS / PAYMENTS -> AUDIT_TRAIL (outer right gutter x=1590)
    draw_ortho(d, [(1060, 745), (1100, 745), (1100, 815), (1590, 815), (1590, 885)], "Trigger Logs", (1470, 815), "#334155")

    img.save(os.path.join(OUT_DIR, "er_diagram.png"))
    print("Saved orthogonal er_diagram.png")

if __name__ == "__main__":
    make_er_diagram()
