import { demo } from "./api.js";
export function requireStaff() {
  if (!demo) {
    document.querySelector("main").textContent =
      "Staff access disabled until the protected staff gateway is configured.";
    return false;
  }
  return true;
}
