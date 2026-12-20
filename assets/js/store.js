import { today } from "./ui.js";
import { packages } from "./config.js";
import { price, paid, due } from "./pricing.js";
import { demo } from "./api.js";
const key = "adt:desk:v1";
export const active = (b) => ["Confirmed", "Completed"].includes(b.status);
const exampleNames = [
  "Thando Maseko",
  "Naledi Mokoena",
  "Daniel Jacobs",
  "Ayanda Dlamini",
  "Lerato Khumalo",
  "Amir Patel",
  "Zanele Botha",
  "Neo Smith",
];
const now = () => new Date().toISOString();
export function newTrip(p, data) {
  const { count, rooms } = data;
  return {
    ...data,
    p: structuredClone(p),
    ...price(p, count, rooms),
    transactions: [],
    history: [],
    status: "Pending",
    created: now(),
    available: false,
  };
}
function seed() {
  const departures = packages.flatMap((p) =>
    p.dates.map((date) => ({
      date,
      id: p.id,
      capacity: 24,
    })),
  );
  const bookings = exampleNames.map((name, j) => {
    const p = packages[j % 2],
      count = [2, 4, 2, 10, 3, 2, 1, 5][j],
      date = p.dates[2 + (j % 4)];
    const b = newTrip(p, {
      kind: "booking",
      ref: "ADT-2027-000" + (8 - j),
      name,
      email: "guest" + j + "@example.com",
      mobile: "000000000" + j,
      count,
      rooms: count % 2,
      date,
      stay: "Twin sharing",
      notes: "",
    });
    b.status = [
      "Pending",
      "Confirmed",
      "Pending",
      "Confirmed",
      "Pending",
      "Confirmed",
      "Pending",
      "Confirmed",
    ][j];
    b.available = active(b);
    b.created = new Date(Date.now() - j * 8 * 86400000).toISOString();
    if (active(b))
      b.transactions.push({
        reference: "EX-" + j,
        amount:
          j === 5
            ? b.total
            : j === 3
              ? Math.round(b.total * 0.6)
              : j === 1
                ? Math.round(b.total * 0.45)
                : b.deposit,
        method: "EFT",
        by: "Demo desk",
        verified: b.created,
        date: b.created.slice(0, 10),
        notes: "Sample",
      });
    return b;
  });
  return {
    scheduleVersion: 2,
    bookings,
    packages,
    departures,
    requests: [],
    documents: [],
    operator: "Demo desk",
    seq: 8,
  };
}
export function read() {
  if (!demo) throw Error("Demo storage disabled");
  if (!localStorage.getItem(key))
    localStorage.setItem(key, JSON.stringify(seed()));
  const db = JSON.parse(localStorage.getItem(key));
  if (!db.scheduleVersion) {
    // Retain old booking and invoice snapshots. Never publish legacy sample dates.
    const initial = seed();
    db.packages = [
      ...packages.map((p) => {
        const old = db.packages.find((x) => x.id === p.id);
        return { ...p, published: old?.published ?? p.published };
      }),
      ...db.packages.filter((x) => !packages.some((y) => y.id === x.id)),
    ];
    db.departures = [
      ...initial.departures,
      ...db.departures.filter((d) => !packages.some((p) => p.id === d.id)),
    ];
    db.scheduleVersion = 2;
    localStorage.setItem(key, JSON.stringify(db));
  }
  for (const b of db.bookings)
    if (b.status === "Awaiting payment") b.status = "Pending";
  for (const p of db.packages)
    p.dates = db.departures
      .filter((x) => x.id === p.id)
      .map((x) => x.date)
      .sort();
  return db;
}
export function update(fn) {
  const db = read(),
    result = fn(db);
  localStorage.setItem(key, JSON.stringify(db));
  return result;
}
export function reset() {
  if (demo) localStorage.removeItem(key);
}
export function create(data) {
  return update((db) => {
    const existing = [...db.bookings, ...db.requests].find(
      (b) => b.submission === data.submission,
    );
    if (existing) return existing;
    const ref =
      "ADT-" + data.date.slice(0, 4) + "-" + String(++db.seq).padStart(4, "0");
    let record = { ...data, ref, status: "Pending", created: now() };
    if (data.kind === "booking") {
      const p = db.packages.find((p) => p.id === data.packageId && p.published);
      if (
        !p ||
        data.date < today() ||
        !p.deposit ||
        !p.dates.includes(data.date)
      )
        throw Error("Package unavailable for this date.");
      record = newTrip(p, record);
      db.bookings.unshift(record);
    } else db.requests.unshift(record);
    return record;
  });
}
export function seats(db, id, date, except = "") {
  return db.bookings
    .filter(
      (b) => active(b) && b.p.id === id && b.date === date && b.ref !== except,
    )
    .reduce((n, b) => n + b.count, 0);
}
export function amend(db, b, d) {
  if (!["Confirmed", "Pending"].includes(d.status))
    throw Error("Choose Pending or Confirmed.");
  if (["Completed", "Cancelled", "Declined"].includes(b.status))
    throw Error("Closed booking");
  const q = price(b.p, +d.count, +d.rooms);
  if (
    (b.date !== d.date &&
      !db.departures.some((x) => x.id === b.p.id && x.date === d.date)) ||
    q.total < paid(b)
  )
    throw Error("Check year or issue a refund first.");
  if (
    d.status === "Completed" &&
    (b.status !== "Confirmed" || q.total !== paid(b))
  )
    throw Error("Complete only fully paid, confirmed bookings.");
  if (["Confirmed", "Completed"].includes(d.status)) {
    const dep = db.departures.find((x) => x.id === b.p.id && x.date === d.date);
    if (
      !dep ||
      !d.available ||
      seats(db, b.p.id, d.date, b.ref) + Number(d.count) > dep.capacity
    )
      throw Error("Confirm availability and check the scheduled capacity.");
    if (!q.deposit || paid(b) < q.deposit)
      throw Error("Verify the required deposit first.");
  }
  if (["Cancelled", "Declined"].includes(d.status) && paid(b))
    throw Error("Resolve verified funds before closing.");
  b.history.push({
    by: db.operator,
    at: now(),
    before: [b.status, b.date, b.count, b.rooms, b.total, b.internal],
    after: d,
  });
  Object.assign(b, q, {
    status: d.status,
    date: d.date,
    count: +d.count,
    rooms: +d.rooms,
    available: !!d.available,
    internal: d.internal,
  });
}
export function transaction(db, b, d) {
  const existing = b.transactions.find((t) => t.reference === d.reference);
  if (d.verify) {
    if (!existing || existing.by)
      throw Error("Payment unavailable or already verified");
    if (
      existing.amount > due(b) ||
      paid(b) + existing.amount < 0 ||
      ["Cancelled", "Declined"].includes(b.status)
    )
      throw Error("Invalid payment amount or status");
    Object.assign(existing, { by: db.operator, verified: now() });
    if (paid(b) < b.deposit && active(b)) {
      b.status = "Pending";
      b.available = false;
    }
  } else {
    const amount =
      Math.round(+d.amount * 100) * (d.method === "Refund" ? -1 : 1);
    if (
      !Number.isSafeInteger(amount) ||
      !amount ||
      amount > due(b) ||
      paid(b) + amount < 0 ||
      ["Cancelled", "Declined"].includes(b.status)
    )
      throw Error("Check amount and status.");
    if (
      db.bookings.some((x) =>
        x.transactions.some(
          (t) => t.reference.toLowerCase() === d.reference.toLowerCase(),
        ),
      )
    )
      throw Error("Payment reference already recorded.");
    b.transactions.push({
      ...d,
      amount,
      recorded: now(),
      operator: db.operator,
    });
  }
}
