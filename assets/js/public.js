import { range, upcoming, monthName } from "./schedule.js?v=prod27";
import { sitePath } from "./site-path.js?v=prod27";
import { catalogue } from "./api.js?v=prod27";
import { i, esc, btn, logo, field as f, pic, $, money, photos } from "./ui.js?v=prod27";
import { business as co } from "./config.js?v=prod27";
import { booking } from "./booking.js?v=prod27";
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
const whatsIcon =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18a10 10 0 1 1 4 3L2 22z"/><path fill="currentColor" stroke="none" d="M8 6c-1 0-2 2-2 3 0 4 6 10 10 9 1 0 3-2 2-3l-3-1.6c-.8-.4-1 1.6-2 1.4-1.5-.5-3.5-2.5-4-4-.2-1 1.7-1.3 1.4-2L9 6z"/></svg>';
const chat = (p, date = "") =>
  "https://wa.me/" +
  co.phone +
  (p
    ? "?text=" +
      encodeURIComponent(
        "Hello Afrika Dzonga, please confirm dates and availability for " +
          p.name +
          " (" +
          p.nights +
          " nights, " +
          money(p.price) +
          ")" +
          (date ? " for " + range(date, p.nights) : "") +
          ".",
      )
    : "");
const contact = `<a href="mailto:${co.email}">${co.email}</a><a href="tel:+${co.tel}">Tel · 011 528 8073</a><a href="${chat()}" target="_blank" rel="noopener">${whatsIcon} WhatsApp · 079 913 8831</a>`;
const socials =
  '<div class="socials">' +
  Object.entries(co.socials)
    .map(
      ([name, url]) =>
        `<a href="${url}" target="_blank" rel="noopener">${name} ${i("out")}</a>`,
    )
    .join("") +
  "</div>";
document.querySelector("header")?.remove();
document.querySelector("footer")?.remove();
document.body.insertAdjacentHTML(
  "afterbegin",
  `<header class="${route ? "solid" : ""}"><div class="wrap row"><a href="./">${logo}</a><nav>${links(nav)}</nav><a class="primary" href="./packages/">Book a Trip ${i("arrow")}</a><button aria-label="Menu" aria-expanded="false" id="menu"><svg viewBox="0 0 24 24"><path d="M2 5h20M2 12h20M2 19h20"/></svg></button></div></header>`,
);
document.body.insertAdjacentHTML(
  "beforeend",
  `<footer><div class="wrap grid"><div>${logo}<p>${co.name}</p>${'<a href="./admin/">Staff portal →</a>'}</div><div>${links(nav)}</div><div>${links({ experiences: "Experiences", gallery: "Gallery", faq: "FAQs", privacy: "Privacy", terms: "Terms" })}${contact}</div></div><div class="wrap">${socials}</div></footer>`,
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
  list = (await catalogue())
    .filter((p) => !p.dates.length || upcoming(p).length)
    .sort((a, b) => Number(a.year !== 2027) - Number(b.year !== 2027));
} catch {
  main.innerHTML =
    '<section class="wrap"><h1>Packages unavailable</h1>' +
    contact +
    "</section>";
  document.querySelector("main").setAttribute("role", "alert");
}
if (main.hasAttribute("data-snapshot")) main.replaceChildren();
const selected = list.find(
  (p) => p.id === id || (id === "details" && p.id === q.get("id")),
);
document
  .querySelector("#menu")
  .insertAdjacentHTML(
    "beforebegin",
    `<a class="whatsapp" href="${chat(selected)}" target="_blank" rel="noopener" title="Chat on WhatsApp" aria-label="Chat on WhatsApp">${whatsIcon}<span>WhatsApp</span></a>`,
  );
const locations = [
  "All destinations",
  ...new Set(
    list.flatMap((p) => [
      p.country,
      ...p.name.replace(/^New Year in /, "").split(/, | & /),
    ]),
  ),
];
const dest = locations.includes(q.get("destination"))
  ? q.get("destination")
  : locations[0];
const guests = Math.min(999, Math.max(1, parseInt(q.get("count")) || 2));
const months = [
  "Any month",
  ...new Set(
    list
      .flatMap((p) => upcoming(p))
      .sort()
      .map(monthName),
  ),
];
const month = months.includes(q.get("month")) ? q.get("month") : months[0];
const discover = `<form class="discover wrap" action="./packages/">${i("pin")}${f("destination", "Destination", locations, dest)}${i("date")}${f("month", "Departure month", months, month)}${i("users")}${f("count", "Travellers", "number", guests, "min=1 max=999 required")}<button class="blue">${i("search")} Search trips</button></form>`;
const ocean = `<picture><source media="(max-width:650px)" srcset="./assets/images/ocean-mobile-sm.webp 720w, ./assets/images/ocean-mobile.webp 1080w, ./assets/images/ocean-mobile-4k.webp 2161w" sizes="100vw"><img src="./assets/images/ocean.webp" srcset="./assets/images/ocean-md.webp 1200w, ./assets/images/ocean.webp 1942w, ./assets/images/ocean-4k.webp 3840w" sizes="100vw" fetchpriority="high" alt="A dhow sailing along the Mozambique coast"></picture>`;
const hero = `<div class="hero"><div id="scenery">${ocean}</div><div class="wrap intro"><small>South Africa to Mozambique · 2027</small><h1>Escape to<br><em>Mozambique.</em></h1><p>From Maputo’s markets to the beaches of Ponta D’Ouro. Two nights from R3,850 per person, including return road transport and breakfast.</p><div class="actions"><a class="primary" href="./packages/">Explore packages ${i("arrow")}</a><a class="glass" href="./custom-travel/">Plan a Custom Trip</a></div></div><div class="slider wrap"><span id="caption" aria-live="polite">${i("pin")} Mozambique · Indian Ocean</span><button aria-label="Previous destination" class="circle" data-act="prev">${i("back")}</button><button aria-label="Next destination" class="circle" data-act="next">${i("next")}</button></div></div>${discover}`;
const routeFor = (p) =>
  [
    "maputo-ponta",
    "maputo-bilene",
    "mozambique-trio",
    "new-year-ponta",
    "new-year-bilene",
  ].includes(p.id)
    ? "./packages/" + p.id + "/"
    : "./packages/details/?id=" + encodeURIComponent(p.id);
function path(p) {
  const url = new URL(routeFor(p), document.baseURI);
  const form = $(".discover");
  if (form) {
    url.searchParams.set("count", form.elements.count.value);
    url.searchParams.set("month", form.elements.month.value);
  }
  return esc(routeFor(p) + url.search);
}
function bookButton(p, cls = "blue") {
  return upcoming(p).length && p.deposit
    ? btn("Book Now", "book:" + p.id, cls)
    : `<a class="ask" target="_blank" rel="noopener" href="${chat(p)}">${whatsIcon} Ask for dates</a>`;
}
const trip = (p) => {
  const dates = upcoming(p, $("[name=month]")?.value || month);
  const first = dates[0];
  return `<article><a class="photo" href="${path(p)}">${pic(p.image)}<span>${i("date")} ${p.nights} nights</span></a><small>${p.id.startsWith("new-year") ? "New Year · 2026 / 27" : esc(p.country) + " · " + p.year}</small><h3>${esc(p.name)}</h3>
 <div class="fare"><b>${money(p.price)}</b> ${p.id === "new-year-ponta" ? "advertised rate" : "per person"}</div>
 <div class="when">${i("date")} ${first ? range(first, p.nights) : "Dates on request"}${dates.length > 1 ? `<a href="${path(p)}#dates">+${dates.length - 1} more</a>` : ""}</div>
 <p>${p.deposit ? money(p.deposit) + (p.id.startsWith("new-year") ? " deposit" : " deposit per person") : "Deposit to be confirmed"}<br>${p.deposit ? esc(p.transport) + (/daily breakfast/i.test(p.includes) ? " · Daily breakfast" : "") : "Two people sharing"}</p>
 <div class="row"><a href="${path(p)}">View Details ${i("arrow")}</a>${bookButton(p)}</div></article>`;
};
function itinerary(p) {
  const dates = upcoming(p);
  const details = feature(
    p.image,
    money(p.price) +
      (p.id === "new-year-ponta" ? " advertised rate" : " per person"),
    `${esc(p.description)}<br><strong>${p.nights} nights · ${p.deposit ? money(p.deposit) + (p.id.startsWith("new-year") ? " deposit" : " deposit per person") : "Deposit on request"}</strong><br>${esc(p.transport)}. ${esc(p.includes)}. ${esc(p.excludes)}`,
    bookButton(p, "primary"),
  );
  const schedule = dates.length
    ? section(
        "Published departures",
        "Choose your dates",
        `<p>Dates include the return journey. The travel desk will confirm availability.</p><div class="schedule">${dates.map((date) => `<button data-act="book:${p.id}" data-date="${date}">${i("date")} ${range(date, p.nights)} ${i("arrow")}</button>`).join("")}</div>`,
      ).replace("<section", '<section id="dates"')
    : "";
  return (
    details +
    schedule +
    `<div class="wrap conditions">${p.id.startsWith("new-year") ? "Check the New Year rate, deposit basis and group terms with the desk. Estimates use the standard Mozambique terms. " : ""}Prices are based on two sharing. A private room adds ${money(p.supplement)} per night. Groups of ${p.threshold} or more get ${p.discount}% off. Pay the balance in monthly instalments and send proof via <a target="_blank" rel="noopener" href="${chat(p)}">WhatsApp</a>.</div>` +
    faq
  );
}
const section = (tag, name, body, link = "") =>
  `<section class="wrap"><small>${tag}</small><div class="row"><h2>${name}</h2>${link}</div>${body}</section>`;
const grid = (items) => '<div class="grid">' + items.join("") + "</div>";
const tiles = (items) =>
  grid(
    items.map(
      ([img, name]) =>
        `<a class="tile" href="${name==="Mozambique" ? "./packages/" : "./custom-travel/?place="+encodeURIComponent(name)}">${pic(img)}<h3>${name} ${i("arrow")}</h3></a>`,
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
  "Johannesburg transfers and group travel",
  "Planning an airport pickup in Johannesburg or a long-distance trip with friends? Request a private transfer, chauffeur or group shuttle. Include the collection time, passenger count and luggage so we can quote for the right vehicle.",
  `<div class="actions">${btn("Request transport " + i("arrow"), "transport", "blue")}<a class="ask" href="${chat()}?text=Hello%20Afrika%20Dzonga%2C%20please%20quote%20for%20a%20transfer." target="_blank" rel="noopener">${whatsIcon} WhatsApp quote</a></div>`,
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
      "Choose Book Now on your package. Your booking is confirmed when the desk records the full deposit, subject to available seats.",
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
  `<div class="actions">${contact}</div>${socials}`,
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
  `<details class="wrap refine"><summary>More filters</summary><div class="filters">${f("region", "Travel", ["All regions", "International", "Domestic"])}${f("cap", "Per person", ["Any price", "Up to R4,000", "Up to R5,000"])}${f("length", "Duration", ["Any length", ...new Set(list.map((p) => p.nights + " nights"))])}</div></details><section class="wrap offers"><p>Choose a published departure. The travel desk will confirm seats.</p><div id="results"></div></section>` +
  inspiration;
const headings = {
  packages:"Mozambique holiday packages for 2027",
  destinations:"Destinations in South Africa and beyond",
  transport:"Airport transfers and private shuttles",
  "custom-travel":"Tailor-made holidays from South Africa",
  about:"About Afrika Dzonga Travel & Tours",
  contact:"Contact our South African travel desk",
  faq:"Booking and payment questions",
  terms:"Booking terms", privacy:"Privacy notice", gallery:"Travel gallery", experiences:"Safari, island and group holidays"
};
const pages = {
  packages: catalog,
  destinations: section("Mozambique", "City, beach or lagoon?", grid([
    ["maputo-ponta","Maputo & Ponta D’Ouro","Combine the capital’s markets and South Beach with a weekend on the Indian Ocean. The two-night trip leaves on selected Fridays and returns on Sunday."],
    ["maputo-bilene","Maputo & Bilene","Looking for a lagoon break? Ask about two nights in Maputo and Bilene. The desk can confirm departures, the deposit and transport before you book."],
    ["mozambique-trio","Maputo, Bilene & Ponta D’Ouro","Travel Friday to Monday to include the city, lagoon and open coast in one trip. Compare dates and plan monthly instalments after the deposit."]
  ].map(([id,title,body])=>`<article><h3>${title}</h3><p>${body}</p><a href="./packages/${id}/">Explore ${title} →</a></article>`))) + places + inspiration + experiences,
  experiences: experiences + custom,
  transport,
  "custom-travel": custom,
  about: why + help,
  contact: help + transport,
  faq,
  gallery: grid(Object.keys(photos).map((k) => pic(k))),
  privacy:
    "<p>We request contact and travel details to prepare your quotation and manage your trip. Avoid identity documents, banking and health information. Contact us for access, corrections or deletion. Requests are processed through our booking system using n8n and Google Sheets. We use your email address and phone number to follow up. WhatsApp links open a separate service. Please contact the travel desk with any privacy questions.</p>" +
    help,
  terms:
    "<p>Requests are subject to a written quotation, availability and payment of the deposit. Sharing assumptions, inclusions, private rooms, payment dates and cancellation terms must be agreed before payment. Online submissions create no reservation or obligation.</p>" +
    faq,
};
if (!main.hasAttribute("role"))
  main.innerHTML = route
    ? `<div class="inside wrap"><a href="./">Home</a> / ${id ? '<a href="./packages/">Holiday Packages</a> / ' : ""}${esc(selected?.name || nav[route] || route)}<h1>${esc(selected?.name || headings[route] || "Holiday packages")}</h1></div>` +
      (id
        ? selected
          ? itinerary(selected)
          : '<section class="wrap">Package unavailable. <a href="./packages/">Browse holidays</a></section>'
        : route === "gallery" || route === "terms" || route === "privacy"
          ? '<section class="wrap">' + pages[route] + "</section>"
          : pages[route])
    : hero +
      section(
        "Mozambique · 2027",
        "Mozambique holiday packages",
        grid(
          list
            .filter((p) => p.year === 2027)
            .slice(0, 3)
            .map(trip),
        ),
        `<a href="./packages/">View all packages ${i("arrow")}</a>`,
      ) +
      (list.some((p) => p.id.startsWith("new-year"))
        ? section(
            "December 2026 departures",
            "New Year in Mozambique",
            `<div class="season">${list
              .filter((p) => p.id.startsWith("new-year"))
              .map(trip)
              .join("")}</div>`,
          )
        : "") +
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
    const chosenMonth = $("[name=month]").value;
    const items = list.filter(
      (p) =>
        (chosenMonth === "Any month" || upcoming(p, chosenMonth).length > 0) &&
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
  $("#results").setAttribute("aria-live","polite");
  filters();
}
let slide = 0;
main.onclick = (e) => {
  const action = e.target.closest("[data-act]")?.dataset.act;
  if (!action) return;
  if (["prev", "next"].includes(action)) {
    slide = (slide + (action === "next" ? 1 : 2)) % 3;
    const [img, label] = [
      ["ocean", "Mozambique · Indian Ocean"],
      ["bilene", "Bilene, Mozambique"],
      ["coast", "Inhaca, Mozambique"],
    ][slide];
    $("#scenery").innerHTML = slide ? pic(img, true) : ocean;
    $("#caption").innerHTML = i("pin") + " " + label;
  } else if (action.startsWith("book:")) {
    const p = list.find((p) => p.id === action.slice(5));
    if ($(".discover") && !$(".discover").reportValidity()) return;
    const choice =
      e.target.closest("[data-act]").dataset.date ||
      $("[name=month]")?.value ||
      month;
    booking("booking", p, Number($("[name=count]")?.value) || guests, choice);
    const select = $("dialog [name=date]");
    const ask = document.createElement("a");
    ask.className = "ask-trip";
    ask.target = "_blank";
    ask.rel = "noopener";
    ask.innerHTML = whatsIcon + " Ask about this trip on WhatsApp";
    select.parentElement.after(ask);
    const sync = () => (ask.href = chat(p, select.value));
    select.onchange = sync;
    sync();
  } else booking(action, q.get("place"));
};
if (route === "custom-travel" && q.get("place") && !main.hasAttribute("role"))
  booking("enquiry", q.get("place"));

if(id && !selected) document.querySelector('meta[name="robots"]').content="noindex,follow";
if (location.hash === "#dates")
  document.querySelector("#dates")?.scrollIntoView();
