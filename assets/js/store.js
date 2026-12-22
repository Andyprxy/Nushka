import { packages } from "./config.js?v=adt31";
import { paid } from "./pricing.js?v=adt31";
import { request } from "./api.js?v=adt31";
export const active = b => b.status === "Confirmed";
let cache;
function valid(b) {
  if (
    !b ||
    !/^(?:AD [0-9]{4}|ADT-\d{4}-\d+)$/.test(b.ref) ||
    !b.customerId ||
    !/^\d{4}-\d{2}-\d{2}$/.test(b.date) ||
    !Number.isSafeInteger(b.deposit) || b.deposit<=0 ||
    b.net<0 || b.net>b.total ||
    !Array.isArray(b.transactions) ||
    !Number.isSafeInteger(b.total) ||
    !Number.isSafeInteger(b.count) ||
    !Number.isSafeInteger(b.rooms) ||
    !b.p ||
    !Number.isSafeInteger(b.p.nights) ||
    !packages.some((p) => p.id === b.p.id) ||
    !["Pending", "Confirmed"].includes(b.status) ||
    paid(b) !== b.net ||
    active(b) !== (b.net >= b.deposit)
  )
    throw Error("Invalid booking snapshot.");
  if (!Array.isArray(b.history)) b.history = [];
  return b;
}
export async function bootstrap() {
  const result = await request("sniffer");
  if (
    !Array.isArray(result.bookings) ||
    !Array.isArray(result.requests) ||
    !result.requests.every((x) => /^(?:AD [0-9]{4}|ADT-\d{4}-\d+)$/.test(x.ref))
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
export const read = () => structuredClone(cache);
export function update(fn) {
  const db=read();
  const result=fn(db);
  cache=db;
  return result;
}
export const funded = (b) => b.deposit > 0 && paid(b) >= b.deposit;
export const customer = (b) => active(b) && funded(b);
