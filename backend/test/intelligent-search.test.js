'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {parseDates,placePhrases,catalogPlaceMentions,localReply}=require('../chat-routes');
const {applyHotelFilters}=require('../hotel-filters');
const searchHotelOffers=require('../hotel-provider');
const {searchPropertyPhotos,getPhoto}=require('../google-places');

test('assistant reads city names from the GeoNames catalog and preserves a week stay length',async()=>{
 const text='find hotel in Mumbai for a week';assert.ok(placePhrases(text).includes('Mumbai'));
 const pool={execute:async(sql)=>sql.includes('JOIN real_place_aliases')?[[]]:[[{id:1,name:'Mumbai',asciiName:'Mumbai',countryCode:'IN',countryName:'India',admin1Code:'16',admin1Name:'Maharashtra',latitude:19.07,longitude:72.87,population:12442373,matchedName:'Mumbai'}]]};
 const places=await catalogPlaceMentions(pool,text);assert.equal(places[0].name,'Mumbai');assert.equal(places[0].admin1Name,'Maharashtra');
 assert.deepEqual(parseDates('Check in 2026-11-01 for a week'),['2026-11-01','2026-11-08']);
});

test('assistant accommodation fallback does not invent prices or demand a known city again',()=>{
 const reply=localReply({kind:'hotels_dates_required',destination:'Mumbai',stayLength:7,filters:[],results:[{name:'Real mapped place',address:'Mumbai, India',dataSource:'OpenStreetMap'}]});
 assert.match(reply,/Mumbai/);assert.match(reply,/7-night/);assert.match(reply,/do not verify whether a property is still operating/);assert.doesNotMatch(reply,/₹\d|Which city/);
});

test('assistant speaks provider prices in their returned currency',()=>{
 const reply=localReply({kind:'hotel_availability',destination:'Mumbai',stay:{checkIn:'2026-11-01',checkOut:'2026-11-03',guests:2},results:[{name:'Provider stay',provider:'Accommodation API',totalPrice:220,currency:'USD'}]});
 assert.match(reply,/total USD 220/);assert.doesNotMatch(reply,/₹220/);
});

test('hotel filters require known comparable fields and never mix currencies',()=>{
 const input=[{name:'INR pool',currency:'INR',nightlyRate:4200,amenities:['Swimming pool'],rating:4.6},{name:'USD pool',currency:'USD',nightlyRate:50,amenities:['Swimming pool'],rating:4.9},{name:'Unknown',amenities:[]}];
 const result=applyHotelFilters(input,{maxNightly:5000,minRating:4,amenities:['pool'],sort:'price'},2);
 assert.deepEqual(result.items.map(x=>x.name),['INR pool']);assert.ok(result.unknownFiltered>=1);
});

test('Booking.com adapter is honestly disabled without partner credentials',async()=>{
 const token=process.env.BOOKING_DEMAND_API_TOKEN,affiliate=process.env.BOOKING_DEMAND_AFFILIATE_ID,fetcher=global.fetch;delete process.env.BOOKING_DEMAND_API_TOKEN;delete process.env.BOOKING_DEMAND_AFFILIATE_ID;
 try{global.fetch=async()=>{throw Error('should not call provider')};const result=await searchHotelOffers({place:{name:'Mumbai'},checkIn:'2026-11-01',checkOut:'2026-11-03'});assert.equal(result.configured,false);assert.equal(result.offers.length,0)}finally{global.fetch=fetcher;if(token!==undefined)process.env.BOOKING_DEMAND_API_TOKEN=token;if(affiliate!==undefined)process.env.BOOKING_DEMAND_AFFILIATE_ID=affiliate}
});

test('Booking.com Demand API maps actual search responses but never declares a local booking',async()=>{
 const old={token:process.env.BOOKING_DEMAND_API_TOKEN,affiliate:process.env.BOOKING_DEMAND_AFFILIATE_ID,environment:process.env.BOOKING_DEMAND_ENV},fetcher=global.fetch,calls=[];process.env.BOOKING_DEMAND_API_TOKEN='test-token';process.env.BOOKING_DEMAND_AFFILIATE_ID='123';process.env.BOOKING_DEMAND_ENV='sandbox';
 global.fetch=async(url,options)=>{calls.push({url:String(url),options});let body;if(String(url).includes('/common/autocomplete'))body={data:[{id:'-1',type:'city',name:{'en-gb':'Mumbai'},location:{city:-1}}]};else if(String(url).includes('/accommodations/search'))body={request_id:'test-request',data:[{id:42,currency:{booker:'INR'},price:{base:{booker_currency:1800},display:{booker_currency:1900},total:{booker_currency:2000}},products:[]}]};else body={data:[{id:42,name:{'en-gb':'Verified Mumbai Property'},photos:[{url:'https://images.example.test/valid.jpg'}],facilities:[]}]};return{ok:true,status:200,json:async()=>body}};
 try{const result=await searchHotelOffers({place:{name:'Mumbai',countryCode:'IN'},checkIn:'2026-11-01',checkOut:'2026-11-03',guests:2,rooms:1});assert.equal(result.offers.length,1);assert.equal(result.offers[0].name,'Verified Mumbai Property');assert.equal(result.offers[0].totalPrice,2000);assert.equal(result.offers[0].availabilityVerified,true);assert.equal(result.offers[0].bookable,false);assert.equal(calls.length,3);assert.ok(calls.every(x=>x.options.headers.Authorization==='Bearer test-token'&&x.options.headers['X-Affiliate-Id']==='123'))}finally{global.fetch=fetcher;for(const [key,value] of [['BOOKING_DEMAND_API_TOKEN',old.token],['BOOKING_DEMAND_AFFILIATE_ID',old.affiliate],['BOOKING_DEMAND_ENV',old.environment]])if(value===undefined)delete process.env[key];else process.env[key]=value}
});

test('Google Places photo matches are exact and photo proxy stays server-keyed',async()=>{
 const original=process.env.GOOGLE_MAPS_API_KEY,fetcher=global.fetch;delete process.env.GOOGLE_MAPS_API_KEY;
 try{assert.deepEqual(await searchPropertyPhotos({name:'Hotel X',destination:'Mumbai'}),{configured:false,photos:[],mapsUrl:null});assert.equal((await getPhoto('places/abc/photos/def')).status,503)}finally{global.fetch=fetcher;if(original!==undefined)process.env.GOOGLE_MAPS_API_KEY=original}
});
