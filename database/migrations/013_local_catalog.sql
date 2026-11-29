-- Offline-first internal catalogue. Existing provider/operator rows and bookings remain intact.
ALTER TABLE transport_services
  MODIFY COLUMN data_source ENUM('demo','operator','official','internal') NOT NULL DEFAULT 'demo',
  ADD COLUMN internal_key VARCHAR(120) NULL,
  ADD COLUMN base_fare DECIMAL(10,2) NULL,
  ADD COLUMN departure_time TIME NULL,
  ADD COLUMN duration_minutes SMALLINT UNSIGNED NULL,
  ADD COLUMN seat_capacity SMALLINT UNSIGNED NULL,
  ADD COLUMN amenities JSON NULL,
  ADD COLUMN cancellation_rule VARCHAR(500) NULL,
  ADD COLUMN source_note VARCHAR(500) NULL,
  ADD COLUMN origin_terminal_id BIGINT UNSIGNED NULL,
  ADD COLUMN destination_terminal_id BIGINT UNSIGNED NULL,
  ADD COLUMN origin_airport_id INT UNSIGNED NULL,
  ADD COLUMN destination_airport_id INT UNSIGNED NULL,
  ADD COLUMN internal_category VARCHAR(60) NULL,
  ADD UNIQUE KEY uq_transport_internal_key(internal_key);

ALTER TABLE transport_services
  ADD CONSTRAINT fk_transport_origin_terminal FOREIGN KEY(origin_terminal_id) REFERENCES terminals(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_transport_destination_terminal FOREIGN KEY(destination_terminal_id) REFERENCES terminals(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_transport_origin_airport FOREIGN KEY(origin_airport_id) REFERENCES real_airports(airport_id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_transport_destination_airport FOREIGN KEY(destination_airport_id) REFERENCES real_airports(airport_id) ON DELETE SET NULL;

ALTER TABLE transport_trips
  ADD COLUMN internal_key VARCHAR(140) NULL,
  ADD UNIQUE KEY uq_trip_internal_key(internal_key);

ALTER TABLE hotels
  MODIFY COLUMN data_source ENUM('demo','operator','osm','internal') NOT NULL DEFAULT 'demo',
  ADD COLUMN catalog_key VARCHAR(140) NULL,
  ADD COLUMN property_type VARCHAR(40) NULL,
  ADD COLUMN latitude DECIMAL(10,7) NULL,
  ADD COLUMN longitude DECIMAL(10,7) NULL,
  ADD COLUMN source_note VARCHAR(500) NULL,
  ADD UNIQUE KEY uq_hotel_catalog_key(catalog_key);

ALTER TABLE terminals
  ADD COLUMN source_type ENUM('SOURCED','INTERNAL') NOT NULL DEFAULT 'SOURCED',
  ADD COLUMN source_key VARCHAR(120) NULL,
  ADD UNIQUE KEY uq_terminal_source_key(source_key);

CREATE TABLE IF NOT EXISTS hotel_images (
  image_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  hotel_id BIGINT UNSIGNED NOT NULL,
  relative_path VARCHAR(200) NOT NULL,
  caption VARCHAR(240) NOT NULL,
  image_kind ENUM('PROPERTY_PHOTO','REPRESENTATIVE_LOCAL','PLACEHOLDER') NOT NULL DEFAULT 'REPRESENTATIVE_LOCAL',
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_hotel_image_path(hotel_id,relative_path),
  KEY ix_hotel_image_order(hotel_id,sort_order),
  CONSTRAINT fk_hotel_image_hotel FOREIGN KEY(hotel_id) REFERENCES hotels(id) ON DELETE CASCADE,
  CONSTRAINT ck_hotel_image_relative_path CHECK(LEFT(relative_path,1)<>'/' AND LOCATE('..',relative_path)=0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS local_catalog_runs (
  run_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  catalog_name VARCHAR(60) NOT NULL,
  catalog_version VARCHAR(40) NOT NULL,
  started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at DATETIME NULL,
  status ENUM('running','completed','failed') NOT NULL DEFAULT 'running',
  places_seen INT UNSIGNED NOT NULL DEFAULT 0,
  records_created INT UNSIGNED NOT NULL DEFAULT 0,
  records_updated INT UNSIGNED NOT NULL DEFAULT 0,
  details JSON NULL,
  KEY ix_local_catalog_runs(catalog_name,started_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE INDEX ix_transport_local_search ON transport_services(data_source,mode,status,from_location,to_location);
CREATE INDEX ix_hotels_local_search ON hotels(data_source,status,location_id,property_type);
