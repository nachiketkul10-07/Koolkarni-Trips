'use strict';
require('dotenv').config({path:require('node:path').join(__dirname,'..','.env')});
const fs=require('node:fs');
const path=require('node:path');
const mysql=require('mysql2/promise');

async function main(){
 const db=await mysql.createConnection({host:process.env.DB_HOST||'localhost',port:Number(process.env.DB_PORT||3306),user:process.env.DB_USER||'root',password:process.env.DB_PASS||'',database:process.env.DB_NAME||'koolkarni_trips'});
 try{
  const [[counts]]=await db.query(`SELECT
   (SELECT COUNT(*) FROM real_places WHERE country_code='IN') indiaPlaces,
   (SELECT COUNT(*) FROM real_airports WHERE country_code='IN') indiaAirports,
   (SELECT COUNT(*) FROM demo_routes WHERE country_code='IN' AND route_mode='bus') candidateRoutes,
   (SELECT COUNT(*) FROM transport_services WHERE data_source='internal' AND mode='bus') busOptions,
   (SELECT COUNT(*) FROM transport_services WHERE data_source='internal' AND mode='train') trainOptions,
   (SELECT COUNT(*) FROM transport_services WHERE data_source='internal' AND mode='flight') flightOptions,
   (SELECT COUNT(*) FROM hotels WHERE data_source='internal') properties,
   (SELECT COUNT(*) FROM room_types rt JOIN hotels h ON h.id=rt.hotel_id WHERE h.data_source='internal') rooms,
   (SELECT COUNT(*) FROM hotel_images hi JOIN hotels h ON h.id=hi.hotel_id WHERE h.data_source='internal') mappedImages,
   (SELECT COUNT(*) FROM terminals WHERE source_type='INTERNAL') internalHubs,
   (SELECT COUNT(*) FROM transport_trips t JOIN transport_services s ON s.id=t.service_id WHERE s.data_source='internal') localDepartures,
   (SELECT COUNT(*) FROM hotel_images hi JOIN hotels h ON h.id=hi.hotel_id WHERE h.data_source='internal' AND (LEFT(hi.relative_path,7)<>'images/' OR LOCATE('..',hi.relative_path)>0)) unsafeImagePaths`);
  const [images]=await db.query("SELECT DISTINCT hi.relative_path FROM hotel_images hi JOIN hotels h ON h.id=hi.hotel_id WHERE h.data_source='internal'");
  const missingImages=images.filter(x=>!fs.existsSync(path.resolve(__dirname,'..',x.relative_path))).map(x=>x.relative_path);
  const [services]=await db.query("SELECT internal_key,mode,base_fare,departure_time,duration_minutes,seat_capacity,amenities,internal_category FROM transport_services WHERE data_source='internal'");
  const routes=new Map();for(const s of services.filter(x=>x.mode==='bus')){const match=String(s.internal_key).match(/^local:bus:bus:(.+):\d{2}$/);if(match)routes.set(match[1],(routes.get(match[1])||0)+1)}
  const underTen=[...routes].filter(([,n])=>n<10).map(([routeId,count])=>({routeId,count}));
  const unsafeTransport=services.filter(s=>!(Number(s.base_fare)>0&&Number(s.duration_minutes)>0&&Number(s.seat_capacity)>0&&s.departure_time&&s.internal_category));
  const checks={localImagesExist:missingImages.length===0,localImagePathsSafe:Number(counts.unsafeImagePaths)===0,internalBusServicesHaveTenOptionsPerRoute:routes.size>0&&underTen.length===0,transportPricesAndSchedulesValid:unsafeTransport.length===0,propertiesHaveLocalImages:Number(counts.properties)===0||Number(counts.mappedImages)>0};
  const report={counts:{...counts,distinctBusRoutesWithOptions:routes.size,busRoutesBelowTenOptions:underTen.length,missingImageFiles:missingImages.length,unsafeTransportServices:unsafeTransport.length},checks,missingImages:missingImages.slice(0,30),passed:Object.values(checks).every(Boolean)};
  console.log(JSON.stringify(report,null,2));if(!report.passed)process.exitCode=1;
 }finally{await db.end()}
}
if(require.main===module)main().catch(error=>{console.error('Local inventory validation failed:',error.stack||error);process.exitCode=1});
module.exports={main};
