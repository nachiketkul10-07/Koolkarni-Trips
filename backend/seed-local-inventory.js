'use strict';
require('dotenv').config({ path: require('node:path').join(__dirname, '..', '.env') });
const crypto = require('node:crypto');
const mysql = require('mysql2/promise');

const VERSION = 'local-catalog-v2';
const localHotelImages = Array.from({ length: 18 }, (_, i) => `images/hotel${i + 1}.jpeg`).concat('images/hotel19.webp','images/hotel20.jpeg',Array.from({length:12},(_,i)=>`images/hotel${i+21}.jpeg`),'images/hotel33.webp',Array.from({length:52},(_,i)=>`images/hotel${i+34}.jpeg`));
const stays = [
  { type: 'Hotel', label: 'Garden Residence', amenities: ['Wi-Fi', 'Air conditioning', 'Parking', 'Breakfast'], price: 1 },
  { type: 'Villa', label: 'Private Courtyard Villa', amenities: ['Wi-Fi', 'Kitchen', 'Parking', 'Pool'], price: 2.0 },
  { type: 'Resort', label: 'Hillside Retreat', amenities: ['Wi-Fi', 'Pool', 'Breakfast', 'Air conditioning'], price: 2.3 },
  { type: 'Homestay', label: 'Heritage Homestay', amenities: ['Wi-Fi', 'Kitchen', 'Breakfast'], price: .82 },
  { type: 'Apartment', label: 'Central Suites', amenities: ['Wi-Fi', 'Kitchen', 'Air conditioning', 'Parking'], price: 1.35 },
  { type: 'Holiday home', label: 'Pineglass Cottage Stay', amenities: ['Wi-Fi', 'Kitchen', 'Parking', 'Pool'], price: 1.75 },
  { type: 'Serviced apartment', label: 'Market Quarter Suites', amenities: ['Wi-Fi', 'Kitchen', 'Air conditioning', 'Breakfast'], price: 1.48 },
  { type: 'Eco lodge', label: 'Forest Edge Retreat', amenities: ['Wi-Fi', 'Breakfast', 'Parking'], price: 1.28 },
  { type: 'Budget stay', label: 'Traveller’s Rest Lodge', amenities: ['Wi-Fi', 'Air conditioning', 'Parking'], price: .72 }
];
const busOptions = [
  ['AC Sleeper', 1.55, 57, '20:15:00', 36, ['AC', 'Sleeper', 'USB charging']],
  ['Non-AC Sleeper', .82, 49, '21:30:00', 36, ['Sleeper', 'Reading light']],
  ['AC Seater', 1.14, 55, '07:00:00', 40, ['AC', 'Reclining seats', 'USB charging']],
  ['Non-AC Seater', .67, 46, '08:30:00', 44, ['Reclining seats']],
  ['Premium Coach', 1.85, 60, '18:00:00', 30, ['AC', 'Premium seats', 'Wi-Fi']],
  ['AC Sleeper Plus', 1.68, 58, '22:15:00', 32, ['AC', 'Sleeper', 'Blanket']],
  ['Economy Sleeper', .92, 50, '21:00:00', 38, ['Sleeper']],
  ['AC Semi-sleeper', 1.28, 54, '10:45:00', 40, ['AC', 'Reclining seats']],
  ['Executive Coach', 2.05, 62, '16:30:00', 28, ['AC', 'Premium seats', 'Wi-Fi', 'USB charging']],
  ['Value Seater', .74, 48, '06:15:00', 44, ['Reclining seats', 'USB charging']]
];
const sha = value => crypto.createHash('sha256').update(String(value)).digest('hex');
const normalizePlaceName = value => String(value||'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLocaleLowerCase();
const mkCode = (mode, key) => `KT-${mode.toUpperCase()}-${sha(key).slice(0, 12).toUpperCase()}`;
const shiftTime = (time, minutes) => { const [hour,minute]=String(time).slice(0,5).split(':').map(Number);const value=((hour*60+minute+minutes)%1440+1440)%1440;return `${String(Math.floor(value/60)).padStart(2,'0')}:${String(value%60).padStart(2,'0')}:00`; };
function varyBusSchedule(routeId,index,distance,rate,speed,baseTime){const seed=Number.parseInt(sha(`${routeId}:${index}:local-catalog-v2`).slice(0,8),16),fareFactor=.91+(seed%1300)/10000,speedFactor=.94+((seed>>>5)%1300)/10000;return{fare:Math.max(250,Math.round(distance*rate*fareFactor)),time:shiftTime(baseTime,Math.floor(seed%91)),duration:Math.min(32767,Math.max(30,Math.round(distance/(speed*speedFactor)*60)))}}
function propertyName(place,stay,places){
  const region=place.admin1Name||place.admin1Code||place.countryName;
  const peers=places.filter(other=>other.id!==place.id&&normalizePlaceName(other.name)===normalizePlaceName(place.name)&&(other.admin1Name||other.admin1Code||other.countryName)===region);
  let direction='';
  let disambiguator='';
  if(peers.length){const group=[place,...peers].sort((a,b)=>Number(a.id)-Number(b.id)),lat=group.reduce((sum,item)=>sum+Number(item.latitude),0)/group.length,lon=group.reduce((sum,item)=>sum+Number(item.longitude),0)/group.length;direction=`${Number(place.latitude)>=lat?'North':'South'}${Number(place.longitude)>=lon?'east':'west'} `;disambiguator=` · locality ${group.findIndex(item=>Number(item.id)===Number(place.id))+1}`;}
  return `${direction}${place.name} ${stay.label} · ${region}${disambiguator}`;
}
const distanceKm = (a, b) => {
  const rad = x => Number(x) * Math.PI / 180;
  const lat1 = rad(a.latitude), lat2 = rad(b.latitude), dLat = lat2 - lat1, dLon = rad(b.longitude) - rad(a.longitude);
  const v = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(v), Math.sqrt(1 - v));
};
const seedArg = (name, fallback) => {
  const inline = process.argv.find(value => value.startsWith(`${name}=`));
  if (inline) return inline.slice(name.length + 1);
  const at = process.argv.indexOf(name);
  return at >= 0 ? process.argv[at + 1] : fallback;
};

async function main() {
  const maxPlaces = Number(seedArg('--max-places', process.env.LOCAL_CATALOG_MAX_PLACES || '6000'));
  const maxHotelPlaces = Number(seedArg('--max-hotel-places', process.env.LOCAL_CATALOG_MAX_HOTEL_PLACES || '1821'));
  const minHubPopulation = Number(seedArg('--min-hub-population', process.env.LOCAL_CATALOG_MIN_HUB_POPULATION || '5000'));
  const maxBusRoutes = Number(seedArg('--max-bus-routes', process.env.LOCAL_CATALOG_MAX_BUS_ROUTES || '10000'));
  const maxDirectionalRoutesPerHub = Number(seedArg('--routes-per-hub-direction', process.env.LOCAL_CATALOG_ROUTES_PER_HUB_DIRECTION || '8'));
  const maxPerRegion = Number(seedArg('--max-per-region', process.env.LOCAL_CATALOG_MAX_PER_REGION || '1000'));
  const maxTrainServices = Number(seedArg('--max-train-services', process.env.LOCAL_CATALOG_MAX_TRAIN_SERVICES || '5000'));
  const maxFlightPairs = Number(seedArg('--max-flight-pairs', process.env.LOCAL_CATALOG_MAX_FLIGHT_PAIRS || '2500'));
  const nearbyAirports = Number(seedArg('--nearby-airports', process.env.LOCAL_CATALOG_NEARBY_AIRPORTS || '25'));
  if (!Number.isInteger(maxPlaces) || maxPlaces < 1 || maxPlaces > 10000 || !Number.isInteger(maxHotelPlaces) || maxHotelPlaces < 1 || maxHotelPlaces > maxPlaces || !Number.isInteger(minHubPopulation) || minHubPopulation < 0 || !Number.isInteger(maxBusRoutes) || maxBusRoutes < 1 || maxBusRoutes > 10000 || !Number.isInteger(maxDirectionalRoutesPerHub) || maxDirectionalRoutesPerHub < 1 || maxDirectionalRoutesPerHub > 15 || !Number.isInteger(maxPerRegion) || maxPerRegion < 1 || maxPerRegion > 1000 || !Number.isInteger(maxTrainServices) || maxTrainServices < 0 || maxTrainServices > 10000 || !Number.isInteger(maxFlightPairs) || maxFlightPairs < 0 || maxFlightPairs > 5000 || !Number.isInteger(nearbyAirports) || nearbyAirports < 1 || nearbyAirports > 40) throw new Error('Catalog limits are outside safe bounds');
  const db = await mysql.createConnection({ host: process.env.DB_HOST || 'localhost', port: Number(process.env.DB_PORT || 3306), user: process.env.DB_USER || 'root', password: process.env.DB_PASS || '', database: process.env.DB_NAME || 'koolkarni_trips' });
  const run = await db.execute("INSERT INTO local_catalog_runs(catalog_name,catalog_version,status) VALUES('india-local-inventory',?,'running')", [VERSION]);
  const runId = run[0].insertId;
  try {
    const [ranked] = await db.query(`SELECT * FROM (
      SELECT p.geoname_id id,p.name,p.country_code countryCode,p.country_name countryName,p.admin1_code admin1Code,
        p.admin1_name admin1Name,p.latitude,p.longitude,p.population,p.feature_code featureCode,
        ROW_NUMBER() OVER(PARTITION BY p.country_code,COALESCE(p.admin1_code,'')
          ORDER BY CASE WHEN p.feature_code IN ('PPLC','PPLA','PPLA2','PPLA3') THEN 0 ELSE 1 END,p.population DESC,p.geoname_id) rankInRegion
      FROM real_places p WHERE p.country_code='IN'
        AND (p.population>=? OR p.feature_code IN ('PPLC','PPLA','PPLA2','PPLA3'))
    ) ranked WHERE rankInRegion<=? ORDER BY countryCode,admin1Code,rankInRegion LIMIT ?`, [minHubPopulation, maxPerRegion, maxPlaces]);
    const byId = new Map(ranked.map(p => [Number(p.id), p]));
    const required = [['Pune','Maharashtra'],['Mumbai','Maharashtra'],['Bengaluru','Karnataka'],['Delhi','Delhi'],['Jaipur','Rajasthan'],['Goa','Goa'],['Panjim','Goa'],['Hyderabad','Telangana'],['Chennai','Tamil Nadu'],['Ahmedabad','Gujarat'],['Surat','Gujarat'],['Kolkata','West Bengal'],['Bhubaneswar','Odisha'],['Lonavala','Maharashtra'],['Gondia','Maharashtra']];
    for (const [name, state] of required) {
      const [[place]] = await db.execute("SELECT geoname_id id,name,country_code countryCode,country_name countryName,admin1_code admin1Code,admin1_name admin1Name,latitude,longitude,population,feature_code featureCode FROM real_places WHERE country_code='IN' AND admin1_name=? AND (name=? OR ascii_name=?) ORDER BY population DESC LIMIT 1", [state, name, name]);
      if (place) byId.set(Number(place.id), place);
    }
    const places = [...byId.values()].slice(0, maxPlaces + required.length);
    if (!places.length) throw new Error('No eligible India places were found; import the local GeoNames source first');
    const ids = places.map(p => Number(p.id)), marks = ids.map(() => '?').join(',');
    const locationId = new Map(), terminalId = new Map();
    for (const p of places) {
      const state = p.admin1Name || p.admin1Code || p.countryName;
      await db.execute('INSERT INTO locations(city,state,country) VALUES(?,?,?) ON DUPLICATE KEY UPDATE city=VALUES(city)', [p.name, state, p.countryName]);
      const [[loc]] = await db.execute('SELECT id FROM locations WHERE city=? AND state=? AND country=?', [p.name, state, p.countryName]);
      locationId.set(Number(p.id), Number(loc.id));
      for (const kind of ['bus', 'train']) {
        const sourceKey = `local-${kind}-hub:${p.id}`, codePrefix = kind === 'bus' ? 'KB' : 'KR', code = `${codePrefix}${p.id}`.slice(0, 12);
        await db.execute('INSERT INTO terminals(location_id,name,kind,code,source_type,source_key) VALUES(?,?,?,?,\'INTERNAL\',?) ON DUPLICATE KEY UPDATE id=LAST_INSERT_ID(id),name=VALUES(name)', [loc.id, `Koolkarni ${kind === 'bus' ? 'bus' : 'rail'} hub · ${p.name}`, kind === 'bus' ? 'bus' : 'railway', code, sourceKey]);
        const [[term]] = await db.execute('SELECT id FROM terminals WHERE source_key=?', [sourceKey]);
        terminalId.set(`${kind}:${p.id}`, Number(term.id));
      }
    }
    const providerIds = new Map();
    for (const [mode, name] of [['bus','Koolkarni Internal Bus Catalogue'],['train','Koolkarni Internal Rail Catalogue'],['flight','Koolkarni Internal Air Catalogue'],['hotel','Koolkarni Internal Stay Catalogue']]) {
      const [[old]] = await db.execute('SELECT id FROM providers WHERE name=? AND kind=? AND operator_id IS NULL ORDER BY id LIMIT 1', [name, mode]);
      if (old) providerIds.set(mode, Number(old.id));
      else { const [inserted] = await db.execute("INSERT INTO providers(operator_id,name,kind,status) VALUES(NULL,?,?, 'approved')", [name, mode]); providerIds.set(mode, Number(inserted.insertId)); }
    }

    const amenitySet = new Set(stays.flatMap(s => s.amenities));
    for (const amenity of amenitySet) await db.execute('INSERT IGNORE INTO amenities(name) VALUES(?)', [amenity]);
    const [edgesA] = await db.execute(`SELECT r.route_id routeId,r.origin_geoname_id originId,r.destination_geoname_id destinationId,r.distance_method distanceMethod,r.estimated_distance_km estimatedKm,r.straight_line_km straightKm,r.route_type routeType
      FROM demo_routes r WHERE r.country_code='IN' AND r.route_mode='bus' AND r.straight_line_km BETWEEN 30 AND 1200 AND r.origin_geoname_id IN (${marks}) AND r.destination_geoname_id IN (${marks})`, [...ids,...ids]);
    const [edgesB] = await db.execute(`SELECT r.route_id routeId,r.origin_geoname_id originId,r.destination_geoname_id destinationId,r.distance_method distanceMethod,r.estimated_distance_km estimatedKm,r.straight_line_km straightKm,r.route_type routeType
      FROM demo_routes r WHERE r.country_code='IN' AND r.route_mode='bus' AND r.straight_line_km BETWEEN 30 AND 1200 AND r.destination_geoname_id IN (${marks}) AND r.origin_geoname_id IN (${marks})`, [...ids,...ids]);
    const edgeMap = new Map([...edgesA, ...edgesB].map(e => [e.routeId, e]));
    const edgeBuckets = new Map();
    for (const edge of edgeMap.values()) for (const endpoint of [Number(edge.originId), Number(edge.destinationId)]) if (byId.has(endpoint)) {
      if (!edgeBuckets.has(endpoint)) edgeBuckets.set(endpoint, []);
      edgeBuckets.get(endpoint).push(edge);
    }
    const selected = new Map(),coverageRoutes = new Map();
    for (const [endpoint, bucket] of edgeBuckets) {
      bucket.sort((a,b) => Number(a.straightKm)-Number(b.straightKm) || String(a.routeId).localeCompare(String(b.routeId)));
      const nearestOutgoing=bucket.find(edge=>Number(edge.originId)===endpoint),nearestIncoming=bucket.find(edge=>Number(edge.destinationId)===endpoint);
      if(nearestOutgoing)coverageRoutes.set(nearestOutgoing.routeId,nearestOutgoing);
      if(nearestIncoming)coverageRoutes.set(nearestIncoming.routeId,nearestIncoming);
      let outgoing=0,incoming=0;
      for (const edge of bucket) {
        if (Number(edge.originId)===endpoint&&outgoing<maxDirectionalRoutesPerHub || Number(edge.destinationId)===endpoint&&incoming<maxDirectionalRoutesPerHub) {
          selected.set(edge.routeId,edge);
          if (Number(edge.originId)===endpoint) outgoing++; else incoming++;
        }
      }
    }
    const priorityPairs=[['Pune','Maharashtra','Mumbai','Maharashtra'],['Pune','Maharashtra','Bengaluru','Karnataka'],['Delhi','Delhi','Jaipur','Rajasthan'],['Mumbai','Maharashtra','Panjim','Goa'],['Hyderabad','Telangana','Chennai','Tamil Nadu'],['Ahmedabad','Gujarat','Surat','Gujarat'],['Kolkata','West Bengal','Bhubaneswar','Odisha']];
    const priorityRoutes=[];
    for(const [from,fromState,to,toState] of priorityPairs){
      const a=places.find(p=>p.name.toLowerCase()===from.toLowerCase()&&p.admin1Name===fromState),b=places.find(p=>p.name.toLowerCase()===to.toLowerCase()&&p.admin1Name===toState);
      if(a&&b)for(const [origin,destination] of [[a,b],[b,a]]){const edge=[...edgeMap.values()].find(row=>Number(row.originId)===Number(origin.id)&&Number(row.destinationId)===Number(destination.id));if(edge&&!priorityRoutes.some(old=>old.routeId===edge.routeId)){priorityRoutes.push(edge);selected.set(edge.routeId,edge)}}
    }
    const priorityIds=new Set(priorityRoutes.map(edge=>edge.routeId));
    const coverage=[...coverageRoutes.values()].filter(edge=>!priorityIds.has(edge.routeId));
    const alreadySelected=new Set([...priorityRoutes,...coverage].map(edge=>edge.routeId));
    const additional=[...selected.values()].filter(edge=>!alreadySelected.has(edge.routeId)).sort((a,b)=>Number(a.straightKm)-Number(b.straightKm)||String(a.routeId).localeCompare(String(b.routeId)));
    const busRoutes=[...priorityRoutes,...coverage,...additional].slice(0,maxBusRoutes);
    if (!busRoutes.length) throw new Error('The sparse route graph has no eligible local-catalogue corridors');
    const locationsForEdge = async edge => {
      const a=byId.get(Number(edge.originId)),b=byId.get(Number(edge.destinationId));
      if (!a||!b) return null;
      let originLocation=locationId.get(Number(a.id)),destinationLocation=locationId.get(Number(b.id));
      if (!originLocation) originLocation=await ensurePlace(a);
      if (!destinationLocation) destinationLocation=await ensurePlace(b);
      return {a,b,originLocation,destinationLocation};
    };
    async function ensurePlace(p) {
      const state=p.admin1Name||p.admin1Code||p.countryName;
      await db.execute('INSERT INTO locations(city,state,country) VALUES(?,?,?) ON DUPLICATE KEY UPDATE city=VALUES(city)',[p.name,state,p.countryName]);
      const [[row]]=await db.execute('SELECT id FROM locations WHERE city=? AND state=? AND country=?',[p.name,state,p.countryName]);
      locationId.set(Number(p.id),Number(row.id)); return Number(row.id);
    }
    async function service(mode, key, route, info) {
      const providerId=providerIds.get(mode), serviceCode=mkCode(mode,key), sourceNote='Koolkarni Trips locally managed catalogue service. Internal reservation only; not a real-world carrier departure or ticket.';
      const [res]=await db.execute(`INSERT INTO transport_services(provider_id,mode,service_code,service_name,from_location,to_location,status,data_source,internal_key,base_fare,departure_time,duration_minutes,seat_capacity,amenities,cancellation_rule,source_note,origin_terminal_id,destination_terminal_id,origin_airport_id,destination_airport_id,internal_category)
        VALUES(?,?,?,?,?,?,'approved','internal',?,?,?,?,?,?,?,?,?,?,?,?,?)
        ON DUPLICATE KEY UPDATE id=LAST_INSERT_ID(id),service_name=VALUES(service_name),base_fare=VALUES(base_fare),departure_time=VALUES(departure_time),duration_minutes=VALUES(duration_minutes),seat_capacity=VALUES(seat_capacity),amenities=VALUES(amenities),source_note=VALUES(source_note)`,
        [providerId,mode,serviceCode,info.name,info.from,info.to,`local:${mode}:${key}`,info.fare,info.time,info.duration,info.capacity,JSON.stringify(info.amenities||[]),info.cancellation||'Internal catalog cancellation: cancel before departure for a full test-payment refund.',sourceNote,info.fromTerminal||null,info.toTerminal||null,info.fromAirport||null,info.toAirport||null,info.category||'Local catalogue']);
      return Number(res.insertId);
    }

    let busCreated=0,trainCreated=0,flightCreated=0,hotelCreated=0,roomCreated=0,imageCreated=0;
    for (let n=0;n<busRoutes.length;n++) {
      const edge=busRoutes[n], placePair=await locationsForEdge(edge); if(!placePair)continue;
      const {a,b,originLocation,toLocation:unused}=placePair,from=placePair.originLocation,to=placePair.destinationLocation,distance=Number(edge.estimatedKm);
      for(let i=0;i<busOptions.length;i++){
        const [category,rate,speed,baseTime,capacity,amenities]=busOptions[i],key=`bus:${edge.routeId}:${String(i+1).padStart(2,'0')}`;
        const schedule=varyBusSchedule(edge.routeId,i+1,distance,rate,speed,baseTime);
        await service('bus',key,edge,{name:`Local catalogue bus · ${category} · ${a.name} to ${b.name}`,from,to,fare:schedule.fare,time:schedule.time,duration:schedule.duration,capacity,amenities,fromTerminal:terminalId.get(`bus:${Number(a.id)}`),toTerminal:terminalId.get(`bus:${Number(b.id)}`),category});busCreated++;
      }
      if(distance>=70&&distance<=1100&&trainCreated<maxTrainServices){
        const trainClasses=[['AC Chair (internal)',1.15,'06:45:00',60],['Sleeper (internal)',.78,'19:20:00',120]];
        for(let i=0;i<trainClasses.length;i++){const [category,rate,time,capacity]=trainClasses[i],key=`train:${edge.routeId}:${i+1}`;await service('train',key,edge,{name:`Local catalogue rail · ${a.name} to ${b.name}`,from,to,fare:Math.max(180,Math.round(distance*rate)),time,duration:Math.round(distance/58*60),capacity,amenities:['Reserved seat','Water point'],fromTerminal:terminalId.get(`train:${Number(a.id)}`),toTerminal:terminalId.get(`train:${Number(b.id)}`),category});trainCreated++}
      }
      if((n+1)%100===0)console.log(`Local transport inventory: ${n+1}/${busRoutes.length} eligible bus corridors processed`);
    }

    const [airportRows] = await db.query(`SELECT a.airport_id id,a.iata_code iata,a.name airportName,a.latitude,a.longitude,a.linked_geoname_id placeId,p.name city,p.admin1_name admin1Name,p.admin1_code admin1Code,p.country_name countryName
      FROM real_airports a LEFT JOIN real_places p ON p.geoname_id=a.linked_geoname_id
      WHERE a.country_code='IN' AND a.scheduled_service=1 AND a.iata_code IS NOT NULL AND a.airport_type IN ('large_airport','medium_airport','small_airport')
      ORDER BY FIELD(a.airport_type,'large_airport','medium_airport','small_airport'),a.airport_id`);
    const airportsByPlace=new Map();
    for(const airport of airportRows){
      const linked=byId.get(Number(airport.placeId));
      const candidates=linked?[linked]:places.filter(p=>airport.admin1Name&&p.admin1Name===airport.admin1Name);
      const pool=candidates.length?candidates:places;
      const nearest=pool.map(place=>({place,distance:distanceKm(airport,place)})).sort((a,b)=>a.distance-b.distance)[0]?.place;
      if(nearest&&!airportsByPlace.has(Number(nearest.id)))airportsByPlace.set(Number(nearest.id),{...airport,placeId:Number(nearest.id),city:nearest.name,admin1Name:nearest.admin1Name,admin1Code:nearest.admin1Code,countryName:nearest.countryName});
    }
    const airports=[...airportsByPlace.values()];let flightRoutes=0;const flightPairKeys=new Set(),airportsByIata=new Map(airports.map(airport=>[airport.iata,airport]));
    async function addFlightPair(origin,dest){
      const pairKey=`${origin.id}:${dest.id}`;if(flightPairKeys.has(pairKey)||flightRoutes>=maxFlightPairs)return;
      const distance=distanceKm(origin,dest);if(distance<120||distance>1800)return;
      flightPairKeys.add(pairKey);flightRoutes++;
      const from=locationId.get(Number(origin.placeId))||await ensurePlace(byId.get(Number(origin.placeId))),to=locationId.get(Number(dest.placeId))||await ensurePlace(byId.get(Number(dest.placeId)));
      const pairs=[['Economy (internal)',4.2,'07:30:00',180],['Business (internal)',8.1,'17:45:00',96]];
      for(let i=0;i<pairs.length;i++){const [category,rate,time,capacity]=pairs[i],key=`flight:${origin.id}:${dest.id}:${i+1}`;await service('flight',key,null,{name:`Internal catalogue air journey · ${origin.iata} to ${dest.iata}`,from,to,fare:Math.max(1800,Math.round(distance*rate)),time,duration:Math.max(75,Math.round(distance/650*60+70)),capacity,amenities:['Assigned seat','Cabin baggage'],fromAirport:origin.id,toAirport:dest.id,category});flightCreated++}
    }
    for(const [fromCode,toCode] of [['BOM','GOI'],['GOI','BOM'],['BOM','DEL'],['DEL','BOM'],['BOM','BLR'],['BLR','BOM'],['DEL','BLR'],['BLR','DEL']]){const from=airportsByIata.get(fromCode),to=airportsByIata.get(toCode);if(from&&to)await addFlightPair(from,to)}
    for(const origin of airports){
      const nearby=airports.filter(dest=>dest.id!==origin.id&&dest.placeId!==origin.placeId).map(dest=>({dest,distance:distanceKm(origin,dest)})).filter(item=>item.distance>=120&&item.distance<=1800).sort((a,b)=>a.distance-b.distance).slice(0,nearbyAirports);
      for(const {dest} of nearby){if(flightRoutes>=maxFlightPairs)break;await addFlightPair(origin,dest)}
      if(flightRoutes>=maxFlightPairs)break;
    }

    const propertyRows=[];
    await db.execute("UPDATE hotel_images hi JOIN hotels h ON h.id=hi.hotel_id SET hi.sort_order=100 WHERE h.data_source='internal' AND h.catalog_key LIKE 'ktstay:%'");
    const hotelPlaces=places.slice(0,maxHotelPlaces);
    for(let i=0;i<hotelPlaces.length;i++){
      const p=hotelPlaces[i],loc=locationId.get(Number(p.id)),population=Math.max(1000,Number(p.population)||1000),base=Math.max(850,Math.min(9000,Math.round(600+Math.log10(population)*420)));
      for(let variant=0;variant<stays.length;variant++){
        const stay=stays[variant],catalogKey=`ktstay:${p.id}:${variant+1}`,price=Math.round((base*stay.price+variant*137)/10)*10,capacity=variant===1?6:variant===3?4:variant===4?4:2,inventory=variant===1?3:variant===3?6:5;
        const name=propertyName(p,stay,places);
        const address=`${p.name}, ${p.admin1Name||p.admin1Code||p.countryName}, ${p.countryName} · approximate destination area`;
        await db.execute(`INSERT INTO hotels(provider_id,name,location_id,address,description,status,data_source,catalog_key,property_type,latitude,longitude,source_note)
          VALUES(?,?,?,?,?,'approved','internal',?,?,?,?,?) ON DUPLICATE KEY UPDATE id=LAST_INSERT_ID(id),name=VALUES(name),address=VALUES(address),description=VALUES(description),property_type=VALUES(property_type),latitude=VALUES(latitude),longitude=VALUES(longitude),source_note=VALUES(source_note)`,
          [providerIds.get('hotel'),name,loc,address,`${stay.label} is an internally managed Koolkarni Trips catalogue stay. It is not represented as an independently verified external property.`,catalogKey,stay.type,Number(p.latitude),Number(p.longitude),'Locally generated catalogue entry; approximate place-centre coordinates; no third-party affiliation or reviews are claimed.']);
        const [[hotel]]=await db.execute('SELECT id FROM hotels WHERE catalog_key=?',[catalogKey]);
        const roomSpecs=[['Standard room',Math.max(2,capacity===2?2:4),price,inventory],['Family room',capacity,Math.round(price*1.55),Math.max(2,Math.floor(inventory/2))],['Premium suite',Math.min(10,capacity+2),Math.round(price*2),1]];
        for(const [roomName,roomCapacity,rate,stock] of roomSpecs){const [[oldRoom]]=await db.execute('SELECT id FROM room_types WHERE hotel_id=? AND name=? LIMIT 1',[hotel.id,roomName]);let roomId=oldRoom?.id;if(roomId)await db.execute('UPDATE room_types SET capacity=?,nightly_rate=?,inventory=?,amenities=? WHERE id=?',[roomCapacity,rate,stock,JSON.stringify(stay.amenities),roomId]);else{const [newRoom]=await db.execute('INSERT INTO room_types(hotel_id,name,capacity,nightly_rate,inventory,amenities) VALUES(?,?,?,?,?,?)',[hotel.id,roomName,roomCapacity,rate,stock,JSON.stringify(stay.amenities)]);roomId=newRoom.insertId;roomCreated++}}
        for(const amenity of stay.amenities){const [[amenityRow]]=await db.execute('SELECT id FROM amenities WHERE name=?',[amenity]);if(amenityRow)await db.execute('INSERT IGNORE INTO hotel_amenities(hotel_id,amenity_id) VALUES(?,?)',[hotel.id,amenityRow.id])}
        const first=(Number.parseInt(sha(catalogKey).slice(0,4),16)%localHotelImages.length),gallery=[localHotelImages[first],localHotelImages[(first+7)%localHotelImages.length]];
        for(let order=0;order<gallery.length;order++){const path=gallery[order];if([hotel.id,path,order].some(value=>value===undefined))throw new Error(`Invalid local image mapping: hotel=${hotel.id}, path=${path}, order=${order}, gallery=${gallery.length}`);const [added]=await db.execute(`INSERT INTO hotel_images(hotel_id,relative_path,caption,image_kind,sort_order) VALUES(?,?,?,'REPRESENTATIVE_LOCAL',?) ON DUPLICATE KEY UPDATE caption=VALUES(caption),sort_order=VALUES(sort_order)`,[hotel.id,path,'Representative local accommodation image; not a verified photograph of this catalogue property.',order]);if(added.affectedRows)imageCreated++}
        hotelCreated++;
      }
      if((i+1)%50===0)console.log(`Local stay catalogue: ${i+1}/${hotelPlaces.length} destinations processed`);
    }
    const details={places:places.length,hotelDestinations:hotelPlaces.length,busRoutes:busRoutes.length,busServices:busCreated,trainServices:trainCreated,flightServices:flightCreated,flightAirportPairs:flightRoutes,hotels:hotelCreated,rooms:roomCreated,images:imageCreated,generatedBy:VERSION};
    await db.execute("UPDATE local_catalog_runs SET completed_at=NOW(),status='completed',places_seen=?,records_created=?,details=? WHERE run_id=?",[places.length,busCreated+trainCreated+flightCreated+hotelCreated+roomCreated+imageCreated,JSON.stringify(details),runId]);
    console.log(JSON.stringify(details,null,2));
  } catch(error) {
    await db.execute("UPDATE local_catalog_runs SET completed_at=NOW(),status='failed',details=? WHERE run_id=?",[JSON.stringify({error:error.message}),runId]).catch(()=>{});
    throw error;
  } finally { await db.end(); }
}

if(require.main===module)main().catch(error=>{console.error('Local inventory generation failed:',error.stack);process.exitCode=1});
module.exports={main,VERSION,localHotelImages,stays,busOptions,propertyName,seedArg,varyBusSchedule,shiftTime,normalizePlaceName};
