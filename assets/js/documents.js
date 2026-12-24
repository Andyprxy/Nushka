import { delivery, receiptData, receiptPaper } from "./receipt.js?v=adt32";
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
} from "./ui.js?v=adt32";
import { business as co } from "./config.js?v=adt32";
import { paid, due } from "./pricing.js?v=adt32";
import { read, update } from "./store.js?v=adt32";
import { range, duration } from "./schedule.js?v=adt32";

const number = (db, type) =>
  (type === "Invoice" ? "INV" : type === "Statement" ? "STM" : "REC") +
  "-" +
  today().slice(0, 4) +
  "-" +
  crypto.randomUUID().slice(0, 13).toUpperCase();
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
        const before = b.total - balance;
        const kind =
          t.amount < 0
            ? "Refund"
            : before >= b.deposit
              ? "Instalment"
              : before + t.amount < b.deposit
                ? "Part deposit"
                : before + t.amount === b.deposit
                  ? "Deposit"
                  : "Deposit + instalment";
        balance -= t.amount;
        if (t.amount > 0) received += t.amount;
        else refunds -= t.amount;
        return `<div class="entry"><span>${date(t.date)}</span><span>${esc(t.reference)}<small>${kind} · ${esc(t.method)}</small></span><span>${t.amount > 0 ? money(t.amount) : "—"}</span><span>${t.amount < 0 ? money(-t.amount) : "—"}</span><span>${money(balance)}</span></div>`;
      })
      .join("");
    return `<section class="sheet statement">
 <div class="paperhead row"><div class="row">${logo}<div><strong>${co.name}</strong><br>${co.email}<br>011 528 8073 · WhatsApp 079 913 8831</div></div><div class="doctype">Statement<sub>${esc(no)}</sub></div></div>
 <div class="billinfo"><div><small>Customer</small><strong>${esc(b.name)}</strong><br>${esc(b.email)}<br>${esc(b.mobile)}</div><div><small>Payment statement</small>Booking reference <b>${esc(b.ref)}</b><br>As of ${date(at)}<br>South African rand (ZAR)</div></div>
 <div class="bookline"><strong>${esc(b.p.name)}</strong><br>${range(b.date, b.p.nights)} · ${b.count} traveller${b.count === 1 ? "" : "s"} · ${duration(b.p)}</div>
 ${line("Opening booking total", b.total, "boldline")}
 <div class="entry head"><span>Date</span><span>Reference / method</span><span>Payment</span><span>Refund</span><span>Balance</span></div>
 ${entries || "No payments recorded."}
 <div class="summarybox"><div class="totals">
 ${line("Payments received", received)}${line("Refunds", refunds)}${line("Net paid", received - refunds, "boldline")}${line(balance ? "Balance due" : "Paid in full", balance, "amount")}</div>
 <p>Balances use the current booking total, including any discounts and private room charges. Quote ${esc(b.ref)} when querying a payment.</p>
 <div class="multiline">${esc(notes)}</div></div>
 <div class="bottomline">Afrika Dzonga Travel & Tours · ${esc(b.ref)} · ${esc(no)}</div></section>`;
  }
  const heading = invoice ? "Billed to" : "Received from";
  return `<section class="sheet">
 <div class="paperhead row"><div class="row">${logo}<div><strong>${co.name}</strong><br>${co.email}<br>011 528 8073 · WhatsApp 079 913 8831</div></div><div class="doctype">${type}<sub>${esc(no)}</sub></div></div>
 <div class="billinfo"><div><small>${heading}</small><strong>${esc(recipient)}</strong><br>${esc(email)}<br>${esc(mobile)}</div><div><small>${type} details</small>Booking reference <b>${esc(b.ref)}</b><br>Issued ${date(at)}<br>${invoice ? "Payment due " + (deadline?date(deadline):"as agreed") : "Payment reference " + esc(reference || "All recorded payments")}</div></div>
 <div class="row linehead"><span>Travel services</span> Amount (ZAR)</div>
 <div class="row service"><div><strong>${esc(description)}</strong><br>${range(b.date, b.p.nights)} · ${b.count} traveller${b.count === 1 ? "" : "s"} · ${duration(b.p)}<br>${b.base === b.p.price * b.count ? money(b.p.price) + " × " + b.count : "Group fare"}</div><b>${money(b.base)}</b></div>
 ${b.discount ? line("Group discount (" + b.p.discount + "%)", -b.discount) : ""}
 ${b.extra ? line("Private rooms · " + b.rooms + " × " + b.p.nights + " nights", b.extra) : ""}
 <div class="totals">
 ${line("Booking total", b.total, "boldline")}
 ${invoice ? line("Deposit included in total", b.deposit) : ""}
 ${line("Net payments received", paid(b))}
 ${line("Current balance", due(b))}
 ${line(invoice ? "Amount due now" : "Payment received", amount ?? (invoice ? due(b) : paid(b)), "amount")}
 </div>
 ${tx ? `<div class="receiptline">${date(tx.date)} · ${esc(tx.method)} · ${esc(tx.reference)} · ${money(tx.amount)} recorded</div>` : ""}
 ${invoice && Number.isInteger(amount) && amount>0 && amount<due(b) ? line("Balance after this payment", due(b)-amount,"afterPayment") : ""}
 <div class="billinfo paperfoot"><div><small>${type} notes</small><div class="multiline">${esc(notes || (invoice ? "This invoice is a request for payment. Please keep your receipt once the payment is recorded." : "Thank you for your payment."))}</div></div><div><small>Payment information</small>Use <b>${esc(b.ref)}</b> as your reference. Verify bank details on 011 528 8073 before paying. WhatsApp proof to 079 913 8831.</div></div>
 <div class="bottomline">Afrika Dzonga Travel & Tours · ${esc(b.ref)} · ${esc(no)}</div>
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
export function openReceipt(ref, reference, render, channel) {
  const doc = update((db) => {
    const b = db.bookings.find((x) => x.ref === ref);
    const t = b?.transactions.find(
      (x) => x.by && x.amount > 0 && x.reference === reference,
    );
    if (!t) throw Error("Payment unavailable. Refresh the history.");
    const existing = db.documents.find(
      (d) =>
        d.type === "Receipt" && d.b.ref === ref && d.reference === reference,
    );
    if (existing) return existing;
    const record = {
      type: "Receipt",
      no: "REC-" + b.ref.replace(/^ADT-/, "").replace(" ", "") + "-" + (b.transactions.indexOf(t)+1),
      at: today(),
      b: {
        ref,
        name: b.name,
        email: b.email,
        mobile: b.mobile,
        date: t.tripDate ?? b.date,
        count: t.travellers ?? b.count,
        total: b.total,
        p: { id: b.p.id, name: b.p.name, nights: b.p.nights },
        transactions: [
          {
            reference,
            amount: t.amount,
            method: t.method,
            by: t.by,
            date: t.date,
            balanceAfter: t.balanceAfter,
          },
        ],
      },
      netAtPayment: paid({
        transactions: b.transactions.slice(0, b.transactions.indexOf(t) + 1),
      }),
      amount: t.amount,
      reference,
    };
    db.documents.unshift(record);
    return record;
  });
  render();
  showDocument(doc, channel);
}
export function showDocument(doc, channel) {
  if (doc.type === "Receipt") {
    const r = receiptData(doc, date);
    if (r) {
      mount(
        "Receipt · " + r.no,
        '<div id="editor" class="delivery"></div>',
        btn("Download PDF", "downloadSlip", "secondary") +
          btn("Print / Save PDF", "print", "blue"),
      );
      $("#paper").innerHTML = receiptPaper(r);
      fit();
      delivery(r, channel);
      return;
    }
  }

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
  const no = number(db, type),
    at = today();
  const statement = type === "Statement";
  const editor = statement
    ? `<form id="editor"><small>Payment statement</small><div class="autofill"><strong>${esc(b.name)}</strong><sub>${esc(b.ref)} · ${esc(b.p.name)}</sub></div>
 <p>Full payment history through ${date(at)}. Saving keeps a session copy with these balances even if more payments are recorded.</p>
 <label>Statement note<textarea name="notes" maxlength="320" rows="4" placeholder="Optional message for the customer"></textarea></label><div role="alert"></div></form>`
    : `<form id="editor">
 <div class="autofill"><strong>${esc(b.name)}</strong><sub>${esc(b.ref)} · ${range(b.date, b.p.nights)}</sub></div>
 ${f("recipient", "Recipient name", "text", b.name, "required maxlength=100")}
 ${f("email", "Recipient email", "email", b.email, "required maxlength=160")}
 ${f("mobile", "Contact number", "tel", b.mobile, "required maxlength=22")}
 ${f("description", "Service description", "text", b.p.name, "required maxlength=130")}
 <div class="row">Balance <strong>${money(due(b))}</strong></div>
 ${f("amount", "Amount due now (ZAR)", "number", (due(b) / 100).toFixed(2), "required step=0.01 min=" + (due(b) ? "0.01" : "0") + " max=" + due(b) / 100)}
 <div class="actions">${paid(b) < b.deposit ? btn("Remaining deposit", "deposit", "textbutton") : ""}${btn("Full balance", "full", "textbutton")}</div>
 ${f("deadline", "Payment due date", "date", "", "")}
  <label>${type} notes<textarea rows="4" name="notes" maxlength="320" placeholder="Terms or a note for the customer"></textarea></label>
 <p>The amount requested can be an instalment. Issuing an invoice does not change the booking balance.</p>
 <div role="alert"></div></form>`;
  mount(
    "Prepare " + type.toLowerCase() + " · " + no,
    editor,
    btn("Issue & print / PDF", "printDraft", "secondary") +
      btn("Issue " + type.toLowerCase(), "saveDraft", "blue"),
  );
  const form = $("#editor");
  form.onsubmit = e => { e.preventDefault(); save(false); };
  const draft = () => {
    const data = Object.fromEntries(new FormData(form));
    return {
      ...data,
      type,
      no,
      at,
      b,
      amount: statement ? due(b) : Math.round(Number(data.amount) * 100),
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
          x.documents.some(d=>d.no===no) ||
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
