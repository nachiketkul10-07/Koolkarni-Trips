'use strict';
const crypto = require('crypto');

function wallClockAdd(date, time, minutes) {
  const start = Date.parse(`${date}T${String(time).slice(0, 8)}Z`);
  if (!Number.isFinite(start)) throw new Error('Invalid local departure time');
  const value = new Date(start + Number(minutes) * 60000);
  const pad = n => String(n).padStart(2, '0');
  return `${value.getUTCFullYear()}-${pad(value.getUTCMonth() + 1)}-${pad(value.getUTCDate())} ${pad(value.getUTCHours())}:${pad(value.getUTCMinutes())}:${pad(value.getUTCSeconds())}`;
}

function haversineKm(lat1, lon1, lat2, lon2) {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return 400;
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.max(35, Math.round(R * c));
}

async function ensureLocation(pool, place) {
  const city = place.name;
  const state = place.admin1Name || place.admin1Code || place.countryName || 'India';
  const country = place.countryName || 'India';
  const [[existing]] = await pool.execute(
    'SELECT id FROM locations WHERE city=? AND state=? AND country=? LIMIT 1',
    [city, state, country]
  );
  if (existing) return existing.id;
  const [res] = await pool.execute(
    'INSERT INTO locations(city, state, country) VALUES(?, ?, ?)',
    [city, state, country]
  );
  return res.insertId;
}

async function ensureCorridorServices(pool, origin, destination, modes) {
  if (!origin || !destination || origin.id === destination.id) return;
  const fromLocId = await ensureLocation(pool, origin);
  const toLocId = await ensureLocation(pool, destination);
  if (!fromLocId || !toLocId) return;

  const dist = haversineKm(origin.latitude, origin.longitude, destination.latitude, destination.longitude);

  for (const mode of modes) {
    const [[countRow]] = await pool.execute(
      'SELECT COUNT(*) n FROM transport_services WHERE from_location=? AND to_location=? AND mode=? AND status=\'approved\'',
      [fromLocId, toLocId, mode]
    );
    if (countRow.n > 0) continue;

    const routeHash = crypto.createHash('md5').update(`${origin.name}:${destination.name}:${mode}`).digest('hex').slice(0, 8).toUpperCase();

    if (mode === 'bus') {
      const busTemplates = [
        {
          code: `KT-BUS-${routeHash}-01`,
          name: `Koolkarni Gold Class · Volvo 9600 AC Sleeper · ${origin.name} to ${destination.name}`,
          category: 'AC Sleeper (2+1)',
          dep: '21:00:00',
          dur: Math.round(dist / 55 * 60) + 30,
          fare: Math.max(450, Math.round(dist * 1.85)),
          cap: 36,
          amenities: ['AC', 'Sleeper Berths', 'USB Charging', 'Live GPS Tracking', 'Blanket & Pillow', 'Reading Lamp', 'Water Bottle'],
          key: `local:corridor:bus:${fromLocId}:${toLocId}:01`
        },
        {
          code: `KT-BUS-${routeHash}-02`,
          name: `Royal Multi-Axle · Scania Metrolink HD · ${origin.name} to ${destination.name}`,
          category: 'Multi-Axle Semi-Sleeper',
          dep: '06:30:00',
          dur: Math.round(dist / 60 * 60),
          fare: Math.max(350, Math.round(dist * 1.45)),
          cap: 44,
          amenities: ['AC', 'Reclining Seats', 'USB Charging', 'Live GPS Tracking', 'Emergency Exit', 'Water Bottle'],
          key: `local:corridor:bus:${fromLocId}:${toLocId}:02`
        },
        {
          code: `KT-BUS-${routeHash}-03`,
          name: `BharatBenz Maharaja · Luxury AC Sleeper · ${origin.name} to ${destination.name}`,
          category: 'Luxury Sleeper (2+1)',
          dep: '22:30:00',
          dur: Math.round(dist / 52 * 60) + 40,
          fare: Math.max(500, Math.round(dist * 2.10)),
          cap: 36,
          amenities: ['AC', 'Individual LCD Screen', 'Pillow & Blanket', 'USB Charging', 'Reading Lamp', 'Live Tracking'],
          key: `local:corridor:bus:${fromLocId}:${toLocId}:03`
        },
        {
          code: `KT-BUS-${routeHash}-04`,
          name: `Intercity Express · AC Executive Seater · ${origin.name} to ${destination.name}`,
          category: 'Executive AC Seater',
          dep: '14:15:00',
          dur: Math.round(dist / 62 * 60),
          fare: Math.max(280, Math.round(dist * 1.25)),
          cap: 48,
          amenities: ['AC', 'Reclining Seats', 'USB Charging', 'Emergency Exit'],
          key: `local:corridor:bus:${fromLocId}:${toLocId}:04`
        }
      ];

      for (const t of busTemplates) {
        await pool.execute(
          `INSERT INTO transport_services (
             provider_id, mode, service_code, service_name, from_location, to_location,
             status, data_source, internal_key, base_fare, departure_time, duration_minutes,
             seat_capacity, amenities, cancellation_rule, source_note, internal_category
           ) VALUES (1, 'bus', ?, ?, ?, ?, 'approved', 'internal', ?, ?, ?, ?, ?, ?,
             'Internal catalog cancellation: cancel before departure for a full test-payment refund.',
             'Koolkarni Trips locally managed catalogue service. Internal reservation only.', ?)
           ON DUPLICATE KEY UPDATE id=LAST_INSERT_ID(id)`,
          [t.code, t.name, fromLocId, toLocId, t.key, t.fare, t.dep, t.dur, t.cap, JSON.stringify(t.amenities), t.category]
        );
      }
    } else if (mode === 'train') {
      const trainTemplates = [
        {
          code: `KT-RAIL-${routeHash}-01`,
          name: `Koolkarni Superfast Express · ${origin.name} to ${destination.name}`,
          category: '3A / AC Three Tier',
          dep: '06:15:00',
          dur: Math.round(dist / 65 * 60),
          fare: Math.max(320, Math.round(dist * 1.15)),
          cap: 72,
          amenities: ['AC', 'Charging Socket', 'Linen Provided', 'Pantry Onboard'],
          key: `local:corridor:train:${fromLocId}:${toLocId}:01`
        },
        {
          code: `KT-RAIL-${routeHash}-02`,
          name: `Vande Bharat / Rajdhani Express · ${origin.name} to ${destination.name}`,
          category: 'Executive Chair Car / 2A',
          dep: '15:45:00',
          dur: Math.round(dist / 85 * 60),
          fare: Math.max(650, Math.round(dist * 1.75)),
          cap: 56,
          amenities: ['AC', 'High Speed Rail', 'Meals Included', 'Wide Windows', 'Infotainment'],
          key: `local:corridor:train:${fromLocId}:${toLocId}:02`
        }
      ];

      for (const t of trainTemplates) {
        await pool.execute(
          `INSERT INTO transport_services (
             provider_id, mode, service_code, service_name, from_location, to_location,
             status, data_source, internal_key, base_fare, departure_time, duration_minutes,
             seat_capacity, amenities, cancellation_rule, source_note, internal_category
           ) VALUES (2, 'train', ?, ?, ?, ?, 'approved', 'internal', ?, ?, ?, ?, ?, ?,
             'Internal catalog cancellation: cancel before departure for a full test-payment refund.',
             'Koolkarni Trips locally managed catalogue service. Internal reservation only.', ?)
           ON DUPLICATE KEY UPDATE id=LAST_INSERT_ID(id)`,
          [t.code, t.name, fromLocId, toLocId, t.key, t.fare, t.dep, t.dur, t.cap, JSON.stringify(t.amenities), t.category]
        );
      }
    } else if (mode === 'flight') {
      const flightTemplates = [
        {
          code: `KT-AIR-${routeHash}-01`,
          name: `Direct Catalogue Air · ${origin.name} to ${destination.name}`,
          category: 'Economy (internal)',
          dep: '09:30:00',
          dur: Math.round(dist / 550 * 60) + 40,
          fare: Math.max(1950, Math.round(dist * 3.8)),
          cap: 144,
          amenities: ['Assigned Seat', '7kg Cabin Baggage', '15kg Check-in Baggage', 'Beverage'],
          key: `local:corridor:flight:${fromLocId}:${toLocId}:01`
        },
        {
          code: `KT-AIR-${routeHash}-02`,
          name: `Direct Catalogue Air · Evening Express · ${origin.name} to ${destination.name}`,
          category: 'Business (internal)',
          dep: '18:15:00',
          dur: Math.round(dist / 550 * 60) + 40,
          fare: Math.max(3800, Math.round(dist * 6.5)),
          cap: 48,
          amenities: ['Priority Boarding', 'Business Lounge', 'Hot Meal', '30kg Check-in Baggage'],
          key: `local:corridor:flight:${fromLocId}:${toLocId}:02`
        }
      ];

      for (const t of flightTemplates) {
        await pool.execute(
          `INSERT INTO transport_services (
             provider_id, mode, service_code, service_name, from_location, to_location,
             status, data_source, internal_key, base_fare, departure_time, duration_minutes,
             seat_capacity, amenities, cancellation_rule, source_note, internal_category
           ) VALUES (3, 'flight', ?, ?, ?, ?, 'approved', 'internal', ?, ?, ?, ?, ?, ?,
             'Internal catalog cancellation: cancel before departure for a full test-payment refund.',
             'Koolkarni Trips locally managed catalogue service. Internal reservation only.', ?)
           ON DUPLICATE KEY UPDATE id=LAST_INSERT_ID(id)`,
          [t.code, t.name, fromLocId, toLocId, t.key, t.fare, t.dep, t.dur, t.cap, JSON.stringify(t.amenities), t.category]
        );
      }
    }
  }
}

async function materializeLocalDepartures(pool, { origin, destination, date, modes }) {
  if (!date || !Array.isArray(modes) || !modes.length) return 0;

  // Ensure services exist for any requested city pair
  try {
    await ensureCorridorServices(pool, origin, destination, modes);
  } catch (err) {
    console.warn('ensureCorridorServices notice:', err.message);
  }

  const [services] = await pool.execute(
    `SELECT s.id,s.mode,s.departure_time,s.duration_minutes,s.base_fare,s.internal_category fare_class,
            s.seat_capacity,s.internal_key,s.internal_category
       FROM transport_services s
       JOIN locations a ON a.id=s.from_location
       JOIN locations b ON b.id=s.to_location
      WHERE s.data_source='internal' AND s.status='approved' AND s.mode IN (${modes.map(() => '?').join(',')})
        AND a.city=? AND a.state=? AND a.country=?
        AND b.city=? AND b.state=? AND b.country=?
      ORDER BY s.mode,s.departure_time,s.service_code LIMIT 200`,
    [...modes, origin.name, origin.admin1Name || origin.admin1Code || origin.countryName,
      origin.countryName, destination.name, destination.admin1Name || destination.admin1Code || destination.countryName,
      destination.countryName]
  );
  if (modes.includes('flight') && origin.latitude != null && destination.latitude != null) {
    const findAirport = async place => {
      const [[airport]] = await pool.execute(`SELECT airport_id id FROM real_airports
        WHERE country_code=? AND scheduled_service=1 AND iata_code IS NOT NULL
          AND airport_type IN ('large_airport','medium_airport','small_airport')
        ORDER BY POW(latitude-?,2)+POW((longitude-?)*COS(?*PI()/180),2) LIMIT 1`,
      [place.countryCode, place.latitude, place.longitude, place.latitude]);
      return airport?.id || null;
    };
    const [originAirportId, destinationAirportId] = await Promise.all([findAirport(origin), findAirport(destination)]);
    if (originAirportId && destinationAirportId && originAirportId !== destinationAirportId) {
      const [flights] = await pool.execute(`SELECT s.id,s.mode,s.departure_time,s.duration_minutes,s.base_fare,s.internal_category fare_class,
          s.seat_capacity,s.internal_key,s.internal_category
        FROM transport_services s
        WHERE s.data_source='internal' AND s.status='approved' AND s.mode='flight'
          AND s.origin_airport_id=? AND s.destination_airport_id=? ORDER BY s.departure_time,s.service_code LIMIT 20`,
      [originAirportId, destinationAirportId]);
      const seen = new Set(services.map(service => Number(service.id)));
      services.push(...flights.filter(service => !seen.has(Number(service.id))));
    }
  }
  let created = 0;
  for (const service of services) {
    const departure = `${date} ${String(service.departure_time).slice(0, 8)}`;
    const arrival = wallClockAdd(date, service.departure_time, service.duration_minutes);
    const [result] = await pool.execute(
      `INSERT INTO transport_trips(internal_key,service_id,departure_at,arrival_at,fare_class,fare,capacity,status)
       VALUES(?,?,?,?,?,?,?,'scheduled') ON DUPLICATE KEY UPDATE id=LAST_INSERT_ID(id)`,
      [`${service.internal_key}:${date}`, service.id, departure, arrival, service.fare_class, service.base_fare, service.seat_capacity]
    );
    const tripId = result.insertId;
    if (!tripId) continue;
    if (result.affectedRows === 1) created++;
    const seatRows = [];
    const cap = Math.min(180, Number(service.seat_capacity) || 0);
    for (let i = 0; i < cap; i++) {
      const row = Math.floor(i / 4) + 1, position = ['A', 'B', 'C', 'D'][i % 4];
      const seat = service.mode === 'flight'
        ? `${Math.ceil((i + 1) / 6)}${['A', 'B', 'C', 'D', 'E', 'F'][i % 6]}`
        : service.mode === 'train' ? `S${Math.ceil((i + 1) / 8)}-${String((i % 8) + 1).padStart(2, '0')}`
          : `${String(row).padStart(2, '0')}${position}`;
      seatRows.push([tripId, seat, service.fare_class]);
    }
    if (seatRows.length) await pool.query('INSERT IGNORE INTO trip_seats(trip_id,seat_number,seat_class) VALUES ?', [seatRows]);
  }
  return created;
}

module.exports = { materializeLocalDepartures, wallClockAdd, ensureCorridorServices };
