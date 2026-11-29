# Koolkarni Trips database operations

## Data boundaries

`real_places`, `real_place_aliases`, `real_airports`, `terminals` and `demo_routes` are reference and route-planning data. `transport_services` and `hotels` with `data_source='internal'` are locally managed Koolkarni Trips catalogue inventory. They are not external carrier or hotel offers. `transport_trips` are date-specific departures materialized on search from a service's local schedule; `trip_seats` and `seat_reservations` are separate inventory and reservation records. `room_types.inventory` is catalogue stock, while `hotel_booking_details` and booking status determine occupied rooms for a requested stay. Locally generated property photographs use `REPRESENTATIVE_LOCAL` attribution text and are illustrative, not verified property photographs.

Bookings, users, payment attempts and status history are preserved by every catalogue import/generation command. Stable `internal_key` and `catalog_key` values make generation rerunnable. Generation changes catalog rows through upserts; it does not delete bookings, users, operator inventory or reservations.

## Snapshot backup and restore

Before a large generation or schema change, run:

```powershell
npm.cmd run db:backup
```

The backup is a timestamped, compressed `mysqldump` under `database/backups/`. The script refuses to overwrite an existing backup, uses `--single-transaction --quick`, includes stored procedures, triggers and events, and obtains connection settings from `.env` without printing them. Keep this folder private and outside source control. Verify a backup with `gzip -t <file>` if gzip is installed, or by streaming decompression to a temporary SQL file and checking the decompressor exit code.

Restore only into a separately named recovery database after confirming the target. For example, with a protected MySQL option file and a gzip utility:

```powershell
gzip -dc database/backups/<timestamped-file>.sql.gz | mysql --defaults-extra-file=<protected-client-options-file>
```

The dump contains `CREATE DATABASE` and `USE` for the configured database. Do not pipe it into the live database unless intentionally performing a full recovery.

## Safe local catalog generation

The generator is deterministic and resumable by rerunning stable upserts. Progress is logged by route batches and destination batches. Defaults can be overridden through arguments or corresponding `LOCAL_CATALOG_*` environment variables. Example bounded growth run:

```powershell
npm.cmd run seed:local-inventory -- --max-places=6000 --max-hotel-places=1821 --min-hub-population=5000 --max-bus-routes=10000 --max-per-region=1000 --routes-per-hub-direction=8 --max-train-services=5000 --max-flight-pairs=2500 --nearby-airports=25
```

For a transport-only expansion, set `--max-hotel-places=1 --max-train-services=0 --max-flight-pairs=0`. Local date-specific departures and seat inventory are created lazily when a user searches a specific travel date; they are not evidence of third-party schedules. The app's reservation flow is an internal catalogue reservation and its local payment state is a test transaction.

Validate inventory and local image paths with:

```powershell
npm.cmd run validate:local-inventory
npm.cmd run validate:travel-data
npm.cmd run test:travel-search
```

## Database design notes

The schema keeps user/role, booking, booking-detail, property/room, transport service/trip, seat and payment records in normalized relations. Foreign keys preserve ownership and referential integrity. Unique source/catalog keys prevent duplicate imports. `seat_reservations` has a composite primary key `(trip_id, seat_number)`, which serializes reservation of the same seat; booking creation locks/checks the trip in a transaction. Hotel stay conflicts are checked against overlapping booking dates. Indexes include `ix_service_route`, `ix_trip_search`, `ix_transport_local_search`, `ix_hotel_stay`, `ix_hotels_local_search`, hotel image order and catalog/source unique keys. `booking_summary`, `revenue_summary` and `operator_performance` are database views; booking status audit and availability/revenue stored procedures are defined in migrations 001–002. Paid revenue uses only `payment_status='paid'`.

## Migrations and customer data

`backend/migrate.js` consults `schema_migrations` and skips previously applied migration files. Never drop or truncate core tables as a setup shortcut. The local seed generator does not modify users or bookings. Inspect a new migration and take a backup before applying it against a populated database.
