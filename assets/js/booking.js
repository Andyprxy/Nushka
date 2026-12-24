import { dateSelect, upcoming, range, duration } from "./schedule.js?v=adt32";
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
} from "./ui.js?v=adt32";
import { price } from "./pricing.js?v=adt32";
import { business, packages } from "./config.js?v=adt32";
import { send } from "./api.js?v=adt32";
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
function protectBooking(form, action) {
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
      action,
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

export function breakdown(p, count, rooms, q, children = 0) {
  const line = (a, b) =>
    `<div class="row"><span>${a}</span><strong>${money(b)}</strong></div>`;
  const adults = count - children;
  return (
    (adults ? line(money(p.price) + (p.childPrice ? " adult fare" : " per person") + " × " + adults, adults*p.price) : "") +
    (children ? line(money(p.childPrice) + " child fare × " + children, children*p.childPrice) : "") +
    (q.discount ? line("Group discount", -q.discount) : "") +
    (rooms ? line(rooms + (rooms === 1 ? " private room" : " private rooms") + " × " + duration(p), q.extra) : "") +
    line("Total", q.total) +
    (q.deposit == null ? "Deposit to be quoted" :
      line("Deposit · " + money(p.deposit) + " per person", q.deposit) +
      line("After deposit", q.total - q.deposit))
  );
}
function tripSummary(p) {
  return `<div class="cover">${pic(p.image, true, false, "500px")}<div><small>${esc(p.country)} · ${duration(p)}</small><h3>${esc(p.name)}</h3></div></div>
    <details class="tripSummary"><summary>What’s included</summary><p>${esc(p.transport)}. ${esc(p.includes)}. ${esc(p.excludes)}</p></details>`;
}
function tripFields(p, count, month) {
  const plans = p.family === "bushfire" ? packages.filter(item => item.family === p.family && item.published && upcoming(item).length) : [];
  return `<div id="tripSummary">${tripSummary(p)}</div>
    ${plans.length ? `<label>Festival package<select name="tier">${plans.map(t=>`<option value="${t.id}" ${p.id===t.id?"selected":""}>${esc(t.variant)} · ${money(t.price)}</option>`).join("")}</select></label>` : ""}
    ${dateSelect(p,month)}
    <div class="two">
      <div class="counter">${count}${btn(i("minus"), "less", "minus")}${btn(i("plus"), "more", "plus")}</div>
      ${p.childPrice ? f("children","Children in group","number",0,"min=0 required") : ""}
      ${p.supplement ? f("stay", "Accommodation", ["Twin sharing", "Double sharing", "Flexible"]) + f("rooms", "Private rooms", "number", 0, "required min=0") : ""}
      ${p.pickups ? `<label>Pickup point<select name="pickup" required><option value="">Choose your stop</option>${p.pickups.map(v=>`<option>${esc(v)}</option>`).join("")}</select></label>` : ""}
    </div>
    ${p.childPrice ? `<p>Include children in the traveller total. Adults ${money(p.price)} · Children ${money(p.childPrice)}.</p>` : ""}
    ${p.note ? `<p>${esc(p.note)}</p>` : ""}
    ${p.discount ? `<p>${p.id.startsWith("new-year") ? "Confirm the New Year rate and deposit with the desk. " : ""}${p.discount}% off the base for ${p.threshold}+ travellers. Private rooms add ${money(p.supplement)} per night, subject to availability.</p>` : ""}`;
}
export function booking(kind, p, initial = 2, month = "", refresh) {
  const trip = kind === "booking",
    ride = kind === "transport",
    start = trip ? p.year + "-01-01" : today(),
    min = start > today() ? start : today();
  const submission = crypto.randomUUID();
  const count = f(
    "count",
    ride ? "Passengers" : p?.childPrice ? "Total travellers" : "Travellers",
    "number",
    initial,
    "required min=1 max=999",
  );
  const title = trip
    ? refresh ? "New booking" : "Request a booking"
    : ride
      ? "Transport quotation"
      : "Plan a custom trip";
  const details = trip
    ? tripFields(p, count, month)
    : ride
      ? f("from", "Collection location","text","","required maxlength=120") +
        f("destination", "Destination","text","","required maxlength=120") +
        `<div class="two">${f("date", "Collection date", "date", "", "required min=" + min)}${f("time", "Collection time", "time")}${count}${f("journey", "Journey", ["One-way", "Return"])}</div><div hidden id="return">${f("back", "Return date and time", "datetime-local", "", "disabled")}</div>` +
        f("luggage", "Luggage requirements","text","","required maxlength=120")
      : f("destination", "Where would you like to go?", "text", p || "", "required maxlength=200") +
        `<div class="two">${f("date", "Preferred start", "date", "", "required min=" + min)}${f("duration", "Nights", "number", 2, "required min=1 max=365")}${count}${f("stay", "Accommodation", ["Flexible", "Hotel", "Self-catering", "Lodge"])}</div>` +
        f("budget", "Budget per person", [
          "Flexible",
          "Under R3,000",
          "R3,000 – R5,000",
          "R5,001 – R10,000",
          "Over R10,000",
        ]) +
        f("interests", "Travel interests","text","","required maxlength=500");
  drawer(
    title,
    `<form id="request" method="post" data-kind="${kind}"><div class="scroll">${details}
 ${ride ? '<p class="waNotice">Your details will open in WhatsApp. Review the quote request and tap Send to share it with our travel desk.</p>' : ""}
 <h3>Contact details</h3>${f("name", "Full name", "text", "", "required minlength=2 maxlength=100 autocomplete=name")}<div class="two">${f("mobile", "Mobile number", "tel", "", 'required pattern="[+]?[0-9 ]{8,18}" autocomplete=tel')}${f("email", "Email address", "email", "", "required autocomplete=email")}</div>
 ${f("notes", "Special requests (optional)", "text", "", trip && p.pickups ? "maxlength=500" : "maxlength=600")}
 ${trip ? `<h3>Estimated price</h3><div id="bill"></div><p>${p.nonRefundable ? "The advertised deposit is non-refundable, subject to your statutory rights. " : ""}Wait for the desk to confirm availability and the final quote before paying.</p>` : ""}
 <label class="check"><input type="checkbox" name="consent" required><span>${refresh ? "The traveller has authorised this request and agrees to the" : "I agree to the"} <a href="./terms/" target="_blank">terms</a> and ${refresh ? 'acknowledges' : 'acknowledge'} the <a href="./privacy/" target="_blank">privacy notice</a>.</span></label>
 ${!ride ? '<div data-verification></div><small data-progress role="status">Loading security verification…</small>' : ""}</div>
 <div class="dock">${trip ? '<div class="row estimate"><div>Deposit <strong id="deposit"></strong></div><div>Estimated total <b aria-live="polite" id="total"></b></div></div>' : ""}${submit(ride ? "Continue to WhatsApp" : trip ? refresh ? "Create booking" : "Submit booking request" : "Request custom booking")}</div></form>`,
  );
  const form = $("#request"),
    e = form.elements;
  if (trip) {
    const update = () => {
      if (e.tier && e.tier.value !== p.id) {
        p = packages.find(item => item.id === e.tier.value);
        $("#tripSummary").innerHTML = tripSummary(p);
        form.dispatchEvent(new CustomEvent("trip-change",{detail:p}));
      }
      if (e.rooms) e.rooms.max = e.count.value;
      if (e.children) e.children.max = Math.max(0, +e.count.value);
      try {
        const rooms = Number(e.rooms?.value || 0);
        const children = Number(e.children?.value || 0);
        const q = price(p, +e.count.value, rooms, children);
        $("#deposit").textContent = money(q.deposit);
        $("#bill").innerHTML = breakdown(p, +e.count.value, rooms, q, children);
        $("#total").textContent = money(q.total);
      } catch {
        $("#bill").textContent = "Check your traveller and room counts.";
        $("#deposit").textContent = "—";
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
    form.onchange = update;
    update();
  }
  if (ride)
    form.oninput = () => {
      $("#return").hidden = e.back.disabled = e.journey.value !== "Return";
      e.back.required = !e.back.disabled;
      e.back.min = e.date.value + "T" + e.time.value;
    };
  const verification = ride ? null : protectBooking(form, trip ? "booking" : "custom_trip");
  bind(form, async (data) => {
    if (data.name.length < 2) throw Error("Enter your full name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) || data.email.length>160) throw Error("Enter a valid email address.");
    if (data.mobile.replace(/\D/g, "").length < 8)
      throw Error("Enter a valid mobile number.");
    if (data.back && data.back <= data.date + "T" + data.time)
      throw Error("Return must follow collection.");
    if (trip && !upcoming(p).includes(data.date))
      throw Error("Select a listed departure.");
    if (ride) {
      const message = [
        "Hello Afrika Dzonga, please quote for transport.",
        "", "From: " + data.from, "To: " + data.destination,
        "Collection: " + data.date + " at " + data.time,
        "Journey: " + data.journey,
        data.back ? "Return: " + data.back.replace("T"," at ") : null,
        "Passengers: " + data.count, "Luggage: " + data.luggage,
        data.notes ? "Notes: " + data.notes : null,
        "", data.name, data.mobile, data.email
      ].filter(line => line !== null).join("\n");
      const href = "https://wa.me/" + business.phone + "?text=" + encodeURIComponent(message);
      const link = document.createElement("a");
      link.href = href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.className = "backup";
      link.textContent = "Open WhatsApp again";
      form.querySelector(".backup")?.remove();
      form.querySelector(".dock").append(link);
      link.click();
      return;
    }
    if (trip) {
      if (p.pickups && !p.pickups.includes(data.pickup)) throw Error("Select a listed pickup point.");
      data.rooms = Number(data.rooms || 0);
      data.stay ||= "Flexible";
      if (p.childPrice) data.children = Number(data.children);
      price(p, +data.count, data.rooms, data.children);
      delete data.tier;
      // Keep selections readable in existing booking sheets, including older gateway versions.
      const notes = [
        p.childPrice ? `Adults: ${+data.count - data.children}, children: ${data.children}` : "",
        data.pickup ? "Pickup: " + data.pickup : "",
        data.notes
      ].filter(Boolean).join(" | ");
      data.notes = notes;
    }
    data["cf-turnstile-response"] = verification.take();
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
    if (refresh) void refresh();
    if (!dialog.open || !form.isConnected) return;
    if (!trip) {
      drawer("Custom booking received", `
        <div class="scroll booked"><h3>${i("tick")} Thank you, ${esc(data.name.split(" ")[0])}!</h3>
        <p>Our travel desk will prepare a personalised quote for ${esc(data.destination)}. Your dates are subject to availability.</p>
        <div class="bookingCode"><div>Custom booking ID<strong>${esc(result.ref)}</strong></div></div>
        <div class="actions"><button type="button" class="blue" id="finishCustom">Done</button>
        <a href="https://wa.me/${business.phone}?text=${encodeURIComponent("Hello, please check my custom booking " + result.ref)}" target="_blank" rel="noopener noreferrer">Follow up on WhatsApp</a></div></div>`);
      $("#finishCustom").onclick = () => dialog.close();
      return;
    }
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
      "Booking saved",
      `<div class="scroll booked"><h3>${esc(data.name)}</h3><p>${esc(p.name)} · ${range(data.date,p.nights)}</p>
       <div class="bookingCode"><div>Booking reference<strong>${esc(result.ref)}</strong></div></div>
       <p>The request has been recorded. Check availability and the deposit before confirming the booking.</p>
       <button class="primary" id="finishStaff">Done</button></div>`,
    );
    $("#finishStaff").onclick = () => dialog.close();
  });
}
