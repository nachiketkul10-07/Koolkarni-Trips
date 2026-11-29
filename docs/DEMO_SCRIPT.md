# KOOLKARNI TRIPS — 5-MINUTE LIVE DEMONSTRATION SCRIPT
## Evaluator Walkthrough & Project Defense

Follow this sequential script when presenting the project live to faculty or evaluators.

---

### Step 1: System Health & Relational Metrics (0:00 - 1:00)
1. **Open Application:** Navigate to `http://127.0.0.1:5000/`.
2. **Explain Architecture:**
   > *"Koolkarni Trips is an offline-first, full-stack travel booking platform backed by MySQL 8.0. Notice in our footer and health endpoint that all 558,013 Indian settlements, 168,000 bus corridors, and 16,389 accommodation properties are stored entirely in our local relational database—zero remote CDN, Google Maps, or external cloud dependencies."*
3. **Open Health API:** Navigate to `http://127.0.0.1:5000/api/v1/health`.
   - Highlight: `database: connected`, `schemaVersion: 014_advanced_dbms`.

---

### Step 2: High-Speed Geographic Autocomplete & Multimodal Search (1:00 - 2:00)
1. **Search Form:** On the homepage, type `Mum` into the **From** input.
   - Observe the instant dropdown suggestions showing: `Mumbai, Maharashtra, India` with population indicator.
   - Point out that this query executes against indexed columns (`ix_real_place_name`, `ix_real_place_ascii`) in under 15 milliseconds.
2. **Mode Switching:** Click between **Bus**, **Train**, **Flight**, **Hotels**, and **Villas**.
   - Show how the form dynamically transforms between journey routing (origin/destination) and stay requirements (check-in, check-out, guests, rooms).
3. **Execute Search:** Click `Search Journeys` (Pune to Mumbai).
   - Show the result cards with operator info, departure time, seats left, amenities, and fare.

---

### Step 3: Interactive Seat Map & ACID Reservation Locking (2:00 - 3:15)
1. **Select Seat:** Click `Select seats` or open `seat-selection.html?tripId=2073`.
2. **Visual Vehicle Cabin:**
   - Demonstrate the interactive bus cabin layout.
   - Click on an available seat (e.g. `12A`); see it turn gold (`--sunset`), update the selected seat badge, and activate the checkout action.
3. **Checkout Review:** Click `Continue to Booking Review`.
   - Show transparent price breakdown: base fare + 5% tax calculated by the server.
4. **Submit Booking:** Click `Submit booking request`.
   - Highlight the generated 12-character cryptographic reference code.
5. **No-Charge Settlement:** On the confirmation page, click `Record no-charge test settlement`.
   - Status updates from `pending` → `confirmed` (payment `paid`).
   - Click `Download reservation record` to demonstrate the printable boarding pass / ticket JSON.

---

### Step 4: Stored Procedures, Triggers & Concurrency in MySQL (3:15 - 4:15)
1. **Open Terminal / Workbench:**
2. **Show Stored Procedure:**
   ```sql
   CALL sp_book_transport_seat(1, 2073, 'Demo Traveler', 26, '14A', 'demo-key-1', @b_id, @ref, @tot, @code, @msg);
   SELECT @b_id, @ref, @tot, @code, @msg;
   ```
   - Highlight output code `201` and the newly generated reservation.
3. **Show Audit Trail:**
   ```sql
   SELECT * FROM audit_trail ORDER BY id DESC LIMIT 5;
   ```
   - Show how the trigger and procedure automatically recorded state changes.
4. **Demonstrate Concurrency Stress Test:**
   - Run in terminal: `node backend/test-concurrency.js`
   - Show that under 8 simultaneous asynchronous workers trying to book the exact same seat, **exactly 1 succeeds** (201) and **7 are rejected** (409) with 0 orphaned rows.

---

### Step 5: Administration Console & Automated Test Suite (4:15 - 5:00)
1. **Admin Dashboard:** Open `http://127.0.0.1:5000/admin.html`.
   - Showcase KPI cards, dynamic SVG service mode breakdown chart, bookings table, and audit trail stream.
   - Click `Export Bookings CSV` to demonstrate live file generation.
2. **Run Full Test Suite:** Run `npm.cmd test` in terminal.
   - Demonstrate all **45 automated tests passing** (unit, integration, concurrency, DBMS procedures, accessibility).
3. **Conclusion:**
   > *"Koolkarni Trips successfully combines 3NF relational normalization, atomic ACID concurrency locking, sub-15ms query execution, and a responsive frontend into a defensible academic DBMS course project."*
