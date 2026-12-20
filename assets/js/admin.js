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
import { prepare, showDocument } from "./documents.js";
import { summary, manifest, progress } from "./reports.js";
if (requireStaff()) start();
function start() {
  const pages = {
    "": ["Overview", "grid"],
    bookings: ["Bookings", "bag"],
    customers: ["Customers", "users"],
    payments: ["Payments", "wallet"],
    invoices: ["Invoices & receipts", "document"],
  };
  const previous = sitePath.split("/")[2] || "";
  const route = Object.hasOwn(pages, previous)
    ? previous
    : ["transport", "enquiries"].includes(previous)
      ? "customers"
      : "";
  const query = new URLSearchParams(location.search);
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
  let db;
  const table = (headers, rows) =>
    rows.length
      ? `<div class="overflow"><table><thead><tr>${headers.map((h) => "<th>" + h + "</th>").join("")}</tr></thead><tbody>${rows.map((row) => "<tr>" + row.map((v, j) => `<td data-label="${headers[j]}">${v}</td>`).join("") + "</tr>").join("")}</tbody></table></div>`
      : '<p class="empty">No matching records.</p>';
  const status = (s) => `<span class="badge ${s.split(" ")[0]}">${s}</span>`;
  const open = (b) =>
    btn(esc(b.name) + "<sub>" + b.ref + "</sub>", "view:" + b.ref);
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
        `<div class="thumb">${pic(b.p.image)}${esc(b.p.name)}</div>`,
        range(b.date, b.p.nights),
        b.count,
        money(b.total),
        money(paid(b)),
        closed(b) ? "—" : money(due(b)),
        status(displayStatus(b)),
        btn("Open", "view:" + b.ref),
      ]),
    );
  function render() {
    db = read();
    const all = db.bookings.filter((b) => !closed(b)),
      pending = all.filter((b) => !active(b));
    const controls = {
      "": btn(i("plus") + " New booking", "new", "blue"),
      bookings: btn(i("plus") + " New booking", "new", "blue"),
      customers: btn("Record payment", "pick:pay", "blue"),
      payments: btn(i("plus") + " Record payment", "pick:pay", "blue"),
      invoices:
        btn("New receipt", "pick:Receipt", "secondary") +
        btn(i("plus") + " New invoice", "pick:Invoice", "blue"),
    };
    const modes = {
      bookings: ["All bookings", ...statuses],
      customers: ["All customers", "Outstanding", "Fully paid", "Enquiries"],
      payments: ["All payments", "Unverified", "Verified", "Refunds"],
      invoices: ["All documents", "Invoices", "Receipts"],
    };
    const oldSearch = $("#search")?.value ?? "",
      oldMode = $("#mode")?.value || query.get("status");
    const search = `<div class="searchbox">${i("search")}<input type="search" id="search" aria-label="Search by name or reference" placeholder="Name or reference" value="${esc(oldSearch)}"></div>`;
    const tools = route
      ? `<div class="tools">${search}<select id="mode" aria-label="Filter records">${modes[route].map((s) => `<option ${oldMode === s ? "selected" : ""}>${s}</option>`).join("")}</select><span id="matches"></span></div>`
      : "";
    main.innerHTML = `<div class="row heading"><div><small>Afrika Dzonga / Demo</small><h1>${route ? pages[route][0] : "Booking overview"}</h1></div><div class="actions">${controls[route]}</div></div>${!route ? summary(all) : ""}
    <div class="card list">${tools || '<div class="tools"><h3>Recent bookings</h3><a href="./admin/bookings/">View all bookings →</a></div>'}<div id="rows"></div></div><div id="below"></div>
    <p class="foot">Demo · Changes stay on this browser · ${btn("Reset demo", "reset")}</p>`;
    const renderRows = () => {
      const term = ($("#search")?.value || "").trim().toLowerCase(),
        mode = $("#mode")?.value;
      const matches = (b, ...extra) =>
        [b.name, b.email, b.mobile, b.ref, b.p?.name, b.date, ...extra]
          .join(" ")
          .toLowerCase()
          .includes(term);
      const rows = all.filter((b) => matches(b));
      const tripName = (b) =>
        `<div class="thumb">${pic(b.p.image)}<span>${esc(b.p.name)}<sub>${esc(b.p.country)} · ${b.count} travelling</sub></span></div>`;
      let results = "",
        n = 0;
      if (!route) results = bookings(all.slice(0, 5));
      if (route === "bookings") {
        const list = rows.filter(
          (b) =>
            (!query.has("ready") || (b.deposit && paid(b) >= b.deposit)) &&
            (!query.get("group") || group(b) === query.get("group")) &&
            (mode === "All bookings" || displayStatus(b) === mode),
        );
        n = list.length;
        results =
          (query.get("group") || query.has("ready")
            ? '<a class="all" href="./admin/bookings/">Clear filters</a>'
            : "") + bookings(list);
      }
      if (route === "customers") {
        const list = rows.filter(
          (b) =>
            mode === "All customers" ||
            (mode === "Fully paid" && !due(b)) ||
            (mode === "Outstanding" && due(b) > 0),
        );
        const leads = db.requests.filter(
          (r) =>
            ["All customers", "Enquiries"].includes(mode) &&
            matches(r, r.destination),
        );
        const archived =
          mode === "All customers"
            ? db.bookings.filter((b) => closed(b) && matches(b))
            : [];
        n = list.length + leads.length + archived.length;
        results = table(
          [
            "Customer / Ref",
            "Destination",
            "Travel dates",
            "Payment progress",
            "Action",
          ],
          [
            ...list.map((b) => [
              open(b),
              tripName(b),
              range(b.date, b.p.nights),
              progress(b),
              due(b)
                ? btn("Record payment", "pay:" + b.ref)
                : btn("Receipt", "Receipt:" + b.ref),
            ]),
            ...archived.map((b) => [
              esc(b.name) + "<sub>" + esc(b.ref) + "</sub>",
              tripName(b),
              range(b.date, b.p.nights),
              "Archived · " + esc(b.status),
              '<a href="mailto:' + encodeURIComponent(b.email) + '">Email</a>',
            ]),
            ...leads.map((r) => [
              btn(esc(r.name) + "<sub>" + r.ref + "</sub>", "lead:" + r.ref),
              esc(r.destination),
              r.date,
              r.kind === "transport" ? "Transport enquiry" : "Custom enquiry",
              btn("Review", "lead:" + r.ref),
            ]),
          ],
        );
      }
      if (route === "payments") {
        const entries = all
          .flatMap((b) => b.transactions.map((t, j) => ({ b, t, j })))
          .filter(
            ({ b, t }) =>
              matches(b, t.reference, t.method, t.date) &&
              (mode === "All payments" ||
                (mode === "Verified" && t.by) ||
                (mode === "Unverified" && !t.by) ||
                (mode === "Refunds" && t.amount < 0)),
          )
          .sort((a, b) =>
            (b.t.recorded || b.t.date).localeCompare(a.t.recorded || a.t.date),
          );
        n = entries.length;
        const suggestions = rows.filter((b) => !closed(b));
        results =
          (term && suggestions.length
            ? `<div class="suggest"><b>Matching bookings</b>${suggestions.map((b) => `<div class="row"><span>${esc(b.name)} · ${b.ref}<sub>${esc(b.p.name)} · ${range(b.date, b.p.nights)} · ${money(due(b))} due</sub></span>${btn("Record payment", "pay:" + b.ref, "secondary")}</div>`).join("")}</div>`
            : "") +
          table(
            [
              "Guest / Ref",
              "Payment reference",
              "Date",
              "Amount",
              "Verification",
              "Action",
            ],
            entries.map(({ b, t, j }) => [
              open(b),
              esc(t.reference) + "<sub>" + esc(t.method) + "</sub>",
              t.date,
              money(t.amount),
              t.by
                ? '<span class="badge Confirmed">Verified</span><sub>' +
                  esc(t.by) +
                  "</sub>"
                : status("Unverified"),
              t.by
                ? btn("History", "view:" + b.ref)
                : btn("Verify", "verify:" + j + ":" + b.ref),
            ]),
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
                ),
                btn("View / PDF", "doc:" + d.no),
              ]),
            )
          : `<div class="empty"><h3>${term || db.documents.length ? "No matching documents" : "Prepare a document"}</h3><p>Choose a booking to fill in the customer, trip and payment details.</p>${btn("Prepare invoice", "pick:Invoice", "blue")}</div>`;
      }
      $("#rows").innerHTML = results;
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
    }
  }
  function choose(op) {
    const eligible = db.bookings.filter(
      (b) => !closed(b) && (op !== "Receipt" || paid(b) > 0),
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
            [b.name, b.ref, b.p.name].join(" ").toLowerCase().includes(q),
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
          (op === "Receipt" ? " Receipts require a verified payment." : "") +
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
  function view(ref) {
    db = read();
    const b = db.bookings.find((x) => x.ref === ref);
    const history = b.transactions
      .map(
        (t, j) =>
          `<p>${esc(t.reference)} · ${money(t.amount)} · ${t.date} · ${t.method}<br>${esc(t.notes)} ${t.by ? "Verified by " + esc(t.by) + " · " + t.verified : btn("Verify payment", "verify:" + j)}</p>`,
      )
      .join("");
    const info = `<h3>${esc(b.name)}</h3>${contact(b)}<h3>${esc(b.p.name)}</h3><p>${esc(b.stay)} · ${esc(b.notes)}</p>${status(displayStatus(b))} ${paymentStatus(b)}
 <div class="balance">${progress(b)}<p>${paid(b) >= b.deposit ? "Deposit secured · " + money(b.deposit) : money(b.deposit - paid(b)) + " still needed for the deposit"}</p></div>
 <div class="actions">${btn("Record payment", "pay:" + ref, "blue")}${btn("Invoice", "Invoice:" + ref)}${paid(b) > 0 ? btn("Receipt", "Receipt:" + ref) : ""}</div><h3>Payment history</h3>${history || "No payments"}<h3>Reservation</h3>`;
    const fields =
      f("status", "Booking status", statuses, displayStatus(b)) +
      dateSelect(
        { ...b.p, dates: db.packages.find((p) => p.id === b.p.id)?.dates },
        "",
        b.date,
      ) +
      '<div class="two">' +
      f("count", "Travellers", "number", b.count, "required min=1 max=999") +
      f("rooms", "Private rooms", "number", b.rooms, "required min=0") +
      '</div><label class="check"><input name="available" type="checkbox" ' +
      (b.available ? "checked" : "") +
      ">Availability confirmed for this party and date</label>" +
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
  document.onclick = (e) => {
    const a = e.target.closest("[data-act]")?.dataset.act;
    if (!a) return;
    const [op, key, source] = a.split(":"),
      b = db.bookings.find((x) => x.ref === key);
    try {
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
              render,
            ),
          "Continue",
        );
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
      if (op === "pay")
        edit(
          "Record transaction",
          f("reference", "Payment reference") +
            f(
              "amount",
              "Amount in rand",
              "number",
              "",
              "required min=0.01 step=0.01",
            ) +
            f(
              "date",
              "Payment date",
              "date",
              today(),
              "required max=" + today(),
            ) +
            f("method", "Method", ["EFT", "Cash", "Card", "Refund"]) +
            f("notes", "Notes", "text", "", ""),
          (d) => {
            update((x) =>
              transaction(
                x,
                x.bookings.find((y) => y.ref === key),
                d,
              ),
            );
            render();
            view(key);
          },
          "Record for verification",
          `<h3>${esc(b.name)}</h3><b>${b.ref}</b><p>${esc(b.p.name)} · ${range(b.date, b.p.nights)}</p>${progress(b)}<p>Required deposit · ${money(b.deposit)}</p>`,
        );
      if (
        op === "verify" &&
        confirm(
          "Have you checked the actual transaction independently of the proof of payment?",
        )
      ) {
        const ref = source || dialog.dataset.ref,
          t = db.bookings.find((y) => y.ref === ref).transactions[key];
        update((x) =>
          transaction(
            x,
            x.bookings.find((y) => y.ref === ref),
            { reference: t.reference, verify: true },
          ),
        );
        render();
        view(ref);
      }
      if (["Invoice", "Receipt"].includes(op)) prepare(key, op, render);
      if (op === "doc") showDocument(db.documents.find((d) => d.no === key));
      if (op === "print") window.print();
      if (
        op === "reset" &&
        confirm("Remove local demo records and restore examples?")
      ) {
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
    }
  };
  render();
}
