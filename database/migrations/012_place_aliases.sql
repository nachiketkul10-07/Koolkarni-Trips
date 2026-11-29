CREATE TABLE IF NOT EXISTS real_place_aliases (
  geoname_id INT UNSIGNED NOT NULL,
  alias_name VARCHAR(200) NOT NULL,
  country_code CHAR(2) NOT NULL,
  admin1_code VARCHAR(20) NULL,
  dataset_source VARCHAR(32) NOT NULL,
  imported_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(geoname_id,alias_name),
  KEY ix_place_alias_name(alias_name,country_code),
  KEY ix_place_alias_country_admin(country_code,admin1_code,alias_name),
  CONSTRAINT fk_place_alias_geoname FOREIGN KEY(geoname_id) REFERENCES real_places(geoname_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
