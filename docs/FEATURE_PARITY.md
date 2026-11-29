# Koolkarni Trips feature parity and verification

**Audit date:** 27 October 2026  
**Project under test:** current workspace at `C:\Users\Lenovo\OneDrive\Desktop\DBMS_CP`  
**Running app:** `http://127.0.0.1:5000/`

The current project is authoritative. The earlier implementation notes in this file were out of date: the running schema is `013_local_catalog`, and this workspace now contains an internally managed local catalogue. This matrix supersedes older status claims below.

| Feature | Current implementation | Verification / boundary |
|---|---|---|
| Home and navigation | Current branded home, shared navigation, customer links and responsive styles | Static pages and live home endpoint return 200. Browser visual automation was unavailable in this audit because local browser use is disabled in Work settings. |
| Place lookup | GeoNames place and alias search; duplicate names retain region and country | Live API lookup returned Kolkata; DB tests cover Bombay alias, duplicate names and major route lookup. |
| Bus, train and flight search | Local catalog departures are generated/materialized for search; API includes date, fare, duration, source, and booking status. Route estimates remain a separate planning field. | Live API returned locally managed options for Pune–Mumbai across the three modes and Mumbai–Goa flight options. These are internal catalogue journeys, not confirmed external carrier departures or tickets. |
| Hotels and rooms | Local property and room inventory is filtered by stay dates, room count and guests; total is calculated from nightly rate × nights × rooms. Amenities, property type, budget and sort filters are applied server-side. | Live API returned Kolkata listings and local images. The pool + Wi-Fi filter exposed a normalization bug (catalog label “Wi-Fi” versus request “wifi”); fixed with canonical amenity normalization and covered by regression tests. |
| Accommodation photos | Local relative image paths only in default experience; gallery has fallback handling and a representative-image note | 33 local image files are present. The local catalog maps images to entries, but the images are representative and may be reused; they are not verified photos of individual properties. |
| Checkout and reservations | Shared authenticated booking endpoint; server-side totals; transaction locks room types/trips; booking request has idempotency key; guests/passengers and status history are stored | MySQL integration test creates then cleans its own disposable test account, books bus, flight, and accommodation, repeats an idempotent request, applies local no-charge settlement and cancellation. No unrelated records are deleted. |
| Payment and ticket record | Local test settlement can confirm an internal reservation in non-production; payment record states no charge; downloadable record describes only the internal reservation | No real payment gateway or third-party ticket/accommodation order is configured. The local payment path must not be described as a real money transfer or external ticket. |
| Account and booking history | Signup, login, session-backed account APIs, ownership-scoped booking APIs, profile and booking pages | Security and DB integration tests cover signup/login, session, booking ownership paths and payment/cancellation API. Full visual login flow was not browser-automated. |
| Assistant | Local intent/search and booking-summary operations; optional Groq call is gated by explicit environment opt-in | Assistant catalog parsing/date tests are present. No cloud model was configured or called in this audit. Do not represent the assistant as a general-purpose booking agent. |
| Admin/operator | Server-side role-protected APIs and pages for local catalog, operator submissions, approval and analytics | Authorization tests and API guards exist. An authenticated admin/operator browser workflow was not exercised in this audit. |
| External providers | Optional providers are off unless `ENABLE_EXTERNAL_PROVIDERS=true`; optional AI is off unless `ENABLE_EXTERNAL_AI=true` | Environment flags and credential-presence checks were inspected without reading secret values. No live provider credentials were configured. Maps links are optional external conveniences. |

## Current catalog snapshot

The last successful `npm.cmd run validate:local-inventory` reported 558,013 Indian populated places, 320 Indian airport records, 3,345,720 candidate geographic routes, 1,200 local bus routes with 12,000 service options, 724 train options, 1,078 flight options, 2,250 properties, 4,500 rooms, and 9,065 image-mapping records currently stored. It reported zero bus routes below ten options, zero unsafe image paths, and zero missing referenced image files. Candidate geographic edges are not timetables. Health endpoint table row counts are estimates, not exact catalog counts.

## Flight checkout repair

The local flight search and booking APIs already returned mapped airports, selectable seats, a server-calculated fare, and a flight booking detail. Checkout previously discovered a missing sign-in only when the customer submitted. It now checks the session before rendering the booking form, saves the exact selected-flight checkout URL, and returns there after sign-in. Flight test coverage now books a local departure and verifies the stored flight, seat, and total. Result labels distinguish local catalogue services from approved operators and live provider offers.

## Defect repaired in this audit

Catalog amenity values such as `Wi-Fi` were compared as raw lower-case strings against filter values such as `wifi`. The server now normalizes punctuation and spacing on both sides before matching, so Kolkata properties tagged with both Pool and Wi-Fi appear for `amenities=pool,wifi`.

## Remaining verification boundaries

- No browser screenshot or real Chrome DOM automation was performed. Work settings reported that local browser use is disabled; live HTTP/API checks and automated tests were used instead.
- Payment, carrier ticket issuance, partner property orders, and external cancellation/refunds require authorized provider integrations and were not claimed as live.
- Internal catalog names/rates/schedules support offline coursework demonstrations and local reservations; they do not prove real-world service or property availability.

