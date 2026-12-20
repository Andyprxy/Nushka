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
const day = 86400000;
function trend(all) {
  const end = Date.parse(today()) + day;
  const tx = all.flatMap((b) => b.transactions.filter((t) => t.by));
  const points = Array.from({ length: 8 }, (_, j) => {
    const until = end - (7 - j) * 7 * day;
    const date = new Date(until - day).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    });
    const value = sum(
      tx.filter((t) => Date.parse(t.date) < until),
      (t) => t.amount,
    );
    return { date, value };
  });
  const top = Math.max(
    100,
    Math.ceil(Math.max(...points.map((p) => p.value)) / 400000) * 400000,
  );
  const xy = points.map(({ value }, j) => [
    62 + j * 70,
    163 - (145 * value) / top,
  ]);
  // Limit the tangent at each weekly sample to avoid creating false peaks.
  const delta = xy.slice(1).map((v, j) => v[1] - xy[j][1]);
  const tangent = xy.map((_, j) => {
    const a = delta[j - 1] ?? delta[0],
      b = delta[j] ?? delta.at(-1);
    return a * b > 0 ? (2 * a * b) / (a + b) : 0;
  });
  const line =
    "M" +
    xy[0].join(",") +
    xy
      .slice(1)
      .map(
        ([x, y], j) =>
          ` C${xy[j][0] + 70 / 3},${xy[j][1] + tangent[j] / 3} ${x - 70 / 3},${y - tangent[j + 1] / 3} ${x},${y}`,
      )
      .join("");
  return `<div class="card trend"><div class="row"><h3>Payments over time</h3><sub>Last 8 weeks</sub></div><p>Cumulative payments after refunds</p>
 <svg viewBox="0 0 590 198" class="chart" role="img" aria-label="${points.map((p) => p.date + " " + money(p.value)).join(", ")}">
 <defs><linearGradient id="wash" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#2772dc" stop-opacity=".28"/><stop offset="1" stop-color="#2772dc" stop-opacity=".015"/></linearGradient></defs>
 ${[0, 1, 2, 3, 4].map((n) => `<path d="M62 ${163 - n * 36.25}h491" stroke="#e1e9f4" stroke-dasharray="4 4"/><text x="0" y="${167 - n * 36.25}">${n ? "R" + new Intl.NumberFormat("en", { notation: "compact" }).format((n * top) / 400) : "R0"}</text>`).join("")}
 <path d="${line} L552,163 L62,163 Z" fill="url(#wash)"/>
 <path d="${line}" stroke-linecap="round" fill="none" stroke="#1461be" stroke-width="3"/>
 ${xy.map(([x, y], j) => `<circle cx="${x}" cy="${y}" r="4.5" stroke="#1461be" stroke-width="2.5" fill="white"><title>${points[j].date} · ${money(points[j].value)}</title></circle><text x="${x}" y="189" text-anchor="middle">${points[j].date}</text>`).join("")}</svg></div>`;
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
 <div class="analytics">${trend(all)}<div class="card distribution"><h3>Payment progress</h3><p>All bookings · ${money(value)} total</p>
 <div class="donut"><svg class="chart" viewBox="0 0 120 120" role="img" aria-label="${ratio}% collected">
 <circle cx="60" cy="60" r="52" stroke="#e6edf7" stroke-width="13"/>
 <circle cx="60" cy="60" r="52" stroke="#0798a0" stroke-width="13" pathLength="100" stroke-dasharray="${value ? (received / value) * 100 : 0} 100" transform="rotate(-90 60 60)"/></svg>
 <div><strong>${ratio}%</strong>collected</div></div>
 <a class="row" href="./admin/payments/"><span>Net payments</span><b>${money(received)}</b></a>
 <a class="row" href="./admin/payments/?status=Outstanding"><span>Outstanding</span><b>${money(value - received)}</b></a></div></div>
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
