CREATE TABLE IF NOT EXISTS real_places (
  geoname_id INT UNSIGNED PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  ascii_name VARCHAR(200) NOT NULL,
  country_code CHAR(2) NOT NULL,
  country_name VARCHAR(100) NOT NULL,
  admin1_code VARCHAR(20) NULL,
  admin1_name VARCHAR(120) NULL,
  latitude DECIMAL(10,7) NOT NULL,
  longitude DECIMAL(10,7) NOT NULL,
  population BIGINT UNSIGNED NOT NULL DEFAULT 0,
  feature_code VARCHAR(20) NOT NULL,
  dataset_source VARCHAR(32) NOT NULL,
  INDEX ix_real_place_name(name),
  INDEX ix_real_place_ascii(ascii_name),
  INDEX ix_real_place_country_name(country_code,name),
  INDEX ix_real_place_population(population)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
CREATE TABLE IF NOT EXISTS real_airports (
  airport_id INT UNSIGNED PRIMARY KEY,
  ident VARCHAR(16) NOT NULL,
  iata_code CHAR(3) NULL,
  name VARCHAR(200) NOT NULL,
  municipality VARCHAR(120) NULL,
  country_code CHAR(2) NULL,
  latitude DECIMAL(10,7) NOT NULL,
  longitude DECIMAL(10,7) NOT NULL,
  airport_type VARCHAR(30) NOT NULL,
  scheduled_service BOOLEAN NOT NULL DEFAULT FALSE,
  INDEX ix_airport_iata(iata_code),
  INDEX ix_airport_country(country_code),
  INDEX ix_airport_type(airport_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
ALTER TABLE transport_services ADD COLUMN data_source ENUM('demo','operator','official') NOT NULL DEFAULT 'demo';
ALTER TABLE hotels ADD COLUMN data_source ENUM('demo','operator','osm') NOT NULL DEFAULT 'demo';
