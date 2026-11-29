CREATE TABLE IF NOT EXISTS source_registry (
  source_id VARCHAR(80) PRIMARY KEY,
  source_name VARCHAR(160) NOT NULL,
  source_url VARCHAR(500) NOT NULL,
  license_or_access TEXT NOT NULL,
  source_updated_at DATE NULL,
  imported_at DATETIME NULL,
  schema_version VARCHAR(32) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'not-imported',
  notes TEXT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

ALTER TABLE real_places ADD COLUMN alternate_names TEXT NULL;
ALTER TABLE real_places ADD COLUMN import_timestamp DATETIME NULL;
ALTER TABLE real_airports ADD COLUMN source_name VARCHAR(40) NOT NULL DEFAULT 'OurAirports';
ALTER TABLE real_airports ADD COLUMN import_timestamp DATETIME NULL;

CREATE TABLE IF NOT EXISTS demo_routes (
  route_id VARCHAR(40) PRIMARY KEY,
  origin_geoname_id INT UNSIGNED NOT NULL,
  destination_geoname_id INT UNSIGNED NOT NULL,
  country_code CHAR(2) NOT NULL,
  route_mode ENUM('bus') NOT NULL DEFAULT 'bus',
  route_type ENUM('local-regional','medium-distance','long-distance','geographic-candidate') NOT NULL,
  straight_line_km DECIMAL(9,2) NOT NULL,
  estimated_distance_km DECIMAL(9,2) NOT NULL,
  distance_method VARCHAR(100) NOT NULL,
  source_type ENUM('SYNTHETIC') NOT NULL DEFAULT 'SYNTHETIC',
  is_live BOOLEAN NOT NULL DEFAULT FALSE,
  verification_status ENUM('UNVERIFIED_DEMO_CANDIDATE') NOT NULL DEFAULT 'UNVERIFIED_DEMO_CANDIDATE',
  generated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_demo_route_direction(origin_geoname_id,destination_geoname_id,route_mode),
  KEY ix_demo_route_country(country_code,route_mode,straight_line_km),
  CONSTRAINT fk_demo_route_origin FOREIGN KEY(origin_geoname_id) REFERENCES real_places(geoname_id),
  CONSTRAINT fk_demo_route_destination FOREIGN KEY(destination_geoname_id) REFERENCES real_places(geoname_id),
  CONSTRAINT ck_demo_route_direction CHECK(origin_geoname_id<>destination_geoname_id),
  CONSTRAINT ck_demo_route_nonlive CHECK(is_live=FALSE)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS demo_bus_offers (
  offer_id VARCHAR(80) PRIMARY KEY,
  route_id VARCHAR(40) NOT NULL,
  option_number TINYINT UNSIGNED NOT NULL,
  fictional_service_label VARCHAR(120) NOT NULL,
  demo_vehicle_class VARCHAR(80) NOT NULL,
  departure_time TIME NOT NULL,
  estimated_duration_minutes MEDIUMINT UNSIGNED NOT NULL,
  estimated_fare_minor_units INT UNSIGNED NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'INR',
  source_type ENUM('SYNTHETIC') NOT NULL DEFAULT 'SYNTHETIC',
  provider VARCHAR(40) NOT NULL DEFAULT 'DEMO_GENERATOR',
  is_live BOOLEAN NOT NULL DEFAULT FALSE,
  bookable BOOLEAN NOT NULL DEFAULT FALSE,
  availability_status ENUM('DEMO_ONLY') NOT NULL DEFAULT 'DEMO_ONLY',
  fare_type ENUM('ESTIMATED') NOT NULL DEFAULT 'ESTIMATED',
  seats_available SMALLINT UNSIGNED NULL,
  booking_url VARCHAR(500) NULL,
  formula_version VARCHAR(40) NOT NULL,
  generated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_demo_route_offer(route_id,option_number),
  CONSTRAINT fk_demo_offer_route FOREIGN KEY(route_id) REFERENCES demo_routes(route_id) ON DELETE CASCADE,
  CONSTRAINT ck_demo_offer_safe CHECK(is_live=FALSE AND bookable=FALSE AND seats_available IS NULL AND booking_url IS NULL)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS gtfs_feeds (
  feed_id CHAR(64) PRIMARY KEY,
  agency_name VARCHAR(160) NOT NULL,
  source_url VARCHAR(500) NOT NULL,
  feed_version VARCHAR(100) NOT NULL,
  license_attribution TEXT NOT NULL,
  imported_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY ix_gtfs_feed_source(source_url(191))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE IF NOT EXISTS gtfs_stops (
  feed_id CHAR(64) NOT NULL, stop_id VARCHAR(120) NOT NULL, stop_code VARCHAR(120) NULL,
  stop_name VARCHAR(250) NOT NULL, latitude DECIMAL(10,7) NULL, longitude DECIMAL(10,7) NULL,
  location_type TINYINT NULL, parent_station VARCHAR(120) NULL,
  PRIMARY KEY(feed_id,stop_id), KEY ix_gtfs_stop_name(stop_name),
  CONSTRAINT fk_gtfs_stop_feed FOREIGN KEY(feed_id) REFERENCES gtfs_feeds(feed_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE IF NOT EXISTS gtfs_routes (
  feed_id CHAR(64) NOT NULL, route_id VARCHAR(120) NOT NULL, agency_id VARCHAR(120) NULL,
  route_short_name VARCHAR(120) NULL, route_long_name VARCHAR(250) NULL, route_type SMALLINT NULL,
  PRIMARY KEY(feed_id,route_id), KEY ix_gtfs_route_type(route_type),
  CONSTRAINT fk_gtfs_route_feed FOREIGN KEY(feed_id) REFERENCES gtfs_feeds(feed_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE IF NOT EXISTS gtfs_trips (
  feed_id CHAR(64) NOT NULL, trip_id VARCHAR(120) NOT NULL, route_id VARCHAR(120) NOT NULL,
  service_id VARCHAR(120) NOT NULL, trip_headsign VARCHAR(250) NULL, direction_id TINYINT NULL,
  PRIMARY KEY(feed_id,trip_id), KEY ix_gtfs_trip_route(feed_id,route_id), KEY ix_gtfs_trip_service(feed_id,service_id),
  CONSTRAINT fk_gtfs_trip_route FOREIGN KEY(feed_id,route_id) REFERENCES gtfs_routes(feed_id,route_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE IF NOT EXISTS gtfs_stop_times (
  feed_id CHAR(64) NOT NULL, trip_id VARCHAR(120) NOT NULL, stop_sequence INT UNSIGNED NOT NULL,
  stop_id VARCHAR(120) NOT NULL, arrival_time VARCHAR(16) NULL, departure_time VARCHAR(16) NULL,
  stop_headsign VARCHAR(250) NULL, pickup_type TINYINT NULL, drop_off_type TINYINT NULL,
  PRIMARY KEY(feed_id,trip_id,stop_sequence), KEY ix_gtfs_stop_time_stop(feed_id,stop_id),
  CONSTRAINT fk_gtfs_stime_trip FOREIGN KEY(feed_id,trip_id) REFERENCES gtfs_trips(feed_id,trip_id) ON DELETE CASCADE,
  CONSTRAINT fk_gtfs_stime_stop FOREIGN KEY(feed_id,stop_id) REFERENCES gtfs_stops(feed_id,stop_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE IF NOT EXISTS gtfs_calendar (
  feed_id CHAR(64) NOT NULL, service_id VARCHAR(120) NOT NULL, monday BOOLEAN NOT NULL,
  tuesday BOOLEAN NOT NULL, wednesday BOOLEAN NOT NULL, thursday BOOLEAN NOT NULL,
  friday BOOLEAN NOT NULL, saturday BOOLEAN NOT NULL, sunday BOOLEAN NOT NULL,
  start_date DATE NOT NULL, end_date DATE NOT NULL, PRIMARY KEY(feed_id,service_id),
  CONSTRAINT fk_gtfs_calendar_feed FOREIGN KEY(feed_id) REFERENCES gtfs_feeds(feed_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE IF NOT EXISTS gtfs_fare_attributes (
  feed_id CHAR(64) NOT NULL, fare_id VARCHAR(120) NOT NULL, price_minor_units BIGINT UNSIGNED NOT NULL,
  currency CHAR(3) NOT NULL, payment_method TINYINT NULL, transfers TINYINT NULL,
  PRIMARY KEY(feed_id,fare_id), CONSTRAINT fk_gtfs_fare_feed FOREIGN KEY(feed_id) REFERENCES gtfs_feeds(feed_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE IF NOT EXISTS gtfs_fare_rules (
  feed_id CHAR(64) NOT NULL, fare_id VARCHAR(120) NOT NULL, route_id VARCHAR(120) NULL,
  origin_id VARCHAR(120) NULL, destination_id VARCHAR(120) NULL, contains_id VARCHAR(120) NULL,
  KEY ix_gtfs_fare_rule(feed_id,fare_id), CONSTRAINT fk_gtfs_fare_rule_fare FOREIGN KEY(feed_id,fare_id) REFERENCES gtfs_fare_attributes(feed_id,fare_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO source_registry(source_id,source_name,source_url,license_or_access,schema_version,status,notes) VALUES
('geonames-india','GeoNames India extract','https://download.geonames.org/export/dump/IN.zip','CC BY 4.0; retain attribution','1','available','Populated-place records are source feature classes, not a claim that all records are cities.'),
('geonames-global-cities1000','GeoNames cities1000 extract','https://download.geonames.org/export/dump/cities1000.zip','CC BY 4.0; retain attribution','1','available','Global subset, not every worldwide locality.'),
('ourairports','OurAirports airports.csv','https://ourairports.com/data/','Public domain','1','available','Airport coordinates do not establish scheduled flights or current inventory.'),
('gtfs-feed','Configured GTFS feed','https://mobilitydatabase.org/feeds?q=india','Per-feed license and attribution required','1','not-configured','Optional importer; use only feeds whose terms permit this use.'),
('indian-railways-timetable','Indian Railways Train Time Table','https://www.data.gov.in/catalog/indian-railways-train-time-table','Verify catalog license and source update date before import','1','not-imported','Historical catalog data must not be treated as a current timetable.'),
('amadeus-flight-offers','Amadeus Flight Offers Search','https://developers.amadeus.com/self-service/category/flights/api-doc/flight-offers-search','Credentials and provider terms required','1','credentials-required','Sandbox offers are not live inventory and ticketing is not connected.'),
('redbus-partner','redBus/SeatSeller partner inventory','https://www.redbus.in/','Partner agreement and provider documentation required','1','credentials-required','No scraping; no feed contract or credentials supplied in this project.'),
('railway-provider','Authorized railway availability provider','https://www.indianrail.gov.in/','Provider authorization and API terms required','1','credentials-required','Public passenger enquiry is not an API specification.')
ON DUPLICATE KEY UPDATE source_name=VALUES(source_name),source_url=VALUES(source_url),license_or_access=VALUES(license_or_access),notes=VALUES(notes);
