import { money, esc, i, today } from "./ui.js?v=release27";
import { paid, due } from "./pricing.js?v=release27";
import { active } from "./store.js?v=release27";
export const sum = (rows, f) => rows.reduce((total, row) => total + f(row), 0);
export const pct = (amount, total) =>
  total ? Math.floor((amount * 1000) / total) / 10 : 0;
export function progress(b) {
  const n = paid(b),
    ratio = pct(n, b.total);
  return `<div class="collection ${ratio === 100 ? "settled" : ratio >= 70 ? "high" : ratio >= 30 ? "middle" : "early"}"><div class="row"><strong>${money(n)} paid</strong><span>${ratio}%</span></div><progress aria-label="Payment progress for ${esc(b.ref)}" value="${n}" max="${b.total}"></progress><div class="row"><span>${money(due(b))} due</span><span>${money(b.total)} total</span></div></div>`;
}
export function summary(all) {
  const confirmed = all.filter(active),
    pending = all.filter((b) => !active(b)),
    value = sum(all, (b) => b.total),
    received = sum(all, paid),
    ratio = pct(received, value);
  const partial = pending.filter((b) => paid(b) > 0).length;
  const outstanding = confirmed.filter((b) => due(b) > 0);
  const cards = [
    [
      "Total bookings",
      all.length,
      sum(all, (b) => b.count) + " travellers",
      "bookings/?status=All+bookings",
      "bag",
    ],
    [
      "Pending",
      pending.length,
      partial + " part-paid deposits",
      "bookings/?status=Pending",
      "clock",
    ],
    [
      "Confirmed",
      confirmed.length,
      sum(confirmed, (b) => b.count) + " confirmed guests",
      "bookings/?status=Confirmed",
      "tick",
    ],
    [
      "Confirmed balance",
      money(sum(confirmed, due)),
      outstanding.length + " confirmed trips owing",
      "customers/?status=Outstanding",
      "wallet",
    ],
  ];
  return `<div class="metrics">${cards.map(([label, n, caption, url, icon]) => `<a href="./admin/${url}">${i(icon)}${label}<strong>${n}</strong><span>${caption}</span></a>`).join("")}</div>
 <div id="travellers" class="analytics"></div>
 <div class="card financial"><strong>Payment progress · ${ratio}% collected</strong><a href="./admin/payments/">Net payments <b>${money(received)}</b></a><a href="./admin/payments/?status=Outstanding">Outstanding <b>${money(value-received)}</b></a></div>
 <div class="alerts"><a href="./admin/bookings/?status=Pending">${i("clock")} ${pending.length} awaiting deposit ${i("next")}</a><a href="./admin/customers/?status=Fully+paid">${i("tick")} ${confirmed.filter((b) => !due(b)).length} fully paid ${i("next")}</a><a href="./admin/customers/?status=Outstanding">${i("wallet")} ${outstanding.length} paying in instalments ${i("next")}</a></div>`;
}
export function manifest(rows) {
  const csv = [
    [
      "Reference",
      "Lead passenger",
      "Phone",
      "Trip",
      "Date",
      "Party size",
      "Room preference",
      "Private rooms",
      "Deposit (ZAR)",
      "Net paid (ZAR)",
      "Due (ZAR)",
      "Status",
    ],
    ...rows.map((b) => [
      b.ref,
      b.name,
      b.mobile,
      b.p.name,
      b.date,
      b.count,
      b.stay,
      b.rooms,
      b.deposit / 100,
      paid(b) / 100,
      due(b) / 100,
      b.status,
    ]),
  ]
    .map((row) =>
      row
        .map(
          (v) =>
            '"' +
            String(v)
              .replace(/^[\s=+@-]/, "'$&")
              .replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "passenger-groups.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
