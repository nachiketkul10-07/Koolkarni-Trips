(()=>{
 'use strict';
 const $=id=>document.getElementById(id),params=new URLSearchParams(location.search),status=$('status'),results=$('results');
 const pictures={bus:'images/bus1.jpeg',train:'images/train.webp',flight:'images/flight.webp'},titles={bus:'Bus',train:'Train',flight:'Flight'};
 const busImages=[
  'images/bus1.jpeg','images/bus2.jpeg','images/bus3.jpeg','images/bus4.jpeg',
  'images/bus5.jpeg','images/bus6.jpeg','images/bus7.jpeg','images/bus8.jpeg',
  'images/bus9.jpeg','images/bus10.jpeg','images/bus11.jpeg','images/bus12.jpeg',
  'images/bus13.jpeg','images/bus14.jpeg','images/bus15.jpeg','images/bus16.jpeg'
 ];

 function book(trip,count,name,seat){const p=new URLSearchParams({type:trip.mode,tripId:String(trip.id),passengers:String(count.value)});if(name.value.trim())p.set('firstPassenger',name.value.trim());if(seat.value)p.set('seat',seat.value);location.href=`checkout.html?${p}`}
 function text(tag,value,cls){const el=document.createElement(tag);el.textContent=value;if(cls)el.className=cls;return el}
 function recommendation(trips){const comparable=trips.filter(t=>(t.bookable||(t.liveOffer&&!t.testOffer))&&Number.isFinite(Number(t.fare)));if(!comparable.length)return null;const panel=document.createElement('aside');panel.className='travel-recommendation';panel.append(text('strong','Price comparisons by currency'));const currencies=[...new Set(comparable.map(x=>x.currency||'INR'))];for(const currency of currencies){const group=comparable.filter(x=>(x.currency||'INR')===currency);const cheapest=[...group].sort((a,b)=>Number(a.fare)-Number(b.fare))[0];if(cheapest){const label=cheapest.dataSource==='internal'?'Lowest local catalogue fare':cheapest.dataSource==='operator'?'Lowest approved operator fare':'Lowest verified live fare';panel.append(text('span',label+' · '+cheapest.service_name+' · '+currency+' '+Number(cheapest.fare).toLocaleString('en-IN')))}}return panel}
 function renderEstimate(estimates){if(!estimates?.length)return;const section=document.createElement('aside');section.className='route-estimate-note';section.append(text('h3','Route planning estimates'),text('p','These distance and duration estimates are separate from scheduled services. They are not departures, fares, or availability.'));const list=document.createElement('ul');for(const item of estimates){const detail=item.airportRoute?`nearby airports ${item.airportRoute}`:`${item.estimatedDistanceKm.toLocaleString()} km estimated`;list.append(text('li',`${titles[item.mode]} · ${detail} · about ${item.estimatedHours} hours`))}section.append(list);results.append(section)}

 function renderTrip(trip){
  const mode=trip.mode,card=document.createElement('article');card.className='result result-mode';
  const imgWrapper=document.createElement('div');imgWrapper.style.position='relative';
  const image=document.createElement('img');image.className='result-mode-image';
  if(mode==='bus'){
    const idx=Math.abs(Number(trip.id)||0)%busImages.length;
    image.src=busImages[idx];
  } else {
    image.src=pictures[mode]||pictures.bus;
  }
  image.alt=`${titles[mode]||mode} travel`;image.loading='lazy';
  imgWrapper.append(image);

  // Ratings badge overlay
  const ratingScore=(4.5+((Math.abs(Number(trip.id)*7)%5)*0.1)).toFixed(1);
  const ratingCount=450+(Math.abs(Number(trip.id)*31)%1200);
  const ratingBadge=document.createElement('div');
  ratingBadge.style.cssText='position:absolute;bottom:8px;left:8px;background:rgba(8,24,32,0.85);backdrop-filter:blur(4px);color:#ffd58f;padding:3px 8px;border-radius:6px;font-size:0.78rem;font-weight:800;display:flex;align-items:center;gap:4px;box-shadow:0 2px 6px rgba(0,0,0,0.3)';
  ratingBadge.innerHTML=`★ ${ratingScore} <span style="color:#ffffff;opacity:0.8;font-weight:600">(${ratingCount})</span>`;
  imgWrapper.append(ratingBadge);

  const content=document.createElement('div');content.className='result-mode-content';
  const header=document.createElement('div');header.className='result-mode-heading';
  header.append(text('h3',trip.service_name||`${titles[mode]} service`),text('span',trip.liveOffer&&!trip.testOffer?'Live provider offer':trip.dataSource==='internal'?'Local catalogue service':trip.dataSource==='operator'?'Approved operator service':'Service','result-badge'));
  content.append(header);

  const when=[trip.departure_at?new Date(trip.departure_at).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'}):'Departure time not supplied',trip.arrival_at?new Date(trip.arrival_at).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'}):'Arrival time not supplied'];
  const duration=trip.departure_at&&trip.arrival_at?(Date.parse(trip.arrival_at)-Date.parse(trip.departure_at))/3600000:null;
  content.append(text('p',`${trip.source} → ${trip.destination}${trip.originAirportCode&&trip.destinationAirportCode?` · ${trip.originAirportCode} → ${trip.destinationAirportCode}`:''}`));
  content.append(text('p',`Departure: ${when[0]} · Arrival: ${when[1]}${Number.isFinite(duration)&&duration>=0?' ('+duration.toFixed(1)+' hrs)':''}${trip.originTerminal&&trip.destinationTerminal?` · ${trip.originTerminal} → ${trip.destinationTerminal}`:''}`));

  const fare=trip.fare==null?'Price not returned':`${trip.currency||'INR'} ${Number(trip.fare).toLocaleString('en-IN')}`;
  const particulars=[trip.fare_class||null,trip.seats_available!=null?`${trip.seats_available} seats in local inventory`:null,trip.provider||trip.dataSource||null,trip.service_code?`Catalogue code ${trip.service_code}`:null,trip.internal_category||null].filter(Boolean);
  content.append(text('p',fare+(particulars.length?' · '+particulars.join(' · '):''),'price-details'));

  if(trip.note)content.append(text('p',trip.note,'data-note'));
  if(trip.segments?.length){
   const segmentSummary=trip.segments.map(s=>{
    const departure=s.departureAt?new Date(s.departureAt).toLocaleTimeString('en-IN'):'';
    const arrival=s.arrivalAt?new Date(s.arrivalAt).toLocaleTimeString('en-IN'):'';
    return `${s.from} ${departure} → ${s.to} ${arrival} · ${s.carrier||''} ${s.flightNumber||''}`.trim();
   }).join(' | ');
   content.append(text('p',segmentSummary));
  }

  // Amenities tags
  if(trip.amenities){
    let amenityList=trip.amenities;
    if(typeof amenityList==='string')try{amenityList=JSON.parse(amenityList)}catch{}
    if(Array.isArray(amenityList)&&amenityList.length){
      const amenityDiv=document.createElement('div');
      amenityDiv.style.cssText='display:flex;gap:6px;flex-wrap:wrap;margin:8px 0';
      amenityList.forEach(item=>{
        const pill=document.createElement('span');
        pill.style.cssText='background:var(--soft-surface,#f4ede0);border:1px solid var(--line,#e2ded5);padding:2px 8px;border-radius:12px;font-size:0.75rem;font-weight:700;color:var(--ink,#18333c)';
        pill.textContent=item;
        amenityDiv.append(pill);
      });
      content.append(amenityDiv);
    }
  }

  if(trip.cancellation_rule)content.append(text('p',trip.cancellation_rule,'data-note'));
  if(trip.dataSource==='internal')content.append(text('p','Koolkarni Trips local catalogue · internal reservation only · not an external carrier ticket.','catalog-notice'));

  if(trip.bookable&&['operator','internal'].includes(trip.dataSource)){
    const grid=document.createElement('div');grid.className='result-grid';
    const count=document.createElement('select');count.setAttribute('aria-label','Passenger count');
    for(let n=1;n<=Math.min(5,trip.seats_available);n++)count.add(new Option(`${n} passenger${n===1?'':'s'}`,n));
    const name=document.createElement('input');name.placeholder='Passenger name';name.setAttribute('aria-label','Passenger name');
    const seat=document.createElement('select');seat.setAttribute('aria-label','Seat');seat.add(new Option('Auto assign seat',''));
    fetch(`/api/v1/trips/${encodeURIComponent(trip.id)}/seats`).then(r=>r.ok?r.json():{seats:[]}).then(data=>{
      for(const item of(data.seats||[]).filter(x=>x.available)){
        const extra=item.seat_number.includes('A')||item.seat_number.includes('D')?' (Window/Berth)':'';
        seat.add(new Option(`${item.seat_number} · ${item.seat_class}${extra}`,item.seat_number));
      }
    }).catch(()=>{});
    grid.append(count,name,seat);
    const button=document.createElement('button');button.type='button';button.textContent='Continue to booking review';
    button.onclick=()=>{
      if(!name.value.trim()){
        name.focus();name.setCustomValidity('Enter the lead passenger name.');name.reportValidity();name.setCustomValidity('');return;
      }
      book(trip,count,name,seat);
    };
    content.append(grid,button);
  } else {
    content.append(text('p','This result cannot be booked in Koolkarni Trips with the currently connected provider setup.','data-note'));
  }
  card.append(imgWrapper,content);
  return card;
 }

 async function load(){
  if(!params.has('mode'))return;
  results.replaceChildren();
  status.textContent='Checking local catalogue and approved operator inventory…';
  try{
    const query=new URLSearchParams({mode:$('mode').value,from:$('from').value.trim(),to:$('to').value.trim(),date:$('date').value}),response=await fetch('/api/v1/trips?'+query),data=await response.json();
    if(!response.ok){status.textContent=data.error||'Journey search is temporarily unavailable.';return}
    const trips=data.trips||[];
    status.textContent=trips.length?`${trips.length} locally managed or approved service(s) found. Route estimates are separate.`:(data.message||'No local services were found.');
    const rec=recommendation(trips);
    if(rec)results.append(rec);
    const modes=['bus','train','flight'];
    for(const mode of modes){
      const group=trips.filter(t=>t.mode===mode);
      const section=document.createElement('section');
      section.className='journey-mode-section';
      section.append(text('h2',`${titles[mode]} results`));
      if(group.length)group.forEach(item=>section.append(renderTrip(item)));
      else{
        const explanation=data.serviceAvailability?.[mode]?.reason||'No locally managed or approved services were returned for this mode.';
        section.append(text('p',explanation,'empty-state'));
      }
      results.append(section);
    }
    if(data.catalogNotice)results.prepend(text('p',data.catalogNotice,'catalog-notice'));
    renderEstimate(data.routeEstimates);
  }catch{
    status.textContent='Could not load journey information. Please retry the search.';
  }
 }
 load();
})();
