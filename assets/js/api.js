export const testing = mode === "test";
import { paths, base, mode } from "./config.js";
export const demo = mode === "demo";
import { packages } from "./config.js";
let deskKey = "";
export function unlock(key) {
  deskKey = key;
}
export async function request(path, body, ref) {
  const staff = ["sniffer", "payment", "history"].includes(path);
  if (
    !testing ||
    !Object.hasOwn(paths, path) ||
    !paths[path].startsWith("/webhook-test/") ||
    (staff && !deskKey)
  )
    throw Error("Test connection unavailable.");
  const headers = {};
  if (staff) headers["X-ADT-Test"] = deskKey;
  if (body) headers["Content-Type"] = "application/json";
  const url =
    base + paths[path] + (ref ? "?bookingId=" + encodeURIComponent(ref) : "");
  try {
    const res = await fetch(url, {
      method: body ? "POST" : "GET",
      headers,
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
    throw Error(
      body
        ? "Save unconfirmed. Check Sheets before retrying with the same reference."
        : "Check the test listener and travel desk key, then retry.",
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
