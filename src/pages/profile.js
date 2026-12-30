import { h } from "../lib/dom";
import { icon } from "../lib/icons";
import { isAdmin, isProfileComplete, store, humanizeError } from "../lib/store";
import { isHttpUrl, safeHref } from "../lib/media";
import { initials, avatarVariant } from "../lib/format";
import { badge, inputError, loadingState, motif, setButtonLoading, showError, formField } from "../ui/components";
import { toast } from "../ui/toast";

function normalizeUrl(value) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function safeNext(value) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/login")) return "";
  return value;
}

export function renderProfile(ctx) {
  const session = ctx.session;
  if (!session) {
    window.setTimeout(() => ctx.navigate("/login?next=/profile", { replace: true }));
    return h("div", { class: "page" }, loadingState("Mengarahkan ke halaman masuk…"));
  }
  if (isAdmin(session)) {
    window.setTimeout(() => ctx.navigate("/", { replace: true }));
    return h("div", { class: "page" }, loadingState("Mengarahkan…"));
  }

  const next = safeNext(ctx.route.query.get("next"));
  const firstTime = !isProfileComplete(session);
  const profile = session.profile || {};
  const stepperStep3Done = !firstTime;

  const nameInput = h("input", { class: "input", id: "profile-name", type: "text", autocomplete: "name", placeholder: "Nama lengkap", maxlength: "80", required: true });
  nameInput.value = profile.display_name || "";
  const nimInput = h("input", { class: "input", id: "profile-nim", type: "text", inputmode: "numeric", autocomplete: "off", placeholder: "Contoh: 2702358874", maxlength: "30", required: true });
  nimInput.value = profile.nim || "";

  const angkatanSelect = h(
    "select",
    { class: "select", id: "profile-angkatan" },
    h("option", { value: "" }, "Belum diisi"),
    Array.from({ length: 7 }, (_, i) => 2026 - i).map((year) =>
      h("option", { value: String(year) }, `${year} (Binusian '${String(year + 4).slice(-2)})`),
    ),
  );
  angkatanSelect.value = profile.angkatan || "";

  const programInput = h("input", { class: "input input--readonly", id: "profile-program", type: "text", readonly: true, "aria-label": "Program Studi", value: "Computer Science & SE" });
  const campusInput = h("input", { class: "input input--readonly", id: "profile-campus", type: "text", readonly: true, "aria-label": "Kampus", value: "Anggrek · Jakarta Barat" });

  const githubInput = h("input", { class: "input input--icon", id: "profile-github", type: "url", autocomplete: "url", placeholder: "github.com/username", maxlength: "2000" });
  githubInput.value = profile.github_url || "";
  const linkedinInput = h("input", { class: "input input--icon", id: "profile-linkedin", type: "url", autocomplete: "url", placeholder: "linkedin.com/in/username", maxlength: "2000" });
  linkedinInput.value = profile.linkedin_url || "";

  const nameError = inputError("profile-name-error");
  const nimError = inputError("profile-nim-error");
  const githubError = inputError("profile-github-error");
  const linkedinError = inputError("profile-linkedin-error");
  const formAlert = h("div", { class: "form-alert", role: "alert", hidden: true });

  // Live preview nodes
  const previewAvatar = h("span", { class: `avatar avatar--xl avatar--v${avatarVariant(nameInput.value)}` }, initials(nameInput.value || "Mahasiswa"));
  const previewName = h("h3", { class: "sender-card__name" }, nameInput.value || "Nama Mahasiswa");
  const previewMeta = h("p", { class: "sender-card__meta" });
  const previewBadge = h("div", { class: "sender-card__badge" });
  const previewLink = h("a", { class: "sender-card__link", target: "_blank", rel: "noopener noreferrer" });

  function refreshPreview() {
    const name = nameInput.value.trim();
    previewAvatar.textContent = initials(name || "Mahasiswa");
    previewAvatar.className = `avatar avatar--xl avatar--v${avatarVariant(name || "Mahasiswa")}`;
    previewName.textContent = name || "Nama Mahasiswa";
    const nim = nimInput.value.trim();
    const angkatan = angkatanSelect.value;
    const parts = [];
    if (nim) parts.push(`NIM ${nim}`);
    if (angkatan) parts.push(`Angkatan ${angkatan}`);
    previewMeta.textContent = parts.length ? parts.join(" · ") : "NIM belum diisi";
    previewBadge.replaceChildren(name && nim ? badge("TERVERIFIKASI", "green") : badge("DRAFT PROFIL", "amber"));
    const raw = normalizeUrl(githubInput.value);
    const href = safeHref(raw);
    const label = raw ? raw.replace(/^https?:\/\//i, "").replace(/\/$/, "") : "";
    previewLink.textContent = label || "github.com/username";
    if (href) {
      previewLink.href = href;
      previewLink.classList.remove("is-empty");
      previewLink.removeAttribute("aria-disabled");
    } else {
      previewLink.removeAttribute("href");
      previewLink.classList.add("is-empty");
      previewLink.setAttribute("aria-disabled", "true");
    }
  }

  [nameInput, nimInput, angkatanSelect, githubInput].forEach((control) => {
    control.addEventListener("input", refreshPreview);
    control.addEventListener("change", refreshPreview);
  });
  refreshPreview();

  const cancelBtn = h("button", { type: "button", class: "btn btn-soft" }, "Batal");
  const saveBtn = h("button", { type: "submit", class: "btn btn-gold btn-lg" }, firstTime ? "Simpan & Lanjutkan " : "Simpan Perubahan ", h("span", { html: icon("arrowRight", 16) }));

  const form = h(
    "form",
    { class: "card profile-form", novalidate: true },
    h("div", { class: "card-heading" }, h("span", { class: "card-heading__bar", "aria-hidden": "true" }), h("h2", null, "Data Diri & Portofolio")),
    formAlert,
    formField({ id: "profile-name", label: "Nama Lengkap", required: true, errorEl: nameError, control: nameInput }),
    h(
      "div",
      { class: "form-grid form-grid--2" },
      formField({ id: "profile-nim", label: "NIM", required: true, errorEl: nimError, control: nimInput }),
      formField({ id: "profile-angkatan", label: "Angkatan (opsional)", control: angkatanSelect }),
    ),
    h(
      "div",
      { class: "field" },
      h("span", { class: "field__label" }, "Program Studi & Kampus"),
      h("div", { class: "form-grid form-grid--2" }, programInput, campusInput),
    ),
    h(
      "div",
      { class: "form-grid form-grid--2" },
      formField({
        id: "profile-github",
        label: "GitHub URL (opsional)",
        errorEl: githubError,
        control: h("div", { class: "input-wrap" }, h("span", { class: "input-wrap__icon", html: icon("github", 17) }), githubInput),
      }),
      formField({
        id: "profile-linkedin",
        label: "LinkedIn URL (opsional)",
        errorEl: linkedinError,
        control: h("div", { class: "input-wrap" }, h("span", { class: "input-wrap__icon", html: icon("link", 17) }), linkedinInput),
      }),
    ),
    h("div", { class: "form-actions form-actions--profile" }, cancelBtn, saveBtn),
  );

  cancelBtn.addEventListener("click", () => {
    ctx.navigate(next || (firstTime ? "/" : "/dashboard"));
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    setAlert("");
    [nameError, nimError, githubError, linkedinError].forEach((el) => showError(el, ""));
    const name = nameInput.value.trim();
    const nim = nimInput.value.trim();
    const github = normalizeUrl(githubInput.value);
    const linkedin = normalizeUrl(linkedinInput.value);
    let valid = true;
    if (!name) {
      showError(nameError, "Nama lengkap wajib diisi.");
      valid = false;
    }
    if (!nim) {
      showError(nimError, "NIM wajib diisi.");
      valid = false;
    } else if (nim.length < 5) {
      showError(nimError, "NIM terlalu pendek.");
      valid = false;
    }
    if (github && !isHttpUrl(github)) {
      showError(githubError, "Masukkan URL GitHub yang valid.");
      valid = false;
    }
    if (linkedin && !isHttpUrl(linkedin)) {
      showError(linkedinError, "Masukkan URL LinkedIn yang valid.");
      valid = false;
    }
    if (!valid) return;

    setButtonLoading(saveBtn, true, "Menyimpan profil…");
    try {
      const updated = await store.saveProfile(session.user.id, {
        display_name: name,
        nim,
        angkatan: angkatanSelect.value || null,
        github_url: github || null,
        linkedin_url: linkedin || null,
      });
      ctx.applySession({ ...session, profile: updated });
      toast("Profil mahasiswa berhasil disimpan.", "success");
      if (next) ctx.navigate(next, { replace: true });
      else if (firstTime) ctx.navigate("/submit", { replace: true });
      else ctx.navigate("/dashboard", { replace: true });
    } catch (error) {
      setAlert(humanizeError(error, "Gagal menyimpan profil."));
      setButtonLoading(saveBtn, false);
    }
  });

  function setAlert(message) {
    formAlert.hidden = !message;
    formAlert.textContent = message || "";
    formAlert.className = "form-alert form-alert--error";
  }

  const logoutBtn = h("button", { type: "button", class: "btn btn-soft-red", onClick: () => ctx.handleSignOut() }, "Keluar Akun");

  const stepper = h(
    "ol",
    { class: "stepper card", "aria-label": "Langkah penyelesaian profil" },
    h("li", { class: "stepper__step is-done" }, h("span", { class: "stepper__num", html: icon("check", 18) }), h("span", { class: "stepper__label" }, "1 · Buat Akun"), h("span", { class: "stepper__line", "aria-hidden": "true" })),
    h("li", { class: "stepper__step is-active", "aria-current": "step" }, h("span", { class: "stepper__num" }, "2"), h("span", { class: "stepper__label" }, "2 · Profil Mahasiswa"), h("span", { class: "stepper__line", "aria-hidden": "true" })),
    h("li", { class: `stepper__step ${stepperStep3Done ? "is-done" : ""}` }, h("span", { class: "stepper__num" }, stepperStep3Done ? h("span", { html: icon("check", 16) }) : "3"), h("span", { class: "stepper__label" }, "3 · Kirim Proyek Pertama")),
  );

  return h(
    "div",
    { class: "page page--profile" },
    h(
      "section",
      { class: "page-hero" },
      h(
        "div",
        { class: "container hero-row" },
        h(
          "div",
          { class: "hero-copy" },
          h("nav", { class: "breadcrumb", "aria-label": "Breadcrumb" }, h("span", null, "Akun"), h("span", { class: "breadcrumb__sep" }, "/"), h("span", null, firstTime ? "Lengkapi Profil Mahasiswa" : "Profil Mahasiswa")),
          h("h1", { class: "hero-title" }, firstTime ? "Lengkapi Profil Mahasiswa" : "Profil Mahasiswa"),
          h("p", { class: "hero-subtitle" }, "Lengkapi data akademik dan tautan portofolio yang akan tampil pada halaman proyekmu."),
        ),
        h("div", { class: "hero-actions hero-actions--profile" }, logoutBtn),
        motif(),
      ),
    ),
    h(
      "div",
      { class: "container page-content" },
      stepper,
      h(
        "div",
        { class: "profile-layout" },
        form,
        h(
          "aside",
          { class: "profile-aside" },
          h(
            "div",
            { class: "card sender-card" },
            h("div", { class: "sender-card__banner" }, h("span", { class: "sender-card__banner-label" }, "Pratinjau Kartu Pengirim (Live)")),
            h(
              "div",
              { class: "sender-card__body" },
              previewAvatar,
              previewBadge,
              previewName,
              previewMeta,
              h("p", { class: "sender-card__bio" }, "Mahasiswa Computer Science & Software Engineering, BINUS University Kampus Anggrek."),
              h("div", { class: "sender-card__divider" }),
              h("span", { class: "sender-card__label" }, "Tautan Publik"),
              previewLink,
              h("p", { class: "sender-card__hint" }, "Ditampilkan pada setiap halaman detail proyekmu."),
            ),
          ),
          h(
            "div",
            { class: "hint-box hint-box--amber" },
            h("strong", null, "Mengapa profil ini diperlukan?"),
            h("p", null, "Nama dan NIM memudahkan admin memverifikasi pengirim sebelum mempublikasikan karya ke katalog publik."),
          ),
        ),
      ),
    ),
  );
}
