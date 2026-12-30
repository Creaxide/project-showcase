import { h } from "../lib/dom";
import { icon } from "../lib/icons";

function root() {
  let el = document.getElementById("modal-root");
  if (!el) {
    el = h("div", { id: "modal-root" });
    document.body.append(el);
  }
  return el;
}

function closeOnBackdrop(dialog) {
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
}

export function confirmDialog({
  title = "Konfirmasi",
  message = "Lanjutkan tindakan ini?",
  detail = "",
  confirmLabel = "Konfirmasi",
  cancelLabel = "Batal",
  danger = false,
}) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      resolve(value);
      dialog.close();
      dialog.remove();
    };
    const cancelBtn = h("button", { type: "button", class: "btn btn-outline", onClick: () => finish(false) }, cancelLabel);
    const confirmBtn = h(
      "button",
      { type: "button", class: `btn ${danger ? "btn-danger" : "btn-primary"}`, onClick: () => finish(true) },
      confirmLabel,
    );
    const dialog = h(
      "dialog",
      { class: "modal", "aria-labelledby": "modal-title" },
      h(
        "div",
        { class: "modal__card" },
        h(
          "div",
          { class: `modal__icon ${danger ? "modal__icon--danger" : ""}`, html: icon(danger ? "alert" : "info", 22) },
        ),
        h("h2", { class: "modal__title", id: "modal-title" }, title),
        h("p", { class: "modal__message" }, message),
        detail ? h("p", { class: "modal__detail" }, detail) : null,
        h("div", { class: "modal__actions" }, cancelBtn, confirmBtn),
      ),
    );
    closeOnBackdrop(dialog);
    dialog.addEventListener("close", () => {
      if (!settled) {
        settled = true;
        resolve(false);
        dialog.remove();
      }
    });
    root().append(dialog);
    dialog.showModal();
    cancelBtn.focus();
  });
}

export function promptDialog({
  title = "Masukkan data",
  message = "",
  label = "",
  placeholder = "",
  initialValue = "",
  confirmLabel = "Simpan",
  cancelLabel = "Batal",
  multiline = false,
  required = true,
  validate = null,
  inputMode = "text",
}) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      resolve(value);
      dialog.close();
      dialog.remove();
    };
    const input = multiline
      ? h("textarea", { class: "input", rows: "4", placeholder, id: "prompt-input" })
      : h("input", { class: "input", type: "text", placeholder, id: "prompt-input", inputmode: inputMode, autocomplete: "off" });
    input.value = initialValue || "";
    const errorEl = h("p", { class: "field__error", role: "alert", hidden: true });
    const cancelBtn = h("button", { type: "button", class: "btn btn-outline", onClick: () => finish(null) }, cancelLabel);
    const submitBtn = h("button", { type: "submit", class: "btn btn-primary" }, confirmLabel);
    const form = h(
      "form",
      { class: "modal__form", novalidate: true },
      label ? h("label", { class: "field__label", for: "prompt-input" }, label) : null,
      input,
      errorEl,
      h("div", { class: "modal__actions" }, cancelBtn, submitBtn),
    );
    const dialog = h(
      "dialog",
      { class: "modal", "aria-labelledby": "modal-title" },
      h(
        "div",
        { class: "modal__card" },
        h("div", { class: "modal__icon", html: icon("edit", 22) }),
        h("h2", { class: "modal__title", id: "modal-title" }, title),
        message ? h("p", { class: "modal__message" }, message) : null,
        form,
      ),
    );
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const value = input.value.trim();
      let problem = "";
      if (required && !value) problem = "Kolom ini wajib diisi.";
      else if (validate && value) problem = validate(value) || "";
      if (problem) {
        errorEl.textContent = problem;
        errorEl.hidden = false;
        input.focus();
        return;
      }
      finish(value);
    });
    closeOnBackdrop(dialog);
    dialog.addEventListener("close", () => {
      if (!settled) {
        settled = true;
        resolve(null);
        dialog.remove();
      }
    });
    root().append(dialog);
    dialog.showModal();
    input.focus();
  });
}
