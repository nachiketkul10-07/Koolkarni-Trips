'use strict';

async function testSearch(dest) {
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const checkout = new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10);
  const url = `http://127.0.0.1:5000/api/v1/hotels?destination=${encodeURIComponent(dest)}&checkIn=${tomorrow}&checkOut=${checkout}&guests=2&rooms=1`;
  try {
    const res = await fetch(url);
    if (!res.ok) {
      console.log(`[FAIL] ${dest}: HTTP ${res.status}`);
      return;
    }
    const data = await res.json();
    console.log(`\n========================================`);
    console.log(`🏨 Destination: ${dest} (Total found: ${data.hotels.length})`);
    console.log(`========================================`);
    data.hotels.slice(0, 5).forEach((h, i) => {
      console.log(`${i + 1}. [${h.propertyType}] ${h.name} (Rating: ${h.rating || 'N/A'} ★, ${h.reviewCount || 0} reviews)`);
      console.log(`   📍 Address: ${h.address}`);
      console.log(`   💰 ₹${h.nightlyRate}/night | Total: ₹${h.totalPrice} for 2 nights`);
      console.log(`   🖼️ Image: ${h.images[0]?.url || 'No image'}`);
    });
  } catch (err) {
    console.error(`Error querying ${dest}:`, err.message);
  }
}

async function main() {
  const testCities = [
    'Mumbai, Maharashtra, India',
    'Pune, Maharashtra, India',
    'Goa, Goa, India',
    'Jaipur, Rajasthan, India',
    'Delhi, Delhi, India',
    'Manali, Himachal Pradesh, India',
    'Kolkata, West Bengal, India',
    'Kochi, Kerala, India',
    'Udaipur, Rajasthan, India',
    'Bengaluru, Karnataka, India'
  ];
  for (const c of testCities) {
    await testSearch(c);
  }
}

main().catch(console.error);
