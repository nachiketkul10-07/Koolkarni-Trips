'use strict';
require('dotenv').config({path:require('node:path').join(__dirname,'..','.env')});
const mysql=require('mysql2/promise');
const {stays,propertyName}=require('./seed-local-inventory');
async function main(){const db=await mysql.createConnection({host:process.env.DB_HOST||'localhost',port:Number(process.env.DB_PORT||3306),user:process.env.DB_USER||'root',password:process.env.DB_PASS||'',database:process.env.DB_NAME||'koolkarni_trips'});try{
 const [hotels]=await db.query(`SELECT h.id,h.catalog_key,h.name FROM hotels h JOIN (SELECT name FROM hotels WHERE data_source='internal' GROUP BY name HAVING COUNT(*)>1) d ON d.name=h.name WHERE h.data_source='internal' AND h.catalog_key LIKE 'ktstay:%' ORDER BY h.name,h.catalog_key`);
 if(!hotels.length){console.log(JSON.stringify({duplicateInternalNames:0,repaired:0}));return}
 const ids=[...new Set(hotels.map(h=>Number(String(h.catalog_key).split(':')[1])).filter(Number.isSafeInteger))];
 const placeholders=ids.map(()=>'?').join(',');
 const [places]=await db.execute(`SELECT geoname_id id,name,country_name countryName,admin1_name admin1Name,admin1_code admin1Code,latitude,longitude FROM real_places WHERE geoname_id IN (${placeholders})`,ids);
 const targets=new Set(hotels.map(h=>h.name));const [peers]=await db.query(`SELECT geoname_id id,name,country_name countryName,admin1_name admin1Name,admin1_code admin1Code,latitude,longitude FROM real_places WHERE country_code='IN' AND name IN (${[...targets].map(()=>'?').join(',')})`,[...targets]);
 const byId=new Map([...places,...peers].map(p=>[Number(p.id),p]));
 try{await db.beginTransaction();let repaired=0;for(const hotel of hotels){const m=String(hotel.catalog_key).match(/^ktstay:(\d+):(\d+)$/),place=m&&byId.get(Number(m[1])),stay=m&&stays[Number(m[2])-1];if(!place||!stay)continue;const name=propertyName(place,stay,[...byId.values()]);await db.execute('UPDATE hotels SET name=? WHERE id=? AND data_source=\'internal\' AND catalog_key=?',[name,hotel.id,hotel.catalog_key]);repaired++}await db.commit();console.log(JSON.stringify({duplicateInternalNameRows:hotels.length,repaired},null,2))}catch(error){await db.rollback();throw error}
}finally{await db.end()}}
if(require.main===module)main().catch(error=>{console.error(`Local property-name repair failed: ${error.code||error.message}`);process.exitCode=1});module.exports={main};
