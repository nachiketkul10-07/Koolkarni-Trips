'use strict';

// Booking.com Demand API adapter. It is intentionally search-only: results are
// never called bookable until an approved order and payment flow is connected.
'use strict';

const VERSION='3.3';
const configured=()=>Boolean(process.env.BOOKING_DEMAND_API_TOKEN&&process.env.BOOKING_DEMAND_AFFILIATE_ID);
function baseUrl(){return process.env.BOOKING_DEMAND_ENV==='sandbox'?`https://demandapi-sandbox.booking.com/${VERSION}`:`https://demandapi.booking.com/${VERSION}`}
async function post(path,payload){const response=await fetch(`${baseUrl()}/${path}`,{method:'POST',headers:{Authorization:`Bearer ${process.env.BOOKING_DEMAND_API_TOKEN}`,'X-Affiliate-Id':process.env.BOOKING_DEMAND_AFFILIATE_ID,'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(10000)});if(!response.ok){const error=Error(`Booking.com Demand API returned HTTP ${response.status}`);error.status=response.status;throw error}return response.json()}
const localized=value=>typeof value==='string'?value:value?.['en-gb']||value?.fallback||Object.values(value||{})[0]||null;
function normalizedPrice(item){const p=item.price||{},currency=typeof item.currency==='string'?item.currency:(item.currency?.booker||item.currency?.accommodation||null),amount=value=>{if(Number.isFinite(Number(value)))return Number(value);if(value&&typeof value==='object'){const selected=value.booker_currency??value.accommodation_currency??value.value??value.amount;return Number.isFinite(Number(selected))?Number(selected):null}return null};return{currency,totalAmount:amount(p.total),displayAmount:amount(p.book??p.display),baseAmount:amount(p.base),charges:p.extra_charges||p.charges||[]}}
module.exports=async function searchHotelOffers({place,checkIn,checkOut,guests=1,rooms=1,limit=20}={}){
 if(!configured())return{offers:[],configured:false,source:'Booking.com Demand API',warning:'Booking.com inventory requires an approved Managed Affiliate account, API token and affiliate ID.'};
 if(!place?.name||!checkIn||!checkOut)return{offers:[],configured:true,source:'Booking.com Demand API',warning:'Destination and stay dates are required.'};
 try{
  const country=String(place.countryCode||'IN').toLowerCase();
  const matches=await post('common/autocomplete',{query:place.name,language:'en-gb',country,filters:{types:['city']}});
  const ranked=matches.data||[],wanted=place.name.toLowerCase();
  const city=ranked.find(item=>{const name=localized(item.name)||localized(item.city_name)||localized(item.location?.city_name);return name?.toLowerCase()===wanted})||ranked.find(item=>String(item.type||'').toLowerCase()==='city');
  const cityId=Number(city?.id||city?.location?.city);if(!Number.isSafeInteger(cityId))return{offers:[],configured:true,source:'Booking.com Demand API',warning:'The provider has no matching destination identifier.'};
  const result=await post('accommodations/search',{city:cityId,booker:{country:'in',platform:'desktop'},checkin:checkIn,checkout:checkOut,guests:{number_of_adults:Math.max(1,Math.min(30,Number(guests)||1)),number_of_rooms:Math.max(1,Math.min(20,Number(rooms)||1))},extras:['extra_charges','products'],rows:Math.max(1,Math.min(50,Number(limit)||20)),sort:{by:'price',direction:'ascending'}});
  const properties=result.data||[],ids=properties.map(x=>Number(x.id)).filter(Number.isSafeInteger);let details=[];
  if(ids.length){const detail=await post('accommodations/details',{accommodations:ids,languages:['en-gb'],extras:['photos','facilities','rooms','policies']});details=detail.data||[]}
  const byId=new Map(details.map(x=>[String(x.id),x]));
  const offers=properties.map(item=>{const detail=byId.get(String(item.id))||{},price=normalizedPrice(item),products=item.products||[];return{id:`booking:${item.id}`,providerPropertyId:String(item.id),name:localized(detail.name)||localized(detail.hotel_name)||`Accommodation ${item.id}`,propertyType:localized(detail.accommodation_type)||localized(detail.type)||null,destination:localized(detail.location?.city_name)||place.name,address:detail.address||localized(detail.location?.address)||null,latitude:Number(detail.location?.coordinates?.latitude)||null,longitude:Number(detail.location?.coordinates?.longitude)||null,nightlyPrice:null,totalPrice:price.totalAmount,displayPrice:price.displayAmount,basePrice:price.baseAmount,currency:price.currency,charges:price.charges,rating:detail.rating?.value??detail.rating??null,reviewCount:detail.rating?.review_count??null,photos:(detail.photos||[]).slice(0,8).map(photo=>({url:photo.url||photo.sizes?.[0]?.url||null,caption:photo.tags?.join(', ')||null})).filter(x=>x.url),amenities:(detail.facilities||[]).map(localized).filter(Boolean),roomOffers:products,cancellation:products.map(p=>p.policies?.cancellation).filter(Boolean),availabilityVerified:true,bookable:false,dataSource:'Booking.com Demand API',retrievedAt:new Date().toISOString()}});
  return{offers,configured:true,source:'Booking.com Demand API',requestId:result.request_id||null,warning:offers.length?'Live provider search; final price and availability must be rechecked before an authorized order.':'Booking.com returned no available properties for these criteria.'};
 }catch(error){const status=error.status;return{offers:[],configured:true,source:'Booking.com Demand API',errorType:status===401?'authentication':status===403?'partner_access':'provider',warning:status===401?'Booking.com rejected the configured API credentials.':status===403?'The Booking.com partner account is not authorized for this API capability.':'Booking.com accommodation search is temporarily unavailable.'}}
};
