import { h } from "../lib/dom";
import { icon } from "../lib/icons";

const TONE_ICON = { success: "check", error: "alert", warning: "alert", info: "info" };

export function toast(message, tone = "info", timeout = 4500) {
  const root = document.getElementById("toast-root");
  if (!root) return;
  const item = h(
    "div",
    { class: `toast toast--${tone}`, role: tone === "error" ? "alert" : "status" },
    h("span", { class: "toast__icon", html: icon(TONE_ICON[tone] || "info", 18) }),
    h("span", { class: "toast__text" }, String(message || "")),
    h(
      "button",
      {
        type: "button",
        class: "toast__close",
        "aria-label": "Tutup notifikasi",
        onClick: () => remove(),
        html: icon("x", 15),
      },
    ),
  );
  let removed = false;
  const timer = window.setTimeout(remove, timeout);
  function remove() {
    if (removed) return;
    removed = true;
    window.clearTimeout(timer);
    item.classList.add("is-leaving");
    window.setTimeout(() => item.remove(), 180);
  }
  root.append(item);
}
