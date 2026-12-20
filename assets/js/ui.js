const paths = {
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
export const photos = {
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
export const pic = (k, fast = false, mini = false) =>
  Object.hasOwn(photos, k)
    ? mini
      ? `<img src="./assets/images/${k}-mini.webp" alt="" loading="lazy">`
      : `<img src="./assets/images/${k}.webp" srcset="./assets/images/${k}-sm.webp ${k === "van" ? 600 : 620}w, ./assets/images/${k}.webp ${k === "van" ? 780 : ["road", "safari"].includes(k) ? 1500 : ["ponta","bilene","coast"].includes(k) ? 1600 : 1000}w${["ponta","bilene","coast"].includes(k) ? `, ./assets/images/${k}-4k.webp 3840w` : ""}" sizes="${fast ? "100vw" : "(max-width:760px) 100vw,40vw"}" alt="${photos[k]}" ${fast ? 'fetchpriority="high"' : 'loading="lazy"'}>`
    : "";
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
