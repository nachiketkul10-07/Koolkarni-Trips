# ER Diagram

This Mermaid model follows the current schema defined by migrations 001–013. The `operator_submissions.listing_id` relation is polymorphic and is enforced by application validation; `listing_type` identifies its concrete table.

```mermaid
erDiagram
 ROLES ||--o{ USERS : assigns
 USERS ||--o| USER_PROFILES : profile
 USERS ||--o| OPERATOR_PROFILES : operator
 USERS ||--o{ OPERATOR_APPLICATIONS : applies
 USERS ||--o{ LOGIN_EVENTS : security
 USERS ||--o{ AUTH_SESSIONS : signs_in
 COUNTRIES ||--o{ STATES : contains
 STATES ||--o{ LOCATIONS : contains
 LOCATIONS ||--o{ TERMINALS : has
 USERS ||--o{ PROVIDERS : operates
 PROVIDERS ||--o{ TRANSPORT_SERVICES : offers
 LOCATIONS ||--o{ TRANSPORT_SERVICES : origin
 LOCATIONS ||--o{ TRANSPORT_SERVICES : destination
 TRANSPORT_SERVICES ||--o{ TRANSPORT_TRIPS : schedules
 TRANSPORT_TRIPS ||--o{ TRIP_SEATS : has
 TRIP_SEATS ||--o| SEAT_RESERVATIONS : reserved
 BOOKINGS ||--o{ SEAT_RESERVATIONS : occupies
 PROVIDERS ||--o{ HOTELS : owns
 LOCATIONS ||--o{ HOTELS : locates
 HOTELS ||--o{ ROOM_TYPES : offers
 HOTELS ||--o{ HOTEL_AMENITIES : tagged
 AMENITIES ||--o{ HOTEL_AMENITIES : catalog
 USERS ||--o{ BOOKINGS : owns
 BOOKINGS ||--o| TRANSPORT_BOOKING_DETAILS : transport
 TRANSPORT_TRIPS ||--o{ TRANSPORT_BOOKING_DETAILS : departure
 BOOKINGS ||--o| HOTEL_BOOKING_DETAILS : lodging
 HOTELS ||--o{ HOTEL_BOOKING_DETAILS : property
 ROOM_TYPES ||--o{ HOTEL_BOOKING_DETAILS : room
 BOOKINGS ||--o{ PASSENGERS : passengers
 BOOKINGS ||--o{ HOTEL_GUESTS : guests
 BOOKINGS ||--o{ PAYMENTS : payment_attempt
 PAYMENTS ||--o{ REFUNDS : refund
 BOOKINGS ||--o| CANCELLATIONS : cancellation
 CANCELLATION_POLICIES ||--o{ CANCELLATIONS : policy
 BOOKINGS ||--o{ BOOKING_STATUS_HISTORY : status_audit
 USERS ||--o{ OPERATOR_SUBMISSIONS : submits
 USERS ||--o{ ADMIN_AUDIT_LOG : reviews
 USERS ||--o{ FEEDBACK : writes
 USERS ||--o{ HOTEL_REVIEWS : writes
 HOTELS ||--o{ HOTEL_REVIEWS : receives
 BOOKINGS ||--o| HOTEL_REVIEWS : validates_stay
 USERS ||--o{ REQUEST_IDEMPOTENCY : retries
 BOOKINGS ||--o{ REQUEST_IDEMPOTENCY : response
```

