import { cookies, partySize } from "./privacy.js?v=adt33";
import { privacy, terms } from "./policies.js?v=adt33";
import { range, upcoming, monthName, duration } from "./schedule.js?v=adt33";
import { sitePath } from "./site-path.js?v=adt33";
import { catalogue } from "./api.js?v=adt33";
import { i, esc, btn, logo, field as f, pic, $, money } from "./ui.js?v=adt33";
import { business as co } from "./config.js?v=adt33";
import { booking } from "./booking.js?v=adt33";
const [, route, id] = sitePath.split("/"),
  q = new URLSearchParams(location.search);
const albumPage = route === "gallery" ? await import("./gallery.js?v=adt33") : null;
const nav = {
  "": "Home",
  packages: "Holiday Packages",
  destinations: "Destinations",
  gallery: "Gallery",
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
          duration(p) +
          ", " +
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
  `<header class="${route ? "solid" : ""}"><div class="wrap row"><a href="./">${logo}</a><nav>${links(nav)}</nav>
  <div class="headerTools">
    <a class="adminLink" href="./admin/" title="Staff portal"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2"/></svg>Admin</a>
    <button aria-label="Menu" aria-expanded="false" id="menu"><svg viewBox="0 0 24 24"><path d="M2 5h20M2 12h20M2 19h20"/></svg></button>
  </div></div></header>`,
);
document.body.insertAdjacentHTML(
  "beforeend",
  `<footer><div class="wrap grid"><div>${logo}<p>${co.name}</p>${'<a href="./admin/">Staff portal →</a><button type="button" id="preferences">Cookie settings</button>'}</div><div>${links(nav)}</div><div>${links({ experiences: "Experiences", faq: "FAQs", privacy: "Privacy", terms: "Terms" })}${contact}</div></div><div class="wrap">${socials}</div></footer>`,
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
if (!main.hasAttribute("role") && main.hasAttribute("data-snapshot")) main.replaceChildren();
const selected = list.find(
  (p) => p.id === id || (id === "details" && p.id === q.get("id")),
);
document
  .querySelector("#menu")
  .insertAdjacentHTML(
    "beforebegin",
    `<a class="whatsapp" href="${chat(selected)}" target="_blank" rel="noopener" title="Chat on WhatsApp" aria-label="Chat on WhatsApp">${whatsIcon}<span>WhatsApp</span></a>`,
  );
const countries = [...new Set(list.map(p=>p.country))].sort();
const locations = ["All destinations", ...countries,
  ...[...new Set(list.flatMap(p=>p.places || []))].filter(l=>!countries.includes(l)).sort()];
const dest = locations.includes(q.get("destination"))
  ? q.get("destination")
  : locations[0];
const guests = Math.min(999, Math.max(1, parseInt(q.get("count") || partySize(),10) || 2));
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
const routeFor = p => "./packages/" + p.id + "/";
function path(p) {
  const params = new URLSearchParams();
  const n = $(".discover [name=count]")?.value || guests;
  const m = $(".discover [name=month]")?.value || month;
  if (+n !== 2) params.set("count",n);
  if (m !== months[0] && upcoming(p,m).length) params.set("month",m);
  return routeFor(p) + (params.size ? "?" + esc(params.toString()) : "");
}
function bookButton(p, cls = "blue", label = "Book now") {
  return upcoming(p).length && p.deposit
    ? btn(label, "book:" + p.id, cls)
    : `<a class="ask" target="_blank" rel="noopener" href="${chat(p)}">${whatsIcon} Ask for dates</a>`;
}
const priced = p => p.childPrice ? "per adult" : p.id === "new-year-ponta" ? "advertised rate" : "per person";
const travelIcon = p => i(p.transport.includes("flight") ? "flight" : "van");
const trip = p => {
  const dates = upcoming(p,$(".discover [name=month]")?.value || month);
  const first = dates[0], multi = p.family === "bushfire";
  const title = p.title || p.name;
  return `<article class="holiday">
    <a class="photo" href="${path(p)}" aria-label="View ${esc(title)}">${pic(p.image)}
    <span>${i("clock")} ${duration(p)}</span></a>
    <div class="tripBody"><small>${i("pin")} ${esc(p.country)}</small>
    <h3><a href="${path(p)}">${esc(title)}</a></h3>
    <div class="when">${i("date")} ${first ? range(first,p.nights) : "Dates on request"}
    ${dates.length > 1 ? `<a href="${path(p)}#dates">+${dates.length-1} more</a>` : ""}</div>
    <div class="included">${travelIcon(p)} ${esc(p.transport)}</div>
    <div class="fare">${multi?"From ":""}<b>${money(p.price)}</b> ${priced(p)}
      <div>${p.deposit ? money(p.deposit)+" deposit" : "Deposit on request"}${p.childPrice?" · Children "+money(p.childPrice):multi?" · 3 options":""}</div>
    </div>
    <div class="row"><a href="${path(p)}">View details ${i("arrow")}</a>${bookButton(p,"blue",multi?"Choose option":"Book now")}</div></div>
  </article>`;
};
function itinerary(p) {
  const dates = upcoming(p);
  const options = p.family ? list.filter(x=>x.family === p.family) : [];
  const terms = [
    p.nonRefundable ? "The advertised deposit is non-refundable, subject to your statutory rights." : "",
    p.id.startsWith("new-year") ? "Check the New Year rate, deposit and group terms with the travel desk. Estimates use standard Mozambique terms." : "",
    p.supplement && p.deposit ? `Prices are based on two sharing. A private room adds ${money(p.supplement)} per night. Groups of ${p.threshold} or more get ${p.discount}% off the base fare.` : "",
    p.note,
  ].filter(Boolean);
  const optionsHtml = options.length>1 ? `<div class="variants"><strong>${p.title ? "Festival packages" : "Compare " + p.country + " trips"}</strong>
    ${options.map(v=>`<a href="${path(v)}" ${v.id===p.id?'aria-current="page"':""}><span>${esc(v.variant)}${v.family==="lesotho" ? " · "+duration(v) : ""}</span><strong>${money(v.price)}</strong></a>`).join("")}</div>` : "";
  return `<div class="wrap itinerary"><a class="backLink" href="./packages/">${i("back")} All holiday packages</a>
    <div class="tripIntro"><div class="tripImage">${pic(p.image,true,false,"(max-width:850px) 95vw, 50vw")}</div>
      <div class="overview"><small>${esc(p.country)} · ${duration(p)}</small><h1>${esc(p.name)}</h1>
      <p>${esc(p.description)}</p>
      <div class="fare"><b>${money(p.price)}</b> ${priced(p)}${p.childPrice?" · Children "+money(p.childPrice):""}</div>
      <div class="dep">${p.deposit ? money(p.deposit)+" deposit per traveller" : "Deposit on request"}</div>
      <div class="actions">${bookButton(p,"primary")}${dates.length ? '<a href="'+path(p)+'#dates" class="datesLink">'+i("date")+" See dates</a>" : ""}</div>
      ${optionsHtml}</div>
    </div>
    <div class="facts"><div><h2>What’s included</h2><p>${esc(p.transport)}. ${esc(p.includes)}.</p>
    ${p.pickups ? `<h3>Pickup points</h3><p>${p.pickups.map(esc).join(" · ")}</p>` : ""}</div>
    <div><h2>What to budget for</h2><p>${esc(p.excludes)}</p>${terms.map(t=>`<p>${esc(t)}</p>`).join("")}</div></div>
    ${dates.length ? `<div id="dates"><small>Departures</small><h2>Choose your dates</h2>
      <p>Select a departure to start your booking. The travel desk will confirm availability.</p>
      <div class="schedule">${dates.map(d=>`<button data-act="book:${p.id}" data-date="${d}">${i("date")} ${range(d,p.nights)} ${i("arrow")}</button>`).join("")}</div></div>` : ""}
    <a class="ask-trip" href="${chat(p)}" target="_blank" rel="noopener">${whatsIcon} Ask the travel desk about this trip</a></div>` + faq;
}

const section = (tag, name, body, link = "") =>
  `<section class="wrap"><small>${tag}</small><div class="row"><h2>${name}</h2>${link}</div>${body}</section>`;
const grid = (items) => '<div class="grid">' + items.join("") + "</div>";
const tiles = (items) =>
  grid(
    items.map(
      ([img, name]) =>
        `<a class="tile" href="${countries.includes(name) ? "./packages/?destination="+encodeURIComponent(name) : "./custom-travel/?place="+encodeURIComponent(name)}">${pic(img)}<h3>${name} ${i("arrow")}</h3></a>`,
    ),
  );
const places = section(
  "Where to next",
  "Explore by destination",
  tiles([
    ["ponta","Mozambique"], ["mauritius","Mauritius"], ["namibia","Namibia"],
    ["afriski","Lesotho"], ["bushfire-camp","Eswatini"], ["durban","South Africa"],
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
  `<div class="actions">${btn("Request transport " + i("arrow"), "transport", "blue")}<a class="ask" href="${chat()}?text=Hello%20Afrika%20Dzonga%2C%20please%20quote%20for%20a%20transfer." target="_blank" rel="noopener">${whatsIcon} Quick WhatsApp quote</a></div>`,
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
      "Ask the desk for a monthly payment schedule. Deposits vary by trip, from R500 to R2,500 per traveller.",
    ],
    [
      "What if I travel alone?",
      "For qualifying Mozambique trips, a private room adds R750 per night. For other overnight trips, ask the desk to confirm single-room rates.",
    ],
    [
      "Do groups receive a discount?",
      "Qualifying Mozambique trips offer 5% off the base fare for groups of ten or more. Ask the desk about group rates for other trips.",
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
const themes = {All:"All trips",Beach:"Beach",Snow:"Snow",Desert:"Desert",Festival:"Festival"};
const catalog = `<div class="collection">${pic("mauritius",true)}<div class="wrap">
    <small>Departing from South Africa</small><h1>Holiday packages</h1>
  </div></div>${discover}
  <section class="wrap offers">
    <div id="browse">
    <div class="browseHead"><div class="chips" role="group" aria-label="Trip type">
    ${Object.entries(themes).map(([k,v])=>`<button type="button" data-theme="${k}" aria-pressed="${k==='All'}">${i(k==="All"?"grid":k.toLowerCase())}${v}</button>`).join("")}
    </div><button type="button" id="refine" aria-expanded="false" aria-controls="filters">${i("filter")} Filters</button></div>
    <div id="filters" hidden><div class="filters">
    ${f("region","Travel",["All regions","International","Domestic"])}
    ${f("cap","Per person",["Any price",...([4000,5000,10000,15000].map(v=>"Up to "+money(v*100)))])}
    ${f("length","Duration",["Any length", ...new Set([...list].sort((a,b)=>a.nights-b.nights).map(duration))])}
    ${f("transport","Travel by",["Any transport","Road","Air"])}
    </div></div></div>
    <div class="resultHead"><div><strong role="status" id="matches"></strong><button type="button" id="reset" hidden>Clear filters</button></div>
    <label>Sort by<select id="sort"><option value="featured">Featured</option><option value="date">Next departure</option><option value="price">Lowest price</option><option value="high">Highest price</option></select></label></div>
    <div id="results"></div>
  </section>` + custom;
function setupCatalog() {
  const form = $(".discover");
  const [region,cap,length,transport] = document.querySelectorAll("#filters select");
  const chips = Array.from(document.querySelectorAll("[data-theme]"));
  let theme = Object.hasOwn(themes,q.get("theme")) ? q.get("theme") : "All";
  const sort = $("#sort");
  const extras = [region,cap,length,transport,sort];
  for(const x of extras) {
    const val = q.get(x.name||x.id);
    if([...x.options].some(opt=>opt.value===val)) x.value=val;
  }
  const showFilters = (show) => {
    $("#filters").hidden = !show;
    $("#refine").setAttribute("aria-expanded",String(show));
  };
  const filters = () => {
    const d = form.elements.destination.value, m = form.elements.month.value;
    const max = [Infinity,400000,500000,1000000,1500000][cap.selectedIndex];
    let items = list.filter(p =>
      (m===months[0] || upcoming(p,m).length) &&
      (d===locations[0] || d===p.country || p.places?.includes(d)) &&
      (theme==="All" || theme===p.theme) &&
      (!region.selectedIndex || (p.country==="South Africa")===(region.selectedIndex===2)) &&
      p.price <= max &&
      (!length.selectedIndex || length.value===duration(p)) &&
      (!transport.selectedIndex || (transport.value==="Air" ? p.transport.includes("flight") : p.transport.includes("road") || p.transport==="Return transport"))
    );
    items=items.filter((item,index,all)=>item.family!=="bushfire" || all.findIndex(p=>p.family==="bushfire")===index);
    if(sort.value==="date") items.sort((a,b)=>(upcoming(a,m)[0]||"z").localeCompare(upcoming(b,m)[0]||"z"));
    if(["price","high"].includes(sort.value)) items.sort((a,b)=>(a.price-b.price)*(sort.value==="high"?-1:1));
    const active = extras.slice(0,4).filter(el=>el.selectedIndex).length;
    $("#refine").innerHTML = i("filter")+" Filters"+(active ? " ("+active+")" : "");
    $("#reset").hidden = !(active || theme!=="All" || d!==locations[0] || m!==months[0]);
    chips.forEach(el=>el.setAttribute("aria-pressed",String(el.dataset.theme===theme)));
    $("#matches").textContent = items.length+" package"+(items.length===1?"":"s");
    $("#results").innerHTML = items.length ? grid(items.map(trip)) :
      `<div class="emptyTrips"><h3>No matching trips</h3><p>Try a different month or destination.</p><button class="blue" id="showAll">Show all trips</button> <a href="./custom-travel/">Plan a custom trip</a></div>`;
    if($("#showAll")) $("#showAll").onclick = () => $("#reset").click();
    const url = new URL(location.href);
    for(const el of [form.elements.destination, form.elements.month, ...extras]){
      const key = el.name||el.id;
      if(el.selectedIndex) url.searchParams.set(key,el.value);
      else url.searchParams.delete(key);
    }
    if(+form.elements.count.value!==2) url.searchParams.set("count", form.elements.count.value);
    else url.searchParams.delete("count");
    if(theme!=="All") url.searchParams.set("theme",theme);
    else url.searchParams.delete("theme");
    if(url.href!==location.href) history.replaceState(null,"",url);
  };
  $("#refine").onclick = ()=>showFilters($("#filters").hidden);
  $("#reset").onclick = () => {
    for(const x of [form.elements.destination,form.elements.month,...extras]) x.selectedIndex=0;
    theme="All";
    filters();
  };
  chips.forEach(el=>el.onclick=()=>{theme=el.dataset.theme;filters()});
  form.onsubmit=e=>{e.preventDefault();filters();$("#browse").scrollIntoView()};
  main.onchange=filters;
  showFilters(extras.slice(0,4).some(x=>x.selectedIndex));
  filters();
}

const headings = {
  packages:"Holiday packages",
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
  destinations: places + section("Mozambique", "City, beach or lagoon?", grid([
    ["maputo-ponta","Maputo & Ponta D’Ouro","Combine the capital’s markets and South Beach with a weekend on the Indian Ocean. The two-night trip leaves on selected Fridays and returns on Sunday."],
    ["maputo-bilene","Maputo & Bilene","Looking for a lagoon break? Ask about two nights in Maputo and Bilene. The desk can confirm departures, the deposit and transport before you book."],
    ["mozambique-trio","Maputo, Bilene & Ponta D’Ouro","Travel Friday to Monday to include the city, lagoon and open coast in one trip. Compare dates and plan monthly instalments after the deposit."]
  ].map(([id,title,body])=>`<article><h3>${title}</h3><p>${body}</p><a href="./packages/${id}/">Explore ${title} →</a></article>`))) + inspiration + experiences,
  experiences: experiences + custom,
  transport,
  "custom-travel": custom,
  about: why + help,
  contact: help + transport,
  faq,
  gallery: albumPage?.gallery(),
  privacy,
  terms,
};
if (!main.hasAttribute("role"))
  main.innerHTML = route
    ? (id ? selected ? itinerary(selected) : '<section class="wrap inside"><h1>Package unavailable</h1><a href="./packages/">Browse holidays</a></section>'
       : ["gallery","packages"].includes(route) ? pages[route]
       : `<div class="inside wrap"><a href="./">Home</a> / ${esc(nav[route] || route)}<h1>${esc(headings[route] || "Holiday packages")}</h1></div>` +
        (["terms","privacy"].includes(route) ? '<section class="wrap">' + pages[route] + '</section>' : pages[route]))
    : hero +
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
      section(
        "Featured trips · 2027",
        "Holiday packages",
        grid(
          list
            .filter((p) => p.year === 2027)
            .slice(0, 3)
            .map(trip),
        ),
        `<a href="./packages/">View all packages ${i("arrow")}</a>`,
      ) +
      places +
      section("Travel gallery","Through the lens",`<div class="galleryTease">${["bushfire-camp","walvis","mauritius"].map(k=>`<a href="./gallery/">${pic(k)}</a>`).join("")}</div>`,
        `<a href="./gallery/">Explore the gallery ${i("arrow")}</a>`) +
      experiences +
      why +
      transport +
      custom +
      faq +
      help;
if ($("#results")) setupCatalog();
albumPage?.startGallery();
let slide = 0;
main.onclick = (e) => {
  const action = e.target.closest("[data-act]")?.dataset.act;
  if (!action) return;
  if (["prev", "next"].includes(action)) {
    slide = (slide + (action === "next" ? 1 : 2)) % 3;
    const [img, label, title, copy] = [
      ["ocean", "Mozambique · Indian Ocean", "Mozambique", "From Maputo’s markets to the beaches of Ponta D’Ouro. Two nights from R3,850 per person, including return road transport and breakfast."],
      ["namibia", "Namibia · Atlantic coast", "Namibia", "Take the road through Botswana or fly to Namibia. Explore Swakopmund and Walvis Bay from R10,500 per person."],
      ["afriski", "Lesotho · Afriski", "Lesotho", "Spend a day in the snow from R1,950 per adult or stay for a winter weekend in the mountains."],
    ][slide];
    $("#scenery").innerHTML = slide ? pic(img, true) : ocean;
    $(".intro small").textContent = "South Africa to "+title+" · 2027";
    $(".intro em").textContent = title+".";
    $(".intro p").textContent = copy;
    $("#caption").innerHTML = i("pin") + " " + label;
  } else if (action.startsWith("book:")) {
    let p = list.find((p) => p.id === action.slice(5));
    if (!p) return;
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
    $("#request").addEventListener("trip-change", e=>{p=e.detail;sync()});
    sync();
  } else booking(action, q.get("place"));
};
if (route === "custom-travel" && q.get("place") && !main.hasAttribute("role"))
  booking("enquiry", q.get("place"));

if(id && !selected) document.querySelector('meta[name="robots"]').content="noindex,follow";
if (location.hash === "#dates")
  document.querySelector("#dates")?.scrollIntoView();

cookies();
if(location.hash==="#cookies")document.getElementById("cookies")?.scrollIntoView();
