'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {stays,busOptions,seedArg,varyBusSchedule,shiftTime,propertyName}=require('../seed-local-inventory');

test('local catalog generation CLI accepts both equals and separated options',()=>{
 const old=process.argv;
 try {
  process.argv=['node','generator.js','--max-places=3600','--max-bus-routes','10000'];
  assert.equal(seedArg('--max-places','650'),'3600');
  assert.equal(seedArg('--max-bus-routes','2500'),'10000');
  assert.equal(seedArg('--missing','fallback'),'fallback');
 } finally { process.argv=old; }
});

test('internal property catalog types and names have meaningful variety',()=>{
 assert.ok(stays.length>=8);
 assert.equal(new Set(stays.map(item=>item.type)).size,stays.length);
 assert.equal(new Set(stays.map(item=>item.label)).size,stays.length);
 assert.ok(stays.every(item=>item.amenities.length>0&&item.price>0));
});

test('generated local bus categories include seater, sleeper and premium choices',()=>{
 const categories=new Set(busOptions.map(item=>item[0].toLowerCase()));
 assert.ok([...categories].some(value=>value.includes('sleeper')));
 assert.ok([...categories].some(value=>value.includes('seater')));
 assert.ok([...categories].some(value=>value.includes('premium')||value.includes('executive')));
});

test('bus prices, times and durations vary deterministically by corridor',()=>{
 const a=varyBusSchedule('route-a',1,240,1.55,57,'20:15:00');
 const again=varyBusSchedule('route-a',1,240,1.55,57,'20:15:00');
 const b=varyBusSchedule('route-b',1,240,1.55,57,'20:15:00');
 assert.deepEqual(a,again);
 assert.ok(a.fare>0&&a.duration>0);
 assert.match(a.time,/^\d{2}:\d{2}:00$/);
 assert.ok(a.time!==b.time||a.fare!==b.fare||a.duration!==b.duration);
 assert.equal(shiftTime('23:45:00',30),'00:15:00');
});

test('properties with duplicated settlement names receive stable distinct names',()=>{
 const places=[{id:11,name:'Amaravati',admin1Name:'Region',countryName:'India',latitude:20,longitude:70},{id:12,name:'Amarāvati',admin1Name:'Region',countryName:'India',latitude:21,longitude:71}];
 assert.notEqual(propertyName(places[0],stays[0],places),propertyName(places[1],stays[0],places));
});
