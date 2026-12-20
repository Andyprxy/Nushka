import {
  $,
  esc,
  money,
  logo,
  btn,
  drawer,
  dialog,
  field as f,
  today,
  i,
} from "./ui.js";
import { business as co } from "./config.js";
import { paid, due } from "./pricing.js";
import { read, update } from "./store.js";
import { range } from "./schedule.js";

const number = (db, type) =>
  (type === "Invoice" ? "INV" : type === "Statement" ? "STM" : "REC") +
  "-" +
  today().slice(0, 4) +
  "-" +
  String(db.documents.length + 1).padStart(4, "0");
const date = (d) =>
  d
    ? new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      })
    : "On request";
function paper(doc) {
  const {
    b,
    type,
    no,
    at,
    recipient = b.name,
    email = b.email,
    mobile = b.mobile,
    description = b.p.name,
    notes = "",
    deadline,
    amount,
    reference,
  } = doc;
  const invoice = type === "Invoice",
    payments = b.transactions.filter((t) => t.by);
  const tx = payments.find((t) => t.reference === reference);
  const line = (name, n, cls = "") =>
    `<div class="row ${cls}"><span>${name}</span><strong>${n < 0 ? "−" : ""}${money(Math.abs(n))}</strong></div>`;
  if (type === "Statement") {
    let balance = b.total,
      received = 0,
      refunds = 0;
    const entries = payments
      .sort((x, y) => x.date.localeCompare(y.date))
      .map((t) => {
        balance -= t.amount;
        if (t.amount > 0) received += t.amount;
        else refunds -= t.amount;
        return `<div class="entry"><span>${date(t.date)}</span><span>${esc(t.reference)}<small>${esc(t.method)}</small></span><span>${t.amount > 0 ? money(t.amount) : "—"}</span><span>${t.amount < 0 ? money(-t.amount) : "—"}</span><span>${money(balance)}</span></div>`;
      })
      .join("");
    return `<section class="sheet statement">
 <div class="paperhead row"><div class="row">${logo}<div><strong>${co.name}</strong><br>${co.email}<br>011 528 8073 · WhatsApp 079 913 8831</div></div><div class="doctype">Statement<sub>${esc(no)}</sub></div></div>
 <div class="billinfo"><div><small>Customer</small><strong>${esc(b.name)}</strong><br>${esc(b.email)}<br>${esc(b.mobile)}</div><div><small>Payment statement</small>Booking reference <b>${esc(b.ref)}</b><br>As of ${date(at)}<br>All amounts in ZAR</div></div>
 <div class="bookline"><strong>${esc(b.p.name)}</strong><br>${range(b.date, b.p.nights)} · ${b.count} traveller${b.count === 1 ? "" : "s"} · ${b.p.nights} nights</div>
 ${line("Current booking total", b.total, "boldline")}
 <div class="entry head"><span>Date</span><span>Reference / method</span><span>Payment</span><span>Refund</span><span>Balance</span></div>
 ${entries || "No payments recorded."}
 <div class="summarybox"><div class="totals">
 ${line("Payments received", received)}${line("Refunds", refunds)}${line("Net paid", received - refunds, "boldline")}${line(balance ? "Balance due" : "Paid in full", balance, "amount")}</div>
 <p>Balances use the current booking total, including any discounts and private room charges. The required deposit of ${money(b.deposit)} is part of this total.</p>
 <div class="multiline">${esc(notes)}</div></div>
 <div class="bottomline">Afrika Dzonga Travel & Tours · Demonstration only · Do not pay</div></section>`;
  }
  const heading = invoice ? "Billed to" : "Received from";
  return `<section class="sheet">
 <div class="paperhead row"><div class="row">${logo}<div><strong>${co.name}</strong><br>${co.email}<br>011 528 8073 · WhatsApp 079 913 8831</div></div><div class="doctype">${type}<sub>${esc(no)}</sub></div></div>
 <div class="billinfo"><div><small>${heading}</small><strong>${esc(recipient)}</strong><br>${esc(email)}<br>${esc(mobile)}</div><div><small>${type} details</small>Booking reference <b>${esc(b.ref)}</b><br>Issued ${date(at)}<br>${invoice ? "Payment due " + date(deadline) : "Payment reference " + esc(reference || "All recorded payments")}</div></div>
 <div class="row linehead"><span>Travel services</span> Amount (ZAR)</div>
 <div class="row service"><div><strong>${esc(description)}</strong><br>${range(b.date, b.p.nights)} · ${b.count} traveller${b.count === 1 ? "" : "s"} · ${b.p.nights} nights<br>${money(b.p.price)} × ${b.count}</div><b>${money(b.base)}</b></div>
 ${b.discount ? line("Group discount (" + b.p.discount + "%)", -b.discount) : ""}
 ${b.extra ? line("Private rooms · " + b.rooms + " × " + b.p.nights + " nights", b.extra) : ""}
 <div class="totals">
 ${line("Booking total", b.total, "boldline")}
 ${line("Required deposit", b.deposit)}
 ${line("Payments less refunds", paid(b))}
 ${line("Outstanding balance", due(b))}
 ${line(invoice ? "Amount due now" : "Payment received", amount ?? (invoice ? due(b) : paid(b)), "amount")}
 </div>
 ${tx ? `<div class="receiptline">${date(tx.date)} · ${esc(tx.method)} · ${esc(tx.reference)} · ${money(tx.amount)} recorded</div>` : ""}
 <div class="billinfo paperfoot"><div><small>${type} notes</small><div class="multiline">${esc(notes || (invoice ? "Please use the booking reference for all payments." : "Thank you for your payment."))}</div></div><div><small>Payment information</small>Confirm banking details with the travel desk. Send proof via WhatsApp to 079 913 8831 with your booking reference.</div></div>
 <div class="bottomline">Afrika Dzonga Travel & Tours · Demonstration only · Do not pay</div>
 </section>`;
}
let observer;
function fit() {
  const sheet = $(".studio .sheet"),
    stage = $(".stage");
  if (!sheet || !stage) return;
  sheet.style.zoom = Math.min(1, Math.max(0.1, (stage.clientWidth - 32) / 794));
}
function mount(title, editor, actions) {
  observer?.disconnect();
  drawer(
    title,
    `<div class="studio ${editor ? "" : "saved"}"><div class="workspace">${editor}<div class="stage"><div id="paper"></div></div></div><div class="studio-actions">${btn("Close", "dismiss", "secondary")}${actions}</div></div>`,
  );
  $("[data-act=dismiss]").onclick = () => dialog.close();
  observer = new ResizeObserver(fit);
  observer.observe($(".stage"));
  dialog.addEventListener("close", () => observer?.disconnect(), {
    once: true,
  });
}
export function showDocument(doc) {
  mount(
    doc.type + " · " + doc.no,
    "",
    btn("Print / Save PDF", "print", "blue"),
  );
  $("#paper").innerHTML = paper(doc);
  fit();
}
export function prepare(ref, type, render) {
  const db = read(),
    b = db.bookings.find((x) => x.ref === ref);
  const invoice = type === "Invoice",
    recorded = b.transactions.filter((t) => t.by && t.amount > 0).reverse();
  if (type === "Receipt" && (!paid(b) || !recorded.length))
    throw Error("Record a payment before issuing a receipt.");
  const no = number(db, type),
    at = today();
  const statement = type === "Statement";
  const editor = statement
    ? `<form id="editor"><small>Payment statement</small><div class="autofill"><strong>${esc(b.name)}</strong><sub>${esc(b.ref)} · ${esc(b.p.name)}</sub></div>
 <p>Full payment history through ${date(at)}. Saving keeps a copy with these balances even if more payments are recorded.</p>
 <label>Statement note<textarea name="notes" maxlength="320" rows="4" placeholder="Optional message for the customer"></textarea></label><div role="alert"></div></form>`
    : `<form id="editor">
 <div class="autofill"><strong>${esc(b.name)}</strong><sub>${esc(b.ref)} · ${range(b.date, b.p.nights)}</sub></div>
 ${f("recipient", "Recipient name", "text", b.name, "required maxlength=100")}
 ${f("email", "Recipient email", "email", b.email, "required maxlength=160")}
 ${f("mobile", "Contact number", "tel", b.mobile, "required maxlength=22")}
 ${f("description", "Service description", "text", b.p.name, "required maxlength=130")}
 ${
   invoice
     ? `<div class="row">Balance <strong>${money(due(b))}</strong></div>
 ${f("amount", "Amount due now (ZAR)", "number", (due(b) / 100).toFixed(2), "required step=0.01 min=" + (due(b) ? "0.01" : "0") + " max=" + due(b) / 100)}
 <div class="actions">${paid(b) < b.deposit ? btn("Remaining deposit", "deposit", "textbutton") : ""}${btn("Full balance", "full", "textbutton")}</div>
 ${f("deadline", "Payment due date", "date", "", "")}`
     : `<label>Recorded transaction<select name="reference">${recorded.map((t) => `<option value="${esc(t.reference)}">${esc(t.reference)} · ${money(t.amount)} · ${date(t.date)}</option>`).join("")}</select></label>`
 }
 <label>${type} notes<textarea rows="4" name="notes" maxlength="320" placeholder="Terms or a note for the customer"></textarea></label>
 <p>${invoice ? "The amount requested can be an instalment. Issuing an invoice does not change the booking balance." : "Receipts use recorded transactions only."}</p>
 <div role="alert"></div></form>`;
  mount(
    "Prepare " + type.toLowerCase() + " · " + no,
    editor,
    btn("Issue & print / PDF", "printDraft", "secondary") +
      btn("Issue " + type.toLowerCase(), "saveDraft", "blue"),
  );
  const form = $("#editor");
  const draft = () => {
    const data = Object.fromEntries(new FormData(form));
    return {
      ...data,
      type,
      no,
      at,
      b,
      amount: statement
        ? due(b)
        : invoice
          ? Math.round(Number(data.amount) * 100)
          : recorded.find((t) => t.reference === data.reference).amount,
    };
  };
  const preview = () => {
    $("#paper").innerHTML = paper(draft());
    fit();
  };
  form.oninput = preview;
  form.onchange = preview;
  form.onsubmit = (e) => {
    e.preventDefault();
    save(false);
  };
  for (const action of ["full", "deposit"]) {
    const button = $("[data-act=" + action + "]");
    if (button)
      button.onclick = () => {
        form.elements.amount.value = (
          (action === "full" ? due(b) : b.deposit - paid(b)) / 100
        ).toFixed(2);
        preview();
      };
  }
  function save(print) {
    if (!form.reportValidity()) return;
    try {
      const doc = draft();
      if (!statement && (!doc.recipient.trim() || !doc.description.trim()))
        throw Error("Complete the recipient and service details.");
      update((x) => {
        const current = x.bookings.find((y) => y.ref === ref);
        if (
          number(x, type) !== no ||
          JSON.stringify(current) !== JSON.stringify(b)
        )
          throw Error(
            "Records changed. Reopen the booking to refresh the document.",
          );
        x.documents.unshift(doc);
      });
      render();
      showDocument(doc);
      if (print) window.print();
    } catch (e) {
      $("#editor [role=alert]").textContent = e.message;
    }
  }
  $("[data-act=saveDraft]").onclick = () => save(false);
  $("[data-act=printDraft]").onclick = () => save(true);
  preview();
}
