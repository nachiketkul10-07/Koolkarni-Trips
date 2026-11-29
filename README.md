# Koolkarni Trips — Full-Stack DBMS Travel Booking Platform

**Koolkarni Trips** is a high-performance, database-driven travel reservation and catalog platform engineered for academic DBMS course evaluation and modern production deployment.

Powered by a normalized **MySQL 8.0** relational database, **Node.js/Express**, and a custom-designed **responsive UI/UX with motion animations**, the system manages point-to-point transport options (bus, rail, flight) and accommodation listings across India with 100% offline-first reliability.

---

## 🌟 Key Highlights & Engineering Features

- **Large Geographic Catalog:** Over **558,013 Indian settlements** (GeoNames) and **320 airports** (OurAirports) indexed locally.
- **Multimodal Internal Inventory:** **168,000 bus corridors**, **5,204 train departures**, **5,090 flight itineraries**, and **16,389 properties** (49,167 rooms) mapped to authentic local imagery.
- **Sub-15ms Query Latency:** Optimized B-Tree composite indexing on high-traffic corridor routes and prefix searches.
- **ACID Transaction Safety:** Row-level `FOR UPDATE` locking prevents race conditions and eliminates double-booking during concurrent seat selections.
- **Advanced Stored Procedures & Triggers:** Encapsulated business logic via `sp_book_transport_seat`, automated refund calculations via `sp_cancel_booking_with_refund`, and trigger-driven audit logging via `trg_payment_audit`.
- **Analytical Views:** Pre-compiled SQL views (`vw_popular_routes`, `vw_hotel_analytics`, `vw_daily_financial_summary`) for real-time reporting.
- **Oracle PL/SQL Compatibility:** Complete Oracle 19c/21c package specification and autonomous audit trigger in `database/oracle_plsql_compatibility.sql`.
- **Zero External Dependencies:** 100% offline-first architecture; no external map APIs, remote CDNs, or third-party cloud LLMs required.

---

## 🚀 Quick Local Startup

### Prerequisites
- Node.js 18+ (tested on Node.js 24)
- MySQL 8.0+ running locally on port 3306

### Step-by-Step Instructions

1. **Clone & Configure Environment:**
   ```powershell
   # Ensure .env is configured with MySQL root credentials
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASS=your_mysql_password
   DB_NAME=koolkarni_trips
   ```

2. **Run Schema Migrations:**
   ```powershell
   npm.cmd run migrate
   ```

3. **Launch Server:**
   ```powershell
   npm.cmd start
   ```
   Server will start listening on: `http://127.0.0.1:5000/`

4. **Run Verification & Automated Tests:**
   ```powershell
   # Run full test suite (45 unit, integration, and database tests)
   npm.cmd test

   # Run ACID concurrency stress test (8 simultaneous threads on 1 seat)
   node backend/test-concurrency.js

   # Run query execution plan and EXPLAIN benchmarks
   node backend/benchmark-queries.js

   # Verify advanced DBMS stored procedures and analytical views
   node backend/test-dbms-features.js
   ```

---

## 📑 DBMS Academic Evaluation Suite

Comprehensive documentation is provided in the `docs/` directory to satisfy all 100 marks of the course evaluation rubric:

| Document | Purpose & Academic Focus |
| :--- | :--- |
| [**DBMS Master Project Report**](docs/DBMS_PROJECT_REPORT.md) | Full 100-mark report covering Requirements, Chen/Mermaid ERD, Normalization (UNF→1NF→2NF→3NF), Data Dictionary, Stored Procedures, Optimization, and Architecture. |
| [**Viva Voce Preparation Guide**](docs/VIVA_PREPARATION_GUIDE.md) | 30+ faculty viva questions and model answers on indexing, ACID isolation, locks, normal forms, triggers, and transactions. |
| [**Evaluator SQL Cheat Sheet**](docs/EVALUATOR_SQL_COMMANDS.sql) | Ready-to-execute queries for faculty to test catalog counts, complex joins, views, and procedure invocations. |
| [**Rubric-to-Evidence Matrix**](docs/RUBRIC_EVIDENCE_MATRIX.md) | Detailed mapping of all 6 marking criteria (100 marks) to specific files, lines of code, and database objects. |
| [**5-Minute Live Demo Script**](docs/DEMO_SCRIPT.md) | Timed step-by-step presentation script for project defense and viva demonstrations. |
| [**Oracle PL/SQL Specification**](database/oracle_plsql_compatibility.sql) | Standalone Oracle 19c/21c package (`pkg_koolkarni_travel`) demonstrating autonomous triggers and cursors. |

---

## 🛡️ License & Data Provenance
- Populated place data: © GeoNames (Creative Commons Attribution 4.0 License).
- Airport coordinates: OurAirports (Public Domain).
- OpenStreetMap directory data: © OpenStreetMap contributors (ODbL).
- Internal catalog inventory and test payment simulator are for local development and academic demonstration only.
