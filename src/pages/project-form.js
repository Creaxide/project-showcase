import { h, clear } from "../lib/dom";
import { icon } from "../lib/icons";
import { isAdmin, isProfileComplete, store, humanizeError, projectThumbnail } from "../lib/store";
import {
  driveImageUrl,
  isHttpUrl,
  normalizeDriveLink,
  parseDriveLink,
  parseYouTubeId,
  youtubeEmbedUrl,
} from "../lib/media";
import {
  avatar,
  badge,
  categoryTag,
  emptyState,
  inputError,
  loadingState,
  motif,
  projectStatusBadge,
  setButtonLoading,
  showError,
} from "../ui/components";
import { toast } from "../ui/toast";
import { promptDialog } from "../ui/modal";
import { CATEGORY_LABELS, PROJECT_STATUS_LABELS, excerpt, formatDate, pad2, teamCount } from "../lib/format";

function normalizeUrl(value) {
  const trimmed = String(value || "").trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function shortUrl(value) {
  return String(value || "").replace(/^https?:\/\//i, "").replace(/\/$/, "");
}

function drivePreviewFromRaw(raw, kind = "file") {
  const parsed = parseDriveLink(raw);
  if (!parsed || parsed.kind !== kind) return "";
  return driveImageUrl(raw);
}

function uploadErrorMessage(error, fallback) {
  return humanizeError(error, fallback);
}

export function renderProjectForm(ctx, { mode = "create" } = {}) {
  const path = mode === "edit" ? `/projects/${ctx.route.params.id}/edit` : "/submit";
  if (!ctx.session) {
    window.setTimeout(() => ctx.navigate(`/login?next=${encodeURIComponent(path)}`, { replace: true }));
    return h("div", { class: "page" }, loadingState("Mengarahkan ke halaman masuk…"));
  }
  if (isAdmin(ctx.session)) {
    window.setTimeout(() => ctx.navigate("/admin", { replace: true }));
    return h("div", { class: "page" }, loadingState("Halaman ini khusus mahasiswa. Mengarahkan…"));
  }
  if (!isProfileComplete(ctx.session)) {
    window.setTimeout(() => ctx.navigate(`/profile?next=${encodeURIComponent(path)}`, { replace: true }));
    return h("div", { class: "page" }, loadingState("Lengkapi profil mahasiswa terlebih dahulu…"));
  }

  const root = h("div", { class: "page page--form" });
  if (mode === "create") {
    root.append(buildForm(ctx, { mode, project: null }));
    return root;
  }

  root.append(loadingState("Memuat data proyek…"));
  store
    .getProject(ctx.route.params.id)
    .then((project) => {
      if (!project) {
        root.replaceChildren(
          h(
            "div",
            { class: "container page-content" },
            emptyState({
              iconName: "alert",
              title: "Proyek tidak ditemukan",
              text: "Proyek yang ingin kamu edit tidak tersedia atau sudah dihapus.",
              action: h("a", { class: "btn btn-primary", href: "/dashboard" }, "Kembali ke Proyek Saya"),
            }),
          ),
        );
        return;
      }
      if (project.author_id !== ctx.session.user.id) {
        root.replaceChildren(
          h(
            "div",
            { class: "container page-content" },
            emptyState({
              iconName: "lock",
              title: "Kamu tidak dapat mengedit proyek ini",
              text: "Hanya pengirim proyek yang dapat mengubah isi pengajuan.",
              action: h("a", { class: "btn btn-primary", href: "/dashboard" }, "Kembali ke Proyek Saya"),
            }),
          ),
        );
        return;
      }
      root.replaceChildren(buildForm(ctx, { mode, project }));
    })
    .catch((error) => {
      root.replaceChildren(
        h(
          "div",
          { class: "container page-content" },
          emptyState({
            iconName: "alert",
            title: "Gagal memuat proyek",
            text: error?.message || "Coba muat ulang halaman.",
            action: h("button", { type: "button", class: "btn btn-primary", onClick: () => ctx.navigate("/dashboard") }, "Kembali ke Proyek Saya"),
          }),
        ),
      );
    });
  return root;
}

function buildForm(ctx, { mode, project }) {
  const isEdit = mode === "edit";
  const userId = ctx.session.user.id;
  const profileName = ctx.session.profile?.display_name || "Kamu";

  const initialVideoUrl = project?.youtube_url || project?.drive_video_url || "";
  const state = {
    title: project?.title || "",
    description: project?.description || "",
    category: project?.category || "app",
    project_status: project?.project_status || "in_progress",
    tech_tags: [...(project?.tech_tags || [])],
    team_members: [...(project?.team_members || [])],
    github_url: project?.github_url || "",
    demo_url: project?.demo_url || "",
    videoUrl: initialVideoUrl,
    videoPath: project?.video_path || null,
    thumbSource: project?.thumbnail_path ? "upload" : project?.drive_thumbnail_url ? "drive" : "upload",
    thumbPath: project?.thumbnail_path || null,
    thumbDriveRaw: project?.drive_thumbnail_url || "",
    thumbPreview: project?.thumbnail_path
      ? store.resolveImage(project.thumbnail_path)
      : project?.drive_thumbnail_url
        ? driveImageUrl(project.drive_thumbnail_url)
        : "",
    screenshots: [
      ...(project?.screenshot_paths || []).map((ref) => ({ kind: "upload", ref, preview: store.resolveImage(ref) })),
      ...(project?.drive_screenshot_urls || []).map((ref) => ({ kind: "drive", ref, preview: driveImageUrl(ref) })),
    ],
    pendingUploads: 0,
    removedImages: [],
    removedVideos: [],
    newUploads: new Set(),
  };
  const MAX_SCREENSHOTS = 4;

  // -------------------------------------------------------------------------
  // Error nodes
  // -------------------------------------------------------------------------
  const formAlert = h("div", { class: "form-alert", role: "alert", hidden: true });
  const titleError = inputError("project-title-error");
  const descError = inputError("project-desc-error");
  const thumbError = inputError("project-thumb-error");
  const shotError = inputError("project-shots-error");
  const videoError = inputError("project-video-error");
  const githubError = inputError("project-github-error");
  const demoError = inputError("project-demo-error");
  const videoUrlHint = h("p", { class: "field__hint video-url-hint" });

  function setFormAlert(message, tone = "error") {
    formAlert.hidden = !message;
    formAlert.textContent = message || "";
    formAlert.className = `form-alert form-alert--${tone}`;
  }

  // -------------------------------------------------------------------------
  // Section 01 — basic info
  // -------------------------------------------------------------------------
  const titleInput = h("input", {
    class: "input",
    id: "project-title",
    type: "text",
    placeholder: "Contoh: CampusLoop",
    maxlength: "120",
    autocomplete: "off",
    required: true,
  });
  titleInput.value = state.title;
  const descInput = h("textarea", {
    class: "input textarea",
    id: "project-description",
    rows: "5",
    placeholder: "Jelaskan masalah yang dipecahkan, solusi yang ditawarkan, dan teknologi utama proyekmu. Tambahkan blok 'Fitur Utama:' bila ingin menampilkan checklist fitur di halaman detail.",
    maxlength: "5000",
    required: true,
  });
  descInput.value = state.description;

  function segmentedGroup(labelText, options, current, onSelect) {
    const buttons = [];
    const group = h("div", { class: "field", role: "group", "aria-label": labelText }, h("span", { class: "field__label" }, labelText));
    const list = h("div", { class: `segmented segmented--${options.length}` });
    options.forEach(([value, label]) => {
      const btn = h("button", { type: "button", class: "segmented__btn" }, label);
      btn.addEventListener("click", () => {
        onSelect(value);
        sync();
        refreshAll();
      });
      buttons.push({ value, btn });
      list.append(btn);
    });
    function sync() {
      buttons.forEach(({ value, btn }) => {
        const active = current() === value;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    }
    sync();
    group.append(list);
    return { group, sync };
  }

  const categoryControl = segmentedGroup(
    "Kategori *",
    Object.entries(CATEGORY_LABELS),
    () => state.category,
    (value) => {
      state.category = value;
    },
  );
  const statusControl = segmentedGroup(
    "Status Proyek *",
    Object.entries(PROJECT_STATUS_LABELS),
    () => state.project_status,
    (value) => {
      state.project_status = value;
    },
  );

  // -------------------------------------------------------------------------
  // Section 02 — media
  // -------------------------------------------------------------------------
  const thumbFileInput = h("input", { type: "file", accept: "image/jpeg,image/png,image/webp", class: "visually-hidden", id: "thumb-file", tabindex: "-1" });
  const thumbArea = h("div", { class: "thumb-area" });
  const sourceToggle = h("div", { class: "source-toggle", role: "group", "aria-label": "Sumber thumbnail" });
  const srcUploadBtn = h("button", { type: "button", class: "source-toggle__btn" }, "Unggah File");
  const srcDriveBtn = h("button", { type: "button", class: "source-toggle__btn" }, "Link Google Drive");
  sourceToggle.append(srcUploadBtn, srcDriveBtn);

  function syncSourceToggle() {
    srcUploadBtn.classList.toggle("is-active", state.thumbSource === "upload");
    srcDriveBtn.classList.toggle("is-active", state.thumbSource === "drive");
    srcUploadBtn.setAttribute("aria-pressed", String(state.thumbSource === "upload"));
    srcDriveBtn.setAttribute("aria-pressed", String(state.thumbSource === "drive"));
  }

  function activeThumbPreview() {
    if (state.thumbSource === "upload") return state.thumbPath ? state.thumbPreview : "";
    return state.thumbDriveRaw.trim() ? driveImageUrl(state.thumbDriveRaw) : "";
  }

  function clearThumbSource() {
    // Switching source discards the other source; existing stored files are only
    // deleted after a successful save.
    if (state.thumbPath) state.removedImages.push(state.thumbPath);
    state.thumbPath = null;
    state.thumbDriveRaw = "";
    state.thumbPreview = "";
  }

  srcUploadBtn.addEventListener("click", () => {
    if (state.thumbSource === "upload") return;
    clearThumbSource();
    state.thumbSource = "upload";
    showError(thumbError, "");
    renderThumbArea();
    refreshAll();
  });
  srcDriveBtn.addEventListener("click", () => {
    if (state.thumbSource === "drive") return;
    clearThumbSource();
    state.thumbSource = "drive";
    showError(thumbError, "");
    renderThumbArea();
    refreshAll();
  });

  function makeDropzone({ title, subtitle, iconName, compact = false, onFile }) {
    const zone = h(
      "div",
      {
        class: `dropzone ${compact ? "dropzone--compact" : ""}`,
        role: "button",
        tabindex: "0",
        "aria-label": title,
      },
      h("span", { class: "dropzone__icon", html: icon(iconName, compact ? 20 : 26) }),
      h("strong", { class: "dropzone__title" }, title),
      h("span", { class: "dropzone__sub" }, subtitle),
    );
    const openPicker = () => onFile.pick();
    zone.addEventListener("click", openPicker);
    zone.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openPicker();
      }
    });
    ["dragenter", "dragover"].forEach((name) =>
      zone.addEventListener(name, (event) => {
        event.preventDefault();
        zone.classList.add("is-dragover");
      }),
    );
    ["dragleave", "dragend"].forEach((name) => zone.addEventListener(name, () => zone.classList.remove("is-dragover")));
    zone.addEventListener("drop", (event) => {
      event.preventDefault();
      zone.classList.remove("is-dragover");
      const file = event.dataTransfer?.files?.[0];
      if (file) onFile.select(file);
    });
    return zone;
  }

  async function handleThumbFile(file) {
    if (!file) return;
    if (!store.imageTypes[file.type]) {
      showError(thumbError, "Format gambar harus JPG, PNG, atau WebP.");
      return;
    }
    if (file.size > store.maxImageBytes) {
      showError(thumbError, "Ukuran gambar maksimal 5 MB.");
      return;
    }
    showError(thumbError, "");
    const previous = { source: state.thumbSource, path: state.thumbPath, drive: state.thumbDriveRaw, preview: state.thumbPreview };
    state.thumbSource = "upload";
    state.thumbPath = "uploading";
    state.thumbPreview = URL.createObjectURL(file);
    state.pendingUploads += 1;
    renderThumbArea();
    try {
      const path = await store.uploadImage(file, userId, "thumbnails");
      state.thumbPath = path;
      state.thumbPreview = store.resolveImage(path);
      state.thumbDriveRaw = "";
      state.newUploads.add(path);
    } catch (error) {
      state.thumbSource = previous.source;
      state.thumbPath = previous.path;
      state.thumbDriveRaw = previous.drive;
      state.thumbPreview = previous.preview;
      showError(thumbError, uploadErrorMessage(error, "Gagal mengunggah thumbnail."));
    } finally {
      state.pendingUploads -= 1;
      renderThumbArea();
      refreshAll();
    }
  }

  thumbFileInput.addEventListener("change", () => {
    const file = thumbFileInput.files?.[0];
    thumbFileInput.value = "";
    if (file) handleThumbFile(file);
  });
  const thumbPicker = {
    pick: () => thumbFileInput.click(),
    select: (file) => handleThumbFile(file),
  };

  function renderThumbArea() {
    clear(thumbArea);
    if (state.thumbSource === "drive") {
      if (state.thumbDriveRaw.trim() && drivePreviewFromRaw(state.thumbDriveRaw, "file")) {
        const box = h("div", { class: "thumb-preview" });
        const img = h("img", { src: drivePreviewFromRaw(state.thumbDriveRaw, "file"), alt: "Pratinjau thumbnail dari Google Drive" });
        const fallback = h("div", { class: "thumb-preview__fallback", hidden: true }, "Gambar Drive tidak dapat dimuat. Pastikan file dibagikan publik.");
        img.addEventListener("error", () => {
          img.hidden = true;
          fallback.hidden = false;
        });
        box.append(img, fallback, h("div", { class: "thumb-preview__actions" }, h("span", { class: "thumb-preview__badge" }, "Google Drive")));
        thumbArea.append(box);
      }
      const driveInput = h("input", {
        class: "input",
        id: "thumb-drive-url",
        type: "url",
        placeholder: "https://drive.google.com/file/d/FILE_ID/view",
        autocomplete: "off",
      });
      driveInput.value = state.thumbDriveRaw;
      driveInput.addEventListener("input", () => {
        state.thumbDriveRaw = driveInput.value;
        showError(thumbError, "");
        renderThumbArea();
        const nextInput = thumbArea.querySelector("#thumb-drive-url");
        if (nextInput) {
          nextInput.focus();
          nextInput.setSelectionRange(nextInput.value.length, nextInput.value.length);
        }
        refreshAll();
      });
      thumbArea.append(
        h(
          "div",
          { class: "field" },
          h("label", { class: "field__label", for: "thumb-drive-url" }, "Link Gambar Google Drive"),
          driveInput,
          h("p", { class: "field__hint" }, "Bagikan file dengan akses “Siapa saja yang memiliki link”, lalu tempel tautannya di sini."),
        ),
      );
      return;
    }

    // upload source
    if (state.thumbPath) {
      const uploading = state.thumbPath === "uploading";
      const box = h("div", { class: "thumb-preview" });
      const img = h("img", { src: state.thumbPreview, alt: "Pratinjau thumbnail proyek" });
      box.append(img);
      if (uploading) {
        box.append(
          h("div", { class: "thumb-preview__overlay" }, h("span", { class: "spinner spinner--light", "aria-hidden": "true" }), h("span", null, "Mengunggah thumbnail…")),
        );
      } else {
        const changeBtn = h("button", { type: "button", class: "btn btn-sm btn-outline" }, "Ganti File");
        const removeBtn = h("button", { type: "button", class: "btn btn-sm btn-soft-red" }, "Hapus");
        changeBtn.addEventListener("click", () => thumbFileInput.click());
        removeBtn.addEventListener("click", () => {
          if (state.thumbPath && state.thumbPath !== "uploading") state.removedImages.push(state.thumbPath);
          state.thumbPath = null;
          state.thumbPreview = "";
          showError(thumbError, "");
          renderThumbArea();
          refreshAll();
        });
        box.append(h("div", { class: "thumb-preview__actions" }, h("span", { class: "thumb-preview__badge" }, "Thumbnail 16:10"), changeBtn, removeBtn));
      }
      thumbArea.append(box);
      return;
    }
    const zone = makeDropzone({
      title: "Tarik gambar ke sini atau klik untuk mengunggah",
      subtitle: "JPG / PNG / WebP · Rasio 16:10 · Maks 5 MB",
      iconName: "upload",
      onFile: thumbPicker,
    });
    thumbArea.append(zone);
  }

  // Screenshots
  const shotFileInput = h("input", { type: "file", accept: "image/jpeg,image/png,image/webp", class: "visually-hidden", id: "shot-file", tabindex: "-1" });
  const shotsGrid = h("div", { class: "screenshot-grid" });
  const addDriveShotBtn = h("button", { type: "button", class: "link-btn" }, "+ Link Google Drive");
  const shotPicker = {
    pick: () => shotFileInput.click(),
    select: (file) => handleShotFile(file),
  };

  async function handleShotFile(file) {
    if (!file) return;
    if (!store.imageTypes[file.type]) {
      showError(shotError, "Format screenshot harus JPG, PNG, atau WebP.");
      return;
    }
    if (file.size > store.maxImageBytes) {
      showError(shotError, "Ukuran setiap screenshot maksimal 5 MB.");
      return;
    }
    if (state.screenshots.length + 1 > MAX_SCREENSHOTS) {
      showError(shotError, `Maksimal ${MAX_SCREENSHOTS} screenshot tambahan.`);
      return;
    }
    showError(shotError, "");
    const placeholder = { kind: "uploading", ref: "", preview: URL.createObjectURL(file) };
    state.screenshots.push(placeholder);
    state.pendingUploads += 1;
    renderShots();
    refreshAll();
    try {
      const path = await store.uploadImage(file, userId, "screenshots");
      const idx = state.screenshots.indexOf(placeholder);
      if (idx >= 0) state.screenshots[idx] = { kind: "upload", ref: path, preview: store.resolveImage(path) };
      state.newUploads.add(path);
    } catch (error) {
      const idx = state.screenshots.indexOf(placeholder);
      if (idx >= 0) state.screenshots.splice(idx, 1);
      showError(shotError, uploadErrorMessage(error, "Gagal mengunggah screenshot."));
    } finally {
      state.pendingUploads -= 1;
      renderShots();
      refreshAll();
    }
  }

  shotFileInput.addEventListener("change", () => {
    const file = shotFileInput.files?.[0];
    shotFileInput.value = "";
    if (file) handleShotFile(file);
  });

  addDriveShotBtn.addEventListener("click", async () => {
    if (state.screenshots.length >= MAX_SCREENSHOTS) {
      showError(shotError, `Maksimal ${MAX_SCREENSHOTS} screenshot tambahan.`);
      return;
    }
    showError(shotError, "");
    const value = await promptDialog({
      title: "Tambah Screenshot dari Google Drive",
      message: "Pastikan file gambar dibagikan dengan akses “Siapa saja yang memiliki link”.",
      label: "Link File Google Drive",
      placeholder: "https://drive.google.com/file/d/FILE_ID/view",
      confirmLabel: "Tambah Screenshot",
      validate: (raw) => {
        const parsed = parseDriveLink(raw);
        return parsed && parsed.kind === "file" ? "" : "Gunakan link file Google Drive (bukan folder).";
      },
    });
    if (!value) return;
    const normalized = normalizeDriveLink(value);
    if (state.screenshots.length >= MAX_SCREENSHOTS) return;
    state.screenshots.push({ kind: "drive", ref: normalized, preview: driveImageUrl(normalized) });
    renderShots();
    refreshAll();
  });

  function renderShots() {
    clear(shotsGrid);
    for (let i = 0; i < MAX_SCREENSHOTS; i += 1) {
      const item = state.screenshots[i];
      if (!item) {
        const addBtn = h(
          "button",
          { type: "button", class: "shot-slot shot-slot--empty" },
          h("strong", null, "+ Tambah"),
          h("small", null, "JPG / PNG / WebP"),
        );
        addBtn.addEventListener("click", () => {
          if (state.screenshots.length >= MAX_SCREENSHOTS) return;
          shotPicker.pick();
        });
        shotsGrid.append(addBtn);
        continue;
      }
      const tile = h("div", { class: "shot-slot shot-slot--filled" });
      const img = h("img", { src: item.preview, alt: `Screenshot ${i + 1}` });
      const fallback = h("div", { class: "shot-slot__fallback", hidden: true, html: icon("image", 20) });
      img.addEventListener("error", () => {
        img.hidden = true;
        fallback.hidden = false;
      });
      tile.append(img, fallback);
      if (item.kind === "uploading") {
        tile.append(h("div", { class: "shot-slot__loading" }, h("span", { class: "spinner spinner--light", "aria-hidden": "true" })));
      } else {
        const remove = h("button", { type: "button", class: "shot-slot__remove", "aria-label": `Hapus screenshot ${i + 1}`, html: icon("x", 14) });
        remove.addEventListener("click", () => {
          if (item.kind === "upload") state.removedImages.push(item.ref);
          state.screenshots.splice(i, 1);
          renderShots();
          refreshAll();
        });
        tile.append(remove);
        if (item.kind === "drive") tile.append(h("span", { class: "shot-slot__badge" }, "Drive"));
      }
      shotsGrid.append(tile);
    }
    addDriveShotBtn.disabled = state.screenshots.length >= MAX_SCREENSHOTS || state.screenshots.some((s) => s.kind === "uploading");
    addDriveShotBtn.classList.toggle("is-disabled", addDriveShotBtn.disabled);
  }

  // Video
  const videoFileInput = h("input", { type: "file", accept: "video/mp4,video/webm", class: "visually-hidden", id: "video-file", tabindex: "-1" });
  const videoUploadArea = h("div", { class: "video-upload-area" });
  const videoUrlInput = h("input", {
    class: "input",
    id: "project-video-url",
    type: "url",
    placeholder: "https://youtube.com/watch?v=... atau https://drive.google.com/file/d/...",
    autocomplete: "off",
  });
  videoUrlInput.value = state.videoUrl;

  const videoPicker = {
    pick: () => videoFileInput.click(),
    select: (file) => handleVideoFile(file),
  };

  async function handleVideoFile(file) {
    if (!file) return;
    if (!store.videoTypes[file.type]) {
      showError(videoError, "Format video harus MP4 atau WebM.");
      return;
    }
    if (file.size > store.maxVideoBytes) {
      showError(videoError, "Ukuran video maksimal 100 MB.");
      return;
    }
    showError(videoError, "");
    state.pendingUploads += 1;
    state.videoPath = "uploading";
    renderVideoUploadArea();
    refreshAll();
    try {
      const path = await store.uploadVideo(file, userId);
      state.videoPath = path;
      state.newUploads.add(path);
    } catch (error) {
      state.videoPath = null;
      showError(videoError, uploadErrorMessage(error, "Gagal mengunggah video."));
    } finally {
      state.pendingUploads -= 1;
      renderVideoUploadArea();
      refreshAll();
    }
  }

  videoFileInput.addEventListener("change", () => {
    const file = videoFileInput.files?.[0];
    videoFileInput.value = "";
    if (file) handleVideoFile(file);
  });

  function renderVideoUploadArea() {
    clear(videoUploadArea);
    if (state.videoPath === "uploading") {
      videoUploadArea.append(h("div", { class: "uploaded-video" }, h("span", { class: "spinner", "aria-hidden": "true" }), h("span", null, "Mengunggah video showcase…")));
      return;
    }
    if (state.videoPath) {
      const replaceBtn = h("button", { type: "button", class: "btn btn-sm btn-outline" }, "Ganti Video");
      const removeBtn = h("button", { type: "button", class: "btn btn-sm btn-soft-red" }, "Hapus Video");
      replaceBtn.addEventListener("click", () => videoFileInput.click());
      removeBtn.addEventListener("click", () => {
        if (state.videoPath) state.removedVideos.push(state.videoPath);
        state.videoPath = null;
        renderVideoUploadArea();
        refreshAll();
      });
      videoUploadArea.append(
        h(
          "div",
          { class: "uploaded-video" },
          h("span", { class: "uploaded-video__icon", html: icon("video", 20) }),
          h("div", { class: "uploaded-video__copy" }, h("strong", null, "Video showcase terunggah"), h("small", null, "Ditampilkan setelah YouTube dan sebelum Google Drive.")),
          h("div", { class: "uploaded-video__actions" }, replaceBtn, removeBtn),
        ),
      );
      return;
    }
    videoUploadArea.append(
      makeDropzone({
        title: "Klik untuk memilih video atau tarik berkas ke sini untuk mengunggah",
        subtitle: "MP4 / WebM · Rasio 16:9 · Maks 100 MB",
        iconName: "play",
        compact: true,
        onFile: videoPicker,
      }),
    );
  }

  function videoUrlInfo(raw) {
    const value = String(raw || "").trim();
    if (!value) return { kind: "empty", message: "" };
    if (parseYouTubeId(value)) return { kind: "youtube", message: "Terdeteksi YouTube — prioritas tampilan pertama." };
    const drive = parseDriveLink(value);
    if (drive && drive.kind === "file") return { kind: "drive", message: "Terdeteksi file Google Drive — tampil setelah video unggahan." };
    if (drive && drive.kind === "folder") return { kind: "invalid", message: "Link folder Google Drive tidak dapat diputar. Gunakan link file video." };
    return { kind: "invalid", message: "Link belum dikenali. Gunakan link YouTube atau file Google Drive." };
  }

  videoUrlInput.addEventListener("input", () => {
    state.videoUrl = videoUrlInput.value;
    showError(videoError, "");
    updateVideoHint();
    refreshAll();
  });

  function updateVideoHint() {
    const info = videoUrlInfo(state.videoUrl);
    videoUrlHint.textContent = info.message || "Prioritas tampilan: YouTube → video unggahan → Google Drive.";
    videoUrlHint.className = `field__hint video-url-hint${info.kind === "invalid" ? " is-error" : info.kind === "youtube" || info.kind === "drive" ? " is-ok" : ""}`;
  }

  // -------------------------------------------------------------------------
  // Section 03 — links, tech, team
  // -------------------------------------------------------------------------
  function linkField(id, label, placeholder, iconName, errorEl, getter, setter) {
    const input = h("input", { class: "input input--icon", id, type: "url", placeholder, autocomplete: "off", maxlength: "2000" });
    input.value = getter();
    input.addEventListener("input", () => {
      setter(input.value);
      showError(errorEl, "");
      refreshAll();
    });
    return {
      input,
      field: h(
        "div",
        { class: "field" },
        h("label", { class: "field__label", for: id }, label),
        h("div", { class: "input-wrap" }, h("span", { class: "input-wrap__icon", html: icon(iconName, 17) }), input),
        errorEl,
      ),
    };
  }

  const github = linkField("project-github", "GitHub Repository", "github.com/username/repo", "github", githubError, () => state.github_url, (v) => (state.github_url = v));
  const demo = linkField("project-demo", "Live Demo URL", "https://...", "external", demoError, () => state.demo_url, (v) => (state.demo_url = v));

  // Tech tag editor
  const techEditor = h("div", { class: "tag-editor", id: "tech-editor" });
  const teamEditor = h("div", { class: "tag-editor", id: "team-editor" });
  let techInputOpen = false;
  let teamInputOpen = false;

  function renderChipEditor({ container, items, removable = true, onRemove, addLabel, placeholder, isOpen, setOpen, onAdd, leadChip = null }) {
    clear(container);
    if (leadChip) container.append(leadChip);
    items.forEach((value, index) => {
      const chip = h("span", { class: "edit-chip" }, h("span", null, value));
      if (removable) {
        const remove = h("button", { type: "button", class: "edit-chip__remove", "aria-label": `Hapus ${value}`, html: icon("x", 12) });
        remove.addEventListener("click", () => onRemove(index));
        chip.append(remove);
      }
      container.append(chip);
    });
    if (isOpen) {
      const input = h("input", { class: "tag-editor__input", type: "text", placeholder, maxlength: "40", "aria-label": addLabel });
      let finished = false;
      const commit = (keepOpen = false) => {
        if (finished) return;
        const value = input.value.trim().replace(/,$/, "").trim();
        if (!value) {
          if (keepOpen) return;
          finished = true;
          setOpen(false);
          renderEditorByKey(container.id);
          return;
        }
        const ok = onAdd(value);
        if (!ok) {
          input.value = "";
          input.focus();
          return;
        }
        finished = true;
        setOpen(keepOpen);
        renderEditorByKey(container.id);
        if (keepOpen) {
          window.setTimeout(() => {
            const nextInput = container.querySelector(".tag-editor__input");
            if (nextInput) nextInput.focus();
          }, 0);
        }
      };
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === ",") {
          event.preventDefault();
          commit(true);
        } else if (event.key === "Escape") {
          finished = true;
          setOpen(false);
          renderEditorByKey(container.id);
        }
      });
      input.addEventListener("blur", () => commit(false));
      container.append(input);
      window.setTimeout(() => input.focus(), 0);
    } else {
      const addBtn = h("button", { type: "button", class: "edit-chip edit-chip--add" }, `+ ${addLabel}`);
      addBtn.addEventListener("click", () => {
        setOpen(true);
        renderEditorByKey(container.id);
      });
      container.append(addBtn);
    }
  }

  function renderTechEditor() {
    renderChipEditor({
      container: techEditor,
      items: state.tech_tags,
      addLabel: "Tambah tag",
      placeholder: "Nama teknologi, lalu Enter",
      isOpen: techInputOpen,
      setOpen: (v) => (techInputOpen = v),
      onAdd: (value) => {
        if (state.tech_tags.length >= 20) {
          toast("Maksimal 20 tech tag.", "warning");
          return false;
        }
        if (state.tech_tags.some((tag) => tag.toLowerCase() === value.toLowerCase())) {
          toast(`Tag "${value}" sudah ada.`, "info");
          return false;
        }
        state.tech_tags.push(value);
        refreshAll();
        return true;
      },
      onRemove: (index) => {
        state.tech_tags.splice(index, 1);
        renderTechEditor();
        refreshAll();
      },
    });
  }

  function renderTeamEditor() {
    renderChipEditor({
      container: teamEditor,
      items: state.team_members,
      addLabel: "Tambah anggota",
      placeholder: "Nama anggota, lalu Enter",
      isOpen: teamInputOpen,
      setOpen: (v) => (teamInputOpen = v),
      leadChip: h("span", { class: "edit-chip edit-chip--lead" }, `${profileName} (Ketua) · Pengirim`),
      onAdd: (value) => {
        if (state.team_members.length >= 20) {
          toast("Maksimal 20 anggota tim.", "warning");
          return false;
        }
        if (value.toLowerCase() === profileName.toLowerCase()) {
          toast("Kamu sudah tercatat sebagai ketua pengirim.", "info");
          return false;
        }
        if (state.team_members.some((name) => name.toLowerCase() === value.toLowerCase())) {
          toast(`Anggota "${value}" sudah ada.`, "info");
          return false;
        }
        state.team_members.push(value);
        refreshAll();
        return true;
      },
      onRemove: (index) => {
        state.team_members.splice(index, 1);
        renderTeamEditor();
        refreshAll();
      },
    });
  }

  // Chip editors are re-rendered by id from inside renderChipEditor callbacks.
  function renderEditorByKey(id) {
    if (id === "tech-editor") renderTechEditor();
    else if (id === "team-editor") renderTeamEditor();
  }

  // -------------------------------------------------------------------------
  // Live preview + checklist
  // -------------------------------------------------------------------------
  const previewSlot = h("div", { class: "preview-slot" });
  const checklistList = h("ul", { class: "checklist" });

  function checklistState() {
    const titleOk = Boolean(state.title.trim());
    const descOk = Boolean(state.description.trim());
    const thumbOk = state.thumbSource === "upload" ? Boolean(state.thumbPath) : Boolean(state.thumbDriveRaw.trim() && drivePreviewFromRaw(state.thumbDriveRaw, "file"));
    const videoInfo = videoUrlInfo(state.videoUrl);
    const linkOk = Boolean(
      (state.demo_url.trim() && isHttpUrl(normalizeUrl(state.demo_url))) ||
        (state.github_url.trim() && isHttpUrl(normalizeUrl(state.github_url))) ||
        videoInfo.kind === "youtube" ||
        videoInfo.kind === "drive" ||
        state.videoPath,
    );
    return [
      { label: "Judul, deskripsi, kategori & status", done: titleOk && descOk && Boolean(state.category) && Boolean(state.project_status) },
      { label: "Tautan demo/video dapat dibuka", done: linkOk },
      { label: "Thumbnail 16:10 (wajib tersedia)", done: thumbOk },
      { label: "Video showcase (opsional)", done: Boolean(state.videoPath) || videoInfo.kind === "youtube" || videoInfo.kind === "drive" },
    ];
  }

  function refreshPreview() {
    clear(previewSlot);
    const thumbSrc = activeThumbPreview();
    const card = h("div", { class: "card project-card preview-card" });
    const media = h("div", { class: "thumb project-card__media" });
    const fallback = h("div", { class: "thumb__fallback" }, h("span", { html: icon("image", 28) }), h("span", null, "Thumbnail 16:10"));
    if (thumbSrc) {
      const img = h("img", { src: thumbSrc, alt: "Pratinjau thumbnail proyek" });
      img.addEventListener("error", () => {
        img.hidden = true;
        fallback.hidden = false;
      });
      fallback.hidden = true;
      media.append(img, fallback);
    } else {
      media.append(fallback);
    }
    const tech = state.tech_tags.slice(0, 3);
    const rest = state.tech_tags.length - tech.length;
    card.append(
      media,
      h(
        "div",
        { class: "project-card__body" },
        h("div", { class: "project-card__meta" }, categoryTag(state.category), projectStatusBadge(state.project_status)),
        h("h3", { class: "project-card__title" }, state.title.trim() || "Judul Proyek Kamu"),
        h("p", { class: "project-card__desc" }, state.description.trim() ? excerpt(state.description, 128) : "Deskripsi singkat proyekmu akan tampil di sini."),
        h(
          "div",
          { class: "project-card__tech" },
          tech.length || rest > 0
            ? h("div", { class: "chips" }, tech.map((tag) => h("span", { class: "chip" }, tag)), rest > 0 ? h("span", { class: "chip chip--more" }, `+${rest}`) : null)
            : h("span", { class: "muted small" }, "Tech stack akan tampil di sini"),
        ),
        h(
          "div",
          { class: "project-card__footer" },
          h("div", { class: "author-line" }, avatar(profileName, "sm"), h("span", { class: "author-line__name" }, profileName)),
          h(
            "div",
            { class: "project-card__submeta" },
            h("span", null, formatDate(isEdit && project?.created_at ? project.created_at : new Date().toISOString())),
            h("span", { class: "dot-sep", "aria-hidden": "true" }),
            h("span", null, `Tim ${1 + state.team_members.length}`),
          ),
        ),
      ),
    );
    previewSlot.append(card);
  }

  function refreshChecklist() {
    clear(checklistList);
    checklistState().forEach((item, index) => {
      checklistList.append(
        h(
          "li",
          { class: `checklist__item ${item.done ? "is-done" : ""}` },
          h("span", { class: "checklist__icon", html: icon(item.done ? "check" : "circle", 16) }),
          h("span", null, item.label),
          h("span", { class: "visually-hidden" }, item.done ? " — lengkap" : " — belum lengkap"),
        ),
      );
      if (index === checklistState().length - 1) return;
    });
  }

  function refreshAll() {
    refreshPreview();
    refreshChecklist();
  }

  // -------------------------------------------------------------------------
  // Assemble sections
  // -------------------------------------------------------------------------
  const section01 = h(
    "section",
    { class: "card form-card", "aria-labelledby": "form-section-1" },
    h("div", { class: "form-card__head" }, h("span", { class: "step-badge" }, "01"), h("h2", { id: "form-section-1" }, "Informasi Dasar")),
    h(
      "div",
      { class: "form-card__body" },
      h(
        "div",
        { class: "field" },
        h("label", { class: "field__label", for: "project-title" }, "Judul Proyek ", h("span", { class: "field__req", "aria-hidden": "true" }, "*")),
        titleInput,
        titleError,
      ),
      h(
        "div",
        { class: "field" },
        h("label", { class: "field__label", for: "project-description" }, "Deskripsi Singkat (Bio) ", h("span", { class: "field__req", "aria-hidden": "true" }, "*")),
        descInput,
        h("p", { class: "field__hint" }, "Tips: tambahkan blok “Fitur Utama:” diikuti baris “- poin” untuk menampilkan daftar fitur di halaman detail."),
        descError,
      ),
      h("div", { class: "form-grid form-grid--category" }, categoryControl.group, statusControl.group),
    ),
  );

  const section02 = h(
    "section",
    { class: "card form-card", "aria-labelledby": "form-section-2" },
    h("div", { class: "form-card__head" }, h("span", { class: "step-badge" }, "02"), h("h2", { id: "form-section-2" }, "Media & Thumbnail")),
    h(
      "div",
      { class: "form-card__body" },
      h(
        "div",
        { class: "field" },
        h("div", { class: "field__label-row" }, h("span", { class: "field__label" }, "Thumbnail Utama ", h("span", { class: "field__req", "aria-hidden": "true" }, "*")), sourceToggle),
        thumbFileInput,
        thumbArea,
        thumbError,
      ),
      h(
        "div",
        { class: "field" },
        h(
          "div",
          { class: "field__label-row" },
          h("span", { class: "field__label" }, `Galeri Screenshot (opsional · maks ${MAX_SCREENSHOTS} gambar)`),
          addDriveShotBtn,
        ),
        shotFileInput,
        shotsGrid,
        shotError,
      ),
      h(
        "div",
        { class: "field" },
        h("span", { class: "field__label" }, "Video Showcase (opsional)"),
        videoFileInput,
        h(
          "div",
          { class: "video-box" },
          videoUploadArea,
          h(
            "div",
            { class: "video-url-row" },
            h("span", { class: "video-url-row__label" }, "atau URL"),
            videoUrlInput,
          ),
        ),
        videoUrlHint,
        videoError,
      ),
    ),
  );

  const section03 = h(
    "section",
    { class: "card form-card", "aria-labelledby": "form-section-3" },
    h("div", { class: "form-card__head" }, h("span", { class: "step-badge" }, "03"), h("h2", { id: "form-section-3" }, "Tautan, Teknologi & Tim")),
    h(
      "div",
      { class: "form-card__body" },
      h("div", { class: "form-grid form-grid--2" }, github.field, demo.field),
      h(
        "div",
        { class: "field" },
        h("span", { class: "field__label" }, "Tech Stack"),
        techEditor,
      ),
      h(
        "div",
        { class: "field" },
        h("span", { class: "field__label" }, "Anggota Tim"),
        teamEditor,
        h("p", { class: "field__hint" }, "Tulis nama anggota tim sebagai teks. Kamu otomatis tercatat sebagai ketua pengirim."),
      ),
    ),
  );

  let modeNotice = null;
  if (isEdit) {
    if (project.review_status === "rejected") {
      modeNotice = h("div", { class: "notice notice--warning" }, h("span", { class: "notice__icon", html: icon("alert", 18) }), h("div", { class: "notice__body" }, h("strong", { class: "notice__title" }, "Proyek ini sebelumnya ditolak"), h("p", { class: "notice__text" }, "Menyimpan perubahan akan mengajukan ulang proyekmu. Status kembali menjadi Pending dan alasan penolakan akan dihapus.")));
    } else if (project.review_status === "approved") {
      modeNotice = h("div", { class: "notice notice--success" }, h("span", { class: "notice__icon", html: icon("check", 18) }), h("div", { class: "notice__body" }, h("strong", { class: "notice__title" }, "Proyek sudah tayang di katalog publik"), h("p", { class: "notice__text" }, "Perubahan yang kamu simpan akan langsung tampil tanpa peninjauan ulang.")));
    } else {
      modeNotice = h("div", { class: "notice notice--info" }, h("span", { class: "notice__icon", html: icon("info", 18) }), h("div", { class: "notice__body" }, h("strong", { class: "notice__title" }, "Proyek sedang menunggu tinjauan"), h("p", { class: "notice__text" }, "Perubahan yang kamu simpan akan memperbarui pengajuan yang sedang berada di antrean admin.")));
    }
  }

  const cancelBtn = h("button", { type: "button", class: "btn btn-soft btn-lg" }, "Batal");
  const submitBtn = h("button", { type: "submit", class: "btn btn-gold btn-lg" }, isEdit ? "Simpan Perubahan " : "Kirim untuk Ditinjau ", h("span", { html: icon("arrowRight", 16) }));

  const mainForm = h(
    "form",
    { class: "form-layout__main", id: "project-form", novalidate: true },
    formAlert,
    section01,
    section02,
    section03,
    modeNotice,
    h("div", { class: "form-footer-actions" }, cancelBtn, submitBtn),
  );

  const previewCard = h(
    "div",
    { class: "card preview-panel" },
    h("span", { class: "preview-panel__label" }, "Pratinjau Kartu Live"),
    previewSlot,
  );

  const checklistCard = h(
    "div",
    { class: "card checklist-card" },
    h("span", { class: "checklist-card__badge" }, "Sebelum Dikirim"),
    h("h3", { class: "checklist-card__title" }, "Checklist Kelengkapan"),
    checklistList,
  );

  // -------------------------------------------------------------------------
  // Events: inputs
  // -------------------------------------------------------------------------
  titleInput.addEventListener("input", () => {
    state.title = titleInput.value;
    showError(titleError, "");
    refreshAll();
  });
  descInput.addEventListener("input", () => {
    state.description = descInput.value;
    showError(descError, "");
    refreshAll();
  });

  cancelBtn.addEventListener("click", () => {
    // Best-effort cleanup of files uploaded during this unsaved session.
    Array.from(state.newUploads).forEach((ref) => {
      if (ref === state.thumbPath) return;
      if (state.screenshots.some((item) => item.ref === ref)) return;
      if (ref === state.videoPath) return;
      store.removeStorageObject(ref.endsWith(".mp4") || ref.endsWith(".webm") ? "video" : "image", ref);
    });
    ctx.navigate("/dashboard");
  });

  function validateBeforeSubmit() {
    setFormAlert("");
    [titleError, descError, thumbError, shotError, videoError, githubError, demoError].forEach((el) => showError(el, ""));
    let firstInvalid = null;
    const fail = (el, message, input) => {
      showError(el, message);
      if (!firstInvalid) firstInvalid = input || el;
    };
    if (!state.title.trim()) fail(titleError, "Judul proyek wajib diisi.", titleInput);
    else if (state.title.trim().length > 120) fail(titleError, "Judul proyek maksimal 120 karakter.", titleInput);
    if (!state.description.trim()) fail(descError, "Deskripsi proyek wajib diisi.", descInput);
    else if (state.description.trim().length > 5000) fail(descError, "Deskripsi proyek maksimal 5000 karakter.", descInput);

    const thumbOk = state.thumbSource === "upload" ? Boolean(state.thumbPath && state.thumbPath !== "uploading") : Boolean(state.thumbDriveRaw.trim() && parseDriveLink(state.thumbDriveRaw)?.kind === "file");
    if (!thumbOk) {
      fail(
        thumbError,
        state.thumbSource === "upload" ? "Thumbnail utama wajib diunggah (JPG/PNG/WebP, maks 5 MB)." : "Masukkan link file Google Drive yang valid untuk thumbnail.",
        state.thumbSource === "upload" ? thumbFileInput : null,
      );
    }

    if (state.pendingUploads > 0) {
      setFormAlert("Tunggu hingga semua unggahan selesai sebelum mengirim proyek.");
      return false;
    }

    const githubUrl = normalizeUrl(state.github_url);
    if (githubUrl && !isHttpUrl(githubUrl)) fail(githubError, "Masukkan URL GitHub yang valid (https://...).", github.input);
    const demoUrl = normalizeUrl(state.demo_url);
    if (demoUrl && !isHttpUrl(demoUrl)) fail(demoError, "Masukkan URL demo yang valid (https://...).", demo.input);

    const videoInfo = videoUrlInfo(state.videoUrl);
    if (state.videoUrl.trim() && videoInfo.kind === "invalid") fail(videoError, videoInfo.message, videoUrlInput);

    if (firstInvalid) {
      setFormAlert("Periksa kembali isian yang ditandai sebelum mengirim proyek.");
      firstInvalid.scrollIntoView({ behavior: "smooth", block: "center" });
      if (typeof firstInvalid.focus === "function") setTimeout(() => firstInvalid.focus({ preventScroll: true }), 250);
      return false;
    }
    return {
      githubUrl: githubUrl || null,
      demoUrl: demoUrl || null,
      videoInfo,
    };
  }

  mainForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const validated = validateBeforeSubmit();
    if (!validated) return;
    const { githubUrl, demoUrl, videoInfo } = validated;

    const payload = {
      title: state.title.trim(),
      description: state.description.trim(),
      category: state.category,
      project_status: state.project_status,
      tech_tags: [...state.tech_tags],
      team_members: [...state.team_members],
      github_url: githubUrl,
      demo_url: demoUrl,
      youtube_url: videoInfo.kind === "youtube" ? state.videoUrl.trim() : null,
      drive_video_url: videoInfo.kind === "drive" ? normalizeDriveLink(state.videoUrl) : null,
      video_path: state.videoPath || null,
      thumbnail_path: state.thumbSource === "upload" ? state.thumbPath : null,
      drive_thumbnail_url: state.thumbSource === "drive" ? normalizeDriveLink(state.thumbDriveRaw) : null,
      screenshot_paths: state.screenshots.filter((item) => item.kind === "upload").map((item) => item.ref),
      drive_screenshot_urls: state.screenshots.filter((item) => item.kind === "drive").map((item) => item.ref),
    };

    setButtonLoading(submitBtn, true, isEdit ? "Menyimpan perubahan…" : "Mengirim proyek…");
    try {
      if (isEdit) {
        const resubmit = project.review_status === "rejected";
        await store.updateProject(project.id, payload, ctx.session, { resubmit });
        await Promise.all(state.removedImages.map((ref) => store.removeStorageObject("image", ref)));
        await Promise.all(state.removedVideos.map((ref) => store.removeStorageObject("video", ref)));
        toast(
          resubmit
            ? "Proyek berhasil diajukan ulang dan kembali menunggu tinjauan admin."
            : project.review_status === "approved"
              ? "Perubahan disimpan dan langsung tayang di katalog publik."
              : "Perubahan pengajuan berhasil disimpan.",
          "success",
        );
      } else {
        await store.createProject(payload, ctx.session);
        toast("Proyek berhasil dikirim dan sedang menunggu tinjauan admin.", "success");
      }
      ctx.navigate("/dashboard", { replace: true });
    } catch (error) {
      setFormAlert(humanizeError(error, "Gagal menyimpan proyek. Coba lagi."));
      setButtonLoading(submitBtn, false);
      mainForm.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });

  // Initial renders
  syncSourceToggle();
  renderThumbArea();
  renderShots();
  renderVideoUploadArea();
  updateVideoHint();
  renderTechEditor();
  renderTeamEditor();
  refreshAll();

  const hero = h(
    "section",
    { class: "page-hero" },
    h(
      "div",
      { class: "container hero-inner" },
      h(
        "div",
        { class: "hero-copy" },
        h(
          "nav",
          { class: "breadcrumb", "aria-label": "Breadcrumb" },
          h("a", { href: "/dashboard" }, "Proyek Saya"),
          h("span", { class: "breadcrumb__sep" }, "/"),
          h("span", null, isEdit ? "Edit Proyek" : "Kirim Proyek Baru"),
        ),
        h("h1", { class: "hero-title" }, isEdit ? "Edit Proyek" : "Kirim Proyek Baru"),
        h(
          "p",
          { class: "hero-subtitle" },
          isEdit
            ? "Perbarui informasi proyek, media tampilan, dan tautan pendukung. Simpan perubahan untuk memperbarui pengajuan."
            : "Lengkapi informasi proyek, unggah media tampilan, dan tambahkan tautan pendukung sebelum dikirim.",
        ),
      ),
      motif(),
    ),
  );

  return h(
    "div",
    { class: "page page--form" },
    hero,
    h(
      "div",
      { class: "container page-content" },
      h(
        "div",
        { class: "form-layout" },
        mainForm,
        h(
          "aside",
          { class: "form-aside" },
          previewCard,
          h("p", { class: "form-aside__note" }, "Pratinjau kartu diperbarui otomatis sesuai data yang kamu isi."),
          checklistCard,
        ),
      ),
    ),
  );
}
