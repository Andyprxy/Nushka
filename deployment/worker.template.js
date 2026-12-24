// ADT 01 packages and ADT 03 custom bookings. Both secrets belong in Cloudflare's encrypted settings.
const origins = new Set(['https://afrikadzongatravel.co.za', 'https://www.afrikadzongatravel.co.za']);
const bookingURL = 'https://engine.automania.cloud/webhook/adt-booking';
const verifyURL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

// CATALOGUE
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
