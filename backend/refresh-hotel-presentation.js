'use strict';
require('dotenv').config({ path: require('node:path').join(__dirname, '..', '.env') });
const crypto=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
const mysql=require('mysql2/promise');
const {localHotelImages,stays,propertyName}=require('./seed-local-inventory');
const digest=value=>crypto.createHash('sha256').update(String(value)).digest('hex');

async function main(){
  for(const relative of localHotelImages){if(!/^images\/[A-Za-z0-9._-]+$/.test(relative)||!fs.existsSync(path.resolve(__dirname,'..',relative)))throw new Error(`Missing or unsafe local hotel image: ${relative}`)}
  const db=await mysql.createConnection({host:process.env.DB_HOST||'localhost',port:Number(process.env.DB_PORT||3306),user:process.env.DB_USER||'root',password:process.env.DB_PASS||'',database:process.env.DB_NAME||'koolkarni_trips'});
  try{
    const [rows]=await db.query("SELECT h.id,h.catalog_key,h.property_type,l.city,l.state,l.country,h.latitude,h.longitude FROM hotels h JOIN locations l ON l.id=h.location_id WHERE h.data_source='internal' AND h.catalog_key LIKE 'ktstay:%' ORDER BY h.catalog_key");
    const placesById=new Map();
    for(const row of rows){const id=Number(row.catalog_key.split(':')[1]);if(!placesById.has(id))placesById.set(id,{id,name:row.city,admin1Name:row.state,countryName:row.country,latitude:Number(row.latitude),longitude:Number(row.longitude)})}
    const places=[...placesById.values()],used=new Set(),updates=[],images=[];
    for(const row of rows){const [,,variantText]=row.catalog_key.split(':'),place=placesById.get(Number(row.catalog_key.split(':')[1])),stay=stays[Number(variantText)-1];if(!stay)throw new Error(`Unknown generated accommodation type for ${row.catalog_key}`);let name=propertyName(place,stay,places);if(used.has(name))throw new Error(`Could not create a unique accommodation title for ${row.catalog_key}`);used.add(name);updates.push([Number(row.id),name]);const first=Number.parseInt(digest(row.catalog_key).slice(0,4),16)%localHotelImages.length;for(const [order,pathName]of [[0,localHotelImages[first]],[1,localHotelImages[(first+7)%localHotelImages.length]]])images.push([Number(row.id),pathName,'Representative local accommodation image; not a verified photograph of this catalogue property.',order])}
    await db.beginTransaction();
    try{
      await db.execute("UPDATE hotel_images hi JOIN hotels h ON h.id=hi.hotel_id SET hi.sort_order=100 WHERE h.data_source='internal' AND h.catalog_key LIKE 'ktstay:%'");
      for(let at=0;at<updates.length;at+=250){const batch=updates.slice(at,at+250),caseSql=batch.map(()=> 'WHEN ? THEN ?').join(' '),ids=batch.map(()=>'?').join(',');await db.execute(`UPDATE hotels SET name=CASE id ${caseSql} ELSE name END WHERE id IN (${ids}) AND data_source='internal'`,[...batch.flat(),...batch.map(row=>row[0])])}
      for(let at=0;at<images.length;at+=500){const batch=images.slice(at,at+500),values=batch.map(()=>"(?,?,?,'REPRESENTATIVE_LOCAL',?)").join(',');await db.execute(`INSERT INTO hotel_images(hotel_id,relative_path,caption,image_kind,sort_order) VALUES ${values} ON DUPLICATE KEY UPDATE caption=VALUES(caption),sort_order=VALUES(sort_order)`,batch.flat())}
      await db.commit();
    }catch(error){await db.rollback();throw error}
    const [summary]=await db.query("SELECT COUNT(*) propertyCount,COUNT(DISTINCT name) uniqueNames,(SELECT COUNT(*) FROM hotel_images hi JOIN hotels h ON h.id=hi.hotel_id WHERE h.data_source='internal' AND hi.sort_order<100) prioritizedImageMappings FROM hotels WHERE data_source='internal' AND catalog_key LIKE 'ktstay:%'");
    console.log(JSON.stringify({propertiesUpdated:updates.length,imagesMapped:images.length,localImagesAvailable:localHotelImages.length,summary:summary[0]},null,2));
  }finally{await db.end()}
}
if(require.main===module)main().catch(error=>{console.error('Hotel presentation refresh failed:',error.message);process.exitCode=1});
module.exports={main};
