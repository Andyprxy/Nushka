// Run with Node 22+ from the repository root. No requests leave this process.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import worker from "./worker.js";
import { packages,paths } from "../assets/js/config.js";
import { price } from "../assets/js/pricing.js";
const catalogue = JSON.parse(readFileSync(new URL("booking-catalogue.json",import.meta.url)));
assert.deepEqual(packages,catalogue);
const calculate = new Function("$input",readFileSync(new URL("adt01-pricing.js",import.meta.url),"utf8"));
const env={"X-ADT-API-Key":"mock-only",TURNSTILE_SECRET:"mock-only"};
const origin="https://www.afrikadzongatravel.co.za";
const sample={
  mobile:"+27111111111",email:"test@example.com",name:"Test traveller",consent:"on",
  kind:"booking",stay:"Flexible",count:2,rooms:0,notes:"",
  "cf-turnstile-response":"booking",
};
const post = (body,site=origin) => worker.fetch(new Request(paths["booking/create"], {
  method:"POST",headers:{Origin:site,"Content-Type":"application/json"},body:JSON.stringify(body)
}),env);
let badRef=false, webhookCalls=0;
globalThis.fetch=async(url,options)=>{
  if(url==="https://challenges.cloudflare.com/turnstile/v0/siteverify")
    return Response.json({success:true,hostname:new URL(origin).hostname,action:options.body.get("response")});
  assert.equal(url,"https://engine.automania.cloud/webhook/adt-booking");
  assert.equal(options.headers["X-ADT-API-Key"],"mock-only");
  const body=JSON.parse(options.body);
  assert(!("cf-turnstile-response" in body) && !("price" in body) && !("total" in body));
  const [{json:{booking}}] = calculate({all:()=>[{json:{body}}]});
  const p=packages.find(item=>item.id===body.packageId);
  const expected=price(p,body.count,body.rooms,body.children);
  assert.equal(booking.total,expected.total);
  assert.equal(booking.deposit,expected.deposit);
  if(p.childPrice)assert.equal(booking.total,375000);
  webhookCalls++;
  return Response.json({persisted:true,ref:"AD 1234",submission:badRef?"mismatch":body.submission});
};
const today=new Date(Date.now()+7200000).toISOString().slice(0,10);
let tested=0,example;
for(const p of packages){
  for(const date of p.dates.filter(d=>d>=today)){
    const data={...sample,packageId:p.id,date,submission:crypto.randomUUID(),price:1,total:1};
    if(p.childPrice)data.children=1;
    if(p.pickups)data.pickup=p.pickups[0];
    const response=await post(data);
    assert.equal(response.status,200,p.id+" "+date);
    assert.deepEqual(await response.json(),{persisted:true,ref:"AD 1234",submission:data.submission});
    example=data;
    tested++;
  }
}
assert(tested>0,"The catalogue needs future departures.");
assert.equal((await post({...example,date:"2001-01-01"})).status,422);
assert.equal((await post({...example,children:3})).status,422);
assert.equal((await post({...example,packageId:"not-listed"})).status,422);
assert.equal((await post({...example,rooms:10})).status,422);
assert.equal((await post({...example,"cf-turnstile-response":"custom_trip"})).status,403);
assert.equal((await post(example,"https://example.com")).status,403);
assert.equal(tested,webhookCalls);
badRef=true;
assert.equal((await post(example)).status,502);
console.log("Passed",tested,"upcoming package departures plus validation and reference checks. All external responses were simulated.");

