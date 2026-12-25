import { paths, base, packages } from "./config.js?v=adt33";

export async function request(path, body, ref) {

  if (!Object.hasOwn(paths, path)) {
    throw Error("Unknown service.");
  }

  // Identify protected administrator requests

  const staff = [
    "sniffer",
    "payment",
    "history"
  ].includes(path);

  // Route administrative requests through Cloudflare
  // Keep customer booking requests on the existing gateway

  const url = staff
    ? new URL("/admin/api/adt-" + path, location.origin)
    : new URL(paths[path], base);

  // Include booking reference for payment history

  if (ref) {
    url.searchParams.set("bookingId", ref);
  }

  const controller = new AbortController();

  const timer = setTimeout(
    () => controller.abort(),
    25000
  );

  let res;

  try {

    res = await fetch(url, {

      method: body ? "POST" : "GET",

      headers: body
        ? { "Content-Type": "application/json" }
        : {},

      credentials:
        staff && !location.hostname.endsWith(".github.io")
          ? "include"
          : "omit",

      body: body
        ? JSON.stringify(body)
        : undefined,

      cache: "no-store",

      redirect: "error",

      signal: controller.signal

    });

    if (!res.ok) {
      throw Error();
    }

    let data = await res.json();

    if (
      Array.isArray(data) &&
      data.length === 1
    ) {
      data = data[0];
    }

    if (
      !data ||
      data.error ||
      data.success === false
    ) {
      throw Error();
    }

    // Confirm customer submissions were successfully saved

    if (
      !staff &&
      (
        data.persisted !== true ||
        data.submission !== body.submission ||
        !/^(?:AD [0-9]{4}|ADT-\d{4}-\d+)$/.test(data.ref)
      )
    ) {
      throw Error();
    }

    return data;

  } catch {

    // Customer booking errors

    if (!staff) {
      throw Error(
        "We couldn’t confirm your request. Retry here with the same details or check with us on WhatsApp before submitting again."
      );
    }

    // Administrator authentication errors

    if ([401, 403].includes(res?.status)) {
      throw Error(
        "Staff access denied. Sign in via Cloudflare and refresh."
      );
    }

    // Prevent accidental duplicate payment submissions

    if (path === "payment") {
      throw Error(
        "Payment not confirmed. Refresh payment history and check the reference before retrying."
      );
    }

    // Booking and payment history errors

    throw Error(
      "Unable to load " +
      (
        path === "history"
          ? "payment history"
          : "bookings"
      ) +
      (
        res
          ? (
              res.ok
                ? " (unexpected response)"
                : " (HTTP " + res.status + ")"
            )
          : ""
      ) +
      ". Check staff access and the production " +
      paths[path] +
      " workflow."
    );

  } finally {

    clearTimeout(timer);

  }
}

// Retrieve published travel packages

export const catalogue = async () =>
  packages.filter(p => p.published);

// Submit customer booking requests

export const send = data =>
  request(data.kind + "/create", data);
