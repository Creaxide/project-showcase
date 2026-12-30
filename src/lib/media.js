export function isHttpUrl(value) {
  if (typeof value !== "string" || !value.trim()) return false;
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function parseYouTubeId(value) {
  if (!value) return null;
  let raw = String(value).trim();
  if (!raw) return null;
  if (!/^https?:\/\//i.test(raw)) raw = `https://${raw}`;
  let url;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^www\.|^m\./, "").toLowerCase();
  if (!["youtube.com", "youtu.be", "youtube-nocookie.com"].includes(host)) return null;
  let id = "";
  if (host === "youtu.be") id = url.pathname.split("/").filter(Boolean)[0] || "";
  else if (url.searchParams.get("v")) id = url.searchParams.get("v");
  else {
    const parts = url.pathname.split("/").filter(Boolean);
    if (["embed", "shorts", "live", "v"].includes(parts[0])) id = parts[1] || "";
  }
  return /^[A-Za-z0-9_-]{6,20}$/.test(id) ? id : null;
}

/**
 * Returns { kind: 'file' | 'folder', id } for public Google Drive links, or null.
 */
export function parseDriveLink(value) {
  if (!value) return null;
  let raw = String(value).trim();
  if (!raw) return null;
  if (/^http:\/\/drive\.google\.com/i.test(raw)) raw = raw.replace(/^http:/i, "https:");
  let url;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const host = url.hostname.toLowerCase();
  if (host !== "drive.google.com") return null;
  const parts = url.pathname.split("/").filter(Boolean);
  if (parts[0] === "file" && parts[1] === "d" && parts[2]) {
    return { kind: "file", id: parts[2] };
  }
  if (parts[0] === "drive" && parts[1] === "folders" && parts[2]) {
    return { kind: "folder", id: parts[2] };
  }
  const id = url.searchParams.get("id");
  if (id) return { kind: "file", id };
  if (parts.includes("folders")) {
    const idx = parts.indexOf("folders");
    if (parts[idx + 1]) return { kind: "folder", id: parts[idx + 1] };
  }
  return null;
}

export function normalizeDriveLink(value) {
  const parsed = parseDriveLink(value);
  if (!parsed) return null;
  const raw = String(value).trim().replace(/^http:/i, "https:");
  try {
    const url = new URL(raw);
    url.hostname = "drive.google.com";
    return url.toString();
  } catch {
    return null;
  }
}

export function driveImageUrl(value) {
  const parsed = parseDriveLink(value);
  if (!parsed || parsed.kind !== "file") return "";
  return `https://drive.google.com/thumbnail?id=${encodeURIComponent(parsed.id)}&sz=w1600`;
}

export function driveVideoPreviewUrl(value) {
  const parsed = parseDriveLink(value);
  if (!parsed || parsed.kind !== "file") return "";
  return `https://drive.google.com/file/d/${encodeURIComponent(parsed.id)}/preview`;
}

export function youtubeEmbedUrl(value) {
  const id = parseYouTubeId(value);
  if (!id) return "";
  return `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`;
}

export function safeHref(value) {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return "";
}
