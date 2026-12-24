// Run from the repository root with Node.js 22+ after changing package data.
import { packages } from "../assets/js/config.js";
import { price } from "../assets/js/pricing.js";
import { readFileSync,writeFileSync } from "node:fs";
const file = name=>new URL(name,import.meta.url);
const data = JSON.stringify(packages,null,2);
if(new Set(packages.map(p=>p.id)).size!==packages.length) throw Error("Duplicate package IDs");
writeFileSync(file("booking-catalogue.json"),data+"\n");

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
const common = `// Generated from the website catalogue. Amounts in ZAR cents.
const packages = ${data};
${price.toString()}
${quoteBooking.toString()}
`;
const logic = `
// n8n Code node in Run Once for All Items mode. Keep existing auth, duplicate
// checks, capacity, row persistence and response mapping around this step.
return $input.all().map((item,index) => {
  const b = item.json.body ?? item.json;
  const quote = quoteBooking(b);
  return {json:{...item.json, booking:{...b,...quote}},pairedItem:{item:index}};
});
`;
writeFileSync(file("adt01-pricing.js"), common+logic);
const template = readFileSync(file("worker.template.js"),"utf8");
writeFileSync(file("worker.js"),template.replace("// CATALOGUE",()=>common));

