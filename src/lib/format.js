const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export const CATEGORY_LABELS = {
  game: "Game",
  website: "Website",
  app: "App",
  other: "Other",
};

export const PROJECT_STATUS_LABELS = {
  in_progress: "In Progress",
  completed: "Completed",
};

export const REVIEW_STATUS_LABELS = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
};

export const ACTION_LABELS = {
  submitted: "Submitted",
  resubmitted: "Resubmitted",
  approved: "Approved",
  rejected: "Rejected",
};

function toDate(value) {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

const APP_TIME_ZONE = "Asia/Jakarta";

function jakartaDateParts(d) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "numeric",
    year: "numeric",
    timeZone: APP_TIME_ZONE,
  }).formatToParts(d);
  const get = (type) => parts.find((p) => p.type === type)?.value || "";
  return { day: Number(get("day")), month: Number(get("month")), year: Number(get("year")) };
}

/** All displayed calendar dates use one time zone (Asia/Jakarta / WIB). */
export function formatDate(value) {
  const d = toDate(value);
  if (!d) return "—";
  try {
    const { day, month, year } = jakartaDateParts(d);
    return `${day} ${MONTHS_SHORT[month - 1]} ${year}`;
  } catch {
    return `${d.getUTCDate()} ${MONTHS_SHORT[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  }
}

export function formatDateTime(value) {
  const d = toDate(value);
  if (!d) return "—";
  try {
    const parts = new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: APP_TIME_ZONE,
    }).formatToParts(d);
    const get = (type) => parts.find((p) => p.type === type)?.value || "";
    const month = get("month").replace(".", "");
    return `${get("day")} ${month} ${get("year")} ${get("hour")}:${get("minute")}`;
  } catch {
    return formatDate(d);
  }
}

/** ISO timestamp for 00:00 WIB on the first day of the current month. */
export function jakartaMonthStartIso(now = new Date()) {
  try {
    const { year, month } = jakartaDateParts(now);
    const mm = String(month).padStart(2, "0");
    return new Date(`${year}-${mm}-01T00:00:00+07:00`).toISOString();
  } catch {
    const d = now instanceof Date ? now : new Date(now);
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) - 7 * 60 * 60 * 1000).toISOString();
  }
}

export function initials(name, max = 2) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "?";
  return parts
    .slice(0, max)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

/** Number of teammates listed on a project, excluding the uploader/lead. */
export function otherMemberCount(project) {
  return Array.isArray(project?.team_members) ? project.team_members.length : 0;
}

/** Total people on the project, including the uploader/lead. */
export function teamCount(project) {
  return 1 + otherMemberCount(project);
}

export function pad2(value) {
  return String(Number(value) || 0).padStart(2, "0");
}

export function excerpt(text, max = 150) {
  const first = String(text || "").split(/\n\s*\n/)[0].replace(/\s+/g, " ").trim();
  if (first.length <= max) return first;
  return `${first.slice(0, max - 1).trimEnd()}…`;
}

export function parseDescription(description) {
  const raw = String(description || "").replace(/\r\n/g, "\n").trim();
  const marker = /\n\s*\n\s*Fitur Utama\s*:\s*\n/i;
  const match = raw.match(marker);
  if (!match) {
    const paragraphs = raw.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
    return { intro: paragraphs.join("\n\n"), features: [], outro: "" };
  }
  const index = raw.search(marker);
  const intro = raw.slice(0, index).trim();
  const rest = raw.slice(index).replace(/^\s*\n\s*\n\s*Fitur Utama\s*:\s*\n/i, "");
  const lines = rest
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const bulletLines = lines.filter((line) => /^[-•*]\s+/.test(line));
  let featureLines = lines;
  let outroLines = [];
  if (bulletLines.length) {
    // Only bulleted lines belong to the checklist; any prose written after the
    // list is kept as closing paragraphs instead of being silently discarded.
    featureLines = [];
    let seenBullet = false;
    for (const line of lines) {
      if (/^[-•*]\s+/.test(line)) {
        seenBullet = true;
        featureLines.push(line);
      } else if (seenBullet) {
        outroLines.push(line);
      }
    }
  }
  const features = featureLines.map((line) => line.replace(/^\s*[-•*]\s*/, "").trim()).filter(Boolean);
  const outro = outroLines.join("\n\n").trim();
  return { intro, features, outro };
}

export function avatarVariant(name) {
  const text = String(name || "?");
  let sum = 0;
  for (let i = 0; i < text.length; i += 1) sum = (sum + text.charCodeAt(i)) % 997;
  return sum % 5;
}
