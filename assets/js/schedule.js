import { today, esc } from "./ui.js?v=release27";
const asDate = (iso) => new Date(iso + "T12:00:00Z");
const fmt = (d, opts) =>
  d.toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" });
export const monthName = (iso) =>
  fmt(asDate(iso), { month: "long", year: "numeric" });
export function range(iso, nights) {
  const start = asDate(iso),
    end = asDate(iso);
  end.setUTCDate(end.getUTCDate() + Number(nights));
  const sameYear = start.getUTCFullYear() === end.getUTCFullYear();
  const left = fmt(start, {
    day: "numeric",
    month:
      !sameYear || start.getUTCMonth() !== end.getUTCMonth()
        ? "short"
        : undefined,
    year: sameYear ? undefined : "numeric",
  });
  return (
    left + " – " + fmt(end, { day: "numeric", month: "short", year: "numeric" })
  );
}
export function upcoming(p, month = "") {
  return (p.dates || [])
    .filter(
      (d) =>
        d >= today() &&
        (!month || month === "Any month" || monthName(d) === month),
    )
    .sort();
}
export function dateSelect(p, choice = "", current = "") {
  const dates = upcoming(p);
  if (current && !dates.includes(current)) dates.unshift(current);
  const matches = dates.filter((d) => choice === d || monthName(d) === choice);
  const selected =
    current ||
    (matches.length === 1 ? matches[0] : dates.length === 1 ? dates[0] : "");
  return `<label>Travel dates<select name="date" required><option value="">Choose a departure</option>${dates.map((d) => `<option value="${esc(d)}" ${selected === d ? "selected" : ""}>${range(d, p.nights)}</option>`).join("")}</select></label>`;
}
