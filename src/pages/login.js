import { h, clear } from "../lib/dom";
import { icon } from "../lib/icons";
import { isAdmin, isProfileComplete, store, humanizeError } from "../lib/store";
import { motif, setButtonLoading, loadingState } from "../ui/components";
import { toast } from "../ui/toast";
import { promptDialog } from "../ui/modal";

function safeNext(value) {
  if (!value || typeof value !== "string") return "";
  if (!value.startsWith("/") || value.startsWith("//")) return "";
  if (value.startsWith("/login")) return "";
  return value;
}

const AUTH_ART = `
<svg class="auth-visual__art" viewBox="0 0 440 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <linearGradient id="chipFill" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#38BDF8"/><stop offset="1" stop-color="#0F4C81"/></linearGradient>
    <radialGradient id="chipGlow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#38BDF8" stop-opacity="0.28"/><stop offset="1" stop-color="#38BDF8" stop-opacity="0"/></radialGradient>
  </defs>
  <path d="M-20 77 H185 L205 218 H250 L262 150 H310" fill="none" stroke="#38BDF8" stroke-opacity="0.38" stroke-width="2"/>
  <path d="M-10 90 H60 L90 150 H150" fill="none" stroke="#38BDF8" stroke-opacity="0.30" stroke-width="2"/>
  <path d="M314 151 H335 L360 95 H470" fill="none" stroke="#F59E0B" stroke-opacity="0.55" stroke-width="2"/>
  <circle cx="100" cy="81" r="5" fill="#38BDF8"/>
  <circle cx="333" cy="98" r="5" fill="#F59E0B"/>
  <path d="M-30 300 H70 L106 458 H286 L318 352 H470" fill="none" stroke="#38BDF8" stroke-opacity="0.28" stroke-width="2"/>
  <circle cx="105" cy="396" r="5" fill="#38BDF8"/>
  <circle cx="312" cy="395" r="5" fill="#38BDF8"/>
  <path d="M80 540 H160 L192 494 H260" fill="none" stroke="#F59E0B" stroke-opacity="0.28" stroke-width="2"/>
  <circle cx="242" cy="494" r="4" fill="#F59E0B"/>
  <circle cx="220" cy="116" r="78" fill="url(#chipGlow)"/>
  <g transform="translate(220 116)">
    <g fill="#F59E0B">
      <rect x="-28" y="-52" width="7" height="14" rx="2"/><rect x="-9" y="-52" width="7" height="14" rx="2"/><rect x="10" y="-52" width="7" height="14" rx="2"/>
      <rect x="-28" y="38" width="7" height="14" rx="2"/><rect x="-9" y="38" width="7" height="14" rx="2"/><rect x="10" y="38" width="7" height="14" rx="2"/>
      <rect x="-52" y="-24" width="14" height="7" rx="2"/><rect x="-52" y="-5" width="14" height="7" rx="2"/><rect x="-52" y="14" width="14" height="7" rx="2"/>
      <rect x="38" y="-24" width="14" height="7" rx="2"/><rect x="38" y="-5" width="14" height="7" rx="2"/><rect x="38" y="14" width="14" height="7" rx="2"/>
    </g>
    <rect x="-38" y="-38" width="76" height="76" rx="14" fill="url(#chipFill)" stroke="#7DD3FC" stroke-width="2"/>
    <rect x="-31" y="-31" width="62" height="62" rx="10" fill="none" stroke="#0B2545" stroke-opacity="0.45" stroke-width="1.5"/>
    <text x="0" y="-2" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="16" fill="#FFFFFF" letter-spacing="1">CSSE</text>
    <text x="0" y="14" text-anchor="middle" font-family="Courier New, monospace" font-weight="700" font-size="9" fill="#FDE68A" letter-spacing="2">BINUS</text>
  </g>
</svg>`;

function iconField({ id, type = "text", placeholder = "", iconName = "user", autocomplete = "", label, required = false, inputmode = null }) {
  const input = h("input", {
    class: "input input--icon",
    id,
    name: id,
    type,
    placeholder,
    autocomplete,
    inputmode,
    required: required ? true : null,
  });
  const wrap = h("div", { class: "input-wrap" }, h("span", { class: "input-wrap__icon", html: icon(iconName, 18) }), input);
  let toggle = null;
  if (type === "password") {
    wrap.classList.add("has-action");
    toggle = h("button", {
      type: "button",
      class: "input-wrap__action",
      "aria-label": "Tampilkan kata sandi",
      html: icon("eye", 18),
    });
    toggle.addEventListener("click", () => {
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      toggle.innerHTML = icon(show ? "eyeOff" : "eye", 18);
      toggle.setAttribute("aria-label", show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi");
    });
    wrap.append(toggle);
  }
  const field = h(
    "div",
    { class: "field" },
    label ? h("label", { class: "field__label", for: id }, label) : null,
    wrap,
  );
  return { field, input, wrap };
}

function formAlert() {
  return h("div", { class: "form-alert", role: "alert", hidden: true });
}

function setAlert(el, message, tone = "error") {
  if (!message) {
    el.hidden = true;
    el.textContent = "";
    return;
  }
  el.hidden = false;
  el.className = `form-alert form-alert--${tone}`;
  el.textContent = message;
}

export function renderLogin(ctx) {
  const next = safeNext(ctx.route.query.get("next"));
  const recovery = Boolean(ctx.recoveryMode || ctx.route.query.get("recovery") === "1");

  if (ctx.session && !recovery) {
    const dest = isAdmin(ctx.session) ? "/admin" : next || (isProfileComplete(ctx.session) ? "/" : "/profile");
    if (dest.startsWith("/profile") && next && !isAdmin(ctx.session)) {
      window.setTimeout(() => ctx.navigate(`/profile?next=${encodeURIComponent(next)}`, { replace: true }));
    } else {
      window.setTimeout(() => ctx.navigate(dest, { replace: true }));
    }
    return h("div", { class: "page page--login" }, loadingState("Mengarahkan…"));
  }

  const formArea = h("div", { class: "auth-form-area" });
  let activeTab = ctx.route.query.get("tab") === "signup" ? "signup" : "login";
  let pendingNotice = "";
  let pendingNoticeTone = "success";
  // OAuth / PKCE errors come back in the URL hash (or query). Surface them on
  // the login form instead of failing silently, then clean the address bar.
  try {
    const rawHash = window.location.hash.startsWith("#") ? window.location.hash.slice(1) : "";
    const callbackParams = new URLSearchParams(rawHash || window.location.search);
    const callbackError = callbackParams.get("error_description") || callbackParams.get("error");
    if (callbackError) {
      pendingNotice = /unsupported provider|not enabled/i.test(callbackError)
        ? "Masuk dengan Google belum diaktifkan di server. Gunakan email dan kata sandi terlebih dahulu."
        : callbackError.replace(/_/g, " ");
      pendingNoticeTone = "error";
      window.history.replaceState({}, "", `${window.location.pathname}${window.location.search}`);
    }
  } catch {
    // ignore malformed callback URLs
  }

  const tabs = h(
    "div",
    { class: "auth-tabs", role: "tablist", "aria-label": "Pilih masuk atau daftar" },
    h("button", { type: "button", role: "tab", class: "auth-tab", id: "tab-login", "aria-controls": "auth-panel", onClick: () => switchTab("login") }, "Masuk"),
    h("button", { type: "button", role: "tab", class: "auth-tab", id: "tab-signup", "aria-controls": "auth-panel", onClick: () => switchTab("signup") }, "Daftar Akun"),
  );

  function updateTabs() {
    const loginTab = tabs.querySelector("#tab-login");
    const signupTab = tabs.querySelector("#tab-signup");
    const isLogin = activeTab === "login";
    loginTab.classList.toggle("is-active", isLogin);
    signupTab.classList.toggle("is-active", !isLogin);
    loginTab.setAttribute("aria-selected", String(isLogin));
    signupTab.setAttribute("aria-selected", String(!isLogin));
  }

  function finishLogin(session) {
    ctx.applySession(session);
    if (isAdmin(session)) {
      ctx.navigate(next || "/admin", { replace: true });
    } else if (!isProfileComplete(session)) {
      ctx.navigate(`/profile${next ? `?next=${encodeURIComponent(next)}` : ""}`, { replace: true });
    } else {
      ctx.navigate(next || "/", { replace: true });
    }
  }

  function renderLoginForm(prefillEmail = "", notice = "", noticeTone = "success") {
    const alert = formAlert();
    if (notice) setAlert(alert, notice, noticeTone);
    const email = iconField({ id: "login-email", type: "email", placeholder: "nama@student.binus.ac.id", iconName: "mail", autocomplete: "email", label: "Email Kampus / Pribadi" });
    const pass = iconField({ id: "login-password", type: "password", placeholder: "Masukkan kata sandi", iconName: "lock", autocomplete: "current-password", label: "Kata Sandi" });
    email.input.value = prefillEmail;
    const remember = h("input", { type: "checkbox", id: "remember-me", checked: true });
    const forgot = h("button", { type: "button", class: "link-btn" }, "Lupa kata sandi?");
    const submit = h("button", { type: "submit", class: "btn btn-gold btn-block btn-lg" }, "Masuk ke Showcase ", h("span", { html: icon("arrowRight", 16) }));

    const form = h(
      "form",
      { class: "auth-form", novalidate: true },
      alert,
      email.field,
      pass.field,
      h("div", { class: "auth-row" }, h("label", { class: "checkbox", for: "remember-me" }, remember, h("span", null, "Ingat saya")), forgot),
      submit,
    );

    forgot.addEventListener("click", async () => {
      let target = email.input.value.trim();
      if (!target) {
        target = await promptDialog({
          title: "Reset kata sandi",
          message: "Masukkan email akunmu. Kami akan mengirim tautan untuk mengatur ulang kata sandi.",
          label: "Email",
          placeholder: "nama@student.binus.ac.id",
          confirmLabel: "Kirim Tautan",
          inputMode: "email",
          validate: (value) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? "" : "Format email tidak valid."),
        });
        if (!target) return;
      }
      try {
        await store.requestPasswordReset(target);
        setAlert(alert, "Jika email terdaftar, tautan reset kata sandi sudah dikirim. Cek inbox kamu.", "success");
      } catch (error) {
        setAlert(alert, humanizeError(error, "Gagal mengirim tautan reset."));
      }
    });

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      setAlert(alert, "");
      const emailValue = email.input.value.trim();
      const passwordValue = pass.input.value;
      if (!emailValue || !passwordValue) {
        setAlert(alert, "Email dan kata sandi wajib diisi.");
        return;
      }
      setButtonLoading(submit, true, "Memeriksa akun…");
      try {
        const session = await store.signIn(emailValue, passwordValue, { remember: remember.checked });
        if (!session) throw new Error("Sesi tidak dapat dibuat.");
        toast(`Selamat datang kembali, ${session.profile?.display_name || session.user.email}.`, "success");
        finishLogin(session);
      } catch (error) {
        setAlert(alert, humanizeError(error, "Gagal masuk. Coba lagi."));
        setButtonLoading(submit, false);
      }
    });

    const googleBtn = h(
      "button",
      { type: "button", class: "btn btn-outline btn-block btn-lg google-btn" },
      h("span", { class: "google-btn__icon", html: icon("google", 18) }),
      "Masuk dengan Google",
    );
    googleBtn.addEventListener("click", async () => {
      setAlert(alert, "");
      try {
        if (!(await store.isGoogleEnabled())) {
          setAlert(alert, "Masuk dengan Google belum diaktifkan di server. Gunakan email dan kata sandi terlebih dahulu.");
          return;
        }
        await store.signInWithGoogle({ remember: remember.checked });
      } catch (error) {
        setAlert(alert, humanizeError(error, "Gagal memulai login Google."));
      }
    });

    return h(
      "div",
      { id: "auth-panel", role: "tabpanel", "aria-labelledby": "tab-login" },
      h("div", { class: "auth-heading" }, h("h2", null, "Selamat datang kembali"), h("p", null, "Masuk untuk mengirim proyek atau memantau status tinjauan.")),
      form,
      h("div", { class: "auth-divider" }, h("span", null, "atau")),
      googleBtn,
    );
  }

  function renderSignupForm() {
    const alert = formAlert();
    const name = iconField({ id: "signup-name", type: "text", placeholder: "Nama lengkap (opsional)", iconName: "user", autocomplete: "name", label: "Nama Lengkap" });
    const email = iconField({ id: "signup-email", type: "email", placeholder: "nama@student.binus.ac.id", iconName: "mail", autocomplete: "email", label: "Email Kampus / Pribadi" });
    const pass = iconField({ id: "signup-password", type: "password", placeholder: "Minimal 6 karakter", iconName: "lock", autocomplete: "new-password", label: "Kata Sandi" });
    const confirm = iconField({ id: "signup-confirm", type: "password", placeholder: "Ulangi kata sandi", iconName: "lock", autocomplete: "new-password", label: "Konfirmasi Kata Sandi" });
    const submit = h("button", { type: "submit", class: "btn btn-gold btn-block btn-lg" }, "Buat Akun ", h("span", { html: icon("arrowRight", 16) }));
    const form = h("form", { class: "auth-form", novalidate: true }, alert, name.field, email.field, pass.field, confirm.field, submit);

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      setAlert(alert, "");
      const emailValue = email.input.value.trim();
      const passwordValue = pass.input.value;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)) {
        setAlert(alert, "Masukkan alamat email yang valid.");
        email.input.focus();
        return;
      }
      if (passwordValue.length < 6) {
        setAlert(alert, "Kata sandi minimal 6 karakter.");
        pass.input.focus();
        return;
      }
      if (passwordValue !== confirm.input.value) {
        setAlert(alert, "Konfirmasi kata sandi belum sama.");
        confirm.input.focus();
        return;
      }
      setButtonLoading(submit, true, "Membuat akun…");
      try {
        const result = await store.signUp({
          email: emailValue,
          password: passwordValue,
          displayName: name.input.value.trim(),
        });
        if (result.needsConfirmation) {
          activeTab = "login";
          updateTabs();
          renderCurrent(emailValue, "Akun berhasil dibuat. Cek email kamu untuk konfirmasi, lalu masuk.");
          toast("Akun dibuat. Cek inbox email untuk konfirmasi.", "success");
          return;
        }
        toast("Akun berhasil dibuat. Lengkapi profil mahasiswamu.", "success");
        if (result.session) ctx.applySession(result.session);
        ctx.navigate(`/profile${next ? `?next=${encodeURIComponent(next)}` : ""}`, { replace: true });
      } catch (error) {
        setAlert(alert, humanizeError(error, "Gagal membuat akun."));
        setButtonLoading(submit, false);
      }
    });

    const googleBtn = h(
      "button",
      { type: "button", class: "btn btn-outline btn-block btn-lg google-btn" },
      h("span", { class: "google-btn__icon", html: icon("google", 18) }),
      "Daftar dengan Google",
    );
    googleBtn.addEventListener("click", async () => {
      setAlert(alert, "");
      try {
        if (!(await store.isGoogleEnabled())) {
          setAlert(alert, "Masuk dengan Google belum diaktifkan di server. Gunakan email dan kata sandi terlebih dahulu.");
          return;
        }
        await store.signInWithGoogle();
      } catch (error) {
        setAlert(alert, humanizeError(error, "Gagal memulai login Google."));
      }
    });

    return h(
      "div",
      { id: "auth-panel", role: "tabpanel", "aria-labelledby": "tab-signup" },
      h("div", { class: "auth-heading" }, h("h2", null, "Buat akun mahasiswa"), h("p", null, "Daftar sekali, lalu lengkapi profil singkat sebelum mengirim proyek pertama.")),
      form,
      h("div", { class: "auth-divider" }, h("span", null, "atau")),
      googleBtn,
    );
  }

  function renderRecoveryForm() {
    const alert = formAlert();
    const pass = iconField({ id: "recovery-password", type: "password", placeholder: "Kata sandi baru (min. 6 karakter)", iconName: "lock", autocomplete: "new-password", label: "Kata Sandi Baru" });
    const confirm = iconField({ id: "recovery-confirm", type: "password", placeholder: "Ulangi kata sandi baru", iconName: "lock", autocomplete: "new-password", label: "Konfirmasi Kata Sandi Baru" });
    const submit = h("button", { type: "submit", class: "btn btn-gold btn-block btn-lg" }, "Simpan Kata Sandi Baru ", h("span", { html: icon("arrowRight", 16) }));
    const back = h("button", { type: "button", class: "link-btn" }, "Kembali ke halaman masuk");
    const form = h("form", { class: "auth-form", novalidate: true }, alert, pass.field, confirm.field, submit);
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      setAlert(alert, "");
      if (pass.input.value.length < 6) {
        setAlert(alert, "Kata sandi baru minimal 6 karakter.");
        pass.input.focus();
        return;
      }
      if (pass.input.value !== confirm.input.value) {
        setAlert(alert, "Konfirmasi kata sandi belum sama.");
        confirm.input.focus();
        return;
      }
      setButtonLoading(submit, true, "Menyimpan…");
      try {
        await store.updatePassword(pass.input.value);
        ctx.setRecoveryMode(false);
        const session = await store.getSession();
        ctx.applySession(session);
        toast("Kata sandi berhasil diperbarui.", "success");
        ctx.navigate(session ? (isAdmin(session) ? "/admin" : "/") : "/login", { replace: true });
      } catch (error) {
        setAlert(alert, humanizeError(error, "Gagal memperbarui kata sandi."));
        setButtonLoading(submit, false);
      }
    });
    back.addEventListener("click", () => {
      ctx.setRecoveryMode(false);
      ctx.navigate(ctx.session ? "/" : "/login", { replace: true });
    });
    return h(
      "div",
      { id: "auth-panel", role: "tabpanel" },
      h("div", { class: "auth-heading" }, h("h2", null, "Atur ulang kata sandi"), h("p", null, "Masukkan kata sandi baru untuk akunmu.")),
      form,
      h("div", { class: "auth-divider" }, h("span", null, "atau")),
      back,
    );
  }

  function renderCurrent(prefillEmail = "", notice = "", noticeTone = "success") {
    const finalNotice = notice || pendingNotice;
    const finalTone = notice ? noticeTone : pendingNoticeTone;
    pendingNotice = "";
    pendingNoticeTone = "success";
    clear(formArea);
    if (recovery) formArea.append(renderRecoveryForm());
    else if (activeTab === "signup") formArea.append(renderSignupForm());
    else formArea.append(renderLoginForm(prefillEmail, finalNotice, finalTone));
  }

  function switchTab(tab) {
    activeTab = tab;
    updateTabs();
    renderCurrent();
  }

  updateTabs();
  renderCurrent();

  const demoHint =
    store.mode === "demo"
      ? h(
          "div",
          { class: "demo-hint" },
          h("strong", null, "Mode Demo Lokal"),
          h("span", null, "Gunakan student@binus.ac.id atau admin@binus.ac.id dengan kata sandi 123456."),
        )
      : null;

  return h(
    "div",
    { class: "page page--login" },
    h("span", { class: "login-motif login-motif--left", "aria-hidden": "true" }, motif()),
    h("span", { class: "login-motif login-motif--right", "aria-hidden": "true" }, motif()),
    h(
      "div",
      { class: "container auth-wrap" },
      h(
        "div",
        { class: "auth-card" },
        h(
          "aside",
          { class: "auth-visual" },
          h("div", { class: "auth-visual__art-wrap", html: AUTH_ART }),
          h(
            "div",
            { class: "auth-visual__copy" },
            h("h2", null, "Satu Portal, ", h("br"), "Semua Karya CSSE."),
            h("p", null, "Unggah karya terbaikmu, pantau status peninjauan secara langsung, dan publikasikan portofoliomu di katalog CSSE."),
            h(
              "ul",
              { class: "auth-checks" },
              ["Pengiriman praktis dengan pratinjau kartu langsung", "Video showcase, galeri screenshot, & tautan proyek", "Moderasi transparan dengan log alasan revisi"].map((text) =>
                h("li", null, h("span", { class: "auth-checks__icon", html: icon("check", 14) }), text),
              ),
            ),
          ),
        ),
        h(
          "section",
          { class: "auth-panel" },
          recovery ? null : tabs,
          formArea,
          demoHint,
          h("p", { class: "auth-footnote" }, "Dengan masuk, kamu menyetujui bahwa setiap proyek ditinjau admin sebelum tayang di katalog publik."),
        ),
      ),
    ),
  );
}
