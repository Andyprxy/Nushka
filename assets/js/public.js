import { sitePath } from "./site-path.js";
import { catalogue, demo } from "./api.js";
import { i, esc, btn, logo, field as f, pic, $, money, photos } from "./ui.js";
import { business as co } from "./config.js";
import { booking } from "./booking.js";
const [, route, id] = sitePath.split("/"),
  q = new URLSearchParams(location.search);
const nav = {
  "": "Home",
  packages: "Holiday Packages",
  destinations: "Destinations",
  transport: "Transport",
  "custom-travel": "Custom Travel",
  about: "About Us",
  contact: "Contact",
};
const links = (obj) =>
  Object.entries(obj)
    .map(
      ([k, v]) =>
        `<a class="${route === k ? "active" : ""}" href="./${k ? k + "/" : ""}">${v}</a>`,
    )
    .join("");
const contact = `<a href="mailto:${co.email}">${co.email}</a><a href="tel:+${co.phone}">+27 79 913 8831</a><a href="https://wa.me/${co.phone}">Chat on WhatsApp ${i("out")}</a>`;
document.body.insertAdjacentHTML(
  "afterbegin",
  `<header class="${route ? "solid" : ""}"><div class="wrap row"><a href="./">${logo}</a><nav>${links(nav)}</nav><a class="primary" href="./packages/">Book a Trip ${i("arrow")}</a><button aria-label="Menu" aria-expanded="false" id="menu"><svg viewBox="0 0 24 24"><path d="M2 5h20M2 12h20M2 19h20"/></svg></button></div></header>`,
);
document.body.insertAdjacentHTML(
  "beforeend",
  `<footer><div class="wrap grid"><div>${logo}<p>${co.name}</p>${demo ? '<a href="./admin/">Demo · Staff portal →</a>' : ""}</div><div>${links(nav)}</div><div>${links({ experiences: "Experiences", gallery: "Gallery", faq: "FAQs", privacy: "Privacy", terms: "Terms" })}${contact}</div></div></footer>`,
);
const menu = $("#menu");
menu.onclick = () => {
  menu.ariaExpanded = String($("header").classList.toggle("open"));
};
document.onkeydown = (e) => {
  if (e.key === "Escape" && menu.ariaExpanded === "true") menu.click();
};
onscroll = () => $("header").classList.toggle("solid", !!route || scrollY > 40);
const main = $("main");
let list = [];
try {
  list = await catalogue();
} catch {
  main.innerHTML =
    '<section class="wrap"><h1>Packages unavailable</h1>' +
    contact +
    "</section>";
  document.querySelector("main").setAttribute("role", "alert");
}
const selected = list.find(
  (p) => p.id === id || (id === "details" && p.id === q.get("id")),
);
const locations = [
  "All destinations",
  ...new Set(list.flatMap((p) => [p.country, ...p.name.split(/, | & /)])),
];
const dest = locations.includes(q.get("destination"))
  ? q.get("destination")
  : locations[0];
const guests = Math.min(999, Math.max(1, parseInt(q.get("count")) || 2));
const months = [
  "Any month",
  ...[...new Set(list.map((p) => p.year))]
    .sort()
    .flatMap((year) =>
      Array.from({ length: 12 }, (_, j) =>
        new Date(year, j, 1).toLocaleString("en", {
          month: "long",
          year: "numeric",
        }),
      ),
    ),
];
const month = months.includes(q.get("month")) ? q.get("month") : months[0];
const discover = `<form class="discover wrap" action="./packages/">${i("pin")}${f("destination", "Destination", locations, dest)}${i("date")}${f("month", "Preferred month", months, month)}${i("users")}${f("count", "Travellers", "number", guests, "min=1 max=999 required")}<button class="blue">${i("search")} Search trips</button></form>`;
const hero = `<div class="hero"><div id="scenery">${pic("zanzibar", true)}</div><div class="wrap intro"><small>Southern Africa & beyond</small><h1>Discover Africa,<br><em>your way.</em></h1><p>Handpicked holidays, private transfers and tailor-made journeys across Africa and beyond.</p><div class="actions"><a class="primary" href="./packages/">Explore Holiday Packages ${i("arrow")}</a><a class="glass" href="./custom-travel/">Plan a Custom Trip</a></div></div><div class="slider wrap"><span id="caption">${i("pin")} Zanzibar, Tanzania</span><button aria-label="Previous destination" class="circle" data-act="prev">${i("back")}</button><button aria-label="Next destination" class="circle" data-act="next">${i("next")}</button></div></div>${discover}`;
const routeFor = (p) =>
  ["maputo-ponta", "maputo-bilene", "mozambique-trio"].includes(p.id)
    ? "./packages/" + p.id + "/"
    : "./packages/details/?id=" + encodeURIComponent(p.id);
function path(p) {
  const url = new URL(routeFor(p), document.baseURI);
  const form = $(".discover");
  if (form) {
    url.searchParams.set("count", form.elements.count.value);
    url.searchParams.set("month", form.elements.month.value);
  }
  return esc(url.pathname + url.search);
}
const trip = (p) =>
  `<article><a class="photo" href="${path(p)}">${pic(p.image)}<span>${i("date")} ${p.nights} nights</span></a><small>${esc(p.country)} · ${p.year}</small><h3>${esc(p.name)}</h3><b>${money(p.price)}</b> per person<p>${esc(p.includes)} · Transport: ${esc(p.transport)}<br>Dates on request · R500–R1,000 deposit per person</p><div class="row"><a href="${path(p)}">View Details ${i("arrow")}</a>${btn("Book Now", "book:" + p.id, "blue")}</div></article>`;
const section = (tag, name, body, link = "") =>
  `<section class="wrap"><small>${tag}</small><div class="row"><h2>${name}</h2>${link}</div>${body}</section>`;
const grid = (items) => '<div class="grid">' + items.join("") + "</div>";
const tiles = (items) =>
  grid(
    items.map(
      ([img, name]) =>
        `<a class="tile" href="./custom-travel/?place=${encodeURIComponent(name)}">${pic(img)}<h3>${name} ${i("arrow")}</h3></a>`,
    ),
  );
const places = section(
  "Where to next",
  "Explore by destination",
  tiles([
    ["cape", "Cape Town"],
    ["zanzibar", "Zanzibar"],
    ["ponta", "Mozambique"],
  ]),
);
const experiences = section(
  "Ways to travel",
  "Travel experiences",
  tiles([
    ["road", "Safari escapes"],
    ["sea", "Island holidays"],
    ["falls", "Group adventures"],
  ]),
);
const feature = (image, title, body, cta) =>
  `<section class="wrap split">${pic(image)}<div><h2>${title}</h2><p>${body}</p>${cta}</div></section>`;
const why = feature(
  "beach",
  "Why travel with Afrika Dzonga?",
  "From a Johannesburg airport pickup to a cross-border group holiday, our South African team can arrange the journey, flights and accommodation together. Share your plans once and ask us about monthly instalments.",
  '<a href="./contact/">Meet your travel desk →</a>',
);
const transport = feature(
  "van",
  "From door to destination",
  "Request an airport transfer, chauffeur or long-distance group shuttle. Tell us your route, passenger count and luggage needs for a tailored quotation.",
  btn("Request transport " + i("arrow"), "transport", "blue"),
);
const custom = feature(
  "cape",
  "A holiday built around you",
  "Choose your own dates and budget. We can help with flights, hotels, game drives and a day-by-day itinerary.",
  btn("Plan a Custom Trip " + i("arrow"), "enquiry", "primary"),
);
const faq = section(
  "Before you go",
  "Frequently asked questions",
  [
    [
      "How do I secure a place?",
      "Choose Book Now on your package. The desk must confirm availability and verify your deposit before approval.",
    ],
    [
      "Can I pay monthly?",
      "Yes. Deposits range from R500 to R1,000 per traveller. Ask for the instalment schedule and send proof via WhatsApp.",
    ],
    [
      "What if I travel alone?",
      "Prices assume two sharing. Request a private room for an additional R750 per night, subject to confirmation.",
    ],
    [
      "Do groups receive a discount?",
      "Groups of ten or more qualify for 5% off. Ask the team to confirm how this applies to extras.",
    ],
  ]
    .map(([a, b]) => `<details><summary>${a}</summary><p>${b}</p></details>`)
    .join(""),
);
const help = section(
  "Travel desk",
  "Talk to us",
  `<div class="actions">${contact}</div>`,
);
const inspiration = section(
  "Tailor-made trips · Request a quotation",
  "More holiday ideas",
  tiles([
    ["suncity", "Sun City"],
    ["sea", "Zanzibar"],
    ["zebra", "Kruger Safari"],
  ]),
);
const catalog =
  discover +
  `<details class="wrap refine"><summary>More filters</summary><div class="filters">${f("region", "Travel", ["All regions", "International", "Domestic"])}${f("cap", "Per person", ["Any price", "Up to R4,000", "Up to R5,000"])}${f("length", "Duration", ["Any length", ...new Set(list.map((p) => p.nights + " nights"))])}</div></details><section class="wrap offers"><p>Departure dates are subject to confirmation.</p><div id="results"></div></section>` +
  inspiration;
const pages = {
  packages: catalog,
  destinations: places + inspiration + experiences,
  experiences: experiences + custom,
  transport,
  "custom-travel": custom,
  about: why + help,
  contact: help + transport,
  faq,
  gallery: grid(Object.keys(photos).map((k) => pic(k))),
  privacy:
    "<p>We request contact and travel details to prepare your quotation and manage your trip. Avoid identity documents, banking and health information. Contact us for access, corrections or deletion. In demo mode, details remain on this browser until reset through the staff settings. Use fictional information only.</p>" +
    help,
  terms:
    "<p>Requests are subject to a written quotation, availability and verified payment. Sharing assumptions, inclusions, private rooms, payment dates and cancellation terms must be agreed before payment. Demo submissions create no reservation or obligation.</p>" +
    faq,
};
if (!main.hasAttribute("role"))
  main.innerHTML = route
    ? `<div class="inside wrap"><a href="./">Home</a> / ${id ? '<a href="./packages/">Holiday Packages</a> / ' : ""}${esc(selected?.name || nav[route] || route)}<h1>${esc(selected?.name || nav[route] || route)}</h1></div>` +
      (id
        ? selected
          ? feature(
              selected.image,
              money(selected.price) + " per person",
              `${esc(selected.description)}<br>${selected.year} · ${esc(selected.country)} · ${selected.nights} nights<br>${esc(selected.includes)}. ${esc(selected.excludes)}. Transport: ${esc(selected.transport)}. Request departure dates. Prices assume two sharing. A private room adds ${money(selected.supplement)} per night. Groups of ${selected.threshold}+ receive ${selected.discount}% off. Deposits are R500–R1,000 per person. Pay the balance in monthly instalments and send proof via WhatsApp.`,
              btn("Book Now", "book:" + selected.id, "primary"),
            ) + faq
          : '<section class="wrap">Package unavailable. <a href="./packages/">Browse holidays</a></section>'
        : route === "gallery" || route === "terms" || route === "privacy"
          ? '<section class="wrap">' + pages[route] + "</section>"
          : pages[route])
    : hero +
      section(
        "Handpicked for you",
        "Featured holiday packages",
        grid(list.slice(0, 3).map(trip)),
        `<a href="./packages/">View all packages ${i("arrow")}</a>`,
      ) +
      places +
      experiences +
      why +
      transport +
      custom +
      faq +
      help;
if ($("#results")) {
  if (innerWidth > 650) $(".refine").open = true;
  $(".discover").onsubmit = (e) => {
    e.preventDefault();
    filters();
    $("#results").scrollIntoView();
  };
  const filters = () => {
    const [r, c, n] = Array.from(
      document.querySelectorAll(".filters select"),
    ).map((x) => x.selectedIndex);
    const d = $("[name=destination]").value;
    const yr = $("[name=month]").value.split(" ")[1];
    const items = list.filter(
      (p) =>
        (!Number(yr) || p.year === Number(yr)) &&
        (d === locations[0] || p.country === d || p.name.includes(d)) &&
        (!r || (p.country === "South Africa") === (r === 2)) &&
        p.price <= [Infinity, 400000, 500000][c] &&
        (!n || p.nights + " nights" === $("[name=length]").value),
    );
    $("#results").innerHTML = items.length
      ? grid(items.map(trip))
      : 'No matching holidays. <a href="./packages/">Clear filters</a> or <a href="./custom-travel/">request a custom trip</a>.';
  };
  main.onchange = filters;
  filters();
}
let slide = 0;
main.onclick = (e) => {
  const action = e.target.closest("[data-act]")?.dataset.act;
  if (!action) return;
  if (["prev", "next"].includes(action)) {
    slide = (slide + (action === "next" ? 1 : 2)) % 3;
    const [img, label] = [
      ["zanzibar", "Zanzibar, Tanzania"],
      ["cape", "Cape Town, South Africa"],
      ["falls", "Victoria Falls"],
    ][slide];
    $("#scenery").innerHTML = pic(img, true);
    $("#caption").innerHTML = i("pin") + " " + label;
  } else if (action.startsWith("book:")) {
    const m = months.indexOf($("[name=month]")?.value || month);
    booking(
      "booking",
      list.find((p) => p.id === action.slice(5)),
      Number($("[name=count]")?.value) || guests,
      m > 0
        ? months[m].split(" ")[1] +
            "-" +
            String(((m - 1) % 12) + 1).padStart(2, "0")
        : "",
    );
  } else booking(action, q.get("place"));
};
if (route === "custom-travel" && q.get("place") && !main.hasAttribute("role"))
  booking("enquiry", q.get("place"));
