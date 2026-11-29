'use strict';
const base = process.env.APP_URL || 'http://127.0.0.1:5000';
async function get(path) {
  const response = await fetch(`${base}${path}`, { signal: AbortSignal.timeout(15000) });
  const text = await response.text();
  let body;
  try { body = JSON.parse(text); } catch { body = text; }
  return { response, body };
}

async function main() {
  const health = await get('/api/v1/health');
  if (!health.response.ok || health.body.status !== 'ok') {
    throw new Error(`Health check failed (${health.response.status})`);
  }

  const now = new Date();
  const plusDays = n => new Date(now.getTime() + n * 86400000).toISOString().slice(0, 10);
  const travelDate = plusDays(3);

  const q = new URLSearchParams({
    from: 'Pune, Maharashtra, India',
    to: 'Mumbai, Maharashtra, India',
    date: travelDate
  });

  const journeys = {};
  for (const mode of ['bus', 'train', 'flight']) {
    const result = await get(`/api/v1/trips?mode=${mode}&${q}`);
    if (!result.response.ok) throw new Error(`${mode} search failed (${result.response.status})`);
    journeys[mode] = {
      returned: result.body.trips.filter(item => item.mode === mode).length,
      bookable: result.body.trips.filter(item => item.mode === mode && item.bookable).length,
      sourceTypes: [...new Set(result.body.trips.filter(item => item.mode === mode).map(item => item.dataSource))],
      message: result.body.serviceAvailability?.[mode]?.reason || null
    };
  }

  const stayQuery = new URLSearchParams({
    destination: 'Kolkata, West Bengal, India',
    checkIn: plusDays(3),
    checkOut: plusDays(5),
    guests: '2',
    rooms: '1'
  });
  const stay = await get(`/api/v1/hotels?${stayQuery}`);
  if (!stay.response.ok) throw new Error(`Hotel search failed (${stay.response.status})`);

  let imageStatus = null;
  const image = stay.body.hotels?.[0]?.images?.[0]?.url;
  if (image) {
    const imageResponse = await fetch(`${base}${image}`, { signal: AbortSignal.timeout(10000) });
    imageStatus = imageResponse.status;
    if (!imageResponse.ok) throw new Error(`Local image failed (${imageResponse.status}): ${image}`);
  }

  const home = await get('/');
  if (!home.response.ok || !String(home.body).includes('Koolkarni Trips')) {
    throw new Error(`Homepage failed (${home.response.status})`);
  }

  console.log(JSON.stringify({
    base,
    health: health.body.status,
    schemaVersion: health.body.schemaVersion,
    journeys,
    hotelResults: stay.body.hotels?.length || 0,
    hotelSource: stay.body.provider?.name || null,
    firstImage: image || null,
    localImageStatus: imageStatus,
    homeStatus: home.response.status,
    externalProvidersEnabled: false
  }, null, 2));
}

if (require.main === module) {
  main().catch(error => {
    console.error(`Running-app verification failed: ${error.message}`);
    process.exitCode = 1;
  });
}

module.exports = { main };
