'use strict';

const endpoint='https://places.googleapis.com/v1';
const normalize=value=>String(value||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();

async function searchPropertyPhotos({name,destination,latitude,longitude}={}){
 const key=process.env.GOOGLE_MAPS_API_KEY;if(!key)return{configured:false,photos:[],mapsUrl:null};
 if(typeof name!=='string'||name.length<2||name.length>200||typeof destination!=='string'||destination.length>200)return{configured:true,photos:[],mapsUrl:null};
 const response=await fetch(`${endpoint}/places:searchText`,{method:'POST',headers:{'Content-Type':'application/json','X-Goog-Api-Key':key,'X-Goog-FieldMask':'places.id,places.displayName,places.formattedAddress,places.location,places.photos,places.googleMapsUri'},body:JSON.stringify({textQuery:`${name}, ${destination}`,languageCode:'en',maxResultCount:5}),signal:AbortSignal.timeout(8000)});
 if(!response.ok)throw Error(`Google Places returned HTTP ${response.status}`);
 const data=await response.json(),expected=normalize(name),place=(data.places||[]).find(item=>normalize(item.displayName?.text)===expected&&(!latitude||!longitude||!item.location||distanceKm(latitude,longitude,item.location.latitude,item.location.longitude)<5));
 if(!place)return{configured:true,photos:[],mapsUrl:null};
 const photos=(place.photos||[]).slice(0,6).filter(photo=>photo.name).map(photo=>({photoName:photo.name,width:photo.widthPx||null,height:photo.heightPx||null,authorAttributions:(photo.authorAttributions||[]).map(a=>({displayName:a.displayName,uri:a.uri,photoUri:a.photoUri})).filter(a=>a.displayName)}));
 return{configured:true,placeId:place.id,photos,mapsUrl:place.googleMapsUri||null};
}
function distanceKm(lat1,lon1,lat2,lon2){const rad=n=>Number(n)*Math.PI/180,a=rad(lat2-lat1),b=rad(lon2-lon1),h=Math.sin(a/2)**2+Math.cos(rad(lat1))*Math.cos(rad(lat2))*Math.sin(b/2)**2;return 6371*2*Math.atan2(Math.sqrt(h),Math.sqrt(1-h))}
async function getPhoto(photoName,maxWidth=1100){const key=process.env.GOOGLE_MAPS_API_KEY;if(!key)return{status:503};if(typeof photoName!=='string'||!/^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_=-]+$/.test(photoName))return{status:400};const safeWidth=Math.max(200,Math.min(1600,Number(maxWidth)||1100)),path=photoName.split('/').map(encodeURIComponent).join('/'),response=await fetch(`${endpoint}/${path}/media?maxWidthPx=${safeWidth}`,{headers:{'X-Goog-Api-Key':key},redirect:'manual',signal:AbortSignal.timeout(10000)});let image=response;if(response.status>=300&&response.status<400){const location=response.headers.get('location');if(!location)return{status:502};let target;try{target=new URL(location)}catch{return{status:502}}if(target.protocol!=='https:'||!(target.hostname==='googleusercontent.com'||target.hostname.endsWith('.googleusercontent.com')))return{status:502};image=await fetch(target,{signal:AbortSignal.timeout(10000),redirect:'follow'})}if(!image.ok)return{status:image.status===404?404:502};return{status:200,contentType:image.headers.get('content-type')||'image/jpeg',body:Buffer.from(await image.arrayBuffer())}}
module.exports={searchPropertyPhotos,getPhoto,normalize};
