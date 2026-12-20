import { paths, base, ready, mode } from "./config.js";
export const demo = mode === "demo";
export async function request(path, body) {
  if (
    mode !== "live" ||
    !ready ||
    !Object.hasOwn(paths, path) ||
    !base.startsWith("https://") ||
    path.startsWith("admin/")
  )
    throw Error("Service unavailable. Please contact the travel desk.");
  try {
    const res = await fetch(base + paths[path], {
      method: body ? "POST" : "GET",
      headers: { "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
      redirect: "error",
    });
    if (!res.ok) throw Error();
    const json = await res.json();
    if (
      path === "packages" &&
      (!Array.isArray(json.packages) ||
        !json.packages.every(
          (p) =>
            p.published === true &&
            typeof p.id === "string" &&
            typeof p.name === "string" &&
            typeof p.image === "string" &&
            [
              p.price,
              p.year,
              p.nights,
              p.threshold,
              p.discount,
              p.supplement,
            ].every((n) => Number.isSafeInteger(n) && n >= 0) &&
            (p.deposit === null || Number.isSafeInteger(p.deposit)),
        ))
    )
      throw Error();
    if (
      body &&
      (json.persisted !== true ||
        json.submission !== body.submission ||
        !/^ADT-\d{4}-\d+$/.test(json.ref) ||
        json.status !== "Pending")
    )
      throw Error();
    return json;
  } catch {
    throw Error("Unable to verify your request. Please retry or contact us.");
  }
}
export const catalogue = async () =>
  demo
    ? (await import("./store.js")).read().packages.filter((p) => p.published)
    : (await request("packages")).packages;
export async function send(data) {
  return demo
    ? (await import("./store.js")).create(data)
    : request(data.kind + "/create", data);
}
