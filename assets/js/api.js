export const testing = mode === "test";
import { paths, base, mode } from "./config.js";
export const demo = mode === "demo";
import { packages } from "./config.js";
export async function request(path, body, ref) {
  const staff = ["sniffer", "payment", "history"].includes(path);
  if (
    !testing ||
    !Object.hasOwn(paths, path) ||
    !paths[path].startsWith("/webhook-test/")
  )
    throw Error("Test connection unavailable.");
  const headers = {};
  if (body) headers["Content-Type"] = "application/json";
  const url =
    base + paths[path] + (ref ? "?bookingId=" + encodeURIComponent(ref) : "");
  let res;
  try {
    res = await fetch(url, {
      method: body ? "POST" : "GET",
      headers,
      credentials:
        staff && !location.hostname.endsWith(".github.io") ? "include" : "omit",
      body: body && JSON.stringify(body),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(25000),
    });
    if (!res.ok) throw Error();
    const data = await res.json();
    if (data.error) throw Error();
    if (
      !staff &&
      (!data.persisted ||
        data.submission !== body.submission ||
        !/^ADT-\d{4}-\d+$/.test(data.ref))
    )
      throw Error();
    return data;
  } catch {
    if (path === "sniffer") {
      if ([401, 403].includes(res?.status))
        throw Error(
          "Access denied. Check Cloudflare and set the n8n sniffer’s Authentication to None.",
        );
      if (res?.status === 404)
        throw Error(
          "Start Listen for test event on adt-sniffer in n8n, then retry.",
        );
      if (res?.status === 422)
        throw Error(
          "Check the Bookings and Finance rows in the n8n execution.",
        );
      if (res?.ok)
        throw Error(
          "The sniffer did not return a booking list. Check Respond to Webhook in n8n.",
        );
      if (res)
        throw Error(
          "Sniffer returned HTTP " + res.status + ". Check the n8n execution.",
        );
      throw Error(
        "Cannot reach adt-sniffer. Check the listener, authentication and allowed origin.",
      );
    }
    throw Error(
      body
        ? "Save unconfirmed. Check Sheets before retrying with the same reference."
        : "Check the test listener and network access, then retry.",
    );
  }
}
export async function catalogue() {
  if (testing) return packages.filter((p) => p.published);
  if (!demo) throw Error("Connection disabled");
  return (await import("./store.js"))
    .read()
    .packages.filter((p) => p.published);
}
export async function send(data) {
  return demo
    ? (await import("./store.js")).create(data)
    : request(data.kind + "/create", data);
}
