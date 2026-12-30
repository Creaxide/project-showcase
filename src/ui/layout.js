import { h } from "../lib/dom";
import { icon } from "../lib/icons";
import { isAdmin } from "../lib/store";
import { avatar } from "./components";

function brandLink() {
  return h(
    "a",
    { class: "brand", href: "/", "aria-label": "Project Showcase CSSE — kembali ke beranda" },
    h("img", {
      class: "brand__logo",
      src: "/brand/binus-logo.png",
      alt: "BINUS University",
      width: "595",
      height: "355",
    }),
    h("span", { class: "brand__slash", "aria-hidden": "true" }),
    h(
      "span",
      { class: "brand__text" },
      h("strong", null, "Project Showcase"),
      h("small", null, "Computer Science & Software Engineering"),
    ),
  );
}

function themeButton(ctx) {
  const dark = ctx.theme === "dark";
  return h("button", {
    type: "button",
    class: "icon-btn theme-toggle",
    "aria-label": dark ? "Ganti ke mode terang" : "Ganti ke mode gelap",
    title: dark ? "Mode terang" : "Mode gelap",
    html: icon(dark ? "sun" : "moon", 18),
    onClick: () => ctx.toggleTheme(),
  });
}

function profileMenu(ctx, session, admin) {
  const wrap = h("div", { class: "profile-menu" });
  const name = admin ? "Admin Prodi" : session.profile?.display_name || "Mahasiswa";
  const role = admin ? "Moderator" : "Mahasiswa";
  const avatarName = admin ? "Admin Prodi" : session.profile?.display_name || "Mahasiswa";
  const pill = h(
    "button",
    {
      type: "button",
      class: "profile-pill",
      "aria-haspopup": "menu",
      "aria-expanded": "false",
      "aria-label": `Menu akun ${name}`,
    },
    avatar(avatarName, "sm", session.profile?.avatar_url || null),
    h("span", { class: "profile-pill__text" }, h("strong", null, name), h("small", null, role)),
    h("span", { class: "profile-pill__chevron", html: icon("chevronDown", 15) }),
  );
  const dropdown = h("div", { class: "profile-dropdown", role: "menu", hidden: true });
  const link = (href, label, iconName) =>
    h("a", { class: "profile-dropdown__item", href, role: "menuitem" }, h("span", { html: icon(iconName, 16) }), label);
  const divider = () => h("div", { class: "profile-dropdown__divider", role: "separator" });

  if (admin) {
    dropdown.append(
      link("/admin", "Antrean Tinjauan", "shield"),
      link("/admin/projects", "Semua Proyek & Log", "list"),
      divider(),
      h(
        "button",
        { type: "button", class: "profile-dropdown__item profile-dropdown__item--danger", role: "menuitem", onClick: () => ctx.handleSignOut() },
        h("span", { html: icon("logout", 16) }),
        "Keluar",
      ),
    );
  } else {
    dropdown.append(
      link("/profile", "Profil Saya", "user"),
      link("/dashboard", "Proyek Saya", "grid"),
      link("/submit", "Kirim Proyek Baru", "plus"),
      divider(),
      h(
        "button",
        { type: "button", class: "profile-dropdown__item profile-dropdown__item--danger", role: "menuitem", onClick: () => ctx.handleSignOut() },
        h("span", { html: icon("logout", 16) }),
        "Keluar",
      ),
    );
  }

  let docListener = null;
  function close() {
    dropdown.hidden = true;
    pill.setAttribute("aria-expanded", "false");
    wrap.classList.remove("is-open");
    if (docListener) document.removeEventListener("click", docListener);
    docListener = null;
  }
  function open() {
    dropdown.hidden = false;
    pill.setAttribute("aria-expanded", "true");
    wrap.classList.add("is-open");
    docListener = (event) => {
      if (!wrap.contains(event.target)) close();
    };
    window.setTimeout(() => document.addEventListener("click", docListener), 0);
  }
  pill.addEventListener("click", (event) => {
    event.stopPropagation();
    if (dropdown.hidden) open();
    else close();
  });
  wrap.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !dropdown.hidden) {
      close();
      pill.focus();
    }
  });
  wrap.append(pill, dropdown);
  return wrap;
}

function desktopNav(ctx, session) {
  const admin = isAdmin(session);
  if (!session) {
    return [
      h("a", { class: "btn btn-outline btn-sm", href: "/login" }, "Masuk"),
      h("a", { class: "btn btn-primary btn-sm", href: "/submit" }, "+ Kirim Proyek"),
    ];
  }
  if (admin) {
    const queueLabel = Number.isFinite(ctx.pendingCount) ? `Antrean · ${ctx.pendingCount}` : "Antrean";
    return [
      h("a", { class: "btn btn-outline btn-sm", href: "/admin/projects" }, "Semua Proyek & Log"),
      h("a", { class: "btn btn-gold btn-sm", href: "/admin" }, queueLabel),
      profileMenu(ctx, session, true),
    ];
  }
  return [
    h("a", { class: "btn btn-outline btn-sm", href: "/dashboard" }, "Proyek Saya"),
    h("a", { class: "btn btn-primary btn-sm", href: "/submit" }, "+ Kirim Proyek"),
    profileMenu(ctx, session, false),
  ];
}

function mobileNav(ctx, session) {
  const admin = isAdmin(session);
  const items = [];
  if (!session) {
    items.push(h("a", { class: "mobile-menu__item", href: "/" }, "Jelajahi Katalog"));
    items.push(h("a", { class: "mobile-menu__item", href: "/login" }, "Masuk"));
    items.push(h("a", { class: "btn btn-primary btn-block", href: "/submit" }, "+ Kirim Proyek"));
  } else if (admin) {
    items.push(h("div", { class: "mobile-menu__user" }, avatar("Admin Prodi", "sm"), h("div", null, h("strong", null, "Admin Prodi"), h("small", null, session.user.email))));
    items.push(h("a", { class: "mobile-menu__item", href: "/" }, "Jelajahi Katalog"));
    items.push(h("a", { class: "mobile-menu__item", href: "/admin" }, `Antrean Tinjauan${Number.isFinite(ctx.pendingCount) ? ` (${ctx.pendingCount})` : ""}`));
    items.push(h("a", { class: "mobile-menu__item", href: "/admin/projects" }, "Semua Proyek & Log"));
    items.push(h("button", { type: "button", class: "btn btn-outline btn-block mobile-menu__logout", onClick: () => ctx.handleSignOut() }, "Keluar"));
  } else {
    items.push(
      h(
        "div",
        { class: "mobile-menu__user" },
        avatar(session.profile?.display_name || "Mahasiswa", "sm", session.profile?.avatar_url || null),
        h("div", null, h("strong", null, session.profile?.display_name || "Mahasiswa"), h("small", null, session.profile?.nim ? `NIM ${session.profile.nim}` : session.user.email)),
      ),
    );
    items.push(h("a", { class: "mobile-menu__item", href: "/" }, "Jelajahi Katalog"));
    items.push(h("a", { class: "mobile-menu__item", href: "/dashboard" }, "Proyek Saya"));
    items.push(h("a", { class: "mobile-menu__item", href: "/profile" }, "Profil Saya"));
    items.push(h("a", { class: "btn btn-primary btn-block", href: "/submit" }, "+ Kirim Proyek"));
    items.push(h("button", { type: "button", class: "btn btn-outline btn-block mobile-menu__logout", onClick: () => ctx.handleSignOut() }, "Keluar"));
  }
  return items;
}

export function renderHeader(ctx) {
  const session = ctx.session;
  const inner = h(
    "div",
    { class: "header-inner" },
    brandLink(),
    h(
      "div",
      { class: "header-actions" },
      themeButton(ctx),
      h("nav", { class: "header-nav", "aria-label": "Navigasi utama" }, desktopNav(ctx, session)),
      h("button", {
        type: "button",
        class: "icon-btn mobile-toggle",
        "aria-label": "Buka menu navigasi",
        "aria-expanded": "false",
        "aria-controls": "mobile-menu",
        html: icon("menu", 20),
      }),
    ),
  );
  const panel = h("div", { class: "mobile-menu", id: "mobile-menu", hidden: true }, mobileNav(ctx, session));
  const header = h("header", { class: "site-header" }, inner, panel);
  const toggle = inner.querySelector(".mobile-toggle");
  toggle.addEventListener("click", () => {
    const open = panel.hidden;
    panel.hidden = !open;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Tutup menu navigasi" : "Buka menu navigasi");
    toggle.classList.toggle("is-open", open);
  });
  panel.addEventListener("click", (event) => {
    if (event.target.closest("a, button")) {
      if (event.target.closest("button") === null) {
        panel.hidden = true;
        toggle.setAttribute("aria-expanded", "false");
      }
    }
  });
  return header;
}
