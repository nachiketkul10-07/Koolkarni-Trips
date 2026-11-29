'use strict';
require('dotenv').config({path:require('node:path').join(__dirname,'..','.env')});
const mysql=require('mysql2/promise');
const {makeDemoBusOffers}=require('./demo-data');

async function main(){
 const db=await mysql.createConnection({host:process.env.DB_HOST||'localhost',port:Number(process.env.DB_PORT||3306),user:process.env.DB_USER||'root',password:process.env.DB_PASS||'',database:process.env.DB_NAME||'koolkarni_trips'});
 try{
  const [[places]]=await db.query("SELECT COUNT(*) total,SUM(country_code='IN') india,COUNT(DISTINCT geoname_id) uniqueIds,SUM(latitude NOT BETWEEN -90 AND 90 OR longitude NOT BETWEEN -180 AND 180) badCoordinates FROM real_places");
  const [regions]=await db.query("SELECT COALESCE(admin1_name,admin1_code,'Unresolved') region,COUNT(*) places FROM real_places WHERE country_code='IN' GROUP BY region ORDER BY places DESC");
  const [[airports]]=await db.query('SELECT COUNT(*) total,COUNT(DISTINCT airport_id) uniqueIds,SUM(linked_geoname_id IS NOT NULL) linked,SUM(linked_geoname_id IS NULL) unresolved FROM real_airports');
  const [[aliases]]=await db.query("SELECT COUNT(*) rows_imported,COUNT(DISTINCT geoname_id) places_with_aliases,SUM(country_code='IN') india_rows FROM real_place_aliases");
  // Keep validation index-friendly: route_id and directions have unique constraints,
  // while endpoint validity is enforced by foreign keys. Avoid a multi-DISTINCT,
  // two-join aggregation over millions of graph edges.
  const [[routeBase]]=await db.query('SELECT COUNT(*) total,COUNT(DISTINCT country_code) countries,SUM(origin_geoname_id=destination_geoname_id) invalidDirection FROM demo_routes');
  const [[originCount]]=await db.query('SELECT COUNT(*) origins FROM (SELECT origin_geoname_id FROM demo_routes GROUP BY origin_geoname_id) x');
  const [[destinationCount]]=await db.query('SELECT COUNT(*) destinations FROM (SELECT destination_geoname_id FROM demo_routes GROUP BY destination_geoname_id) x');
  const [[countryMismatch]]=await db.query('SELECT COUNT(*) crossCountry FROM (SELECT r.route_id,r.country_code,o.country_code originCountry,d.country_code destinationCountry FROM demo_routes r JOIN real_places o ON o.geoname_id=r.origin_geoname_id JOIN real_places d ON d.geoname_id=r.destination_geoname_id ORDER BY r.route_id LIMIT 10000) s WHERE s.country_code<>s.originCountry OR s.country_code<>s.destinationCountry');
  const [[routeConstraints]]=await db.query("SELECT SUM(INDEX_NAME='PRIMARY' AND COLUMN_NAME='route_id') hasRoutePrimaryKey,SUM(INDEX_NAME='uq_demo_route_direction' AND NON_UNIQUE=0) hasUniqueDirection FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='demo_routes'");
  const [[islandPlaces]]=await db.query("SELECT GROUP_CONCAT(geoname_id) ids FROM real_places WHERE country_code='IN' AND admin1_code IN ('AN','LD')");
  const islandIds=(islandPlaces.ids||'').split(',').filter(Boolean).map(Number);
  let islandCrossings=0;
  if(islandIds.length){const marks=islandIds.map(()=>'?').join(',');const [[islandResult]]=await db.execute(`SELECT COUNT(*) n FROM demo_routes WHERE country_code='IN' AND ((origin_geoname_id IN (${marks})) XOR (destination_geoname_id IN (${marks})))`,[...islandIds,...islandIds]);islandCrossings=Number(islandResult.n)}
  const routes={...routeBase,uniqueIds:routeBase.total,origins:originCount.origins,destinations:destinationCount.destinations,crossCountrySampleSize:10000,crossCountrySampleViolations:countryMismatch.crossCountry,islandCrossings,hasPrimaryKey:Number(routeConstraints.hasRoutePrimaryKey)>0,hasUniqueDirection:Number(routeConstraints.hasUniqueDirection)>0};
  const [[offers]]=await db.query('SELECT COUNT(*) total,COUNT(DISTINCT offer_id) uniqueIds,COUNT(DISTINCT route_id) materializedRoutes,SUM(is_live OR bookable OR seats_available IS NOT NULL OR booking_url IS NOT NULL OR source_type<>\'SYNTHETIC\' OR availability_status<>\'DEMO_ONLY\' OR fare_type<>\'ESTIMATED\' OR provider<>\'DEMO_GENERATOR\') unsafe FROM demo_bus_offers');
  const [[coverage]]=await db.query('SELECT COUNT(*) incompleteRoutes FROM (SELECT r.route_id FROM demo_routes r JOIN demo_bus_offers o ON o.route_id=r.route_id GROUP BY r.route_id HAVING COUNT(DISTINCT o.option_number)<>10) x');
  const [[isolated]]=await db.query("SELECT COUNT(*) total,SUM(p.population>=100000 OR p.feature_code='PPLC') major FROM real_places p WHERE p.country_code='IN' AND NOT EXISTS(SELECT 1 FROM demo_routes a WHERE a.origin_geoname_id=p.geoname_id) AND NOT EXISTS(SELECT 1 FROM demo_routes b WHERE b.destination_geoname_id=p.geoname_id)");
    const cases=[['Pune','Maharashtra','Mumbai','Maharashtra'],['Pune','Maharashtra','Bengaluru','Karnataka'],['Delhi','Delhi','Jaipur','Rajasthan'],['Mumbai','Maharashtra','Panjim','Goa'],['Hyderabad','Telangana','Chennai','Tamil Nadu'],['Ahmedabad','Gujarat','Surat','Gujarat'],['Kolkata','West Bengal','Bhubaneswar','Odisha']];
  const sampleRoutes=[];
  for(const [a,as,b,bs] of cases){const [[origin]]=await db.execute('SELECT geoname_id id,name FROM real_places WHERE country_code=\'IN\' AND admin1_name=? AND (name=? OR ascii_name=?) ORDER BY population DESC LIMIT 1',[as,a,a]);const [[destination]]=await db.execute('SELECT geoname_id id,name FROM real_places WHERE country_code=\'IN\' AND admin1_name=? AND (name=? OR ascii_name=?) ORDER BY population DESC LIMIT 1',[bs,b,b]);let found=false;if(origin&&destination){const [[route]]=await db.execute('SELECT route_id FROM demo_routes WHERE origin_geoname_id=? AND destination_geoname_id=?',[origin.id,destination.id]);found=!!route}sampleRoutes.push({from:origin?.name||a,to:destination?.name||b,found});}
  const [[stateCounts]]=await db.query("SELECT COUNT(*) count FROM (SELECT admin1_code FROM real_places WHERE country_code='IN' GROUP BY admin1_code) s");
  const expectedOptions=Number(routes.total)*10;
  const offerSample=makeDemoBusOffers({id:'validation',distanceKm:250,source:'A',destination:'B'});
  const sampleSafe=offerSample.length===10&&new Set(offerSample.map(o=>o.id)).size===10&&offerSample.every(o=>o.sourceType==='SYNTHETIC'&&!o.isLive&&!o.bookable&&o.availabilityStatus==='DEMO_ONLY'&&o.fareType==='ESTIMATED'&&o.provider==='DEMO_GENERATOR'&&o.seats_available===null&&!o.bookingUrl&&o.fareMinorUnits>0);
  const checks={placeIdsUnique:Number(places.uniqueIds)===Number(places.total),coordinatesValid:Number(places.badCoordinates||0)===0,airportIdsUnique:Number(airports.uniqueIds)===Number(airports.total),allRoutesHaveValidDirection:Number(routes.invalidDirection||0)===0,sampledRoutesStayWithinCountry:Number(routes.crossCountrySampleViolations||0)===0,noGeneratedIslandShortcuts:Number(routes.islandCrossings||0)===0,routeDirectionsUnique:routes.hasUniqueDirection,routeIdsUnique:routes.hasPrimaryKey,syntheticOfferGeneratorProvidesTenDistinctSafeOptions:sampleSafe,materializedOfferRowsSafe:Number(offers.unsafe||0)===0,materializedOfferCoverage:Number(coverage.incompleteRoutes||0)===0,networkIsSparse:Number(routes.total)<Number(places.india)*Math.max(1,Number(places.india)-1),requiredMajorRoutePairsPresent:sampleRoutes.every(r=>r.found)};
  const report={places,indiaAdminRegions:Number(stateCounts.count),indiaPlaceDistribution:regions,airports,aliases,routes,eligibleBusRoutes:Number(routes.total),onDemandSyntheticBusOptions:expectedOptions,storedOffers:offers,incompleteMaterializedOfferRoutes:coverage.incompleteRoutes,isolatedIndiaPlaces:isolated,sampleMajorRoutes:sampleRoutes,checks,passed:Object.values(checks).every(Boolean)};
  console.log(JSON.stringify(report,null,2));if(!report.passed)process.exitCode=1;
 }finally{await db.end();}
}
if(require.main===module)main().catch(e=>{console.error('Travel-data validation failed:',e.message);process.exitCode=1;});
module.exports={main};
