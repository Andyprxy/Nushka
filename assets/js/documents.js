import { esc, money, logo, btn } from "./ui.js";
import { business as co } from "./config.js";
import { breakdown } from "./booking.js";
import { paid, due } from "./pricing.js";
export function issue(db, b, type) {
  if (type === "Receipt" && !paid(b))
    throw Error("A verified payment is required.");
  const doc = {
    type,
    no:
      (type === "Invoice" ? "INV" : "REC") +
      "-" +
      String(db.documents.length + 1).padStart(5, "0"),
    at: new Date().toISOString().slice(0, 10),
    b: structuredClone(b),
  };
  db.documents.unshift(doc);
  return doc;
}
export function documentView({ b, no, at, type }) {
  const end = new Date(b.date);
  end.setUTCDate(end.getUTCDate() + b.p.nights);
  return `<div class="scroll"><div class="sheet"><div class="row">${logo}<div>${co.name}<br>${co.email}<br>Tel 011 528 8073 · WhatsApp 079 913 8831</div></div><hr><small>Demo · ${at} · ${b.ref}</small><h2>${type} ${no}</h2><p>${esc(b.name)}<br>${esc(b.email)} · ${esc(b.mobile)}</p><h3>${esc(b.p.name)}</h3>${b.date} – ${end.toISOString().slice(0, 10)} · ${b.count} travellers
 ${breakdown(b.p, b.count, b.rooms, b)}
 <h3>Verified transactions</h3><table><thead><tr><th>Date</th><th>Reference</th><th>Amount</th></tr></thead><tbody>${b.transactions
   .filter((t) => t.by)
   .map(
     (t) =>
       `<tr><td>${t.date}</td><td>${esc(t.reference)} · ${t.method}</td><td>${money(t.amount)}</td></tr>`,
   )
   .join("")}</tbody></table>
 <div class="row">Net received <b>${money(paid(b))}</b></div><div class="row">Outstanding <b>${money(due(b))}</b></div><hr><p>${type === "Receipt" ? "Acknowledgement of verified funds received to date." : "Contact the travel desk to confirm payment instructions. Send proof via WhatsApp with your booking reference."} Demonstration only. Do not pay.</p></div>${btn("Print / Save PDF", "print", "blue")}</div>`;
}
