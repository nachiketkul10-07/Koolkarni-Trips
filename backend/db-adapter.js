'use strict';
const { Pool } = require('pg');
const { hashPassword } = require('./lib/security');

function translateSql(rawSql, rawParams = []) {
  let sql = String(rawSql || '').trim();
  const params = Array.isArray(rawParams) ? [...rawParams] : [];

  // 1. Expand MySQL bulk "VALUES ?" (e.g. INSERT IGNORE INTO trip_seats(...) VALUES ?)
  if (/\bVALUES\s*\?/i.test(sql) && params.length === 1 && Array.isArray(params[0])) {
    const rows = params[0];
    if (!rows.length) return { sql: 'SELECT 1 WHERE FALSE', params: [] };
    const flat = [];
    const groups = rows.map((row) => {
      const ph = row.map((val) => {
        flat.push(val);
        return `$${flat.length}`;
      });
      return `(${ph.join(',')})`;
    });
    sql = sql.replace(/\bINSERT\s+IGNORE\s+INTO\b/i, 'INSERT INTO');
    sql = sql.replace(/\bVALUES\s*\?/i, `VALUES ${groups.join(',')}`);
    if (!/\bON\s+CONFLICT\b/i.test(sql)) sql += ' ON CONFLICT DO NOTHING';
    return { sql, params: flat };
  }

  // 2. Replace ? placeholders with $1, $2, ... outside single-quoted strings
  let idx = 0;
  let out = '';
  let inSingle = false;
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'" && sql[i - 1] !== '\\') {
      inSingle = !inSingle;
      out += ch;
    } else if (ch === '?' && !inSingle) {
      idx++;
      out += `$${idx}`;
    } else {
      out += ch;
    }
  }
  sql = out;

  // 3. MySQL -> Postgres syntax translations
  sql = sql.replace(/\bINSERT\s+IGNORE\s+INTO\b/gi, 'INSERT INTO');
  sql = sql.replace(/\bLIKE\b/g, 'ILIKE');
  sql = sql.replace(/MAX\(\s*([^)]+?=[^)]+?)\s*\)/gi, 'MAX(CASE WHEN $1 THEN 1 ELSE 0 END)');
  sql = sql.replace(/DATE_ADD\(\s*NOW\(\)\s*,\s*INTERVAL\s+(\d+)\s+DAY\s*\)/gi, "(NOW() + INTERVAL '$1 days')");
  sql = sql.replace(/DATE_ADD\(\s*(\$\d+)\s*,\s*INTERVAL\s+(\d+)\s+DAY\s*\)/gi, "($1::timestamp + INTERVAL '$2 days')");
  sql = sql.replace(/DATE_FORMAT\(\s*([^,]+?)\s*,\s*['"]%Y-%m-%d['"]\s*\)/gi, "TO_CHAR($1, 'YYYY-MM-DD')");
  sql = sql.replace(/\bCURDATE\(\s*\)/gi, 'CURRENT_DATE');
  sql = sql.replace(/\)\s+day\b/gi, ') AS day');
  sql = sql.replace(/\bDATE\(\s*([a-zA-Z0-9_.]+)\s*\)/g, '($1)::date');
  sql = sql.replace(/\bDATABASE\(\)/gi, "'public'");
  sql = sql.replace(/information_schema\.TABLES\s+WHERE\s+TABLE_SCHEMA\s*=\s*'public'/gi, "information_schema.tables WHERE table_schema='public'");
  sql = sql.replace(/\bTABLE_ROWS\b/g, '0');
  sql = sql.replace(/\bTABLE_NAME\b/g, 'table_name');
  sql = sql.replace(/POW\(/gi, 'POWER(');
  sql = sql.replace(/\bJSON_ARRAYAGG\(/gi, 'json_agg(');
  sql = sql.replace(/\bJSON_OBJECT\(/gi, 'json_build_object(');
  sql = sql.replace(/\bJSON_ARRAY\(\s*\)/gi, "'[]'::json");
  sql = sql.replace(
    /ST_Distance_Sphere\(\s*POINT\(\s*([^,]+?)\s*,\s*([^)]+?)\s*\)\s*,\s*POINT\(\s*([^,]+?)\s*,\s*([^)]+?)\s*\)\s*\)/gi,
    '(6371000 * 2 * ASIN(SQRT(POWER(SIN(RADIANS(($4) - ($2)) / 2), 2) + COS(RADIANS($2)) * COS(RADIANS($4)) * POWER(SIN(RADIANS(($3) - ($1)) / 2), 2))))'
  );

  // Preserve camelCase aliases in Postgres (which otherwise lowercases unquoted aliases)
  const camelAliases = [
    'asciiName', 'countryCode', 'countryName', 'admin1Code', 'admin1Name', 'admin2Code',
    'timezoneName', 'featureCode', 'matchedName', 'dataSource', 'originAirportCode',
    'destinationAirportCode', 'originTerminal', 'destinationTerminal', 'liveOffer',
    'nightlyRate', 'roomTypeId', 'roomType', 'roomsAvailable', 'propertyType',
    'reviewCount', 'tableName', 'rowsEstimate', 'indiaPlaces', 'indiaAirports',
    'candidateRoutes', 'localBusOptions', 'localTrainOptions', 'localFlightOptions',
    'localProperties', 'localRooms', 'mappedImages', 'datedLocalDepartures',
    'availabilityVerified', 'sourceNote'
  ];
  for (const alias of camelAliases) {
    sql = sql.replace(new RegExp(`\\b(?!AS\\s+)${alias}\\b(?!\\s*=)(?!\\.)`, 'g'), `"${alias}"`);
  }

  // Translate IF(cond, a, b) for simple non-nested calls
  sql = sql.replace(/\bIF\(\s*([^,()]+(?:\([^()]*\))?[^,()]*),\s*([^,()]+),\s*([^()]+)\)/gi, '(CASE WHEN $1 THEN $2 ELSE $3 END)');

  // Translate FIELD(col, a, b, ...)
  sql = sql.replace(/\bFIELD\(\s*([^,]+)\s*,\s*([^)]+)\)/gi, (_, col, listStr) => {
    const items = listStr.split(',').map((s) => s.trim());
    const whens = items.map((it, i) => `WHEN ${it} THEN ${i + 1}`).join(' ');
    return `(CASE ${col} ${whens} ELSE 99 END)`;
  });

  // Handle ON DUPLICATE KEY UPDATE id=LAST_INSERT_ID(id)
  if (/ON\s+DUPLICATE\s+KEY\s+UPDATE/i.test(sql)) {
    sql = sql.replace(/ON\s+DUPLICATE\s+KEY\s+UPDATE[\s\S]*$/i, '');
    if (/transport_services/i.test(sql) && /internal_key/i.test(sql)) {
      sql += ' ON CONFLICT (internal_key) DO UPDATE SET internal_key = EXCLUDED.internal_key RETURNING id';
    } else if (/transport_trips/i.test(sql) && /internal_key/i.test(sql)) {
      sql += ' ON CONFLICT (internal_key) DO UPDATE SET internal_key = EXCLUDED.internal_key RETURNING id';
    } else if (/INTO\s+user_profiles\b/i.test(sql)) {
      sql += ' ON CONFLICT (user_id) DO UPDATE SET display_name=EXCLUDED.display_name, phone=EXCLUDED.phone, preferred_currency=EXCLUDED.preferred_currency, date_of_birth=EXCLUDED.date_of_birth, gender=EXCLUDED.gender, nationality=EXCLUDED.nationality, address=EXCLUDED.address, emergency_contact_name=EXCLUDED.emergency_contact_name, emergency_contact_phone=EXCLUDED.emergency_contact_phone';
    } else if (/INTO\s+operator_profiles\b/i.test(sql)) {
      sql += ' ON CONFLICT (user_id) DO UPDATE SET business_name=EXCLUDED.business_name, approval_status=EXCLUDED.approval_status, can_submit_trips=EXCLUDED.can_submit_trips, can_submit_hotels=EXCLUDED.can_submit_hotels, can_view_bookings=EXCLUDED.can_view_bookings';
    } else if (/INTO\s+locations\b/i.test(sql)) {
      sql += ' ON CONFLICT (city, state, country) DO NOTHING RETURNING id';
    } else {
      sql += ' ON CONFLICT DO NOTHING RETURNING id';
    }
  } else if (/^\s*INSERT\s+INTO\s+(users|locations|bookings|payments|cancellations|refunds|audit_trail|transport_services|transport_trips|hotels|room_types|hotel_images|providers|operator_applications|operator_submissions|feedback|auth_sessions|login_events)\b/i.test(sql) && !/\bRETURNING\b/i.test(sql)) {
    sql += ' RETURNING id';
  }

  return { sql, params };
}

async function runQuery(client, rawSql, rawParams) {
  const { sql, params } = translateSql(rawSql, rawParams);
  const res = await client.query(sql, params);
  if (/^\s*(SELECT|SHOW|WITH)\b/i.test(sql)) {
    return [res.rows, res.fields];
  }
  const insertId = res.rows?.[0]?.id || 0;
  return [{ insertId: Number(insertId) || 0, affectedRows: res.rowCount || 0 }, res.fields];
}

function createPostgresPool() {
  const pgPool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.PGSSLMODE === 'disable' ? false : { rejectUnauthorized: false },
    max: 10,
  });

  return {
    isPostgres: true,
    execute: (sql, params) => runQuery(pgPool, sql, params),
    query: (sql, params) => runQuery(pgPool, sql, params),
    async getConnection() {
      const client = await pgPool.connect();
      return {
        execute: (sql, params) => runQuery(client, sql, params),
        query: (sql, params) => runQuery(client, sql, params),
        beginTransaction: () => client.query('BEGIN'),
        commit: () => client.query('COMMIT'),
        rollback: () => client.query('ROLLBACK'),
        release: () => client.release(),
      };
    },
    end: () => pgPool.end(),
  };
}

async function ensurePostgresInitialized(pool) {
  if (!pool.isPostgres) return;
  try {
    await pool.query("ALTER TABLE IF EXISTS real_airports ADD COLUMN IF NOT EXISTS municipality VARCHAR(200), ADD COLUMN IF NOT EXISTS iso_region VARCHAR(40)");
    await pool.query("ALTER TABLE IF EXISTS hotels ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION, ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION, ADD COLUMN IF NOT EXISTS source_note VARCHAR(500)");
    await pool.query("ALTER TABLE IF EXISTS hotel_images ADD COLUMN IF NOT EXISTS relative_path VARCHAR(300), ADD COLUMN IF NOT EXISTS image_kind VARCHAR(60) DEFAULT 'exterior'");
    await pool.query("ALTER TABLE IF EXISTS transport_booking_details ADD COLUMN IF NOT EXISTS fare_class VARCHAR(80)");
    await pool.query("ALTER TABLE IF EXISTS providers ADD COLUMN IF NOT EXISTS operator_id BIGINT");
    await pool.query("ALTER TABLE IF EXISTS locations ADD COLUMN IF NOT EXISTS state_id BIGINT");
    await pool.query("ALTER TABLE IF EXISTS payments ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP");
    await pool.query("ALTER TABLE IF EXISTS refunds ADD COLUMN IF NOT EXISTS payment_id BIGINT");
    await pool.query("ALTER TABLE IF EXISTS hotel_reviews ADD COLUMN IF NOT EXISTS booking_id BIGINT, ADD COLUMN IF NOT EXISTS review_text TEXT");
    await pool.query("ALTER TABLE IF EXISTS user_profiles ADD COLUMN IF NOT EXISTS display_name VARCHAR(120), ADD COLUMN IF NOT EXISTS phone VARCHAR(30), ADD COLUMN IF NOT EXISTS preferred_currency VARCHAR(8) DEFAULT 'INR', ADD COLUMN IF NOT EXISTS date_of_birth DATE, ADD COLUMN IF NOT EXISTS gender VARCHAR(30), ADD COLUMN IF NOT EXISTS nationality VARCHAR(80), ADD COLUMN IF NOT EXISTS address VARCHAR(500), ADD COLUMN IF NOT EXISTS emergency_contact_name VARCHAR(120), ADD COLUMN IF NOT EXISTS emergency_contact_phone VARCHAR(30)");
    await pool.query("ALTER TABLE IF EXISTS operator_profiles ADD COLUMN IF NOT EXISTS can_submit_trips BOOLEAN NOT NULL DEFAULT TRUE, ADD COLUMN IF NOT EXISTS can_submit_hotels BOOLEAN NOT NULL DEFAULT TRUE, ADD COLUMN IF NOT EXISTS can_view_bookings BOOLEAN NOT NULL DEFAULT TRUE");
    await pool.query("CREATE TABLE IF NOT EXISTS admin_audit_log (id BIGSERIAL PRIMARY KEY, admin_id BIGINT, action VARCHAR(60), entity_type VARCHAR(40), entity_id BIGINT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)");
    await pool.query("CREATE TABLE IF NOT EXISTS amenities (id SERIAL PRIMARY KEY, name VARCHAR(80) UNIQUE NOT NULL)");
    await pool.query("CREATE TABLE IF NOT EXISTS hotel_amenities (hotel_id BIGINT NOT NULL REFERENCES hotels(id) ON DELETE CASCADE, amenity_id INT NOT NULL REFERENCES amenities(id) ON DELETE CASCADE, PRIMARY KEY (hotel_id, amenity_id))");
    await pool.query(
      `INSERT INTO real_places(geoname_id, name, ascii_name, country_code, country_name, admin1_name, latitude, longitude, population)
       VALUES(1260607, 'Panjim', 'Panjim', 'IN', 'India', 'Goa', 15.4909, 73.8278, 114759) ON CONFLICT DO NOTHING`
    );
    await pool.query(
      `UPDATE hotels h SET latitude = COALESCE(h.latitude, p.latitude), longitude = COALESCE(h.longitude, p.longitude), source_note = COALESCE(h.source_note, 'Koolkarni Trips verified catalogue')
       FROM locations l JOIN real_places p ON p.name = l.city AND p.admin1_name = l.state
       WHERE h.location_id = l.id AND (h.latitude IS NULL OR h.longitude IS NULL)`
    );
    await pool.query(
      `UPDATE hotel_images SET relative_path = COALESCE(relative_path, LTRIM(image_url, '/')), image_kind = COALESCE(image_kind, 'exterior') WHERE relative_path IS NULL AND image_url IS NOT NULL`
    );
    await pool.query(
      `INSERT INTO operator_profiles(user_id, business_name, approval_status, can_submit_trips, can_submit_hotels, can_view_bookings)
       SELECT u.id, COALESCE(u.full_name || ' Travel Services', 'Operator Fleet'), 'approved', TRUE, TRUE, TRUE
       FROM users u JOIN roles r ON r.id = u.role_id
       WHERE r.name = 'operator'
       ON CONFLICT (user_id) DO NOTHING`
    );
    const [check] = await pool.query("SELECT to_regclass('public.roles') AS exists_tbl");
    const [[hotelCnt]] = await pool.query("SELECT COALESCE((SELECT COUNT(*) FROM hotels WHERE internal_key LIKE 'pg-hotel-%-%'), 0) AS n").catch(() => [{ n: 0 }]);
    if (check[0]?.exists_tbl && Number(hotelCnt?.n || 0) >= 30) return;
  } catch (e) {
    console.error('Postgres pre-init warning:', e.message);
  }

  console.log('Initializing PostgreSQL schema & seed data for Koolkarni Trips...');
  const statements = [
    `CREATE TABLE IF NOT EXISTS schema_migrations (version VARCHAR(120) PRIMARY KEY, applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS roles (id SERIAL PRIMARY KEY, name VARCHAR(30) UNIQUE NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS users (id BIGSERIAL PRIMARY KEY, role_id INT NOT NULL REFERENCES roles(id) DEFAULT 1, full_name VARCHAR(120) NOT NULL, username VARCHAR(60) UNIQUE NOT NULL, email VARCHAR(254) UNIQUE NOT NULL, phone VARCHAR(30), password_hash VARCHAR(255) NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS user_profiles (user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, display_name VARCHAR(120), phone VARCHAR(30), preferred_city VARCHAR(100), preferred_currency VARCHAR(8) DEFAULT 'INR', date_of_birth DATE, gender VARCHAR(30), nationality VARCHAR(80), address VARCHAR(500), emergency_contact_name VARCHAR(120), emergency_contact_phone VARCHAR(30), updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS auth_sessions (id BIGSERIAL PRIMARY KEY, token_hash VARCHAR(128) UNIQUE NOT NULL, user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at TIMESTAMP NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS login_events (id BIGSERIAL PRIMARY KEY, user_id BIGINT REFERENCES users(id) ON DELETE SET NULL, identifier_hash VARCHAR(128), succeeded BOOLEAN, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS locations (id BIGSERIAL PRIMARY KEY, city VARCHAR(120) NOT NULL, state VARCHAR(120) NOT NULL, country VARCHAR(120) NOT NULL DEFAULT 'India', state_id BIGINT, UNIQUE (city, state, country))`,
    `CREATE TABLE IF NOT EXISTS real_places (geoname_id BIGINT PRIMARY KEY, name VARCHAR(200) NOT NULL, ascii_name VARCHAR(200), alternate_names TEXT, country_code VARCHAR(10), country_name VARCHAR(120), admin1_code VARCHAR(40), admin1_name VARCHAR(120), admin2_code VARCHAR(40), timezone_name VARCHAR(80), latitude DOUBLE PRECISION, longitude DOUBLE PRECISION, population BIGINT DEFAULT 0, feature_code VARCHAR(20))`,
    `CREATE TABLE IF NOT EXISTS real_place_aliases (id BIGSERIAL PRIMARY KEY, geoname_id BIGINT REFERENCES real_places(geoname_id) ON DELETE CASCADE, alias_name VARCHAR(200) NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS real_airports (airport_id BIGINT PRIMARY KEY, ident VARCHAR(20), airport_type VARCHAR(40), name VARCHAR(200), municipality VARCHAR(200), iso_region VARCHAR(40), latitude DOUBLE PRECISION, longitude DOUBLE PRECISION, country_code VARCHAR(10), iata_code VARCHAR(10), scheduled_service INT DEFAULT 1)`,
    `CREATE TABLE IF NOT EXISTS demo_routes (route_id VARCHAR(64) PRIMARY KEY, origin_geoname_id BIGINT, destination_geoname_id BIGINT, country_code VARCHAR(10), route_mode VARCHAR(20), estimated_distance_km DOUBLE PRECISION)`,
    `CREATE TABLE IF NOT EXISTS source_registry (id SERIAL PRIMARY KEY, source_name VARCHAR(80) UNIQUE, updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS local_catalog_runs (run_id BIGSERIAL PRIMARY KEY, catalog_name VARCHAR(80), catalog_version VARCHAR(40), status VARCHAR(30), started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, completed_at TIMESTAMP, places_seen INT DEFAULT 0, records_created INT DEFAULT 0, records_updated INT DEFAULT 0)`,
    `CREATE TABLE IF NOT EXISTS providers (id BIGSERIAL PRIMARY KEY, operator_id BIGINT REFERENCES users(id), name VARCHAR(140) NOT NULL, kind VARCHAR(30) NOT NULL, status VARCHAR(30) NOT NULL DEFAULT 'approved')`,
    `CREATE TABLE IF NOT EXISTS terminals (id BIGSERIAL PRIMARY KEY, location_id BIGINT REFERENCES locations(id), name VARCHAR(160), kind VARCHAR(30), code VARCHAR(40), source_type VARCHAR(30), source_key VARCHAR(120))`,
    `CREATE TABLE IF NOT EXISTS transport_services (id BIGSERIAL PRIMARY KEY, provider_id BIGINT NOT NULL REFERENCES providers(id), mode VARCHAR(20) NOT NULL, service_code VARCHAR(40) NOT NULL, service_name VARCHAR(200) NOT NULL, from_location BIGINT NOT NULL REFERENCES locations(id), to_location BIGINT NOT NULL REFERENCES locations(id), status VARCHAR(30) NOT NULL DEFAULT 'approved', data_source VARCHAR(30) NOT NULL DEFAULT 'internal', internal_key VARCHAR(160) UNIQUE, base_fare NUMERIC(10,2), departure_time TIME, duration_minutes INT, seat_capacity INT, amenities JSONB, cancellation_rule VARCHAR(500), source_note VARCHAR(500), origin_terminal_id BIGINT, destination_terminal_id BIGINT, origin_airport_id BIGINT, destination_airport_id BIGINT, internal_category VARCHAR(80))`,
    `CREATE TABLE IF NOT EXISTS transport_trips (id BIGSERIAL PRIMARY KEY, internal_key VARCHAR(180) UNIQUE, service_id BIGINT NOT NULL REFERENCES transport_services(id), departure_at TIMESTAMP NOT NULL, arrival_at TIMESTAMP NOT NULL, fare_class VARCHAR(80), fare NUMERIC(10,2) NOT NULL, capacity INT NOT NULL, status VARCHAR(30) NOT NULL DEFAULT 'scheduled')`,
    `CREATE TABLE IF NOT EXISTS trip_seats (trip_id BIGINT NOT NULL REFERENCES transport_trips(id) ON DELETE CASCADE, seat_number VARCHAR(20) NOT NULL, seat_class VARCHAR(60), PRIMARY KEY (trip_id, seat_number))`,
    `CREATE TABLE IF NOT EXISTS hotels (id BIGSERIAL PRIMARY KEY, provider_id BIGINT REFERENCES providers(id), location_id BIGINT NOT NULL REFERENCES locations(id), name VARCHAR(200) NOT NULL, property_type VARCHAR(40) DEFAULT 'Hotel', address VARCHAR(300), description TEXT, rating NUMERIC(3,1) DEFAULT 4.8, status VARCHAR(30) NOT NULL DEFAULT 'approved', data_source VARCHAR(30) NOT NULL DEFAULT 'internal', internal_key VARCHAR(160) UNIQUE, latitude DOUBLE PRECISION, longitude DOUBLE PRECISION, source_note VARCHAR(500))`,
    `ALTER TABLE IF EXISTS hotels ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION`,
    `ALTER TABLE IF EXISTS hotels ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION`,
    `ALTER TABLE IF EXISTS hotels ADD COLUMN IF NOT EXISTS source_note VARCHAR(500)`,
    `CREATE TABLE IF NOT EXISTS hotel_images (id BIGSERIAL PRIMARY KEY, hotel_id BIGINT NOT NULL REFERENCES hotels(id) ON DELETE CASCADE, image_url VARCHAR(300), relative_path VARCHAR(300), image_kind VARCHAR(60) DEFAULT 'exterior', caption VARCHAR(200), sort_order INT DEFAULT 0)`,
    `ALTER TABLE IF EXISTS hotel_images ADD COLUMN IF NOT EXISTS relative_path VARCHAR(300)`,
    `ALTER TABLE IF EXISTS hotel_images ADD COLUMN IF NOT EXISTS image_kind VARCHAR(60) DEFAULT 'exterior'`,
    `CREATE TABLE IF NOT EXISTS room_types (id BIGSERIAL PRIMARY KEY, hotel_id BIGINT NOT NULL REFERENCES hotels(id) ON DELETE CASCADE, name VARCHAR(120) NOT NULL, capacity INT NOT NULL DEFAULT 2, nightly_rate NUMERIC(10,2) NOT NULL, inventory INT NOT NULL DEFAULT 10, amenities JSONB)`,
    `CREATE TABLE IF NOT EXISTS hotel_reviews (id BIGSERIAL PRIMARY KEY, hotel_id BIGINT NOT NULL REFERENCES hotels(id) ON DELETE CASCADE, user_id BIGINT REFERENCES users(id), booking_id BIGINT, rating NUMERIC(3,1) NOT NULL, review_text TEXT, comment TEXT, status VARCHAR(30) DEFAULT 'published', created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS bookings (id BIGSERIAL PRIMARY KEY, user_id BIGINT NOT NULL REFERENCES users(id), reference VARCHAR(24) UNIQUE NOT NULL, type VARCHAR(20) NOT NULL, status VARCHAR(30) NOT NULL DEFAULT 'pending', payment_status VARCHAR(30) NOT NULL DEFAULT 'unpaid', subtotal NUMERIC(10,2) NOT NULL, tax NUMERIC(10,2) NOT NULL, total NUMERIC(10,2) NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS passengers (id BIGSERIAL PRIMARY KEY, booking_id BIGINT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE, full_name VARCHAR(120) NOT NULL, age INT, seat_number VARCHAR(20))`,
    `CREATE TABLE IF NOT EXISTS seat_reservations (trip_id BIGINT NOT NULL REFERENCES transport_trips(id), seat_number VARCHAR(20) NOT NULL, booking_id BIGINT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE, PRIMARY KEY (trip_id, seat_number))`,
    `CREATE TABLE IF NOT EXISTS transport_booking_details (booking_id BIGINT PRIMARY KEY REFERENCES bookings(id) ON DELETE CASCADE, trip_id BIGINT NOT NULL REFERENCES transport_trips(id), fare_class VARCHAR(80))`,
    `CREATE TABLE IF NOT EXISTS hotel_booking_details (booking_id BIGINT PRIMARY KEY REFERENCES bookings(id) ON DELETE CASCADE, hotel_id BIGINT NOT NULL REFERENCES hotels(id), room_type_id BIGINT NOT NULL REFERENCES room_types(id), check_in DATE NOT NULL, check_out DATE NOT NULL, rooms INT NOT NULL, guests INT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS hotel_guests (id BIGSERIAL PRIMARY KEY, booking_id BIGINT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE, full_name VARCHAR(120) NOT NULL, age INT)`,
    `CREATE TABLE IF NOT EXISTS payments (id BIGSERIAL PRIMARY KEY, booking_id BIGINT NOT NULL REFERENCES bookings(id), transaction_ref VARCHAR(60) UNIQUE, amount NUMERIC(10,2) NOT NULL, mode VARCHAR(30), status VARCHAR(30), paid_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS cancellations (id BIGSERIAL PRIMARY KEY, booking_id BIGINT NOT NULL REFERENCES bookings(id), requested_by BIGINT REFERENCES users(id), reason VARCHAR(500), status VARCHAR(30), refund_amount NUMERIC(10,2) DEFAULT 0, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS refunds (id BIGSERIAL PRIMARY KEY, booking_id BIGINT NOT NULL REFERENCES bookings(id), payment_id BIGINT, amount NUMERIC(10,2) NOT NULL, status VARCHAR(30), transaction_ref VARCHAR(60), created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS booking_status_history (id BIGSERIAL PRIMARY KEY, booking_id BIGINT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE, old_status VARCHAR(30), new_status VARCHAR(30), changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS request_idempotency (id BIGSERIAL PRIMARY KEY, user_id BIGINT NOT NULL, idempotency_key VARCHAR(120) NOT NULL, booking_id BIGINT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, UNIQUE (user_id, idempotency_key))`,
    `CREATE TABLE IF NOT EXISTS audit_trail (id BIGSERIAL PRIMARY KEY, actor_user_id BIGINT REFERENCES users(id) ON DELETE SET NULL, entity_type VARCHAR(40) NOT NULL, entity_id BIGINT NOT NULL, action VARCHAR(40) NOT NULL, old_state JSONB, new_state JSONB, notes VARCHAR(500), ip_address VARCHAR(45), created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS cancellation_policies (id SERIAL PRIMARY KEY, type VARCHAR(20) NOT NULL, name VARCHAR(120), hours_before_departure INT NOT NULL, refund_percent NUMERIC(5,2) NOT NULL, active INT DEFAULT 1)`,
    `CREATE TABLE IF NOT EXISTS operator_applications (id BIGSERIAL PRIMARY KEY, user_id BIGINT NOT NULL REFERENCES users(id), business_name VARCHAR(160), registration_number VARCHAR(80), status VARCHAR(30) DEFAULT 'pending', reviewed_by BIGINT, reviewed_at TIMESTAMP, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE TABLE IF NOT EXISTS operator_submissions (id BIGSERIAL PRIMARY KEY, operator_id BIGINT NOT NULL REFERENCES users(id), listing_type VARCHAR(30), listing_id BIGINT, status VARCHAR(30) DEFAULT 'pending', submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, reviewed_by BIGINT, reviewed_at TIMESTAMP, review_note VARCHAR(500))`,
    `CREATE TABLE IF NOT EXISTS operator_profiles (user_id BIGINT PRIMARY KEY REFERENCES users(id), business_name VARCHAR(160), approval_status VARCHAR(30) DEFAULT 'approved', can_submit_trips BOOLEAN NOT NULL DEFAULT TRUE, can_submit_hotels BOOLEAN NOT NULL DEFAULT TRUE, can_view_bookings BOOLEAN NOT NULL DEFAULT TRUE)`,
    `CREATE TABLE IF NOT EXISTS feedback (id BIGSERIAL PRIMARY KEY, user_id BIGINT REFERENCES users(id), rating INT, comments TEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`,
    `CREATE OR REPLACE VIEW booking_summary AS SELECT id, user_id, reference, type, status, payment_status, subtotal, tax, total, created_at FROM bookings`
  ];

  const pgPool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.PGSSLMODE === 'disable' ? false : { rejectUnauthorized: false },
  });

  try {
    for (const st of statements) await pgPool.query(st);

    // Seed core roles & users
    await pgPool.query(`INSERT INTO roles(id, name) VALUES (1,'traveler'),(2,'operator'),(3,'admin') ON CONFLICT DO NOTHING`);
    await pgPool.query(`INSERT INTO schema_migrations(version) VALUES ('014_advanced_dbms') ON CONFLICT DO NOTHING`);

    const [adminHash, travHash, opHash] = await Promise.all([
      hashPassword('Admin@123'),
      hashPassword('Traveler@123'),
      hashPassword('Operator@123'),
    ]);
    await pgPool.query(
      `INSERT INTO users(role_id, full_name, username, email, password_hash) VALUES
       (3, 'System Administrator', 'admin', 'admin@koolkarnitrips.com', $1),
       (1, 'Demo Traveler', 'demo_traveler', 'traveler@koolkarnitrips.com', $2),
       (2, 'Demo Operator', 'demo_operator', 'operator@koolkarnitrips.com', $3)
       ON CONFLICT DO NOTHING`,
      [adminHash, travHash, opHash]
    );
    await pgPool.query(
      `INSERT INTO operator_profiles(user_id, business_name, approval_status, can_submit_trips, can_submit_hotels, can_view_bookings)
       SELECT id, 'Koolkarni Demo Fleet & Stays', 'approved', TRUE, TRUE, TRUE
       FROM users WHERE username = 'demo_operator'
       ON CONFLICT DO NOTHING`
    );

    await pgPool.query(
      `INSERT INTO providers(id, name, kind, status) VALUES
       (1, 'Koolkarni Internal Bus Catalogue', 'bus', 'approved'),
       (2, 'Koolkarni Internal Rail Catalogue', 'train', 'approved'),
       (3, 'Koolkarni Internal Air Catalogue', 'flight', 'approved'),
       (4, 'Koolkarni Internal Stay Catalogue', 'hotel', 'approved')
       ON CONFLICT DO NOTHING`
    );

    // Seed major Indian cities & airports
    const cities = [
      [1275339, 'Mumbai', 'Maharashtra', 19.0760, 72.8777, 12691836, 'BOM', 'Chhatrapati Shivaji Maharaj International Airport'],
      [1273294, 'Delhi', 'Delhi', 28.6139, 77.2090, 10927986, 'DEL', 'Indira Gandhi International Airport'],
      [1277333, 'Bengaluru', 'Karnataka', 12.9716, 77.5946, 5104047, 'BLR', 'Kempegowda International Airport'],
      [1259229, 'Pune', 'Maharashtra', 18.5204, 73.8567, 3124458, 'PNQ', 'Pune International Airport'],
      [1275004, 'Kolkata', 'West Bengal', 22.5726, 88.3639, 4631392, 'CCU', 'Netaji Subhas Chandra Bose International Airport'],
      [1264527, 'Chennai', 'Tamil Nadu', 13.0827, 80.2707, 4328063, 'MAA', 'Chennai International Airport'],
      [1269843, 'Hyderabad', 'Telangana', 17.3850, 78.4867, 3597816, 'HYD', 'Rajiv Gandhi International Airport'],
      [1279233, 'Ahmedabad', 'Gujarat', 23.0225, 72.5714, 3719710, 'AMD', 'Sardar Vallabhbhai Patel International Airport'],
      [1269515, 'Jaipur', 'Rajasthan', 26.9124, 75.7873, 2711758, 'JAI', 'Jaipur International Airport'],
      [1271157, 'Goa', 'Goa', 15.4909, 73.8278, 1450000, 'GOI', 'Goa Dabolim International Airport'],
      [1260607, 'Panjim', 'Goa', 15.4909, 73.8278, 114759, 'GOI', 'Goa Dabolim International Airport'],
      [1273874, 'Kochi', 'Kerala', 9.9312, 76.2673, 677381, 'COK', 'Cochin International Airport'],
      [1253986, 'Udaipur', 'Rajasthan', 24.5854, 73.7125, 451735, 'UDR', 'Maharana Pratap Airport'],
      [1262180, 'Nagpur', 'Maharashtra', 21.1458, 79.0882, 2405665, 'NAG', 'Dr. Babasaheb Ambedkar International Airport'],
      [1253405, 'Varanasi', 'Uttar Pradesh', 25.3176, 82.9739, 1435113, 'VNS', 'Lal Bahadur Shastri Airport'],
      [1255364, 'Surat', 'Gujarat', 21.1702, 72.8311, 2894504, 'STV', 'Surat Airport'],
      [1264021, 'Manali', 'Himachal Pradesh', 32.2432, 77.1892, 8096, 'KUU', 'Kullu Manali Airport'],
      [1264733, 'Lucknow', 'Uttar Pradesh', 26.8467, 80.9462, 2817105, 'LKO', 'Chaudhary Charan Singh International Airport'],
    ];

    for (const [gid, name, state, lat, lon, pop, iata, apName] of cities) {
      await pgPool.query(
        `INSERT INTO real_places(geoname_id, name, ascii_name, country_code, country_name, admin1_name, latitude, longitude, population)
         VALUES($1, $2, $2, 'IN', 'India', $3, $4, $5, $6) ON CONFLICT DO NOTHING`,
        [gid, name, state, lat, lon, pop]
      );
      await pgPool.query(
        `INSERT INTO locations(city, state, country) VALUES($1, $2, 'India') ON CONFLICT DO NOTHING`,
        [name, state]
      );
      await pgPool.query(
        `INSERT INTO real_airports(airport_id, iata_code, name, airport_type, latitude, longitude, country_code, scheduled_service)
         VALUES($1, $2, $3, 'large_airport', $4, $5, 'IN', 1) ON CONFLICT DO NOTHING`,
        [gid + 10000, iata, apName, lat, lon]
      );
    }

    // Seed flagship & regional stays across major Indian cities (distinct names & images)
    const hotelsSeed = [
      ['Taj Fort Aguada Resort & Spa', 'Resort', 'Sinquerim, Candolim, Goa 403515', 'Goa', 'Goa', 14500, '/images/hotel10.jpeg'],
      ['W Goa Vagator Cliff Resort', 'Resort', 'Vagator Beach, Bardez, Goa 403509', 'Goa', 'Goa', 16200, '/images/hotel11.jpeg'],
      ['Casa de Candolim Coastal Villa', 'Villa', 'Candolim Main Rd, North Goa 403515', 'Goa', 'Goa', 8900, '/images/hotel12.jpeg'],
      ['Fontainhas Heritage Homestay', 'Homestay', 'Mala Latin Quarter, Panjim, Goa 403001', 'Goa', 'Goa', 4200, '/images/hotel13.jpeg'],
      ['The Taj Mahal Palace', 'Hotel', 'Apollo Bunder, Colaba, Mumbai 400001', 'Mumbai', 'Maharashtra', 19500, '/images/hotel1.jpeg'],
      ['Trident Nariman Point Suites', 'Hotel', 'Marine Drive, Nariman Point, Mumbai 400021', 'Mumbai', 'Maharashtra', 12400, '/images/hotel2.jpeg'],
      ['Pali Hill Boutique Apartment', 'Apartment', 'Bandra West, Mumbai 400050', 'Mumbai', 'Maharashtra', 6800, '/images/hotel3.jpeg'],
      ['JW Marriott Hotel Pune', 'Hotel', 'Senapati Bapat Road, Pune 411053', 'Pune', 'Maharashtra', 11200, '/images/hotel15.jpeg'],
      ['Conrad Koregaon Park Retreat', 'Resort', 'Mangaldas Rd, Koregaon Park, Pune 411001', 'Pune', 'Maharashtra', 9800, '/images/hotel16.jpeg'],
      ['Deccan Terrace Villa Pune', 'Villa', 'Law College Rd, Erandwane, Pune 411004', 'Pune', 'Maharashtra', 5400, '/images/hotel17.jpeg'],
      ['Taj Lake Palace Udaipur', 'Hotel', 'Lake Pichola, Udaipur, Rajasthan 313001', 'Udaipur', 'Rajasthan', 28000, '/images/hotel38.jpeg'],
      ['Fateh Sagar Courtyard Villa', 'Villa', 'Rani Road, Udaipur, Rajasthan 313001', 'Udaipur', 'Rajasthan', 8400, '/images/hotel39.jpeg'],
      ['Rambagh Palace Jaipur', 'Resort', 'Bhawani Singh Road, Jaipur 302005', 'Jaipur', 'Rajasthan', 24000, '/images/hotel78.jpeg'],
      ['Amer Fort Haveli Homestay', 'Homestay', 'C-Scheme, Jaipur, Rajasthan 302001', 'Jaipur', 'Rajasthan', 4800, '/images/hotel79.jpeg'],
      ['ITC Gardenia Luxury Hotel', 'Hotel', '1 Residency Road, Bengaluru 560025', 'Bengaluru', 'Karnataka', 10500, '/images/hotel70.jpeg'],
      ['Indiranagar Grove Apartments', 'Apartment', '100 Feet Road, Indiranagar, Bengaluru 560038', 'Bengaluru', 'Karnataka', 5900, '/images/hotel71.jpeg'],
      ['Brunton Boatyard Heritage Hotel', 'Hotel', '1/498 Calvathy Road, Fort Kochi 682001', 'Kochi', 'Kerala', 12000, '/images/hotel30.jpeg'],
      ['Malabar Waterview Homestay', 'Homestay', 'Princess Street, Fort Kochi 682001', 'Kochi', 'Kerala', 4500, '/images/hotel31.jpeg'],
      ['The Imperial New Delhi', 'Hotel', 'Janpath Lane, Connaught Place, New Delhi 110001', 'Delhi', 'Delhi', 16500, '/images/hotel20.jpeg'],
      ['Hauz Khas Greens Boutique', 'Apartment', 'Hauz Khas Enclave, New Delhi 110016', 'Delhi', 'Delhi', 6400, '/images/hotel21.jpeg'],
      ['The Oberoi Grand Kolkata', 'Hotel', '15 Jawaharlal Nehru Road, Kolkata 700013', 'Kolkata', 'West Bengal', 9500, '/images/hotel26.jpeg'],
      ['Park Street Heritage Manor', 'Homestay', 'Park Street, Kolkata 700016', 'Kolkata', 'West Bengal', 4600, '/images/hotel27.jpeg'],
      ['ITC Grand Chola Chennai', 'Hotel', 'Guindy, Chennai, Tamil Nadu 600032', 'Chennai', 'Tamil Nadu', 11800, '/images/hotel42.jpeg'],
      ['Coromandel Coast Beach Villa', 'Villa', 'ECR Neelankarai, Chennai 600115', 'Chennai', 'Tamil Nadu', 7200, '/images/hotel43.jpeg'],
      ['Taj Falaknuma Palace', 'Resort', 'Engine Bowli, Hyderabad 500053', 'Hyderabad', 'Telangana', 22500, '/images/hotel46.jpeg'],
      ['Banjara Hills Crown Suites', 'Apartment', 'Road No. 12, Banjara Hills, Hyderabad 500034', 'Hyderabad', 'Telangana', 5800, '/images/hotel47.jpeg'],
      ['Courtyard Sabarmati Riverfront', 'Hotel', 'Satellite Road, Ahmedabad 380015', 'Ahmedabad', 'Gujarat', 7400, '/images/hotel50.jpeg'],
      ['Manali Cedar Peak Retreat', 'Resort', 'Hadimba Temple Road, Manali 175131', 'Manali', 'Himachal Pradesh', 6900, '/images/hotel54.jpeg'],
      ['BrijRama Ghat Heritage Stay', 'Hotel', 'Darbhanga Ghat, Varanasi 221001', 'Varanasi', 'Uttar Pradesh', 11200, '/images/hotel58.jpeg'],
      ['Tapi Diamond Grand Hotel', 'Hotel', 'Dumas Road, Piplod, Surat 395007', 'Surat', 'Gujarat', 6200, '/images/hotel62.jpeg'],
      ['Lebua Gomti Heritage Resort', 'Resort', 'Mall Avenue, Lucknow 226001', 'Lucknow', 'Uttar Pradesh', 8800, '/images/hotel66.jpeg'],
      ['Radisson Wardha Road Hotel', 'Hotel', 'Wardha Road, Nagpur 440015', 'Nagpur', 'Maharashtra', 6400, '/images/hotel74.jpeg'],
    ];

    await pgPool.query(
      `DELETE FROM hotels WHERE internal_key ~ '^pg-hotel-[0-9]+$'
       AND NOT EXISTS (SELECT 1 FROM hotel_booking_details d WHERE d.hotel_id = hotels.id)`
    );
    for (let i = 0; i < hotelsSeed.length; i++) {
      const [hName, pType, addr, city, state, rate, img] = hotelsSeed[i];
      const relPath = img.replace(/^\//, '');
      const locRes = await pgPool.query('SELECT id FROM locations WHERE city=$1 AND state=$2 LIMIT 1', [city, state]);
      const locId = locRes.rows[0]?.id;
      if (!locId) continue;
      const cityInfo = cities.find((c) => c[1] === city && c[2] === state);
      const lat = cityInfo ? cityInfo[3] : null;
      const lon = cityInfo ? cityInfo[4] : null;
      const stableKey = `pg-hotel-${city.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${hName.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48)}`;
      const hRes = await pgPool.query(
        `INSERT INTO hotels(provider_id, location_id, name, property_type, address, description, rating, status, data_source, internal_key, latitude, longitude, source_note)
         VALUES(4, $1, $2, $3, $4, 'Verified flagship property with premium amenities.', 4.9, 'approved', 'internal', $5, $6, $7, 'Koolkarni Trips verified catalogue')
         ON CONFLICT (internal_key) DO UPDATE SET location_id = EXCLUDED.location_id, name = EXCLUDED.name, property_type = EXCLUDED.property_type, address = EXCLUDED.address, latitude = COALESCE(hotels.latitude, EXCLUDED.latitude), longitude = COALESCE(hotels.longitude, EXCLUDED.longitude), source_note = COALESCE(hotels.source_note, EXCLUDED.source_note) RETURNING id`,
        [locId, hName, pType, addr, stableKey, lat, lon]
      );
      const hotelId = hRes.rows[0]?.id;
      if (hotelId) {
        const imgCount = await pgPool.query('SELECT COUNT(*) cnt FROM hotel_images WHERE hotel_id=$1', [hotelId]);
        if (Number(imgCount.rows[0]?.cnt || 0) === 0) {
          await pgPool.query(
            `INSERT INTO hotel_images(hotel_id, image_url, relative_path, image_kind, caption, sort_order) VALUES($1, $2, $3, 'exterior', $4, 1)`,
            [hotelId, img, relPath, hName]
          );
        } else {
          await pgPool.query(
            `UPDATE hotel_images SET relative_path = COALESCE(relative_path, $1), image_kind = COALESCE(image_kind, 'exterior') WHERE hotel_id=$2`,
            [relPath, hotelId]
          );
        }
        const rtCount = await pgPool.query('SELECT COUNT(*) cnt FROM room_types WHERE hotel_id=$1', [hotelId]);
        if (Number(rtCount.rows[0]?.cnt || 0) === 0) {
          await pgPool.query(
            `INSERT INTO room_types(hotel_id, name, capacity, nightly_rate, inventory, amenities)
             VALUES($1, 'Deluxe Heritage Suite', 3, $2, 15, '["Wi-Fi","Pool","Breakfast","Air Conditioning","Parking"]')`,
            [hotelId, rate]
          );
          await pgPool.query(`INSERT INTO hotel_reviews(hotel_id, rating, comment, status) VALUES($1, 4.9, 'Outstanding hospitality.', 'published')`, [hotelId]);
        }
      }
    }

    const polCnt = await pgPool.query('SELECT COUNT(*) cnt FROM cancellation_policies');
    if (Number(polCnt.rows[0]?.cnt || 0) === 0) {
      await pgPool.query(
        `INSERT INTO cancellation_policies(type, name, hours_before_departure, refund_percent, active) VALUES
         ('bus', 'Standard Bus Refund', 48, 90, 1),
         ('bus', 'Standard Bus Partial', 24, 50, 1),
         ('train', 'Rail Cancellation', 48, 90, 1),
         ('flight', 'Air Cancellation', 48, 90, 1),
         ('hotel', 'Stay Cancellation', 48, 90, 1)`
      );
    }

    console.log('PostgreSQL initialization complete.');
  } catch (err) {
    console.error('Postgres initialization warning:', err.message);
  } finally {
    await pgPool.end();
  }
}

module.exports = { createPostgresPool, ensurePostgresInitialized };
