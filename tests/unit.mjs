#!/usr/bin/env node
/** Pure helper tests: URL parsing, description parsing, and date formatting. */
import assert from "node:assert/strict";
import {
  driveImageUrl,
  driveVideoPreviewUrl,
  parseDriveLink,
  parseYouTubeId,
  safeHref,
  youtubeEmbedUrl,
} from "../src/lib/media.js";
import {
  formatDate,
  formatDateTime,
  jakartaMonthStartIso,
  otherMemberCount,
  parseDescription,
  teamCount,
} from "../src/lib/format.js";

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`  ✓ ${name}`);
}

console.log("\nUnit helpers");

test("YouTube IDs parse from watch, short, shorts, and embed URLs", () => {
  assert.equal(parseYouTubeId("https://www.youtube.com/watch?v=aqz-KE-bpKQ"), "aqz-KE-bpKQ");
  assert.equal(parseYouTubeId("https://youtu.be/aqz-KE-bpKQ"), "aqz-KE-bpKQ");
  assert.equal(parseYouTubeId("https://youtube.com/shorts/abcDEF12345"), "abcDEF12345");
  assert.equal(parseYouTubeId("https://www.youtube.com/embed/abcDEF12345"), "abcDEF12345");
  assert.equal(parseYouTubeId("youtube.com/watch?v=aqz-KE-bpKQ"), "aqz-KE-bpKQ");
});

test("Invalid or non-YouTube URLs are rejected", () => {
  assert.equal(parseYouTubeId("https://evil.example/watch?v=aqz-KE-bpKQ"), null);
  assert.equal(parseYouTubeId("https://youtube.com/watch?v=short"), null);
  assert.equal(parseYouTubeId("javascript:alert(1)"), null);
  assert.equal(parseYouTubeId(""), null);
  assert.equal(youtubeEmbedUrl("https://youtube.com/watch?v=abcDEF12345"), "https://www.youtube-nocookie.com/embed/abcDEF12345?rel=0&modestbranding=1");
});

test("Google Drive file and folder links parse into safe trusted URLs", () => {
  const file = parseDriveLink("https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz12345/view?usp=sharing");
  assert.deepEqual(file, { kind: "file", id: "1AbCdEfGhIjKlMnOpQrStUvWxYz12345" });
  assert.deepEqual(parseDriveLink("https://drive.google.com/drive/folders/1FolderId"), { kind: "folder", id: "1FolderId" });
  assert.deepEqual(parseDriveLink("https://drive.google.com/open?id=abc123"), { kind: "file", id: "abc123" });
  assert.equal(driveImageUrl("https://drive.google.com/file/d/abc123/view"), "https://drive.google.com/thumbnail?id=abc123&sz=w1600");
  assert.equal(driveVideoPreviewUrl("https://drive.google.com/file/d/abc123/view"), "https://drive.google.com/file/d/abc123/preview");
  assert.equal(driveVideoPreviewUrl("https://drive.google.com/drive/folders/abc123"), "");
});

test("Non-Google Drive URLs and lookalike hosts are rejected", () => {
  assert.equal(parseDriveLink("https://drive.google.com.evil.example/file/d/abc/view"), null);
  assert.equal(parseDriveLink("https://example.com/file/d/abc"), null);
  assert.equal(parseDriveLink("javascript:alert(1)"), null);
  assert.equal(safeHref("javascript:alert(1)"), "");
  assert.equal(safeHref("//evil.example/path"), "");
  assert.equal(safeHref("https://example.com/demo"), "https://example.com/demo");
});

test("Description parser keeps intro, bullet features, and closing paragraphs", () => {
  const parsed = parseDescription("Intro line.\n\nFitur Utama:\n- Satu\n- Dua\n\nPenutup.");
  assert.equal(parsed.intro, "Intro line.");
  assert.deepEqual(parsed.features, ["Satu", "Dua"]);
  assert.equal(parsed.outro, "Penutup.");
  assert.deepEqual(parseDescription("Only intro").features, []);
});

test("All displayed dates use Asia/Jakarta time", () => {
  // 17:30 UTC on Dec 30 is 00:30 WIB on Dec 31.
  assert.equal(formatDate("2026-12-30T17:30:00Z"), "31 Des 2026");
  assert.equal(formatDateTime("2026-12-30T17:30:00Z"), "31 Des 2026 00:30");
  assert.equal(formatDate("2026-12-30T16:59:59Z"), "30 Des 2026");
});

test("Month start is 00:00 WIB on the first day of the current Jakarta month", () => {
  assert.equal(jakartaMonthStartIso(new Date("2026-12-31T10:00:00Z")), "2026-11-30T17:00:00.000Z");
  assert.equal(jakartaMonthStartIso(new Date("2027-01-01T01:00:00Z")), "2026-12-31T17:00:00.000Z");
});

test("Team helper counts teammates separately from the uploader", () => {
  const project = { team_members: ["A", "B"] };
  assert.equal(otherMemberCount(project), 2);
  assert.equal(teamCount(project), 3);
  assert.equal(otherMemberCount({}), 0);
});

console.log(`\nPASS — ${passed} unit tests.`);
