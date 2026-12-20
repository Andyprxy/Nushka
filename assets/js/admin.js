import { mode } from "./config.js";
import { bootstrap, syncEntry, useExamples } from "./store.js";
import { testing } from "./api.js";
import { dateSelect, upcoming, range } from "./schedule.js";
import { sitePath } from "./site-path.js";
import { requireStaff } from "./auth.js";
import {
  read,
  update,
  reset,
  amend,
  transaction,
  active,
  customer,
  seats,
} from "./store.js";
import {
  $,
  esc,
  btn,
  drawer,
  dialog,
  money,
  field as f,
  bind,
  submit,
  i,
  pic,
  today,
  logo,
  photos,
} from "./ui.js";
import { paid, due, paymentStatus } from "./pricing.js";
import { booking } from "./booking.js";
import { prepare, showDocument, openReceipt } from "./documents.js";
import { summary, manifest, progress } from "./reports.js";
if (testing || requireStaff()) start();
function start() {
  if (testing) document.body.classList.add("sheet-test");
  const pages = {
    "": ["Overview", "grid"],
    bookings: ["Bookings", "bag"],
    customers: ["Customers", "users"],
    payments: ["Payments", "wallet"],
    invoices: ["Invoices & receipts", "document"],
  };
  const previous = sitePath.split("/")[2] || "";
  let route = Object.hasOwn(pages, previous) ? previous : "";
  let query = new URLSearchParams(location.search);
  const statuses = ["Pending", "Confirmed"];
  const displayStatus = (b) => (active(b) ? "Confirmed" : "Pending");
  const main = $("main"),
    link = (k, filter = "") => "./admin/" + (k ? k + "/" : "") + filter;
  document.body.insertAdjacentHTML(
    "afterbegin",
    `<aside><a href="./">${logo}</a><div class="desk-title">Travel desk</div><nav>${Object.entries(
      pages,
    )
      .map(
        ([k, [label, icon]]) =>
          `<a class="${route === k ? "chosen" : ""}" href="${link(k)}">${i(icon)} ${label}</a>`,
      )
      .join(
        "",
      )}</nav><a class="return" href="./">${i("out")} Customer site</a></aside>`,
  );
  document
    .querySelector("nav .chosen")
    .scrollIntoView({ block: "nearest", inline: "nearest" });
  let db,
    loading = false,
    connectionError = "",
    loaded = !testing;
  async function connect() {
    if (loading) return;
    loading = true;
    render();
    try {
      await bootstrap();
      loaded = true;
      connectionError = "";
    } catch (e) {
      connectionError = e.message;
      if (!loaded) useExamples();
    } finally {
      loading = false;
      render();
    }
  }
  function lockPreview() {
    if (!testing || (!loading && !connectionError)) return;
    document
      .querySelectorAll("main [data-act],dialog [data-act]")
      .forEach((el) => {
        const op = el.dataset.act.split(":")[0];
        if (op === "reload") el.disabled = loading;
        else if (!["view", "record", "history", "unseen"].includes(op))
          el.disabled = true;
      });
    if (!loaded)
      document
        .querySelectorAll("dialog a")
        .forEach((a) => a.removeAttribute("href"));
  }
  const seenKey = "adt:seen:" + mode;
  const seen = JSON.parse(localStorage.getItem(seenKey) || "{}");
  const version = (b) =>
    [
      b.created,
      b.revision,
      b.status,
      b.transactions.length,
      b.history.length,
      b.transactions.at(-1)?.recorded,
      b.history.at(-1)?.at,
    ].join("|");
  const unread = (b) => loaded && seen[b.ref] !== version(b);
  const dot =
    '<span role="img" aria-label="Unseen change" title="Unseen change" class="newdot"></span>';
  function markRead(b) {
    if (!loaded) return;
    seen[b.ref] = version(b);
    localStorage.setItem(seenKey, JSON.stringify(seen));
    render();
  }
  const table = (headers, rows) =>
    rows.length
      ? `<div class="overflow"><table><thead><tr>${headers.map((h) => "<th>" + h + "</th>").join("")}</tr></thead><tbody>${rows.map((row) => "<tr>" + row.map((v, j) => `<td data-label="${headers[j]}">${v}</td>`).join("") + "</tr>").join("")}</tbody></table></div>`
      : '<p class="empty">No matching records.</p>';
  const status = (s) => `<span class="badge ${s.split(" ")[0]}">${s}</span>`;
  const open = (b) =>
    btn(
      (unread(b) ? dot : "") + esc(b.name) + "<sub>" + b.ref + "</sub>",
      "view:" + b.ref,
    );
  const closed = (b) => ["Declined", "Cancelled"].includes(b.status);
  const group = (b) => b.p.id + "|" + b.date;
  const filtered = (key) =>
    db.bookings.filter((b) => group(b) === key && !closed(b));
  const count = (rows) => rows.reduce((s, b) => s + b.count, 0);
  const sum = (rows, fn) => money(rows.reduce((s, b) => s + fn(b), 0));
  const bookings = (rows) =>
    table(
      [
        "Guest / Ref",
        "Package",
        "Departure",
        "Guests",
        "Value",
        "Paid",
        "Balance",
        "Status",
        "Action",
      ],
      rows.map((b) => [
        open(b),
        `<div class="thumb">${pic(b.p.image, false, true)}${esc(b.p.name)}</div>`,
        range(b.date, b.p.nights),
        b.count,
        money(b.total),
        money(paid(b)),
        closed(b) ? "—" : money(due(b)),
        status(displayStatus(b)),
        paid(b) < b.deposit
          ? btn("Record deposit", "pay:" + b.ref)
          : btn("Open", "view:" + b.ref),
      ]),
    );
  const last = (b) => b.transactions.findLast((t) => t.by);
  const lastTime = (b) => {
    const t = last(b);
    return t?.recorded || t?.verified || t?.date || "";
  };
  const shortDate = (iso) =>
    new Date(iso + "T12:00:00Z").toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  function ledger(b, selecting = false) {
    let balance = b.total;
    return (
      b.transactions
        .map((t) => {
          if (t.by) balance -= t.amount;
          const when = t.recorded || t.verified;
          const timestamp = when
            ? new Date(when).toLocaleString("en-GB", {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: "Africa/Johannesburg",
              }) + " SAST"
            : shortDate(t.date);
          return `<div class="ledger-entry"><div class="row"><strong>${t.by ? (t.amount < 0 ? "Refund" : "Payment") : "Previous entry · excluded"}</strong><b class="${t.amount < 0 ? "refund" : ""}">${t.amount < 0 ? "−" : "+"}${money(Math.abs(t.amount))}</b></div>
      <div>${shortDate(t.date)} · ${esc(t.method)} · ${esc(t.reference)}</div>
      ${t.notes ? "<p>" + esc(t.notes) + "</p>" : ""}<sub>Recorded by ${esc(t.operator || t.by || "Travel desk")} · ${timestamp}</sub>
      <strong>Balance after entry · ${money(t.balanceAfter ?? balance)}</strong>
 ${t.by && t.amount > 0 ? `<div class="sendrow">${btn(i("document") + " Open receipt", "slip:" + b.ref + ":" + encodeURIComponent(t.reference), "slip")}${selecting ? "" : btn("Email", "mailSlip:" + b.ref + ":" + encodeURIComponent(t.reference), "mailSlip") + btn("WhatsApp", "waSlip:" + b.ref + ":" + encodeURIComponent(t.reference), "waSlip")}</div>` : ""}</div>`;
        })
        .reverse()
        .join("") || "<p>No payments recorded.</p>"
    );
  }
  function history(b, selecting = false) {
    drawer(
      selecting ? "Choose a payment" : "Payment history",
      `<div class="scroll"><h3>${esc(b.name)}</h3><b>${b.ref}</b><p>${esc(b.p.name)} · ${range(b.date, b.p.nights)}</p>
    <div class="balance">${progress(b)}</div>
    <h3>Latest first</h3>${ledger(b, selecting)}</div>`,
    );
  }
  function render() {
    if (loading && !loaded) {
      db = { bookings: [] };
      main.innerHTML = `<div class="heading"><h1>${route ? pages[route][0] : "Booking overview"}</h1></div><div role="status" class="deskNotice">Loading bookings and payments…</div>`;
      return;
    }
    db = read();
    const all = db.bookings.filter((b) => !closed(b)),
      pending = all.filter((b) => !active(b));
    const changes = all.filter(unread);
    const nav = $('nav a[href="./admin/bookings/"]');
    nav.querySelector(".newdot")?.remove();
    if (changes.length) nav.insertAdjacentHTML("beforeend", dot);
    const controls = {
      "": btn(i("plus") + " New booking", "new", "blue"),
      bookings: btn(i("plus") + " New booking", "new", "blue"),
      customers: `<span class="guestcount">${all.filter(customer).length} confirmed bookings · ${count(all.filter(customer))} travellers</span>`,
      payments: btn(i("plus") + " Record payment", "pick:pay", "blue"),
      invoices:
        btn("Statement", "pick:Statement", "secondary") +
        btn("New receipt", "pick:Receipt", "secondary") +
        btn(i("plus") + " New invoice", "pick:Invoice", "blue"),
    };
    const modes = {
      bookings: ["All bookings", ...statuses, "Unseen changes"],
      customers: [
        "All customers",
        "Special requests",
        "Private rooms",
        "Group of 10+",
        "Outstanding",
        "Fully paid",
      ],
      payments: [
        "All payments",
        "Outstanding",
        "Fully paid",
        "Partial deposits",
        "Refunds",
      ],
      invoices: ["All documents", "Invoices", "Receipts", "Statements"],
    };
    if (testing) {
      controls[""] = btn("Refresh data", "reload", "secondary") + controls[""];
      controls.bookings = controls[""];
    }
    const oldSearch = $("#search")?.value ?? "",
      oldMode =
        $("#mode")?.value ||
        query.get("status") ||
        (route === "bookings" && !query.has("group") ? "Pending" : "");
    const search = `<div class="searchbox">${i("search")}<input type="search" id="search" aria-label="Search by name or reference" placeholder="Name or reference" value="${esc(oldSearch)}"></div>`;
    const tools = route
      ? `<div class="tools">${search}<select id="mode" aria-label="Filter records">${modes[route].map((s) => `<option ${oldMode === s ? "selected" : ""}>${s}</option>`).join("")}</select>${route === "bookings" && changes.length ? btn(dot + changes.length + " unseen", "unseen", "changes") : ""}<span id="matches"></span></div>`
      : "";
    const notice = loading
      ? '<div class="deskNotice" role="status">Refreshing bookings…</div>'
      : connectionError
        ? `<div class="deskNotice" role="alert"><div><strong>${loaded ? "Last loaded records" : "Sample records"} · Read only</strong><br>${esc(connectionError)}</div>${btn("Try again", "reload", "secondary")}</div>`
        : "";
    main.innerHTML = `${notice}<div class="row heading"><div><small>Afrika Dzonga / Travel desk</small><h1>${route ? pages[route][0] : "Booking overview"}</h1></div><div class="actions">${controls[route]}</div></div>${!route ? summary(all) : ""}
    <div class="card list">${tools || '<div class="tools"><h3>Recent bookings</h3><a href="./admin/bookings/?status=All+bookings">View all bookings →</a></div>'}<div id="rows"></div></div><div id="below"></div>
    <p class="foot">${testing ? "Test workspace · Documents last until reload · " + btn("Refresh data", "reload") : "Changes stay on this browser · " + btn("Reset records", "reset")}</p>`;
    const renderRows = () => {
      const term = ($("#search")?.value || "").trim().toLowerCase(),
        mode = $("#mode")?.value;
      const matches = (b, ...extra) =>
        [
          b.name,
          b.email,
          b.mobile,
          b.ref,
          b.customerId,
          b.p?.name,
          b.date,
          ...extra,
        ]
          .join(" ")
          .toLowerCase()
          .includes(term);
      const rows = all.filter((b) => matches(b));
      const tripName = (b) =>
        `<div class="thumb">${pic(b.p.image, false, true)}<span>${esc(b.p.name)}<sub>${esc(b.p.country)} · ${b.count} travelling</sub></span></div>`;
      let results = "",
        n = 0;
      if (!route) results = bookings(all.slice(0, 5));
      if (route === "bookings") {
        const list = rows.filter(
          (b) =>
            (!query.get("group") || group(b) === query.get("group")) &&
            (mode === "All bookings" ||
              displayStatus(b) === mode ||
              (mode === "Unseen changes" && unread(b))),
        );
        list.sort((a, b) => b.created.localeCompare(a.created));
        n = list.length;
        results =
          (query.get("group")
            ? '<a class="all" href="./admin/bookings/">Clear filters</a>'
            : "") + bookings(list);
      }
      if (route === "customers") {
        const list = rows
          .filter(
            (b) =>
              customer(b) &&
              ({
                "Special requests": !!b.notes?.trim(),
                "Private rooms": b.rooms > 0,
                "Group of 10+": b.count >= 10,
                Outstanding: due(b) > 0,
                "Fully paid": due(b) === 0,
              }[mode] ??
                true),
          )
          .sort((a, b) => a.date.localeCompare(b.date));
        n = list.length;
        results = table(
          [
            "Customer / Ref",
            "Destination & dates",
            "Travellers",
            "Accommodation",
            "Action",
          ],
          list.map((b) => [
            btn(
              esc(b.name) + "<sub>" + esc(b.ref) + "</sub>",
              "record:" + b.ref,
            ),
            `<div class="thumb">${pic(b.p.image, false, true)}<span>${esc(b.p.name)}<sub>${range(b.date, b.p.nights)}</sub></span></div>`,
            `<span class="party">${i("users")} ${b.count}</span>`,
            esc(b.stay || "Unspecified") +
              `<sub>${b.rooms ? b.rooms + " private room" + (b.rooms === 1 ? "" : "s") : "No private rooms"}</sub>${b.notes?.trim() ? '<span class="requestflag">Special request</span>' : ""}`,
            btn("View record " + i("next"), "record:" + b.ref, "recordlink"),
          ]),
        );
      }
      if (route === "payments") {
        const list = all.filter((b) => {
          if (!term && !b.transactions.length && mode !== "Outstanding")
            return false;
          if (
            !matches(
              b,
              ...b.transactions.flatMap((t) => [t.reference, t.date, t.method]),
            )
          )
            return false;
          if (mode === "Outstanding") return due(b) > 0;
          if (mode === "Fully paid") return due(b) === 0;
          if (mode === "Partial deposits") return !active(b) && paid(b) > 0;
          if (mode === "Refunds")
            return b.transactions.some((t) => t.by && t.amount < 0);
          return true;
        });

        list.sort((a, b) => lastTime(b).localeCompare(lastTime(a)));
        n = list.length;
        const legend = `<div class="paylegend"><span class="early">Under 30%</span><span class="middle">30–69%</span><span class="high">70–99%</span><span class="settled">Fully paid</span></div>`;
        results =
          legend +
          table(
            [
              "Customer / Ref",
              "Destination",
              "Last recorded",
              "Payment progress",
              "Actions",
            ],
            list.map((b) => {
              const t = last(b);
              const record = t
                ? `<strong>${t.amount < 0 ? "Refund " : ""}${money(Math.abs(t.amount))}</strong><sub>${shortDate(t.date)} · ${esc(t.method)}</sub><sub>${esc(t.reference)}</sub>`
                : "No payment yet";
              return [
                open(b),
                `<div class="tripcell">${tripName(b)}${"<sub>" + range(b.date, b.p.nights) + "</sub>"}</div>`,
                `<div>${record}</div>`,
                progress(b) +
                  (!customer(b)
                    ? `<sub>${paid(b) < b.deposit ? money(b.deposit - paid(b)) + " to secure deposit" : "Check departure capacity"}</sub>`
                    : ""),
                `<div class="paylinks">${due(b) ? btn("Record payment", "pay:" + b.ref) : btn("Record refund", "pay:" + b.ref)}${btn(i("clock") + " History", "history:" + b.ref, "history-link")}</div>`,
              ];
            }),
          );
      }
      if (route === "invoices") {
        const docs = db.documents.filter(
          (d) =>
            matches(d.b, d.no, d.recipient, d.email) &&
            (mode === "All documents" || mode === d.type + "s"),
        );
        n = docs.length;
        results = docs.length
          ? table(
              ["Document", "Customer / Ref", "Issued", "Amount", "Action"],
              docs.map((d) => [
                btn(d.type + " " + d.no, "doc:" + d.no),
                esc(d.recipient || d.b.name) + "<sub>" + d.b.ref + "</sub>",
                d.at,
                money(
                  d.amount ?? (d.type === "Receipt" ? paid(d.b) : due(d.b)),
                ) + (d.type === "Statement" ? "<sub>Balance due</sub>" : ""),
                btn("View / PDF", "doc:" + d.no),
              ]),
            )
          : `<div class="empty"><h3>${term || db.documents.length ? "No matching documents" : "Prepare a document"}</h3><p>Choose a booking to fill in the customer, trip and payment details.</p>${btn("Prepare invoice", "pick:Invoice", "blue")}</div>`;
      }
      $("#rows").innerHTML = results;
      lockPreview();
      if ($("#matches"))
        $("#matches").textContent = n + " record" + (n === 1 ? "" : "s");
    };
    if (route) {
      $("#search").oninput = renderRows;
      $("#mode").onchange = renderRows;
    }
    renderRows();
    if (!route) {
      const groups = [
        ...new Set(all.filter((b) => b.date >= today()).map(group)),
      ].sort((a, b) => a.split("|")[1].localeCompare(b.split("|")[1]));
      $("#below").innerHTML =
        `<div class="card list scheduled"><div class="tools"><h3>Upcoming departures</h3>${btn("Manage packages", "manage")}${btn("Set capacity", "dep")}</div>${table(
          [
            "Trip",
            "Dates",
            "Confirmed guests",
            "Pending guests",
            "Balance due",
            "Manifest",
          ],
          groups.map((key) => {
            const rows = filtered(key),
              b = rows[0],
              cap = db.departures.find(
                (d) => d.date === b.date && d.id === b.p.id,
              )?.capacity;
            return [
              esc(b.p.name),
              range(b.date, b.p.nights),
              count(rows.filter(active)) + " / " + (cap || "—"),
              count(rows.filter((r) => !active(r))),
              sum(rows, due),
              btn("View group", "group:" + key),
            ];
          }),
        )}</div>`;
      if (db.requests.length)
        $("#below").insertAdjacentHTML(
          "beforeend",
          `<div class="card list scheduled"><div class="tools"><h3>Travel enquiries</h3></div>${table(
            ["Guest", "Request", "Date", "Progress", "Action"],
            db.requests.map((r) => [
              esc(r.name) + "<sub>" + r.ref + "</sub>",
              esc(r.destination) +
                " · " +
                (r.kind === "transport" ? "Transport" : "Custom"),
              r.date,
              esc(r.status),
              btn("Review", "lead:" + r.ref),
            ]),
          )}</div>`,
        );
    }
    lockPreview();
  }
  function choose(op) {
    const eligible = db.bookings.filter(
      (b) =>
        !closed(b) &&
        (op !== "Statement" ||
          customer(b) ||
          b.transactions.some((t) => t.by)) &&
        (op !== "Receipt" || b.transactions.some((t) => t.by && t.amount > 0)),
    );
    drawer(
      op === "pay" ? "Record payment" : "Prepare " + op.toLowerCase(),
      `<div class="scroll"><label>Find a customer<input type="search" id="pickSearch" placeholder="Name or booking reference"></label><div id="choices"></div></div>`,
    );
    const show = () => {
      const q = $("#pickSearch").value.trim().toLowerCase();
      $("#choices").innerHTML =
        eligible
          .filter((b) =>
            [b.name, b.customerId, b.ref, b.p.name]
              .join(" ")
              .toLowerCase()
              .includes(q),
          )
          .map((b) =>
            btn(
              `<span>${esc(b.name)} · ${b.ref}<sub>${esc(b.p.name)} · ${range(b.date, b.p.nights)}</sub><sub>${money(paid(b))} paid · ${money(due(b))} due</sub></span>${i("next")}`,
              op + ":" + b.ref,
              "pickrow",
            ),
          )
          .join("") ||
        "<p>No matching bookings." +
          (op === "Receipt" ? " Receipts require a recorded payment." : "") +
          "</p>";
    };
    $("#pickSearch").oninput = show;
    show();
    $("#pickSearch").focus();
  }

  function edit(title, fields, save, label = "Save changes", prefix = "") {
    drawer(
      title,
      `<div class="scroll">${prefix}<form>${fields}${submit(label)}</form></div>`,
    );
    bind($("dialog form"), save);
  }
  function finish(fn) {
    update(fn);
    dialog.close();
    render();
  }
  const contact = (b) =>
    `<p>${esc(b.email)} · ${esc(b.mobile)}</p><div class="actions"><a href="mailto:${encodeURIComponent(b.email)}">Email</a><a href="tel:${esc(b.mobile)}">Call</a><a href="https://wa.me/${b.mobile.replace(/\D/g, "").replace(/^0/, "27")}">WhatsApp</a></div>`;
  function customerRecord(ref) {
    const b = read().bookings.find((x) => x.ref === ref && customer(x));
    if (!b) throw Error("This booking is no longer confirmed.");
    const others = db.bookings.filter(
      (x) => x.customerId === b.customerId && x.ref !== b.ref && customer(x),
    );
    const item = (label, value) =>
      `<div><dt>${label}</dt><dd>${esc(String(value))}</dd></div>`;
    drawer(
      "Customer record",
      `<div class="scroll profile">
 <div class="row"><small>${esc(ref)}</small>${status("Confirmed")}</div>
 <h3>${esc(b.name)}</h3>${contact(b)}
 <div class="journey">${pic(b.p.image)}<div><small>${esc(b.p.country)}</small><strong>${esc(b.p.name)}</strong><div>${range(b.date, b.p.nights)}</div></div></div>
 <dl>${item("Travellers", b.count)}${item("Nights", b.p.nights)}${item("Accommodation", b.stay || "Unspecified")}${item("Private rooms", b.rooms ?? 0)}</dl>
 <div class="requests"><strong>Special requests</strong><div class="multiline">${esc(b.notes?.trim() || "No special requests")}</div></div>
 <dl>${item("Customer ID", b.customerId)}${item("Booking reference", b.ref)}${item("Booked on", shortDate(b.created.slice(0, 10)))}${item("Terms & privacy", b.consent ? "Acknowledged" : "Not recorded")}</dl>
 <div class="balance">${progress(b)}</div>
 ${others.length ? "<h3>Other confirmed trips</h3>" + others.map((x) => btn(esc(x.ref) + " · " + esc(x.p.name) + " · " + range(x.date, x.p.nights), "record:" + x.ref, "pickrow")).join("") : ""}
 </div>`,
    );
  }
  function view(ref) {
    db = read();
    const b = db.bookings.find((x) => x.ref === ref);
    const history = ledger(b);
    const info = `<h3>${esc(b.name)}</h3>${contact(b)}<h3>${esc(b.p.name)}</h3><p>${esc(b.stay)} · ${esc(b.notes)}</p>${status(displayStatus(b))} ${paymentStatus(b)}
 <div class="balance">${progress(b)}<p>${paid(b) >= b.deposit ? "Deposit secured · " + money(b.deposit) : money(b.deposit - paid(b)) + " still needed for the deposit"}</p></div>
 <div class="actions">${btn("Record payment", "pay:" + ref, "blue")}${btn("Invoice", "Invoice:" + ref)}${paid(b) > 0 ? btn("Receipt", "Receipt:" + ref) : ""}</div><h3>Payment history</h3>${history || "No payments"}<h3>Reservation</h3>`;
    let attachment = "";
    if (/^https:\/\/drive\.google\.com\//.test(b.fileURL))
      attachment = `<p><a href="${esc(b.fileURL)}" rel="noopener noreferrer" target="_blank">Open booking file ↗</a></p>`;
    if (testing) {
      drawer(
        ref,
        `<div class="scroll">${info}${range(b.date, b.p.nights)} · ${b.count} travellers · ${b.rooms} private rooms<p>Customer ID · ${esc(b.customerId)}</p>${attachment}</div>`,
      );
      return;
    }
    const fields =
      dateSelect(
        { ...b.p, dates: db.packages.find((p) => p.id === b.p.id)?.dates },
        "",
        b.date,
      ) +
      '<div class="two">' +
      f("count", "Travellers", "number", b.count, "required min=1 max=999") +
      f("rooms", "Private rooms", "number", b.rooms, "required min=0") +
      "</div><p>Confirmation follows the recorded deposit and the departure capacity automatically.</p>" +
      f("internal", "Internal notes", "text", b.internal, "") +
      "<details><summary>Amendment history</summary>" +
      b.history.map((h) => "<p>" + esc(JSON.stringify(h)) + "</p>").join("") +
      "</details>";
    edit(
      ref,
      fields,
      (d) =>
        finish((x) =>
          amend(
            x,
            x.bookings.find((y) => y.ref === ref),
            d,
          ),
        ),
      "Save booking",
      info,
    );
    dialog.dataset.ref = ref;
  }
  const packages = () => db.packages.map((p) => p.name);
  if (testing) {
    function navigate() {
      const selected = [...document.querySelectorAll("nav a")].find(
        (a) => new URL(a.href).pathname === location.pathname,
      );
      if (!selected) return;
      route = new URL(selected.href).pathname
        .split("/admin/")[1]
        .replaceAll("/", "");
      query = new URLSearchParams(location.search);
      document
        .querySelectorAll("nav a")
        .forEach((a) => a.classList.toggle("chosen", a === selected));
      dialog.close();
      main.replaceChildren();
      render();
      scrollTo(0, 0);
    }
    document.addEventListener("click", (e) => {
      const a = e.target.closest("a");
      if (!a || a.target || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const url = new URL(a.href);
      if (
        [...document.querySelectorAll("nav a")].some(
          (n) =>
            new URL(n.href).pathname === url.pathname &&
            url.origin === location.origin,
        )
      ) {
        e.preventDefault();
        window.history.pushState(null, "", a.href);
        navigate();
      }
    });
    addEventListener("popstate", navigate);
  }
  document.onclick = async (e) => {
    const a = e.target.closest("[data-act]")?.dataset.act;
    if (!a) return;
    const [op, key, source] = a.split(":"),
      b = db.bookings.find((x) => x.ref === key);
    if (
      testing &&
      (loading || connectionError) &&
      !["reload", "view", "record", "history", "unseen"].includes(op)
    )
      return;
    try {
      if (op === "unseen") {
        $("#search").value = "";
        $("#mode").value = "Unseen changes";
        $("#mode").onchange();
        return;
      }
      if (["view", "record"].includes(op) && b) markRead(b);
      if (testing && op === "reload") {
        await connect();
        return;
      }
      if (op === "history" || op === "Receipt") {
        if (testing && !connectionError && !loading) {
          await syncEntry(b);
          render();
        }
        const fresh = db.bookings.find((x) => x.ref === key);
        markRead(fresh);
        history(fresh, op === "Receipt");
        return;
      }
      if (testing && ["manage", "dep", "package", "reset"].includes(op)) return;
      if (testing && op === "lead") {
        const r = db.requests.find((x) => x.ref === key);
        drawer(
          key,
          '<div class="scroll">' +
            contact(r) +
            Object.entries(r)
              .map(([k, v]) => `<p>${esc(k)} · ${esc(String(v))}</p>`)
              .join("") +
            "</div>",
        );
        return;
      }
      if (op === "view") view(key);
      if (
        op === "new" &&
        !db.packages.some((p) => p.published && p.deposit && upcoming(p).length)
      )
        throw Error(
          "Publish a package with a deposit and upcoming departure first.",
        );
      if (op === "new")
        edit(
          "New booking",
          f(
            "trip",
            "Select package",
            db.packages
              .filter((p) => p.published && p.deposit && upcoming(p).length)
              .map((p) => p.name),
          ),
          (d) =>
            booking(
              "booking",
              db.packages.find((p) => p.name === d.trip),
              2,
              "",
              testing
                ? async () => {
                    try {
                      await bootstrap();
                      render();
                    } catch {
                      alert(
                        "Booking saved. Start the sniffer test listener and select Refresh data.",
                      );
                    }
                  }
                : render,
            ),
          "Continue",
        );
      if (op === "record") customerRecord(key);
      if (op === "pick") choose(key);
      if (op === "manage")
        drawer(
          "Manage packages",
          '<div class="scroll">' +
            btn("Add package", "package", "blue") +
            db.packages
              .map(
                (p) =>
                  '<div class="pickrow"><span>' +
                  esc(p.name) +
                  "<sub>" +
                  money(p.price) +
                  " · " +
                  (p.published ? "Published" : "Hidden") +
                  "</sub></span>" +
                  btn("Edit", "package:" + p.id) +
                  btn("Dates", "dep:" + p.id) +
                  "</div>",
              )
              .join("") +
            "</div>",
        );
      if (op === "pay") {
        const id = crypto.randomUUID();
        edit(
          due(b) ? "Record payment" : "Record refund",
          f(
            "reference",
            "Payment reference",
            "text",
            "",
            "required maxlength=80",
          ) +
            f(
              "amount",
              "Amount in rand",
              "number",
              paid(b) < b.deposit
                ? ((b.deposit - paid(b)) / 100).toFixed(2)
                : "",
              "required min=0.01 step=0.01",
            ) +
            f(
              "date",
              "Payment date",
              "date",
              today(),
              "required max=" + today(),
            ) +
            f(
              "method",
              "Method",
              !due(b)
                ? ["Refund"]
                : paid(b)
                  ? ["EFT", "Cash", "Card", "Refund"]
                  : ["EFT", "Cash", "Card"],
            ) +
            f("notes", "Notes", "text", "", ""),
          async (d) => {
            if (testing) await syncEntry(b, d, id);
            else
              update((x) =>
                transaction(
                  x,
                  x.bookings.find((y) => y.ref === key),
                  d,
                ),
              );
            render();
            if (route === "bookings" || !route) view(key);
            else history(db.bookings.find((x) => x.ref === key));
          },
          due(b) ? "Record payment" : "Record refund",
          `<h3>${esc(b.name)}</h3><b>${b.ref}</b><p>${esc(b.p.name)} · ${range(b.date, b.p.nights)}</p>${progress(b)}<p>Required deposit · ${money(b.deposit)}<br>${paid(b) < b.deposit ? money(b.deposit - paid(b)) + " more confirms this booking." : "A refund below the deposit returns this booking to Pending."}</p>`,
        );
      }
      if (["slip", "mailSlip", "waSlip"].includes(op))
        openReceipt(key, decodeURIComponent(source), render, op);
      if (["Invoice", "Statement"].includes(op)) prepare(key, op, render);
      if (op === "doc") showDocument(db.documents.find((d) => d.no === key));
      if (op === "print") window.print();
      if (
        op === "reset" &&
        confirm(
          "Delete all locally saved records and restore the starting list?",
        )
      ) {
        localStorage.removeItem(seenKey);
        for (const k of Object.keys(seen)) delete seen[k];
        reset();
        render();
      }
      if (op === "lead") {
        const r = db.requests.find((x) => x.ref === key);
        edit(
          key,
          f(
            "status",
            "Progress",
            ["Pending", "Contacted", "Quoted", "Closed"],
            r.status,
          ) + f("internal", "Internal notes", "text", r.internal, ""),
          (d) =>
            finish((x) =>
              Object.assign(
                x.requests.find((y) => y.ref === key),
                d,
              ),
            ),
          "Save",
          contact(r) +
            Object.entries(r)
              .filter(
                ([k]) =>
                  ![
                    "submission",
                    "internal",
                    "status",
                    "rooms",
                    "consent",
                  ].includes(k),
              )
              .map(([k, v]) => `<p>${k} · ${esc(v)}</p>`)
              .join(""),
        );
      }
      if (op === "group") {
        const rows = filtered(key);
        drawer(
          "Passenger groups",
          `<div class="scroll"><div class="sheet"><h3>${esc(db.packages.find((p) => p.id === key.split("|")[0]).name)} · ${key.split("|")[1]}</h3>${rows.map((b) => `<p>${open(b)} · ${displayStatus(b)} · ${b.count} guests<br>${esc(b.stay)} · ${b.rooms} private · ${esc(b.notes)}<br>Deposit ${money(b.deposit)} · Paid ${money(paid(b))} · Due ${money(due(b))}</p>`).join("")}</div><div class="actions">${btn("Export CSV", "csv:" + key)}${btn("Print", "print")}<a href="./admin/bookings/?group=${encodeURIComponent(key)}">Filter bookings</a></div></div>`,
        );
      }
      if (op === "csv") manifest(filtered(key));
      if (op === "dep") {
        const [id, date] = (key || "").split("|"),
          dep = db.departures.find((x) => x.id === id && x.date === date);
        edit(
          "Set departure",
          f(
            "trip",
            "Package",
            packages(),
            db.packages.find((p) => p.id === id)?.name,
          ) +
            f("date", "Departure", "date", date) +
            f("capacity", "Seats", "number", dep?.capacity, "required min=1") +
            "<p>Only add dates confirmed by the operator. New dates appear in the customer catalogue on this browser.</p>",
          (d) =>
            finish((x) => {
              const p = x.packages.find((p) => p.name === d.trip);
              if (
                !d.date.startsWith(p.year + "-") ||
                +d.capacity < seats(x, p.id, d.date)
              )
                throw Error(
                  "Check the package year and confirmed passenger count.",
                );
              const old = x.departures.find(
                (y) => y.id === p.id && y.date === d.date,
              );
              if (old) old.capacity = +d.capacity;
              else
                x.departures.push({
                  id: p.id,
                  date: d.date,
                  capacity: +d.capacity,
                });
            }),
        );
      }
      if (op === "package") {
        const p = db.packages.find((p) => p.id === key) || {
          year: 2027,
          country: "Mozambique",
          threshold: 10,
          discount: 5,
          supplement: 75000,
        };
        const cash = ["price", "deposit", "supplement"];
        edit(
          "Package details",
          [
            "name",
            "country",
            "description",
            "image",
            "price",
            "deposit",
            "year",
            "nights",
            "transport",
            "includes",
            "excludes",
            "threshold",
            "discount",
            "supplement",
            "published",
          ]
            .map((k) => {
              const num = ["year", "nights", "threshold", "discount"].includes(
                  k,
                ),
                rand = cash.includes(k);
              return f(
                k,
                {
                  name: "Package name",
                  image: "Local photograph",
                  price: "Rate per person (R)",
                  deposit: "Deposit per guest (R)",
                  threshold: "Group size threshold",
                  discount: "Discount (%)",
                  supplement: "Private room per night (R)",
                }[k] || k,
                k === "image"
                  ? Object.keys(photos)
                  : k === "published"
                    ? ["Hidden", "Published"]
                    : num || rand
                      ? "number"
                      : "text",
                rand
                  ? p[k] / 100 || ""
                  : k === "published"
                    ? p.published
                      ? "Published"
                      : "Hidden"
                    : p[k],
                num || rand
                  ? "required min=" +
                      (k === "year"
                        ? 2026
                        : k === "discount" || k === "supplement"
                          ? 0
                          : 1) +
                      (rand
                        ? " step=0.01 max=1000000"
                        : k === "discount"
                          ? " max=99"
                          : k === "year"
                            ? " max=2099"
                            : " max=999")
                  : "required",
              );
            })
            .join(""),
          (d) =>
            finish((x) => {
              if (x.packages.some((y) => y.name === d.name && y.id !== key))
                throw Error("Name already used.");
              cash.forEach((k) => (d[k] = Math.round(+d[k] * 100)));
              for (const k of ["year", "nights", "threshold", "discount"])
                d[k] = +d[k];
              if (d.deposit < 50000 || d.deposit > 100000)
                throw Error("Enter a deposit between R500 and R1,000.");
              if (d.deposit > d.price * (1 - d.discount / 100))
                throw Error("Deposit exceeds discounted price.");
              d.published = d.published === "Published";
              const old = x.packages.find((y) => y.id === key);
              if (old) Object.assign(old, d);
              else x.packages.push({ ...d, id: crypto.randomUUID() });
            }),
        );
      }
    } catch (ex) {
      alert(ex.message);
    } finally {
      lockPreview();
    }
  };
  addEventListener("storage", (e) => {
    if (e.key === seenKey) {
      for (const k of Object.keys(seen)) delete seen[k];
      Object.assign(seen, JSON.parse(e.newValue || "{}"));
      render();
    }
    if (e.key === "adt:desk:v1" && !testing) render();
  });
  if (testing) connect();
  else render();
}
