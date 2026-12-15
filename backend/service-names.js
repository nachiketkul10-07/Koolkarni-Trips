'use strict';

const BUS_BRANDS = [
  'Sahyadri Royal Volvo 9600',
  'Deccan Horizon Cruiser',
  'Konkan Pearl Sleeper',
  'Western Ghats Starliner',
  'Indrayani Executive Coach',
  'Narmada Regal Line',
  'Vindhya Express Sleeper',
  'Malabar Silk Coach',
  'Maratha Sovereign B11R',
  'Satpura Grand Scania',
  'Kaveri Meridian XL',
  'Rajputana Palace Coach',
  'Aravalli Vista Cruiser',
  'Ganga Heritage Liner',
  'Nilgiri SkyDeck',
  'Godavari Sleeper Club',
  'Krishna Platinum Coach',
  'Tapti Twilight Cruiser',
  'Chambal Sprinter AC',
  'Brahmaputra Crown',
  'Koyna Elite Coach',
  'Panchgani Crestline',
  'Malwa Express Volvo',
  'Mandovi Coastal Sleeper',
];

const TRAIN_BRANDS = [
  'Deccan Queen Express',
  'Vande Bharat Executive',
  'Shatabdi Superfast',
  'Duronto Overnight AC',
  'Tejas Vista Express',
  'Rajdhani Premier',
  'Konkan Kanya Express',
  'Garib Rath AC Special',
  'Pragati Chair Car',
  'Jan Shatabdi Express',
  'Humsafar Three-Tier',
  'Yuva Heritage Express',
  'Uday Double-Decker',
  'Gomti Intercity SF',
  'Koyna Morning Mail',
  'Mandovi Coastal Rail',
  'Nizamuddin Cruiser',
  'Golden Chariot Rail',
];

const FLIGHT_BRANDS = [
  'SkyVista Airlines',
  'Deccan Jet Express',
  'IndusWings Air',
  'Horizon India Shuttle',
  'Surya Executive Air',
  'Nilgiri Cloudhopper',
  'Bharati AirLink',
  'Monsoon Express Jet',
  'Vayu Crest Airways',
  'Kaveri Blue Jet',
  'Saffron Wing Shuttle',
  'Ganga SkyConnect',
  'Narmada AeroJet',
  'Coastal India Air',
  'Lotus Crown Airways',
  'Maratha Regional Air',
  'Rajputana Wings',
  'Himalaya Vista Air',
];

const EDITIONS = [
  'Gold Edition',
  'Club Class',
  'Express Line',
  'Comfort Wing',
  'Select Series',
  'Prime Fleet',
  'Metro Link',
  'Superfast',
  'Deluxe Line',
  'Signature',
  'Executive',
  'Highway Star',
];

function hashSeed(str) {
  let h = 2166136261;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

/**
 * Deterministic unique service name formatter.
 * Safe across /api/v1/trips, /api/v1/trips/:id, and /api/v1/bookings/:id
 * because it relies strictly on stable service_id / mode / route / fare_class fields.
 */
function formatUniqueServiceName(row) {
  if (!row) return 'Travel Service';
  const rawName = String(row.service_name || '').trim();
  // Preserve custom operator-authored names cleanly
  if (row.dataSource === 'operator' || row.data_source === 'operator') {
    return rawName || `Operator ${String(row.mode || 'trip').toUpperCase()} #${row.service_id || row.id}`;
  }

  const mode = String(row.mode || 'bus').toLowerCase();
  const pool = mode === 'train' ? TRAIN_BRANDS : mode === 'flight' ? FLIGHT_BRANDS : BUS_BRANDS;
  const sid = Math.abs(Number(row.service_id || row.id || 0));
  const codeHash = hashSeed(`${row.service_code || ''}:${row.fare_class || ''}`);
  const brand = pool[(sid + codeHash) % pool.length];
  const edition = EDITIONS[(Math.floor(sid / pool.length) + codeHash) % EDITIONS.length];
  const tier = String(row.internal_category || row.fare_class || (mode === 'bus' ? 'AC Coach' : mode === 'train' ? '3A AC' : 'Economy'))
    .replace(/\s*\(internal\)\s*/i, '')
    .trim();

  const src = String(row.source || '').trim();
  const dst = String(row.destination || '').trim();
  const route = src && dst ? `${src} → ${dst}` : '';

  return [ `${brand} (${edition})`, tier, route ].filter(Boolean).join(' · ');
}

module.exports = { formatUniqueServiceName };
