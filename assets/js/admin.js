import { dateSelect, upcoming } from "./schedule.js";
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
import { issue, documentView } from "./documents.js";
import { reports, manifest } from "./reports.js";
if (requireStaff()) start();
function start() {
  const pages = {
    "": ["Overview", "grid"],
    bookings: ["Bookings", "bag"],
    customers: ["Customers", "users"],
    departures: ["Departures", "date"],
    packages: ["Packages", "pin"],
    payments: ["Payments", "wallet"],
    invoices: ["Invoices & receipts", "bag"],
    transport: ["Transport requests", "arrow"],
    enquiries: ["Custom enquiries", "search"],
    reports: ["Reports", "grid"],
    settings: ["Settings", "tick"],
  };
  const route = sitePath.split("/")[2],
    query = new URLSearchParams(location.search);
  const statuses = [
    "Pending",
    "Awaiting payment",
    "Confirmed",
    "Completed",
    "Cancelled",
    "Declined",
  ];
  const main = $("main"),
    link = (k, filter = "") => "./admin/" + (k ? k + "/" : "") + filter;
  document.body.insertAdjacentHTML(
    "afterbegin",
    `<aside><a href="./">${logo}</a><nav>${Object.entries(pages)
      .map(
        ([k, [label, icon]]) =>
          `<a class="${route === k ? "chosen" : ""}" href="${link(k)}">${i(icon)} ${label}</a>`,
      )
      .join("")}<a href="./">${i("out")} Customer site</a></nav></aside>`,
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
        b.date,
        b.count,
        money(b.total),
        money(paid(b)),
        closed(b) ? "—" : money(due(b)),
        status(b.status),
        btn("Open", "view:" + b.ref),
      ]),
    );
  function render() {
    db = read();
    const all = db.bookings,
      confirmed = all.filter(active),
      outstanding = all.filter((b) => !closed(b) && due(b) > 0),
      groups = [
        ...new Set([
          ...db.departures.map((x) => x.id + "|" + x.date),
          ...all.filter((b) => !closed(b)).map(group),
        ]),
      ].sort((a, b) => a.split("|")[1].localeCompare(b.split("|")[1]));
    const metrics = [
      ["Total requests", all.length, "bookings", "bag"],
      [
        "Pending review",
        all.filter((b) => b.status === "Pending").length,
        "bookings/?status=Pending",
        "clock",
      ],
      ["Verified payments", sum(all, paid), "payments", "wallet"],
      [
        "Outstanding",
        sum(outstanding, due),
        "bookings/?status=Outstanding",
        "date",
      ],
      ["Confirmed", confirmed.length, "bookings/?status=Approved", "tick"],
      [
        "Upcoming trips",
        db.departures.filter((x) => x.date >= today()).length,
        "departures",
        "date",
      ],
      [
        "Confirmed guests",
        count(confirmed),
        "bookings/?status=Approved",
        "users",
      ],
    ];
    const cards = metrics.map(
      ([label, value, url, icon]) =>
        `<a href="./admin/${url.includes("?") ? url : url + "/"}">${i(icon)}${label}<strong>${value}</strong></a>`,
    );
    let html = "",
      action = "";
    if (!route || route === "bookings") {
      action = btn(i("plus") + " New booking", "new", "blue");
      html =
        (!route
          ? '<div class="metrics">' + cards.slice(0, 4).join("") + "</div>"
          : "") +
        `<div class="card list"><div class="tools"><h3>${route ? "All bookings" : "Recent bookings"}</h3><input type="search" placeholder="Search bookings" aria-label="Search bookings" id="search">${f("status", "Filter", ["All statuses", ...statuses, "Outstanding", "Approved"], query.get("status") || "All statuses")}${route ? f("departure", "Departure", ["All departures", ...groups], query.get("group")) : ""}</div><div id="rows"></div>${route ? "" : '<a class="all" href="./admin/bookings/">View all bookings →</a>'}</div>` +
        (!route
          ? '<div class="metrics">' +
            cards.slice(4).join("") +
            "</div>" +
            reports(db)
          : "");
    } else if (route === "customers") {
      const emails = [
        ...new Set([...all, ...db.requests].map((b) => b.email.toLowerCase())),
      ];
      html = table(
        ["Customer", "Contact", "Records", "Verified", "Outstanding"],
        emails.map((email) => {
          const rows = [...all, ...db.requests].filter(
              (b) => b.email.toLowerCase() === email,
            ),
            trips = rows.filter((b) => b.p);
          return [
            esc(rows[0].name),
            esc(email) + "<sub>" + esc(rows[0].mobile) + "</sub>",
            rows
              .map((b) => btn(b.ref, (b.p ? "view:" : "lead:") + b.ref))
              .join(" · "),
            sum(trips, paid),
            sum(
              trips.filter((b) => !closed(b)),
              due,
            ),
          ];
        }),
      );
    } else if (route === "departures") {
      action = btn("Add departure", "dep", "blue");
      html = table(
        [
          "Package",
          "Departure",
          "Requested",
          "Confirmed",
          "Awaiting payment",
          "Capacity",
          "Free",
          "Actions",
        ],
        groups.map((key) => {
          const [id, date] = key.split("|"),
            cap = db.departures.find(
              (x) => x.id === id && x.date === date,
            )?.capacity,
            rows = filtered(key),
            n = seats(db, id, date);
          return [
            esc(db.packages.find((p) => p.id === id).name),
            date,
            count(rows),
            n,
            count(rows.filter((b) => b.status === "Awaiting payment")),
            cap || "Unset",
            cap ? cap - n : "—",
            btn("Passengers", "group:" + key) +
              " · " +
              btn("Capacity", "dep:" + key),
          ];
        }),
      );
    } else if (route === "packages") {
      action = btn("Add package", "package", "blue");
      html = table(
        [
          "Package",
          "Price",
          "Nights",
          "Deposit per person",
          "Status",
          "Actions",
        ],
        db.packages.map((p) => [
          esc(p.name),
          money(p.price),
          p.nights,
          p.deposit ? money(p.deposit) : "To confirm",
          p.published ? "Published" : "Hidden",
          btn("Edit", "package:" + p.id) +
            " · " +
            btn("Departure", "dep:" + p.id),
        ]),
      );
    } else if (route === "payments") {
      action = btn("Record payment", "pick", "blue");
      html = table(
        [
          "Booking",
          "Reference",
          "Date",
          "Amount",
          "Method",
          "Verification",
          "Notes",
        ],
        all.flatMap((b) =>
          b.transactions.map((t) => [
            open(b),
            esc(t.reference),
            t.date,
            money(t.amount),
            t.method,
            t.by
              ? esc(t.by) + "<sub>" + t.verified + "</sub>"
              : btn("Review", "view:" + b.ref),
            esc(t.notes),
          ]),
        ),
      );
    } else if (route === "invoices") {
      action = btn("Issue document", "pick", "blue");
      html = table(
        ["Document", "Customer", "Date", "Value", "Balance"],
        db.documents.map((d) => [
          btn(d.type + " " + d.no, "doc:" + d.no),
          open(d.b),
          d.at,
          money(d.b.total),
          money(due(d.b)),
        ]),
      );
    } else if (route === "reports")
      html = reports(db) + '<div class="metrics">' + cards.join("") + "</div>";
    else if (route === "settings")
      html = `<div class="card"><form>${f("operator", "Demo operator", "text", db.operator)}${submit("Save name")}</form><p>Browser-local demonstration only. Use fictional information. Passenger records and capacities are illustrative. Adding a departure publishes it on this browser. Reset removes all local changes.</p>${btn("Reset demonstration", "reset")}</div>`;
    else
      html = table(
        ["Customer", "Requested date", "Destination", "Status", "Action"],
        db.requests
          .filter(
            (r) => r.kind === (route === "transport" ? "transport" : "enquiry"),
          )
          .map((r) => [
            esc(r.name),
            r.date,
            esc(r.destination),
            r.status,
            btn("Review", "lead:" + r.ref),
          ]),
      );
    main.innerHTML = `<div class="row heading"><div><small>Afrika Dzonga / Demo</small><h1>${route ? pages[route][0] : "Booking overview"}</h1></div>${action}</div>${html}<p class="foot">Demo workspace · Sample records and local changes only</p>`;
    if ($("#search")) {
      const filter = () => {
        const s = $("[name=status]").value,
          d = $("[name=departure]")?.value;
        const rows = all.filter(
          (b) =>
            (!d || d === "All departures" || group(b) === d) &&
            (s === "All statuses" ||
              b.status === s ||
              (s === "Outstanding" && outstanding.includes(b)) ||
              (s === "Approved" && active(b))) &&
            [b.name, b.email, b.mobile, b.ref, b.p.name, b.date]
              .join(" ")
              .toLowerCase()
              .includes($("#search").value.toLowerCase()),
        );
        $("#rows").innerHTML = bookings(route ? rows : rows.slice(0, 6));
      };
      main.oninput = filter;
      filter();
    }
    if (route === "settings")
      bind($("main form"), (d) => {
        update((x) => (x.operator = d.operator));
        render();
      });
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
    const info = `<h3>${esc(b.name)}</h3>${contact(b)}<h3>${esc(b.p.name)}</h3><p>${esc(b.stay)} · ${esc(b.notes)}</p>${status(b.status)} ${paymentStatus(b)}
 <p>Value ${money(b.total)} · Deposit ${money(b.deposit)}<br>Verified ${money(paid(b))} · Balance ${money(due(b))}</p>
 <div class="actions">${btn("Record payment", "pay:" + ref, "blue")}${btn("Invoice", "Invoice:" + ref)}${btn("Receipt", "Receipt:" + ref)}</div><h3>Payment history</h3>${history || "No payments"}<h3>Reservation</h3>`;
    const fields =
      f("status", "Booking status", statuses, b.status) +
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
    const [op, key] = a.split(":"),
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
      if (op === "pick")
        edit(
          "Select a booking",
          f(
            "ref",
            "Guest",
            db.bookings.map((b) => b.ref + " · " + b.name),
          ),
          (d) => view(d.ref.split(" ")[0]),
          "Open details",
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
        );
      if (
        op === "verify" &&
        confirm(
          "Have you checked the actual transaction independently of the proof of payment?",
        )
      ) {
        const ref = dialog.dataset.ref,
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
      if (["Invoice", "Receipt"].includes(op)) {
        const d = update((x) =>
          issue(
            x,
            x.bookings.find((y) => y.ref === key),
            op,
          ),
        );
        render();
        drawer(d.no, documentView(d));
      }
      if (op === "doc")
        drawer(key, documentView(db.documents.find((d) => d.no === key)));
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
          `<div class="scroll"><div class="sheet"><h3>${esc(db.packages.find((p) => p.id === key.split("|")[0]).name)} · ${key.split("|")[1]}</h3>${rows.map((b) => `<p>${open(b)} · ${b.status} · ${b.count} guests<br>${esc(b.stay)} · ${b.rooms} private · ${esc(b.notes)}<br>Deposit ${money(b.deposit)} · Paid ${money(paid(b))} · Due ${money(due(b))}</p>`).join("")}</div><div class="actions">${btn("Export CSV", "csv:" + key)}${btn("Print", "print")}<a href="./admin/bookings/?group=${encodeURIComponent(key)}">Filter bookings</a></div></div>`,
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
