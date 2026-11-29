(()=> {
 'use strict';
 const $=id=>document.getElementById(id),query=new URLSearchParams(location.search),results=$('results'),status=$('status');
 const money=(amount,currency)=>amount==null?'Price not provided':(currency==='INR'?'₹':(currency||'')+' ')+Number(amount).toLocaleString('en-IN',{maximumFractionDigits:2});
 function paragraph(value,cls){const p=document.createElement('p');p.textContent=value;if(cls)p.className=cls;return p}
 function appendText(parent,tag,value,cls){const el=document.createElement(tag);el.textContent=value;if(cls)el.className=cls;parent.append(el);return el}
 function imageGallery(card,hotel){
  const gallery=document.createElement('div');gallery.className='property-gallery';gallery.setAttribute('aria-label','Local representative catalogue images');card.append(gallery);
  let photos=Array.isArray(hotel.images)?hotel.images:[];
  if(!photos.length)photos=[{url:'images/hotel1.jpeg',caption:'Representative local accommodation image; not a photograph of this listing.',kind:'REPRESENTATIVE_LOCAL'}];
  photos.slice(0,5).forEach((photo,index)=>{const img=document.createElement('img');img.className='property-photo';img.loading='lazy';img.alt=photo.caption||`Representative local accommodation image ${index+1}`;const path=String(photo.url||'');img.src=/^(?:\/?images\/)[A-Za-z0-9._/-]+$/.test(path)&&!path.includes('..')?path:'/images/hotel1.jpeg';img.onerror=()=>{if(img.dataset.fallback){img.replaceWith(appendText(gallery,'div','Local accommodation image unavailable','property-photo-placeholder'));return}img.dataset.fallback='1';img.src='/images/hotel1.jpeg'};gallery.append(img)});
  appendText(gallery,'small','Representative local image; not verified as a photograph of this property.','data-note');
 }
 function cardFor(hotel,destination,checkIn,checkOut,rooms,guests){
  const card=document.createElement('article');card.className='property';card.dataset.source=hotel.dataSource||hotel.provider||'unknown';
  const heading=appendText(card,'h2',hotel.name+(hotel.destination?' · '+hotel.destination:''));heading.tabIndex=0;
  imageGallery(card,hotel);
  const source=hotel.dataSource||hotel.provider||'Source not specified';
  const facts=[];if(hotel.propertyType)facts.push(hotel.propertyType);if(hotel.roomType)facts.push(hotel.roomType);if(hotel.capacity)facts.push('up to '+hotel.capacity+' guests');if(hotel.address)facts.push(hotel.address);
  if(facts.length)card.append(paragraph(facts.join(' · '),'property-facts'));
  if(hotel.description)card.append(paragraph(hotel.description,'property-description'));
  const rate=hotel.nightlyPrice??hotel.nightlyRate??null,total=hotel.totalPrice??null,currency=hotel.currency||(hotel.nightlyRate!=null?'INR':null),nights=Math.max(1,(Date.parse(checkOut)-Date.parse(checkIn))/86400000);
  if(hotel.displayPrice!=null){card.append(paragraph('Provider displayed price for stay: '+money(hotel.displayPrice,currency)+(total!=null?' · full expected total: '+money(total,currency):'')+(hotel.basePrice!=null?' · base before charges: '+money(hotel.basePrice,currency):''),'price-details'));if(Array.isArray(hotel.charges)&&hotel.charges.length)card.append(paragraph('Provider returned additional charge details. The final amount and payment timing must be checked during a supported order review.','data-note'))}
  else if(total!=null){card.append(paragraph('Total for selected stay: '+money(total,currency)+(hotel.basePrice!=null?' · base before charges '+money(hotel.basePrice,currency):''),'price-details'))}
  if(rate!=null)card.append(paragraph(money(rate,currency)+' per night'+(hotel.roomsAvailable!=null?' · '+hotel.roomsAvailable+' rooms available for dates':'')+(hotel.rating!=null?' · ★ '+hotel.rating+(hotel.reviewCount?' ('+hotel.reviewCount+' reviews)':'') :' · rating unavailable'),'price-details'));
  else if(total==null)card.append(paragraph('Price not supplied for this listing.','price-details'));
  if(Array.isArray(hotel.amenities)&&hotel.amenities.length)card.append(paragraph(hotel.amenities.join(' · '),'amenities'));
  const sourceLine='Source: '+source+(hotel.retrievedAt?' · checked '+new Date(hotel.retrievedAt).toLocaleString():'');card.append(paragraph(sourceLine,'data-note'));if(hotel.sourceNote)card.append(paragraph(hotel.sourceNote,'data-note'));
  if(hotel.dataSource==='internal'&&hotel.bookable)card.append(paragraph('Local Koolkarni Trips room inventory was checked for these dates. This is an internal reservation, not an external hotel booking.','data-note'));
  else if(hotel.dataSource==='operator'&&hotel.bookable)card.append(paragraph('Approved operator inventory was checked for these dates. Reservation handling remains within Koolkarni Trips.','data-note'));
  else if(hotel.availabilityVerified)card.append(paragraph('Availability was returned by '+(hotel.provider||'the accommodation provider')+' for these dates. Recheck price and availability before ordering.','data-note'));
  else if(!hotel.bookable)card.append(paragraph('Directory record only. Dates, price, room availability and booking are not verified.','data-note'));
  if(hotel.bookable&&['operator','internal'].includes(hotel.dataSource)){
   const info=appendText(card,'p',(hotel.roomType||'Room')+' · '+money(hotel.nightlyRate,'INR')+'/night · '+hotel.roomsAvailable+' room(s) currently listed for dates');info.className='price-details';
   const button=document.createElement('button');button.type='button';button.textContent='Continue to checkout';button.onclick=()=>{const p=new URLSearchParams({type:'hotel',hotelId:String(hotel.id),roomTypeId:String(hotel.roomTypeId),destination:destination,checkIn:checkIn,checkOut:checkOut,rooms:String(rooms),guests:String(guests)});location.href='checkout.html?'+p};card.append(button)
  }
  const map=document.createElement('a');map.href=hotel.mapsUrl||'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent([hotel.name,hotel.address||'',destination].filter(Boolean).join(', '));map.target='_blank';map.rel='noopener noreferrer';map.textContent='View on Google Maps';card.append(map);
  return card
 }
 async function load(){
  if(!query.has('checkIn'))return;
  status.textContent='Checking local accommodation inventory…';results.replaceChildren();
  try{const response=await fetch('/api/v1/hotels?'+query),data=await response.json();if(!response.ok){status.textContent=data.error||'Stay search is unavailable.';return}
   const hotels=data.hotels||[],bookable=hotels.filter(x=>x.bookable).length,providerVerified=hotels.filter(x=>x.availabilityVerified&&!['internal','operator'].includes(x.dataSource)).length,localChecked=hotels.filter(x=>x.dataSource==='internal'&&x.availabilityVerified).length;
   status.textContent=hotels.length?`${hotels.length} accommodation option(s) · ${bookable} date-checked room option(s) · ${localChecked} local catalogue checks · ${providerVerified} provider-verified offer(s).`:(data.message||'No room inventory matched those dates and guest requirements.');
   hotels.forEach(item=>results.append(cardFor(item,$('destination').value,$('checkIn').value,$('checkOut').value,$('rooms').value,$('guests').value)));
   if(!hotels.length){const empty=document.createElement('article');empty.className='property empty-state';empty.append(paragraph(data.provider?.warning||'No verified room availability or price was found for this destination and date range. Try nearby dates or another destination.'));results.append(empty)}
   if(data.catalogNotice)results.prepend(paragraph(data.catalogNotice,'catalog-notice'));
   if(data.availabilityNote)results.append(paragraph(data.availabilityNote+' '+(data.osmAttribution||''),'data-note'));
   if(data.filtersNote)results.append(paragraph(data.filtersNote,'data-note'));
   if(data.provider?.warning)status.append(document.createTextNode(' '+data.provider.warning));
  }catch{status.textContent='Could not load stay information. Please try again.'}
 }
 load();
})();
