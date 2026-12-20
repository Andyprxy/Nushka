import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import fs from "node:fs";
const db = new PGlite();
for (const name of ["schema", "fixtures"])
  await db.exec(
    fs.readFileSync(new URL(name + ".sql", import.meta.url), "utf8"),
  );
const data = {
  submission: crypto.randomUUID(),
  packageId: "maputo-ponta",
  name: "Test Guest",
  email: "test@example.com",
  mobile: "0000000000",
  date: "2027-02-12",
  count: 10,
  rooms: 1,
  stay: "Twin sharing",
  consent: "on",
};
const create = async (d, k = "booking") =>
  (
    await db.query("select submit_request($1,$2) as result", [
      k,
      JSON.stringify(d),
    ])
  ).rows[0].result.ref;
const r = await create(data);
assert.equal(r, await create(data));
const run = (s) => db.exec(s);
const value = async (s) => Object.values((await db.query(s)).rows[0])[0];
assert.equal(Number(await value("select total from bookings")), 3807500);
assert.equal(await value("select count(*) from notification_events"), 2);
const approve = (ref) =>
  run(`select change_status('${ref}','Confirmed',true,'operator')`);
const r2 = await create({ ...data, submission: crypto.randomUUID() });
for (const ref of [r, r2]) {
  await run(
    `select record_payment('${ref}','${ref}',500000,'EFT',current_date,'sample','desk')`,
  );
  await assert.rejects(approve(ref));
  await run(`select verify_payment('${ref}','desk')`);
  await assert.rejects(run(`select verify_payment('${ref}','desk')`));
}
await approve(r);
await assert.rejects(approve(r2));
await assert.rejects(
  run(
    `select record_payment('${r}','X',3807500,'EFT',current_date,'sample','desk')`,
  ),
);
await run(
  `select record_payment('${r}','refund',-500000,'Refund',current_date,'sample','desk');select verify_payment('refund','desk')`,
);
await approve(r2);
await create(
  {
    ...data,
    submission: crypto.randomUUID(),
    destination: "Cape Town",
    duration: 3,
    interests: "safari",
  },
  "enquiry",
);
await create(
  {
    ...data,
    submission: crypto.randomUUID(),
    destination: "Cape Town",
    from: "Airport",
    time: "11:00",
    journey: "One-way",
    luggage: "bag",
  },
  "transport",
);
for (const name of [
  "booking-create",
  "transport-create",
  "enquiry-create",
  "packages",
  "departures",
]) {
  const workflow = JSON.parse(
    fs.readFileSync(new URL("n8n/" + name + ".json", import.meta.url), "utf8"),
  );
  const body = {
    ...data,
    submission: crypto.randomUUID(),
    count: 1,
    date: "2027-04-09",
    from: "Airport",
    destination: "Cape",
    luggage: "Bag",
    journey: "One-way",
    time: "09:00",
    duration: 2,
    interests: "Beach",
  };
  const result = await db.query(
    workflow.nodes[1].parameters.query,
    name.includes("-") ? [JSON.stringify(body)] : [],
  );
  assert.equal(result.rows.length, 1);
  assert.ok(
    name.includes("-") ? result.rows[0].persisted : result.rows[0][name].length,
  );
}
console.log("PASS", r);
await db.close();
