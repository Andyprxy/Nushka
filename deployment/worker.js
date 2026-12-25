// ADT 01 packages and ADT 03 custom bookings. Both secrets belong in Cloudflare's encrypted settings.
const origins = new Set(['https://afrikadzongatravel.co.za', 'https://www.afrikadzongatravel.co.za']);
const bookingURL = 'https://engine.automania.cloud/webhook/adt-booking';
const verifyURL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

// Generated from the website catalogue. Amounts in ZAR cents.
const packages = [
  {
    "published": true,
    "year": 2027,
    "supplement": 0,
    "threshold": 0,
    "discount": 0,
    "transport": "Return road transport",
    "country": "Namibia",
    "theme": "Desert",
    "nights": 5,
    "dates": [
      "2027-09-22",
      "2027-11-24",
      "2027-12-16"
    ],
    "id": "namibia-via-botswana",
    "name": "Namibia via Botswana",
    "image": "namibia",
    "places": [
      "Botswana",
      "Windhoek",
      "Swakopmund",
      "Walvis Bay"
    ],
    "family": "namibia",
    "variant": "Road via Botswana",
    "price": 1050000,
    "deposit": 100000,
    "nonRefundable": true,
    "pickups": [
      "Johannesburg",
      "Pretoria",
      "Midrand"
    ],
    "description": "Cross Botswana by road, stop in Windhoek and spend two nights on Namibia’s Atlantic coast in Swakopmund.",
    "includes": "One night in Botswana, one in Windhoek and two in Swakopmund, daily breakfast, a Swakopmund city tour, marine aquarium and a day trip to Walvis Bay",
    "excludes": "Other meals, drinks, camel rides, dune quad biking, the flamingo lake visit and the Sandwich Harbour tour cost extra.",
    "note": "The six-day itinerary lists four nights of accommodation. Check the overnight travel arrangements with the desk before paying.",
    "highlight": "Swakopmund & Walvis Bay"
  },
  {
    "published": true,
    "year": 2027,
    "supplement": 0,
    "threshold": 0,
    "discount": 0,
    "transport": "Return road transport",
    "country": "Lesotho",
    "theme": "Snow",
    "pickups": [
      "Hatfield Engen, Pretoria",
      "Montecasino, Johannesburg",
      "Sasolburg",
      "Bethlehem"
    ],
    "deposit": 50000,
    "nonRefundable": true,
    "excludes": "Snowboarding, bum boarding and tubing are at your own cost.",
    "id": "lesotho-snow-day",
    "name": "Lesotho Snow Day",
    "image": "snowday",
    "places": [
      "Afriski"
    ],
    "family": "lesotho",
    "variant": "Snow day trip",
    "dates": [
      "2027-06-26",
      "2027-07-03",
      "2027-07-24",
      "2027-07-31",
      "2027-08-07",
      "2027-08-14"
    ],
    "nights": 0,
    "price": 195000,
    "childPrice": 180000,
    "description": "Take the family to the snow at Afriski and return the same day. Bring warm layers and choose your activities on arrival.",
    "includes": "Tourism levy, breakfast snacks and Afriski entrance fee",
    "highlight": "Afriski entry & breakfast snacks",
    "note": "The travel desk will confirm eligibility for the children’s fare."
  },
  {
    "published": true,
    "year": 2027,
    "supplement": 0,
    "threshold": 0,
    "discount": 0,
    "transport": "Return road transport",
    "id": "durban-vacation",
    "name": "Durban Vacation",
    "image": "durban",
    "country": "South Africa",
    "places": [
      "Durban"
    ],
    "theme": "Beach",
    "dates": [
      "2027-03-19",
      "2027-03-26",
      "2027-06-25",
      "2027-08-06",
      "2027-09-23",
      "2027-11-05",
      "2027-12-16"
    ],
    "nights": 3,
    "price": 450000,
    "deposit": 50000,
    "nonRefundable": true,
    "description": "Head to the KwaZulu-Natal coast for three nights in Durban and see the city from the water on a harbour cruise.",
    "includes": "Three nights of accommodation, daily breakfast and a harbour cruise",
    "excludes": "Wine tasting, uShaka Marine World, Kwa Max, the Moses Mabhida tour, other meals and drinks cost extra.",
    "highlight": "Harbour cruise & breakfast"
  },
  {
    "published": true,
    "year": 2027,
    "supplement": 0,
    "threshold": 0,
    "discount": 0,
    "transport": "Return flights from OR Tambo",
    "id": "mauritius-island-escape",
    "name": "Mauritius Island Escape",
    "country": "Mauritius",
    "places": [
      "Port Louis",
      "Chamarel"
    ],
    "image": "mauritius",
    "theme": "Beach",
    "dates": [
      "2027-09-27"
    ],
    "price": 2500000,
    "deposit": 250000,
    "nights": 5,
    "description": "Fly from Johannesburg for five nights by the Indian Ocean, with sightseeing in Port Louis and Chamarel.",
    "includes": "Five nights in a hotel, two sharing, daily breakfast, return airport transfers in Mauritius and sightseeing in Port Louis and Chamarel",
    "excludes": "The Île aux Cerfs boat trip, catamaran cruise and snorkelling are optional and cost extra.",
    "note": "Monthly instalments are available after the deposit.",
    "highlight": "Hotel & airport transfers"
  },
  {
    "published": true,
    "year": 2027,
    "supplement": 0,
    "threshold": 0,
    "discount": 0,
    "transport": "Return road transport",
    "country": "Eswatini",
    "theme": "Festival",
    "nights": 2,
    "family": "bushfire",
    "title": "MTN Bushfire Festival",
    "image": "bushfire-camp",
    "dates": [
      "2027-05-28"
    ],
    "deposit": 75000,
    "description": "Spend the weekend in Eswatini for MTN Bushfire, with a cultural tour and a choice of camping or a lodge.",
    "excludes": "Festival tickets are excluded. Arrange your own admission.",
    "id": "bushfire-camping",
    "name": "MTN Bushfire · Tent only",
    "variant": "Tent without ticket",
    "price": 599900,
    "highlight": "Bring your own festival ticket",
    "includes": "Two nights in a tent, daily breakfast, one dinner and an Eswatini cultural tour"
  },
  {
    "published": true,
    "year": 2027,
    "supplement": 0,
    "threshold": 0,
    "discount": 0,
    "transport": "Return road transport",
    "country": "Eswatini",
    "theme": "Festival",
    "nights": 2,
    "family": "bushfire",
    "title": "MTN Bushfire Festival",
    "image": "bushfire-camp",
    "dates": [
      "2027-05-28"
    ],
    "deposit": 75000,
    "description": "Spend the weekend in Eswatini for MTN Bushfire, with a cultural tour and a choice of camping or a lodge.",
    "excludes": "Check with the travel desk for meal and activity costs outside the package.",
    "id": "bushfire-tent-ticket",
    "name": "MTN Bushfire · Tent + ticket",
    "variant": "Tent + Main Arena ticket",
    "price": 800000,
    "highlight": "Main Arena ticket included",
    "includes": "Daily breakfast, one dinner and an Eswatini cultural tour, two nights in a tent and a Main Arena festival ticket"
  },
  {
    "published": true,
    "year": 2027,
    "supplement": 0,
    "threshold": 0,
    "discount": 0,
    "transport": "Return road transport",
    "country": "Eswatini",
    "theme": "Festival",
    "nights": 2,
    "family": "bushfire",
    "title": "MTN Bushfire Festival",
    "image": "bushfire",
    "dates": [
      "2027-05-28"
    ],
    "deposit": 75000,
    "description": "Spend the weekend in Eswatini for MTN Bushfire, with a cultural tour and a choice of camping or a lodge.",
    "excludes": "Check with the travel desk for meal and activity costs outside the package.",
    "id": "bushfire-lodge-ticket",
    "name": "MTN Bushfire · Lodge + ticket",
    "variant": "Lodge + Main Arena ticket",
    "price": 899900,
    "highlight": "Main Arena ticket included",
    "includes": "Daily breakfast, one dinner and an Eswatini cultural tour, two nights in a lodge and a Main Arena festival ticket"
  },
  {
    "published": true,
    "year": 2027,
    "supplement": 0,
    "threshold": 0,
    "discount": 0,
    "transport": "Return road transport",
    "country": "Lesotho",
    "theme": "Snow",
    "pickups": [
      "Hatfield Engen, Pretoria",
      "Montecasino, Johannesburg",
      "Sasolburg",
      "Bethlehem"
    ],
    "deposit": 50000,
    "nonRefundable": true,
    "excludes": "Snowboarding, bum boarding and tubing are at your own cost.",
    "id": "lesotho-afriski",
    "name": "Afriski Overnight Tour",
    "image": "afriski",
    "places": [
      "Afriski"
    ],
    "family": "lesotho",
    "variant": "Afriski overnight",
    "dates": [
      "2027-06-26",
      "2027-07-03",
      "2027-07-17",
      "2027-07-31",
      "2027-08-07",
      "2027-08-14"
    ],
    "nights": 1,
    "price": 350000,
    "description": "Explore Afriski in the Maluti Mountains on an overnight trip to Lesotho.",
    "includes": "Tourism levy, one night of accommodation, one breakfast and Afriski entrance fee",
    "highlight": "Afriski entry & breakfast"
  },
  {
    "published": true,
    "year": 2027,
    "supplement": 0,
    "threshold": 0,
    "discount": 0,
    "transport": "Return flights",
    "country": "Namibia",
    "theme": "Desert",
    "nights": 5,
    "dates": [
      "2027-09-22",
      "2027-11-24",
      "2027-12-16"
    ],
    "id": "namibia-by-air",
    "name": "Namibia by Air",
    "image": "walvis",
    "places": [
      "Swakopmund",
      "Walvis Bay"
    ],
    "family": "namibia",
    "variant": "Fly to Namibia",
    "price": 1450000,
    "deposit": 150000,
    "description": "Fly to Namibia for five nights, explore Swakopmund and look for flamingos on a day trip to Walvis Bay.",
    "includes": "Five nights of accommodation, daily breakfast, Swakopmund, a day trip to Walvis Bay, flamingo viewing and a waterfront visit",
    "excludes": "Quad biking, camel rides, boat cruises, desert 4×4 excursions, other meals and drinks cost extra.",
    "highlight": "Walvis Bay & flamingo viewing"
  },
  {
    "published": true,
    "year": 2027,
    "supplement": 0,
    "threshold": 0,
    "discount": 0,
    "transport": "Return road transport",
    "country": "Lesotho",
    "theme": "Snow",
    "pickups": [
      "Hatfield Engen, Pretoria",
      "Montecasino, Johannesburg",
      "Sasolburg",
      "Bethlehem"
    ],
    "deposit": 75000,
    "nonRefundable": true,
    "excludes": "Other meals and drinks are at your own cost.",
    "id": "lesotho-snowcation",
    "name": "Lesotho Snowcation",
    "image": "snowcation",
    "places": [
      "Afriski",
      "Clarens"
    ],
    "family": "lesotho",
    "variant": "Snowcation & Clarens",
    "dates": [
      "2027-06-25",
      "2027-07-02",
      "2027-07-23",
      "2027-07-30",
      "2027-08-06",
      "2027-08-13"
    ],
    "nights": 2,
    "price": 550000,
    "description": "Combine a day on the snow at Afriski with a half-day tour in Clarens and the sandstone cliffs of Golden Gate.",
    "includes": "Two nights of accommodation, daily breakfast, a day trip to Afriski including entry, a half-day Clarens tour and Golden Gate Highlands National Park",
    "highlight": "Afriski, Clarens & Golden Gate"
  },
  {
    "country": "Mozambique",
    "theme": "Beach",
    "year": 2027,
    "threshold": 10,
    "discount": 5,
    "supplement": 75000,
    "published": true,
    "dates": [
      "2027-01-22",
      "2027-01-29",
      "2027-02-26",
      "2027-03-26",
      "2027-04-23",
      "2027-05-28",
      "2027-06-25",
      "2027-07-23",
      "2027-08-27",
      "2027-09-24",
      "2027-10-29",
      "2027-11-26",
      "2027-12-24"
    ],
    "transport": "Return road transport",
    "includes": "Accommodation, daily breakfast, Maputo city tour, local markets, South Beach and a nightclub experience",
    "excludes": "Lunch, dinner, drinks and optional activities are at your own cost.",
    "id": "maputo-ponta",
    "places": [
      "Maputo",
      "Ponta D’Ouro"
    ],
    "name": "Maputo & Ponta D’Ouro",
    "image": "ponta",
    "price": 385000,
    "deposit": 50000,
    "nights": 2,
    "description": "Spend Friday to Sunday exploring Maputo and the beaches of Ponta D’Ouro."
  },
  {
    "country": "Mozambique",
    "theme": "Beach",
    "year": 2027,
    "threshold": 10,
    "discount": 5,
    "supplement": 75000,
    "published": true,
    "dates": [
      "2027-01-22",
      "2027-01-29",
      "2027-02-26",
      "2027-03-26",
      "2027-04-23",
      "2027-05-28",
      "2027-06-25",
      "2027-07-23",
      "2027-08-27",
      "2027-09-24",
      "2027-10-29",
      "2027-11-26",
      "2027-12-24"
    ],
    "transport": "Return road transport",
    "includes": "Accommodation, daily breakfast, Maputo city tour, local markets, South Beach and a nightclub experience",
    "excludes": "Lunch, dinner, drinks and optional activities are at your own cost.",
    "id": "mozambique-trio",
    "places": [
      "Maputo",
      "Bilene",
      "Ponta D’Ouro"
    ],
    "name": "Maputo, Bilene & Ponta D’Ouro",
    "image": "coast",
    "price": 550000,
    "deposit": 75000,
    "nights": 3,
    "description": "Make a long weekend of it, from Friday to Monday, with stops in Maputo, Bilene and Ponta D’Ouro."
  },
  {
    "country": "Mozambique",
    "theme": "Beach",
    "year": 2027,
    "threshold": 10,
    "discount": 5,
    "supplement": 75000,
    "published": true,
    "dates": [],
    "transport": "To be confirmed",
    "includes": "Two nights on a sharing basis",
    "excludes": "Ask the team about dates, deposits and what is included.",
    "id": "maputo-bilene",
    "places": [
      "Maputo",
      "Bilene"
    ],
    "name": "Maputo & Bilene",
    "image": "bilene",
    "price": 485000,
    "deposit": null,
    "nights": 2,
    "description": "A two-night getaway to the capital and the lagoon at Bilene."
  },
  {
    "country": "Mozambique",
    "theme": "Beach",
    "year": 2026,
    "threshold": 10,
    "discount": 5,
    "supplement": 75000,
    "published": true,
    "dates": [
      "2026-12-30"
    ],
    "transport": "Return transport",
    "includes": "Three nights’ accommodation, daily breakfast, Maputo city tour, South Beach, the beach lagoon and Coco Beach",
    "excludes": "Ask for the full list of exclusions.",
    "id": "new-year-bilene",
    "places": [
      "Maputo",
      "Bilene"
    ],
    "name": "New Year in Maputo & Bilene",
    "image": "bilene",
    "nights": 3,
    "price": 650000,
    "deposit": 75000,
    "description": "Welcome 2027 with one night in Maputo and two in Bilene."
  },
  {
    "country": "Mozambique",
    "theme": "Beach",
    "year": 2026,
    "threshold": 10,
    "discount": 5,
    "supplement": 75000,
    "published": true,
    "dates": [
      "2026-12-31"
    ],
    "transport": "Return transport",
    "includes": "Three nights’ accommodation, daily breakfast, Maputo city tour, local markets, a nightclub experience and South Beach",
    "excludes": "Lunch, dinner and drinks are at your own cost.",
    "id": "new-year-ponta",
    "places": [
      "Maputo",
      "Ponta D’Ouro",
      "Macaneta"
    ],
    "name": "New Year in Maputo & Ponta D’Ouro",
    "image": "ponta",
    "nights": 3,
    "price": 550000,
    "deposit": 75000,
    "description": "Ring in 2027 with day trips to Ponta D’Ouro and Macaneta Beach."
  }
];
function price(p, count, rooms = 0, children = 0) {
  if (
    !Number.isInteger(count) ||
    count < 1 ||
    count > 999 ||
    !Number.isInteger(rooms) ||
    rooms < 0 ||
    rooms > count || (rooms > 0 && !p.supplement) ||
    !Number.isInteger(children) || children < 0 || children > count ||
    (children > 0 && !p.childPrice)
  )
    throw Error("Check traveller numbers and room options.");
  const base = (count - children) * p.price + children * (p.childPrice || 0),
    discount = p.discount && count >= p.threshold ? Math.round((base * p.discount) / 100) : 0,
    extra = rooms * p.nights * p.supplement,
    total = base - discount + extra,
    deposit = p.deposit == null ? null : p.deposit * count;
  return { base, discount, extra, total, deposit };
}
function quoteBooking(b) {
  const p = packages.find(item=>item.published && item.id===b.packageId);
  const today = new Date(Date.now()+7200000).toISOString().slice(0,10);
  if (b.kind!=="booking" || !p?.deposit || !p.dates.includes(b.date) || b.date<today)
    throw Error("Unknown package or departure.");
  if ((p.pickups && !p.pickups.includes(b.pickup)) || (!p.pickups && b.pickup != null))
    throw Error("Invalid pickup point.");
  if (p.childPrice && !Number.isInteger(b.children)) throw Error("Missing child count.");
  if (!p.childPrice && b.children != null) throw Error("No separate child fare.");
  if (!["Flexible","Twin sharing","Double sharing"].includes(b.stay) || (!p.supplement && b.stay!=="Flexible"))
    throw Error("Invalid accommodation option.");
  return {p,...price(p, b.count, b.rooms, b.children)};
}

async function readBody(request) {
  if (!request.body) throw Error();
  const reader = request.body.getReader();
  const decoder = new TextDecoder('utf-8', {fatal:true});
  let bytes = 0, text = '';
  for (;;) {
    const {value, done} = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > 8192) { await reader.cancel(); throw Error(); }
    text += decoder.decode(value,{stream:true});
  }
  return JSON.parse(text + decoder.decode());
}

function common(b) {
  if (!b || b.consent !== 'on') return null;
  const {submission,date,count,name,email,mobile,notes=''} = b;
  const strings = [submission,date,name,email,mobile,notes];
  if (strings.some(v=>typeof v !== 'string' || /[\x00-\x1f\x7f]/.test(v))) return null;
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(submission)
    || !/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(Date.parse(date))
    || new Date(date).toISOString().slice(0,10) !== date
    || date < new Date(Date.now()+7200000).toISOString().slice(0,10)
    || !Number.isInteger(count) || count<1 || count>999
    || name.trim().length<2 || name.length>100 || notes.length>600
    || email.length>160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || !/^\+?[0-9 ]{8,18}$/.test(mobile) || mobile.replace(/\D/g,'').length<8) return null;
  // ADT 01 must verify package availability and calculate prices itself.
  return {submission,date,count,
    name:name.trim(),email,mobile,notes:notes.trim(),consent:'on'};
}

function booking(b) {
  const fields=common(b);
  if (!fields || b.kind!=='booking' || typeof b.packageId!=='string' || !/^[a-z0-9-]{1,80}$/.test(b.packageId)
      || !Number.isInteger(b.rooms) || b.rooms<0 || b.rooms>b.count
      || !['Twin sharing','Double sharing','Flexible'].includes(b.stay)) return null;
  // Use the shared price and date rules to reject invalid selections here.
  // ADT 01 still owns availability, authoritative totals and persistence.
  try { quoteBooking(b); } catch { return null; }
  const clean={...fields,kind:'booking',packageId:b.packageId,rooms:b.rooms,stay:b.stay};
  if (b.pickup != null) clean.pickup=b.pickup;
  if (b.children != null) clean.children=b.children;
  return clean;
}

function custom(b) {
  if (typeof b.destination !== 'string' || !b.destination.trim() || b.destination.length>200 ||
      typeof b.interests !== 'string' || !b.interests.trim() || b.interests.length>500 ||
      /[\x00-\x1f\x7f]/.test(b.interests+b.destination) ||
      typeof b.duration !== 'string' || !/^[1-9]\d{0,2}$/.test(b.duration) || Number(b.duration)>365 ||
      !['Flexible','Hotel','Self-catering','Lodge'].includes(b.stay) ||
      !['Flexible','Under R3,000','R3,000 – R5,000','R5,001 – R10,000','Over R10,000'].includes(b.budget)) return null;
  const fields=common(b);
  if (!fields) return null;
  return {...fields,kind:'enquiry',rooms:0,stay:b.stay,destination:b.destination.trim(),
    interests:b.interests.trim(),duration:b.duration,budget:b.budget};
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const headers = {'Cache-Control':'no-store','Vary':'Origin','X-Content-Type-Options':'nosniff'};
    const reply = (status,body)=>Response.json(body,{status,headers});
    const fail = (status,error)=>reply(status,{success:false,error});
    if (url.pathname==='/' && request.method==='GET') return reply(200,{service:'ADT booking gateway'});
    if (url.pathname!=='/api/booking' || url.search) return fail(404,'Unknown route');
    const origin=request.headers.get('Origin');
    if (!origins.has(origin)) return fail(403,'Origin denied');
    headers['Access-Control-Allow-Origin']=origin;
    if (request.method==='OPTIONS') return new Response(null,{status:204,headers:{
      ...headers,'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'Content-Type'
    }});
    if (request.method!=='POST') return fail(405,'POST required');
    const key=env['X-ADT-API-Key'];
    if (!key || !env.TURNSTILE_SECRET) return fail(503,'Booking temporarily unavailable');
    if (request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase()!=='application/json')
      return fail(415,'JSON required');
    let b;
    try { b=await readBody(request); } catch { return fail(400,'Invalid request'); }
    const isCustom=b?.kind==='enquiry';
    const payload=isCustom ? custom(b) : booking(b);
    if (!payload) return fail(422,'Check booking details');
    const token=b['cf-turnstile-response'];
    if (typeof token!=='string'||!token.trim()||token.length>2048) return fail(403,'Verification required');
    try {
      const check=await fetch(verifyURL,{method:'POST',redirect:'error',signal:AbortSignal.timeout(4500),
        body:new URLSearchParams({secret:env.TURNSTILE_SECRET,response:token})});
      if (!check.ok) throw Error();
      const proof=await check.json();
      if (proof.success!==true || proof.hostname!==new URL(origin).hostname || proof.action!==(isCustom ? 'custom_trip' : 'booking'))
        return fail(403,'Verification failed');
    } catch { return fail(503,'Verification unavailable'); }
    try {
      const result=await fetch(isCustom ? 'https://engine.automania.cloud/webhook/adt-enquiry' : bookingURL,{method:'POST',redirect:'error',signal:AbortSignal.timeout(16000),
        headers:{'Content-Type':'application/json','X-ADT-API-Key':key},body:JSON.stringify(payload)});
      if (!result.ok) throw Error();
      let data=await result.json();
      if (Array.isArray(data) && data.length===1) data=data[0];
      if (!data || data.error || data.success===false || data.persisted!==true ||
          data.submission!==payload.submission || typeof data.ref!=='string' ||
          !/^(AD [0-9]{4}|ADT-\d{4}-\d+)$/.test(data.ref)) throw Error();
      return reply(200,{persisted:true,submission:payload.submission,ref:data.ref});
    } catch { return fail(502,'Booking not confirmed. Check with the travel desk before retrying.'); }
  }
};
