import { $, esc, btn, logo, money } from "./ui.js?v=adt33";
import { business as co } from "./config.js?v=adt33";
import { range } from "./schedule.js?v=adt33";
import { paid } from "./pricing.js?v=adt33";

export function receiptData(doc, date) {
  const { b, reference } = doc;
  const index = b.transactions.findIndex(
    (t) => t.by && t.amount > 0 && t.reference === reference,
  );
  const tx = b.transactions[index];
  if (!tx) return null;
  const net =
    doc.netAtPayment ??
    paid({ transactions: b.transactions.slice(0, index + 1) });
  const balance = tx.balanceAfter ?? b.total - net;
  const total = net + balance;
  const service = doc.description || b.p.name;
  return {
    no: doc.no,
    ref: b.ref,
    at: date(doc.at),
    recipient: doc.recipient || b.name,
    email: doc.email || b.email,
    mobile: doc.mobile || b.mobile,
    amount: money(tx.amount),
    date: date(tx.date),
    service,
    notes: doc.notes || "Thank you for your payment. Please keep this receipt and quote your booking reference if you have a question.",
    details: [
      ["Service", service],
      [
        "Travel dates",
        range(b.date, b.p.nights) +
          " · " +
          b.count +
          " traveller" +
          (b.count === 1 ? "" : "s"),
      ],
      ["Payment date", date(tx.date)],
      ["Method", tx.method],
      ["Payment reference", reference],
    ],
    totals: [
      ["Booking total", money(total)],
      ["Net paid after this entry", money(net)],
      [balance === 0 ? "Paid in full" : "Balance after payment", money(balance)],
    ],
  };
}
const contacts = "011 528 8073 · WhatsApp 079 913 8831";
export function receiptPaper(r) {
  const rows = (items) =>
    items
      .map(
        ([k, v]) =>
          `<div class="row"><span>${esc(k)}</span><strong>${esc(v)}</strong></div>`,
      )
      .join("");
  return `<section class="sheet slipPaper"><div class="paperhead row"><div class="row">${logo}<div><strong>${co.name}</strong><br>${co.email}<br>${contacts}</div></div><div class="doctype">Receipt<sub>${esc(r.no)}</sub></div></div>
 <div class="billinfo"><div><small>Received from</small><strong>${esc(r.recipient)}</strong><br>${esc(r.email)}<br>${esc(r.mobile)}</div><div><small>Booking reference</small><b>${esc(r.ref)}</b><br>Issued ${r.at}</div></div>
 <div class="row amount"><b>Payment received</b><strong>${r.amount}</strong></div>
 <div class="slipDetails">${rows(r.details)}</div>
 <div class="asof">Booking balance after this payment · ZAR</div>
 <div class="slipDetails totalslip">${rows(r.totals)}</div>
 <p>${esc(r.notes)}</p><div class="bottomline">Afrika Dzonga Travel & Tours · ${esc(r.ref)} · ${esc(r.no)}</div></section>`;
}
function base64(bytes) {
  let raw = "";
  for (let start = 0; start < bytes.length; start += 8192)
    raw += String.fromCharCode(...bytes.subarray(start, start + 8192));
  return btoa(raw);
}
let resources;
async function pdfFile(r) {
  const load = async (url) => {
    const res = await fetch("./assets/" + url);
    if (!res.ok) throw Error("Missing print asset");
    return new Uint8Array(await res.arrayBuffer());
  };
  resources ??= Promise.all([
    import("./jspdf.js?v=adt33"),
    load("fonts/DMSans_400Regular.ttf"),
    load("fonts/DMSans_700Bold.ttf"),
    load("images/logo.webp").then(async bytes => {
      const img = await createImageBitmap(new Blob([bytes], {type:"image/webp"}));
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      canvas.getContext("2d").drawImage(img,0,0);
      img.close();
      return canvas;
    }),
  ]).catch((e) => {
    resources = null;
    throw e;
  });
  const [, normal, bold, brand] = await resources;
  const pdf = new globalThis.jspdf.jsPDF({
    unit: "pt",
    format: "a4",
    compress: true,
    putOnlyUsedFonts: true,
  });
  for (const [style, font] of [
    ["normal", normal],
    ["bold", bold],
  ]) {
    pdf.addFileToVFS(style + ".ttf", base64(font));
    pdf.addFont(style + ".ttf", "DM", style);
  }
  const blue = "#0649a4",
    navy = "#112e55",
    grey = "#516983";
  function text(
    v,
    x,
    y,
    size = 11,
    weight = false,
    color = navy,
    right = false,
    width = 470,
  ) {
    pdf
      .setFont("DM", weight ? "bold" : "normal")
      .setFontSize(size)
      .setTextColor(color);
    const lines = pdf.splitTextToSize(String(v), width);
    pdf.text(lines, x, y, {
      align: right ? "right" : "left",
      lineHeightFactor: 1.25,
    });
    return y + lines.length * size * 1.25;
  }
  pdf.setFillColor(blue).rect(0, 0, 596, 6, "F");
  pdf.setFillColor("#ff961e").rect(452,0,144,6,"F");
  pdf.setDrawColor("#cfdeef").line(42,114,553,114);
  pdf.addImage(brand, "PNG", 34, 30, 74, 74);
  text(co.name, 116, 54, 11, true);
  text(co.email, 116, 70, 10, false, grey);
  text(contacts, 116, 85, 10, false, grey);
  text("Receipt", 553, 64, 26, true, blue, true);
  text(r.no, 553, 84, 10, false, grey, true, 171);
  text("RECEIVED FROM", 42, 142, 10, true, blue);
  text("BOOKING REFERENCE", 352, 142, 10, true, blue);
  text(r.ref, 352, 163, 12, true);
  text("Issued " + r.at, 352, 181);
  let y = text(r.recipient, 42, 163, 12, true, navy, false, 285);
  y = text(r.email, 42, y + 3, 10, false, grey, false, 285);
  y = text(r.mobile, 42, y + 3, 10, false, grey) + 18;
  pdf.setFillColor("#eaf3ff").roundedRect(42, y, 511, 54, 5, 5, "F");
  pdf.setFillColor("#ff961e").rect(42, y+6, 3, 42, "F");
  text("Payment received", 55, y + 32, 13, true, blue);
  text(r.amount, 540, y + 34, 20, true, blue, true);
  y += 84;
  function row([label, value], last = false) {
    if (y > 737) {
      pdf.addPage();
      y = 55;
      text(r.no, 42, y, 11, true);
      y += 34;
    }
    if (last) pdf.setFillColor("#e7f6f2").roundedRect(36,y-15,523,25,3,3,"F");
    text(label, 42, y, 11, last, last ? "#04614e" : grey);
    y = text(value, 553, y, 11, true, last ? blue : navy, true, 325) + 16;
  }
  r.details.forEach((item) => row(item));
  y += 10;
  text("Booking balance after this payment · ZAR", 42, y, 12, true, blue);
  y += 29;
  r.totals.forEach((item, i) => row(item, i === 2));
  if (y > 700) {
    pdf.addPage();
    y = 50;
  }
  text(r.notes, 42, y + 20, 11, false, grey, false, 503);
  pdf.setDrawColor("#cfdeef").line(42, 780, 553, 780);
  text("Afrika Dzonga Travel & Tours · " + r.ref + " · " + r.no, 42, 802, 10, false, grey);
  return new File([pdf.output("arraybuffer")], r.no + ".pdf", {
    type: "application/pdf",
  });
}
function download(file) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
async function draft(file, to, r, message) {
  const boundary =
    "receipt-" + crypto.getRandomValues(new Uint32Array(3)).join("-");
  const wrap = (b) =>
    base64(b)
      .match(/.{1,76}/g)
      .join("\r\n");
  const data = [
    "X-Unsent: 1",
    "To: " + to,
    "Subject: Travel receipt " + r.no + " - " + r.ref,
    "MIME-Version: 1",
    'Content-Type: multipart/mixed; boundary="' + boundary + '"',
    "",
    "--" + boundary,
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    wrap(new TextEncoder().encode(message)),
    "--" + boundary,
    'Content-Type: application/pdf; name="' + file.name + '"',
    'Content-Disposition: attachment; filename="' + file.name + '"',
    "Content-Transfer-Encoding: base64",
    "",
    wrap(new Uint8Array(await file.arrayBuffer())),
    "--" + boundary + "--",
    "",
  ].join("\r\n");
  download(new File([data], r.no + ".eml", { type: "message/rfc822" }));
}
export function delivery(r, channel) {
  const panel = $("#editor");
  let file;
  const message = `Hello ${r.recipient},\n\nThank you for your payment of ${r.amount} on ${r.date} for ${r.service}. Your receipt is ${r.no} (booking ${r.ref}).\n\nAfrika Dzonga Travel & Tours`;
  panel.innerHTML = `<small>Send receipt</small><h3>${esc(r.recipient)}</h3><p>${r.amount} · ${r.date}<br>${r.no}.pdf</p>
 <div class="channels">${btn("Email", "emailTab")}${btn("WhatsApp", "waTab")}</div>
 <div id="mailOptions"><label>Recipient email<input type="email" required value="${esc(r.email)}"></label>
 ${btn("Package email + PDF", "packageMail", "blue")}
 <p>Open the .eml draft in a compatible mail app to review and send the attached receipt.</p>
 ${btn("Open Gmail + download PDF", "gmail", "secondary")}<p>Attach the downloaded PDF in Gmail before sending.</p></div>
 <div id="waOptions"><label>WhatsApp number<input type="tel" required value="${esc(r.mobile)}"></label>
 ${btn("Open chat + download PDF", "chat", "waSlip")}<p>Attach the downloaded PDF in the chat before sending.</p></div>
 <div id="native" hidden>${btn("Share PDF", "device", "blue")}<p>Choose the app and recipient in your device’s share menu. The PDF travels with the message.</p></div>
 <div role="status" aria-live="polite">Preparing PDF…</div>`;
  const action = (k) => panel.querySelector('[data-act="' + k + '"]');
  const status = panel.querySelector("[role=status]");
  const tab = (wa) => {
    $("#mailOptions").hidden = wa;
    $("#waOptions").hidden = !wa;
    action("emailTab").setAttribute("aria-pressed", String(!wa));
    action("waTab").setAttribute("aria-pressed", String(wa));
    if (file) status.textContent = "Check the recipient before sending.";
  };
  action("emailTab").onclick = () => tab(false);
  action("waTab").onclick = () => tab(true);
  tab(channel === "waSlip");
  const save = $('[data-act="downloadSlip"]');
  const controls = [
    save,
    ...panel.querySelectorAll("div:not(.channels)>button"),
  ];
  controls.forEach((b) => (b.disabled = true));
  pdfFile(r)
    .then((f) => {
      if (!panel.isConnected) return;
      file = f;
      controls.forEach((b) => (b.disabled = false));
      status.textContent = "Check the recipient before sending.";
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        $("#native").hidden = false;
        const wa = $("#waOptions");
        panel.insertBefore($("#native"), $("#mailOptions"));
        action("device").textContent = wa.hidden
          ? "Share PDF via email"
          : "Share PDF via WhatsApp";
        action("emailTab").onclick = () => {
          tab(false);
          action("device").textContent = "Share PDF via email";
        };
        action("waTab").onclick = () => {
          tab(true);
          action("device").textContent = "Share PDF via WhatsApp";
        };
      }
    })
    .catch(
      () =>
        (status.textContent =
          "PDF unavailable. Use Print / Save PDF and attach the file manually."),
    );
  save.onclick = () => download(file);
  action("device").onclick = async () => {
    try {
      await navigator.share({ files: [file] });
    } catch (e) {
      status.textContent =
        e.name === "AbortError"
          ? "Sharing cancelled."
          : "Sharing unavailable. Download the PDF to attach it manually.";
    }
  };
  const address = () => {
    const input = $("#mailOptions input");
    input.setCustomValidity(
      /^[a-z0-9._+%-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(input.value)
        ? ""
        : "Check the email address.",
    );
    return input.reportValidity() ? input.value : "";
  };
  action("packageMail").onclick = async () => {
    const to = address();
    if (!to) return;
    try {
      await draft(file, to, r, message);
      status.textContent =
        "Draft prepared. Open the .eml file to review and send.";
    } catch {
      status.textContent =
        "Could not create a draft. Download the PDF and attach it manually.";
    }
  };
  action("gmail").onclick = () => {
    const to = address();
    if (!to) return;
    window.open(
      "https://mail.google.com/mail/?" +
        new URLSearchParams({
          view: "cm",
          fs: "1",
          to,
          su: "Travel receipt " + r.no,
          body: message,
        }),
      "_blank",
      "noopener,noreferrer",
    );
    download(file);
  };
  action("chat").onclick = () => {
    const input = $("#waOptions input");
    const phone = input.value.replace(/[\s()+-]/g, "").replace(/^0/, "27");
    input.setCustomValidity(
      /^[1-9]\d{7,14}$/.test(phone) ? "" : "Check the phone number.",
    );
    if (!input.reportValidity()) return;
    window.open(
      "https://wa.me/" + phone + "?text=" + encodeURIComponent(message),
      "_blank",
      "noopener,noreferrer",
    );
    download(file);
  };
}
