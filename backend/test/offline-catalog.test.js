'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {wallClockAdd}=require('../local-inventory');
const {applyHotelFilters,normalizeAmenity}=require('../hotel-filters');
const root=path.join(__dirname,'..','..');

test('local departure generation handles day rollover consistently',()=>{
 assert.equal(wallClockAdd('2026-10-28','22:00:00',240),'2026-10-29 02:00:00');
});

test('the local catalogue uses existing local accommodation image files only',()=>{
 const {localHotelImages}=require('../seed-local-inventory');
 assert.ok(localHotelImages.length>=33);
 for(const relative of localHotelImages){assert.match(relative,/^images\/[A-Za-z0-9._-]+$/);assert.ok(fs.existsSync(path.join(root,relative)),`missing ${relative}`)}
});

test('generated accommodation names distinguish duplicate settlements in the same state',()=>{
 const {propertyName,stays}=require('../seed-local-inventory');
 const places=[{id:12165957,name:'Hnahthial',admin1Name:'Mizoram',countryName:'India',latitude:22.91,longitude:92.76},{id:12523346,name:'Hnahthial',admin1Name:'Mizoram',countryName:'India',latitude:22.96611,longitude:92.92966}];
 for(const stay of stays){const names=places.map(place=>propertyName(place,stay,places));assert.equal(new Set(names).size,2);assert.ok(names.every(name=>name.includes(stay.label)&&name.includes('Mizoram')))}
});

test('hotel amenity filters normalize punctuation in catalog labels',()=>{
 assert.equal(normalizeAmenity('Wi-Fi'),'wifi');
 const properties=[{id:1,amenities:['Wi-Fi','Pool','Air conditioning']},{id:2,amenities:['Wi-Fi','Breakfast']}];
 assert.deepEqual(applyHotelFilters(properties,{amenities:['pool','wifi']}).items.map(x=>x.id),[1]);
});

test('default search and assistant call external providers only behind explicit opt-in',()=>{
 const routes=fs.readFileSync(path.join(root,'backend/routes-realdata.js'),'utf8');
 const hotels=fs.readFileSync(path.join(root,'backend/local-hotel-routes.js'),'utf8');
 const chat=fs.readFileSync(path.join(root,'backend/chat-routes.js'),'utf8');
 assert.match(routes,/ENABLE_EXTERNAL_PROVIDERS==='true'/);
 assert.match(hotels,/if\(externalEnabled\(\)\)/);
 assert.match(chat,/ENABLE_EXTERNAL_AI!=='true'/);
 assert.match(chat,/ENABLE_EXTERNAL_PROVIDERS==='true'\?await searchHotelOffers/);
 assert.doesNotMatch(fs.readFileSync(path.join(root,'hotel-results.js'),'utf8'),/fetch\(['"]\/api\/v1\/hotels\/photos/);
});

test('local bookings have an explicit no-charge development payment flow',()=>{
 const pay=fs.readFileSync(path.join(root,'backend/local-payment-routes.js'),'utf8');
 assert.match(pay,/ENABLE_TEST_PAYMENTS|enabled\(\)/);
 assert.match(pay,/mode:'demo'/);
 assert.match(pay,/chargeTaken:false/);
 assert.match(pay,/internal Koolkarni Trips reservation/);
 assert.match(fs.readFileSync(path.join(root,'booking-view.html'),'utf8'),/Record no-charge test settlement/);
});
