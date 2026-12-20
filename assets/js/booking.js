import {
  field as f,
  drawer,
  dialog,
  bind,
  submit,
  pic,
  i,
  btn,
  $,
  money,
  esc,
  today,
} from "./ui.js";
import { price } from "./pricing.js";
import { send, demo } from "./api.js";
export function breakdown(p, count, rooms, q) {
  const line = (a, b) =>
    `<div class="row"><span>${a}</span><strong>${money(b)}</strong></div>`;
  return (
    line(money(p.price) + " × " + count, q.base) +
    line("Group discount", q.discount ? -q.discount : 0) +
    line(
      rooms +
        " private room" +
        (rooms === 1 ? "" : "s") +
        " × " +
        p.nights +
        " nights",
      q.extra,
    ) +
    line("Total", q.total) +
    (q.deposit === null
      ? "Deposit to be quoted"
      : line("Deposit" + (demo ? " (example)" : ""), q.deposit) +
        line("After deposit", q.total - q.deposit))
  );
}
export function booking(kind, p, initial = 2, month = "", refresh) {
  const trip = kind === "booking",
    ride = kind === "transport",
    start = trip ? p.year + "-01-01" : today(),
    min = start > today() ? start : today();
  const submission = crypto.randomUUID();
  const count = f(
    "count",
    ride ? "Passengers" : "Travellers",
    "number",
    initial,
    "required min=1 max=999",
  );
  const title = trip
    ? "Request a booking"
    : ride
      ? "Transport quotation"
      : "Plan a custom trip";
  const details = trip
    ? `<div class="cover">${pic(p.image, true)}<div><small>${esc(p.country)} · ${p.nights} nights</small><h3>${esc(p.name)}</h3></div></div>
 <p>${esc(p.includes)} · ${esc(p.excludes)}. Transport · ${esc(p.transport)}</p>
 <div class="two">${f("date", "Preferred departure", "date", month && month + "-01" >= min ? month + "-01" : "", `required min="${min}" max="${p.year}-12-31"`)}<div class="counter">${count}${btn(i("minus"), "less", "minus")}${btn(i("plus"), "more", "plus")}</div>
 ${f("stay", "Accommodation", ["Twin sharing", "Double sharing", "Flexible"])}${f("rooms", "Private rooms", "number", 0, "required min=0")}</div>
 <p>${p.discount}% off the base for ${p.threshold}+ travellers. Private rooms add ${money(p.supplement)} per night. Room allocation and discount order subject to confirmation.</p>`
    : ride
      ? f("from", "Collection location") +
        f("destination", "Destination") +
        `<div class="two">${f("date", "Collection date", "date", "", "required min=" + min)}${f("time", "Collection time", "time")}${count}${f("journey", "Journey", ["One-way", "Return"])}</div><div hidden id="return">${f("back", "Return date and time", "datetime-local", "", "disabled")}</div>` +
        f("luggage", "Luggage requirements")
      : f("destination", "Where would you like to go?", "text", p || "") +
        `<div class="two">${f("date", "Preferred start", "date", "", "required min=" + min)}${f("duration", "Nights", "number", 2, "required min=1")}${count}${f("stay", "Accommodation", ["Flexible", "Hotel", "Self-catering", "Lodge"])}</div>` +
        f("budget", "Budget per person", [
          "Flexible",
          "Under R3,000",
          "R3,000 – R5,000",
          "R5,001 – R10,000",
          "Over R10,000",
        ]) +
        f("interests", "Travel interests");
  drawer(
    title,
    `<form id="request"><div class="scroll">${demo ? '<small class="notice">Demo · Use fictional details only</small>' : ""}${details}
 <h3>Contact details</h3>${f("name", "Full name", "text", "", "required minlength=2 maxlength=100 autocomplete=name")}<div class="two">${f("mobile", "Mobile number", "tel", "", 'required pattern="[+]?[0-9 ]{8,18}" autocomplete=tel')}${f("email", "Email address", "email", "", "required autocomplete=email")}</div>
 ${f("notes", "Special requests (optional)", "text", "", "maxlength=600")}
 ${trip ? '<h3>Estimated price</h3><div id="bill"></div><p>Deposits range from R500 to R1,000 per person. Pay the balance in monthly instalments and send proof of payment via WhatsApp. Your request is subject to availability and a final quote.</p>' : ""}
 <label class="check"><input type="checkbox" name="consent" required><span>I agree to the <a href="./terms/" target="_blank">terms</a> and acknowledge the <a href="./privacy/" target="_blank">privacy notice</a>.</span></label></div>
 <div class="dock">${trip ? '<div class="row">Estimated total <b aria-live="polite" id="total"></b></div>' : ""}${submit(trip ? "Submit booking request" : "Request quotation")}</div></form>`,
  );
  const form = $("#request"),
    e = form.elements;
  if (trip) {
    const update = () => {
      e.rooms.max = e.count.value;
      try {
        const q = price(p, +e.count.value, +e.rooms.value);
        $("#bill").innerHTML =
          breakdown(p, +e.count.value, +e.rooms.value, {
            ...q,
            deposit: demo ? null : q.deposit,
          }) +
          (demo
            ? "<p>Estimated group deposit · " +
              money(50000 * +e.count.value) +
              " – " +
              money(100000 * +e.count.value) +
              "<br>Remaining after deposit · " +
              money(q.total - 100000 * +e.count.value) +
              " – " +
              money(q.total - 50000 * +e.count.value) +
              "</p>"
            : "");
        $("#total").textContent = money(q.total);
      } catch {
        $("#bill").textContent = "Check room and guest counts";
        $("#total").textContent = "—";
      }
    };
    for (const [key, delta] of [
      ["less", -1],
      ["more", 1],
    ]) {
      const b = $("[data-act=" + key + "]");
      b.ariaLabel = delta === 1 ? "Add traveller" : "Remove traveller";
      b.onclick = () => {
        e.count.stepUp(delta);
        update();
      };
    }
    form.oninput = update;
    update();
  }
  if (ride)
    form.oninput = () => {
      $("#return").hidden = e.back.disabled = e.journey.value !== "Return";
      e.back.required = !e.back.disabled;
      e.back.min = e.date.value + "T" + e.time.value;
    };
  bind(form, async (data) => {
    if (data.mobile.replace(/\D/g, "").length < 8)
      throw Error("Enter a valid mobile number.");
    if (data.back && data.back <= data.date + "T" + data.time)
      throw Error("Return must follow collection.");
    const result = await send({
      ...data,
      count: +data.count,
      rooms: +data.rooms || 0,
      kind,
      packageId: p?.id,
      submission,
    });
    if (!dialog.open || !form.isConnected) return;
    drawer(
      "Request received",
      `<div class="scroll"><h3>${esc(result.ref)}</h3><p>Pending review. ${demo ? "Saved on this browser only. No notification was sent." : "Our team will review your request."} No reservation has been confirmed.</p>${refresh ? btn("View bookings", "done", "primary") : demo ? '<a href="./admin/">Open demo travel desk →</a>' : ""}</div>`,
    );
    if (refresh)
      $("[data-act=done]").onclick = () => {
        dialog.close();
        refresh();
      };
  });
}
