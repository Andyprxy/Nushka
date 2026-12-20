import { today } from "./ui.js";
import { packages } from "./config.js";
import { price, paid, due } from "./pricing.js";
import { demo, testing, request } from "./api.js";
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
      email: name.toLowerCase().replaceAll(" ", ".") + "@gmail.com",
      mobile: "0616520417",
      count,
      rooms: count % 2,
      date,
      stay: j === 5 ? "Double sharing" : "Twin sharing",
      notes:
        j === 1
          ? "Please arrange two rooms close together."
          : j === 7
            ? "One vegetarian breakfast, please."
            : "",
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
        by: "Travel desk",
        verified: b.created,
        date: b.created.slice(0, 10),
        notes: "",
      });
    if (active(b) && b.transactions[0].amount > b.deposit) {
      const first = b.transactions[0],
        rest = first.amount - b.deposit;
      first.amount = b.deposit;
      for (const [idx, amount] of [
        Math.floor(rest / 2),
        Math.ceil(rest / 2),
      ].entries()) {
        const recorded = new Date(
          Date.parse(b.created) + (idx + 1) * 3 * 86400000,
        ).toISOString();
        b.transactions.push({
          ...first,
          amount,
          reference: first.reference + "-" + (idx + 2),
          recorded,
          verified: recorded,
          date: recorded.slice(0, 10),
        });
      }
    }
    return b;
  });
  return {
    scheduleVersion: 2,
    bookings,
    packages,
    departures,
    requests: [],
    documents: [],
    operator: "Travel desk",
    seq: 8,
  };
}
let cache;
export function useExamples() {
  cache = seed();
  for (const b of cache.bookings) b.customerId = "CUS-" + b.ref.slice(4);
}
function valid(b) {
  if (
    !b ||
    !/^ADT-\d{4}-\d+$/.test(b.ref) ||
    !b.customerId ||
    !Array.isArray(b.transactions) ||
    !Number.isSafeInteger(b.total) ||
    !Number.isSafeInteger(b.count) ||
    !Number.isSafeInteger(b.rooms) ||
    !b.p ||
    !Number.isSafeInteger(b.p.nights) ||
    !packages.some((p) => p.id === b.p.id) ||
    !["Pending", "Confirmed"].includes(b.status) ||
    paid(b) !== b.net ||
    active(b) !== b.net >= b.deposit
  )
    throw Error("Invalid booking snapshot.");
  return b;
}
export async function bootstrap() {
  const result = await request("sniffer");
  if (
    !Array.isArray(result.bookings) ||
    !Array.isArray(result.requests) ||
    !result.requests.every((x) => /^ADT-\d{4}-\d+$/.test(x.ref))
  )
    throw Error("Unexpected sniffer response");
  cache = {
    packages,
    departures: packages.flatMap((p) =>
      p.dates.map((date) => ({ date, id: p.id, capacity: 24 })),
    ),
    bookings: result.bookings.map(valid),
    requests: result.requests,
    documents: cache?.documents || [],
    operator: "Travel desk",
    asOf: result.asOf,
  };
}
export async function syncEntry(b, d, id) {
  const result = d
    ? await request("payment", {
        bookingId: b.ref,
        customerId: b.customerId,
        paymentId: id,
        version: b.transactions.length,
        amountCents: Math.round(+d.amount * 100),
        method: d.method,
        date: d.date,
        reference: d.reference,
        notes: d.notes,
      })
    : await request("history", null, b.ref);
  const next = valid(result.booking);
  if (
    next.ref !== b.ref ||
    next.customerId !== b.customerId ||
    (d &&
      (result.paymentId !== id ||
        !next.transactions.some((t) => t.paymentId === id)))
  )
    throw Error("Check this payment in Sheets before retrying.");
  const i = cache.bookings.findIndex((x) => x.ref === b.ref);
  if (i < 0 || next.transactions.length < cache.bookings[i].transactions.length)
    throw Error("Refresh the desk.");
  cache.bookings[i] = next;
}
export function read() {
  if (testing) return structuredClone(cache);
  if (!demo) throw Error("Local storage disabled");
  if (!localStorage.getItem(key))
    localStorage.setItem(key, JSON.stringify(seed()));
  const db = JSON.parse(localStorage.getItem(key));
  if (!db.contactVersion) {
    if (db.operator === "Demo desk") db.operator = "Travel desk";
    for (const b of db.bookings) {
      const j = exampleNames.indexOf(b.name);
      if (j >= 0 && b.ref === "ADT-2027-000" + (8 - j)) {
        if (b.email === "guest" + j + "@example.com")
          b.email = b.name.toLowerCase().replaceAll(" ", ".") + "@gmail.com";
        if (b.mobile === "000000000" + j) b.mobile = "0616520417";
      }
      for (const t of b.transactions) {
        if (t.by === "Demo desk") t.by = "Travel desk";
        if (t.operator === "Demo desk") t.operator = "Travel desk";
        if (t.notes === "Sample" && t.reference.startsWith("EX-")) t.notes = "";
      }
    }
    db.contactVersion = 1;
    localStorage.setItem(key, JSON.stringify(db));
  }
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
  // Restore previously funded bookings without posting old uncounted entries.
  for (const b of db.bookings) {
    b.customerId ??= "CUS-" + b.ref.slice(4);
    if (b.status === "Pending" && funded(b) && hasRoom(db, b)) {
      b.status = "Confirmed";
      b.available = true;
    }
  }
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
  if (testing) cache = db;
  else localStorage.setItem(key, JSON.stringify(db));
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
    let record = {
      ...data,
      ref,
      customerId: "CUS-" + crypto.randomUUID(),
      status: "Pending",
      created: now(),
    };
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

export const funded = (b) => b.deposit > 0 && paid(b) >= b.deposit;
export const customer = (b) => active(b) && funded(b);
function hasRoom(db, b) {
  const dep = db.departures.find((x) => x.id === b.p.id && x.date === b.date);
  return dep && seats(db, b.p.id, b.date, b.ref) + b.count <= dep.capacity;
}
function reconcile(db, b) {
  const confirm = funded(b);
  if (confirm && !hasRoom(db, b))
    throw Error(
      "Not enough scheduled seats. Review this departure in Overview before continuing.",
    );
  b.status = confirm ? "Confirmed" : "Pending";
  b.available = confirm;
}
export function amend(db, b, d) {
  if (!["Confirmed", "Pending"].includes(b.status))
    throw Error("Closed booking");
  const changes = {
    count: Number(d.count),
    rooms: Number(d.rooms),
    date: d.date,
    internal: d.internal,
  };
  const q = price(b.p, changes.count, changes.rooms);
  if (!db.departures.some((x) => x.id === b.p.id && x.date === d.date))
    throw Error("Select a scheduled departure.");
  if (q.total < paid(b))
    throw Error("Issue a refund before reducing this booking.");
  const next = { ...b, ...q, ...changes };
  reconcile(db, next);
  b.history.push({
    by: db.operator,
    at: now(),
    before: [b.status, b.date, b.count, b.rooms, b.total, b.internal],
    after: { ...changes, status: next.status },
  });
  Object.assign(b, next);
}
export function transaction(db, b, d) {
  const reference = d.reference.trim();
  const amount =
    Math.round(Number(d.amount) * 100) * (d.method === "Refund" ? -1 : 1);
  if (
    !reference ||
    !Number.isSafeInteger(amount) ||
    !(Number(d.amount) > 0) ||
    !amount ||
    amount > due(b) ||
    paid(b) + amount < 0 ||
    !["Confirmed", "Pending"].includes(b.status) ||
    !d.date ||
    d.date > today()
  )
    throw Error("Check the payment date, amount and booking balance.");
  if (
    db.bookings.some((x) =>
      x.transactions.some(
        (t) => t.reference.trim().toLowerCase() === reference.toLowerCase(),
      ),
    )
  )
    throw Error("Payment reference already recorded.");
  const recorded = now();
  const entry = {
    tripDate: b.date,
    travellers: b.count,
    balanceAfter: due(b) - amount,
    reference,
    amount,
    method: d.method,
    date: d.date,
    notes: d.notes,
    recorded,
    operator: db.operator,
    by: db.operator,
  };
  const next = { ...b, transactions: [...b.transactions, entry] };
  reconcile(db, next);
  if (next.status !== b.status)
    b.history.push({
      by: db.operator,
      at: recorded,
      reference,
      before: b.status,
      after: next.status,
    });
  Object.assign(b, next);
}
