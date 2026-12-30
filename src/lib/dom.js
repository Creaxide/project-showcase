import { withBase } from "./base";

/**
 * Tiny DOM helpers. User-entered content is always inserted with text nodes
 * (append/textContent); `html` is reserved for trusted static SVG icon markup.
 * Root-relative href/src/poster values are automatically prefixed with the
 * deployment base path (needed for GitHub Pages project sites).
 */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (let [key, value] of Object.entries(attrs || {})) {
    if (value == null || value === false) continue;
    if ((key === "href" || key === "src" || key === "poster") && typeof value === "string") {
      value = withBase(value);
    }
    if (key === "class") el.className = value;
    else if (key === "html") el.innerHTML = value; // trusted markup only
    else if (key === "dataset") Object.assign(el.dataset, value);
    else if (key === "style" && typeof value === "object") Object.assign(el.style, value);
    else if (key.startsWith("on") && typeof value === "function") {
      el.addEventListener(key.slice(2).toLowerCase(), value);
    } else if (value === true) el.setAttribute(key, "");
    else el.setAttribute(key, String(value));
  }
  append(el, children);
  return el;
}

export function append(parent, children) {
  for (const child of children.flat(Infinity)) {
    if (child == null || child === false || child === true) continue;
    parent.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return parent;
}

export function clear(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
  return el;
}

export function qs(selector, root = document) {
  return root.querySelector(selector);
}

export function qsa(selector, root = document) {
  return Array.from(root.querySelectorAll(selector));
}
