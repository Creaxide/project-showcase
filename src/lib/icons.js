/** Trusted, static icon set. Never pass user data into this helper. */
const stroke = (body, size = 18, sw = 1.8) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

const fill = (body, size = 18, viewBox = "0 0 24 24") =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${viewBox}" fill="currentColor" aria-hidden="true">${body}</svg>`;

const ICONS = {
  search: (s) => stroke('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/>', s),
  chevronDown: (s) => stroke('<path d="m6 9 6 6 6-6"/>', s),
  chevronRight: (s) => stroke('<path d="m9 6 6 6-6 6"/>', s),
  chevronLeft: (s) => stroke('<path d="m15 6-6 6 6 6"/>', s),
  arrowRight: (s) => stroke('<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>', s),
  arrowLeft: (s) => stroke('<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>', s),
  arrowUpRight: (s) => stroke('<path d="M7 17 17 7"/><path d="M8 7h9v9"/>', s),
  moon: (s) => stroke('<path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z"/>', s),
  sun: (s) => stroke('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>', s),
  plus: (s) => stroke('<path d="M12 5v14M5 12h14"/>', s, 2),
  x: (s) => stroke('<path d="M6 6l12 12M18 6 6 18"/>', s, 2),
  check: (s) => stroke('<path d="m5 12.5 4.2 4.2L19 7"/>', s, 2.2),
  circle: (s) => stroke('<circle cx="12" cy="12" r="7"/>', s, 1.8),
  upload: (s) => stroke('<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>', s),
  image: (s) => stroke('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 15-4.5-4.5L7 20"/>', s),
  video: (s) => stroke('<rect x="3" y="5" width="14" height="14" rx="2"/><path d="m17 10 4-2v8l-4-2"/>', s),
  play: (s) => fill('<path d="M8 5.5v13l11-6.5-11-6.5Z"/>', s),
  menu: (s) => stroke('<path d="M4 7h16M4 12h16M4 17h16"/>', s, 2),
  logout: (s) => stroke('<path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4"/><path d="M15 8l4 4-4 4"/><path d="M19 12H9"/>', s),
  user: (s) => stroke('<circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>', s),
  users: (s) => stroke('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7"/><path d="M18 14.5a6 6 0 0 1 3.5 5.5"/>', s),
  trash: (s) => stroke('<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="m6 7 1 13h10l1-13"/><path d="M10 11v5M14 11v5"/>', s),
  edit: (s) => stroke('<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>', s),
  mail: (s) => stroke('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/>', s),
  lock: (s) => stroke('<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>', s),
  eye: (s) => stroke('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>', s),
  eyeOff: (s) => stroke('<path d="m3 3 18 18"/><path d="M10.6 6.1A10.7 10.7 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-3.1 3.9M6.2 7.7A16.7 16.7 0 0 0 2.5 12S6 18 12 18a9.8 9.8 0 0 0 4.2-.9"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>', s),
  link: (s) => stroke('<path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.2 1.2"/><path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.2-1.2"/>', s),
  external: (s) => stroke('<path d="M14 4h6v6"/><path d="M20 4 10 14"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>', s),
  github: (s) => fill('<path d="M12 .6a11.4 11.4 0 0 0-3.6 22.2c.6.1.8-.2.8-.6v-2c-3.2.7-3.9-1.4-3.9-1.4-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.4 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.4-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.3c0 .4.2.7.8.6A11.4 11.4 0 0 0 12 .6Z"/>', s),
  drive: (s) => fill('<path d="M8.2 3h7.6l7.1 12.4-3.8 6.6H4.9l3.8-6.6L4.2 9 8.2 3Zm1.7 2L6.4 9.3l4.9 8.5h2.2L8.6 8.5h5.6L17.4 13l1.5-2.6L13.5 5H9.9Z"/>', s),
  youtube: (s) => fill('<path d="M21.6 7.2a2.8 2.8 0 0 0-2-2C17.8 4.7 12 4.7 12 4.7s-5.8 0-7.6.5a2.8 2.8 0 0 0-2 2A29 29 0 0 0 2 12a29 29 0 0 0 .4 4.8 2.8 2.8 0 0 0 2 2c1.8.5 7.6.5 7.6.5s5.8 0 7.6-.5a2.8 2.8 0 0 0 2-2A29 29 0 0 0 22 12a29 29 0 0 0-.4-4.8ZM10 15.2V8.8l5.5 3.2L10 15.2Z"/>', s),
  google: (s) => fill('<path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.5-.2-2.2H12v4.2h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.5Z"/><path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22Z"/><path fill="#FBBC05" d="M6.4 14a6 6 0 0 1 0-3.9V7.5H3.1a10 10 0 0 0 0 9l3.3-2.5Z"/><path fill="#EA4335" d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.8A10 10 0 0 0 3.1 7.5L6.4 10C7.2 7.8 9.4 5.9 12 5.9Z"/>', s),
  clock: (s) => stroke('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>', s),
  shield: (s) => stroke('<path d="M12 3 4.5 6v5.5c0 4.5 3.1 8 7.5 9.5 4.4-1.5 7.5-5 7.5-9.5V6L12 3Z"/><path d="m9 12 2.2 2.2L15.5 10"/>', s),
  info: (s) => stroke('<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>', s),
  alert: (s) => stroke('<path d="M12 3 2.8 19a1.2 1.2 0 0 0 1 1.8h16.4a1.2 1.2 0 0 0 1-1.8L12 3Z"/><path d="M12 9v5"/><path d="M12 17.5h.01"/>', s),
  grid: (s) => stroke('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>', s),
  list: (s) => stroke('<path d="M8 6h12M8 12h12M8 18h12"/><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>', s),
  inbox: (s) => stroke('<path d="M4 5h16l2 9v5a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-5l2-9Z"/><path d="M2 14h6l1.5 2h5L16 14h6"/>', s),
  history: (s) => stroke('<path d="M3.5 12a8.5 8.5 0 1 0 2.5-6L3.5 8.5"/><path d="M3.5 4v4.5H8"/><path d="M12 8v4l2.8 1.8"/>', s),
  sparkles: (s) => stroke('<path d="m12 3 1.7 4.8L18.5 9.5l-4.8 1.7L12 16l-1.7-4.8L5.5 9.5l4.8-1.7L12 3Z"/><path d="m19 15 .7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7.7-2Z"/>', s),
  code: (s) => stroke('<path d="m8 7-5 5 5 5"/><path d="m16 7 5 5-5 5"/><path d="m13.5 4-3 16"/>', s),
  filter: (s) => stroke('<path d="M4 5h16l-6 7.5V19l-4 1.5v-8L4 5Z"/>', s),
  location: (s) => stroke('<path d="M12 21s7-5.6 7-12a7 7 0 1 0-14 0c0 6.4 7 12 7 12Z"/><circle cx="12" cy="9" r="2.5"/>', s),
  camera: (s) => stroke('<path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13.5" r="3.5"/>', s),
};

export function icon(name, size = 18, strokeWidth) {
  const builder = ICONS[name];
  if (!builder) return "";
  return strokeWidth && name !== "google" ? builderIconWithWidth(name, size, strokeWidth) : builder(size);
}

function builderIconWithWidth(name, size, sw) {
  // Only used for a handful of stroke icons where a bolder weight helps.
  const raw = ICONS[name](size);
  return raw.replace('stroke-width="1.8"', `stroke-width="${sw}"`);
}
