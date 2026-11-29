ALTER TABLE real_places ADD COLUMN admin2_code VARCHAR(80) NULL;
ALTER TABLE real_places ADD COLUMN timezone_name VARCHAR(80) NULL;
ALTER TABLE real_places ADD INDEX ix_real_place_admin(country_code,admin1_code,admin2_code);
ALTER TABLE real_airports ADD COLUMN icao_code CHAR(4) NULL;
ALTER TABLE real_airports ADD COLUMN linked_geoname_id INT UNSIGNED NULL;
ALTER TABLE real_airports ADD INDEX ix_airport_linked_place(linked_geoname_id);
ALTER TABLE real_airports ADD CONSTRAINT fk_airport_linked_place FOREIGN KEY(linked_geoname_id) REFERENCES real_places(geoname_id) ON DELETE SET NULL;
ALTER TABLE real_places ADD INDEX ix_real_place_name_admin_country(name,admin1_code,country_code);
