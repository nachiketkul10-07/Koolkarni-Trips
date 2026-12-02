'use strict';

const { applyHotelFilters } = require('./hotel-filters');

module.exports = function registerLocalHotelRoutes(app, { pool, resolvePlace, fetchOsmHotels, searchHotelOffers, googlePlaces }) {
  const externalEnabled = () => process.env.ENABLE_EXTERNAL_PROVIDERS === 'true';
  app.get('/api/v1/hotels', async (req, res) => {
    const { destination = '', checkIn = '', checkOut = '', guests = '1', rooms = '1', propertyType = '', sort = 'relevance' } = req.query;
    const g=Number(guests), n=Number(rooms), maxNightly=req.query.maxNightly?Number(req.query.maxNightly):0, minRating=req.query.minRating?Number(req.query.minRating):0;
    const amenities=String(req.query.amenities||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);
    if(!destination||destination.length>180||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(checkIn)||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(checkOut)||checkOut<=checkIn||checkIn<new Date().toISOString().slice(0,10)||!Number.isInteger(g)||g<1||g>80||!Number.isInteger(n)||n<1||n>20||(req.query.maxNightly!==undefined&&(!Number.isFinite(maxNightly)||maxNightly<1||maxNightly>1000000))||(req.query.minRating!==undefined&&(!Number.isFinite(minRating)||minRating<1||minRating>10))||!['','Hotel','Villa','Resort','Homestay','Apartment','Holiday home'].includes(propertyType)||!['relevance','price','rating','distance'].includes(sort)||amenities.length>8||amenities.some(x=>!['pool','wifi','air conditioning','parking','breakfast','kitchen'].includes(x)))return res.status(400).json({hotels:[],error:'Provide valid dates, destination, guests, rooms and supported filters'});
    try {
      const place=await resolvePlace(pool,destination);
      if(place?.ambiguous)return res.status(409).json({hotels:[],error:'More than one place matches. Choose the state/region and country from the suggestions.',choices:place.choices});
      if(!place)return res.json({hotels:[],message:'Choose a place from the location suggestions.'});
      const [rows]=await pool.execute(`SELECT h.id,h.name,l.city destination,h.address,h.description,h.property_type propertyType,
        COALESCE((SELECT ROUND(AVG(hr.rating),1) FROM hotel_reviews hr WHERE hr.hotel_id=h.id AND hr.status='published'),NULLIF(h.rating,0)) rating,
        (SELECT COUNT(*) FROM hotel_reviews hr WHERE hr.hotel_id=h.id AND hr.status='published') reviewCount,
        rt.id roomTypeId,rt.name roomType,rt.capacity,rt.nightly_rate nightlyRate,rt.amenities,
        rt.inventory-COALESCE(used.booked,0) roomsAvailable,h.data_source dataSource,h.latitude,h.longitude,h.source_note sourceNote,
        h.data_source IN ('internal','operator') bookable,TRUE availabilityVerified,'INR' currency,
        (SELECT COALESCE(JSON_ARRAYAGG(JSON_OBJECT('url',CONCAT('/',hi.relative_path),'caption',hi.caption,'kind',hi.image_kind)),JSON_ARRAY()) FROM hotel_images hi WHERE hi.hotel_id=h.id) images
        FROM hotels h JOIN locations l ON l.id=h.location_id JOIN room_types rt ON rt.hotel_id=h.id
        LEFT JOIN (SELECT hd.room_type_id,SUM(hd.rooms) booked FROM hotel_booking_details hd JOIN bookings b ON b.id=hd.booking_id WHERE b.status<>'cancelled' AND hd.check_in<? AND hd.check_out>? GROUP BY hd.room_type_id) used ON used.room_type_id=rt.id
        WHERE h.data_source IN ('internal','operator') AND h.status='approved'
          AND (l.city=? OR (?<>'' AND l.city=?) OR (l.state=? AND l.country=? AND h.latitude IS NOT NULL AND h.longitude IS NOT NULL AND ST_Distance_Sphere(POINT(h.longitude,h.latitude),POINT(?,?))<=70000))
          AND (?='' OR h.property_type=?) AND rt.capacity>=? AND rt.inventory-COALESCE(used.booked,0)>=?
        ORDER BY (h.data_source='operator') DESC,COALESCE(rating,0) DESC,h.name LIMIT 120`,
        [checkOut,checkIn,place.name,place.requestedName||'',place.requestedName||'',place.admin1Name||place.admin1Code||place.countryName,place.countryName,Number(place.longitude),Number(place.latitude),propertyType,propertyType,Math.ceil(g/n),n]);
      let provider={offers:[],configured:false,source:'Koolkarni Trips local catalogue',warning:null},directory=[];
      if(externalEnabled()){
        provider=await searchHotelOffers({place,checkIn,checkOut,guests:g,rooms:n,limit:30});
        if(fetchOsmHotels)try{directory=await fetchOsmHotels(place)}catch{provider.warning=provider.warning||'Optional external directory is unavailable.'}
      }
      const nights=(Date.parse(checkOut)-Date.parse(checkIn))/86400000;
      const fallbackImgs=['/images/hotel1.jpeg','/images/hotel10.jpeg','/images/hotel15.jpeg','/images/hotel20.jpeg','/images/hotel26.jpeg','/images/hotel30.jpeg'];
      const catalog=rows.map(h=>{let images=h.images;if(typeof images==='string')try{images=JSON.parse(images)}catch{images=[]}if(!Array.isArray(images)||!images.length){images=[{url:fallbackImgs[Number(h.id||0)%fallbackImgs.length],caption:h.name,kind:'exterior'}]}return{...h,images,totalPrice:Number((Number(h.nightlyRate)*nights*n).toFixed(2)),provider:h.dataSource==='internal'?'Koolkarni Trips local catalogue':'Approved operator inventory',mapsUrl:h.latitude&&h.longitude?`https://www.google.com/maps/search/?api=1&query=${h.latitude},${h.longitude}`:null,locationAccuracy:'Approximate destination-area coordinates'};});
      const filtered=applyHotelFilters([...provider.offers,...catalog,...directory],{maxNightly,minRating,propertyType,amenities,sort},nights);
      res.json({hotels:filtered.items.map(h=>({...h,bookable:Boolean(h.bookable),images:h.images||[]})),provider:{name:provider.source,configured:provider.configured,warning:provider.warning||null},filtersApplied:{maxNightlyINR:maxNightly||null,minRating:minRating||null,propertyType:propertyType||null,amenities,sort},filtersNote:filtered.unknownFiltered?'Some listings were excluded because the requested price, rating, type or amenity was not supplied.':null,catalogNotice:'Koolkarni Trips internal catalogue entries are for reservations within this application. They are not independent external hotel bookings. Room counts and rates are catalogue values; representative local images are not property-specific.'});
    } catch(error) { console.error('Local stay search failed:',error.message);res.status(500).json({hotels:[],error:'Stay search is temporarily unavailable'}); }
  });
  app.get('/api/v1/hotels/photos', async (_req,res) => {
    if(!externalEnabled())return res.status(404).json({configured:false,photos:[],error:'Property photographs use local catalogue files.'});
    res.json({configured:true,photos:[]});
  });
  app.get('/api/v1/hotels/photo', async (req,res) => {
    if(!externalEnabled())return res.sendStatus(404);
    try{const photo=await googlePlaces.getPhoto(String(req.query.name||''),req.query.width);if(photo.status!==200)return res.sendStatus(photo.status);res.type(photo.contentType).send(photo.body)}catch{return res.sendStatus(502)}
  });
};
