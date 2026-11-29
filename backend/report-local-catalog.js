'use strict';
require('dotenv').config({ path: require('node:path').join(__dirname, '..', '.env') });
const fs=require('node:fs');const path=require('node:path');const mysql=require('mysql2/promise');
async function main(){const root=path.join(__dirname,'..');const db=await mysql.createConnection({host:process.env.DB_HOST||'localhost',port:Number(process.env.DB_PORT||3306),user:process.env.DB_USER||'root',password:process.env.DB_PASS||'',database:process.env.DB_NAME||'koolkarni_trips'});try{
 const [[counts]]=await db.query(`SELECT
 (SELECT COUNT(*) FROM real_places WHERE country_code='IN') india_places,
 (SELECT COUNT(*) FROM real_airports WHERE country_code='IN') india_airports,
 (SELECT COUNT(*) FROM demo_routes WHERE country_code='IN') india_route_candidates,
 (SELECT COUNT(*) FROM transport_services WHERE data_source='internal' AND mode='bus') bus_options,
 (SELECT COUNT(*) FROM transport_services WHERE data_source='internal' AND mode='train') train_options,
 (SELECT COUNT(*) FROM transport_services WHERE data_source='internal' AND mode='flight') flight_options,
 (SELECT COUNT(*) FROM hotels WHERE data_source='internal') properties,
 (SELECT COUNT(*) FROM room_types rt JOIN hotels h ON h.id=rt.hotel_id WHERE h.data_source='internal') rooms,
 (SELECT COUNT(*) FROM hotel_images hi JOIN hotels h ON h.id=hi.hotel_id WHERE h.data_source='internal') image_mappings,
 (SELECT COUNT(DISTINCT hi.relative_path) FROM hotel_images hi JOIN hotels h ON h.id=hi.hotel_id WHERE h.data_source='internal') distinct_local_images,
 (SELECT COUNT(*) FROM transport_trips t JOIN transport_services s ON s.id=t.service_id WHERE s.data_source='internal') date_departures,
 (SELECT COUNT(*) FROM trip_seats ts JOIN transport_trips t ON t.id=ts.trip_id JOIN transport_services s ON s.id=t.service_id WHERE s.data_source='internal') seat_rows,
 (SELECT COUNT(*) FROM users) users,(SELECT COUNT(*) FROM bookings) bookings,
 (SELECT COUNT(*) FROM payments p JOIN bookings b ON b.id=p.booking_id WHERE b.payment_status='paid' AND p.status='succeeded' AND p.mode='demo') test_payments`);
 const [[propertyNames]]=await db.query("SELECT COUNT(*) total,COUNT(DISTINCT name) distinctNames FROM hotels WHERE data_source='internal'");
 const [[fareScheduleIssues]]=await db.query("SELECT SUM(base_fare IS NULL OR base_fare<=0 OR duration_minutes IS NULL OR duration_minutes<=0 OR seat_capacity IS NULL OR seat_capacity<=0 OR departure_time IS NULL) invalidServices FROM transport_services WHERE data_source='internal'");
 const [modeRoutes]=await db.query("SELECT mode,COUNT(*) services FROM transport_services WHERE data_source='internal' GROUP BY mode ORDER BY mode");
 const [regions]=await db.query("SELECT COALESCE(admin1_name,admin1_code,'(unassigned)') region,COUNT(*) places FROM real_places WHERE country_code='IN' GROUP BY admin1_name,admin1_code ORDER BY places DESC LIMIT 12");
 const [busKeys]=await db.query("SELECT internal_key FROM transport_services WHERE data_source='internal' AND mode='bus' AND internal_key IS NOT NULL");
 const routeOptions=new Map();for(const row of busKeys){const m=String(row.internal_key).match(/^local:bus:bus:(.+):\d{2}$/);if(m)routeOptions.set(m[1],(routeOptions.get(m[1])||0)+1)}
 const [images]=await db.query("SELECT DISTINCT hi.relative_path FROM hotel_images hi JOIN hotels h ON h.id=hi.hotel_id WHERE h.data_source='internal'");
 const invalidImages=images.filter(row=>!fs.existsSync(path.resolve(root,row.relative_path))).map(row=>row.relative_path);
 const underTen=[...routeOptions].filter(([,n])=>n<10);
 const [[migration]]=await db.query('SELECT version,applied_at FROM schema_migrations ORDER BY version DESC LIMIT 1');
 const [[bookingsIntegrity]]=await db.query(`SELECT COUNT(DISTINCT b.id) bookings,COUNT(DISTINCT ri.idempotency_key) idempotencyRows FROM bookings b LEFT JOIN request_idempotency ri ON b.id=ri.booking_id`);
 const minimumOptions=routeOptions.size?[...routeOptions.values()].reduce((minimum,n)=>Math.min(minimum,n),Infinity):0;
 const report={database:process.env.DB_NAME||'koolkarni_trips',migration,counts,modeRoutes,propertyNames:{...propertyNames,duplicateNames:Number(propertyNames.total)-Number(propertyNames.distinctNames)},busOptionCoverage:{distinctRoutes:routeOptions.size,tenOrMoreRoutes:[...routeOptions.values()].filter(n=>n>=10).length,belowTenRoutes:underTen.length,minimumOptions},dataQuality:{invalidTransportServices:Number(fareScheduleIssues.invalidServices||0),missingLocalImageFiles:invalidImages.length,invalidImages:invalidImages.slice(0,20),bookings:bookingsIntegrity},indiaPlaceDistribution:regions};
 console.log(JSON.stringify(report,null,2));if(invalidImages.length||underTen.length||Number(fareScheduleIssues.invalidServices||0)||Number(propertyNames.total)!==Number(propertyNames.distinctNames))process.exitCode=1;
}finally{await db.end()}}
if(require.main===module)main().catch(error=>{console.error(`Catalog report failed: ${error.code||error.message}`);process.exitCode=1});module.exports={main};
