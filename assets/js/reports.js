import { money, esc } from "./ui.js";
import { paid, due } from "./pricing.js";
import { active } from "./store.js";
export function reports(db) {
  function chart(title, rows, key, val, format) {
    const values = {};
    for (const b of rows) values[key(b)] = (values[key(b)] || 0) + val(b);
    return `<div class="card"><h3>${title}</h3>${
      Object.entries(values)
        .sort()
        .map(
          ([k, v]) =>
            `<div class="row">${esc(k)} <b>${format(v)}</b></div><progress max="${Math.max(1, ...Object.values(values))}" value="${v}"></progress>`,
        )
        .join("") || "No data"
    }</div>`;
  }
  return (
    '<div class="charts">' +
    chart(
      "Monthly requests",
      db.bookings,
      (b) => b.created.slice(0, 7),
      () => 1,
      String,
    ) +
    chart(
      "Confirmed trips · net received",
      db.bookings.filter(active),
      (b) => b.p.name,
      paid,
      money,
    ) +
    "</div>"
  );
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
