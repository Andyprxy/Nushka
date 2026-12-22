import { dateSelect, upcoming, range } from "./schedule.js?v=release27";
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
} from "./ui.js?v=release27";
import { price } from "./pricing.js?v=release27";
import { business } from "./config.js?v=release27";
import { send } from "./api.js?v=release27";
// Public widget key only. The Worker verifies the token and authenticates to n8n.
let scriptReady;
function loadTurnstile() {
  if (window.turnstile?.render) return Promise.resolve(window.turnstile);
  if (!scriptReady) {
    scriptReady = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      const failed = () => {
        clearTimeout(timer);
        script.remove();
        scriptReady = undefined;
        reject(Error("Verification could not load. Check your connection and reopen the form."));
      };
      const timer = setTimeout(failed, 15000);
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.onerror = failed;
      script.onload = () => {
        clearTimeout(timer);
        if (window.turnstile?.render) resolve(window.turnstile);
        else failed();
      };
      document.head.append(script);
    });
  }
  return scriptReady;
}
function protectBooking(form) {
  const slot = form.querySelector("[data-verification]");
  const status = form.querySelector("[data-progress]");
  let widget, api, token = "", closed = false;
  function close() {
    closed = true;
    dialog.removeEventListener("close", close);
    if (widget != null) api.remove(widget);
    token = "";
  }
  dialog.addEventListener("close", close);
  loadTurnstile().then((ts) => {
    if (closed || !form.isConnected) return;
    api = ts;
    widget = ts.render(slot, {
      sitekey: "0x4AAAAAAG8nMLUQlzLRT_b6",
      action: "booking",
      size: "flexible",
      "response-field": false,
      "refresh-expired": "auto",
      callback(value) { token = value; status.textContent = ""; },
      "expired-callback"() { token = ""; status.textContent = "Refreshing verification…"; },
      "error-callback"() {
        token = "";
        status.textContent = "Verification failed. Check your connection or reopen the form.";
        return true;
      }
    });
  }).catch(() => {
    status.textContent = "Verification unavailable. Check your connection and reopen the form.";
  });
  return {
    take() {
      if (!token) {
        slot.scrollIntoView({block:"center"});
        throw Error("Complete security verification before submitting.");
      }
      const value = token;
      token = "";
      return value;
    },
    retry() {
      if (!closed && widget != null && form.isConnected) {
        status.textContent = "Refreshing verification…";
        api.reset(widget);
      }
    },
    close
  };
}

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
      : line("Deposit · " + money(p.deposit) + " per person", q.deposit) +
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
 <p>${esc(p.transport)}. ${esc(p.includes)}. ${esc(p.excludes)}</p>
 ${dateSelect(p, month)}<div class="two"><div class="counter">${count}${btn(i("minus"), "less", "minus")}${btn(i("plus"), "more", "plus")}</div>
 ${f("stay", "Accommodation", ["Twin sharing", "Double sharing", "Flexible"])}${f("rooms", "Private rooms", "number", 0, "required min=0")}</div>
 <p>${p.id.startsWith("new-year") ? "The New Year estimate uses standard per-person rates and deposits. Confirm these terms before paying. " : ""}${p.discount}% off the base for ${p.threshold}+ travellers. Private rooms add ${money(p.supplement)} per night. Room allocation and discount order subject to confirmation.</p>`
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
    `<form id="request"><div class="scroll">${details}
 <h3>Contact details</h3>${f("name", "Full name", "text", "", "required minlength=2 maxlength=100 autocomplete=name")}<div class="two">${f("mobile", "Mobile number", "tel", "", 'required pattern="[+]?[0-9 ]{8,18}" autocomplete=tel')}${f("email", "Email address", "email", "", "required autocomplete=email")}</div>
 ${f("notes", "Special requests (optional)", "text", "", "maxlength=600")}
 ${trip ? '<h3>Estimated price</h3><div id="bill"></div><p>Pay the balance in monthly instalments and send proof of payment via WhatsApp. Your request is subject to availability and a final quote.</p>' : ""}
 <label class="check"><input type="checkbox" name="consent" required><span>I agree to the <a href="./terms/" target="_blank">terms</a> and acknowledge the <a href="./privacy/" target="_blank">privacy notice</a>.</span></label>
 ${trip ? '<div data-verification></div><small data-progress role="status">Loading security verification…</small>' : ""}</div>
 <div class="dock">${trip ? '<div class="row">Estimated total <b aria-live="polite" id="total"></b></div>' : ""}${submit(trip ? "Submit booking request" : "Request quotation")}</div></form>`,
  );
  const form = $("#request"),
    e = form.elements;
  if (trip) {
    const update = () => {
      e.rooms.max = e.count.value;
      try {
        const q = price(p, +e.count.value, +e.rooms.value);
        $("#bill").innerHTML = breakdown(p, +e.count.value, +e.rooms.value, q);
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
  const verification = trip ? protectBooking(form) : null;
  bind(form, async (data) => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) || data.email.length>160) throw Error("Enter a valid email address.");
    if (data.mobile.replace(/\D/g, "").length < 8)
      throw Error("Enter a valid mobile number.");
    if (data.back && data.back <= data.date + "T" + data.time)
      throw Error("Return must follow collection.");
    if (trip && !upcoming(p).includes(data.date))
      throw Error("Select a listed departure.");
    if (trip) data["cf-turnstile-response"] = verification.take();
    let result;
    try {
      result = await send({
      ...data,
      count: +data.count,
      rooms: +data.rooms || 0,
      kind,
      packageId: p?.id,
      submission,
      });
    } catch (err) {
      verification?.retry();
      if (form.isConnected) {
        const link=form.querySelector(".backup") || document.createElement("a");
        link.className="backup";
        link.target="_blank";
        link.rel="noopener";
        link.textContent="Contact the desk on WhatsApp";
        link.href="https://wa.me/"+business.phone+"?text="+encodeURIComponent("Hello Afrika Dzonga, please check my "+(trip ? p.name+" booking" : ride ? "transport quote" : "custom trip enquiry")+" for "+data.date+" ("+data.count+" travellers). My online submission was not confirmed.");
        form.querySelector(".dock").append(link);
      }
      throw err;
    }
    verification?.close();
    if (!dialog.open || !form.isConnected) return;
    if (trip && !refresh) {
      const name = data.name.trim().split(/\s+/)[0];
      const chat = encodeURIComponent("Hello Afrika Dzonga, I have a question about booking " + result.ref);
      drawer("Booking request received", `
        <div class="scroll booked">
          <div class="cover">${pic(p.image,true)}<div><small>${range(data.date,p.nights)} · ${+data.count} ${+data.count===1?"traveller":"travellers"}</small><h3>${esc(p.name)}</h3></div></div>
          <h3>${i("tick")} Thank you, ${esc(name)}!</h3>
          <p>We’ve received your booking request. Keep this ID handy when you contact our travel desk.</p>
          <div class="bookingCode"><div>Your booking ID<strong>${esc(result.ref)}</strong></div><button type="button" id="copyId" aria-live="polite">Copy ID</button></div>
          <p>Once we’ve checked availability and received your deposit, you’ll receive your booking confirmation by email at <b>${esc(data.email)}</b>.</p>
          <div class="actions"><button type="button" class="blue" id="finishBooking">Done</button><a href="https://wa.me/${business.phone}?text=${chat}" target="_blank" rel="noopener">Chat on WhatsApp ${i("out")}</a></div>
        </div>`);
      $("#finishBooking").onclick = () => dialog.close();
      $("#copyId").onclick = async function () {
        try {
          await navigator.clipboard.writeText(result.ref);
          this.textContent = "Copied ✓";
        } catch {
          const selection = window.getSelection();
          selection.selectAllChildren($(".bookingCode strong"));
          this.textContent = "ID selected";
        }
      };
      return;
    }
    drawer(
      "Request received",
      `<div class="scroll"><h3>${esc(result.ref)}</h3><p>Our travel desk will review your request. Keep this reference for follow-up. Your trip is subject to confirmation.</p>${refresh ? btn("Refresh bookings", "done", "primary") : `<a class="blue" href="https://wa.me/${business.phone}?text=${encodeURIComponent("Hello Afrika Dzonga, please check my request " + result.ref)}" target="_blank" rel="noopener">Follow up on WhatsApp</a>` }</div>`,
    );
    if (refresh)
      $("[data-act=done]").onclick = () => {
        dialog.close();
        refresh();
      };
  });
}
