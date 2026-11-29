# KOOLKARNI TRIPS — VIVA VOCE PREPARATION GUIDE
## Comprehensive Technical Q&A for Academic Faculty Evaluation

This document contains 30+ frequently asked questions by DBMS professors and external evaluators, along with precise, mathematically sound model answers based on the **Koolkarni Trips** database implementation.

---

### Category 1: Relational Modeling & Normalization

#### Q1: What normal form is the Koolkarni Trips database designed in?
**Answer:** The operational tables are normalized to **Third Normal Form (3NF)**, with certain core entities satisfying **Boyce-Codd Normal Form (BCNF)**.
- **1NF:** All column values are atomic (e.g., individual passenger names and seat numbers are moved to a child table `passengers` rather than stored as comma-separated strings), and every table possesses a primary key.
- **2NF:** Every non-prime attribute is fully functionally dependent on the entire primary key, eliminating partial functional dependencies. For instance, in `transport_booking_details(booking_id, trip_id, fare_class)`, `fare_class` depends on the specific booking.
- **3NF:** No transitive dependencies exist between non-prime attributes ($X \to Y$ and $Y \to Z$). Location details (city, state, country) are stored once in `locations` rather than repeated across services and hotels.

#### Q2: What is the difference between 3NF and BCNF? Does your schema have any denormalization?
**Answer:** BCNF is a stricter version of 3NF where for every functional dependency $X \to Y$, the determinant $X$ must be a superkey. In 3NF, $Y$ can also be a prime attribute.
- In our schema, tables like `users`, `locations`, `hotels`, and `transport_services` are in BCNF because all determinants are candidate keys.
- Deliberate minor denormalization is applied only where transaction safety requires immutability: `bookings.subtotal`, `tax`, and `total` are stored at booking time so that future base fare updates in `transport_services` do not retroactively alter historical accounting records.

#### Q3: What is the difference between a Primary Key, Candidate Key, and Surrogate Key in your project?
**Answer:**
- **Candidate Key:** A minimal superkey capable of uniquely identifying a tuple (e.g., in `locations`, `(city, state, country)` is a composite candidate key).
- **Primary Key:** The chosen candidate key (we use `BIGINT UNSIGNED AUTO_INCREMENT id`).
- **Surrogate Key:** An artificially generated identifier with no business meaning (e.g., `id` in `bookings`), chosen over a natural key for indexing efficiency and stable foreign key references.
- **Natural Business Key:** The 12-character cryptographic `reference` in `bookings` used by customers to track their trips.

---

### Category 2: Keys, Integrity Constraints & Referential Actions

#### Q4: What referential actions (`ON DELETE`, `ON UPDATE`) are used and why?
**Answer:**
- **`ON DELETE CASCADE`:** Used for tightly bound dependent weak entities. If a `booking` is deleted, its child rows in `passengers`, `transport_booking_details`, `hotel_guests`, and `seat_reservations` are automatically deleted to prevent orphaned records.
- **`ON DELETE SET NULL`:** Used for loosely coupled references where historical facts must survive user or profile removal. For example, in `login_events` and `audit_trail`, if a `user` is deleted, `user_id` becomes `NULL`, preserving security audit history.
- **`RESTRICT` (Default):** Used on core catalog foreign keys (e.g., `transport_trips` referencing `transport_services`), preventing accidental deletion of a route if active departures are scheduled.

#### Q5: What CHECK constraints are enforced at the database level?
**Answer:**
MySQL 8.0 enforces DDL CHECK constraints:
1. `transport_trips`: `CHECK (arrival_at > departure_at)` ensures temporal causality.
2. `transport_trips`: `CHECK (fare >= 0)` and `CHECK (capacity > 0)`.
3. `hotel_booking_details`: `CHECK (check_out > check_in)`.
4. `feedback`: `CHECK (rating BETWEEN 1 AND 5)`.
5. `cancellation_policies`: `CHECK (refund_percent BETWEEN 0 AND 100)`.

---

### Category 3: Transactions, ACID Properties & Concurrency Control

#### Q6: How do you guarantee the 'A' (Atomicity) and 'I' (Isolation) of ACID during seat booking?
**Answer:**
Atomicity and Isolation are enforced using MySQL's **InnoDB engine with explicit transaction boundaries**:
1. `START TRANSACTION;` begins the atomic unit.
2. We issue `SELECT ... FROM transport_trips WHERE id = ? FOR UPDATE;` and `SELECT ... FROM seat_reservations WHERE trip_id = ? AND seat_number = ? FOR UPDATE;`.
3. `FOR UPDATE` applies an **exclusive row-level write lock (X-lock)**. Any competing transaction attempting to inspect or lock the same seat blocks until the first transaction commits or rolls back.
4. If the seat is available, inserts into `bookings`, `passengers`, `seat_reservations`, and `audit_trail` occur simultaneously.
5. If any error occurs (or if the seat was already taken), an `EXIT HANDLER` issues `ROLLBACK;`, reverting all partial writes so the database remains in a consistent state.

#### Q7: What race condition occurs if two users click 'Book Seat 10A' at the exact same millisecond?
**Answer:** Without concurrency controls, both threads could read that seat 10A is empty, leading to a **Write Skew / Lost Update anomaly** and double-booking.
In Koolkarni Trips:
- Thread 1 acquires the row lock on `trip_seats` / `seat_reservations`.
- Thread 2 attempts the lock and is queued.
- Thread 1 inserts the reservation and commits.
- Thread 2 wakes up, checks `seat_reservations`, discovers the seat is occupied ($count > 0$), triggers a rollback, and returns HTTP `409 Conflict`.
- This was proven in our automated test `backend/test-concurrency.js` with 8 concurrent threads where exactly 1 succeeded and 7 were rejected.

#### Q8: What is Idempotency and how is it implemented?
**Answer:** Idempotency ensures that performing the same operation multiple times produces the identical outcome as performing it once.
- During checkout, the client sends an `Idempotency-Key` header (e.g. UUID).
- Inside the transaction, the table `request_idempotency` is checked: `SELECT booking_id FROM request_idempotency WHERE user_id = ? AND idempotency_key = ?`.
- If found, the existing reservation is returned with HTTP 200 without creating a duplicate booking.

---

### Category 4: Query Optimization & Indexing

#### Q9: What data structure does MySQL use for indexes, and why?
**Answer:** InnoDB uses **B+ Trees** for indexes:
- All data records are stored in the leaf nodes, which are doubly linked, making range queries (`DATE(departure_at) BETWEEN ? AND ?`) exceptionally fast ($O(\log N)$ search followed by sequential scan).
- Non-leaf nodes store only keys and page pointers, allowing a high fan-out and shallow tree depth (typically 3–4 levels even for millions of rows).

#### Q10: Explain the composite index `ix_service_route(mode, from_location, to_location)` and the Leftmost Prefix Rule.
**Answer:**
A composite index on `(A, B, C)` can satisfy queries filtering on:
- `A`
- `A AND B`
- `A AND B AND C`
It **cannot** use the index efficiently for queries filtering only on `B` or `C` without `A`.
In our search query:
```sql
WHERE s.mode = 'bus' AND s.from_location = 101 AND s.to_location = 205
```
Because the `WHERE` clause filters on `mode`, `from_location`, and `to_location` in order, MySQL performs a direct `ref` lookup in the B-Tree index, examining only 1–9 rows instead of scanning hundreds of thousands of services.

#### Q11: What does `EXPLAIN` show and what are the best and worst `type` values?
**Answer:** `EXPLAIN` outputs the query execution plan generated by the optimizer.
- **Best `type`:** `system` > `const` (primary key/unique lookup) > `eq_ref` (one row per join match) > `ref` (non-unique index match) > `range` (index range scan).
- **Worst `type`:** `ALL` (full table scan, reading every page from disk).
- In our benchmark report (`backend/benchmark-queries.js`), our high-traffic corridor query achieved `type: ref` with an actual execution time of **1.24 ms**.

---

### Category 5: Stored Procedures, Triggers & Views

#### Q12: Why use a Stored Procedure instead of executing queries in application JavaScript?
**Answer:**
1. **Network Latency Reduction:** Instead of 6 sequential round trips between the Node.js server and MySQL (begin, check trip, check seat, insert booking, insert passenger, commit), a single `CALL sp_book_transport_seat(...)` executes entirely on the database server.
2. **Atomic Encapsulation:** Business integrity rules (tax rate, lock validation) are enforced at the database layer, protecting data even if alternative client applications connect.
3. **Execution Plan Caching:** Stored procedures are compiled and cached in MySQL's memory.

#### Q13: What is the difference between a `BEFORE` and `AFTER` trigger?
**Answer:**
- **`BEFORE` Trigger:** Fires prior to data validation and disk write. Used for data sanitization, computing default values, or raising errors to reject invalid inputs.
- **`AFTER` Trigger:** Fires after the row is modified. Used for auditing and cascading side effects.
- Our project uses an `AFTER INSERT ON payments` trigger (`trg_payment_audit`) to record financial transactions into `audit_trail` using the generated `NEW.id`.

#### Q14: What is the difference between a View and a Table? Can views in your project be updated?
**Answer:**
- A **Table** stores physical rows on disk in `.ibd` tablespaces.
- A **View** is a stored SQL query definition that is dynamically expanded at execution time.
- Our views (`vw_popular_routes`, `vw_hotel_analytics`, `vw_daily_financial_summary`) use `GROUP BY`, `COUNT()`, and aggregate functions. By SQL standard, **aggregate views are non-updatable** (read-only) because individual rows cannot be mapped back to a single source table row.

---

### Category 6: Oracle PL/SQL & Dialect Differences

#### Q15: How does Oracle PL/SQL differ from MySQL Stored Procedures?
**Answer:**
1. **Packages:** Oracle supports `PACKAGE SPECIFICATION` (interface) and `PACKAGE BODY` (implementation); MySQL does not have packages.
2. **Autonomous Transactions:** Oracle supports `PRAGMA AUTONOMOUS_TRANSACTION`, allowing an audit log trigger to commit independently of the main transaction's rollback.
3. **Cursors:** Oracle uses explicit `CURSOR` variables and `REF CURSOR` for returning dynamic result sets; MySQL procedures return result sets directly via `SELECT`.
4. **Data Types:** Oracle uses `NUMBER`, `VARCHAR2`, and `%TYPE` / `%ROWTYPE`; MySQL uses `DECIMAL`, `VARCHAR`, `INT`.
Both implementations are demonstrated in our project (`database/migrations/014_advanced_dbms.sql` for MySQL and `database/oracle_plsql_compatibility.sql` for Oracle).
