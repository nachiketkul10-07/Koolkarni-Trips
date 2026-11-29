'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {candidateRoute,buildSparseRouteNetwork,makeDemoBusOffers,makeDemoHotels}=require('../demo-data');

const cities=[
 {id:1,name:'Alpha',countryCode:'IN',admin1Code:'KA',latitude:12.97,longitude:77.59,population:8000000,featureCode:'PPLA'},
 {id:2,name:'Beta',countryCode:'IN',admin1Code:'MH',latitude:19.07,longitude:72.87,population:12000000,featureCode:'PPLA'},
 {id:3,name:'Gamma',countryCode:'IN',admin1Code:'MH',latitude:19.2,longitude:73.0,population:12000,featureCode:'PPL'},
 {id:4,name:'Delta',countryCode:'IN',admin1Code:'MH',latitude:20.0,longitude:74.0,population:4000,featureCode:'PPL'},
 {id:5,name:'Overseas',countryCode:'US',admin1Code:'CA',latitude:37.77,longitude:-122.42,population:800000,featureCode:'PPLA'}
];

test('bus candidate route IDs and ten synthetic options are deterministic and non-bookable',()=>{
 const route=candidateRoute(cities[1],cities[3]);assert.ok(route);assert.equal(route.id,candidateRoute(cities[1],cities[3]).id);
 const offers=makeDemoBusOffers(route,{date:'2026-11-05'});assert.equal(offers.length,10);assert.equal(new Set(offers.map(x=>x.id)).size,10);
 for(const offer of offers){assert.equal(offer.sourceType,'SYNTHETIC');assert.equal(offer.isLive,false);assert.equal(offer.bookable,false);assert.equal(offer.availabilityStatus,'DEMO_ONLY');assert.equal(offer.fareType,'ESTIMATED');assert.equal(offer.provider,'DEMO_GENERATOR');assert.equal(offer.seats_available,null);assert.equal(offer.bookingUrl,null);assert.ok(Number.isInteger(offer.fareMinorUnits)&&offer.fareMinorUnits>0);assert.match(offer.note,/not bookable/i)}
});

test('network is directional and sparse instead of a complete city-pair product',()=>{
 const routes=buildSparseRouteNetwork(cities,{maxDistanceKm:700});assert.ok(routes.length>0);assert.ok(routes.length<cities.length*(cities.length-1));assert.ok(routes.every(x=>x.sourceType==='SYNTHETIC'&&x.isLive===false));assert.ok(routes.every(x=>x.originId!==x.destinationId));
 const forward=candidateRoute(cities[1],cities[3]),reverse=candidateRoute(cities[3],cities[1]);assert.notEqual(forward.id,reverse.id);
});

test('candidate routes reject international and known island-crossing shortcuts',()=>{
 const mainland={id:10,name:'Mainland',countryCode:'IN',admin1Code:'KA',latitude:12,longitude:77},andaman={id:11,name:'Island',countryCode:'IN',admin1Code:'AN',latitude:12,longitude:90},lakshadweep={id:12,name:'Lakshadweep',countryCode:'IN',admin1Code:'LD',latitude:10,longitude:72};
 assert.equal(candidateRoute(mainland,cities[4]),null);assert.equal(candidateRoute(mainland,andaman),null);assert.equal(candidateRoute(andaman,lakshadweep),null);
});

test('synthetic stay totals use date nights and do not invent ratings or booking',()=>{
 const hotels=makeDemoHotels(cities[1],{checkIn:'2026-11-05',checkOut:'2026-11-08',rooms:2});assert.equal(hotels.length,10);
 for(const hotel of hotels){assert.equal(hotel.nights,3);assert.equal(hotel.totalEstimate,hotel.nightlyRate*6);assert.equal(hotel.rating,null);assert.equal(hotel.bookable,false);assert.equal(hotel.isLive,false);assert.equal(hotel.availabilityStatus,'DEMO_ONLY');assert.equal(hotel.bookingUrl,null)}
});
