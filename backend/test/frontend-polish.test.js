'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..','..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');

test('hotel checkout supports editable dates, room type, room count and guest count',()=>{
 const html=read('checkout.html'),js=read('checkout.js');
 for(const id of ['stayCheckIn','stayCheckOut','stayRoomCount','stayGuestCount','stayRoomType'])assert.match(html,new RegExp(`id="${id}"`));
 assert.match(js,/refreshHotel\(false\)/);
 assert.match(js,/roomTypeId:Number\(offer\.roomTypeId\)/);
 assert.match(js,/hotelRefresh/);
});

test('the local accommodation route searches internal inventory and enforces date overlap availability',()=>{
 const route=read('backend/local-hotel-routes.js');
 assert.match(route,/h\.data_source IN \('internal','operator'\)/);
 assert.match(route,/hd\.check_in<\?/);
 assert.match(route,/hd\.check_out>\?/);
 assert.match(route,/rt\.inventory-COALESCE\(used\.booked,0\)>=\?/);
});

test('hotel results distinguish local date checks from provider verification',()=>{
 const results=read('hotel-results.js');
 assert.match(results,/providerVerified=hotels\.filter\(x=>x\.availabilityVerified&&!\['internal','operator'\]\.includes\(x\.dataSource\)\)/);
 assert.match(results,/Local Koolkarni Trips room inventory was checked for these dates/);
 assert.match(results,/else if\(hotel\.availabilityVerified\)card\.append/);
});

test('theme control and accessible reduced-motion styling are available globally',()=>{
 const nav=read('nav.js'),css=read('brand.css');
 assert.match(nav,/kt-theme-toggle/);
 assert.match(nav,/localStorage\.setItem\('kt_theme'/);
 assert.match(css,/html\[data-theme="dark"\]/);
 assert.match(css,/prefers-reduced-motion:reduce/);
});

test('payment and ticket copy describes the internal no-charge reservation accurately',()=>{
 const payment=read('payment.html'),record=read('ticket.js');
 assert.match(payment,/does not collect card details, charge money/);
 assert.match(payment,/api\/v1\/bookings\/\$\{encodeURIComponent\(id\)\}\/pay/);
 assert.match(record,/No money was charged/);
 assert.match(record,/Reservation record/);
 for(const page of ['Payment(Bus).html','Payment(Train).html','Payment(Flight).html','Payment(Hotel).html'])assert.match(read(page),/payment\.html/);
});

test('every HTML entry point has a document body and the unrelated legacy health page redirects home',()=>{
 const files=fs.readdirSync(root).filter(name=>name.endsWith('.html'));
 for(const file of files){const content=read(file);assert.ok(content.trim().length>0,`${file} is empty`);assert.match(content,/<body\b/i,`${file} has no body`)}
 if(fs.existsSync(path.join(root,'f.html')))assert.match(read('f.html'),/location\.replace\('index\.html'\)/);
});
