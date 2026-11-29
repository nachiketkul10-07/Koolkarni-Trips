'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..','..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');

test('bookable operator transport and stay listings use a shared checkout review',()=>{
 const checkout=read('checkout.html'),logic=read('checkout.js'),journeys=read('journey-results.js'),stays=read('hotel-results.js');
 assert.match(checkout,/bookingForm/);
 assert.match(logic,/\['bus','train','flight'\]/);
 assert.match(logic,/type:'hotel'/);
 assert.match(journeys,/checkout\.html\?/);
 assert.match(stays,/checkout\.html\?/);
 assert.match(checkout,/internal reservation/);
 assert.match(checkout,/stayRoomCount/);
 assert.match(checkout,/stayGuestCount/);
 assert.match(checkout,/stayRoomType/);
});

test('no payment success is fabricated while a gateway is absent',()=>{
 const api=read('backend/routes-extra.js'),local=read('backend/local-payment-routes.js'),payments=['Payment(Bus).html','Payment(Train).html','Payment(Flight).html','Payment(Hotel).html'].map(read).join('\n');
 const handler=local.slice(local.indexOf("app.post('/api/v1/bookings/:id/pay'"),local.indexOf("app.post('/api/v1/bookings/:id/cancel'"));
 assert.match(handler,/ENABLE_TEST_PAYMENTS|enabled\(\)/);assert.match(handler,/mode:'demo'/);assert.match(handler,/chargeTaken:false/);assert.match(handler,/No money was charged/);
 const cancellation=local.slice(local.indexOf("app.post('/api/v1/bookings/:id/cancel'"));
 assert.match(cancellation,/local_test_refund/);assert.match(cancellation,/no refund was attempted/);
 assert.doesNotMatch(api,/app\.post\('\/api\/v1\/bookings\/:[^\n]+\/pay/);
 assert.doesNotMatch(payments,/Confirm demo payment|recorded; booking confirmed/i);
 assert.match(read('ticket.js'),/No money was charged/);
 assert.match(read('ticket.js'),/Reservation record/);
});

test('pending bookings cannot be downloaded as tickets',()=>{
 assert.match(read('ticket.js'),/if\(!confirmed\)\{alert\(/);
 assert.match(read('bookings.html'),/download\.disabled=!canDownload/);
 assert.match(read('booking-view.html'),/download\.disabled=!confirmed/);
});

test('flight result links preserve mode and selected departure through checkout',()=>{
 const results=read('journey-results.js'),checkout=read('checkout.js');
 assert.match(results,/type:trip\.mode,tripId:String\(trip\.id\),passengers:String\(count\.value\)/);
 assert.match(results,/trip\.bookable&&\['operator','internal'\]\.includes\(trip\.dataSource\)/);
 assert.match(checkout,/\['bus','train','flight'\]\.includes\(type\)/);
 assert.match(checkout,/type:trip\.mode,tripId:Number\(trip\.id\),passengers/);
 assert.match(checkout,/async function requireSession\(\)/);
 assert.match(checkout,/if\(!await requireSession\(\)\)return/);
 assert.match(results,/Local catalogue service/);
 assert.match(results,/Lowest local catalogue fare/);
 assert.doesNotMatch(results,/Approved operator departure/);
});
