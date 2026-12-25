const paths = {
  beach: "M2 19q2-2 5 0t5 0q2-2 5 0t5 0M12 15l3-9M6 6q8-6 14 4L6 6M15 6l1-3",
  snow: "M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M4 11l4-1-1-4m10 12-1-4 4-1M4 13l4 1-1 4M17 6l-1 4 4 1",
  desert: "M2 19 10 6l8 13H2m13-5 3-4 5 9h-5M7 11l3 1 2-2M19 3a2 2 0 1 0 .1 0",
  festival: "M9 17V5l12-2v12M9 9l12-2M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0M21 15a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0",
  filter: "M3 7h4m4 0h10M3 17h10m4 0h4M7 7a2 2 0 1 1 4 0 2 2 0 1 1-4 0m6 10a2 2 0 1 1 4 0 2 2 0 1 1-4 0",
  expand: "M4 10V4h6M14 4h6v6m0 4v6h-6m-4 0H4v-6",
  flight: "M3 11l7-1V4a2 2 0 0 1 4 0v6l7 1v3l-7-1v5l2 2v1H8v-1l2-2v-5l-7 1z",
  van: "M3 17V6q0-2 2-2h11l5 7v6h-2M9 17h6M3 11h18M12 4v7M7 4v7M5 17a2 2 0 1 1 4 0 2 2 0 1 1-4 0M15 17a2 2 0 1 1 4 0 2 2 0 1 1-4 0M3 17h2",

  document: "M5 3h10l4 4v14H5zM14 3v5h5M9 12h6M9 16h6",
  arrow: "M4 12h16m-7-7 7 7-7 7",
  next: "M9 6l6 6-6 6",
  back: "M15 6l-6 6 6 6",
  close: "M6 6l12 12M6 18 18 6",
  pin: "M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  date: "M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M3 10h18M7 3v4m10-4v4M7 15h2m4 0h2",
  users:
    "M15 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 21a8 7 0 0 1 16 0M18 5q5 3 0 6m1 4q4 1 4 5",
  tick: "M5 12l4 4 10-10",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2",
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  bag: "M4 7h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V9q0-2 2-2M9 7V4h6v3M7 7v14M17 7v14",
  wallet:
    "M21 9V6H5a2 2 0 0 1 0-4h13v4M3 4v15q0 2 2 2h16v-6M22 10h-6a3 3 0 0 0 0 6h6z",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6",
  out: "M10 5H4v15h15v-6M10 14 21 3M13 3h8v8",
  plus: "M5 12h14M12 5v14",
  minus: "M5 12h14",
  down: "M12 3v12M7 10l5 5 5-5M4 16v5h16v-5",
};
export const i = (k) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
  paths[k] +
  '"/></svg>';
export const $ = (s) => document.querySelector(s),
  esc = (x) =>
    String(x ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
export const money = (n) =>
    "R" +
    (n / 100).toLocaleString("en-US", {
      minimumFractionDigits: n % 100 ? 2 : 0,
    }),
  today = () => new Date(Date.now() + 7200000).toISOString().slice(0, 10);
export const newPhotos = {
  namibia: "Golden dunes meeting the Atlantic at Sandwich Harbour",
  mauritius: "A catamaran on the turquoise lagoon at Le Morne",
  afriski: "Chalets on a snowy hillside at Afriski",
  snowday: "A traveller riding a snow tube in the Lesotho highlands",
  snowcation: "A skier looking out over the Maluti Mountains",
  durban: "A pier and palm-lined promenade on Durban’s Golden Mile",
  "bushfire-camp": "Rows of khaki tents on green grass at the MTN Bushfire campsite",
  bushfire: "An outdoor music festival at sunset in Eswatini",
  walvis: "Flamingos in the lagoon at Walvis Bay",
};
export const photos = {
  ...newPhotos,
  suncity: "Sun City resort in South Africa",
  zanzibar: "Boats off the white sands of Zanzibar",
  ponta: "Ponta d’Ouro coastline",
  bilene: "Bilene lagoon shoreline",
  coast: "Fishing boats on the Mozambique coast",
  cape: "Cape Town coastline",
  road: "Safari vehicle at sunset",
  safari: "Wildebeest crossing a river",
  van: "Passenger shuttle",
  sea: "Turquoise Indian Ocean",
  zebra: "Zebras at the waterhole",
  falls: "Victoria Falls at sunset",
  beach: "Palms above a sandy beach",
};
export function pic(k, fast = false, mini = false, sizes = "") {
  if (!Object.hasOwn(photos, k)) return "";
  const src = "./assets/images/" + k;
  if (mini) return `<img src="${src}-mini.webp" alt="" loading="lazy" width="144">`;
  const fresh = Object.hasOwn(newPhotos,k);
  const large = ["ponta","bilene","coast"].includes(k);
  const width = fresh ? 1536 : large ? 1600 : k === "van" ? 780 : ["road","safari"].includes(k) ? 1500 : 1000;
  const sources = [src+"-sm.webp "+(k === "van" ? 600 : 620)+"w", src+".webp "+width+"w"];
  if (fresh || large) sources.push(src+"-4k.webp 3840w");
  const layout = sizes || (fast ? "100vw" : "(max-width:650px) 94vw, (max-width:980px) 46vw, 30vw");
  return `<img src="${src}.webp" srcset="${sources.join(", ")}" sizes="${layout}" alt="${esc(photos[k])}" decoding="async" ${fast ? 'fetchpriority="high"' : 'loading="lazy"'}>`;
}
export const logo =
  '<img class="logo" src="./assets/images/logo.webp" alt="Afrika Dzonga Travel & Tours">';
export const btn = (label, action, cls = "") =>
  `<button type="button" class="${cls}" data-act="${esc(action)}">${label}</button>`;
export const field = (
  name,
  label,
  type = "text",
  value = "",
  attrs = "required",
) =>
  `<label>${esc(label)}${Array.isArray(type) ? `<select name="${name}" ${attrs}>${type.map((v) => `<option ${v === value ? "selected" : ""}>${esc(v)}</option>`).join("")}</select>` : `<input name="${name}" type="${type}" value="${esc(value)}" ${attrs}>`}</label>`;
export const dialog = $("dialog");
export function drawer(title, content) {
  dialog.innerHTML =
    `<div class="bar"><h2>${esc(title)}</h2><button type="button" aria-label="Close" class="circle" id="close">${i("close")}</button></div>` +
    content;
  dialog.setAttribute("aria-label", title);
  $("#close").onclick = () => dialog.close();
  if (!dialog.open) dialog.showModal();
  $("#close").focus();
}
export function bind(form, fn) {
  form.onsubmit = async (e) => {
    e.preventDefault();
    const b = e.submitter || form.querySelector("button.primary");
    if (b.disabled) return;
    b.disabled = true;
    const err = form.querySelector("[role=alert]");
    if (err) err.textContent="";
    form.setAttribute("aria-busy","true");
    try {
      const data = Object.fromEntries(new FormData(form));
      for (let key in data) {
        data[key] = data[key].trim();
        if (!data[key] && form.elements.namedItem(key)?.required)
          throw Error("Please complete all required fields.");
      }
      await fn(data);
    } catch (ex) {
      if (err) err.textContent = ex.message;
      else alert(ex.message);
    } finally {
      form.removeAttribute("aria-busy");
      b.disabled = false;
    }
  };
}
export const submit = (label) =>
  `<div role="alert"></div><button class="primary">${label} ${i("arrow")}</button>`;
